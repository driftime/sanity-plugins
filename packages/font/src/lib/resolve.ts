import { isDefined } from "@repo/lib/utils";
import { stegaClean } from "@sanity/client/stega";

import { fontFallbacks } from "@/config/fallbacks";
import { getFamilyName } from "@/lib/family";
import { createStylesheetUrl } from "@/lib/google";
import { hashText } from "@/lib/hash";
import type {
  SanityFont,
  SanityFontCategory,
  SanityFontDisplay,
  SanityFontFile,
  SanityFontStyle,
  SanityFontWeight,
} from "@/types";
import { fontCategories, fontDisplays, fontStyles, fontWeights } from "@/types";

/**
 * Options for resolving a font.
 *
 * @public
 */
export interface SanityResolveFontOptions {
  /** How the font is shown while it loads, as CSS's `font-display` names it. Defaults to `swap`. */
  display?: SanityFontDisplay;
  /** Whether the page hints that the font's files should start downloading early. Defaults to `true`. */
  preload?: boolean;
  /** Fonts shown in its place while it loads, or if it can't, such as `["Geist", "sans-serif"]`. Defaults to a fallback for its kind of typeface. */
  fallback?: string[];
  /**
   * CSS variable the `variable` class defines, such as `--font-heading`. A name that isn't a valid custom property is
   * ignored, and without one there's no `variable` class.
   */
  variable?: string;
}

/**
 * An origin to connect to early, with whether the connection needs CORS to match the requests that follow.
 *
 * @public
 */
export interface SanityFontPreconnect {
  /** The origin. */
  href: string;
  /** Whether the requests to it use CORS, as font files do. */
  crossOrigin: boolean;
}

/**
 * An uploaded file to preload, with the attributes a preload link needs.
 *
 * @public
 */
export interface SanityFontPreload {
  /** Address of the file. */
  href: string;
  /** MIME type of the file, such as `font/woff2`. */
  type: string;
}

/**
 * A stored font, ready for a site to load and apply.
 *
 * @public
 */
export interface SanityResolvedFont {
  /** Class that sets the font as an element's `font-family`. */
  className: string;
  /** Inline style that sets the font as an element's `font-family`. */
  style: { fontFamily: string };
  /** Class that defines the CSS variable named in the options, or undefined when none was named. */
  variable?: string;
  /** Value for `font-family`: the family, then a fallback for its kind of typeface. */
  fontFamily: string;
  /** Google Fonts stylesheet to link, or undefined for an uploaded font. */
  stylesheet?: string;
  /** `@font-face` rules for an uploaded font, or undefined for a Google font. */
  fontFace?: string;
  /** Every rule the classes and an uploaded font's files need, for a `<style>` element. */
  css: string;
  /** Origins to connect to early, so the font's files start downloading sooner. */
  preconnect: SanityFontPreconnect[];
  /** Uploaded files to preload, empty for a Google font. */
  preload: SanityFontPreload[];
}

/** Generic font families, which CSS reads as keywords and so are never quoted. */
const genericFamilies = new Set([
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
  "ui-serif",
  "ui-sans-serif",
  "ui-monospace",
  "ui-rounded",
  "emoji",
  "math",
  "fangsong",
]);

/** A valid CSS custom property name, which is also safe to use in a class name. */
const variablePattern = /^--[A-Za-z_][\w-]*$/u;

/** Format and MIME type of each font file extension. */
const fileFormats: Record<string, { format: string; type: string }> = {
  woff2: { format: "woff2", type: "font/woff2" },
  woff: { format: "woff", type: "font/woff" },
};

/**
 * Quotes text as a CSS string, so a stored value can't end the string and add rules of its own, or end the `<style>`
 * element a site puts the rules in.
 *
 * @param value - The text.
 * @returns The quoted string.
 */
