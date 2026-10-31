import { createRecentStore } from "@repo/lib/recent";

/** Recent Google fonts, kept in the browser, up to one row of the grid. */
export const recentFontStore = createRecentStore("driftime:sanity-plugin-font:recent", 3);
