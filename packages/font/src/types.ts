import type { SanityFontNames } from "@driftime/sanity-plugin-font/names";

/** Schema type name of the font object. */
export const fontTypeName = "font";

/** Schema type name of an uploaded font file. */
export const fontFileTypeName = "fontFile";

/** Where a font comes from, in the order the picker offers them. */
export const fontSources = ["google", "upload"] as const;

/**
 * Where a font comes from: the Google Fonts catalog, or files uploaded to the dataset.
 *
 * @public
 */
export type SanityFontSource = (typeof fontSources)[number];

/** Accepts any string without losing a union's autocomplete suggestions. */
type AnyString = string & NonNullable<unknown>;

/**
 * Name of a Google Fonts family, checked against the catalog once the build step has downloaded it, or any name before
 * then.
 *
 * @public
 */
export type SanityFontFamily = [SanityFontNames] extends [never] ? AnyString : SanityFontNames;

/** Kinds of typeface, in the order the picker lists them. */
export const fontCategories = ["sans-serif", "serif", "display", "handwriting", "monospace"] as const;

/**
 * Kind of typeface, which decides the fallback shown while the font loads.
 *
 * @public
 */
export type SanityFontCategory = (typeof fontCategories)[number];

/** How a font is shown while it loads, as CSS's `font-display` names them. */
export const fontDisplays = ["auto", "block", "swap", "fallback", "optional"] as const;

/**
 * How a font is shown while it loads, as CSS's `font-display` names them.
 *
 * @public
 */
export type SanityFontDisplay = (typeof fontDisplays)[number];

/** Weights a font can be loaded in, from thinnest to heaviest. */
export const fontWeights = [100, 200, 300, 400, 500, 600, 700, 800, 900] as const;

/**
 * Weight a font can be loaded in.
 *
 * @public
 */
export type SanityFontWeight = (typeof fontWeights)[number];

/** Styles a font can be loaded in. */
export const fontStyles = ["normal", "italic"] as const;

/**
 * Style a font can be loaded in.
 *
 * @public
 */
export type SanityFontStyle = (typeof fontStyles)[number];

/**
 * File asset an uploaded font file points to. A query expands it to read the URL.
 *
 * @public
 */
export interface SanityFontAsset {
  /** ID of the asset, until the query expands it. */
  _ref?: string;
  /** Address the file is served from, once the query expands the asset. */
  url?: string;
}

/**
 * One uploaded font file, with the weight and style it holds.
 *
 * @public
 */
export interface SanityFontFile {
  _type: typeof fontFileTypeName;
  _key: string;
  /** The file asset. */
  asset?: SanityFontAsset;
  /** Name of the family the file belongs to, read from the file. */
  family?: string;
  /** Weight the file holds, or the lightest a variable font file covers. */
  weight?: SanityFontWeight;
  /** Heaviest weight a variable font file covers, or undefined for a file with one weight. */
  maxWeight?: SanityFontWeight;
  /** Style the file holds. */
  style?: SanityFontStyle;
}

/**
 * Stored font: a Google Fonts family with the weights and styles to load, or a family uploaded as files.
 *
 * @public
 */
export interface SanityFont {
  _type: typeof fontTypeName;
  /** Where the font comes from. */
  source?: SanityFontSource;
  /** Name of the font family. */
  family?: string;
  /** Kind of typeface. */
  category?: SanityFontCategory;
  /** Weights to load from Google Fonts, saved when the family is chosen. */
  weights?: SanityFontWeight[];
  /** Styles to load from Google Fonts, saved when the family is chosen. */
  styles?: SanityFontStyle[];
  /** Uploaded files, one for each weight and style. */
  files?: SanityFontFile[];
}
