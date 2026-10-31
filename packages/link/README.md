<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/icon-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/icon-light.svg" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/icon-light.svg" alt="Link plugin logo" width="48" />
  </picture>
  <h1>Link</h1>
  <p><strong>A Sanity Studio plugin by Driftime®</strong></p>
  <p>Links for Sanity Studio, covering every destination and resolved from routes declared once.</p>
  <p>
    <a href="https://www.npmjs.com/package/@driftime/sanity-plugin-link"><img src="https://img.shields.io/npm/v/@driftime/sanity-plugin-link?style=flat-square&labelColor=1a1a1a&color=666666" alt="npm version" /></a>
    <a href="https://github.com/driftime/sanity-plugins/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@driftime/sanity-plugin-link?style=flat-square&labelColor=1a1a1a&color=666666" alt="License: MIT" /></a>
  </p>
</div>

<br />

## Overview

Link handles every kind of link a site has, whether it goes to one of its own pages, another site, an email address, a phone number, or a file, in one field that works in forms and rich text alike. Links to pages are saved as references, so they keep working when a page is renamed or moved.

The site declares its routes once, with TypeScript checking them, and the plugin takes it from there: the query that fetches each link's destination, the `href`, and whether a link leaves the site, opens in a new tab, or points at the page that's already open.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/link-dialog-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/link-dialog-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/link-dialog-light.png" alt="The link dialog in Sanity Studio on the Page tab, with tabs for each destination, a selected page, and empty fields for an anchor, search parameters, and a label" />
  </picture>
  <p align="center"><sub><em>The link dialog on the Page tab, with a referenced page and fields for an anchor, search parameters, and a label.</em></sub></p>
</figure>

<br />

## Installation

Link is built for Sanity Studio 6.10 and React 19 and declares both as peer dependencies, so the Studio needs to be on those versions already. Node 20.19 or later is required, or 22.12 or later on Node 22.

```bash
bun add -E @driftime/sanity-plugin-link
```

<br />

## Studio

In the Studio, the plugin registers a `link` type, provides a Portable Text annotation, and takes a list of the document types that count as pages.

<br />

### Registering the Plugin

The plugin needs to know which document types are pages a link can point at, and the reference browser offers only those.

```typescript
import { linkPlugin } from "@driftime/sanity-plugin-link";
import { defineConfig } from "sanity";

export default defineConfig({
  // ...
  plugins: [
    // ...
    linkPlugin({ documentTypes: ["home", "page", "post"] }),
  ],
});
```

