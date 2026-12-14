// Finder page: search, filters, list and map.
const clinics = (window.CLINICS || []).map((c, i) => ({ ...c, id: i }));
const $ = (id) => document.getElementById(id);
const search = $("search"), region = $("region"), sort = $("sort"), chips = $("chips");
const finder = $("finder"), viewToggle = $("view-toggle");
const hasCoords = (c) => typeof c.lat === "number" && typeof c.lng === "number";
const isMobile = () => matchMedia("(max-width: 860px)").matches;

const PAGE = 60; // cards drawn at a time; "Show more" adds another page
const state = { open24h: false, bite: false, services: new Set(), limit: PAGE };
const isBite = (c) => c.type === "bite";

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const icon = (name) => `<svg class="icon"><use href="#i-${name}"/></svg>`;
const telHref = (phone) => "tel:" + phone.replace(/[^\d+]/g, "");
const directionsUrl = (c) => `https://www.openstreetmap.org/directions?to=${c.lat},${c.lng}#map=15/${c.lat}/${c.lng}`;

// ---- Filters UI ----
[...new Set(clinics.map((c) => c.region))].sort().forEach((r) => region.append(new Option(r, r)));

const allServices = [...new Set(clinics.flatMap((c) => c.services))].sort();
chips.innerHTML =
  `<button type="button" class="chip chip-urgent" data-open24h aria-pressed="false">${icon("clock")} Open 24h</button>` +
  `<button type="button" class="chip chip-bite" data-bite aria-pressed="false">${icon("syringe")} Animal bite centers</button>` +
  allServices.map((s) => `<button type="button" class="chip" data-service="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join("");

// Read filters from the URL (links from the landing page use these).
const params = new URLSearchParams(location.search);
search.value = params.get("q") || "";
if ([...region.options].some((o) => o.value === params.get("region"))) region.value = params.get("region");
if (params.get("open24h") === "1") state.open24h = true;
if (params.get("bite") === "1") state.bite = true;
params.getAll("service").forEach((s) => allServices.includes(s) && state.services.add(s));
if (params.get("sort")) sort.value = params.get("sort");

function syncChips() {
  chips.querySelector("[data-open24h]").setAttribute("aria-pressed", state.open24h);
  chips.querySelector("[data-bite]").setAttribute("aria-pressed", state.bite);
  chips.querySelectorAll("[data-service]").forEach((b) => b.setAttribute("aria-pressed", state.services.has(b.dataset.service)));
}

function syncUrl() {
  const p = new URLSearchParams();
  if (search.value.trim()) p.set("q", search.value.trim());
  if (region.value) p.set("region", region.value);
  if (state.open24h) p.set("open24h", "1");
  if (state.bite) p.set("bite", "1");
  state.services.forEach((s) => p.append("service", s));
  if (sort.value !== "name") p.set("sort", sort.value);
  try {
    history.replaceState(null, "", p.toString() ? `?${p}` : location.pathname);
  } catch {
    // Some browsers block this for pages opened straight from disk (file://); filters still work.
  }
}

// ---- Map (3D, see map3d.js) ----
let lastList = [];
const mapReady = window.VetMap && VetMap.init($("map"), clinics, {
  onSelect: (id) => highlightCard(id, true),
  telHref,
  directionsUrl,
});
if (!mapReady) {
  $("map").classList.add("map-error");
  $("map").textContent = "The map could not be loaded. Your browser may not support WebGL.";
}

function updateMap(list) {
  lastList = list;
  if (mapReady && !(isMobile() && finder.dataset.view === "list")) VetMap.show(list);
}

function showOnMap(id) {
  if (!mapReady) return;
  if (isMobile()) setView("map", { refit: false });
  VetMap.focus(id);
  highlightCard(id, false);
}

function highlightCard(id, scroll) {
  document.querySelectorAll(".card.active").forEach((el) => el.classList.remove("active"));
  let card = document.querySelector(`.card[data-id="${id}"]`);
  if (!card) {
    // The card is further down than what is drawn so far: draw up to it.
    const at = lastList.findIndex((c) => c.id === id);
    if (at < 0) return;
    state.limit = Math.ceil((at + 1) / PAGE) * PAGE;
    render({ keepLimit: true, keepMap: true });
    card = document.querySelector(`.card[data-id="${id}"]`);
    if (!card) return;
  }
  card.classList.add("active");
  if (scroll && !isMobile()) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// ---- Mobile list/map toggle ----
function setView(view, { refit = true } = {}) {
  finder.dataset.view = view;
  viewToggle.innerHTML = view === "list" ? `${icon("map")}<span>Show map</span>` : `${icon("list")}<span>Show list</span>`;
  if (view === "map" && mapReady) {
    VetMap.resize();
    if (refit) VetMap.show(lastList);
  }
}
viewToggle.addEventListener("click", () => setView(finder.dataset.view === "list" ? "map" : "list"));

// ---- List ----
const sorters = {
  name: (a, b) => a.name.localeCompare(b.name),
  "24h": (a, b) => (b.open24h - a.open24h) || a.name.localeCompare(b.name),
  region: (a, b) => a.region.localeCompare(b.region) || a.city.localeCompare(b.city),
};

function render({ keepLimit = false, keepMap = false } = {}) {
  if (!keepLimit) state.limit = PAGE;
  const q = search.value.trim().toLowerCase();
  const list = clinics
    .filter((c) => {
      const text = [c.name, c.city, c.address || "", c.region, isBite(c) ? "animal bite center rabies" : "vet clinic", ...c.services].join(" ").toLowerCase();
      return (!q || text.includes(q)) &&
        (!region.value || c.region === region.value) &&
        (!state.open24h || c.open24h) &&
        (!state.bite || isBite(c)) &&
        [...state.services].every((s) => c.services.includes(s));
    })
    .sort(sorters[sort.value] || sorters.name);

  const filtered = q || region.value || state.open24h || state.bite || state.services.size;
  $("reset").hidden = !filtered;
  $("count").textContent = `${list.length} place${list.length === 1 ? "" : "s"} found`;
  $("results").innerHTML = list.length
    ? list.slice(0, state.limit).map((c) => `
      <article class="card" data-id="${c.id}" tabindex="0">
        <div class="card-top">
          <h2>${esc(c.name)}</h2>
          ${c.open24h ? '<span class="badge badge-24">Open 24h</span>' : ""}
        </div>
        ${isBite(c) ? `<p class="kind kind-bite">${icon("syringe")} Animal bite center</p>` : ""}
        <p class="loc">${icon("pin")} ${esc(c.city)}, ${esc(c.region)}</p>
        ${c.address ? `<p class="addr">${esc(c.address)}</p>` : ""}
        <ul class="tags">${c.services.map((s) => `<li class="tag">${esc(s)}</li>`).join("")}</ul>
        <div class="card-actions">
          ${c.phone ? `<a class="btn btn-primary btn-sm" href="${telHref(c.phone)}">${icon("phone")} ${esc(c.phone)}</a>` : ""}
          ${hasCoords(c) ? `<a class="btn btn-ghost btn-sm" href="${directionsUrl(c)}" target="_blank" rel="noopener">${icon("nav")} Directions</a>` : ""}
          ${c.link ? `<a class="btn btn-ghost btn-sm" href="${esc(c.link)}" target="_blank" rel="noopener">Page</a>` : ""}
        </div>
      </article>`).join("") +
      (list.length > state.limit ? `<button class="btn btn-ghost more" type="button" data-more>Show more (${list.length - state.limit} left)</button>` : "")
    : `<div class="empty">${icon("search")}<h3>Nothing matches</h3><p>Try a different search or clear the filters.</p>
       <button class="btn btn-ghost btn-sm" type="button" data-reset>Clear filters</button></div>`;

  if (!keepMap) updateMap(list);
  syncChips();
  syncUrl();
}

// Add another page of cards without moving the map.
function showMore() {
  state.limit += PAGE;
  const top = $("results").scrollTop;
  const y = scrollY;
  render({ keepLimit: true, keepMap: true });
  $("results").scrollTop = top;
  scrollTo(0, y);
}

function resetFilters() {
  search.value = "";
  region.value = "";
  state.open24h = false;
  state.bite = false;
  state.services.clear();
  render();
}

// ---- Events ----
chips.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  if (chip.hasAttribute("data-open24h")) state.open24h = !state.open24h;
  else if (chip.hasAttribute("data-bite")) state.bite = !state.bite;
  else {
    const s = chip.dataset.service;
    state.services.has(s) ? state.services.delete(s) : state.services.add(s);
  }
  render();
});

$("results").addEventListener("click", (e) => {
  if (e.target.closest("[data-reset]")) return resetFilters();
  if (e.target.closest("[data-more]")) return showMore();
  if (e.target.closest("a")) return; // let call/directions links work
  const card = e.target.closest(".card");
  if (card) showOnMap(Number(card.dataset.id));
});
$("results").addEventListener("keydown", (e) => {
  const card = e.target.closest(".card");
  if (card && e.target === card && (e.key === "Enter" || e.key === " ")) {
    e.preventDefault();
    showOnMap(Number(card.dataset.id));
  }
});

$("reset").addEventListener("click", resetFilters);
[search, region, sort].forEach((el) => el.addEventListener("input", () => render()));
render();
