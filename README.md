# Lift Rigging Calculator, rev. 01 (2026-12-20)

Single-hook lift rigging calculator: 2, 3 or 4 legs; chain, wire rope (IWRC) or soft slings; direct, choke or basket hitch; Crosby and Green Pin shackles. Works fully offline once loaded.

**Live app:** https://navarch1505.github.io/lift-rigging-calculator/

## Two ways to use it

### 1. Single file (laptops, quickest)
Copy `releases/Lift-Rigging-Calculator-rev01.html` to the laptop and double-click it. It opens in the browser (Edge, Chrome, Safari, Firefox) with no internet needed. Inputs are remembered in that browser.

### 2. Installable app (laptops and tablets)
Put this whole folder on any HTTPS web host (GitHub Pages, Netlify, Azure Static Web Apps, a company web server). Then open the link once on each device:
- Windows / Mac (Edge or Chrome): click the install icon in the address bar, or menu > Apps > Install. It gets its own window and Start menu / Dock icon.
- iPad / iPhone (Safari): Share > Add to Home Screen.
- Android tablet (Chrome): menu > Install app.

After the first visit it runs offline. Installing needs HTTPS (or localhost); opening index.html straight from disk works but cannot be installed.

## Files
- `index.html`, `engine.js`: the app. `engine.js` holds all calculations and data tables.
- `manifest.webmanifest`, `sw.js`, `icons/`, `fonts/`: install and offline support.
- `releases/Lift-Rigging-Calculator-rev01.html`: everything in one file.
- `src/`: the editable sources (page and engine). `tools/build.py` builds the app and the single file from them; `tools/icons.py` draws the icons.

## Releasing a new revision
Edit `src/`, set `REV` and `DATE` in `tools/build.py` (e.g. `02`), and run `python3 tools/build.py`. That updates the page label, the single file and the offline cache name (`lrc-rev02`), so installed copies pick up the update.

## Important
A planning aid, not a lift plan. A competent person must check results, lift points, gear certificates and the crane before any lift. Check WLL tables against the certificates of the gear actually used.
