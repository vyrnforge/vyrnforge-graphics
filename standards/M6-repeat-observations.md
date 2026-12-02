# M6 — Independent hosted repeat observations

2026-12-02; #12. Three separately executed full CI runs, exact same SDK archive/tree/dist, same original/extended workloads and browser versions. Different source checkouts include repository-only M6 work, not SDK byte changes. This is a repeated hosted smoke study, not representative device/product baseline, statistically controlled regression analysis or a performance threshold. No pooling. Full raw arrays and environment/counter evidence remain in linked job logs; no artifact retained.

| Run / browser | Actual runner CPU family | Render-call distributions p50 / p95 / p99 ms (20 samples each, rounded for display) |
| --- | --- | --- |
| [46817343140 / chromium 159.0.8154.6](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242186645) | AMD EPYC 7763 | Canvas2D 4.0/6.9/8.0; SVG 3.9/4.3/4.6; Canvas3D 0.4/1.2/1.5; WebGL2 0.1/0.1/1.3 |
| [46817343140 / firefox 159.0](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242717620) | Intel Xeon Platinum 8573C | Canvas2D 3/6/7; SVG 3/6/7; Canvas3D 1/2/3 |
| [46817343140 / webkit 27.2](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46817343140/job/143242717661) | AMD EPYC 9V74 | Canvas2D 4/8/9; SVG 5/5/5; Canvas3D 1/1/1 |
| [46819917575 / chromium 159.0.8154.6](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46819917575/job/143250799243) | AMD EPYC 9V74 | Canvas2D 2.9/6.2/9.4; SVG 3.0/3.1/3.1; Canvas3D 0.3/0.7/1.1; WebGL2 0.0/0.3/1.3 |
| [46819917575 / firefox 159.0](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46819917575/job/143251196592) | Intel Xeon 6975P-C | Canvas2D 3/5/5; SVG 3/6/6; Canvas3D 1/1/2 |
| [46819917575 / webkit 27.2](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46819917575/job/143251196493) | AMD EPYC 9V74 | Canvas2D 5/5/7; SVG 5/6/6; Canvas3D 1/1/2 |
| [46822901751 / chromium 159.0.8154.6](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46822901751/job/143260748896) | AMD EPYC 9V45 | Canvas2D 2.0/3.5/3.7; SVG 1.9/2.0/2.1; Canvas3D 0.2/0.6/0.8; WebGL2 0.0/0.1/0.1 |
| [46822901751 / firefox 159.0](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46822901751/job/143261131768) | AMD EPYC 9V74 | Canvas2D 4/5/9; SVG 4/6/9; Canvas3D 1/1/2 |
| [46822901751 / webkit 27.2](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46822901751/job/143261131826) | AMD EPYC 7763 | Canvas2D 6/7/7; SVG 6/7/8; Canvas3D 1/1/1 |

30 original reports, 600 measured render-call samples; 48 extended reports, 144 fresh contexts in their respective browser processes, 1440 measured workload cycles. No independent physical devices or process memory claimed. Different CPUs and runner conditions may affect timing; a quantized zero is not zero execution time. Same SDK bytes alone do not justify pooling or a regression claim. Keep full original scope (CPU wall call, not completed GPU work or presentation); no product workload, latency, frame cadence, resource target or threshold approved. The actual bounded 120-cycle M6 study is separate, see [M6-visual-churn.md](M6-visual-churn.md). Product/quality owners must agree representative scope and configuration before production qualification.

Raw logs contain full source/run/toolchain and lock/digest provenance. Archive SHA-256 `f42672fb0b6cf29d08dd0d8e650e48abd7bb2b41bb411c463e8d62fd226d457d`. No private retention or release authority inferred.
