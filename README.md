# VetFinder PH

Find veterinary clinics in the Philippines. Search by name, city or service, filter by region, and show only 24-hour clinics.

## Run it in VS Code

You need [Node.js](https://nodejs.org) 18 or newer. There is nothing to install.

1. Open the `VetFinder-Ph` folder in VS Code (**File → Open Folder…**). Open the folder itself, not a single file.
2. Press **F5** (or go to **Run and Debug → Run VetFinder PH**). Your browser opens at http://localhost:3000.

Or run it from the terminal (**Terminal → New Terminal**):

```bash
npm start
```

With the **Live Server** extension installed, you can also right-click `index.html` and choose **Open with Live Server**.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Page layout |
| `styles.css` | Styling |
| `app.js` | Search and filter logic |
| `data/clinics.js` | Clinic list (**sample data, not real clinics**) |
| `server.js` | Small local web server, no dependencies |
| `.vscode/launch.json` | Lets F5 run the app |

See [SUGGESTIONS.md](SUGGESTIONS.md) for ideas on what to build next.
