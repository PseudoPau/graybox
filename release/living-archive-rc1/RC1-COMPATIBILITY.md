# RC1 · hosting, version and browser compatibility

**Recorded in `evidence/compatibility.json`; Safari note in `tools/safari-attempt.md`.**

| Check | Result |
|---|---|
| Direct hosted two-file runtime at a subpath (`/final/studies/living-archive/LivingArchive.html`) | starts; `plan-data.js` loaded; only favicon 404 |
| Unified public entry (iframe) | loads; iframe is at `.../living-archive/LivingArchive.html`; `#begin` visible; no page errors |
| Hosted standalone | starts; no `plan-data.js` request; no page errors |
| `file://` two-file | starts; `plan-data.js` loaded; no page errors |
| `file://` standalone | starts; no `plan-data.js`; no page errors |
| Legacy manuscript save (only `lines`) in RC1 | book opens with 37 entries; H-001 present |
| D088-shaped save (`base`/`strokes`/`lines`) in RC1 | book opens with 37 entries; H-001 present |
| RC1-shaped save in the D088 archive page | book opens with 37 entries; H-001 present |
| Runtime source/licence links | RC1 has 34 links (17 source + 17 licence); D088 archive has 17 source links | 
| Browsers | Chrome 159 headless: full checks; Chrome 159 headful on MacBook: start + wheel/drag at 1100×700 | 
| Real Safari 26.3 | not validated: safaridriver session failed (HTTP 500); no system pref changes | 
| Physical trackpad | not tested; programmatic pointer drag/wheel only | 
| Software renderer | not tested in RC1; D089 recorded SwiftShader below playable speed | 

The save checks use the normal `graybooks.archive.1` key; no migration or extra key is required. `found` clearing and sealed manuscript retention remain as in D090.
