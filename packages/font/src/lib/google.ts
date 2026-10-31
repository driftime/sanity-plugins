import { isDefined } from "@repo/lib/utils";

import type { SanityFontDisplay, SanityFontStyle, SanityFontWeight } from "@/types";

/**
 * Builds the address of Google Fonts' stylesheet for a family, in every combination of the weights and styles given.
 * The Studio's previews and the site both load fonts through it, so they always ask Google for the same thing.
 *
 * @param family - Name of the family.
 * @param weights - Weights to load.
 * @param styles - Styles to load.
 * @param display - How the font is shown while it loads.
 * @param text - Characters to load, or undefined for the whole font.
 * @returns The stylesheet's address.
 */
export function createStylesheetUrl(
  family: string,
  weights: SanityFontWeight[],
  styles: SanityFontStyle[],
  display: SanityFontDisplay = "swap",
  text?: string,
) {
  const name = encodeURIComponent(family).replaceAll("%20", "+");
  const sortedWeights = [...new Set(weights)].toSorted((first, second) => first - second);
  const italic = styles.includes("italic");
  const normal = !italic || styles.includes("normal");

  const variants = italic
    ? `:ital,wght@${[...(normal ? sortedWeights.map((weight) => `0,${weight}`) : []), ...sortedWeights.map((weight) => `1,${weight}`)].join(";")}`
    : `:wght@${sortedWeights.join(";")}`;

  const parameters = [
    `family=${name}${isDefined(sortedWeights) ? variants : ""}`,
    `display=${display}`,
    ...(isDefined(text) ? [`text=${encodeURIComponent(text)}`] : []),
  ];

  return `https://fonts.googleapis.com/css2?${parameters.join("&")}`;
}
