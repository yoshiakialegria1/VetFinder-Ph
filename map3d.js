// VetMap: realistic 3D map for the finder, built on MapLibre GL JS.
//   - "Streets" style: OpenFreeMap vector tiles with 3D buildings (free, no API key)
//   - "Satellite" style: Esri World Imagery with place labels
//   - 3D mode: real terrain elevation (AWS Terrain Tiles), tilted camera and sky
// Used by app.js through: VetMap.init(), VetMap.show(), VetMap.focus(), VetMap.resize()
(function () {
  const PH_CENTER = [121.774, 12.8797]; // [lng, lat]
  const TERRAIN_TILES = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png";
  const TERRAIN_ATTRIBUTION = 'Terrain: <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank">Mapzen / AWS Terrain Tiles</a>';

  const STYLES = {
    streets: "https://tiles.openfreemap.org/styles/liberty",
    satellite: {
      version: 8,
      sources: {
        imagery: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 19,
          attribution: "Imagery &copy; Esri, Maxar, Earthstar Geographics",
        },
        labels: {
          type: "raster",
          tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],
          tileSize: 256,
          maxzoom: 19,
        },
      },
      layers: [
        { id: "imagery", type: "raster", source: "imagery" },
        { id: "labels", type: "raster", source: "labels" },
      ],
    },
  };

  const SKY = {
    "sky-color": "#7dc4f0",
    "horizon-color": "#e0f2fe",
    "fog-color": "#f1f5f9",
    "sky-horizon-blend": 0.6,
    "horizon-fog-blend": 0.6,
    "fog-ground-blend": 0.4,
    "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 1, 12, 0.4, 15, 0],
  };

  let map = null;
  let styleName = "streets";
  let is3d = true;
  let onSelect = () => {};
  const places = new Map(); // clinic id -> clinic
  const markers = new Map(); // clinic id -> { marker, el, clinic }, made the first time a pin is needed
  let linkFns = {};
  let visibleIds = new Set();
  let activeId = null;
  // With hundreds of places, full pins are only drawn for the ones in view once you zoom in.
  // Further out, every place is a small dot (drawn by the map itself, so it stays fast).
  const MAX_PINS = 80;
  const DOT_COLORS = { bite: "#7c3aed", open24h: "#dc2626", vet: "#0f766e" };

  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  const hasCoords = (c) => typeof c.lat === "number" && typeof c.lng === "number";

  function webglSupported() {
    try {
      const canvas = document.createElement("canvas");
      return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      return false;
    }
  }

  // Terrain, hillshade and sky have to be added again every time the style changes.
  function addTerrainLayers() {
    if (!map.getSource("terrain")) {
      map.addSource("terrain", { type: "raster-dem", tiles: [TERRAIN_TILES], encoding: "terrarium", tileSize: 256, maxzoom: 15, attribution: TERRAIN_ATTRIBUTION });
    }
    // Hillshading makes mountains readable on the street map. It uses its own source, as MapLibre recommends.
    if (styleName === "streets" && !map.getLayer("hillshade")) {
      map.addSource("hillshade-dem", { type: "raster-dem", tiles: [TERRAIN_TILES], encoding: "terrarium", tileSize: 256, maxzoom: 15 });
      const firstSymbol = map.getStyle().layers.find((l) => l.type === "symbol");
      map.addLayer(
        { id: "hillshade", type: "hillshade", source: "hillshade-dem", paint: { "hillshade-exaggeration": 0.35, "hillshade-shadow-color": "#3d4b40" } },
        firstSymbol && firstSymbol.id
      );
    }
    applyTerrain();
    addDots();
  }

  function dotData() {
    return {
      type: "FeatureCollection",
      features: [...visibleIds].map((id) => {
        const c = places.get(id);
        return { type: "Feature", id, geometry: { type: "Point", coordinates: [c.lng, c.lat] }, properties: { id, kind: c.type === "bite" ? "bite" : c.open24h ? "open24h" : "vet" } };
      }),
    };
  }

  function addDots() {
    if (map.getSource("places")) return;
    map.addSource("places", { type: "geojson", data: dotData() });
    map.addLayer({
      id: "place-dots",
      type: "circle",
      source: "places",
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 4, 3, 10, 6, 14, 8],
        "circle-color": ["match", ["get", "kind"], "bite", DOT_COLORS.bite, "open24h", DOT_COLORS.open24h, DOT_COLORS.vet],
        "circle-stroke-color": "#fff",
        "circle-stroke-width": 1.5,
      },
    });
    syncPins();
  }

  // Draw full pins when few enough places are in view, otherwise leave them as dots.
  function syncPins() {
    if (!map) return;
    const bounds = map.getBounds();
    const inView = [...visibleIds].filter((id) => {
      const c = places.get(id);
      return bounds.contains([c.lng, c.lat]);
    });
    const usePins = inView.length <= MAX_PINS;
    const wanted = new Set(usePins ? inView : []);
    if (visibleIds.has(activeId)) wanted.add(activeId);
    markers.forEach((m, id) => wanted.has(id) || m.marker.remove());
    wanted.forEach((id) => pin(id).marker.addTo(map));
    if (map.getLayer("place-dots")) map.setLayoutProperty("place-dots", "visibility", usePins ? "none" : "visible");
  }

  function applyTerrain() {
    if (!map || !map.getSource("terrain")) return;
    map.setTerrain(is3d ? { source: "terrain", exaggeration: 1 } : null);
    try {
      map.setSky(SKY);
    } catch {
      /* older browsers / styles without sky support */
    }
  }

  function makePin(clinic) {
    const el = document.createElement("button");
    el.type = "button";
    const bite = clinic.type === "bite";
    el.className = "pin" + (bite ? " pin-bite" : clinic.open24h ? " pin-24" : "");
    el.setAttribute("aria-label", bite ? `${clinic.name}, animal bite center` : clinic.name);
    el.innerHTML = `<span class="pin-head"><svg class="icon"><use href="#i-${bite ? "syringe" : "paw"}"/></svg></span>`;
    return el;
  }

  // Get the pin for a place, building it (and its popup) the first time it is needed.
  function pin(id) {
    if (markers.has(id)) return markers.get(id);
    const c = places.get(id);
    const el = makePin(c);
    el.classList.toggle("is-active", id === activeId);
    const popup = new maplibregl.Popup({ offset: 38, maxWidth: "290px", focusAfterOpen: false }).setHTML(popupHtml(c, linkFns.telHref, linkFns.directionsUrl));
    const marker = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([c.lng, c.lat]).setPopup(popup);
    el.addEventListener("click", () => {
      setActive(id);
      onSelect(id);
    });
    const m = { marker, el, clinic: c };
    markers.set(id, m);
    return m;
  }

  function popupHtml(c, telHref, directionsUrl) {
    return `
      <h3>${esc(c.name)}</h3>
      ${c.type === "bite" ? '<p class="kind kind-bite">Animal bite center</p>' : ""}
      <p>${c.address ? esc(c.address) + "<br>" : ""}${esc(c.city)}, ${esc(c.region)}${c.open24h ? " · <strong style='color:#dc2626'>Open 24h</strong>" : ""}</p>
      <div class="popup-actions">
        ${c.phone ? `<a class="btn btn-primary btn-sm" href="${telHref(c.phone)}"><svg class="icon"><use href="#i-phone"/></svg> Call</a>` : ""}
        <a class="btn btn-ghost btn-sm" href="${directionsUrl(c)}" target="_blank" rel="noopener"><svg class="icon"><use href="#i-nav"/></svg> Directions</a>
      </div>`;
  }

  // Fly the camera to a spot and make sure it ends up aimed at the real ground height.
  // In the mountains (e.g. Baguio, ~1,500 m) MapLibre can finish the flight aimed at sea level
  // and then pull the camera back to keep it above ground; this re-aims it afterwards.
  let flightId = 0;
  function flyToGround(target, done = () => {}) {
    const id = ++flightId;
    const current = () => id === flightId; // ignore flights that a newer one replaced
    map.flyTo({ ...target, speed: 1.4 });
    map.once("moveend", () => {
      if (!current()) return;
      const ground = is3d ? map.queryTerrainElevation(target.center) : null;
      if (ground != null && Math.abs(ground - map.getCenterElevation()) > 30) {
        map.setCenterElevation(ground);
        map.easeTo({ ...target, duration: 700 });
        map.once("moveend", () => current() && done());
      } else {
        done();
      }
    });
  }

  function setActive(id) {
    activeId = id;
    markers.forEach((m, key) => m.el.classList.toggle("is-active", key === id));
  }

  function closePopups() {
    markers.forEach((m) => m.marker.getPopup()?.isOpen() && m.marker.togglePopup());
  }

  // ---- Map controls (style switcher + 2D/3D) ----
  function buildControls(container) {
    const box = document.createElement("div");
    box.className = "map-controls";
    box.innerHTML = `
      <div class="segmented" role="group" aria-label="Map style">
        <button type="button" data-style="streets" aria-pressed="true">Streets</button>
        <button type="button" data-style="satellite" aria-pressed="false">Satellite</button>
      </div>
      <button type="button" class="map-btn" data-toggle-3d aria-pressed="true" title="Switch between 3D and flat map">3D</button>`;
    container.appendChild(box);

    box.addEventListener("click", (e) => {
      const styleBtn = e.target.closest("[data-style]");
      if (styleBtn && styleBtn.dataset.style !== styleName) {
        styleName = styleBtn.dataset.style;
        box.querySelectorAll("[data-style]").forEach((b) => b.setAttribute("aria-pressed", b === styleBtn));
        map.setStyle(STYLES[styleName], { diff: false });
      }
      const toggle = e.target.closest("[data-toggle-3d]");
      if (toggle) {
        is3d = !is3d;
        flightId++;
        toggle.setAttribute("aria-pressed", is3d);
        toggle.textContent = is3d ? "3D" : "2D";
        applyTerrain();
        map.easeTo({ pitch: is3d ? 60 : 0, bearing: is3d ? -17 : 0, duration: 900 });
      }
    });
  }

  window.VetMap = {
    /**
     * @param {HTMLElement} container
     * @param {Array} clinics
     * @param {{onSelect: Function, telHref: Function, directionsUrl: Function}} opts
     * @returns {boolean} false if the map could not start (no WebGL)
     */
    init(container, clinics, opts) {
      if (!window.maplibregl || !webglSupported()) return false;
      onSelect = opts.onSelect || onSelect;

      buildControls(container.parentElement);
      map = new maplibregl.Map({
        container,
        style: STYLES[styleName],
        center: PH_CENTER,
        zoom: 5,
        pitch: 45,
        bearing: -10,
        maxPitch: 80,
        attributionControl: { compact: true },
      });
      map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
      map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), "top-right");
      map.addControl(new maplibregl.FullscreenControl(), "top-right");
      map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
      let styleLoaded = false;
      map.on("style.load", () => {
        styleLoaded = true;
        addTerrainLayers();
      });
      map.on("moveend", syncPins);
      map.on("click", "place-dots", (e) => {
        const id = e.features[0].properties.id;
        onSelect(id);
        VetMap.focus(id);
      });
      map.on("mouseenter", "place-dots", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "place-dots", () => (map.getCanvas().style.cursor = ""));
      map.on("error", (e) => {
        // If the street style itself can't be downloaded, fall back to the built-in satellite style.
        if (!styleLoaded && styleName === "streets") {
          console.warn("Street map unavailable, switching to satellite.", e.error?.message || "");
          styleName = "satellite";
          container.parentElement.querySelectorAll("[data-style]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.style === "satellite"));
          map.setStyle(STYLES.satellite, { diff: false });
          return;
        }
        // Missing tiles are normal while panning; log quietly instead of flooding the console.
        console.warn("Map:", e.error?.message || e);
      });

      linkFns = opts;
      clinics.filter(hasCoords).forEach((c) => places.set(c.id, c));
      return true;
    },

    /** Show only these clinics and frame them. */
    show(list) {
      if (!map) return;
      visibleIds = new Set(list.filter((c) => places.has(c.id)).map((c) => c.id));
      map.getSource("places")?.setData(dotData());
      syncPins();

      const shown = [...visibleIds].map((id) => places.get(id));
      flightId++;
      map.stop();
      if (shown.length === 0) {
        map.flyTo({ center: PH_CENTER, zoom: 5, pitch: is3d ? 45 : 0, bearing: is3d ? -10 : 0 });
      } else if (shown.length === 1) {
        flyToGround({ center: [shown[0].lng, shown[0].lat], zoom: 14, pitch: is3d ? 55 : 0, bearing: is3d ? -17 : 0 });
      } else {
        const bounds = new maplibregl.LngLatBounds();
        shown.forEach((c) => bounds.extend([c.lng, c.lat]));
        const camera = map.cameraForBounds(bounds, { padding: 70, maxZoom: 13 });
        if (camera) map.flyTo({ ...camera, pitch: is3d ? 40 : 0, bearing: is3d ? -10 : 0 });
      }
    },

    /** Fly to one clinic, close enough to see 3D buildings, and open its popup. */
    focus(id) {
      if (!map || !places.has(id)) return;
      const m = pin(id);
      closePopups();
      setActive(id);
      m.marker.addTo(map);
      flightId++; // so the flight being interrupted doesn't run its finishing step
      map.stop();
      const center = [m.clinic.lng, m.clinic.lat];
      flyToGround({ center, zoom: 16.5, pitch: is3d ? 62 : 0, bearing: is3d ? -30 : 0 }, () => {
        if (!m.marker.getPopup().isOpen()) m.marker.togglePopup();
      });
    },

    /** The underlying maplibregl.Map, handy for debugging in the browser console. */
    get map() {
      return map;
    },

    /** Call after the map container changes size or becomes visible. */
    resize() {
      map?.resize();
    },
  };
})();
