# Graybox — Experience & Rhythm / iteration 08

2026-12-05. Author requests quality and rhythm, not more content or a new mechanism. This is a three-fragment continuous test, with two differentiated events, awaiting author experience evaluation before corridor propagation.

## Actual audit

The existing World uses nineteen representations, repeated role fades and equal integer anchor spacing. The last two-scene study improved the centred square/authored base but still used common cropped foreground cuts, shared distant contours and one opening/fade interval. Material/field templates alone did not author duration, intensity or a different task for each passage. Fine-detail density and lighting remained too similar. Automated movement checks cannot establish perceived rhythm.

Preserve default World and `?study=field`. The new [rhythm interval](http://127.0.0.1:4350/final/index.html?study=rhythm) reuses suspended architecture → paper interior → ink/fiber. It disables the common cropped-cut/drawing apparatus for this study; it does not globally replace the renderer or nineteen-scene content.

## Experience Score

Coordinates below use inward distance `s = −exponent`. Same W/↑, S/↓, wheel, limited observation. Bounds: exponent +0.55…−2.2. Read-only temporary diagnostics: append `&debug=1`.

| Fragment / anchor | Responsibility | Authored space / composition | Reused material / density |
| --- | --- | --- | --- |
| Open field / 0 | Cruise + recognisable square/place landmark; breathing room before event | Asymmetrical wall, platform, transverse member and separate plane around the square; wide 46° view; square side 1.45 | Existing architecture hosts, stone/paper textures; 10 local seam details; no outer fiber cloud |
| Compressed interior / −0.85 | Material becomes enclosing environment; longer residence before the next release | Close paper walls, low ceiling/floor, reduced depth/clearance; smaller square side 0.72; 42° view | Existing paper-interior seed/fiber function, 90 fibers, 14 grains, two strands; 24 host-local details |
| Expanded inscription / −2.2 | Release + reorientation; matter becomes trace/geometry/symbol | Sparse shallow planes, spatial corner lines and notation, cool background, larger depth, 47° view; square side 1.35 | Existing ink/fiber representation reduced to 24 fibers, no grains/strands; eight host details; existing label renderer, three new formula/text marks |

The 0.85 and 1.35 coordinate intervals are intentionally unequal. Scored channels are explicit configuration arrays in `experience-score.js`: pressure, light/exposure, FOV, depth, skin, notation. Field clearance and observation-parallax amplitude derive from pressure. Baseline layout/colour remains authored in `rhythm-config.js`; PCG does not choose a primary composition.

| Event | Approach / gather | Cross | Release / reorient | Difference |
| --- | --- | --- | --- | --- |
| 01 / physical aperture, s 0.12…0.82 | Square grows from object to a near boundary; pressure peaks around 0.34 | Physical square pieces open, exposing the next smaller square/enclosure; FOV narrows around 0.4 | Dimming peaks later, around 0.5; pressure relaxes before settling in the paper enclosure | Compact, strong clearance change; object becomes the surrounding threshold |
| 02 / inscription, s 1.12…2.12 | Material enclosure holds longer; smaller pressure crest around 1.48 | Same-host geometric outlines gain strength while skins recede; central aperture opens on a different schedule | Depth/brightness rise around 1.82…1.94; sparse notation remains after most skin has gone | Broader, less compressed; entity becomes boundary/trace and then a graphic field |

Events have approach, gather, cross, release and reorient phases. Adjacent roots coexist in finite score ranges; no permanent overlay of all worlds. The second event’s outline uses the **same host geometry, position and transform** as its material, not a disconnected decorative line texture. It answers the observed weakness of merely fading one scene into another.

## Control and implementation limits

Every state is a pure function of exponent. A compact smooth displacement changes the **visual** scale coordinate only (amplitudes 0.065 / 0.11; reduced-motion 0.025 / 0.04). Its derivative stays positive, about 0.63…1.37: continuous input visibly gathers/releases, never reverses travel or locks input. Navigation integration, speed, stop and reverse are unchanged. There is no timer, queued cinematic, camera path or compulsory completion. Pause at any scale and inspect the resulting space.

Pressure, exposure, FOV, depth and representation peaks are intentionally offset. Limited observation stays within the existing caps; compression reduces its parallax amplitude rather than adding free movement. Camera distance remains fixed. Brightness/background are simple lighting controls, not a postprocessing stack. This prototype uses deterministic geometric/material changes, not physics or a timeline editor.

Scope/cost: 59 source lines in two new runtime modules (`experience-score.js`, `rhythm-config.js`), optional hooks in the current scene/field code and study-specific UI text/read-only debug output. No dependency, engine rewrite, media download, new service or core navigation. The three nearby layers remain under the existing lazy ownership/disposal system. Same-host outline geometry is shared within each layer. Existing procedural textures and label canvases are reused; only three new notation canvases are needed. This is an authored short score, not a general sequencing/PCG editor.

## Validation / remaining judgment

Model checks cover unequal fragment intervals and duties, bounded continuous channels, monotone visual mapping/reduced motion, asynchronous peaks, all five phases of each event and reconstruction. Browser checks use real continuous W input through all fragments, freeze inside both events, reverse immediately, verify actual host transforms/representation opacities/FOV/exposure against the score, recenter observation, read About and return from both bounds. Actual video/screenshot evidence is recorded, not a concept mockup.

See [iteration 08 evidence](evidence/iteration-08/README.md) for the actual final reports and frames. Three compositions are visually distinct in the engineering review; author evaluation of perceived pulse, spatial quality and the overall score remains necessary. No claim of aesthetic acceptance, full-corridor arrangement, real public-board completion, mobile certification or release. The earlier two-scene code snapshot `631be7c` is verified on the GitHub development branch. Main remains unchanged.

The first concurrent browser rerun generated its final frames but stalled during fixture teardown, so it was not reported as complete. A small test-only session helper now owns the browser server/process explicitly, disconnects the protocol before process cleanup, and bounds teardown waits. Only the two known stalled test Node processes were stopped; the user’s browser was not closed. Sequential two-scene regression then completed normally. This is a test-fixture change, not an additional product feature or a claim of a proven renderer root cause.

The native Playwright recording context then reproduced a teardown timeout even though all three interaction groups passed. The final recorder captures actual Chrome screencast frames only during the constant-input journey, records their timestamps, closes the owned test browser, and uses the already installed Playwright FFmpeg to encode those frame intervals into WebM. No new codec dependency or artwork mechanism. The final report includes frame count and actual captured duration; paused-composition checks are captured as separate screenshots. Failed/incomplete fixture runs are not labeled final passes.

A separate unload diagnostic completed both explicit artwork disposal and navigation to `about:blank`, followed by normal process exit. The fixture now unloads its live WebGL pages before terminating Chrome, keeping bounded cleanup and reporting cleanup failures as failures. This addresses the observed shutdown sequence; it is not claimed to establish a general Chrome/renderer root cause. The installed recording binary supports JPEG image pipes but not the concat demuxer; final encoding resamples actual timestamped frames to 30 fps through that supported JPEG pipe (timing quantisation within one output frame). No concept frames or generated motion are inserted.

Final rerun: **18/18 model checks**, **three rhythm browser groups PASS**, and **preserved two-scene regression PASS**, with zero browser/HTTP errors. Explicit screencast-session detach and bounded owned-process cleanup are part of the final fixture. Actual artwork disposal and ordinary page unload were also independently checked. Final video contains 77 captured frames over approximately 6.37 seconds, encoded at 30 fps by original timestamp sampling; it is about 530 KB. The final report does not infer GPU/FPS performance from capture cadence. Sampled paused-frame draw calls peak at 87 with at most three resident layers. Earlier failed fixture runs are retained as a documented limitation/cost, not included in passing counts.
