# M5-L02 — GPU resource acquisition rollback, 2026-12-02

Tracking [#11](https://github.com/vyrnforge/vyrnforge-graphics/issues/11) and [PR #26](https://github.com/vyrnforge/vyrnforge-graphics/pull/26). Extends [initial mesh and viewport evidence](M5-lifecycle-acquisition.md). Qualified baseline `31279b92fb5e4aada44254a1635f82bda897d735`, [main run 46807608108](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46807608108), 5/5 successful jobs.

## Before: executed failure evidence

Regression-only commit `5a87070e3cbf73987c0b59b1e1acfbcce1ea9873`, [CI run 46809892299](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46809892299), [Linux job 143217157234](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46809892299/job/143217157234) and [Windows job 143217156977](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46809892299/job/143217156977). Both 88/97 tests pass, nine new test groups fail, required gate fails. No source runtime change. Do not merge red head.

The GRAPHICS_GPU_ROLLBACK_V2 receipts are deterministic and identical across lanes. Each case injects an exception before a named operation, a null create result, or explicit unsuccessful compile/link/framebuffer status, then compares handle identity and terminal ownership. Failure count includes any mismatch in throwing, original thrown error, prior ownership, duplicate deletion, recovery or terminal cleanup, not just leaked handles.

| Path | Cases | Failed before | Maximum excess live handles before cleanup |
| --- | ---: | ---: | ---: |
| Basic shader/program/uniform lookup | 24 | 14 | 1 |
| Advanced constructor (4 programs, white texture, instance buffer, quad VAO) | 112 | 21 | 7 |
| Cached texture / mipmaps | 12 | 11 | 1 |
| LDR depth target | 20 | 18 | 3 |
| HDR depth target | 20 | 18 | 3 |
| Shadow depth texture target | 17 | 15 | 2 |
| Color-only target | 15 | 13 | 2 |
| Shadow replacement | 17 | 15 | 2 |
| HDR failure then LDR retry faults | 50 | 48 | 7 |
| Total | 287 | 173 | — |

A null create was silently accepted in multiple paths, incomplete framebuffer cleanup did not handle preceding throws, uniform lookup could leak the linked basic program, and a failed retry could expose a partially populated target array. Shadow replacement was already candidate-first, but candidate construction leaked on failure.

## Bounded correction and ownership policy

- Basic renderer: register every non-null shader immediately, reject null program/shader, clean shader attempts independently, release the program on compile/link/lookup failure. Keep null uniform locations valid (inactive uniform is not allocation failure). Retain compile/link status checks and original thrown exception.
- Advanced constructor: reject null program/shader/instance/quad, record acquired programs before uniform lookups, preserve triggering error through best-effort constructor cleanup. Keep existing public make/renderer APIs.
- Texture: register texture immediately after successful create; release on upload or parameter failure. The cached material texture owns its handle through wrapping and mipmap generation; cache publishes only on successful return, so no entry/bytes accrued on failure.
- RenderTarget: own framebuffer, texture and optional renderbuffer separately; null handle, attachment/upload/parameter error or incomplete status triggers independent rollback and original error. Best-effort unbind of framebuffer; no promise to restore arbitrary external GL binding state. Shadow replacement retains the old handle set if candidate acquisition fails; ordinary successful replacement releases old shadow.
- Resize retains existing policy of releasing old-size targets before allocation, since canvas dimensions have already changed. A private per-attempt array collects three complete targets and is published only when all succeed; failed HDR and failed LDR attempts both release their partial array. Existing HDR-to-LDR fallback stays sticky; if retry fails the array remains empty, so a later allocation/render can retry LDR instead of using incomplete or old-size targets. No blanket retention of incompatible old-sized targets, no extra HDR retry loop.
- Throwing/reentrant delete/dispose and nonthrowing GL error flags (e.g. out of memory signaled only through getError) are not comprehensively handled by this increment. Cleanup while an injected destructor itself throws remains best effort; M5-L03 owns teardown semantics. No new per-operation getError polling, error taxonomy, public API, dependency, version, license, publication or governance change.

## Executed corrected runtime evidence (intermediate head)

Corrected runtime head `3f476cf14c6d8ed5aff2b28eb00db0ed966a6ea4`, [run 46810219990](https://github.com/vyrnforge/vyrnforge-graphics/actions/runs/46810219990), synthetic checkout `7f8606a28b4d285372a93c45ce37bc998226cea7`. Linux and Windows candidate jobs passed 97/97 tests; identical 287/287 new rollback cases, no excess live handles at failure, no duplicates or failed terminal cleanup. All 25 earlier mesh cases still pass. The Chromium job emitted GRAPHICS_GPU_WEBGL_OWNERSHIP_V1: A and B initially 22 outstanding handles apiece (shader delete calls already issued); after resize and shadow replacement A still has 22, with four textures, four framebuffers and one renderbuffer deleted/replaced. A terminal create/delete counts by kind: Program 4/4, Shader 8/8, Texture 10/10, Framebuffer 8/8, Renderbuffer 2/2, Buffer 5/5, VertexArray 2/2 (39/39). B remained unchanged through A teardown and a further successful draw; B terminal counts 4/4, 8/8, 6/6, 4/4, 1/1, 5/5, 2/2 (30/30). Both zero unexpected deletes, null creates, surviving GL objects after explicit program unbind, GL errors. Archive `c738bacf75a1264f967d77a15bd05fe0603114ec55c1643af140a1bee4627d44`, tree `fd54415509a4b3b50979b187b59f49ea5b58be868837abf2042f1aac62e0255d`, dist `0a212f01ed335310f484836cf51bcf17a554e64d27265c6a32308b11f09a22f4`. Exact final PR and main verification remain separate.

## Verification scope

The same nine regression assertions must pass unweakened, with all faults fired, original thrown errors preserved, prior ownership restored, no duplicate deletes, zero terminal handles, and retry recovery. Existing 25 mesh fault cases and all prior viewport, API, docs, packaging, accessibility, benchmark and visual gates remain. The real packed Chromium/SwiftShader check wraps actual context create/delete calls for Program, Shader, Texture, Framebuffer, Renderbuffer, Buffer and VertexArray. Two independent advanced renderers share CPU scene geometry and texture; resize/shadow replacement and teardown of A must not change B's ledger or prevent another draw. Final checks explicitly unbind current program (WebGL deletion can be deferred), require no surviving is* objects, no GL errors, equal create/delete counts and no duplicate or foreign deletes. This is software-context API evidence, not physical driver memory, hardware capability or loss/restoration qualification. Exact PR/main results and hashes are recorded in #11 only after verification. No artifacts uploaded, no approval inferred.

Requirements: VG-06-R05/R08/R10, VG-08 evidence convention. Remaining L03, C02, L04 and other M5 risks in the initial assessment; owner/manual/physical device/release blockers unchanged.
