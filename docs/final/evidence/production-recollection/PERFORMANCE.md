# Actual local performance / D032

Final complete regression PASS; cleanup {'forcedOwnedProcessCleanup': False}.

Uploaded geometries: 506; textures: 24; bounded motion channels: 45; scene image sources: 10. Eleven complete originals decode in the reader. RGBA8+mip image/ink estimate: 41.13 MiB, excluding shadow, geometry buffers and driver overhead; this is not measured GPU allocation.

| e | CSS/render size | frame p50 / p95 ms | JS draw p50 / p95 ms | calls | triangles |
|---|---|---|---|---|---|
| -6 | 1440×960 / [1440, 960] | 16.70 / 16.80 | 2.10 / 3.40 | 144 | 138996 |
| -2 | 1440×960 / [1440, 960] | 16.70 / 16.80 | 2.70 / 4.00 | 199 | 417996 |
| 2.12 | 1440×960 / [1440, 960] | 16.70 / 33.40 | 1.50 / 2.60 | 126 | 302940 |
| 4.65 | 1440×960 / [1440, 960] | 16.70 / 16.80 | 4.30 / 5.50 | 150 | 84736 |
| 6 | 1440×960 / [1440, 960] | 16.70 / 16.80 | 2.70 / 4.50 | 26 | 12672 |

These are actual local Chrome samples at the reported viewport/DPR. Frame intervals were about 33.3 ms. JS draw is CPU submission, not GPU timing. No universal 60 FPS/mobile claim. Named-view peak: 424892 triangles / 200 calls; peaks may occur in different views. Raw arrays/statistics remain in check.json.
