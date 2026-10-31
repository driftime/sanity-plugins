import { useEffect, useState } from "react";

import type { CatalogResult } from "@/lib/families";
import { requestCatalog } from "@/lib/families";

/**
 * Loads the Google Fonts catalog. Only an open picker calls this, so a Studio that never opens one never loads it.
 *
 * @returns The families or why they can't be shown, or undefined while loading.
 */
export function useFontCatalog() {
  const [result, setResult] = useState<CatalogResult>();

  useEffect(() => {
    let active = true;

    async function load() {
      const loaded = await requestCatalog();
      if (active) setResult(loaded);
    }

    void load();

    return () => {
      active = false;
    };
  }, []);

  return result;
}
