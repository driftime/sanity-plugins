<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-light.svg" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-light.svg" alt="Icon plugin logo" width="48" />
  </picture>
  <h1>Icon</h1>
  <p><strong>A Sanity Studio plugin by Driftime®</strong></p>
  <p>Icons for Sanity Studio, managed as content by the authors who use them.</p>
  <p>
    <a href="https://www.npmjs.com/package/@driftime/sanity-plugin-icon"><img src="https://img.shields.io/npm/v/@driftime/sanity-plugin-icon?style=flat-square&labelColor=1a1a1a&color=666666" alt="npm version" /></a>
    <a href="https://github.com/driftime/sanity-plugins/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@driftime/sanity-plugin-icon?style=flat-square&labelColor=1a1a1a&color=666666" alt="License: MIT" /></a>
  </p>
</div>

<br />

## Overview

Icon lets authors choose icons the way they choose any other content. It works with the icon library a project already uses, such as Lucide, Phosphor, or Central Icon System, or with a folder of a brand's own icons, and turns it into a searchable picker in the Studio.

Each icon is saved with its drawing, so the site never needs the icon library itself. A single small component draws whatever the CMS sends, on the server or in the browser.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-selector-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-selector-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-selector-light.png" alt="The icon picker open in Sanity Studio, showing a search field above a scrolling grid of Lucide icons" />
  </picture>
  <p align="center"><sub><em>The icon picker, with every Lucide icon in one searchable grid.</em></sub></p>
</figure>

<br />

## Installation

Icon is built for Sanity Studio 6.10 and React 19 and declares both as peer dependencies, so the Studio needs to be on those versions already. Node 20.19 or later is required, or 22.12 or later on Node 22.

```bash
bun add -E @driftime/sanity-plugin-icon
```

