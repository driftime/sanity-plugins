import { Problem } from "@repo/components/problem";
import { getCenteredScrollTop, getNextIndex, getRevealedScrollTop, getVisibleRows } from "@repo/lib/grid";
import { isDefined } from "@repo/lib/utils";
import { SearchIcon } from "@sanity/icons/Search";
import { Box, Flex, Select, Spinner, Stack, Text, TextInput } from "@sanity/ui";
import type { ChangeEvent, ComponentProps, KeyboardEvent } from "react";
import { useEffect, useRef, useState } from "react";

import { Library } from "@/components/picker/library";
import { Recent } from "@/components/picker/recent";
import { fontCategoryLabels } from "@/config/categories";
import { gridHeight, gridLayout, gridRowHeight } from "@/config/grid";
import { familySorts } from "@/config/sorts";
import { useFontCatalog } from "@/hooks/use-font-catalog";
import { useRecentFonts } from "@/hooks/use-recent-fonts";
import type { CatalogFamily } from "@/lib/catalog";
import { normalizeTerms } from "@/lib/families";
import type { FontVariant } from "@/lib/requirements";
import { meetsRequirements } from "@/lib/requirements";
import type { SanityFontCategory } from "@/types";
import { fontCategories } from "@/types";

export type PickerProps = Omit<ComponentProps<typeof Stack>, "children" | "onSelect"> & {
  id: string;
  selected: string | undefined;
  categories: SanityFontCategory[];
  families: string[] | undefined;
  variants: FontVariant[];
  subsets: string[];
  onSelect: (family: CatalogFamily) => void;
};

