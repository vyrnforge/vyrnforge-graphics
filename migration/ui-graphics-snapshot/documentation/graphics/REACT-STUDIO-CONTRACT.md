# React documentation studio — reference implementation

Status: implementation candidate; not a new public package or an amendment to approved component contracts.

## Responsibilities

The React guide is playground-first: the actual executable studio is the default interaction surface, with progressive task-based examples and API references supporting it. Each studio owns its typed configuration, validation, presets, runtime mapping and generated consumer source. The documentation app may reuse presentation slots and small deterministic helpers; it must not become a universal component runtime. Existing Component Playground adapters remain intact.

- Preview must use the actual implementation, not a simulation.
- Presets and reset restore the initial configuration; object selection and playback time are transient. Code exports reproduce the configured starting scene, not the live elapsed animation frame.
- Controls must have accessible labels and ordinary keyboard operation. Selection has a non-pointer alternative. Motion starts paused and is explicitly initiated.
- The workspace uses VyrnForge token-driven surfaces and existing public components, and reflows into a single column when narrow.
- Source is copyable React TypeScript using candidate package entry points; do not copy internal studio infrastructure into applications.
- Event history is bounded. Renderer metrics are measured at runtime; CPU submission is not GPU duration or FPS. Requested backend and actual backend are distinct.
- Graphics remains an unpublished evaluation package. Following the user's request for a real playground on the normal documentation website, the default React docs build includes narrowly scoped executable browser demos; visitors can inspect/download their browser bundles. This does not approve npm publication, stable adoption, workspace registration, or public Native Web demos. The native preview flag is not access control.

## Evidence and rollout

Start with React 3D as the reference. Verify strict compilation, default React browser demo and native opt-in boundaries, generated source configuration, browser interactions, responsiveness, keyboard operation and actual-size visual review. The 3D reference has passed candidate and repository CI at 8b08edac; 2D adopts the same private workspace and developer-tools presentation in this review candidate. Neither visual approval nor canonical adoption is inferred from passing CI. After visual acceptance, align other studio adapters incrementally without replacing their public contracts or verified behavior. Native guides remain available and the seven-package public architecture stays unchanged.

Canonical architecture: [Package Architecture](https://docs.google.com/document/d/1Nv8s6vHnTxEzlqFP8RhEiu1GsB1DiUuAs3FOPhyq-bo/edit), [Testing & Conformance](https://docs.google.com/document/d/1_heW8tGt61-_yx_wYQCq30pefdR3_UQAyu-cEHg4YoM/edit), [Accessibility & Interaction](https://docs.google.com/document/d/1r660FeFPUY4YBuWJ5fW-dTMtgVHbyFYAIAqRQDRo90o/edit), [Visual Design Language](https://docs.google.com/document/d/1r7O3zo2DLl-4NO2j1znEHLWtk_5oB0xJ455QU1HUnLU/edit).

## Scope of this review

The shared workspace and developer-tools panel serve both dimensions. The 2D studio exposes Canvas/SVG, vector paths, solid/gradient paint, transforms, annotation ordering, camera pan/zoom and tilemap workload. Its annotation has fixed geometry and style; the inspector edits artwork. Sprite guidance is source-only. The 3D studio has object, camera and conditional lighting controls. Both export starting-scene code, not editor UI or transient selection. Full-width React preview and embedded playground are available in the default build. Source and task cards follow the workspace; Native Web previews remain opt-in. Existing Component Playground behavior is intentionally untouched pending visual acceptance and a separate impact review.

## Default-portal acceptance

The default build must produce both real React preview bundles and frames, and the guide must expose a working viewport before the learning cards. Test the actual guide route rather than only the standalone preview. Verify geometry changes update generated code, the viewport is reached without scrolling past lessons, mobile reflow, keyboard operation, and actual-size screenshots. The sandbox remains isolated; only bounded size reports from the matching iframe are accepted. No registry or package architecture change is implied.
