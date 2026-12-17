# RC1 artifacts

- **Branch base**: `dsh/d090-experience-refinement@2f170948414914ed821d2c5a29e465778d8a85ee` (product `644ce408…` plus docs).
- **Runtime source**: `studies/d085` (npm `three@0.187.0`, `esbuild@0.28.2`).
- **Public entry**: `graybox-mvp/public/final/studies/living-archive/index.html`; direct `LivingArchive.html`; offline `LivingArchive.standalone.html`.
- **Runtime hashes (current naming build)**: two-file `db66406c…` 12,345,984 B; plan-data `1d653821…` 4,827,956 B; standalone `1663d2ba…` 17,173,886 B. Acceptance build before the title change was `ec7484b7…` / `e7f5010e…`.
- **Full voyage**: public `forward.webm` (135.22 s) and `reverse.webm` (134.749 s), 960×540, ordinary speed.
- **Independent checks**: see `RC1-ACCEPTANCE-REPORT.md`; `evidence/` contains JSON/screenshots; `tools/` contains scripts.
- **Compatibility**: Chrome headless full + headful start/input; two-file/standalone HTTP and file, iframe entry, old/new save checks. Safari/trackpad not validated (see reports).
- **Performance**: 1100×700 median16.7/p9533.4ms; 1440×900 median16.8/p9550ms; not stable 60fps.
- **Rights**: 68 library works, 64 CC0/3 PD/1 CC BY 4.0; public credits page; runtime license links.
- **Release**: accepted by the author 2026-12-17; public entry and homepage published to `gh-pages`; main README/STATUS updated; source remains on this branch. Scene index applied to the source catalogue; full source is not merged wholesale into `main`.