export function Picker({ id, selected, categories, families, variants, subsets, onSelect, ...props }: PickerProps) {
  const result = useFontCatalog();
  const { recent, remember, forget } = useRecentFonts();
  const catalog = result?.families ?? [];
  const byName = new Map(catalog.map((family) => [family.family, family]));
  const listed = isDefined(families) ? families.flatMap((name) => byName.get(name) ?? []) : catalog;
  const offered = listed.filter(
    (family) => categories.includes(family.category) && meetsRequirements(family, variants, subsets),
  );
  const offeredCategories = fontCategories.filter((member) => offered.some((family) => family.category === member));

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<SanityFontCategory>();
  const [sort, setSort] = useState(familySorts[0]);
  const [scrollRow, setScrollRow] = useState(0);
  const [movedIndex, setMovedIndex] = useState<number>();

  const scroller = useRef<HTMLDivElement>(null);
  const activeCell = useRef<HTMLButtonElement>(null);
  const focusIndex = useRef<number>(undefined);
  const scrollFrame = useRef<number>(undefined);
  const centred = useRef(false);

  const query = normalizeTerms(search);
  const filtering = isDefined(query) || isDefined(category);
  const results = offered
    .filter(
      (family) =>
        (!isDefined(query) || normalizeTerms(family.family).includes(query)) &&
        (!isDefined(category) || family.category === category),
    )
    .toSorted(isDefined(families) ? undefined : sort?.compare);

  const offeredByName = new Map(offered.map((family) => [family.family, family]));
  const recentFamilies = filtering
    ? []
    : recent.flatMap((name) => {
        const family = offeredByName.get(name);

        return isDefined(family) ? [family] : [];
      });

  const rows = getVisibleRows(gridLayout, scrollRow, results.length);

  const selectedIndex = filtering || !isDefined(selected) ? -1 : results.findIndex(({ family }) => family === selected);
  const activeIndex = movedIndex ?? Math.max(0, selectedIndex);

  // Only on opening, so changing the filters or the order doesn't jump back to the selected font.
  useEffect(() => {
    const element = scroller.current;
    if (!isDefined(element) || selectedIndex === -1 || centred.current) return;

    centred.current = true;
    element.scrollTop = getCenteredScrollTop(gridLayout, selectedIndex);
  }, [scroller, selectedIndex]);

  useEffect(
    () => () => {
      if (isDefined(scrollFrame.current)) cancelAnimationFrame(scrollFrame.current);
    },
    [],
  );

  useEffect(() => {
    if (focusIndex.current !== activeIndex) return;

    focusIndex.current = undefined;
    if (isDefined(activeCell.current)) activeCell.current.focus();
  }, [activeIndex]);

  function resetScroll() {
    setMovedIndex(undefined);

    if (isDefined(scroller.current)) scroller.current.scrollTop = 0;
  }

  function clearSearch() {
    setSearch("");
    setCategory(undefined);
    setMovedIndex(undefined);
  }

  function handleSearch(event: ChangeEvent<HTMLInputElement>) {
    setSearch(event.currentTarget.value);
    resetScroll();
  }

  function handleCategory(event: ChangeEvent<HTMLSelectElement>) {
    const { value } = event.currentTarget;

    setCategory(fontCategories.find((member) => member === value));
    resetScroll();
  }

  function handleSort(event: ChangeEvent<HTMLSelectElement>) {
    const { value } = event.currentTarget;

    setSort(familySorts.find(({ name }) => name === value));
    resetScroll();
  }

  function handleSelect(family: CatalogFamily) {
    remember(family.family);
    onSelect(family);
  }

  function selectActive() {
    const family = results[activeIndex];

    if (isDefined(family)) handleSelect(family);
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      selectActive();

      return;
    }

    if (event.key !== "ArrowDown") return;

    event.preventDefault();

    if (isDefined(activeCell.current)) activeCell.current.focus();
  }

  function handleScroll() {
    if (isDefined(scrollFrame.current)) return;

    scrollFrame.current = requestAnimationFrame(() => {
      scrollFrame.current = undefined;

      const element = scroller.current;
      if (isDefined(element)) setScrollRow(Math.floor(element.scrollTop / gridRowHeight));
    });
  }

  function handleGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = results.length - 1;
    if (last < 0) return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectActive();

      return;
    }

    const next = getNextIndex(gridLayout, event.key, activeIndex, last);
    if (!isDefined(next)) return;

    event.preventDefault();

    const index = Math.min(Math.max(next, 0), last);
    focusIndex.current = index;
    setMovedIndex(index);

    const element = scroller.current;
    if (!isDefined(element)) return;

    element.scrollTop = getRevealedScrollTop(gridLayout, index, element.scrollTop);
  }

  return (
    <Stack gap={4} {...props}>
      {!isDefined(result?.problem) && (
        <Flex gap={2}>
          <Box flex={1}>
            <TextInput
              type="search"
              icon={<SearchIcon />}
              placeholder="Search by name"
              value={search}
              onChange={handleSearch}
              onKeyDown={handleSearchKeyDown}
              disabled={!isDefined(offered)}
              aria-label="Search Google Fonts"
            />
          </Box>
          {offeredCategories.length > 1 && (
            <Box flex="none">
              <Select
                id={`${id}-category`}
                value={category ?? ""}
                onChange={handleCategory}
                disabled={!isDefined(offered)}
                aria-label="Kind of typeface"
              >
                <option value="">All kinds</option>
                {offeredCategories.map((member) => (
                  <option key={member} value={member}>
                    {fontCategoryLabels[member]}
                  </option>
                ))}
              </Select>
            </Box>
          )}
          {!isDefined(families) && (
            <Box flex="none">
              <Select
                id={`${id}-sort`}
                value={sort?.name}
                onChange={handleSort}
                disabled={!isDefined(offered)}
                aria-label="Sort fonts"
              >
                {familySorts.map(({ name, label }) => (
                  <option key={name} value={name}>
                    {label}
                  </option>
                ))}
              </Select>
            </Box>
          )}
        </Flex>
      )}
      {!isDefined(result) && (
        <Flex align="center" justify="center" style={{ height: gridHeight }}>
          <Spinner muted />
        </Flex>
      )}
      {isDefined(result?.problem) && <Problem problem={result.problem} />}
      {isDefined(recentFamilies) && (
        <Recent families={recentFamilies} selected={selected} onSelect={handleSelect} onForget={forget} />
      )}
      {isDefined(result?.families) && (
        <Stack gap={3}>
          <Box paddingY={2}>
            <Text size={1} weight="medium" muted>
              All fonts ({results.length.toLocaleString("en-US")})
            </Text>
          </Box>
          {!isDefined(offered) && (
            <Flex align="center" justify="center" paddingTop={5} paddingBottom={6}>
              <Text size={1} muted>
                No Google font matches the options set for this field.
              </Text>
            </Flex>
          )}
          {isDefined(offered) && (
            <Library
              ref={scroller}
              families={results}
              rows={rows}
              selected={selected}
              activeIndex={activeIndex}
              activeCell={activeCell}
              search={search}
              onSelect={handleSelect}
              onClearSearch={clearSearch}
              onScroll={handleScroll}
              onKeyDown={handleGridKeyDown}
            />
          )}
        </Stack>
      )}
    </Stack>
  );
}
