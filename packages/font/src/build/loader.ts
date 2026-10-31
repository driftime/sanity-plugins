import path from "node:path";

import { isDefined } from "@repo/lib/utils";

import { writeFontCatalog } from "@/build/catalog";
import { createCatalogModule } from "@/build/module";

/**
 * The parts of a webpack or Turbopack loader's context the build step uses.
 *
 * @public
 */
export interface LoaderContext {
  /** Path of the module being loaded. */
  resourcePath: string;
}

/**
 * Generates the module that replaces the placeholder catalog, importing the catalog from where the build step wrote it.
 *
 * @param resourcePath - Path of the placeholder being replaced.
 * @returns The module's code.
 */
export async function generateCatalogModule(resourcePath: string) {
  const catalog = await writeFontCatalog(process.cwd());
  if (!isDefined(catalog)) return createCatalogModule(undefined);

  const relative = path.relative(path.dirname(resourcePath), catalog.file).replaceAll("\\", "/");

  return createCatalogModule(relative.startsWith(".") ? relative : `./${relative}`);
}
