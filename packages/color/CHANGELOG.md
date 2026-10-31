# @driftime/sanity-plugin-color

## 0.1.4

### Patch Changes

- f58a423: Rewrote the README for the developers installing the plugin, with refreshed screenshots.

## 0.1.3

### Patch Changes

- Measured image colors when validating contrast, rounded ratios down so a pairing just short of a threshold no longer passes it, listed palette colors in the order `colors` gives, and stopped updating image colors on read-only fields.

## 0.1.2

### Patch Changes

- 6f08459: Typed `initialValue` on color fields, and added `SanityColorRegister`, which a project can optionally augment with its palette so palette names complete in `colors` and `initialValue`.

## 0.1.1

### Patch Changes

- aebbd48: Rewrote the type documentation and Studio text in plain language, including the contrast messages authors see.

## 0.1.0

### Minor Changes

- Initial release. A color field for Sanity Studio that offers a palette, colors found in an image, or a custom value, pairs each background with text, and measures every pairing against WCAG 2.2 as it is chosen. Ships a `./render` entry that resolves a stored color to hex, RGB, and OKLCH for a consumer's site. Requires Sanity Studio 6.10 or later.
