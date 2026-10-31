# Font Guidelines

The rules every package follows are in the root `CLAUDE.md`. This file holds only what applies to Font.

## Environment

**Dependencies.** In addition to the shared rule: `brotli` decodes WOFF2 files in browsers that can't decompress Brotli themselves, which today means Chrome and Edge. It's imported dynamically, so it only loads when one of those browsers reads a WOFF2 upload, and never on the site. Once Chromium supports `"brotli"` in `DecompressionStream`, remove it.

## Structure

**Studio and website parity.** Anything loaded on both sides comes from one shared function, never a second implementation. Here that's Google's stylesheet address: the picker's previews, the field's sample, and the site's resolver all build it through the same function, so the Studio never shows a font the site would ask Google for differently.

**The catalog comes from the build step.** Google's own list of families sends no CORS header, so the Studio can't read it, and its documented API needs a key from every consumer. The build step reads the list in Node instead, keeps only what the picker filters and previews by, and caches it in `node_modules` for a day. It lives in `build/`, and nothing in the Studio or render entries imports it. Vite and Next.js each get an adapter, sharing the download, the cache, and the generated module. As in Icon, the Next.js adapter writes the catalog when Next.js loads its configuration, because Turbopack never finds a file that wasn't there when the build started.

**No fresh copy in a running bundler.** Icon's loader imports a fresh copy of itself because its output depends on packages installed while a dev server runs. The catalog depends only on Google, so the loader stays a plain function.

**The placeholders.** `catalog.ts` and `names.ts` are published as their own files, which the bundler replaces with the generated module and the build step overwrites with the catalog's family names. They're imported by package name and marked `neverBundle`, for the same reason as Icon's placeholders.

**Entry points.** In addition to the shared rule: `./vite` and `./next` are the build step's adapters, and two more exist only because pkg-utils makes a file from each export and these must be files. `./catalog` and `./names` are the placeholders, `./next-loader` is the file bundlers load by path, and `./font-styles` holds `FontStyles` apart from the rest of the render entry, which re-exports it. Kept in its own file, it's dropped with its React import by a site that never renders it, so `resolveFont` stays free of React.

**The picker's grid is hand-built on purpose.** It's virtualised for the same reasons as Icon's, through the grid helpers they share in `@repo/lib`, and only mounted cards load a preview.

## Code

**Previews.** A preview loads only the characters it shows, through Google's `text` parameter, and registers the result under a name of its own, so a cut-down font never stands in for the real one anywhere else in the Studio. A whole screen of rows is mounted above and below the visible ones, so cards have loaded before they scroll into view, and a sample that has loaded is reused straight away when it's shown again.

**Styling.** In addition to the shared rule: the render entry mirrors `next/font`. It gives a site a class, a style, and a variable class for each font, and `FontStyles` only writes the rules behind those classes into the head. Where a font is applied is up to the site, so nothing here styles a site's own elements.

**The render path opts out.** As in Icon, everything reachable from `render.ts` that's a component carries `"use no memo"`, because consumers render it inside server components, where hooks can't run.

**Uploaded files describe themselves.** Each file's family, weight, range of weights, and style are read from its own tables before it's uploaded, and the files' family and kind of typeface fill an empty family and kind. A file from another family, or one repeating another file's weights and style, is never uploaded, because removing it after the fact leaves an orphaned asset. Authors never enter them, so don't bring the fields back as a fallback: a file that can't be read fails validation instead.

**Requirements are stored with the choice.** A Google font stores the weights and styles its field required when it was chosen, so the site loads them without reading the schema. Don't derive them on the site instead.

## Sanity

**Data strings.** In addition to the shared rule: every stored string is written into CSS or a URL, so every read goes through `stegaClean`.

## Security

**Stored values are written into CSS.** Anyone who can write to the dataset can change a family name or a file URL, and a site puts the result in a `<style>` element. Every string goes through the CSS quoting in the resolver, which also escapes `<`, and a file URL must be `https` with a font file's extension.
