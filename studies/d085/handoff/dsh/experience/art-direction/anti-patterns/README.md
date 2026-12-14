# Anti-patterns observed in D085 (do not repeat)

1. **Giant floating cutout card** — the removed blue waterfall at 4.6 and the huge white set square/T-square in E01. Even with alpha, a frontal rectangle reads as a poster, not shore contact. Fix: shared shore datum, scale down, lower to bank, or use only a cropped contour.
2. **Black scaffold as a stand-in for “piranesi”** — the deleted B-003 rack (5.955). If the source is a spatial construction, build the relation (stair/bridge/occlusion) rather than a generic lattice.
3. **Repeated whole-bridge texture at multiple depths** — it becomes a wall, not an arcade. Use one arch and its node/recursion, not the whole plate.
4. **Big squares on an arc** — first T02 voussoir pass had oversized blocks floating off the spring line. Tangential, small, same-center blocks only.
5. **Arcs only as a collection celebration** — T03 before/after must have a readable spatial field, not an independent particle burst. Keep the disc/point as center and tie persistence to existing `db.found`.
6. **Adding more loops to a tangle** — T04's inherited 84-loop section 15 was already a hairball. The correct move is reduction/re-seeding; the current candidate is still partial because residual thick hoops remain.
7. **HUD/tutorials that explain the art** — no labels, counters beyond the archive, or forced collection. The viewer must be able to perceive the rule from space and movement.
8. **Copying a protected work as a texture** — use only PD/CC0/CC BY sources in the library; keep credit/license; generated substitutes must not be passed off as historical art.

Each anti-pattern has a baseline/current image under `evidence/art-translation/` or mentions the relevant commit/review in `STATUS.md`.
