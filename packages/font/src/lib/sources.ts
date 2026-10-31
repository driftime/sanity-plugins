import type { SanityFont, SanityFontSource } from "@/types";

/** Fields only one source sets, which are cleared when the font switches to the other. */
const sourceFields: Record<SanityFontSource, (keyof SanityFont)[]> = {
  google: ["weights", "styles"],
  upload: ["files"],
};

/**
 * Lists the fields to clear when a font switches source. The family and kind of typeface are cleared too, since they
 * described the other source's font.
 *
 * @param source - The new source.
 * @returns The fields to clear.
 */
export function getStaleFields(source: SanityFontSource): (keyof SanityFont)[] {
  const other: SanityFontSource = source === "google" ? "upload" : "google";

  return ["family", "category", ...sourceFields[other]];
}

/**
 * Checks whether a font holds uploaded files, so the upload fields are only shown and required for an upload.
 *
 * @param parent - The font.
 * @returns Whether the font is an upload.
 */
export function isUpload(parent: unknown) {
  return typeof parent === "object" && parent !== null && "source" in parent && parent.source === "upload";
}
