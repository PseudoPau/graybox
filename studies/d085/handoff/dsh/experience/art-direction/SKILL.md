# Art Direction Compiler · local skill entry

This is a **local documentation skill**, not an auto-discovered harness skill. Read this file before working on D085 art direction; it is referenced from the task context.

## Purpose
Turn art-historical observation into editable spatial rules, not more pasted artworks. The production method is:
`source → rule card → 2D composition/section → runnable candidate → voyage integration → real-browser evidence → review`.

## Read order
1. `rules/T01.md` — landscape, climate, shore contact.
2. `rules/T02.md` — arch skeleton, material nodes, recursion.
3. `rules/T03.md` — point/line/arc/field, collection state.
4. `rules/T04.md` — paper/fiber branching (P1 candidate).
5. `anti-patterns/README.md` — rejected directions and why.

## Runtime controls
Art rules live in `integration/banks.js` as `artRules`. In `?debug=1`, set them live:

```js
window.__dsh.rule('t01.mist', 0.4) // sparse weather
window.__dsh.rule('t02.structure', 0) // pure line portal
window.__dsh.rule('t03.field', 0) // arcs only, no field/rays
window.__dsh.rule('t04.density', 0) // sparse fiber fan
window.__dsh.rules() // inspect current values
```

These controls are for A/B evidence and reversible review; the normal route uses the default values in `artRules`.

## Evidence
- 2D schematics: `art-direction/studies/2d-compositions.png` (schematic, not acceptance).
- Baseline/current frames: `evidence/art-translation/{baseline,t01,t02,t03,t04}/`.
- Manifest: `evidence/art-translation/manifest.json`.

## Rules of use
- Do not add text tutorials, HUD markers, forced collection, or a second storage system.
- Keep the continuous pos 0–17.86 route and the original A-010 persist/reset semantics.
- No paid APIs, no new engine, no generated substitutes passed off as historical sources.
- Visual acceptance is separate from technical success. Mark unverified things as pending review.
