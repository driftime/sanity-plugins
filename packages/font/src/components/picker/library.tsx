import type { getVisibleRows } from "@repo/lib/grid";
import { isDefined } from "@repo/lib/utils";
import { Box, Button, Flex, Grid, Text } from "@sanity/ui";
import type { ComponentProps, RefObject } from "react";

import { Cell } from "@/components/picker/cell";
import { gridColumns, gridGap, gridHeight, gridRowHeight } from "@/config/grid";
import type { CatalogFamily } from "@/lib/catalog";

export type LibraryProps = Omit<ComponentProps<typeof Box>, "children" | "onSelect"> & {
  families: CatalogFamily[];
  rows: ReturnType<typeof getVisibleRows>;
  selected: string | undefined;
  activeIndex: number;
  activeCell: RefObject<HTMLButtonElement | null>;
  search: string;
  onSelect: (family: CatalogFamily) => void;
  onClearSearch: () => void;
};

export function Library({
  families,
  rows,
  selected,
  activeIndex,
  activeCell,
  search,
  onSelect,
  onClearSearch,
  ...props
}: LibraryProps) {
  const { totalRows, firstRow, lastRow } = rows;
  const visible = families.slice(firstRow * gridColumns, lastRow * gridColumns);

  return (
    <Box
      role="listbox"
      aria-label="Google Fonts"
      style={isDefined(families) ? { height: gridHeight, overflowY: "auto" } : undefined}
      {...props}
    >
      {!isDefined(families) && (
        <Flex align="center" justify="center" direction="column" gap={3} paddingTop={5} paddingBottom={6}>
          <Text size={1} muted>
            {isDefined(search) ? `Nothing matches "${search}".` : "No fonts of this kind."}
          </Text>
          <Button
            type="button"
            mode="ghost"
            text={isDefined(search) ? "Clear search" : "Show all kinds"}
            onClick={onClearSearch}
          />
        </Flex>
      )}
      {isDefined(families) && (
        <Grid
          gridTemplateColumns={gridColumns}
          style={{
            columnGap: gridGap,
            rowGap: gridGap,
            paddingTop: firstRow * gridRowHeight,
            paddingBottom: (totalRows - lastRow) * gridRowHeight,
          }}
        >
          {visible.map((family, offset) => {
            const index = firstRow * gridColumns + offset;

            return (
              <Cell
                key={family.family}
                ref={index === activeIndex ? activeCell : undefined}
                family={family}
                selected={family.family === selected}
                focusable={index === activeIndex}
                position={index + 1}
                total={families.length}
                onSelect={onSelect}
              />
            );
          })}
        </Grid>
      )}
    </Box>
  );
}
