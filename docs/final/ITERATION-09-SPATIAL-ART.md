# Iteration 09 — Spatial Art Pass

2026-12-05. Source: author's Iteration 09 brief assessing `dc393ea`. **Implemented proposal, technically checked; author art acceptance pending.** No propagation to nineteen fragments, map restructuring, main merge or public release.

## Experience

- [Current speed](http://127.0.0.1:4350/final/index.html?study=spatial) · [nominal 12 seconds](http://127.0.0.1:4350/final/index.html?study=spatial&pace=12) · [nominal 20 seconds](http://127.0.0.1:4350/final/index.html?study=spatial&pace=20).
- [Preserved Iteration 08](http://127.0.0.1:4350/final/index.html?study=rhythm), same renderer and unchanged Score/configuration. Exact historical source also remains at `dc393ea`.
- W/↑ inward, S/↓ outward, release to stop; wheel/trackpad and limited observation remain. Start at 0. The **complete comparison interval** is +0.55 → −2.2: first retreat to the outer boundary, then hold W. Durations are not promises for the 0 → −2.2 entry journey. No autoplay or seek control. `&ui=0` hides overlays for visual review after dismissing onboarding; `&debug=1` retains the existing read-only diagnostics.

## Spatial derivation and actual construction

| Section | Construction before PCG | Spatial relationship / square role |
| --- | --- | --- |
| I, anchor 0 | Asymmetrical height-field ground extending to z=−58; cropped near cut, offset distant cantilever/tower, diagonal span, walking surface, repeated small survey posts and treads | The camera is over a route in a landscape, with near occlusion and diminishing references. The square starts as an object; four physical parts open into the next material. |
| II, −0.85 | Four curled laminae extending from z=−22 to +11 around eye z=8.4; undulating roof/floor and staggered translucent membranes | No closed object's silhouette. Left/right material extends beyond screen; top/bottom enclose the view. 760 short fibers + 192 grains attach to lamina coordinates; 20 longitudinal strands follow the same wall function. Square becomes interrupted material boundary. |
| III, −2.2 | A filled sinusoidal manifold, nine sectional curves, analytic graph image, formula/derivative/domain/string planes at unequal depths | Unlit navy/copper/cream drawing space replaces lit ochre matter. Formula and generated surface coexist. Square becomes the domain boundary and drawn coordinate image, not a black slab or an old object in wireframe. |

The new [working section drawing](evidence/iteration-09/working-sections.svg) records these production choices; it is **new iteration evidence**, not a recovered historical diagram. No external scans or unverified research claims were introduced. The author's Malevich/Kulper/Kiesler reference direction informs composition, depth and mediation without claiming to reproduce a specific drawing.

The material wall is `x = side·(offset + .28 sin(.48z + phase) + .13 cos(2.4u + .2z))`. Surface vertices, strands and local fibers/grains use the same host function. Fixed-seed offsets enrich authored walls; they never select the layout. The representation surface is `(u, 1.45 sin(.55u) cos(.38v), v)` over `[-11,11] × [-15,8]`. The visible equation matches that geometry; its derivative is printed as another spatial text. The family shares bounded trigonometric variation, with different spatial roles and parameters, rather than a new general PCG engine.

## Rhythm and reversibility

The existing `experience-score.js` is unchanged. Entry aperture / pressure / delayed dimming lead into actual surrounding surfaces. The second event keeps the enclosing shell while a filled analytic construction develops in the slit; the shell retires and the representation expands through and beyond the view. The two events thus change physical clearance versus spatial language. Finite root overlap remains from the existing Score, with no forced completion.

Pressure changes **actual shell width**, not just a material effect; depth changes shell extension and the analytic section's depth. Notation gradually unfolds the relation group's vertical extent. All transforms derive from the same scale and original Score. Lighting/background move from pale site to ochre material to navy representation. The navigation camera/axis remains the existing limited observer; section construction changes its relationship to the world. No time-based simulation or hidden input controller was added.

## Experiments and corrections

1. First actual run established enclosure, but old paper maps printed the same tiny phrases across large walls, membrane and buildings. [Actual first interior](evidence/iteration-09/experiments/01-interior-repeated-print.png). Replaced architecture maps with the existing stone texture and made one seeded 512² fibrous map for the interior. No additional downloaded assets.
2. First analytic scene cropped the principal equation offscreen and used a smoothed closed curve for a square domain, making it rounded. [Actual first analytic frame](evidence/iteration-09/experiments/01-relations-cropped.png). Replaced it with a straight-segment boundary and moved/shrank the principal formula. After inspecting the next actual frame, moved it above the sectional curves for reading. Foreground domain text may still crop deliberately; the principal equation remains complete at the inner endpoint.
3. Completed an initial three-pace technical pass, then re-ran the final captures after adjusting formula placement. Only final-version recordings and their report are the current evidence. No passing test was treated as artistic approval.

## Engineering cost and limits

Three small runtime modules (authored scene data, pure surface functions, renderer adapter), narrow opt-in hooks in the existing config/renderer/app, and review-only CSS. Existing Three.js, renderer, canvas texture facility, material/resource ownership, layer lazy loading, instancing, controls and Score are reused. No dependencies, backend changes, services or engine migration. Geometry and textures use existing layer disposal; all three layers fit the existing residency envelope. Fibers/grains use eight instanced batches, rather than individual scene nodes.

These are simple mesh sections and generated images, not realistic material physics or architecture. Lighting has no new shadow/AO pipeline. Translucent surfaces still have normal Three.js sorting limitations during overlap; crossings can look diagrammatic. Texture detail is bounded and may look stretched near the eye. Formulae other than the principal equation are spatial matter, not all simultaneously readable. The second release remains a visible coexistence of an analytic sheet and material enclosure; author judgment is needed on whether this translation feels sufficiently spatial. A faster ~6.7s full interval can be abrupt; slower comparisons are proposals, not a decided default.

## Verification and review gate

See [actual media and machine-readable report](evidence/iteration-09/README.md). Unit checks cover preservation, speed isolation, surface continuity/bounds and reversible section transforms. Real Chrome keyboard journeys check rendered transforms, every phase, stop/reverse, finite observation/recentering, reader suspension, endpoints and narrow/reduced mode. Recordings are actual screencast frames, timestamp-resampled to 30fps; not a GPU/FPS benchmark. Earlier backend/map/full-world browser coverage is not reasserted by this opt-in pass.

Author review: compare hidden-UI images and continuous journeys against 08; evaluate distinct worlds, stopped composition, true enclosure, different transitions and scale perceived without numbers. Only author experience acceptance permits full-axis propagation.
