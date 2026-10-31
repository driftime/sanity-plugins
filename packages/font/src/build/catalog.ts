import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";

import { isDefined, isRecord } from "@repo/lib/utils";

import { writeFontNames } from "@/build/names";
import { logger } from "@/config/defaults";
import type { CatalogFamily } from "@/lib/catalog";
import { parseCatalog, parseWeights } from "@/lib/catalog";
import type { SanityFontCategory } from "@/types";

/** A catalog the build step has written, and the file it's in. */
interface WrittenCatalog {
  /** Path of the file. */
  file: string;
  /** Every family in it, most popular first. */
  families: CatalogFamily[];
}

/** Google Fonts' own list of families, which only Node can read because it sends no CORS header. */
const metadataUrl = "https://fonts.google.com/metadata/fonts";

/** How long a downloaded catalog is used before it's downloaded again, so restarting a dev server stays offline. */
const cacheLifetime = 24 * 60 * 60 * 1000;

/** Kind of typeface each Google Fonts category maps to. */
const categories: Record<string, SanityFontCategory> = {
  "Sans Serif": "sans-serif",
  Serif: "serif",
  Display: "display",
  Handwriting: "handwriting",
  Monospace: "monospace",
};

/**
 * Converts one family from Google's list, keeping only what the picker filters and previews by.
 *
 * @param value - The family from Google's list.
 * @returns The family and its rank in popularity, or undefined when it can't be read or has no weight a font field can
 *   load.
 */
function convertFamily(value: unknown) {
  if (!isRecord(value)) return undefined;

  const { family, category, fonts, axes, subsets, trending, dateAdded, popularity } = value;
  const mapped = typeof category === "string" ? categories[category] : undefined;
  if (typeof family !== "string" || !isDefined(mapped) || !isRecord(fonts) || !Array.isArray(subsets)) {
    return undefined;
  }

  const variants = Object.keys(fonts);
  const weights = parseWeights(variants.filter((key) => !key.endsWith("i")).map(Number));
  const italics = parseWeights(variants.filter((key) => key.endsWith("i")).map((key) => Number(key.slice(0, -1))));
  if (!isDefined(weights) && !isDefined(italics)) return undefined;

  const converted: CatalogFamily = {
    family,
    category: mapped,
    weights,
    italics,
    variable: Array.isArray(axes) && isDefined(axes),
    // Google lists `menu` on every family, for the cut-down font its own site uses to draw family names.
    subsets: subsets.filter((subset: unknown): subset is string => typeof subset === "string" && subset !== "menu"),
    trending: typeof trending === "number" ? trending : Number.MAX_SAFE_INTEGER,
    added: typeof dateAdded === "string" ? dateAdded : "",
  };

  return { converted, popularity: typeof popularity === "number" ? popularity : Number.POSITIVE_INFINITY };
}

/**
 * Downloads Google's list of families and converts it.
 *
 * @returns Every family, most popular first, or undefined when Google couldn't be reached or the list couldn't be read.
 */
async function downloadCatalog() {
  try {
    const response = await fetch(metadataUrl, { signal: AbortSignal.timeout(20_000) });
    if (!response.ok) return undefined;

    const metadata: unknown = await response.json();
    if (!isRecord(metadata) || !Array.isArray(metadata["familyMetadataList"])) return undefined;

    const families = metadata["familyMetadataList"].flatMap((entry: unknown) => {
      const family = convertFamily(entry);

      return isDefined(family) ? [family] : [];
    });

    return families.toSorted((first, second) => first.popularity - second.popularity).map(({ converted }) => converted);
  } catch {
    return undefined;
  }
}

/**
 * Reads the catalog an earlier build wrote.
 *
 * @param file - Path of the file.
 * @returns The families and how long ago they were written, or undefined when there's no usable file.
 */
async function readCachedCatalog(file: string) {
  try {
    const [content, details] = await Promise.all([readFile(file, "utf8"), stat(file)]);
    const families = parseCatalog(JSON.parse(content));

    return isDefined(families) ? { families, written: details.mtime } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Downloads the catalog unless a recent one is cached, and writes it where the bundler can import it. If Google can't
 * be reached, the last download is used instead.
 *
 * @param root - The project folder.
 * @returns The catalog, or undefined when there's neither a download nor an earlier one to use.
 */
async function writeCatalogOnce(root: string): Promise<WrittenCatalog | undefined> {
  const file = path.join(root, "node_modules", ".cache", "driftime-font", "catalog.json");
  const cached = await readCachedCatalog(file);

  if (isDefined(cached) && Date.now() - cached.written.getTime() < cacheLifetime) {
    return { file, families: cached.families };
  }

  const families = await downloadCatalog();

  if (isDefined(families)) {
    const temporary = `${file}.${randomUUID()}.tmp`;

    // The browser and server builds can write at once, so the catalog is swapped in whole.
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(temporary, JSON.stringify(families));
    await rename(temporary, file);
    logger.info(`Downloaded ${families.length.toLocaleString("en-US")} Google Fonts families.`);

    return { file, families };
  }

  if (isDefined(cached)) {
    logger.warn(
      `Couldn't reach Google Fonts, so the picker lists the families downloaded on ${cached.written.toLocaleDateString("en-US", { dateStyle: "long" })}.`,
    );

    return { file, families: cached.families };
  }

  logger.error("Couldn't reach Google Fonts, and there's no earlier download to use. Restart once it can be reached.");

  return undefined;
}

/**
 * Writes the catalog, then the family names the plugin's types check options against.
 *
 * @param root - The project folder.
 * @returns The catalog, or undefined when there's neither a download nor an earlier one to use.
 */
async function prepareCatalog(root: string) {
  const catalog = await writeCatalogOnce(root);
  if (isDefined(catalog)) await writeFontNames(catalog.families.map(({ family }) => family));

  return catalog;
}

/** Catalog writes in progress, keyed by project folder, so one process downloads the catalog once. */
const catalogWrites = new Map<string, Promise<WrittenCatalog | undefined>>();

/**
 * Writes the catalog for a project, reusing a write already in progress.
 *
 * @param root - The project folder.
 * @returns The catalog, or undefined when there's neither a download nor an earlier one to use.
 */
export async function writeFontCatalog(root: string) {
  let write = catalogWrites.get(root);

  if (!isDefined(write)) {
    write = prepareCatalog(root);
    catalogWrites.set(root, write);
  }

  const catalog = await write;

  return catalog;
}
