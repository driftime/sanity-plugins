import { isDefined, isRecord } from "@repo/lib/utils";

import type { SanityFontCategory, SanityFontWeight } from "@/types";
import { fontCategories, fontWeights } from "@/types";

/** One Google Fonts family, with what the picker filters, sorts, and previews by. */
export interface CatalogFamily {
  /** Name of the family. */
  family: string;
  /** Kind of typeface. */
  category: SanityFontCategory;
  /** Weights available in the normal style. */
  weights: SanityFontWeight[];
  /** Weights available in italic. */
  italics: SanityFontWeight[];
  /** Whether the family is a variable font. */
  variable: boolean;
  /** Character sets the family covers, such as `latin`. */
  subsets: string[];
  /** Google's ranking of how quickly the family is gaining use, where 1 is the fastest. */
  trending: number;
  /** Date Google added the family, as `YYYY-MM-DD`. */
  added: string;
}

/**
 * Loads the downloaded catalog, as a module whose default export is the list of families.
 *
 * @public
 */
export type FontCatalogLoader = () => Promise<{ default: unknown }>;

/**
 * What the build step generates: whether it ran, and the loader for the catalog it downloaded.
 *
 * @public
 */
export interface FontCatalog {
  /** Whether the build step generated the catalog, rather than the placeholder being used. */
  ready: boolean;
  /** Loads the catalog, or undefined when the build step couldn't download one. */
  load?: FontCatalogLoader;
}

/**
 * Reads a list of weights, keeping only the ones a font can be loaded in.
 *
 * @param value - The value to read.
 * @returns The weights.
 */
export function parseWeights(value: unknown) {
  if (!Array.isArray(value)) return [];

  return fontWeights.filter((weight) => value.includes(weight));
}

/**
 * Reads one family of the catalog.
 *
 * @param value - The value to read.
 * @returns The family, or undefined when the value isn't one.
 */
function parseCatalogFamily(value: unknown): CatalogFamily | undefined {
  if (!isRecord(value)) return undefined;

  const { family, category, weights, italics, variable, subsets, trending, added } = value;
  const parsedCategory = fontCategories.find((member) => member === category);

  if (
    typeof family !== "string" ||
    !isDefined(parsedCategory) ||
    !Array.isArray(subsets) ||
    typeof trending !== "number" ||
    typeof added !== "string"
  ) {
    return undefined;
  }

  return {
    family,
    category: parsedCategory,
    weights: parseWeights(weights),
    italics: parseWeights(italics),
    variable: variable === true,
    subsets: subsets.filter((subset: unknown) => typeof subset === "string"),
    trending,
    added,
  };
}

/**
 * Reads the catalog, keeping only the families whose data is usable.
 *
 * @param value - The value to read.
 * @returns The families, or undefined when the value isn't a catalog.
 */
export function parseCatalog(value: unknown) {
  if (!Array.isArray(value)) return undefined;

  return value.flatMap((entry: unknown) => {
    const family = parseCatalogFamily(entry);

    return isDefined(family) ? [family] : [];
  });
}