| Option          | Type                      | Default       | Purpose                                                                                                  |
| --------------- | ------------------------- | ------------- | -------------------------------------------------------------------------------------------------------- |
| `documentTypes` | `string[]`                | required      | Document types a page link can reference, in the order listed.                                           |
| `destinations`  | `SanityLinkDestination[]` | all           | Destinations every link field offers. See [Restricting the Destinations](#restricting-the-destinations). |
| `title`         | `SanityLinkTitleField`    | reads `title` | Where a page's title is read from, for previews. See [Page Titles](#page-titles).                        |

<br />

### Adding a Link Field

A field of type `link` is defined like any other, and as an array member it becomes a list of links, such as a navigation menu.

```typescript
defineField({
  name: "menu",
  type: "array",
  description: "Links in the site's main navigation.",
  of: [defineArrayMember({ type: "link" })],
});
```

| Option         | Type                      | Default           | Purpose                                                                                            |
| -------------- | ------------------------- | ----------------- | -------------------------------------------------------------------------------------------------- |
| `destinations` | `SanityLinkDestination[]` | the plugin's list | Destinations this field offers. See [Restricting the Destinations](#restricting-the-destinations). |

The type name is always `link`, so a Studio that already has a type by that name needs to rename it before installing.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/link-fields-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/link-fields-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/link/assets/link-fields-light.png" alt="Five link fields in a Sanity Studio document, each showing its destination's icon, label, and target" />
  </picture>
  <p align="center"><sub><em>Closed link fields in a document, each showing its destination and label.</em></sub></p>
</figure>

<br />

### Restricting the Destinations

A link field offers every destination unless it's restricted. Passing `destinations` to the plugin sets the list for every field, shown in the order given.

```typescript
linkPlugin({
  // ...
  destinations: ["page", "anchor", "url", "email"],
});
```

A field that needs a different set, such as a contact link that should only ever be an email address or a phone number, passes `destinations` in its `options`, which **replaces** the plugin's list.

```typescript
defineField({
  name: "contact",
  type: "link",
  description: "How a visitor gets in touch.",
  options: { destinations: ["email", "phone"] },
});
```

<br />

### Links in Portable Text

`linkAnnotation` adds the same dialog to body text, using the highlighted text as the label, and goes in a block's `marks.annotations`. `PortableTextLinkPlugins` goes in the array's `components.portableText.plugins` and turns pasted links into annotations.

```typescript
import { linkAnnotation, PortableTextLinkPlugins } from "@driftime/sanity-plugin-link";

defineField({
  name: "body",
  type: "array",
  description: "Main text of the page.",
  components: { portableText: { plugins: PortableTextLinkPlugins } },
  of: [
    defineArrayMember({
      type: "block",
      marks: { annotations: [linkAnnotation] },
    }),
  ],
});
```

<br />

## Site

On the site, a configuration built from the routes resolves stored links into `href`s and documents into paths, and supplies the GROQ that fetches what both need. Everything for the site is imported from `@driftime/sanity-plugin-link/render`, which contains no Studio code.

<br />

### Creating the Link Configuration

The configuration is created once, in a file the rest of the site imports from, and holds the site's origin and URL structure.

```typescript
// config/links.ts
import { defineLinkConfig } from "@driftime/sanity-plugin-link/render";

export const { resolveLink, resolveRoute, linkFragment, routeParamsFragment } = defineLinkConfig({
  baseUrl: "https://acme.com",
  routes: {
    home: { path: "/" },
    page: { path: "/[slug]", params: { slug: "slug.current" } },
    post: { path: "/blog/[slug]", params: { slug: "slug.current" } },
  },
});
```

| Option                 | Type                    | Default       | Purpose                                                                                          |
| ---------------------- | ----------------------- | ------------- | ------------------------------------------------------------------------------------------------ |
| `baseUrl`              | `string`                | required      | The site's origin, including the protocol.                                                       |
| `routes`               | `SanityLinkRoutes`      | none          | A path pattern and its parameters for each document type in `documentTypes`.                     |
| `resolvers`            | `SanityLinkResolvers`   | none          | A function per destination that adjusts its `href`. See [Resolvers](#resolvers).                 |
| `openExternalInNewTab` | `boolean`               | `true`        | Whether links to other sites open in a new tab. See [External Links](#external-links).           |
| `title`                | `SanityLinkTitleConfig` | reads `title` | Where a page's title is read from, as the label of a page link. See [Page Titles](#page-titles). |

`defineLinkConfig` returns two functions and two GROQ fragments, all derived from the routes:

| Value                 | Type                                | Purpose                                                                     |
| --------------------- | ----------------------------------- | --------------------------------------------------------------------------- |
| `resolveLink`         | `(input) => SanityLinkResolution`   | Resolves a link for rendering. See [Rendering Links](#rendering-links).     |
| `resolveRoute`        | `(document) => string \| undefined` | Resolves a document to its path. See [Resolving Routes](#resolving-routes). |
| `linkFragment`        | `string`                            | GROQ for link projections. See [Querying](#querying).                       |
| `routeParamsFragment` | `string`                            | GROQ for documents passed to `resolveRoute`. See [Querying](#querying).     |

#### Route Parameters

Each `[name]` in a path is a parameter, filled by the GROQ expression `params` gives for it and evaluated against the document. The expression can read a field, a field on a referenced document, or a computed value.

```typescript
defineLinkConfig({
  // ...
  routes: {
    post: {
      path: "/blog/[year]/[slug]",
      params: { year: `string::split(publishedAt, "-")[0]`, slug: "slug.current" },
    },
    service: {
      path: "/[category]/[slug]",
      params: { category: "category->slug.current", slug: "slug.current" },
    },
  },
});
```

#### Declaring Routes Separately

`defineLinkRoutes` declares the route table in a file of its own, ready to pass to `defineLinkConfig` as `routes`. Keys the plugin doesn't use, such as `sitemap`, are kept as written, along with their types.

```typescript
// config/routes.ts
import { defineLinkRoutes } from "@driftime/sanity-plugin-link/render";

export const routes = defineLinkRoutes({
  home: { path: "/", sitemap: { priority: 1 } },
  page: { path: "/[slug]", params: { slug: "slug.current" }, sitemap: { priority: 0.9 } },
});
```

<br />

### Querying

Until a query expands them, a page link holds only a reference and a file link only an asset reference. Add `linkFragment` to the projection of **every** link field and link annotation, after the `...`, and the query fetches what resolving needs. Add `routeParamsFragment` to the projection of any document passed to `resolveRoute`.

```typescript
import { linkFragment, routeParamsFragment } from "@/config/links";

export const pageQuery = `*[_type == "page" && slug.current == $slug][0] {
  ...,
  ${routeParamsFragment},
  cta { ..., ${linkFragment} },
  body[] { ..., markDefs[] { ..., ${linkFragment} } }
}`;
```

<br />

### Rendering Links

`resolveLink` returns the `href`, the label, and the flags an anchor is built from, and leaves the markup to the site.

```tsx
import type { SanityLink } from "@driftime/sanity-plugin-link/render";

import { resolveLink } from "@/config/links";

interface LinkProps {
  link: SanityLink;
}

export function Link({ link }: LinkProps) {
  const resolvedLink = resolveLink(link);
  if (!resolvedLink) return null;

  return (
    <a href={resolvedLink.href} target={resolvedLink.opensNewTab ? "_blank" : undefined}>
      {resolvedLink.label}
    </a>
  );
}
```

It takes a link from any of three sources and returns the same shape for each, so one component renders every link on the site:

| Input | Type                   | Purpose                                                                     |
| ----- | ---------------------- | --------------------------------------------------------------------------- |
| Link  | `SanityLink`           | A stored link, fetched with `linkFragment` in its projection.               |
| Route | `SanityLinkRouteInput` | A link declared in code, as a document type and its parameters.             |
| Text  | `string`               | A plain `href`, for links that come from configuration rather than content. |

```typescript
resolveLink(page.cta);
resolveLink({ _type: "post", slug: "launch" });
resolveLink("https://github.com/driftime");
```

| Value         | Type      | Purpose                                                                  |
| ------------- | --------- | ------------------------------------------------------------------------ |
| `href`        | `string`  | The address, relative when it's on the site.                             |
| `label`       | `string`  | The author's label, or the page's title for a page link with none.       |
| `download`    | `boolean` | Whether the link downloads a file.                                       |
| `opensNewTab` | `boolean` | Whether to set `target="_blank"`. See [External Links](#external-links). |

It also returns `isExternal` and `hasAnchor`, which say whether the `href` leads to another site or has a fragment. A missing link, or one that can't be resolved, returns `undefined`.

<br />

### Marking the Current Page

`resolveActivePath` compares a resolved `href` with the current path, so navigation can highlight the page the visitor is on.

```tsx
"use client";

import { resolveActivePath } from "@driftime/sanity-plugin-link/render";
import { usePathname } from "next/navigation";

interface NavigationLinkProps {
  href: string;
  children: React.ReactNode;
}

export function NavigationLink({ href, children }: NavigationLinkProps) {
  const { isActivePath } = resolveActivePath(href, usePathname());

  return (
    <a href={href} aria-current={isActivePath ? "page" : undefined}>
      {children}
    </a>
  );
}
```

| Value                | Type      | Purpose                                                         |
| -------------------- | --------- | --------------------------------------------------------------- |
| `isActivePath`       | `boolean` | Whether the current path is exactly the link's path.            |
| `containsActivePath` | `boolean` | Whether the current path is the link's path or a path under it. |

<br />

### Resolving Routes

`resolveRoute` returns the path of a document fetched with `routeParamsFragment` in its projection, for use in a canonical URL, a sitemap, or the Presentation Tool. Like `resolveLink`, it also takes a route declared in code.

```typescript
import { resolveRoute } from "@/config/links";

export async function generateMetadata({ params }) {
  const page = await client.fetch(pageQuery, params);
  return { alternates: { canonical: resolveRoute(page) } };
}
```

<br />

### Options

#### External Links

Links to other sites open in a new tab by default. Set `openExternalInNewTab` to `false` to keep every link in the same tab.

```typescript
defineLinkConfig({
  // ...
  openExternalInNewTab: false,
});
```

#### Page Titles

A page link with no label uses the referenced document's title, read from `title`. When documents keep their title under another name, set `title.field` both here and on the plugin.

```typescript
defineLinkConfig({
  // ...
  title: { field: "name" },
});
```

When the label needs composing, a `resolver` receives the fetched document and returns the label.

```typescript
defineLinkConfig({
  // ...
  title: { resolver: (document) => `${document.title} | Acme Inc.` },
});
```

#### Resolvers

A resolver supplies what only the site knows about an `href`, such as a signed URL for a file or a referral parameter on a URL. Each resolver handles one destination. It receives the `href` the plugin built and the stored link, and returns the `href` to use, or `undefined` for no link.

A resolver can be `async`. When any resolver is, `resolveLink` returns a promise for every link.

```typescript
defineLinkConfig({
  // ...
  resolvers: {
    file: async (href, link) => await signUrl(link.file?.asset),
    url: (href) => `${href}?ref=acme`,
  },
});

const resolvedLink = await resolveLink(link);
```

<br />

## Reference

The rest of this document covers the shape of a stored link and everything the package exports.

<br />

### Stored Links

`SanityLink` is the type of a stored link, a union discriminated on `type`. A document type passed as its type parameter, as in `SanityLink<SanityPage>`, sets the type of a page link's reference.

```json
{
  "_type": "link",
  "type": "page",
  "reference": { "_type": "reference", "_ref": "a1b2c3d4" },
  "anchor": "our-values",
  "searchParams": [{ "_type": "linkSearchParam", "_key": "f3a1", "key": "utm_source", "value": "newsletter" }],
  "label": "How Acme Inc. works"
}
```

| Field          | Type                      | Destination | Purpose                                                             |
| -------------- | ------------------------- | ----------- | ------------------------------------------------------------------- |
| `_type`        | `string`                  | all         | `link` for a field, `linkMark` for a Portable Text annotation.      |
| `type`         | `SanityLinkDestination`   | all         | The destination.                                                    |
| `label`        | `string`                  | all         | The link text, absent on an annotation and optional on a page link. |
| `reference`    | `SanityLinkReference`     | `page`      | The referenced document.                                            |
| `anchor`       | `string`                  | `page`      | An optional fragment, appended to the resolved path.                |
| `searchParams` | `SanityLinkSearchParam[]` | `page`      | Optional query string entries, appended to the resolved path.       |
| `anchor`       | `string`                  | `anchor`    | A fragment on the current page.                                     |
| `url`          | `string`                  | `url`       | An absolute URL.                                                    |
| `email`        | `string`                  | `email`     | An email address.                                                   |
| `subject`      | `string`                  | `email`     | An optional subject line, appended as `?subject=`.                  |
| `phone`        | `string`                  | `phone`     | A phone number.                                                     |
| `file`         | `SanityLinkFile`          | `file`      | A file asset.                                                       |

<br />

### API

| Export                              | Import from                           | Purpose                                                     |
| ----------------------------------- | ------------------------------------- | ----------------------------------------------------------- |
| `linkPlugin(config)`                | `@driftime/sanity-plugin-link`        | Registers the `link` type.                                  |
| `linkAnnotation`                    | `@driftime/sanity-plugin-link`        | A Portable Text annotation with the link dialog.            |
| `PortableTextLinkPlugins`           | `@driftime/sanity-plugin-link`        | Makes pasted links use `linkAnnotation`.                    |
| `defineLinkConfig(config)`          | `@driftime/sanity-plugin-link/render` | Takes the routes and returns the site's functions and GROQ. |
| `defineLinkRoutes(routes)`          | `@driftime/sanity-plugin-link/render` | Declares a route table, checked and typed.                  |
| `resolveActivePath(href, pathname)` | `@driftime/sanity-plugin-link/render` | Whether a resolved link leads to the current page.          |

<br />

### Types

| Type                        | Import from                           | Purpose                                                          |
| --------------------------- | ------------------------------------- | ---------------------------------------------------------------- |
| `SanityLinkConfig`          | `@driftime/sanity-plugin-link`        | Everything `linkPlugin` accepts.                                 |
| `SanityLinkOptions`         | `@driftime/sanity-plugin-link`        | The `options` a link field accepts.                              |
| `SanityLinkDefinition`      | `@driftime/sanity-plugin-link`        | A field or array member of type `link`.                          |
| `SanityLinkTitleField`      | `@driftime/sanity-plugin-link`        | The plugin's `title` option.                                     |
| `SanityLinkResolverConfig`  | `@driftime/sanity-plugin-link/render` | Everything `defineLinkConfig` accepts.                           |
| `SanityLinkTitleConfig`     | `@driftime/sanity-plugin-link/render` | The configuration's `title` option.                              |
| `SanityLinkRoutes`          | `@driftime/sanity-plugin-link/render` | The `routes` option.                                             |
| `SanityLinkRouteDefinition` | `@driftime/sanity-plugin-link/render` | One route, a path pattern and its parameters.                    |
| `SanityLinkRouteInput`      | `@driftime/sanity-plugin-link/render` | A route declared in code, with its parameters.                   |
| `SanityCheckedLinkRoutes`   | `@driftime/sanity-plugin-link/render` | A route table checked against the parameters its paths declare.  |
| `SanityLinkResolvers`       | `@driftime/sanity-plugin-link/render` | The `resolvers` option.                                          |
| `SanityLinkInput`           | `@driftime/sanity-plugin-link/render` | Everything `resolveLink` accepts.                                |
| `SanityResolvedLink`        | `@driftime/sanity-plugin-link/render` | Everything `resolveLink` returns.                                |
| `SanityLinkResolution`      | `@driftime/sanity-plugin-link/render` | `SanityResolvedLink`, or a promise of it if a resolver is async. |
| `SanityLink`                | `@driftime/sanity-plugin-link/render` | Any stored link, narrowed by `type`.                             |
| `SanityPageLink`            | `@driftime/sanity-plugin-link/render` | A link to a page.                                                |
| `SanityAnchorLink`          | `@driftime/sanity-plugin-link/render` | A link to an anchor on the current page.                         |
| `SanityUrlLink`             | `@driftime/sanity-plugin-link/render` | A link to a URL.                                                 |
| `SanityEmailLink`           | `@driftime/sanity-plugin-link/render` | A link to an email address.                                      |
| `SanityPhoneLink`           | `@driftime/sanity-plugin-link/render` | A link to a phone number.                                        |
| `SanityFileLink`            | `@driftime/sanity-plugin-link/render` | A link to a file.                                                |
| `SanityLinkDestination`     | `@driftime/sanity-plugin-link/render` | The destination names.                                           |
| `SanityLinkReference`       | `@driftime/sanity-plugin-link/render` | A reference to a document, before a query expands it.            |
| `SanityLinkDocument`        | `@driftime/sanity-plugin-link/render` | The document a page link references.                             |
| `SanityLinkRouteParams`     | `@driftime/sanity-plugin-link/render` | The route parameters a query adds to a document.                 |
| `SanityLinkSearchParam`     | `@driftime/sanity-plugin-link/render` | One search parameter on a page link.                             |
| `SanityLinkFile`            | `@driftime/sanity-plugin-link/render` | The file field of a file link.                                   |
| `SanityLinkFileAsset`       | `@driftime/sanity-plugin-link/render` | The asset behind a file link.                                    |

<br />

## License

MIT © [Driftime®](https://driftime.com). See [LICENSE](https://github.com/driftime/sanity-plugins/blob/main/LICENSE).

<br />

## Acknowledgements

Icons for the Studio's own controls come from `@sanity/icons`, so they match the rest of the Studio. The plugin's own Studio icons are based on [Lucide](https://lucide.dev), distributed under the [ISC License](https://github.com/lucide-icons/lucide/blob/main/LICENSE), and its logo comes from [Central Icon System](https://iconists.co/central), used under its license.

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
