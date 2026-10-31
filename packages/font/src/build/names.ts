import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { isDefined } from "@repo/lib/utils";

import { catalogModulePath } from "@/build/module";
import { pluginName } from "@/config/defaults";

/** Types file the plugin reads family names from, published next to the placeholder catalog. */
const namesFile = path.join(path.dirname(catalogModulePath), "names.d.ts");

/**
 * Writes the catalog's family names into the plugin's own types, so options that list families are checked against
 * them. The file is replaced rather than edited, because pnpm shares a package's files between projects.
 *
 * @param families - Every family name in the catalog.
 */
export async function writeFontNames(families: string[]) {
  const union = [...new Set(families)].toSorted().map((name) => JSON.stringify(name));

  const content = [
    `// Written by ${pluginName}'s build step from the Google Fonts catalog.`,
    `export type SanityFontNames = ${isDefined(union) ? union.join(" | ") : "never"};`,
    "",
  ].join("\n");

  const current = await readFile(namesFile, "utf8").catch(() => "");
  if (current === content) return;

  const temporary = `${namesFile}.${process.pid}.tmp`;
  await writeFile(temporary, content);
  await rename(temporary, namesFile);
}
