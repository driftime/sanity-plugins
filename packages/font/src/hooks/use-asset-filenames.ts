import { isDefined } from "@repo/lib/utils";
import { useEffect, useState } from "react";
import { useClient } from "sanity";

import { apiVersion } from "@/config/defaults";
import { assetFilenamesQuery } from "@/groq/assets";

/**
 * Looks up the original filenames of uploaded file assets, which the stored references don't carry.
 *
 * @param references - IDs of the assets.
 * @returns Each filename, keyed by asset ID, once they've loaded.
 */
export function useAssetFilenames(references: string[]) {
  const client = useClient({ apiVersion });
  const [filenames, setFilenames] = useState<Record<string, string>>({});

  const key = references.toSorted().join(",");

  useEffect(() => {
    if (!isDefined(key)) return undefined;

    let active = true;

    async function load(ids: string[]) {
      const assets = await client.fetch<{ _id: string; originalFilename?: string }[]>(assetFilenamesQuery, { ids });
      if (!active) return;

      setFilenames(
        Object.fromEntries(
          assets.flatMap(({ _id, originalFilename }) => (isDefined(originalFilename) ? [[_id, originalFilename]] : [])),
        ),
      );
    }

    void load(key.split(","));

    return () => {
      active = false;
    };
  }, [client, key]);

  return filenames;
}
