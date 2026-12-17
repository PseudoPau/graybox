# RC1 · public material / licence review

## Audit

- Source registry: `studies/d085/library/*/work.json`, 68 works / 71 parts. Every entry has workId, title, artist, date, source, licence, rights, credit and a checked image/part file. `node contracts/check.cjs` reports **68 works / 71 parts**.
- Licence distribution: **64 CC0**, **3 public domain**, **1 CC BY 4.0**.
  - The CC BY work is **Claude glass (Claude Lorrain mirror), Wellcome Collection**, source: Commons file `Claude_Lorrain_mirror_in_shark_skin_case,_believed_at_one_ti_Wellcome_L0057559.jpg`; rights: `https://creativecommons.org/licenses/by/4.0/`. Credit records “Wellcome Collection, Claude glass (Claude Lorrain mirror), 18th–19th century; Wellcome Collection, CC BY 4.0; object cut along its silhouette, background removed.”
- Runtime selection: 17 source works are embedded in the current runtime and listed with source/licence in the book's source panel. The 36 collectible items also include existing D084 factory/architectural works and runtime-generated representations; RC1 adds no new external image, and this review covers the D085 image library plus RC1's new public page. The D084 lineage remains in its existing repository records.
- RC1 compliance fix: the source panel now adds a direct **许可 ↗** link to each work's licence rights URL; this is the only behavioural runtime change; the later naming baseline changed only the document title. The public `credits.html` also lists all 68 library works with title, artist/date, licence, credit/modification and source/licence links. It is generated from `library/*/work.json`, counts as source-based public attribution, and is linked from the public entry page.
- New RC1 public images (walkthrough stills and recording posters) are captures of this same runtime; no new external images or AI-generated assets were added. The public entry `index.html` itself is delivery documentation, not a new art asset.
- D086–D088 snapshots remain research archives, not the current default; their original handoffs/evidence remain with the archive. No licence attribution was removed.
- Historical/legal caveat: this is a technical and provenance audit of the records in the repository, not a fresh legal opinion or a re-clearance of external museum terms. It relies on the PD/CC0/CC BY designations and source/rights URLs recorded in each work.json; the original source URLs are exposed for verification.

## Where reviewers can check

- Public list: `graybox-mvp/public/final/studies/living-archive/credits.html` (68 rows; links to source and licence).
- Runtime: open the collection book and expand `沿途图源 · 17 件`; each credit has a source link and a 许可 link.
- Source: `studies/d085/integration/credits.cjs`, `studies/d085/integration/banks.js` (`sources()`), `studies/d085/library/*/work.json`.
