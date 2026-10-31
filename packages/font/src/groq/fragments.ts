import type { SanityFont, SanityFontAsset, SanityFontFile } from "@/types";

/**
 * GROQ projection that expands an uploaded font's files, so their URLs arrive with the font. Spread it into the
 * projection of a font field, such as `headingFont { ${fontFragment} }`.
 *
 * @public
 */
export const fontFragment = `..., ${"files" satisfies keyof SanityFont}[] { ..., ${"asset" satisfies keyof SanityFontFile}-> { ${"url" satisfies keyof SanityFontAsset} } }`;
