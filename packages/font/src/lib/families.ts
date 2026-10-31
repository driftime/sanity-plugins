import { fontCatalog } from "@driftime/sanity-plugin-font/catalog";
import { isDefined } from "@repo/lib/utils";

import type { CatalogFamily } from "@/lib/catalog";
import { parseCatalog } from "@/lib/catalog";

/** Why the catalog can't be shown, and what to do about it, with code marked by backticks. */
interface CatalogProblem {
  /** What's wrong, in a few words. */
  title: string;
  /** What to do about it. */
  description: string;
}

/** Outcome of loading the catalog: its families, or why they can't be shown. */
export type CatalogResult =
  | { families: CatalogFamily[]; problem?: undefined }
  | { families?: undefined; problem: CatalogProblem };

/**
 * Normalises text for search, so a family matches however its name is spaced or capitalised.
 *
 * @param value - The text.
 * @returns The normalised text.
 */
export function normalizeTerms(value: string) {
  return value.toLowerCase().replaceAll(/[\s-]+/gu, "");
}

/**
 * Loads the catalog the build step downloaded.
 *
 * @returns The families, or why they can't be shown.
 */
async function readCatalog(): Promise<CatalogResult> {
  const { ready, load } = fontCatalog;

  if (!ready) {
    return {
      problem: {
        title: "Google Fonts isn't set up",
        description: "Add `withFonts()` to the Studio's build configuration, then restart the Studio.",
      },
    };
  }

  if (!isDefined(load)) {
    return {
      problem: {
        title: "Couldn't download Google Fonts",
        description: "The Studio's build couldn't reach Google Fonts. Check the connection, then restart the Studio.",
      },
    };
  }

  const module = await load();
  const families = parseCatalog(module.default);
  if (!isDefined(families)) {
    return { problem: { title: "Couldn't load Google Fonts", description: "Restart the Studio and try again." } };
  }

  return { families };
}

/** Catalog request shared by every field in the session, since the catalog never changes while the Studio runs. */
let catalogRequest: Promise<CatalogResult> | undefined = undefined;

/**
 * Loads the catalog, reusing a request already in progress.
 *
 * @returns The families, or why they can't be shown.
 */
export async function requestCatalog() {
  catalogRequest ??= readCatalog();

  const result = await catalogRequest;

  return result;
}
