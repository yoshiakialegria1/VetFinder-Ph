// Landing page: fill in the stats from the clinic data.
(function () {
  const clinics = (window.CLINICS || []).filter((c) => c.type !== "bite");
  const byRegion = {};
  clinics.forEach((c) => (byRegion[c.region] = (byRegion[c.region] || 0) + 1));

  document.getElementById("stat-clinics").textContent = clinics.length;
  document.getElementById("stat-regions").textContent = Object.keys(byRegion).length;
  document.getElementById("stat-bite").textContent = (window.CLINICS || []).length - clinics.length;
  document.getElementById("stat-24h").textContent = clinics.filter((c) => c.open24h).length;
})();
