import type { ObjectOptions, ObjectSchemaType, TypeAliasDefinition } from "sanity";
import { definePlugin } from "sanity";

import { pluginName } from "@/config/defaults";
import { createFontType } from "@/schemas/types/font";
import type {
  SanityFontCategory,
  SanityFontFamily,
  SanityFontSource,
  SanityFontStyle,
  SanityFontWeight,
  fontTypeName,
} from "@/types";

declare module "@sanity/types" {
  interface IntrinsicDefinitions {
    /** Definition of a field of type `font`. */
    font: SanityFontDefinition;
  }
}

/**
 * Settings for the sample shown below the field once a font is chosen.
 *
 * @public
 */
export interface SanityFontPreview {
  /** Text shown in each weight and style of the chosen font. Defaults to "Aa". */
  text?: string;
}

/**
 * What a font field offers and what a font must have. The picker only lists Google fonts that have every weight,
 * style, and character set, and validation lists any an upload is missing.
 *
 * @public
 */
export interface SanityFontConfig {
  /** Where fonts come from. Defaults to both Google Fonts and uploads. */
  sources?: SanityFontSource[];
  /** Kinds of typeface a font can be, such as `serif`. Defaults to every kind. */
  categories?: SanityFontCategory[];
  /** Google families the picker offers, in the order listed. Names the catalog doesn't have are skipped. Defaults to every family. */
  families?: SanityFontFamily[];
  /** Weights a font must have. Defaults to 400 and 600. */
  weights?: SanityFontWeight[];
  /** Styles a font must have in every weight. Defaults to normal only. */
  styles?: SanityFontStyle[];
  /** Character sets a Google font must cover, such as `latin-ext`. Defaults to `latin`. */
  subsets?: string[];
  /** Settings for the sample shown below the field. */
  preview?: SanityFontPreview;
}

/**
 * Options for a font field. Each list a field sets replaces the plugin's, and its preview text replaces the plugin's.
 *
 * @public
 */
export interface SanityFontOptions extends ObjectOptions, SanityFontConfig {}

/**
 * Definition of a field or array member holding a font, so its options are type-checked like a built-in type's.
 *
 * @public
 */
export interface SanityFontDefinition extends Omit<TypeAliasDefinition<typeof fontTypeName, undefined>, "options"> {
  /** Options for the field. */
  options?: SanityFontOptions;
}

/** Compiled font field type, with the field's own options. */
export interface FontSchemaType extends ObjectSchemaType {
  options?: SanityFontOptions;
}

const plugin = definePlugin<SanityFontConfig>((config) => ({
  name: pluginName,
  schema: {
    types: [createFontType(config)],
  },
}));

/**
 * Adds a font field type to Sanity Studio, with a searchable picker for Google Fonts and uploads for anything else.
 *
 * @param config - The plugin configuration, which every field uses unless it sets its own.
 * @returns The plugin.
 * @public
 */
export function fontPlugin(config: SanityFontConfig = {}) {
  return plugin(config);
}
