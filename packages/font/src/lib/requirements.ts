import { isDefined } from "@repo/lib/utils";

import { fontWeightLabels } from "@/config/weights";
import type { CatalogFamily } from "@/lib/catalog";
import type { SanityFontFile, SanityFontStyle, SanityFontWeight } from "@/types";

/** One weight in one style. */
export interface FontVariant {
  /** The weight. */
  weight: SanityFontWeight;
  /** The style. */
  style: SanityFontStyle;
}

/**
 * Lists every combination of the weights and styles, lightest first, with each weight's italic after its normal.
 *
 * @param weights - The weights.
 * @param styles - The styles.
 * @returns The combinations.
 */
export function listVariants(weights: SanityFontWeight[], styles: SanityFontStyle[]): FontVariant[] {
  return weights.flatMap((weight) => styles.map((style) => ({ weight, style })));
}

/**
 * Names a weight and style the way type designers do, such as "Bold Italic".
 *
 * @param variant - The weight and style.
 * @returns The name.
 */
export function describeVariant({ weight, style }: FontVariant) {
  const label = fontWeightLabels[weight];

  if (style === "normal") return label;

  return weight === 400 ? "Italic" : `${label} Italic`;
}

/**
 * Names the weights and style a file holds, such as "Bold Italic", or "Thin to Black" for a variable font.
 *
 * @param file - The file's weight, heaviest weight, and style.
 * @returns The name.
 */
export function describeFile({ weight, maxWeight, style }: Pick<SanityFontFile, "weight" | "maxWeight" | "style">) {
  if (!isDefined(weight)) return "Font file";
  if (!isDefined(maxWeight)) return describeVariant({ weight, style: style ?? "normal" });

  const range = `${fontWeightLabels[weight]} to ${fontWeightLabels[maxWeight]}`;

  return style === "italic" ? `${range} Italic` : range;
}

/**
 * Checks whether a Google family has every weight, style, and character set a field requires.
 *
 * @param family - The family.
 * @param variants - The weights and styles required.
 * @param subsets - The character sets required.
 * @returns Whether the family meets them all.
 */
export function meetsRequirements(family: CatalogFamily, variants: FontVariant[], subsets: string[]) {
  const { weights, italics } = family;

  return (
    variants.every(({ weight, style }) => (style === "italic" ? italics : weights).includes(weight)) &&
    subsets.every((subset) => family.subsets.includes(subset))
  );
}

/**
 * Checks whether an uploaded file holds a weight and style, counting every weight a variable font file covers.
 *
 * @param file - The file.
 * @param variant - The weight and style.
 * @returns Whether the file holds it.
 */
function holdsVariant(file: SanityFontFile, { weight, style }: FontVariant) {
  const { weight: lightest, maxWeight, style: fileStyle } = file;
  if (!isDefined(file.asset?._ref) || !isDefined(lightest) || (fileStyle ?? "normal") !== style) return false;

  return weight === lightest || (isDefined(maxWeight) && weight >= lightest && weight <= maxWeight);
}

/**
 * Identifies the weights and style a file holds, so two files holding the same ones can be told apart from the rest.
 *
 * @param file - The file's weight, heaviest weight, and style.
 * @returns The identifier.
 */
export function getCoverageKey({ weight, maxWeight, style }: Pick<SanityFontFile, "weight" | "maxWeight" | "style">) {
  return `${weight ?? ""}-${maxWeight ?? ""}-${style ?? "normal"}`;
}

/**
 * Lists the uploaded files that hold the same weights and style as a file before them.
 *
 * @param files - The uploaded files, in order.
 * @returns The repeated files.
 */
export function findDuplicateFiles(files: SanityFontFile[]) {
  const seen = new Set<string>();

  return files.filter((file) => {
    if (!isDefined(file.weight)) return false;

    const coverage = getCoverageKey(file);
    const repeated = seen.has(coverage);

    seen.add(coverage);

    return repeated;
  });
}

/**
 * Lists the weights and styles the uploaded files actually hold, for showing them. A variable font file shows the
 * required weights within its range, or its lightest and heaviest when none are.
 *
 * @param files - The uploaded files.
 * @param required - The weights and styles the field requires.
 * @returns The weights and styles, lightest first, with each weight's italic after its normal.
 */
export function listFileVariants(files: SanityFontFile[], required: FontVariant[]) {
  const variants = files.flatMap(({ asset, weight, maxWeight, style = "normal" }): FontVariant[] => {
    if (!isDefined(asset?._ref) || !isDefined(weight)) return [];
    if (!isDefined(maxWeight)) return [{ weight, style }];

    const inRange = required.filter(
      (variant) => variant.style === style && variant.weight >= weight && variant.weight <= maxWeight,
    );

    return isDefined(inRange)
      ? inRange
      : [
          { weight, style },
          { weight: maxWeight, style },
        ];
  });

  const unique = new Map(variants.map((variant) => [`${variant.weight}-${variant.style}`, variant]));

  return [...unique.values()].toSorted(
    (first, second) =>
      first.weight - second.weight || (first.style === "italic" ? 1 : 0) - (second.style === "italic" ? 1 : 0),
  );
}

/**
 * Lists the weights and styles a field requires that no uploaded file holds.
 *
 * @param files - The uploaded files.
 * @param variants - The weights and styles required.
 * @returns The missing weights and styles.
 */
export function listMissingVariants(files: SanityFontFile[], variants: FontVariant[]) {
  return variants.filter((variant) => !files.some((file) => holdsVariant(file, variant)));
}
