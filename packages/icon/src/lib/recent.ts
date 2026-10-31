import { createRecentStore } from "@repo/lib/recent";

/** Recent icons, kept in the browser for each library and style, up to one row of the grid. */
export const recentIconStore = createRecentStore("driftime:sanity-plugin-icon:recent", 8);
