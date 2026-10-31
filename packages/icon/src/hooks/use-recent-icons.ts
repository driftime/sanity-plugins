import { useRecent } from "@repo/lib/recent";

import { recentIconStore } from "@/lib/recent";

/**
 * Tracks the icons an author chose most recently from one library style. The list is read when the picker opens, so
 * choices made in another tab are included.
 *
 * @param scope - The library and style, such as `phosphor/bold`.
 * @returns The recent icon names, most recent first, and functions to add to and clear them.
 */
export function useRecentIcons(scope: string) {
  return useRecent(recentIconStore, scope);
}
