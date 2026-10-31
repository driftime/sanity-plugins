import { isDefined } from "@repo/lib/utils";
import { useEffect, useState } from "react";

import type { FontSample } from "@/lib/samples";
import { getSampleKey, readLoadedSample, requestSample } from "@/lib/samples";

/**
 * Loads a font sample. A sample that has already loaded is returned straight away, so it never flashes in the
 * Studio's own font when it's shown again.
 *
 * @param sample - The sample, or undefined when there's nothing to show.
 * @returns Name to set as the `font-family`, or undefined until the sample has loaded, and whether it's still loading.
 */
export function useFontSample(sample: FontSample | undefined) {
  const [settled, setSettled] = useState<{ key: string; name: string | undefined }>();

  const key = isDefined(sample) ? getSampleKey(sample) : undefined;
  const cached = isDefined(key) ? readLoadedSample(key) : undefined;

  useEffect(() => {
    if (!isDefined(sample) || !isDefined(key) || isDefined(readLoadedSample(key))) return undefined;

    let active = true;

    async function load(wanted: FontSample, wantedKey: string) {
      const name = await requestSample(wanted);
      if (active) setSettled({ key: wantedKey, name });
    }

    void load(sample, key);

    return () => {
      active = false;
    };
  }, [sample, key]);

  const result = settled?.key === key ? settled : undefined;
  const name = cached ?? result?.name;

  return { name, loading: isDefined(key) && !isDefined(name) && !isDefined(result) };
}
