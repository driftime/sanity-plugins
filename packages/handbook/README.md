<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/icon-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/icon-light.svg" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/icon-light.svg" alt="Handbook plugin logo" width="48" />
  </picture>
  <h1>Handbook</h1>
  <p><strong>A Sanity Studio plugin by Driftime®</strong></p>
  <p>Schema-driven documentation and editorial guides, built right into Sanity Studio.</p>
  <p>
    <a href="https://www.npmjs.com/package/@driftime/sanity-plugin-handbook"><img src="https://img.shields.io/npm/v/@driftime/sanity-plugin-handbook?style=flat-square&labelColor=1a1a1a&color=666666" alt="npm version" /></a>
    <a href="https://github.com/driftime/sanity-plugins/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@driftime/sanity-plugin-handbook?style=flat-square&labelColor=1a1a1a&color=666666" alt="License: MIT" /></a>
  </p>
</div>

<br />

## Overview

Handbook gives the Studio a manual for the people who edit content. It documents every document type and field, with what each one is for, an example of a good value, and any tips or warnings, and most of it comes straight from the schema, so it's useful from the moment it's installed and keeps up as the schema changes.

Alongside it, teams can write their own guides, on house style, editorial process, or anything too long for a field description. They're written in the Studio with images, video, code, and callouts, and sit in the same sidebar as the document types.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-how-to-use-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-how-to-use-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-how-to-use-light.png" alt="The Handbook tool in Sanity Studio: a sidebar listing introductory pages, document types grouped by role, and the team's own guides, with the How to use the Handbook page open" />
  </picture>
  <p align="center"><sub><em>The Handbook tool, with introductory pages, document types by role, and the team's guides in one sidebar.</em></sub></p>
</figure>

<br />

## Installation

Handbook is built for Sanity Studio 6.10 and React 19 and declares both as peer dependencies, so the Studio needs to be on those versions already. Node 20.19 or later is required, or 22.12 or later on Node 22.

```bash
bun add -E @driftime/sanity-plugin-handbook
```

<br />

## Documentation

The plugin registers a Handbook tool and adds a `handbook` property to field and document definitions. It's configured with the document types to document, grouped by the role each plays in the content model.

<br />

### Registering the Plugin

The plugin needs to know which document types to document and how to group them. Register it with a list of roles, each with the document definitions that fill that role in the content model.

```typescript
import { handbookPlugin } from "@driftime/sanity-plugin-handbook";
import { defineConfig } from "sanity";

import { home, navigation, page, settings } from "@/schemas";

export default defineConfig({
  // ...
  plugins: [
    // ...
    handbookPlugin({
      roles: [
        {
          title: "Singletons",
          description: "Document types that exist as a single instance.",
          documents: [home],
        },
        {
          title: "Collections",
          description: "Document types with multiple entries.",
          documents: [page],
        },
        {
          title: "Globals",
          description: "Document types shared across the site.",
          documents: [navigation, settings],
        },
      ],
    }),
  ],
});
```

