# Study 001 / S4 review — 2026-12-09

Reviewed WP02 commit `406f255f9a75ad84e1fadbba2e1f139a738d402a`, the lab evidence and check script. Author feedback in Graybox-chat: “视觉效果还可以，像是层积盐，一层一层的。我看着还行。” This is positive provisional feedback on the specimen, not finished artwork or integration acceptance.

## Judgment

Keep kernel v0.1 and existing presets as a working baseline. The salt-like layered reading is an interesting material identity in its own right, not necessarily a defect against paper reference. Real stacked geometry, coherent shared strata, distinguishable colour bands and readable thickness have been demonstrated. The first kernel-to-lab transfer is demonstrated: DSH reports Node suite 6/6 and lab/baseline checks passing; ChatGPT reviewed screenshots, did not independently rerun them.

Remaining geometry differences from storyboard: regular inter-layer spacing, predominantly parallel silhouettes, nearly rectangular ends, subdued edge notches and no true overfold; smooth normals produce rounded/beveled-looking rims. These are limits of the current shape family, not grounds to discard it. Do not immediately optimize geometry to force a paper reading. Preserve a salt/mineral preset candidate; paper and mineral treatments can share geometry.

## Evidence correction

In `scripts/check-paper-geology-lab.cjs`, camPos('near') is followed by camPos('far'), then shot('01-near') without resetting near. Archived 01-near and 03-far both show far selected and nearly identical views. Correct capture by explicitly selecting near before shot; record camera/config with each image; preserve prior evidence with correction note. D042 control is a labelled approximation, not exact D042; do not claim superiority to actual D042 from it.

## Next: S5, not scene expansion

D045 governs: methodology checkpoint 2026-12-11; retain straight world path and do not rush +4 changes. Three official example modules approved where needed; Blender absent locally. Use same specimen, same geometry/seed/camera/light baseline and isolate material changes. Suggested comparisons: untextured existing control; mineral/salt-like surface (granular colour/roughness, subtle micro-normal); fibrous paper surface (directional fibers, edge grain, controlled cavity/contact shadows). Test material and light independently; distinguish maps from true geometry. Then S6 near→far continuous motion, stop/reverse and record. Keep v0.1 intact; if geometry revision is warranted after material results, make a versioned candidate with meaningful morphological diversity rather than more uniform noise. No new external assets or aesthetic claims without provenance and evidence.

S4 reviewed; S5/S6 pending. This note is ChatGPT's proposed production choice based on the author's provisional feedback, not a separate author approval of specific presets.