Each icon library the fields use is installed separately, as [Installing an Icon Library](#installing-an-icon-library) describes.

<br />

## Studio

In the Studio, the plugin registers an `icon` type and is configured with the icon library its fields offer. A build step in the Studio's bundler reads the installed icon libraries so the picker can show them.

<br />

### Installing an Icon Library

The plugin supports eight published icon libraries. Each has one or more styles and an identifier, which the plugin and its fields use to refer to it.

| Icon library                                       | Identifier  | Package                        | Styles                                                              | Keywords |
| -------------------------------------------------- | ----------- | ------------------------------ | ------------------------------------------------------------------- | -------- |
| [Central Icon System](https://iconists.co/central) | `central`   | `@central-icons-react/<style>` | One package per style, such as `round-outlined-radius-2-stroke-1.5` | yes      |
| [Heroicons](https://heroicons.com)                 | `heroicons` | `heroicons`                    | `outline`, `solid`, `mini`, `micro`                                 | no       |
| [Hugeicons](https://hugeicons.com)                 | `hugeicons` | `@hugeicons/core-free-icons`   | `stroke-rounded`                                                    | no       |
| [Iconoir](https://iconoir.com)                     | `iconoir`   | `iconoir`                      | `regular`, `solid`                                                  | no       |
| [Lucide](https://lucide.dev)                       | `lucide`    | `lucide-static`                | `default`                                                           | yes      |
| [Nucleo](https://nucleoapp.com)                    | `nucleo`    | `nucleo-<style>`               | One package per style, such as `ui-outline-18`                      | no       |
| [Phosphor Icons](https://phosphoricons.com)        | `phosphor`  | `@phosphor-icons/core`         | `regular`, `thin`, `light`, `bold`, `fill`, `duotone`               | yes      |
| [Tabler Icons](https://tabler.io/icons)            | `tabler`    | `@tabler/icons`                | `outline`, `filled`                                                 | yes      |

For Central Icon System and Nucleo, each style package the project installs becomes one of the library's styles.

Each icon library is installed from the package in the table. Only the build step reads it, so it can be a dev dependency.

```bash
bun add -D -E lucide-static
```

The package has to be listed in the project's own `package.json`, and it has to be the one in the table. Framework packages such as `lucide-react` hold components rather than icons.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-search-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-search-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/icon/assets/icon-search-light.png" alt="The icon picker filtered by the search term next, showing the icons whose names or tags match it" />
  </picture>
  <p align="center"><sub><em>Search matches an icon's name and the terms Lucide tags it with, so "next" also finds arrow and skip icons.</em></sub></p>
</figure>

<br />

### Adding the Build Step

The build step reads the installed icon libraries as the Studio builds, and types their icon names so they autocomplete in the editor.

<br />

#### Standalone Studio

A standalone Studio is built with Vite, so `withIcons` extends the `vite` option in `sanity.cli.ts`.

```typescript
import { withIcons } from "@driftime/sanity-plugin-icon/vite";
import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  // ...
  vite: withIcons(),
});
```

<br />

#### Next.js

A Studio embedded in a Next.js app is built by Next.js with Turbopack or webpack, and `withIcons` wraps the app's configuration in `next.config.ts`.

```typescript
import { withIcons } from "@driftime/sanity-plugin-icon/next";
import type { NextConfig } from "next";

const config: NextConfig = {
  // ...
};

export default withIcons()(config);
```

`withIcons` returns an async configuration function, so when other plugins also wrap the configuration, it should be applied last.

<br />

#### Other Vite Frameworks

A Studio embedded in another Vite-based framework, such as React Router or Astro, adds `iconLibraries` to that framework's Vite plugins.

```typescript
import { iconLibraries } from "@driftime/sanity-plugin-icon/vite";

export default defineConfig({
  // ...
  plugins: [
    // ...
    iconLibraries(),
  ],
});
```

<br />

#### Build Options

`withIcons` and `iconLibraries` accept the same options.

| Option   | Type                     | Default | Purpose                                                                                                                           |
| -------- | ------------------------ | ------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `custom` | `Record<string, string>` | none    | Folders of the project's own SVG icons, keyed by icon library identifier. See [The Project's Own Icons](#the-projects-own-icons). |

<br />

### Registering the Plugin

Register the plugin with the identifier of the icon library its fields offer.

```typescript
import { iconPlugin } from "@driftime/sanity-plugin-icon";
import { defineConfig } from "sanity";

export default defineConfig({
  // ...
  plugins: [
    // ...
    iconPlugin({ library: "lucide" }),
  ],
});
```

| Option    | Type                | Default             | Purpose                                                                                             |
| --------- | ------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `library` | `SanityIconLibrary` | required            | The icon library every field offers, unless a field names its own.                                  |
| `style`   | `SanityIconStyle`   | the library's first | The icon library's style. See [Choosing a Style](#choosing-a-style).                                |
| `icons`   | `SanityIconName[]`  | all                 | Icons every field offers, in the order listed. See [Restricting the Icons](#restricting-the-icons). |

<br />

### Adding an Icon Field

A field of type `icon` is defined like any other and offers the plugin's icon library.

```typescript
defineField({
  name: "icon",
  type: "icon",
  description: "Icon shown beside the heading.",
});
```

| Option    | Type                | Default             | Purpose                                                     |
| --------- | ------------------- | ------------------- | ----------------------------------------------------------- |
| `library` | `SanityIconLibrary` | the plugin's        | The icon library this field offers.                         |
| `style`   | `SanityIconStyle`   | the library's first | The icon library's style. Only set together with `library`. |
| `icons`   | `SanityIconName[]`  | all                 | Icons this field offers. Only set together with `library`.  |

A field that names an icon library **replaces** the plugin's icon library, style, and icons, so it can offer a different library from the rest of the Studio.

```typescript
defineField({
  name: "badge",
  type: "icon",
  description: "Badge shown on the product card.",
  options: { library: "phosphor", style: "duotone" },
});
```

The type name is always `icon`, so a Studio that already has a type by that name needs to rename it before installing.

<br />

### Choosing a Style

Some icon libraries draw their icons in several ways, such as Phosphor's weights or Heroicons' sizes, and offer each as a style. A style is set alongside its icon library.

```typescript
iconPlugin({
  library: "phosphor",
  style: "bold",
});
```

<br />

### Restricting the Icons

Most sites use only a small part of an icon library. When those icons are passed to the plugin, every field offers just them, in the order listed.

```typescript
iconPlugin({
  library: "lucide",
  icons: ["sun", "wind", "droplets", "leaf", "sprout", "mountain", "tent", "compass"],
});
```

A field that needs its own list, such as a contact method limited to mail, phone, and globe, passes `icons` in its `options` along with its icon library. A list kept outside the field is typed with `SanityIconName` and the icon library's identifier.

```typescript
import type { SanityIconName } from "@driftime/sanity-plugin-icon";

const contactIcons: SanityIconName<"lucide">[] = ["mail", "phone", "globe"];

defineField({
  name: "icon",
  type: "icon",
  description: "Icon shown beside the contact method.",
  options: { library: "lucide", icons: contactIcons },
});
```

<br />

### Initial Values

A field's `initialValue` names the icon a new document starts with.

```typescript
defineField({
  name: "icon",
  type: "icon",
  description: "Icon shown beside the contact method.",
  options: { library: "lucide", icons: contactIcons },
  initialValue: { name: "mail" },
});
```

When the initial value is a function, declaring `SanityIconInitialValue` as its return type keeps the name checked against the installed icons.

<br />

### The Project's Own Icons

A folder of SVG files, such as a brand's marks or a set drawn for a product, can become an icon library of its own. Pass the folder's path, relative to the project, to the build step under an identifier, and fields then use that identifier as their icon library.

```typescript
export default defineCliConfig({
  // ...
  vite: withIcons({ custom: { acme: "./icons" } }),
});
```

```typescript
defineField({
  name: "mark",
  type: "icon",
  description: "Brand mark shown in the footer.",
  options: { library: "acme" },
});
```

Each SVG file directly inside the folder becomes an icon, named after the file in kebab case, so `Rocket_Launch.svg` becomes `rocket-launch`.

<br />

#### Keywords

Search keywords go in an optional `keywords.json` in the same folder, which maps each icon's name to its keywords.

```json
{
  "rocket-launch": ["start", "space", "launch"]
}
```

<br />

### Document Previews

`createIconPreview` shows the icon an author chose in a document's preview, in place of the type's own icon. Pass it the stored value in `prepare`.

```typescript
import { createIconPreview } from "@driftime/sanity-plugin-icon";

defineType({
  // ...
  preview: {
    select: { title: "title", icon: "icon" },
    prepare({ title, icon }) {
      return { title, media: createIconPreview(icon) };
    },
  },
});
```

When no icon is stored, it returns `undefined` and the preview keeps the type's icon.

<br />

## Site

On the site, `Icon` draws a stored icon and `getIcon` looks up one the site chooses itself. Both come from `@driftime/sanity-plugin-icon/render`, which contains no Studio code.

<br />

### Querying

An icon needs nothing special in a query and comes back as a plain object with the rest of the document.

```groq
*[_type == "home"][0] { title, icon }
```

<br />

### Rendering Icons

`Icon` draws the stored icon as a plain `svg` element, whichever icon library it came from, and renders nothing when the value is missing.

```tsx
import { Icon } from "@driftime/sanity-plugin-icon/render";
import type { SanityIcon } from "@driftime/sanity-plugin-icon/render";

interface FeatureProps {
  icon: SanityIcon | undefined;
  title: string;
}

export function Feature({ icon, title }: FeatureProps) {
  return (
    <article>
      <Icon value={icon} className="size-8" />
      <h3>{title}</h3>
    </article>
  );
}
```

| Prop    | Type                      | Purpose          |
| ------- | ------------------------- | ---------------- |
| `value` | `SanityIcon \| undefined` | The stored icon. |

Every other prop is passed to the `svg` element. The icon keeps the colors its library drew it with, so one drawn in `currentColor` takes the surrounding text color. It's `aria-hidden` by default, so an icon that carries meaning on its own needs `aria-hidden={false}` and an `aria-label`.

```tsx
<Icon value={link.icon} aria-hidden={false} aria-label="Opens in a new tab" />
```

<br />

### Looking Up Icons

Some icons are chosen by the site itself, such as a fallback for an empty field. `getIcon` finds an icon by name in an installed icon library and returns it in the shape the Studio stores, so it can go straight to `Icon`.

```tsx
import { getIcon, Icon } from "@driftime/sanity-plugin-icon/render";
import type { SanityIcon } from "@driftime/sanity-plugin-icon/render";

interface FeatureProps {
  icon: SanityIcon | undefined;
  title: string;
}

export async function Feature({ icon, title }: FeatureProps) {
  const value = icon ?? (await getIcon({ library: "lucide", name: "house" }));

  return (
    <article>
      <Icon value={value} className="size-8" />
      <h3>{title}</h3>
    </article>
  );
}
```

| Input     | Type                | Default             | Purpose                             |
| --------- | ------------------- | ------------------- | ----------------------------------- |
| `library` | `SanityIconLibrary` | required            | The identifier of the icon library. |
| `style`   | `SanityIconStyle`   | the library's first | The style the icon is drawn in.     |
| `name`    | `SanityIconName`    | required            | The icon's name.                    |

`getIcon` reads the icon libraries the build step converts, so the site's own build needs the build step too, as [Adding the Build Step](#adding-the-build-step) describes. It returns `undefined` when the icon isn't installed, and it's best called on the server, because the first call for a style loads every icon in it.

<br />

## Reference

The rest of this document covers the shape of a stored icon and everything the package exports.

<br />

### Stored Icons

`SanityIcon` is the type of a stored icon.

```json
{
  "_type": "icon",
  "library": "lucide",
  "style": "default",
  "name": "house",
  "node": "{\"root\":{\"fill\":\"none\",\"stroke\":\"currentColor\",\"strokeLinecap\":\"round\",\"strokeLinejoin\":\"round\",\"strokeWidth\":\"2\",\"viewBox\":\"0 0 24 24\"},\"node\":[[\"path\",{\"d\":\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\"}],[\"path\",{\"d\":\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\"}]]}"
}
```

| Field     | Type     | Purpose                                                      |
| --------- | -------- | ------------------------------------------------------------ |
| `_type`   | `string` | Always `icon`.                                               |
| `library` | `string` | The identifier of the icon library the icon was chosen from. |
| `style`   | `string` | The style it was chosen from, when one was set.              |
| `name`    | `string` | The icon's name in its icon library.                         |
| `node`    | `string` | The icon's drawing as JSON.                                  |

<br />

### API

| Export                     | Import from                           | Purpose                                                            |
| -------------------------- | ------------------------------------- | ------------------------------------------------------------------ |
| `iconPlugin(config)`       | `@driftime/sanity-plugin-icon`        | Registers the `icon` type.                                         |
| `createIconPreview(value)` | `@driftime/sanity-plugin-icon`        | Builds preview media from a stored icon.                           |
| `withIcons(options?)`      | `@driftime/sanity-plugin-icon/vite`   | Adds the build step to the `vite` option of a Studio.              |
| `iconLibraries(options?)`  | `@driftime/sanity-plugin-icon/vite`   | The build step as a Vite plugin, for a framework's `plugins` list. |
| `withIcons(options?)`      | `@driftime/sanity-plugin-icon/next`   | Adds the build step to a Next.js configuration.                    |
| `Icon`                     | `@driftime/sanity-plugin-icon/render` | Draws a stored icon.                                               |
| `getIcon(lookup)`          | `@driftime/sanity-plugin-icon/render` | Finds an icon by name in an installed icon library.                |

<br />

### Types

| Type                          | Import from                           | Purpose                                                               |
| ----------------------------- | ------------------------------------- | --------------------------------------------------------------------- |
| `SanityIconConfig`            | `@driftime/sanity-plugin-icon`        | Everything `iconPlugin` accepts.                                      |
| `SanityIconOptions`           | `@driftime/sanity-plugin-icon`        | The `options` an icon field accepts.                                  |
| `SanityIconDefinition`        | `@driftime/sanity-plugin-icon`        | A field or array member of type `icon`.                               |
| `SanityIconInitialValue`      | `@driftime/sanity-plugin-icon`        | The icon a field starts with.                                         |
| `SanityIconSelection`         | `@driftime/sanity-plugin-icon`        | An icon library with a style and icons checked against it.            |
| `SanityIconLibrary`           | `@driftime/sanity-plugin-icon`        | The identifier of a supported icon library.                           |
| `SanityIconStyle`             | `@driftime/sanity-plugin-icon`        | The styles of an icon library, given its identifier.                  |
| `SanityIconName`              | `@driftime/sanity-plugin-icon`        | The names of an icon library's installed icons, given its identifier. |
| `SanityIconBuildOptions`      | `@driftime/sanity-plugin-icon`        | Everything the build step accepts.                                    |
| `SanityIconVitePlugin`        | `@driftime/sanity-plugin-icon/vite`   | What `iconLibraries` returns.                                         |
| `SanityIconNextConfig`        | `@driftime/sanity-plugin-icon/next`   | The parts of a Next.js configuration the build step extends.          |
| `SanityIconWebpackConfig`     | `@driftime/sanity-plugin-icon/next`   | The parts of a webpack configuration the build step extends.          |
| `SanityIconWebpackCustomizer` | `@driftime/sanity-plugin-icon/next`   | A Next.js `webpack` option the build step runs first.                 |
| `SanityIconProps`             | `@driftime/sanity-plugin-icon/render` | Everything `Icon` accepts: an `svg` element's props and `value`.      |
| `SanityIcon`                  | `@driftime/sanity-plugin-icon/render` | A stored icon, with its icon library, its name, and its drawing.      |
| `SanityIconLookup`            | `@driftime/sanity-plugin-icon/render` | Everything `getIcon` accepts: an icon library, a style, and a name.   |

<br />

## License

MIT © [Driftime®](https://driftime.com). See [LICENSE](https://github.com/driftime/sanity-plugins/blob/main/LICENSE).

<br />

## Acknowledgements

The plugin ships no icons. Each icon library is installed by the project under its own license: [Lucide](https://lucide.dev) under the ISC License, [Heroicons](https://heroicons.com), [Hugeicons](https://hugeicons.com)' free set, [Iconoir](https://iconoir.com), [Phosphor Icons](https://phosphoricons.com), and [Tabler Icons](https://tabler.io/icons) under the MIT License, and [Central Icon System](https://iconists.co/central) and [Nucleo](https://nucleoapp.com) under their commercial licenses. Icons for the Studio's own controls come from `@sanity/icons`, so they match the rest of the Studio. The plugin's own Studio icon is based on [Lucide](https://lucide.dev), distributed under the [ISC License](https://github.com/lucide-icons/lucide/blob/main/LICENSE), and its logo comes from [Central Icon System](https://iconists.co/central), used under its license.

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
