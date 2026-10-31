/** Layout of a virtualised grid whose rows all have the same height. */
export interface GridLayout {
  /** Items per row. */
  columns: number;
  /** Distance in pixels from the top of one row to the top of the next. */
  rowHeight: number;
  /** Rows visible at once. */
  visibleRows: number;
  /** Height in pixels of the scrolling area. */
  height: number;
  /** Extra rows rendered above and below the visible ones, so rows are already drawn as they scroll into view. */
  overscan: number;
}

/**
 * Works out which item a key press moves to.
 *
 * @param layout - The grid's layout.
 * @param key - The key pressed.
 * @param current - Index of the current item.
 * @param last - Index of the last item.
 * @returns The new index, or undefined when the key doesn't move.
 */
export function getNextIndex({ columns }: GridLayout, key: string, current: number, last: number) {
  if (key === "ArrowRight") return current + 1;
  if (key === "ArrowLeft") return current - 1;
  if (key === "ArrowDown") return current + columns;
  if (key === "ArrowUp") return current - columns;
  if (key === "Home") return 0;
  if (key === "End") return last;

  return undefined;
}

/**
 * Works out which rows to render at a scroll position, so only items near the viewport are mounted.
 * Padding replaces the other rows, so the scrollbar stays the right size.
 *
 * @param layout - The grid's layout.
 * @param scrollRow - The row scrolled to.
 * @param count - Number of items in the grid.
 * @returns The first and last rows to render, and the total number of rows.
 */
export function getVisibleRows({ columns, visibleRows, overscan }: GridLayout, scrollRow: number, count: number) {
  const totalRows = Math.ceil(count / columns);
  const firstRow = Math.max(0, scrollRow - overscan);
  const lastRow = Math.min(totalRows, firstRow + visibleRows + overscan * 2);

  return { totalRows, firstRow, lastRow };
}

/**
 * Works out the scroll position that centres an item, for opening on the selected one.
 *
 * @param layout - The grid's layout.
 * @param index - Index of the item.
 * @returns The scroll position.
 */
export function getCenteredScrollTop({ columns, rowHeight, height }: GridLayout, index: number) {
  return Math.max(0, Math.floor(index / columns) * rowHeight - height / 2);
}

/**
 * Works out the scroll position that brings an item into view, keeping the current one if it's already visible. It
 * uses the index because Home and End can move to rows that aren't mounted.
 *
 * @param layout - The grid's layout.
 * @param index - Index of the item.
 * @param scrollTop - The current scroll position.
 * @returns The scroll position.
 */
export function getRevealedScrollTop({ columns, rowHeight, height }: GridLayout, index: number, scrollTop: number) {
  const top = Math.floor(index / columns) * rowHeight;

  if (top < scrollTop) return top;
  if (top + rowHeight > scrollTop + height) return top + rowHeight - height;

  return scrollTop;
}
