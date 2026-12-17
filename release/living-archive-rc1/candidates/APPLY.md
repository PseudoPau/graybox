# RC1 candidate application record

**Applied for the 2026-12-17 authorized release.** The public entry and gh-pages homepage were deployed; main README/STATUS were updated; the scene catalogue candidate was applied to the RC1 source. The final naming baseline was then applied: Gray Books: Living Archive is the full title, Living Archive is its current chapter, RC1/D090 are engineering records, The White Square is listed as a work, and the public runtime document title was rebuilt. Historical titles (including 潮汐档案) remain in historical snapshots. The public site and project navigation preserve the existing editorial framing; the D090 branch README was not used as the project total entry. Full `studies/d085` source and handoff evidence remain on `release/living-archive-rc1`, not merged wholesale into `main`.

| Candidate | Target | Notes |
| --- | --- | --- |
| `README.md` / `README.diff` | `main:README.md` | Based on current main (`b108c8f`) at 2026-12-17. Adds Living Archive under Gray Books, the Graybox → Continuous World → Gray Books → Living Archive → Making Archive mapping, RC1 branch entry and source/license links. |
| `STATUS.md` | `main:STATUS.md` | `main` currently has no root STATUS. This is a project-level status; Continuous World implementation status remains on `codex/world-building-system`'s STATUS. |
| `scenes.js`, `scenes.html` | the scene catalogue that uses these files (currently `graybox-mvp/public/final/scenes.*`) | Adds Living Archive as the one default current Living Archive entry; moves D086–D088 to the research-archive group. |
| `gh-pages-index.html` | `gh-pages:index.html` | Keeps the existing editorial homepage and CSS; changes the Gray Books card to the Living Archive entry, I-88 recording to RC1, and the archive label to Making Archive. Requires the public entry directory to be deployed at the same time. |
| Public entry directory | `gh-pages:final/studies/living-archive/` | Built/author files: `LivingArchive.html`, `plan-data.js`, `LivingArchive.standalone.html`, `index.html`, `credits.html`, `forward.webm`, `reverse.webm`, posters, `build-manifest.json`. |

Deployment record: the public entry directory was published, then the homepage candidate; README/STATUS and the source scene catalogue were updated. Previous `gh-pages` head remains the rollback point; main README/STATUS integration is a documentation commit only. The scenes candidate targets the RC1 source catalogue, not main (main has no such catalogue).
