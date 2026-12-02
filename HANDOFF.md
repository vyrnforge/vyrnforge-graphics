# Initial owner handoff — historical provisioning record

These steps describe the original bootstrap, not current setup instructions. The independent lockfile and protected main ci-gate are established; see [MIGRATION.md](MIGRATION.md) and [README.md](README.md) for current evidence and setup. Do not reapply administrative provisioning as ordinary development.
1. Review bootstrap v2 payloads and run base and actions apply/verify in the local bootstrap directory. Do not apply protection yet.
2. Clone the independent repository, use .node-version and pinned pnpm, generate pnpm-lock.yaml with pnpm install --lockfile-only. Review dependency resolutions and commit the lockfile only on a bootstrap branch. Do not copy the UI lockfile.
3. Run frozen install, pnpm verify:candidate, and node tooling/verify-boundaries.mjs locally. Open a PR. CI runs candidate verification including Chromium and Firefox/WebKit. Fix any failures before merging. The initial missing-lockfile workflow fails intentionally.
4. Merge only a green PR; confirm ci-gate is successful on main. Apply/verify protect stage with that exact successful main SHA. Review organization-level policy and security features separately.
5. Review VG-08/09/11 and acceptance evidence. At initial handoff no public npm release, Pages deployment, engine redesign, or removal of original UI SDK was authorized. The later separately authorized UI retirement is recorded in MIGRATION.md; this historical instruction does not undo it. Physical GPU, performance and docs transition remain outstanding.
