const clinics = window.CLINICS || [];
const $ = (id) => document.getElementById(id);
const search = $("search"), region = $("region"), open24h = $("open24h");

[...new Set(clinics.map((c) => c.region))].sort().forEach((r) => {
  region.append(new Option(r, r));
});

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
}

function render() {
  const q = search.value.trim().toLowerCase();
  const list = clinics.filter((c) => {
    const text = [c.name, c.city, c.region, ...c.services].join(" ").toLowerCase();
    return (!q || text.includes(q)) && (!region.value || c.region === region.value) && (!open24h.checked || c.open24h);
  });

  $("count").textContent = `${list.length} clinic${list.length === 1 ? "" : "s"} found`;
  $("results").innerHTML = list.length
    ? list.map((c) => `
      <article class="card">
        <h2>${escapeHtml(c.name)}</h2>
        <p class="loc">📍 ${escapeHtml(c.city)}, ${escapeHtml(c.region)}</p>
        <div class="tags">
          ${c.open24h ? '<span class="tag alert">Open 24h</span>' : ""}
          ${c.services.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}
        </div>
        <a href="tel:${escapeHtml(c.phone.replace(/[^\d+]/g, ""))}">📞 ${escapeHtml(c.phone)}</a>
      </article>`).join("")
    : '<p class="empty">No clinics match your search.</p>';
}

[search, region, open24h].forEach((el) => el.addEventListener("input", render));
render();
