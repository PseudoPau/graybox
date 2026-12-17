# Gray Books: Living Archive · source

This directory is the **sole source** for the current Gray Books chapter,
**Living Archive**. The browser entry files are generated; do not hand-edit
generated HTML. The chapter title is literary; `RC1` and `D090` are engineering
records, not part of the work title.

## Build

From this directory:

```sh
npm ci
npm run build          # writes LivingArchive.html + plan-data.js
npm run build:standalone   # embedded plan data, no plan-data.js request
npm run build:rc1      # both variants + public entry runtime + credits + manifest
npm test               # contracts 68/71, smoke, d086-check
```

`build:rc1` writes:

- `graybox-mvp/public/final/studies/living-archive/LivingArchive.html`
- `.../plan-data.js`
- `.../LivingArchive.standalone.html`
- `.../credits.html`
- `.../build-manifest.json`

The authored public entry is `graybox-mvp/public/final/studies/living-archive/index.html`.
The current chapter is **Gray Books: Living Archive**; historical D083/D084
labels such as “潮汐档案” are kept in those snapshots, not in this current entry.
The two-file runtime needs `plan-data.js` in the same directory. The standalone
runtime embeds the plan data and can be opened without a server; it is intended
for offline review, not as the default hosted entry.

## Inputs

The runtime is bundled from `archive.template`, `integration/`, `library/` and
the existing `../d083` / `../d084` research assets. `integration/works.cjs`
selects the 17 source images embedded in the current runtime; the full library
has 68 works / 71 parts. Exact dependency versions are in `package.json` and
`package-lock.json` (`three@0.187.0`, `esbuild@0.28.2`). `integration/works.cjs`
uses macOS `sips` or ImageMagick `convert` when rebuilding.

## RC1

The release-candidate integration and independent acceptance records are under
`release/living-archive-rc1/` at the repository root. D086–D088 public snapshots
remain under `graybox-mvp/public/final/studies/` as research archives; they are
not the default Gray Books: Living Archive entry.
