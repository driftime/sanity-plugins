<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/icon-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/icon-light.svg" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/icon-light.svg" alt="Color plugin logo" width="48" />
  </picture>
  <h1>Color</h1>
  <p><strong>A Sanity Studio plugin by Driftime®</strong></p>
  <p>Background and text colors for Sanity Studio, checked against WCAG as authors pair them.</p>
  <p>
    <a href="https://www.npmjs.com/package/@driftime/sanity-plugin-color"><img src="https://img.shields.io/npm/v/@driftime/sanity-plugin-color?style=flat-square&labelColor=1a1a1a&color=666666" alt="npm version" /></a>
    <a href="https://github.com/driftime/sanity-plugins/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@driftime/sanity-plugin-color?style=flat-square&labelColor=1a1a1a&color=666666" alt="License: MIT" /></a>
  </p>
</div>

<br />

## Overview

Color lets authors pair a background with the text that sits on it, from the site's palette, from the colors in an image on the same document, or from a value of their own. Every pairing is checked against WCAG as it's chosen, so authors can see at a glance whether it works for body text, only for headings, or not at all, and one nobody could read can't be published.

On the site, a stored color comes back with every value a stylesheet might need and the contrast already measured. Palette colors are saved by name, so a change to the palette reaches every page that uses it.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/color-fields-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/color-fields-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/color-fields-light.png" alt="Three color fields in Sanity Studio: one with a palette background and palette text chosen, one with a background taken from the image and automatic text, and one with custom hex values typed in for both" />
  </picture>
  <p align="center"><sub><em>Three fields, three sources: palette colors, a color found in the image, and custom values.</em></sub></p>
</figure>

<br />

## Installation

Color is built for Sanity Studio 6.10 and React 19 and declares both as peer dependencies, so the Studio needs to be on those versions already. Node 20.19 or later is required, or 22.12 or later on Node 22.

```bash
bun add -E @driftime/sanity-plugin-color
```

<br />

## Studio

In the Studio, the plugin registers a `color` type, so a Studio that already has a type by that name needs to rename it before installing. The plugin is configured with the palette every field offers and with defaults that each field can narrow.

<br />

### Defining the Palette

The palette is defined once, in a module that both the Studio configuration and the site import. It's built with `@driftime/sanity-plugin-color/render`, so the module carries no Studio code. Each entry is keyed by the name a document stores it under.

```typescript
// config/palette.ts
import { defineColorPalette } from "@driftime/sanity-plugin-color/render";

export const palette = defineColorPalette({
  white: { label: "White", value: "#ffffff", contrast: "slate" },
  slate: { label: "Slate", value: "#0f172b", contrast: "white" },
  sky: { label: "Sky", value: "#b8e6fe", contrast: "slate" },
  amber: { label: "Amber", value: "#fee685", contrast: "slate" },
});
```

| Option     | Type      | Default  | Purpose                                                                           |
| ---------- | --------- | -------- | --------------------------------------------------------------------------------- |
| `label`    | `string`  | required | How the color is named to an author.                                              |
| `value`    | `string`  | required | The color, as hex, RGB, or OKLCH.                                                 |
| `contrast` | a key     | required | The palette color used as text on this one when the author leaves the text empty. |
| `hidden`   | `boolean` | `false`  | Whether to keep the color out of the picker.                                      |

Documents store the key, so a key can't change once content uses it.

<br />

### Registering the Plugin

Register the plugin with the palette so that every field offers it. Without a palette, authors can still choose custom colors and image swatches.

```typescript
import { colorPlugin } from "@driftime/sanity-plugin-color";
import { defineConfig } from "sanity";

import { palette } from "@/config/palette";

export default defineConfig({
  // ...
  plugins: [
    // ...
    colorPlugin({ palette }),
  ],
});
```

