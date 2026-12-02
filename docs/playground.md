# Independent playground architecture — local evaluation

No deployment. M4 issue #10. Fixed, reviewed native-first fixtures; optional React examples remain separate and are not bundled into the native pages. No UI portal, arbitrary code execution, remote assets or third-party runtime.

## Local preview and verification

From the repository root, use the pinned toolchain, frozen install and existing candidate verifier. For a local loopback-only preview after candidate verification run:

- `pnpm --filter @vyrnforge/graphics exec node tests/verify-candidate.mjs --docs-preview`
- Open the printed 127.0.0.1 URL in your own browser. Stop with Ctrl+C; the verifier removes temporary output and archive. Preview is prohibited in CI. No public interface, tunnel, upload or retention is authorized.

The normal `pnpm verify:candidate` / `pnpm test:browser` path builds the SDK once and packs once, extracts the private candidate, builds the static site twice in separate output directories, checks identical output bytes and deletes temporary files. The two native ESM demo bundles resolve public entrypoints from extracted bytes; esbuild input receipts reject opposite engine, React, source SDK and unexpected inputs. Type-checked mount examples are copied into the isolated consumer and checked again against the extracted package declarations. The seven navigation pages use a deliberately limited escaped Markdown renderer (headings, paragraphs, simple lists, pipe tables, links, code and bold); no raw HTML execution or general Markdown promise. Repo source links target the exact checkout; only reviewed inventory/support JSON and the extracted license are copied, not historical adoption documents. No automatic external requests. The private site includes a provenance record, no source maps or archive files.

## Interaction and validation

Native 2D: mount a circle, move, pick/select with pointer or equivalent button, switch Canvas/SVG, clear selection, reset and unmount. Native 3D: mount a box in degraded Canvas, rotate, pick/select, choose requested backend and inspect actual backend, reset to Canvas and unmount. WebGL2 remains experimental; auto may choose Canvas or WebGL. Each mount owns a viewport, listener and subscription; remove these on unmount/navigation, preserve caller ownership of scene/camera, render on demand. No global engine instance. Static native controls and descriptions provide non-pointer alternatives; accessibility labels, skip link, focus and responsive checks are scoped smoke only.

CI checks output inventory, source/lock/archive/tree/dist/toolchain provenance, two-build identity, exact site digest across Linux/Windows and all Linux browser lanes, seven routes at desktop and narrow width, mount/mutation/picking/keyboard selection/backend/reset/resize/unmount/remount/actual pagehide cleanup in Chromium, Firefox and WebKit. Browser checks use only exact generated static bytes through an allowlisted loopback server. Record GRAPHICS_DOCS_SITE_V1 and GRAPHICS_DOCS_BROWSER_V1 receipts; no output uploaded. The site digest includes checkout provenance, so PR and squash main builds have distinct site identity even if sources and bundles match. Same checkout/config must reproduce exactly. This is not an externally promoted site, broad accessibility, physical GPU or supported browser range claim.

Next: full source-backed member contracts, optional React playground bundles and expanded examples, manual accessibility and actual private promotion only if separately authorized. See [M3 artifact plan](../standards/M3-artifact-qualification.md).
