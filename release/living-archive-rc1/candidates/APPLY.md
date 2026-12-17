# Applying the RC1 candidates

These files are **candidates** for the current `main` and `gh-pages` branches. They do not change those branches by themselves. Preserve the current editorial design and do not replace the project's total entry with the older README on the D090 branch.

| Candidate | Target | Notes |
| --- | --- | --- |
| `README.md` / `README.diff` | `main:README.md` | Based on current main (`b108c8f`) at 2026-12-17. Adds Living Archive under Gray Books, the Graybox → Continuous World → Gray Books → Living Archive → Making Archive mapping, RC1 branch entry and source/license links. |
| `STATUS.md` | proposed new `main:STATUS.md` | `main` currently has no root STATUS. This is a project-level status; Continuous World implementation status remains on `codex/world-building-system`'s STATUS. |
| `scenes.js`, `scenes.html` | the scene catalogue that uses these files (currently `graybox-mvp/public/final/scenes.*`) | Adds Living Archive as the one default current Living Archive entry; moves D086–D088 to the research-archive group. |
| `gh-pages-index.html` | `gh-pages:index.html` | Keeps the existing editorial homepage and CSS; changes the Gray Books card to the Living Archive entry, I-88 recording to RC1, and the archive label to Making Archive. Requires the public entry directory to be deployed at the same time. |
| Public entry directory | `gh-pages:final/studies/living-archive/` | Built/author files: `LivingArchive.html`, `plan-data.js`, `LivingArchive.standalone.html`, `index.html`, `credits.html`, `forward.webm`, `reverse.webm`, posters, `build-manifest.json`. |

Deployment order after acceptance: publish the public entry directory, then apply the homepage candidate; update `main` README/STATUS/scenes through the normal integration process. Keep the previous `gh-pages` head as rollback.
