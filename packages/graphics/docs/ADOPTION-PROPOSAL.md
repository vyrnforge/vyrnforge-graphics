# Graphics distribution boundary — proposed architecture decision

Status: Proposed; not a canonical approval or public release.

Reference: [Approved Package Architecture & Dependency Graph](https://docs.google.com/document/d/1Nv8s6vHnTxEzlqFP8RhEiu1GsB1DiUuAs3FOPhyq-bo/edit). Sections 2, 7.1 and 14 permit additional package boundaries only for a distinct consumer-facing responsibility requiring an independent lifecycle and explicit architecture revision.

## Decision proposed
Maintain the existing seven-package UI dependency graph. Recognize Graphics as a private independently verified evaluation package first. For a future approved public distribution, establish an independent native engine package with granular 2D/3D imports and explicitly decide React projection: native SDK owns rendering, React port owns framework integration. No framework ports depend on each other. No graphics code in ordinary UI entrypoints. Do not broaden Core into a renderer or Web into a universal runtime. Angular/Vue are deferred.

## Why
Graphics serves independent consumers (visualization, technical diagrams, simulation, games) and has GPU, memory, asset, browser and rendering-specific lifecycle requirements. Its optional distribution boundary avoids adding engine cost to standard UI consumers. This is a distinct use case, not one package per UI component.

## Implemented private validation
Candidate changes select the required packed-package verification lane. An explicit candidate verifier runs built SDK tests, strict compiler, exact local tarball consumers with and without React, and Chromium behavior in CI. Unknown package names still fail. Public workspace, public dependency graph, release closure and license restrictions remain unchanged. Dedicated three-browser workflow supplies additional evidence. No registry upload.

## Approval and completion conditions
Approve the public package graph and source ownership/projection in the canonical architecture, then update public package model, workspace/lockfile/Nx, export/API report and release contracts together. Confirm supported physical GPU/browser matrix, accessibility and performance targets on real applications, and commercial distribution permission. No claim of stable/public release based solely on passing private evaluation CI.
