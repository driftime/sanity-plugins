# @driftime/sanity-plugin-icon

## 0.5.2

### Patch Changes

- Stopped sites that only call `getIcon` from bundling React.

## 0.5.1

### Patch Changes

- Stopped `Icon` from bundling the library loader into a site's browser code, rejected stored icons with React's reserved props instead of crashing the page, and kept recent icons under the library's default style when a field names none.

## 0.5.0

### Minor Changes

- dd24527: Fixed Next.js builds that failed to find a newly installed icon library when they reused an earlier build's cache.

  - Breaking: `withIcons` now returns an async configuration function instead of an object, because it converts the libraries before Next.js starts building. A configuration that passes its result to another plugin needs to apply `withIcons` last.

## 0.4.3

### Patch Changes

- bba053e: Added `getIcon`, which finds an icon by name in an installed icon library and returns it as the Studio stores it, so a site can draw an icon it chooses itself with `Icon`.

## 0.4.2

### Patch Changes

- ee7132a: Added `initialValue` to icon fields, as an icon name that completes from the installed icon libraries. The Studio saves the icon's drawing the first time the field is shown.

## 0.4.1

### Patch Changes

- 3fcb9be: Fixed Next.js builds that started without a cache, which failed to find the converted icon sets or read one half-written.

## 0.4.0

### Minor Changes

- 725428b: Replaced the bundled Lucide icons with the icon libraries a project installs, read by a build step that each Studio now adds to its Vite or Next.js configuration, and made `library` required.

### Patch Changes

- aebbd48: Rewrote the type documentation and Studio text in plain language.
- 095b079: Marked the icon picker's search field as a search input, so browsers show a button that clears it.

## 0.3.0

### Minor Changes

- Joined the Sanity Plugins suite, so the plugin now shares its foundation, tooling, and conventions with the handbook, color, and link plugins.

  - Breaking: `IconProps` on the `./render` entry is renamed `SanityIconProps`, matching the suite's type prefix.
  - Breaking: `SanityIcon` is exported from the `./render` entry only, so every export has one import path.
  - Requires Sanity Studio 6.10 or later, and the `sanity` peer dependency now says so. Dependency ranges overlap every Studio from 6.10 up, so one copy of each shared package resolves; `lucide-static` is `^1.44.0`.
  - A stored icon is validated: a name with no SVG is reported instead of rendering nothing on the site.
  - The field shows a placeholder icon before one is chosen, and shows presence, change indicators, and field actions like a native field.
  - The picker's tooltip anchors to the hovered cell directly, so moving between cells no longer dismisses it.
  - The icon count in the picker is formatted in American English, and user-facing text is American English throughout.
  - README: rewritten in the suite's shared structure and voice, with Studio, Site, and Reference sections, npm badges, and new screenshots.

## 0.2.0

### Minor Changes

- `iconPlugin` takes an `icons` option, limiting the picker to a chosen set rather than the whole library.
- The same option is accepted on a field, under `options`, where it replaces the set the plugin was given. The plugin augments `IntrinsicDefinitions`, so it is typed and completed like a built-in option.
- Icon names are typed against the Lucide version a project resolved, so they autocomplete and stay current without a plugin release. Icons are offered in the order they are listed, and a name that version does not recognize is skipped.
- `SanityIconName`, `SanityIconOptions`, `SanityIconConfig`, and `SanityIconDefinition` are exported for typing configuration, alongside the existing `SanityIcon`.
- An icon field's `options` are now typed rather than accepted as `unknown`, so a field passing an option this type does not define will fail to typecheck.
- Split the picker's grid, tooltip, and scroll handling into separate modules. Nothing the package exports has changed.

## 0.1.0

### Minor Changes

- Initial release: Lucide icons for Sanity Studio, stored as drawings and rendered without the library.
- Adds an icon field that opens the complete Lucide library as a searchable grid, matching on an icon's name and the terms it is tagged with.
- The chosen drawing is stored on the document, so rendering takes a single component and no icon library, in server and client components alike.
- Includes preview media for document lists, and remembers the icons an author reached for most recently.
