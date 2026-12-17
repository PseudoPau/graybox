# RC1 · release and rollback plan

## Acceptance record and execution

On 2026-12-17 the author accepted the full experience and performance threshold and authorized public release. Under that authorization the public entry and homepage were published to `gh-pages`, the `main` README/STATUS were updated, and the scene catalogue candidate was applied to the RC1 source. The same day the author set the final naming baseline: Graybox is the practice; Gray Books: Living Archive is the full work title; Living Archive is its current chapter; RC1/D090 are engineering records. The public work title, experience entry, runtime document title and current navigation were revised accordingly. The full `studies/d085` source, build and handoff/evidence remain on `release/living-archive-rc1` and are not merged wholesale into `main`. The preconditions below are retained as the pre-release plan; Codex/Dot source integration remains a separate follow-up.

## Preconditions

1. Author records acceptance in `RC1-AUTHOR-ACCEPTANCE.md`.
2. Codex/Dot confirms the integration order for the release content and no conflicting mainline changes.
3. Public entry and homepage candidate are reviewed together; the previous `gh-pages` head remains available.
4. No deployment occurs from the automated agent without explicit authorization.

## Rollback points

| Surface | Current head before RC1 deployment | Rollback |
| --- | --- | --- |
| `main` | `b108c8f7938b21f1fc07c2aef3679953075e56c3` | restore/revert to recorded head if integration fails |
| `gh-pages` | `2276b74cf1f19f0ea20fe90159579aeb01ca3e4b` | restore this ref/tree; previous site returns |
| D090 candidate | `2f170948414914ed821d2c5a29e465778d8a85ee` | frozen fallback if RC1 product/build is rejected |
| RC1 branch | `release/living-archive-rc1` final SHA | retained separately for review/rollback |

## Deployment outline (after acceptance)

1. **Main**: integrate the RC1 source/public-entry files and the approved README/STATUS/scenes candidates through Codex/Dot's normal process. Preserve main's current editorial narrative; do not overwrite it with the D085 branch README.
2. **gh-pages**: publish `graybox-mvp/public/final/studies/living-archive/` exactly as built, then apply the homepage candidate `release/living-archive-rc1/candidates/gh-pages-index.html`. Do not change unrelated editorial assets.
3. **Post-deploy checks**: perform live checks for direct entry, iframe entry, standalone download, credits/licence links, two-file plan-data loading under the deployed subpath, 36/36 collection and manuscript loop on the live site.

## Rollback procedure

- **gh-pages failure**: restore the `gh-pages` branch to `2276b74…` (or revert the deployment commit); the public entry directory can remain unreferenced and be removed in a later cleanup. Existing previous site remains functional.
- **main failure**: revert the integration to `b108c8f…` or revert the specific merge/commit; source is not a dependency of old site entry.
- **runtime decision reversal**: return to frozen D090 `2f170948…`; it is the last accepted integration baseline.
- **User data**: RC1 adds no new storage key or migration. `graybooks.archive.1` remains the same key; reset still clears `found`/`imprint` and keeps sealed manuscripts. No server data is created.
- **Build rollback**: rebuild old source from the recorded branch/commit using the same pinned dependencies; do not hand-edit generated HTML.

## Evidence after rollback

Keep the RC1 evidence directory and this plan; do not delete old evidence or D086–D088 research snapshots. Preserve failed checks/mismatches rather than replacing them.
