import { isDefined } from "@repo/lib/utils";
import { useClient } from "sanity";

import { apiVersion } from "@/config/defaults";
import { createFileUrl } from "@/lib/files";
import type { FontSample } from "@/lib/samples";
import type { SanityFont } from "@/types";

/**
 * Describes the sample a stored font shows in the Studio: some text from its Google family, or its uploaded files.
 *
 * @param value - The stored font.
 * @param text - Characters a Google family is loaded for.
 * @returns The sample, or undefined when nothing loadable was stored.
 */
export function useStoredSample(value: Partial<SanityFont> | undefined, text: string): FontSample | undefined {
  const { projectId, dataset } = useClient({ apiVersion }).config();
  const { source, family, weights, styles, files } = value ?? {};

  if (source === "upload") {
    const sampleFiles = (files ?? []).flatMap(({ asset, weight, maxWeight, style }) => {
      const url =
        isDefined(projectId) && isDefined(dataset) ? createFileUrl(asset?._ref, projectId, dataset) : undefined;

      return isDefined(url) && isDefined(weight)
        ? [{ url, weight, ...(isDefined(maxWeight) && { maxWeight }), style: style ?? "normal" }]
        : [];
    });

    return isDefined(sampleFiles) ? { source, files: sampleFiles } : undefined;
  }

  if (!isDefined(family)) return undefined;

  return { source: "google", family, weights: weights ?? [], styles: styles ?? [], text };
}
