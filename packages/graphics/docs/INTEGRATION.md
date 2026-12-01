# Integration and ownership

Use the private package locally with npm pack. The root import exposes the engine and viewport, and /web-component and /react expose optional adapters.

## Native Web Component

Call defineGraphicsElement() from @vyrnforge/graphics/web-component in the browser, create a vf-graphics element with nonzero dimensions, and assign its configuration property to { scene, camera }. Removing the element disposes its viewport. Importing the adapter does not register anything automatically.

## React

Pass the consuming application's useRef and useEffect into createUseGraphicsViewport from @vyrnforge/graphics/react. Memoize the ViewportOptions and attach the returned hostRef to a dedicated div. A changed options object remounts the viewport. Use viewportRef to mutate the scene and invalidate instead of rebuilding it per render. Real React runtime validation is pending; the injected hook contract has been tested with a mock harness.

Use accessible DOM alternatives for selection and data, motion controls, labels, responsive layout and device-specific fallbacks. See ADOPTION.md before registering the package in the workspace.
