# D031 / actual local performance evidence

Source: `check.json`, actual headless Chrome / 1440×960 CSS viewport, active motion, no video recording. Each region warms up, resets its measurement arrays, then measures two seconds (last up to 80 samples). JavaScript draw time includes script/render submission, **not GPU elapsed time**. Frame intervals depend on the local browser/OS scheduling and are not a controlled hardware benchmark. Earlier runs observed 16.7 ms and occasional 50 ms frames; retain their reports rather than selecting only the fastest result. No universal 60 FPS or phone-performance claim.

| e | Render size / DPR | Samples | Frame p50 / p95 ms | JS draw p50 / p95 ms | Triangles / calls |
| --- | --- | --- | --- | --- | --- |
| -6 | 1440×960 / DPR 1 | 80 | 16.70 / 33.40 | 1.90 / 3.50 | 139,188 / 147 |
| -2 | 1440×960 / DPR 1 | 80 | 16.70 / 50.00 | 4.50 / 6.30 | 465,804 / 287 |
| 2.12 | 1440×960 / DPR 1 | 79 | 16.70 / 50.00 | 1.80 / 3.00 | 304,476 / 132 |
| 4.65 | 1440×960 / DPR 1 | 80 | 16.70 / 16.70 | 3.20 / 4.60 | 33,344 / 71 |
| 6 | 1440×960 / DPR 1 | 80 | 16.70 / 16.80 | 2.00 / 3.20 | 13,632 / 20 |

Latest inspected peak named view: 472,892 triangles; 288 calls (not necessarily the same view). Uploaded geometry/texture counts remain 412 / 31 after repeated full-region trips. Thirty-two bounded motion channels; ten source images; twenty ink textures. Canvas RGBA8+mip estimate 45.19 MiB excludes shadow map, driver formats and geometry buffers. This is an estimate, not measured GPU memory. Actual texture sizes are listed in the JSON.

Optimizations: F glyphs use actual fixed curve samples rather than filling caches with continuously changing parameters; static shadow depth is cached; matte lamina use diffuse shading with hidden `?pbr=1` comparison; exterior geometry retires behind the material crossing; subpixel/frustum/depth residency and a DPR/render-pixel cap bound work. No material-space or data-source reconstruction for performance. The fixed-source kernel remains unchanged.

Recorded journey is separately actual 1280×800 native capture. Recording and diagnostic browser runs are not identical performance conditions. The first PBR/overdraw report and a premature-cut terrain layout remain under `experiments/`. Cleanup flags are preserved in every report; occasional owned-browser shutdown recovery is not renamed clean teardown.
