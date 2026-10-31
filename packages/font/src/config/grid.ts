import type { GridLayout } from "@repo/lib/grid";

/** Card height in pixels, fixed so the grid never reflows as previews load. */
export const gridCardHeight = 72;

/** Gap between cards in pixels, across and down. */
export const gridGap = 8;

/** Distance from one row to the next, used to position the rendered rows. */
export const gridRowHeight = gridCardHeight + gridGap;

/** Families per row. */
export const gridColumns = 3;

/** Rows visible at once. */
const gridVisibleRows = 5;

/** Height of the scrolling area. The last row has no gap after it. */
export const gridHeight = gridVisibleRows * gridRowHeight - gridGap;

/**
 * Layout the grid's scrolling and keyboard movement work from. A whole screen of rows is mounted above and below the
 * visible ones, so their previews have loaded by the time they scroll into view.
 */
export const gridLayout: GridLayout = {
  columns: gridColumns,
  rowHeight: gridRowHeight,
  visibleRows: gridVisibleRows,
  height: gridHeight,
  overscan: gridVisibleRows,
};
