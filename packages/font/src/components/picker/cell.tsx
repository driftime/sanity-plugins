import { isDefined } from "@repo/lib/utils";
import { Box, Button, Stack, Text } from "@sanity/ui";
import type { ComponentProps } from "react";

import { fontCategoryLabels } from "@/config/categories";
import { gridCardHeight } from "@/config/grid";
import { useFontSample } from "@/hooks/use-font-sample";
import type { CatalogFamily } from "@/lib/catalog";
import type { FontSample } from "@/lib/samples";

export type CellProps = Omit<ComponentProps<typeof Button>, "selected" | "onSelect" | "onClick" | "children"> & {
  family: CatalogFamily;
  selected: boolean;
  focusable: boolean;
  position: number;
  total: number;
  onSelect: (family: CatalogFamily) => void;
};

/**
 * Describes the sample a card shows: the family's name, in its regular weight or the nearest it has.
 *
 * @param family - The family.
 * @returns The sample.
 */
function createCellSample({ family, weights, italics }: CatalogFamily): FontSample {
  const italic = !isDefined(weights);
  const available = italic ? italics : weights;
  const [weight = 400] = available.toSorted((first, second) => Math.abs(first - 400) - Math.abs(second - 400));

  return { source: "google", family, weights: [weight], styles: [italic ? "italic" : "normal"], text: family };
}

export function Cell({ family, selected, focusable, position, total, onSelect, ...props }: CellProps) {
  const { name, loading } = useFontSample(createCellSample(family));
  const { weights, italics, variable } = family;
  const count = new Set([...weights, ...italics]).size;
  const details = [
    fontCategoryLabels[family.category],
    variable ? "Variable" : `${count} ${count === 1 ? "weight" : "weights"}`,
  ];

  return (
    <Button
      type="button"
      role="option"
      aria-selected={selected}
      aria-posinset={position}
      aria-setsize={total}
      tabIndex={focusable ? 0 : -1}
      mode="bleed"
      selected={selected}
      padding={3}
      style={{ height: gridCardHeight, minWidth: 0, boxShadow: "inset 0 0 0 1px var(--card-border-color)" }}
      aria-label={[family.family, ...details].join(", ")}
      onClick={() => {
        onSelect(family);
      }}
      {...props}
    >
      <Box style={{ minWidth: 0, textAlign: "left" }}>
        <Stack gap={3}>
          <Text
            size={3}
            textOverflow="ellipsis"
            translate="no"
            style={{
              fontFamily: isDefined(name) ? `"${name}"` : undefined,
              opacity: loading ? 0 : 1,
              transition: "opacity 150ms ease-out",
            }}
          >
            {family.family}
          </Text>
          <Text size={0} muted textOverflow="ellipsis">
            {details.join(" · ")}
          </Text>
        </Stack>
      </Box>
    </Button>
  );
}
