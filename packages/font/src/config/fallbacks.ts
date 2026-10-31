import type { SanityFontCategory } from "@/types";

/** Font stack shown in place of each kind of typeface while it loads, or if it can't. */
export const fontFallbacks: Record<SanityFontCategory, string> = {
  "sans-serif": "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
  display: "ui-sans-serif, system-ui, sans-serif",
  handwriting: "cursive",
  monospace: "ui-monospace, monospace",
};
