import type { CatalogFamily } from "@/lib/catalog";

/** An order the picker can list families in. */
interface FamilySort {
  /** Identifier of the order. */
  name: string;
  /** Readable name of the order. */
  label: string;
  /**
   * Compares two families. Families it ranks equally keep the catalog's order, which is the most popular first.
   *
   * @param first - One family.
   * @param second - The other family.
   * @returns A negative number when the first comes first, a positive number when the second does, or zero.
   */
  compare: (first: CatalogFamily, second: CatalogFamily) => number;
}

/** Orders the picker offers, the first being the default. */
export const familySorts: FamilySort[] = [
  { name: "popular", label: "Popular", compare: () => 0 },
  { name: "trending", label: "Trending", compare: (first, second) => first.trending - second.trending },
  { name: "newest", label: "Newest", compare: (first, second) => second.added.localeCompare(first.added) },
  { name: "name", label: "Name", compare: (first, second) => first.family.localeCompare(second.family, "en-US") },
];
