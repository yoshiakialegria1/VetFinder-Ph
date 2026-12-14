# VetFinder PH

Find veterinary clinics in the Philippines. Search by name, city or service, filter by region, show only 24-hour clinics, and explore every clinic on a realistic 3D map with directions.

## Run it

No installs and no server needed: the app is plain HTML, CSS and JavaScript.

**Easiest:** double-click `index.html` in the project folder. It opens in your browser.

**From VS Code:**

1. Open the `VetFinder-Ph` folder in VS Code (**File → Open Folder…**). Open the folder itself, not a single file.
2. Press **F5**. It opens `index.html` in Microsoft Edge. To use Chrome instead, open **Run and Debug** (Ctrl+Shift+D), pick **Open in Chrome (no server)** from the dropdown, then press F5.

The map, satellite view and terrain load from the internet, so you need to be online.

**Optional: local server.** If you have [Node.js](https://nodejs.org) 18 or newer, pick **Run local server (needs Node.js)** in Run and Debug, or run:

```bash
npm start
```

This opens http://localhost:3000. Use it when you later add features that browsers only allow on a server.

## Finder links

The finder reads filters from the URL, so you can link straight to a search, for example `find.html?q=cebu`, `find.html?open24h=1`, `find.html?region=NCR`, `find.html?service=Grooming` or `find.html?bite=1` (animal bite centers only).

## 3D map

The finder uses [MapLibre GL JS](https://maplibre.org) 5.24.1 (included in `vendor/maplibre-gl/`, BSD-3 licence). It needs an internet connection but **no API key**.

- **Streets:** [OpenFreeMap](https://openfreemap.org) vector map with 3D buildings, which show when you zoom in close.
- **Satellite:** Esri World Imagery with place names.
- **3D / 2D button:** turns real terrain elevation (Mapzen / AWS Terrain Tiles) and the tilted camera on or off.
- Click a clinic card or pin to fly to it in 3D. Drag with the right mouse button (or two fingers on a phone) to tilt and rotate.
- If the street map can't be loaded, the map switches to satellite view automatically.
- Needs a browser with WebGL (every modern browser has it).

To place a clinic on the map, give it `lat` and `lng` values in `data/clinics.js` (right-click a spot in Google Maps or OpenStreetMap to copy them). For debugging, the map is available in the browser console as `VetMap.map`.

**Before you launch publicly:** OpenFreeMap and AWS Terrain Tiles are free with no limits. Esri satellite imagery is free for development and light use, but check [Esri's terms](https://www.esri.com/en-us/legal/terms/full-master-agreement) for a public site, or swap it for a provider such as MapTiler.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Landing page |
| `landing.js` | Fills in the landing page stats and region cards |
| `find.html` | Clinic finder (list + map) |
| `app.js` | Finder search, filters and map logic |
| `styles.css` | Shared styles for both pages |
| `icons.js` | Shared SVG icons |
| `data/clinics.js` | About 2,300 real vet clinics and animal hospitals in every region, from the same Overture Maps release. Public listings, **not checked one by one**. Services and 24-hour status are read from the clinic name only, so they are incomplete |
| `data/bite-centers.js` | About 1,000 real animal bite centers (`type: "bite"`) in every region, from [Overture Maps](https://overturemaps.org) places data (release 2026-11-18.0, CDLA-Permissive-2.0). Public listings, **not checked one by one**: a place may have moved or closed |
| `map3d.js` | 3D map: styles, terrain, pins and camera |
| `vendor/maplibre-gl/` | MapLibre GL JS map library, included so no CDN is needed |
| `server.js` | Small local web server, no dependencies |
| `.vscode/launch.json` | Lets F5 run the app |

See [SUGGESTIONS.md](SUGGESTIONS.md) for ideas on what to build next.
