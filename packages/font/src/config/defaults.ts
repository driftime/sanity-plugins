import { createLogger } from "@repo/lib/logger";

import type { SanityFontSource, SanityFontStyle, SanityFontWeight } from "@/types";

/** Package name, used as the prefix on every logged message. */
export const pluginName = "@driftime/sanity-plugin-font";

/** The package's logger. */
export const logger = createLogger(pluginName);

/** API version for the plugin's client. */
export const apiVersion = "2026-01-01";

/** Files uploaded at once, so a large drop isn't refused by the API. */
export const uploadConcurrency = 3;

/** Times a failed upload is tried again before it's reported. */
export const uploadRetries = 2;

/** Sources a field offers when none are configured. */
export const defaultSources: SanityFontSource[] = ["google", "upload"];

/** Weights a font must have when none are configured. */
export const defaultWeights: SanityFontWeight[] = [400, 600];

/** Styles a font must have when none are configured. */
export const defaultStyles: SanityFontStyle[] = ["normal"];

/** Character sets a Google font must cover when none are configured. */
export const defaultSubsets = ["latin"];

/** Text shown in each weight and style of the chosen font when none is configured. */
export const defaultPreviewText = "Aa";
