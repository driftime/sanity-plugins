import { isDefined, isRecord } from "@repo/lib/utils";

import { defaultSources, defaultStyles, defaultSubsets, defaultWeights } from "@/config/defaults";
import { parseWeights } from "@/lib/catalog";
import type { SanityFontConfig, SanityFontOptions } from "@/plugin";
import { fontCategories, fontSources, fontStyles, fontWeights } from "@/types";

/**
 * Keeps the members of a configured list that a font can use, in their definition's order.
 *
 * @param list - Every allowed member, in order.
 * @param configured - The configured list, or undefined when none is set.
 * @returns The members, or undefined when none are usable.
 */
function selectMembers<Member>(list: readonly Member[], configured: Member[] | undefined) {
  const selected = list.filter((member) => configured?.includes(member) === true);

  return isDefined(selected) ? selected : undefined;
}

/**
 * Reads a field's options where only their shape is known, as in validation.
 *
 * @param value - The options.
 * @returns The options, or undefined when there are none.
 */
export function readFontOptions(value: unknown): SanityFontOptions | undefined {
  if (!isRecord(value)) return undefined;

  const { sources, categories, weights, styles, subsets } = value;

  return {
    ...(Array.isArray(sources) && { sources: fontSources.filter((source) => sources.includes(source)) }),
    ...(Array.isArray(categories) && {
      categories: fontCategories.filter((category) => categories.includes(category)),
    }),
    ...(Array.isArray(weights) && { weights: parseWeights(weights) }),
    ...(Array.isArray(styles) && { styles: fontStyles.filter((style) => styles.includes(style)) }),
    ...(Array.isArray(subsets) && {
      subsets: subsets.filter((subset: unknown): subset is string => typeof subset === "string"),
    }),
  };
}

/**
 * Resolves what a font field offers, requires, and previews. A field's own settings replace the plugin's, and a list
 * with nothing usable in it falls back to the default.
 *
 * @param options - The field's options.
 * @param config - The plugin configuration.
 * @returns The field's settings.
 */
export function resolveFontOptions(options: SanityFontOptions | undefined, config: SanityFontConfig) {
  const subsets = (options?.subsets ?? config.subsets)?.filter((subset) => isDefined(subset));
  const families = (options?.families ?? config.families)?.filter((family) => isDefined(family));
  const previewText = options?.preview?.text ?? config.preview?.text;

  return {
    sources: selectMembers(fontSources, options?.sources ?? config.sources) ?? defaultSources,
    categories: selectMembers(fontCategories, options?.categories ?? config.categories) ?? [...fontCategories],
    families: isDefined(families) ? [...new Set<string>(families)] : undefined,
    weights: selectMembers(fontWeights, options?.weights ?? config.weights) ?? defaultWeights,
    styles: selectMembers(fontStyles, options?.styles ?? config.styles) ?? defaultStyles,
    subsets: isDefined(subsets) ? subsets : defaultSubsets,
    preview: { text: isDefined(previewText) ? previewText : undefined },
  };
}
