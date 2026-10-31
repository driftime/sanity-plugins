import { isDefined } from "@repo/lib/utils";

/**
 * Builds the address Sanity serves an uploaded file from, given its asset ID.
 *
 * @param reference - ID of the file asset, such as `file-abc123-woff2`.
 * @param projectId - ID of the Sanity project.
 * @param dataset - Name of the dataset.
 * @returns The address, or undefined when the ID isn't a file asset's.
 */
export function createFileUrl(reference: string | undefined, projectId: string, dataset: string) {
  const match = reference?.match(/^file-(?<hash>[\da-f]+)-(?<extension>\w+)$/u);
  const { hash, extension } = match?.groups ?? {};
  if (!isDefined(hash) || !isDefined(extension)) return undefined;

  return `https://cdn.sanity.io/files/${projectId}/${dataset}/${hash}.${extension}`;
}
