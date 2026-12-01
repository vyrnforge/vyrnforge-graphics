# Compatibility and evidence

The private ESM candidate retains twelve paths. Primary native: /2d and /3d; optional /react/2d and /react/3d. Root, /core, /rendering, /spatial, /advanced, /viewport, /web-component and /react are compatibility-retained, not removed or deprecated. See [manifest](../packages/graphics/package.json) and [API inventory](api/inventory.json). Declared Node >=20 and optional React >=18 <20 are not tested ranges.

Use the dated [support evidence register](../standards/support-evidence.json) and [M3 reconciliation](../standards/M3-reconciliation.md). Node 24.18.0 Linux/Windows, locked React/DOM 19.3.1 and selected Linux Playwright Chromium/Firefox/WebKit scopes observed. Windows browser, macOS/mobile, other Node/React versions and bundlers, physical GPU, full visual, human accessibility and long-duration performance/resource qualification remain unverified. Chromium software WebGL2 is not physical GPU. Linux WebKit is not Safari device evidence. No production or distribution approval.

Historical package [current candidate record](../packages/graphics/docs/CURRENT-CANDIDATE.md) and adoption/validation documents describe earlier revisions; M3 reconciliation supersedes older CI scope and Windows byte difference evidence. No UI removal, license change, registry or Pages authorization.