| Option                     | Type                              | Default                  | Purpose                                                                                            |
| -------------------------- | --------------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| `title`                    | `string`                          | `"Handbook"`             | The tool's name in the Studio navigation. See [Naming the Tool](#naming-the-tool).                 |
| `sidebarTitle`             | `string`                          | `"Handbook"`             | The heading at the top of the sidebar. See [Naming the Tool](#naming-the-tool).                    |
| `roles`                    | `SanityHandbookDocumentRole[]`    | required                 | The document types to document, grouped by role.                                                   |
| `blocks`                   | `SanityHandbookBlockDefinition[]` | none                     | Blocks added to guide bodies. See [Adding Custom Blocks](#adding-custom-blocks).                   |
| `editors`                  | `string[]`                        | everyone                 | Email addresses of the people who write guides. See [Choosing the Editors](#choosing-the-editors). |
| `undocumentedFieldMessage` | `string`                          | a prompt to ask the team | Shown for a field with no description. See [Documenting Fields](#documenting-fields).              |

Each role becomes a section of the sidebar, in the order listed. A role takes a `title`, an optional `description` shown on the Document Types overview, and its `documents`, passed as definitions rather than type names.

The plugin registers a tool named `handbook`, the document types `handbook.handbook` and `handbook.guide`, and an object type for each built-in block, all under the `handbook.` prefix. A Studio with a tool or a type by one of these names should rename it before installing.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-document-types-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-document-types-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-document-types-light.png" alt="The Document Types overview in the Handbook tool, listing each role with its description and the document types it contains" />
  </picture>
  <p align="center"><sub><em>The Document Types overview, listing each role with its description and the types it holds.</em></sub></p>
</figure>

<br />

### Documenting Fields

Every field is documented from its schema definition, with its title taken from `title` and its description from `description`. The `handbook` property adds the detail a field definition has no place for, such as an example or a warning. It's declared on Sanity's own field and document definition types, so it's type-checked and autocompletes like any other property.

```typescript
import { defineField, defineType } from "sanity";

export const page = defineType({
  name: "page",
  type: "document",
  title: "Pages",
  description: "General-purpose pages.",
  handbook: {
    description:
      "Standalone pages for any content that doesn't need a document type of its own. Each page has its own address and is built from blocks rather than following a fixed layout.",
  },
  fields: [
    defineField({
      name: "slug",
      type: "slug",
      description: "Last part of the page's web address.",
      options: { source: "title" },
      handbook: {
        description:
          "The last part of the page's web address. Generate it from the title, then edit it if the result is long or unclear.",
        example: "about-acme-inc",
        tip: "Shorter slugs are usually better.",
        caution: "Changing the slug of a published page breaks every link that already points at it.",
      },
    }),
  ],
});
```

| Key           | Type     | Purpose                                                                      |
| ------------- | -------- | ---------------------------------------------------------------------------- |
| `title`       | `string` | Replaces the field or document title in the Handbook.                        |
| `description` | `string` | Replaces the description, shown under the heading.                           |
| `example`     | `string` | An example value, shown below the description. Fields only.                  |
| `tip`         | `string` | Guidance for the author, shown as a hint beside the field name. Fields only. |
| `info`        | `string` | Extra context about how the field is used, shown the same way. Fields only.  |
| `caution`     | `string` | A warning about constraints or pitfalls, shown the same way. Fields only.    |

Object and array fields list their subfields beneath them, each documented the same way, so a nested field takes its own `handbook` property.

`undocumentedFieldMessage` replaces the message shown for a field with neither a `description` nor a `handbook.description`.

```typescript
handbookPlugin({
  // ...
  undocumentedFieldMessage: "Not documented yet. Ask in the content channel.",
});
```

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-fields-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-fields-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-fields-light.png" alt="A document type's fields in the Handbook tool, each with its type, description, an example value in italics, and hint icons" />
  </picture>
  <p align="center"><sub><em>A document type's fields, each with its type, description, example, and hints.</em></sub></p>
</figure>

<br />

### Naming the Tool

The tool is called Handbook in the Studio navigation and at the top of its sidebar. The two names are set separately, so a Studio can rename one without the other.

```typescript
handbookPlugin({
  // ...
  title: "Guide",
  sidebarTitle: "Acme Inc. Guide",
});
```

<br />

## Guides

Guides are documents in the dataset, and the plugin registers their schema, so no setup is needed beyond adding them to the Structure tool. Each guide is a `handbook.guide` document, and a single `handbook.handbook` document arranges the guides into groups and sets their order in the sidebar. Guides are written in the Structure tool and appear in the Handbook once published.

A guide has a title, an optional description, and a Portable Text body with headings, lists, blockquotes, inline formatting, and links, along with images, videos, code blocks, callouts, and horizontal rules.

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-guide-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-guide-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-guide-light.png" alt="A guide open in the Handbook tool, showing a heading, paragraphs, a blockquote, a list, a callout, and an image with a caption" />
  </picture>
  <p align="center"><sub><em>A guide in the tool, with a heading, a blockquote, a list, a callout, and a captioned image.</em></sub></p>
</figure>

<br />

### Adding Guides to the Structure

The Structure tool only shows guides once its resolver adds them, and `handbookStructure` returns the two list items it needs: one opening the `handbook.handbook` document, and one listing the guides. For anyone who isn't an editor, it returns an empty array.

```typescript
import { handbookStructure } from "@driftime/sanity-plugin-handbook";
import type { StructureResolver } from "sanity/structure";

export const structure: StructureResolver = (structureBuilder, context) => {
  const { list, documentTypeListItems, divider } = structureBuilder;

  const handbookItems = handbookStructure(structureBuilder, context);

  return list()
    .title("Content")
    .items([
      ...documentTypeListItems().filter(
        (item) => !["handbook.handbook", "handbook.guide"].includes(item.getId() ?? ""),
      ),
      ...(handbookItems.length > 0 ? [divider(), ...handbookItems] : []),
    ]);
};
```

| Argument           | Type               | Purpose                                                                                                          |
| ------------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `structureBuilder` | `StructureBuilder` | The resolver's structure builder.                                                                                |
| `context`          | `StructureContext` | The resolver's context, which holds the current user.                                                            |
| `editors`          | `string[]`         | Optional. The editors to check against instead of the plugin's list, needed in a Studio with several workspaces. |

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-groups-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-groups-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-groups-light.png" alt="The Handbook singleton open in the Structure tool, showing three guide groups with reorder handles and the guides referenced in each" />
  </picture>
  <p align="center"><sub><em>The Handbook document in the Structure tool, where the groups are arranged and ordered.</em></sub></p>
</figure>

<br />

<figure>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-editor-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-editor-light.png" />
    <img src="https://raw.githubusercontent.com/driftime/sanity-plugins/HEAD/packages/handbook/assets/handbook-editor-light.png" alt="The Handbook Guides list in the Structure tool beside an open guide, showing its rich text editor and toolbar" />
  </picture>
  <p align="center"><sub><em>The guides list in the Structure tool beside an open guide.</em></sub></p>
</figure>

<br />

### Choosing the Editors

Everyone in the Studio can read the Handbook, and a smaller group usually writes it. The editors are the people who create guides and arrange them into groups, and they're listed by email address. When there's no list, everyone is an editor.

```typescript
handbookPlugin({
  // ...
  editors: ["editor@acme.com", "lead@acme.com"],
});
```

The list only controls what the Studio shows, so write access to the dataset still comes from the project's own roles.

In a Studio with several workspaces, each workspace passes its own list wherever the editors are checked.

<br />

### Checking for an Editor

`useIsHandbookEditor` tells a Studio's own components whether the current user is an editor, using the plugin's list or one passed to it.

```typescript
import { useIsHandbookEditor } from "@driftime/sanity-plugin-handbook";

const isEditor = useIsHandbookEditor();
```

<br />

### Adding Custom Blocks

A guide body can hold custom blocks alongside the built-in ones. Each needs a schema definition for the editor and a component that renders it in the tool. The component receives the stored block as `value`.

```tsx
import { handbookPlugin } from "@driftime/sanity-plugin-handbook";
import { defineConfig, defineField, defineType } from "sanity";
import type { PortableTextObject } from "sanity";

const shortcutType = defineType({
  name: "handbook.shortcut",
  type: "object",
  title: "Keyboard Shortcut",
  description: "Key combination shown as it appears on the keyboard.",
  fields: [
    defineField({
      name: "keys",
      type: "string",
      description: "Keys to press, separated by plus signs.",
    }),
  ],
  preview: {
    select: { title: "keys" },
  },
});

function ShortcutBlock({ value }: { value: PortableTextObject }) {
  const { keys } = value;

  return <kbd>{typeof keys === "string" && keys}</kbd>;
}

export default defineConfig({
  // ...
  plugins: [
    // ...
    handbookPlugin({
      // ...
      blocks: [{ schema: shortcutType, component: ShortcutBlock }],
    }),
  ],
});
```

The plugin registers the block's schema type itself, so it shouldn't also be added to the Studio's own `schema.types`.

<br />

### Querying

A site that also publishes the guides queries the `handbook.handbook` document, follows its references, and resolves each image and video to a URL. The exported types describe the result of that query.

```groq
*[_type == "handbook.handbook"][0] {
  ...,
  groups[] {
    ...,
    guides[] {
      ...,
      ...@-> {
        ...,
        content[] {
          ...,
          _type == "handbook.image" => { ..., "asset": { "url": asset.asset->url } },
          _type == "handbook.video" => { ..., "asset": { "url": asset.asset->url } }
        }
      }
    }
  }
}
```

<br />

## Reference

The rest of this document covers the shape of the stored guides and everything the package exports. Everything is imported from `@driftime/sanity-plugin-handbook`.

<br />

### Stored Guides

`SanityHandbook` is the type of the `handbook.handbook` document, and `SanityHandbookGuide` the type of a guide once its reference has been followed.

```json
{
  "_type": "handbook.handbook",
  "groups": [
    {
      "_key": "a1b2",
      "title": "Content Guidelines",
      "guides": [{ "_key": "c3d4", "_type": "handbook.guide", "title": "Writing for the Web", "content": [] }]
    }
  ]
}
```

| Field         | Type                         | Document            | Purpose                                                            |
| ------------- | ---------------------------- | ------------------- | ------------------------------------------------------------------ |
| `_type`       | `string`                     | both                | `handbook.handbook` for the groups, `handbook.guide` for a guide.  |
| `groups`      | `SanityHandbookGuideGroup[]` | `handbook.handbook` | The groups in sidebar order, each with a `title` and its `guides`. |
| `title`       | `string`                     | `handbook.guide`    | The guide's title, shown in the sidebar and as its heading.        |
| `description` | `string`                     | `handbook.guide`    | An optional introduction shown below the heading.                  |
| `content`     | `PortableTextBlock[]`        | `handbook.guide`    | The body, holding text blocks and the blocks below.                |

Each block a body can hold has its own type and fields. A link is stored in its text block's `markDefs`, and a horizontal rule, `handbook.horizontalRule`, has no fields.

| Field      | Type                           | Block              | Purpose                                               |
| ---------- | ------------------------------ | ------------------ | ----------------------------------------------------- |
| `asset`    | `{ url?: string }`             | `handbook.image`   | The image, once the query resolves it to a URL.       |
| `caption`  | `string`                       | `handbook.image`   | An optional caption shown below the image.            |
| `alt`      | `string`                       | `handbook.image`   | Optional alternative text for the image.              |
| `asset`    | `{ url?: string }`             | `handbook.video`   | The video, once the query resolves it to a URL.       |
| `caption`  | `string`                       | `handbook.video`   | An optional caption shown below the video.            |
| `code`     | `string`                       | `handbook.code`    | The source code.                                      |
| `language` | `string`                       | `handbook.code`    | The language it's highlighted as.                     |
| `variant`  | `SanityHandbookCalloutVariant` | `handbook.callout` | `tip`, `info`, or `warning`.                          |
| `body`     | `PortableTextBlock[]`          | `handbook.callout` | The callout's text, with inline formatting and links. |
| `href`     | `string`                       | `link`             | The address a run of text links to.                   |

<br />

### API

| Export                                                   | Purpose                                                                           |
| -------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `handbookPlugin(config)`                                 | Registers the tool, its document types, and its blocks.                           |
| `handbookStructure(structureBuilder, context, editors?)` | Returns Structure items for the `handbook.handbook` document and the guides list. |
| `useIsHandbookEditor(editors?)`                          | Whether the current user can edit guides.                                         |

<br />

### Types

| Type                            | Purpose                                                         |
| ------------------------------- | --------------------------------------------------------------- |
| `SanityHandbookConfig`          | Everything `handbookPlugin` accepts.                            |
| `SanityHandbookMetadata`        | The `handbook` property on field and document definitions.      |
| `SanityHandbookDocumentRole`    | A role, with its title, description, and document definitions.  |
| `SanityHandbookBlockDefinition` | A custom block, as a schema definition paired with a component. |
| `SanityHandbook`                | The `handbook.handbook` document.                               |
| `SanityHandbookGuideGroup`      | A group of guides, in order.                                    |
| `SanityHandbookGuide`           | A guide document, with its title, description, and body.        |
| `SanityHandbookImage`           | An image block.                                                 |
| `SanityHandbookVideo`           | A video block.                                                  |
| `SanityHandbookCode`            | A code block.                                                   |
| `SanityHandbookCallout`         | A callout block.                                                |
| `SanityHandbookCalloutVariant`  | `"tip"`, `"info"`, or `"warning"`.                              |
| `SanityHandbookHorizontalRule`  | A horizontal rule block.                                        |
| `SanityHandbookLink`            | The link annotation.                                            |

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
