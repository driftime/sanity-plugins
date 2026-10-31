import { Button, Flex, Grid, Stack, Text } from "@sanity/ui";
import type { ComponentProps } from "react";

import { Cell } from "@/components/picker/cell";
import { gridColumns, gridGap } from "@/config/grid";
import type { CatalogFamily } from "@/lib/catalog";

export type RecentProps = Omit<ComponentProps<typeof Stack>, "children" | "onSelect"> & {
  families: CatalogFamily[];
  selected: string | undefined;
  onSelect: (family: CatalogFamily) => void;
  onForget: () => void;
};

export function Recent({ families, selected, onSelect, onForget, ...props }: RecentProps) {
  return (
    <Stack gap={3} {...props}>
      <Flex align="center" justify="space-between" gap={2}>
        <Text size={1} weight="medium" muted>
          Recent fonts
        </Text>
        <Button
          type="button"
          mode="bleed"
          fontSize={1}
          padding={2}
          text="Clear"
          onClick={onForget}
          aria-label="Clear recent fonts"
        />
      </Flex>
      <Grid
        role="listbox"
        aria-label="Recent fonts"
        gridTemplateColumns={gridColumns}
        style={{ columnGap: gridGap, rowGap: gridGap }}
      >
        {families.map((family, index) => (
          <Cell
            key={family.family}
            family={family}
            selected={family.family === selected}
            focusable
            position={index + 1}
            total={families.length}
            onSelect={onSelect}
          />
        ))}
      </Grid>
    </Stack>
  );
}
