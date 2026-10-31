# @driftime/sanity-plugin-link

## 0.3.1

### Patch Changes

- f58a423: Rewrote the README for the developers installing the plugin, with refreshed screenshots.

## 0.3.0

### Minor Changes

- Simplified `resolveLink`, added `resolveActivePath` so navigation can mark the current page without loading the resolver, and limited `linkFragment` to the file fields a link uses.

  - Breaking: `resolveLink` takes the stored link, route, or `href` itself rather than an object with `link`, `route`, or `href`. Call `resolveLink(link)` instead of `resolveLink({ link })`.
  - Breaking: `resolveLink` returns the resolved link's `href`, `label`, `download`, `isExternal`, `opensNewTab`, and `hasAnchor` directly, or `undefined` when the link leads nowhere, rather than inside `resolvedLink`. Read them from the result itself.
  - Breaking: `resolveLink` no longer takes `pathname` or returns `isActivePath` and `containsActivePath`. Call `resolveActivePath(href, pathname)` instead.
  - Breaking: `defineLinkConfig` no longer returns `routes`. Use the routes passed to it.
  - Breaking: `SanityResolveLinkProps` and `SanityLinkState` were removed. Use `SanityLinkInput` and `SanityResolvedLink`.

## 0.2.1

### Patch Changes

- aebbd48: Rewrote the type documentation, Studio text, and console messages in plain language.

## 0.2.0

### Minor Changes

- Added `defineLinkRoutes`, which declares a route table checked and typed on its own, and exported `SanityCheckedLinkRoutes`. A route definition's type now accepts keys beyond `path` and `params`, as the runtime already did. A parameter a path does not declare is reported with the path it was checked against.

## 0.1.0

### Minor Changes

- Initial release. A link field for Sanity Studio covering pages, anchors, external addresses, email, phone, and file downloads in one control, with a matching Portable Text annotation. Ships a `./render` entry where a site declares its routes once, as path patterns whose parameters are GROQ expressions, and gets link resolution, a route resolver, and the GROQ fragments that feed them back from that one table. Optional per-destination resolvers can adjust any address, synchronously or asynchronously. Requires Sanity Studio 6.10 or later.
