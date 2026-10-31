import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { isDefined } from "@repo/lib/utils";

/**
 * Resolves symbolic links in a path, so a package linked into `node_modules` matches its real location.
 *
 * @param file - The path.
 * @returns The real path, or the path unchanged when it doesn't exist.
 */
function resolveRealPath(file: string) {
  try {
    return realpathSync(file);
  } catch {
    return file;
  }
}

/**
 * Path of the placeholder catalog module the Studio imports, which the build step replaces. The build step's own code
 * is published next to it, so the path is found from this file's location.
 */
export const catalogModulePath = resolveRealPath(fileURLToPath(new URL("catalog.js", import.meta.url)));

/**
 * Checks whether a module the bundler is loading is the placeholder catalog.
 *
 * @param id - The module's path, possibly followed by a query.
 * @returns Whether it's the placeholder.
 */
export function isCatalogModule(id: string) {
  const [file] = id.split("?");

  return isDefined(file) && resolveRealPath(file) === catalogModulePath;
}

/**
 * Writes the module that replaces the placeholder catalog, which imports the catalog only when a picker opens.
 *
 * @param specifier - What the bundler imports the catalog from, or undefined when there's no catalog to import.
 * @returns The module's code.
 */
export function createCatalogModule(specifier: string | undefined) {
  if (!isDefined(specifier)) return "export const fontCatalog = { ready: true };";

  return `export const fontCatalog = { ready: true, load: () => import(${JSON.stringify(specifier)}) };`;
}
