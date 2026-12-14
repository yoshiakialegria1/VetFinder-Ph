const clinics = (window.CLINICS || []).map((c, i) => ({ ...c, id: i }));
const $ = (id) => document.getElementById(id);
const search = $("search"), region = $("region"), open24h = $("open24h");
const PH_CENTER = [12.8797, 121.774]; // centre of the Philippines
const hasCoords = (c) => typeof c.lat === "number" && typeof c.lng === "number";

[...new Set(clinics.map((c) => c.region))].sort().forEach((r) => {
  region.append(new Option(r, r));
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}
const telHref = (phone) => "tel:" + phone.replace(/[^\d+]/g, "");
const directionsUrl = (c) => `https://www.openstreetmap.org/directions?to=${c.lat},${c.lng}#map=15/${c.lat}/${c.lng}`;

// ---- Map (Leaflet + OpenStreetMap tiles) ----
let map = null;
const markers = new Map(); // clinic id -> marker
const markerLayer = window.L ? L.layerGroup() : null;

if (window.L) {
  map = L.map("map", { scrollWheelZoom: false }).setView(PH_CENTER, 6);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  markerLayer.addTo(map);

  clinics.filter(hasCoords).forEach((c) => {
    const marker = L.marker([c.lat, c.lng], { title: c.name }).bindPopup(`
      <h3>${escapeHtml(c.name)}</h3>
      <p>📍 ${escapeHtml(c.city)}, ${escapeHtml(c.region)}</p>
      ${c.open24h ? "<p><strong>Open 24 hours</strong></p>" : ""}
      <p><a href="${telHref(c.phone)}">📞 ${escapeHtml(c.phone)}</a></p>
      <p><a href="${directionsUrl(c)}" target="_blank" rel="noopener">🧭 Get directions</a></p>`);
    marker.on("click", () => highlightCard(c.id));
    markers.set(c.id, marker);
  });
} else {
  const el = $("map");
  el.classList.add("map-error");
  el.textContent = "The map could not be loaded.";
}

function updateMap(list) {
  if (!map) return;
  markerLayer.clearLayers();
  const shown = list.filter((c) => markers.has(c.id)).map((c) => markers.get(c.id));
  shown.forEach((m) => markerLayer.addLayer(m));
  if (shown.length === 1) map.setView(shown[0].getLatLng(), 14);
  else if (shown.length > 1) map.fitBounds(L.featureGroup(shown).getBounds(), { padding: [40, 40], maxZoom: 14 });
  else map.setView(PH_CENTER, 6);
}

function showOnMap(id) {
  const marker = markers.get(id);
  if (!marker) return;
  $("map").scrollIntoView({ behavior: "smooth", block: "center" });
  map.setView(marker.getLatLng(), 15);
  marker.openPopup();
  highlightCard(id);
}

function highlightCard(id) {
  document.querySelectorAll(".card.active").forEach((el) => el.classList.remove("active"));
  document.querySelector(`.card[data-id="${id}"]`)?.classList.add("active");
}

// ---- List ----
function render() {
  const q = search.value.trim().toLowerCase();
  const list = clinics.filter((c) => {
    const text = [c.name, c.city, c.region, ...c.services].join(" ").toLowerCase();
    return (!q || text.includes(q)) && (!region.value || c.region === region.value) && (!open24h.checked || c.open24h);
  });

  $("count").textContent = `${list.length} clinic${list.length === 1 ? "" : "s"} found`;
  $("results").innerHTML = list.length
    ? list.map((c) => `
      <article class="card" data-id="${c.id}">
        <h2>${escapeHtml(c.name)}</h2>
        <p class="loc">📍 ${escapeHtml(c.city)}, ${escapeHtml(c.region)}</p>
        <div class="tags">
          ${c.open24h ? '<span class="tag alert">Open 24h</span>' : ""}
          ${c.services.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}
        </div>
        <a href="${telHref(c.phone)}">📞 ${escapeHtml(c.phone)}</a>
        ${map && hasCoords(c) ? `
        <div class="actions">
          <button type="button" data-show="${c.id}">🗺️ Show on map</button>
          <a href="${directionsUrl(c)}" target="_blank" rel="noopener">🧭 Directions</a>
        </div>` : ""}
      </article>`).join("")
    : '<p class="empty">No clinics match your search.</p>';

  updateMap(list);
}

$("results").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-show]");
  if (btn) showOnMap(Number(btn.dataset.show));
});
[search, region, open24h].forEach((el) => el.addEventListener("input", render));
render();
