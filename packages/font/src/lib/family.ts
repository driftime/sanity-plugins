import { isDefined } from "@repo/lib/utils";
import { stegaClean } from "@sanity/client/stega";

import type { SanityFont } from "@/types";

/**
 * Reads the name a font is used under: the family entered for it, or for an uploaded font left without one, the
 * family its files name.
 *
 * @param value - The stored font.
 * @returns The family name, cleaned, or undefined when neither gives one.
 */
export function getFamilyName(value: Partial<SanityFont> | undefined) {
  const { source, family, files } = value ?? {};

  const entered = stegaClean(family)?.trim();
  if (isDefined(entered)) return entered;
  if (stegaClean(source) !== "upload") return undefined;

  return files?.map((file) => stegaClean(file.family)?.trim()).find((name) => isDefined(name));
}