| Option     | Type                  | Default                  | Purpose                                                                                                    |
| ---------- | --------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `palette`  | `SanityColorPalette`  | `{}`                     | The colors every field offers. See [Defining the Palette](#defining-the-palette).                          |
| `pickers`  | `SanityColorPicker[]` | `["background", "text"]` | Which colors an author sets. See [Restricting the Colors](#restricting-the-colors).                        |
| `sources`  | `SanityColorSource[]` | `["palette", "custom"]`  | Where the colors come from. See [Restricting the Colors](#restricting-the-colors).                         |
| `image`    | `SanityColorImage`    | every swatch, no field   | Which image to read swatches from, and which to offer. See [Colors from an Image](#colors-from-an-image).  |
| `custom`   | `SanityColorCustom`   | white and black          | Where a custom selection starts from. See [Custom Colors](#custom-colors).                                 |
| `preview`  | `SanityColorPreview`  | an "Aa" specimen         | How the pairing is previewed. See [Previewing the Pairing](#previewing-the-pairing).                       |
| `standard` | `SanityColorStandard` | `"AA"`                   | The WCAG level every pairing is measured against, or `"off"`. See [Checking Contrast](#checking-contrast). |

<br />

### Adding a Color Field

A field of type `color` is defined like any other.

```typescript
defineField({
  name: "color",
  type: "color",
  description: "Background and text colors for the section.",
});
```

Under `options`, a field accepts every plugin option except `palette`, and adds one of its own.

| Option   | Type       | Default           | Purpose                                                                                                       |
| -------- | ---------- | ----------------- | ------------------------------------------------------------------------------------------------------------- |
| `colors` | `string[]` | the whole palette | Palette colors this field offers, in the order listed. See [Restricting the Colors](#restricting-the-colors). |

A list set on a field **replaces** the plugin's, while the `image`, `custom`, and `preview` objects merge with the plugin's key by key.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/color-selectors-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/color-selectors-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/color/assets/color-selectors-light.png" alt="Five open background menus side by side, each offering a different combination of palette colors, image swatches, and a custom option" />
  </picture>
  <p align="center"><sub><em>Each field decides what its menu offers: palette colors, image swatches, a custom value, or any mix.</em></sub></p>
</figure>

<br />

### Restricting the Colors

A field offers both pickers, the whole palette, and a custom value unless it's restricted. To set the default for every field, pass `pickers` and `sources` to the plugin.

```typescript
colorPlugin({
  palette,
  pickers: ["background"],
  sources: ["palette"],
});
```

To restrict one field, pass them in its `options`, with `colors` to narrow the palette. This banner offers Sky or Amber as its background, and the text takes the `contrast` color each one names.

```typescript
defineField({
  name: "banner",
  type: "color",
  description: "Colors behind the banner.",
  options: {
    pickers: ["background"],
    sources: ["palette"],
    colors: ["sky", "amber"],
  },
});
```

<br />

### Colors from an Image

Sanity derives a palette of swatches from every image it processes, and a color field can offer the swatches of an image on the same document. Add `image` to `sources` and point `image.field` at the image.

```typescript
defineField({
  name: "color",
  type: "color",
  description: "Colors for the masthead.",
  options: {
    sources: ["palette", "image", "custom"],
    image: { field: "image", swatches: ["dominant", "vibrant", "muted"] },
  },
});
```

| Option     | Type                      | Default      | Purpose                                                                                                                                                |
| ---------- | ------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `field`    | `string`                  | none         | Dotted path from the object holding the color field to the image. `"image"` names a sibling field, and `"hero.image"` a field inside a sibling object. |
| `swatches` | `SanityColorSwatchName[]` | every swatch | Swatches the field may offer, in the order listed.                                                                                                     |

<br />

### Custom Colors

The `custom` source lets an author type a hex code, starting from white for a background and black for text. `custom.initial` changes either starting point, for example to the brand colors an author is most likely to adjust.

```typescript
colorPlugin({
  palette,
  custom: { initial: { background: "#b8e6fe", text: "#0f172b" } },
});
```

<br />

### Initial Values

A field's `initialValue` sets the colors a new document starts with. `background` and `text` each take a palette name, an image swatch such as `image:vibrant`, or a hex code, and either can be left out.

```typescript
defineField({
  name: "banner",
  type: "color",
  description: "Colors behind the banner.",
  initialValue: { background: "sky" },
});
```

<br />

### Typing Palette Names

Registering the palette with the plugin's types is optional. Once it's registered, palette names in `colors` and `initialValue` complete as they're typed, and a name in `colors` that the palette doesn't have is a compile error. The declaration goes next to the palette.

```typescript
// config/palette.ts
import { defineColorPalette } from "@driftime/sanity-plugin-color/render";

declare module "@driftime/sanity-plugin-color" {
  interface SanityColorRegister {
    palette: typeof palette;
  }
}

export const palette = defineColorPalette({
  // ...
});
```

<br />

### Previewing the Pairing

The chosen pairing is previewed beside the pickers as a small "Aa" specimen. For a color that will sit behind running text, `preview.text` shows a sentence in a full-width panel below the pickers instead.

```typescript
defineField({
  name: "banner",
  type: "color",
  description: "Colors behind the banner.",
  options: {
    preview: { text: "The quick brown fox jumps over the lazy dog." },
  },
});
```

<br />

### Checking Contrast

Every pairing is measured against WCAG 2.2, which sets the contrast ratio text needs to be legible and asks less of large text than of body text.

| Standard | Body text | Large text |
| -------- | --------- | ---------- |
| `AA`     | 4.5:1     | 3:1        |
| `AAA`    | 7:1       | 4.5:1      |

A pairing that reaches only the large-text ratio is a warning, and one that reaches neither is a validation error, so the document can't be published until the pairing changes.

Pairings are measured against `AA` unless the plugin names another level.

```typescript
colorPlugin({
  palette,
  standard: "AAA",
});
```

A field can set its own level, or turn the measurement off where no text sits on the color.

```typescript
defineField({
  name: "band",
  type: "color",
  description: "Color of the decorative band above the footer.",
  options: { standard: "off" },
});
```

<br />

## Site

On the site, a stored color resolves into its background and text in hex, RGB, and OKLCH, with the contrast between them measured. Everything the site uses is imported from `@driftime/sanity-plugin-color/render`, which carries no Studio code.

<br />

### Creating the Resolver

The resolver is created once from the palette, in the same module, so no component needs to import the palette itself.

```typescript
// config/palette.ts
import { createColorResolver } from "@driftime/sanity-plugin-color/render";

export const resolveColor = createColorResolver(palette);
```

<br />

### Querying

A color needs nothing special in a query and comes back as a plain object with the rest of the document.

```groq
*[_type == "home"][0] { title, color }
```

<br />

### Rendering Colors

The resolver returns the background, the text, and the contrast between them, and the site decides how to apply them.

```tsx
import type { SanityColor } from "@driftime/sanity-plugin-color/render";

import { resolveColor } from "@/config/palette";

interface SectionProps {
  color: SanityColor | undefined;
  title: string;
}

export function Section({ color, title }: SectionProps) {
  const { background, text } = resolveColor(color);

  return (
    <section style={{ background: background?.hex, color: text?.hex }}>
      <h2>{title}</h2>
    </section>
  );
}
```

| Value        | Type                  | Purpose                                                                                       |
| ------------ | --------------------- | --------------------------------------------------------------------------------------------- |
| `background` | `SanityResolvedColor` | The background as `hex`, `rgb`, and `oklch`, with its source.                                 |
| `text`       | `SanityResolvedColor` | The text color in the same forms. Present whenever there's a background.                      |
| `tone`       | `"light" \| "dark"`   | Whether the text is light or dark, for anything drawn over the color that doesn't inherit it. |
| `ratio`      | `number`              | The contrast ratio between the two.                                                           |

A field with no color chosen returns `undefined` for every value, so a component can pass it straight through.

<br />

### Helpers

The functions behind the resolver are exported too, for colors a site holds outside its documents, such as a brand color in a theme.

#### Resolving Against a Palette

`resolveColor` takes the palette as its second argument, for a site that resolves against more than one palette or has no module to bind one in. It returns the same values as the bound resolver.

```typescript
import { resolveColor } from "@driftime/sanity-plugin-color/render";

import { palette } from "@/config/palette";

const { background, text, tone, ratio } = resolveColor(page.color, palette);
```

#### Parsing a Color

`parseColor` reads a color written as hex, RGB, or OKLCH and returns it in all three forms, or `undefined` when the string isn't a color.

```typescript
import { parseColor } from "@driftime/sanity-plugin-color/render";

const brand = parseColor("oklch(0.65 0.2 250)");
```

| Value   | Type     | Purpose                                   |
| ------- | -------- | ----------------------------------------- |
| `hex`   | `string` | Six-digit hex, as `#0091ff`.              |
| `rgb`   | `string` | Space-separated RGB, as `rgb(0 145 255)`. |
| `oklch` | `string` | OKLCH, as `oklch(0.65 0.2 250)`.          |

#### Measuring Contrast

`getContrastRatio` measures the WCAG contrast ratio between two colors in any of the three forms. It returns `undefined` when either color can't be read.

```typescript
import { getContrastRatio } from "@driftime/sanity-plugin-color/render";

const onWhite = getContrastRatio("#0091ff", "#ffffff");
// 3.23
```

#### Judging a Ratio

`getContrastVerdict` judges a ratio against a conformance level, returning `"pass"` when it reaches the body-text threshold, `"large"` when it reaches only the large-text threshold, and `"fail"` when it reaches neither.

```typescript
import { getContrastVerdict } from "@driftime/sanity-plugin-color/render";

const verdict = getContrastVerdict(3.23, "AA");
// "large"
```

<br />

## Reference

The rest of this document covers the shape of a stored color and everything the package exports.

<br />

### Stored Colors

`SanityColor` is the type of a stored color, and it takes the palette's names as a type parameter.

```typescript
import type { SanityColor } from "@driftime/sanity-plugin-color/render";

import type { palette } from "@/config/palette";

export interface SanityHome {
  color?: SanityColor<keyof typeof palette>;
}
```

A palette color is stored by name.

```json
{ "_type": "color", "background": "sky", "text": "slate" }
```

| Field           | Type     | Purpose                                                                   |
| --------------- | -------- | ------------------------------------------------------------------------- |
| `_type`         | `string` | Always `color`.                                                           |
| `background`    | `string` | The background as the author chose it, or absent when none was chosen.    |
| `backgroundHex` | `string` | The background's hex, written only when it names an image swatch.         |
| `text`          | `string` | The text as the author chose it, or absent to take the automatic pairing. |
| `textHex`       | `string` | The text's hex, written only when it names an image swatch.               |

A custom color is stored as its hex code, and an image color as its swatch name with an `image:` prefix, alongside the hex it resolved to.

<br />

### API

| Export                                | Import from                            | Purpose                                                          |
| ------------------------------------- | -------------------------------------- | ---------------------------------------------------------------- |
| `colorPlugin(config?)`                | `@driftime/sanity-plugin-color`        | Registers the `color` type.                                      |
| `defineColorPalette(palette)`         | `@driftime/sanity-plugin-color/render` | Declares a palette and checks every `contrast` against its keys. |
| `createColorResolver(palette)`        | `@driftime/sanity-plugin-color/render` | Binds `resolveColor` to a palette.                               |
| `resolveColor(color, palette?)`       | `@driftime/sanity-plugin-color/render` | Resolves a stored color against a palette passed at the call.    |
| `parseColor(value)`                   | `@driftime/sanity-plugin-color/render` | Reads a color in any form and returns hex, RGB, and OKLCH.       |
| `getContrastRatio(first, second)`     | `@driftime/sanity-plugin-color/render` | Measures the contrast ratio between two colors.                  |
| `getContrastVerdict(ratio, standard)` | `@driftime/sanity-plugin-color/render` | Judges a ratio as `pass`, `large`, or `fail`.                    |

<br />

### Types

| Type                    | Import from                            | Purpose                                                   |
| ----------------------- | -------------------------------------- | --------------------------------------------------------- |
| `SanityColorConfig`     | `@driftime/sanity-plugin-color`        | Everything `colorPlugin` accepts.                         |
| `SanityColorOptions`    | `@driftime/sanity-plugin-color`        | The `options` a color field accepts.                      |
| `SanityColorDefinition` | `@driftime/sanity-plugin-color`        | A field or array member of type `color`.                  |
| `SanityColorRegister`   | `@driftime/sanity-plugin-color`        | The interface that registers the palette for typed names. |
| `SanityColorPicker`     | `@driftime/sanity-plugin-color`        | `"background"` or `"text"`.                               |
| `SanityColorSource`     | `@driftime/sanity-plugin-color`        | `"palette"`, `"image"`, or `"custom"`.                    |
| `SanityColorImage`      | `@driftime/sanity-plugin-color`        | The `image` option.                                       |
| `SanityColorCustom`     | `@driftime/sanity-plugin-color`        | The `custom` option.                                      |
| `SanityColorInitial`    | `@driftime/sanity-plugin-color`        | The colors a custom selection starts from.                |
| `SanityColorPreview`    | `@driftime/sanity-plugin-color`        | The `preview` option.                                     |
| `SanityColorFormats`    | `@driftime/sanity-plugin-color/render` | A color as hex, RGB, and OKLCH.                           |
| `SanityResolvedColor`   | `@driftime/sanity-plugin-color/render` | One resolved color, with its source.                      |
| `SanityColorResult`     | `@driftime/sanity-plugin-color/render` | Everything `resolveColor` returns.                        |
| `SanityColorVerdict`    | `@driftime/sanity-plugin-color/render` | `"pass"`, `"large"`, or `"fail"`.                         |
| `SanityColorPalette`    | `@driftime/sanity-plugin-color/render` | A palette, keyed by the name each color is stored by.     |
| `SanityColorEntry`      | `@driftime/sanity-plugin-color/render` | One color in a palette.                                   |
| `SanityColorStandard`   | `@driftime/sanity-plugin-color/render` | `"AA"`, `"AAA"`, or `"off"`.                              |
| `SanityColor`           | `@driftime/sanity-plugin-color/render` | A stored color, with its background and text.             |
| `SanityColorSwatchName` | `@driftime/sanity-plugin-color/render` | The name of one of the seven image swatches.              |

<br />

## License

MIT © [Driftime®](https://driftime.com). See [LICENSE](https://github.com/driftime/sanity-plugins/blob/main/LICENSE).

<br />

## Acknowledgements

Icons for the Studio's own controls come from `@sanity/icons`, so they match the rest of the Studio. The plugin's own Studio icon is based on [Lucide](https://lucide.dev), distributed under the [ISC License](https://github.com/lucide-icons/lucide/blob/main/LICENSE), and its logo comes from [Central Icon System](https://iconists.co/central), used under its license.

<br />
<br />

<div align="center">
  <p><strong>Built alongside <a href="https://cairn.driftime.com">Cairn</a>, a starting point for responsible web experiences.</strong></p>
  <p>Part of a suite of Sanity Studio plugins by Driftime®</p>
  <p><a href="https://github.com/driftime/sanity-plugins#readme">Sanity Plugins</a> · <a href="https://github.com/driftime/sanity-plugins/tree/main/packages/handbook#readme">Handbook</a> · <a href="https://github.com/driftime/sanity-plugins/tree/main/packages/icon#readme">Icon</a> · <a href="https://github.com/driftime/sanity-plugins/tree/main/packages/color#readme">Color</a> · <a href="https://github.com/driftime/sanity-plugins/tree/main/packages/link#readme">Link</a> · <a href="https://github.com/driftime/sanity-plugins/tree/main/packages/font#readme">Font</a></p>
</div>

<br />

<div align="center">
  <a href="https://driftime.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://driftime.com/driftime-github-logo-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="https://driftime.com/driftime-github-logo.svg" />
      <img src="https://driftime.com/driftime-github-logo.svg" alt="Driftime® Logo" width="100" />
    </picture>
  </a>
</div>
