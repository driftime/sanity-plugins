import { useRecent } from "@repo/lib/recent";

import { recentFontStore } from "@/lib/recent";

/**
 * Tracks the Google fonts an author chose most recently. The list is read when the picker opens, so choices made in
 * another tab are included.
 *
 * @returns The recent family names, most recent first, and functions to add to and clear them.
 */
export function useRecentFonts() {
  return useRecent(recentFontStore, "google");
}
