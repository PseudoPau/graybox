# Iteration 06 — Suprematist composition / seeded spatial grammar

2026-12-05. Source: author’s request to incorporate the composition of Malevich’s thirty-four drawings, preferably through PCG. This is a runnable art study within Stage 02, not a new concept phase or aesthetic acceptance. Evidence Map restructuring remains parked.

## Source and limits

- [MoMA: Suprematizm. 34 risunka, 1920](https://www.moma.org/collection/works/11073): the specific UNOVIS, Vitebsk book. Its collection record counts 35 lithographed illustrations **including the cover**. The title refers to the thirty-four drawings. MoMA describes a visual survey of simple geometric elements and their combinations.
- [Artists • Bookworks: facsimile edition](https://artistsbookworks.co.uk/kazimir-malevich/): publisher’s account of the original-based facsimile and later translation. This establishes the particular book, not a generic association with all Suprematist paintings.

The record, image links and available image-search captions were consulted. External browser attempts to render original-resolution book images timed out. Complete plate-by-plate visual inspection remains outstanding. No claim to have inspected all thirty-four originals, reconstructed a particular plate, or recovered Malevich’s generative process. No external scan or reference image is shipped as Graybox content.

## Actual implementation

Entry: [The World](http://127.0.0.1:4350/final/index.html). From 0, hold S / ↓ to move outward; release around 3 or 6 to inspect. At 9, W / ↑ returns. There are no new shortcuts or controls.

`config.js` assigns nine outer representations (+1…+9) a family, principal angle, economy and handedness. `suprematist-model.js` builds bounded original records from those values and the existing seed:

- **Diagonal:** one dominant long/short axis relationship, an independent square counterweight, secondary marks following the principal or perpendicular direction.
- **Balance:** unequal square/circle/bar groups around a central interval.
- **Dispersed:** separated line, plane and wedge weights with fewer local companions.

These names describe Graybox’s new rules, not categories attributed to the original book. New wedge geometry is an implementation choice. Variation is restrained to local companions, depth, thickness and unfolding; every major relationship is authored. Geometry is black/gray with warm shallow cut edges. No random rectangular cloud, colored-painting theme, or array of thirty-four invented “originals”.

Macro slabs and the repeated structural pickets yield to this grammar. Terrain keeps its cut bank and material strata, with geometric weights intersecting or partly occluded by the bank. The entry black square and negative-scale material worlds retain their identities. Existing close cropped edges and distant fields preserve different depth roles; macro/structural line fields are quieter and have fewer marks.

The finite generator returns at most 18 objects per composition. An oriented bound rejects elements intruding into the central interval. Meshes reuse the existing box; circles and wedges use bounded layer-owned geometry. Seeded positions do not change with time. Small depth/angle separation derives only from relative exponent; it reconstructs on return, including after layer disposal/rebuild. Existing layer fades retire enlarged middle objects; coarse square/bar/wedge witnesses lead into the next material. Resource ownership and lazy retirement are unchanged.

## Verification / visual judgment

The dedicated model suite checks build-order independence, different seed variation, family/budget bounds, lower boundary density, a clear central interval throughout unfolding, continuity and exact reconstruction. The full browser journey additionally compares the first three actual generated mesh transforms per visible layer against the pure seed/scale model at sampled coordinates, then checks exact macro reconstruction after a full return. This tests renderer wiring as well as generator output.

Actual local screenshots at +3, +6 and +9 were inspected. At +6, the principal diagonal and counterweight read clearly; +3 mixes black geometric forms with cut terrain; +9 is sparse. This is engineering visual review, not author acceptance. The present fine contour field, material palette and limited three-family range remain candidates for further calibration against the original plates. Performance counters are sampled, not a device/FPS certification.

Final results and actual screenshots are retained in [iteration 06 evidence](evidence/iteration-06/README.md). Earlier study/source commits remain intact. No public service, publication, remote push or main merge is included.
