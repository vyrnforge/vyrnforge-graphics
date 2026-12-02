# API inventory

[Named export inventory](inventory.json) records all twelve manifest entrypoints, each named symbol's declaration origin and runtime/type-only classification. A class has a runtime value and may also be used as a type; runtime does not mean type absence. Aliases preserve the original declaration name. The inventory is a dated snapshot of current source, verified by TypeScript's built declaration module exports and actual ESM namespace imports in the candidate tests. No declaration or runtime symbol is added, removed or reclassified by documentation. This is not a member-level signature, overload, semantic or stable ABI guarantee.

| Path | Runtime names | Type-only names |
| --- | ---: | ---: |
| `.` | 31 | 20 |
| `./core` | 7 | 6 |
| `./rendering` | 9 | 4 |
| `./spatial` | 7 | 2 |
| `./advanced` | 6 | 2 |
| `./viewport` | 2 | 6 |
| `./web-component` | 1 | 1 |
| `./react` | 1 | 2 |
| `./2d` | 29 | 23 |
| `./3d` | 38 | 20 |
| `./react/2d` | 1 | 1 |
| `./react/3d` | 1 | 1 |

Next: per-symbol and member reference for inputs/returns, ownership, errors, coordinates, events and lifecycle, with source locations and executable examples. M5 owns behavioral/compatibility assessment. Source declaration paths in inventory are repository-relative, not supported deep imports. TypeScript source paths for adapters are authoritative before emission. See [VG-05](../../standards/VG-05.md) and [compatibility](../compatibility.md).
