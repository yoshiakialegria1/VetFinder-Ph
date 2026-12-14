# VetFinder PH

Find veterinary clinics in the Philippines. Search by name, city or service, filter by region, show only 24-hour clinics, and see every clinic on an OpenStreetMap map with directions.

## Run it in VS Code

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install.

1. Open the `VetFinder-Ph` folder in VS Code (**File → Open Folder…**). Open the folder itself, not a single file.
2. Press **F5** (or go to **Run and Debug → Run VetFinder PH**). Your browser opens the landing page at http://localhost:3000. The finder is at http://localhost:3000/find.html.

Or run it from the terminal (**Terminal → New Terminal**):

```bash
npm start
```

With the **Live Server** extension installed, you can also right-click `index.html` and choose **Open with Live Server**.

## Finder links

The finder reads filters from the URL, so you can link straight to a search, for example `find.html?q=cebu`, `find.html?open24h=1`, `find.html?region=NCR` or `find.html?service=Vaccination`.

## Map

The map uses Leaflet with OpenStreetMap tiles, so it needs an internet connection but no API key. It follows the search and filters, **Show on map** zooms to a clinic, and **Directions** opens OpenStreetMap routing. To place a clinic on the map, give it `lat` and `lng` values in `data/clinics.js` (right-click a spot in Google Maps or OpenStreetMap to copy them).

OpenStreetMap's free tiles are fine for development and light use. For heavy public traffic, follow their [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) or switch to a tile provider such as MapTiler or Stadia Maps.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Landing page |
| `landing.js` | Fills in the landing page stats and region cards |
| `find.html` | Clinic finder (list + map) |
| `app.js` | Finder search, filters and map logic |
| `styles.css` | Shared styles for both pages |
| `icons.js` | Shared SVG icons |
| `data/clinics.js` | Clinic list with `lat`/`lng` for the map (**sample data, not real clinics**) |
| `vendor/leaflet/` | [Leaflet](https://leafletjs.com) 1.9.4 map library (BSD-2 licence), included so no CDN is needed |
| `server.js` | Small local web server, no dependencies |
| `.vscode/launch.json` | Lets F5 run the app |

See [SUGGESTIONS.md](SUGGESTIONS.md) for ideas on what to build next.
