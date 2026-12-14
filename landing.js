// Landing page: fill in the stats and region cards from the clinic data.
(function () {
  const clinics = (window.CLINICS || []).filter((c) => c.type !== "bite");
  const byRegion = {};
  clinics.forEach((c) => (byRegion[c.region] = (byRegion[c.region] || 0) + 1));

  document.getElementById("stat-clinics").textContent = clinics.length;
  document.getElementById("stat-regions").textContent = Object.keys(byRegion).length;
  document.getElementById("stat-bite").textContent = (window.CLINICS || []).length - clinics.length;
  document.getElementById("stat-24h").textContent = clinics.filter((c) => c.open24h).length;

  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  document.getElementById("region-list").innerHTML = Object.keys(byRegion)
    .sort()
    .map((r) => `
      <a class="region-card" href="find.html?region=${encodeURIComponent(r)}">
        <div><strong>${esc(r)}</strong><span>${byRegion[r]} clinic${byRegion[r] === 1 ? "" : "s"}</span></div>
        <svg class="icon arrow"><use href="#i-arrow"/></svg>
      </a>`)
    .join("");
})();
