# RC1 · performance

**Method**: Chrome 159 headless, 1440×900 or 1100×700, `--use-angle=metal --enable-gpu --ignore-gpu-blocklist`; renderer `ANGLE (Intel, ANGLE Metal Renderer: Intel(R) UHD Graphics 630)`; ordinary 1× route through `#begin`, no debug/seek. rAF intervals from route start to pos≥17.85, first two dropped; bins are 0.5-pos bands. Raw: `evidence/performance/full-1100x700.json`, `full-1440x900.json`.

| viewport | intervals | median | p95 | mean | max | >50 ms | >100 ms | load |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1100×700 | 6641 | 16.7 ms | 33.4 ms | 20.541 ms | 400.1 ms | 44 | 16 | 4.01 s |
| 1440×900 | 5048 | 16.8 ms | 50.0 ms | 27.280 ms | 583.4 ms | 444 | 21 | 5.01 s |

## Slow bands and stalls

- **1100×700**: bands 1.5–3.5 and 4.5–7.5 show p95 33.4ms (≈30fps) with medians mostly16.7; the longest frames are at positions 9.02 (400ms), 8.11 (350ms), 1.48 (250ms), 13.56 (233ms), 0.80 (217ms). The 4.0–4.5 band has median33.3.
- **1440×900**: bands 0–0.5 p95 50ms; 1.5–2 median49.9/p95 50.1, 2–2.5 median33.4/p95 66.6, 3–7.5 median33.4/p95 50.1; longest at 1.48 (583ms), 8.11 (450ms), 9.02 (433ms), 1.02 (333ms), 0.80 (317ms). The larger window clearly raises the tail on this Intel iGPU and produces broad ~33ms stretches in the early route.

**Do not describe this as stable 60fps.** The medians are 16.7/16.8ms, but the p95 values and >50ms counts show persistent slow bands and stream hitches. The earlier D090 full-route sample recorded p95 33.4ms at1440×900; this RC1 run measured a higher tail. The only runtime code difference is the source-panel licence link, so no causal claim is made; GPU/session variability remains possible. A second 1440 attempt was not completed and is not used here. A public 60fps claim would require a new target/device pass. The later final-naming edit changed only the generated document title; these performance measurements were taken on the acceptance build.

Headful Chrome on the same MacBook at 1100×700 loaded the page and accepted start/wheel interaction (`evidence/compatibility-headful.json`); it reported the same Intel UHD630 renderer. No headful full-route performance run was performed.