function quoteCss(value: string) {
  const escaped = value
    .replaceAll(/[\n\r\f]/gu, " ")
    .replaceAll(/["\\]/gu, String.raw`\$&`)
    .replaceAll("<", String.raw`\3c `);

  return `"${escaped}"`;
}

/**
 * Narrows a stored value to one of a list's members.
 *
 * @param list - The members.
 * @param value - The stored value.
 * @returns The value, or undefined when it isn't a member.
 */
function readMember<Member>(list: readonly Member[], value: unknown) {
  return list.find((member) => member === value);
}

/**
 * Builds the `@font-face` rule and preload for one uploaded file.
 *
 * @param family - Name of the family, cleaned.
 * @param file - The file.
 * @param display - How the font is shown while it loads.
 * @returns The rule and preload, or undefined when the file's URL or format can't be read.
 */
function resolveFontFile(family: string, file: SanityFontFile, display: SanityFontDisplay) {
  const url = stegaClean(file.asset?.url);
  if (!isDefined(url) || !url.startsWith("https://")) return undefined;

  const extension = new URL(url).pathname.split(".").at(-1)?.toLowerCase();
  const format = isDefined(extension) ? fileFormats[extension] : undefined;
  if (!isDefined(format)) return undefined;

  const weight = readMember(fontWeights, file.weight) ?? 400;
  const maxWeight = readMember(fontWeights, file.maxWeight);
  const style = readMember(fontStyles, stegaClean(file.style)) ?? "normal";
  const weightRange = isDefined(maxWeight) && maxWeight > weight ? `${weight} ${maxWeight}` : `${weight}`;

  const rule = [
    "@font-face {",
    `  font-family: ${quoteCss(family)};`,
    `  font-style: ${style};`,
    `  font-weight: ${weightRange};`,
    `  font-display: ${display};`,
    `  src: url(${quoteCss(url)}) format("${format.format}");`,
    "}",
  ].join("\n");

  return { rule, preload: { href: url, type: format.type } };
}

/**
 * Works out how a font is loaded: Google's stylesheet, or the `@font-face` rules and files of an upload.
 *
 * @param value - The stored font.
 * @param family - Name of the family, cleaned.
 * @param display - How the font is shown while it loads.
 * @returns How the font is loaded, or undefined when an uploaded font has no file that can be read.
 */
function resolveLoading(value: SanityFont | undefined, family: string, display: SanityFontDisplay) {
  const { source, weights, styles, files } = value ?? {};

  if (stegaClean(source) === "upload") {
    const resolved = (files ?? []).flatMap((file) => {
      const resolvedFile = resolveFontFile(family, file, display);

      return isDefined(resolvedFile) ? [resolvedFile] : [];
    });
    if (!isDefined(resolved)) return undefined;

    return {
      fontFace: resolved.map(({ rule }) => rule).join("\n"),
      preconnect: [...new Set(resolved.map(({ preload }) => new URL(preload.href).origin))].map((href) => ({
        href,
        crossOrigin: true,
      })),
      preload: resolved.map(({ preload }) => preload),
    };
  }

  const loadedWeights = (weights ?? []).flatMap((weight) => {
    const member: SanityFontWeight | undefined = readMember(fontWeights, weight);

    return isDefined(member) ? [member] : [];
  });
  const loadedStyles = (styles ?? []).flatMap((style) => {
    const member: SanityFontStyle | undefined = readMember(fontStyles, stegaClean(style));

    return isDefined(member) ? [member] : [];
  });

  return {
    stylesheet: createStylesheetUrl(family, loadedWeights, loadedStyles, display),
    // The stylesheet is fetched without CORS and the font files with it, so each origin is connected to to match.
    preconnect: [
      { href: "https://fonts.googleapis.com", crossOrigin: false },
      { href: "https://fonts.gstatic.com", crossOrigin: true },
    ],
    preload: [],
  };
}

/**
 * Resolves a stored font into what a site needs to load and apply it, shaped like a `next/font` font: a class and an
 * inline style that set the font, and a class that defines a CSS variable, with the rules behind them. An uploaded
 * font's files are only read when the query expands their assets.
 *
 * @param value - The stored font.
 * @param options - How the font is loaded and shown, and the CSS variable to define.
 * @returns The font, or undefined when nothing usable was stored.
 * @public
 */
export function resolveFont(
  value: SanityFont | undefined,
  options: SanityResolveFontOptions = {},
): SanityResolvedFont | undefined {
  const family = getFamilyName(value);
  if (!isDefined(family)) return undefined;

  const { display: requestedDisplay, preload: hinted = true, fallback } = options;
  const display = readMember(fontDisplays, requestedDisplay) ?? "swap";
  const loading = resolveLoading(value, family, display);
  if (!isDefined(loading)) return undefined;

  const category: SanityFontCategory = readMember(fontCategories, stegaClean(value?.category)) ?? "sans-serif";
  const stack = (fallback ?? []).map((name) => name.trim()).filter((name) => isDefined(name));
  const fallbackStack = isDefined(stack)
    ? stack.map((name) => (genericFamilies.has(name) ? name : quoteCss(name))).join(", ")
    : fontFallbacks[category];
  const fontFamily = `${quoteCss(family)}, ${fallbackStack}`;
  const className = `font-${hashText(`${fontFamily} ${"stylesheet" in loading ? loading.stylesheet : loading.fontFace}`)}`;
  const variableName =
    isDefined(options.variable) && variablePattern.test(options.variable) ? options.variable : undefined;
  const variable = isDefined(variableName) ? `${className}-${variableName.slice(2)}` : undefined;

  const css = [
    loading.fontFace,
    `.${className} { font-family: ${fontFamily}; }`,
    isDefined(variable) && isDefined(variableName) ? `.${variable} { ${variableName}: ${fontFamily}; }` : undefined,
  ]
    .filter((rule) => isDefined(rule))
    .join("\n");

  const preconnect = hinted ? loading.preconnect : [];
  const preload = hinted ? loading.preload : [];

  return {
    className,
    style: { fontFamily },
    ...(isDefined(variable) && { variable }),
    fontFamily,
    ...("stylesheet" in loading ? { stylesheet: loading.stylesheet } : { fontFace: loading.fontFace }),
    css,
    preconnect,
    preload,
  };
}
