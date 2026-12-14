// Finder page: search, filters, list and map.
const clinics = (window.CLINICS || []).map((c, i) => ({ ...c, id: i }));
const $ = (id) => document.getElementById(id);
const search = $("search"), region = $("region"), sort = $("sort"), chips = $("chips");
const finder = $("finder"), viewToggle = $("view-toggle");
const PH_CENTER = [12.8797, 121.774];
const hasCoords = (c) => typeof c.lat === "number" && typeof c.lng === "number";
const isMobile = () => matchMedia("(max-width: 860px)").matches;

const state = { open24h: false, services: new Set() };

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
const icon = (name) => `<svg class="icon"><use href="#i-${name}"/></svg>`;
const telHref = (phone) => "tel:" + phone.replace(/[^\d+]/g, "");
const directionsUrl = (c) => `https://www.openstreetmap.org/directions?to=${c.lat},${c.lng}#map=15/${c.lat}/${c.lng}`;

// ---- Filters UI ----
[...new Set(clinics.map((c) => c.region))].sort().forEach((r) => region.append(new Option(r, r)));

const allServices = [...new Set(clinics.flatMap((c) => c.services))].sort();
chips.innerHTML =
  `<button type="button" class="chip chip-urgent" data-open24h aria-pressed="false">${icon("clock")} Open 24h</button>` +
  allServices.map((s) => `<button type="button" class="chip" data-service="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join("");

// Read filters from the URL (links from the landing page use these).
const params = new URLSearchParams(location.search);
search.value = params.get("q") || "";
if ([...region.options].some((o) => o.value === params.get("region"))) region.value = params.get("region");
if (params.get("open24h") === "1") state.open24h = true;
params.getAll("service").forEach((s) => allServices.includes(s) && state.services.add(s));
if (params.get("sort")) sort.value = params.get("sort");

function syncChips() {
  chips.querySelector("[data-open24h]").setAttribute("aria-pressed", state.open24h);
  chips.querySelectorAll("[data-service]").forEach((b) => b.setAttribute("aria-pressed", state.services.has(b.dataset.service)));
}

function syncUrl() {
  const p = new URLSearchParams();
  if (search.value.trim()) p.set("q", search.value.trim());
  if (region.value) p.set("region", region.value);
  if (state.open24h) p.set("open24h", "1");
  state.services.forEach((s) => p.append("service", s));
  if (sort.value !== "name") p.set("sort", sort.value);
  history.replaceState(null, "", p.toString() ? `?${p}` : location.pathname);
}

// ---- Map ----
let map = null;
let lastList = [];
const markers = new Map();
const markerLayer = window.L ? L.layerGroup() : null;

if (window.L) {
  map = L.map("map", { zoomControl: false }).setView(PH_CENTER, 6);
  L.control.zoom({ position: "topright" }).addTo(map);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  markerLayer.addTo(map);

  clinics.filter(hasCoords).forEach((c) => {
    const marker = L.marker([c.lat, c.lng], { title: c.name }).bindPopup(`
      <h3>${esc(c.name)}</h3>
      <p>${esc(c.city)}, ${esc(c.region)}${c.open24h ? " · <strong style='color:#dc2626'>Open 24h</strong>" : ""}</p>
      <div class="popup-actions">
        <a class="btn btn-primary btn-sm" href="${telHref(c.phone)}">${icon("phone")} Call</a>
        <a class="btn btn-ghost btn-sm" href="${directionsUrl(c)}" target="_blank" rel="noopener">${icon("nav")} Directions</a>
      </div>`);
    marker.on("click", () => highlightCard(c.id, true));
    markers.set(c.id, marker);
  });
} else {
  $("map").classList.add("map-error");
  $("map").textContent = "The map could not be loaded.";
}

function updateMap(list) {
  lastList = list;
  if (!map) return;
  map.stop(); // cancel any running zoom animation
  markerLayer.clearLayers();
  const shown = list.filter((c) => markers.has(c.id)).map((c) => markers.get(c.id));
  shown.forEach((m) => markerLayer.addLayer(m));
  if (shown.length === 1) map.setView(shown[0].getLatLng(), 14);
  else if (shown.length > 1) map.fitBounds(L.featureGroup(shown).getBounds(), { padding: [50, 50], maxZoom: 14 });
  else map.setView(PH_CENTER, 6);
}

function showOnMap(id) {
  const marker = markers.get(id);
  if (!marker) return;
  if (isMobile()) setView("map");
  map.stop();
  map.invalidateSize();
  map.setView(marker.getLatLng(), 15, { animate: false });
  marker.openPopup();
  highlightCard(id, false);
}

function highlightCard(id, scroll) {
  document.querySelectorAll(".card.active").forEach((el) => el.classList.remove("active"));
  const card = document.querySelector(`.card[data-id="${id}"]`);
  if (!card) return;
  card.classList.add("active");
  if (scroll && !isMobile()) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// ---- Mobile list/map toggle ----
function setView(view) {
  finder.dataset.view = view;
  viewToggle.innerHTML = view === "list" ? `${icon("map")}<span>Show map</span>` : `${icon("list")}<span>Show list</span>`;
  if (view === "map" && map) {
    map.invalidateSize();
    if (!map.getContainer().querySelector(".leaflet-popup")) updateMap(lastList);
  }
}
viewToggle.addEventListener("click", () => setView(finder.dataset.view === "list" ? "map" : "list"));

// ---- List ----
const sorters = {
  name: (a, b) => a.name.localeCompare(b.name),
  "24h": (a, b) => (b.open24h - a.open24h) || a.name.localeCompare(b.name),
  region: (a, b) => a.region.localeCompare(b.region) || a.city.localeCompare(b.city),
};

function render() {
  const q = search.value.trim().toLowerCase();
  const list = clinics
    .filter((c) => {
      const text = [c.name, c.city, c.region, ...c.services].join(" ").toLowerCase();
      return (!q || text.includes(q)) &&
        (!region.value || c.region === region.value) &&
        (!state.open24h || c.open24h) &&
        [...state.services].every((s) => c.services.includes(s));
    })
    .sort(sorters[sort.value] || sorters.name);

  const filtered = q || region.value || state.open24h || state.services.size;
  $("reset").hidden = !filtered;
  $("count").textContent = `${list.length} clinic${list.length === 1 ? "" : "s"} found`;
  $("results").innerHTML = list.length
    ? list.map((c) => `
      <article class="card" data-id="${c.id}" tabindex="0">
        <div class="card-top">
          <h2>${esc(c.name)}</h2>
          ${c.open24h ? '<span class="badge badge-24">Open 24h</span>' : ""}
        </div>
        <p class="loc">${icon("pin")} ${esc(c.city)}, ${esc(c.region)}</p>
        <ul class="tags">${c.services.map((s) => `<li class="tag">${esc(s)}</li>`).join("")}</ul>
        <div class="card-actions">
          <a class="btn btn-primary btn-sm" href="${telHref(c.phone)}">${icon("phone")} ${esc(c.phone)}</a>
          ${hasCoords(c) ? `<a class="btn btn-ghost btn-sm" href="${directionsUrl(c)}" target="_blank" rel="noopener">${icon("nav")} Directions</a>` : ""}
        </div>
      </article>`).join("")
    : `<div class="empty">${icon("search")}<h3>No clinics match</h3><p>Try a different search or clear the filters.</p>
       <button class="btn btn-ghost btn-sm" type="button" data-reset>Clear filters</button></div>`;

  updateMap(list);
  syncChips();
  syncUrl();
}

function resetFilters() {
  search.value = "";
  region.value = "";
  state.open24h = false;
  state.services.clear();
  render();
}

// ---- Events ----
chips.addEventListener("click", (e) => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  if (chip.hasAttribute("data-open24h")) state.open24h = !state.open24h;
  else {
    const s = chip.dataset.service;
    state.services.has(s) ? state.services.delete(s) : state.services.add(s);
  }
  render();
});

$("results").addEventListener("click", (e) => {
  if (e.target.closest("[data-reset]")) return resetFilters();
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
[search, region, sort].forEach((el) => el.addEventListener("input", render));
render();
