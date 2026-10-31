import { isDefined, isRecord } from "@repo/lib/utils";
import { Card, Stack, Text } from "@sanity/ui";
import { randomKey } from "@sanity/util/content";
import { useState } from "react";
import type { ArrayOfObjectsInputProps } from "sanity";
import { insert, setIfMissing, unset, useClient } from "sanity";

import { DropZone } from "@/components/files/drop-zone";
import { FileRow } from "@/components/files/file-row";
import { apiVersion, logger, uploadConcurrency, uploadRetries } from "@/config/defaults";
import { useFilesContext } from "@/contexts/files";
import { useAssetFilenames } from "@/hooks/use-asset-filenames";
import { createFileUrl } from "@/lib/files";
import type { FontFileDetails } from "@/lib/font-file";
import { readFontFile } from "@/lib/font-file";
import { describeFile, findDuplicateFiles, getCoverageKey } from "@/lib/requirements";
import type { SanityFontFile } from "@/types";
import { fontFileTypeName } from "@/types";

/** A file that has been read and is still uploading. */
interface PendingFile {
  /** Key the file is stored under once it's uploaded. */
  key: string;
  /** Name of the file on the author's computer. */
  filename: string;
  /** Address of the file in the browser, so it previews before it's uploaded. */
  url: string;
  /** What the file holds. */
  details: FontFileDetails;
}

/** A message about files that weren't added, shown until the next files are added. */
interface Notice {
  /** Whether the files failed, or were left out on purpose. */
  tone: "critical" | "caution";
  /** What happened, naming the file. */
  message: string;
}

/**
 * Checks whether an array item is an uploaded font file.
 *
 * @param item - The item.
 * @returns True if the item is a font file.
 */
function isFontFile(item: unknown): item is SanityFontFile {
  return isRecord(item) && item["_type"] === fontFileTypeName && typeof item["_key"] === "string";
}

/**
 * Picks the family most of the files belong to, the earliest winning a tie, so one stray file doesn't decide it.
 *
 * @param families - Family name of each file, in order.
 * @returns The family, or undefined when no file names one.
 */
function findCommonFamily(families: string[]) {
  const counts = new Map<string, number>();

  for (const family of families) counts.set(family, (counts.get(family) ?? 0) + 1);

  let common: string | undefined = undefined;
  let highest = 0;

  for (const [family, count] of counts) {
    if (count > highest) {
      common = family;
      highest = count;
    }
  }

  return common;
}

/**
 * Builds a stored file from an asset and what it holds.
 *
 * @param key - Key to store the file under.
 * @param assetId - ID of the file asset.
 * @param details - What the file holds.
 * @returns The stored file.
 */
function createFontFile(key: string, assetId: string, { family, weight, maxWeight, style }: FontFileDetails) {
  return {
    _type: fontFileTypeName,
    _key: key,
    asset: { _type: "reference", _ref: assetId },
    ...(isDefined(family) && { family }),
    weight,
    ...(isDefined(maxWeight) && { maxWeight }),
    style,
  };
}

export type FilesInputProps = ArrayOfObjectsInputProps;

export function FilesInput({ value, onChange, readOnly }: FilesInputProps) {
  const { fillDetails } = useFilesContext();
  const client = useClient({ apiVersion });
  const { projectId, dataset } = client.config();

  const [pending, setPending] = useState<PendingFile[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [uploadedNames, setUploadedNames] = useState<Record<string, string>>({});

  const files = (value ?? []).filter((item) => isFontFile(item));
  const references = files.flatMap(({ asset }) => (isDefined(asset?._ref) ? [asset._ref] : []));
  const storedNames = useAssetFilenames(references);
  const filenames = { ...storedNames, ...uploadedNames };
  const duplicates = new Set(findDuplicateFiles(files).map(({ _key }) => _key));

  const rows = [
    ...files.map(({ _key, asset, weight, maxWeight, style }) => ({
      key: _key,
      url: isDefined(projectId) && isDefined(dataset) ? createFileUrl(asset?._ref, projectId, dataset) : undefined,
      weight,
      maxWeight,
      style,
      filename: isDefined(asset?._ref) ? filenames[asset._ref] : undefined,
      uploading: false,
    })),
    ...pending.map(({ key, filename, url, details }) => ({ key, url, ...details, filename, uploading: true })),
  ].toSorted(
    (first, second) =>
      (first.weight ?? 0) - (second.weight ?? 0) ||
      (first.style === "italic" ? 1 : 0) - (second.style === "italic" ? 1 : 0),
  );

  /**
   * Uploads a file, trying again when the upload fails.
   *
   * @param file - The file.
   * @param filename - Name to store the file under.
   * @param retries - Times left to try again.
   * @returns The uploaded asset.
   * @throws When the last attempt fails.
   */
  async function uploadAsset(file: File, filename: string, retries: number): ReturnType<typeof client.assets.upload> {
    try {
      const asset = await client.assets.upload("file", file, { filename });

      return asset;
    } catch (error) {
      if (retries <= 0) throw error;

      return uploadAsset(file, filename, retries - 1);
    }
  }

  /**
   * Uploads one file that has been read and adds it to the font.
   *
   * @param file - The file.
   * @param pendingFile - The file as it's shown while uploading.
   */
  async function upload(file: File, { key, filename, url, details }: PendingFile) {
    try {
      const asset = await uploadAsset(file, filename, uploadRetries);

      setUploadedNames((current) => ({ ...current, [asset._id]: asset.originalFilename ?? filename }));
      onChange([setIfMissing([]), insert([createFontFile(key, asset._id, details)], "after", [-1])]);
    } catch (error) {
      logger.warn(`Couldn't upload ${filename}: ${error instanceof Error ? error.message : String(error)}`);
      setNotices((current) => [
        ...current,
        { tone: "critical", message: `${filename} couldn't be uploaded. Try again.` },
      ]);
    }

    setPending((current) => current.filter((entry) => entry.key !== key));
    URL.revokeObjectURL(url);
  }

  async function handleFiles(selected: File[]) {
    const read = await Promise.all(
      selected.map(async (file) => ({ file, details: await readFontFile(await file.arrayBuffer()) })),
    );

    const held = new Map(
      [...files, ...pending.map(({ details }) => details)].map((file) => [getCoverageKey(file), describeFile(file)]),
    );
    const family =
      [...files.map((file) => file.family), ...pending.map(({ details }) => details.family)].find((name) =>
        isDefined(name),
      ) ?? findCommonFamily(read.flatMap(({ details }) => (isDefined(details?.family) ? [details.family] : [])));
    const fresh: Notice[] = [];
    const uploads: { file: File; pendingFile: PendingFile }[] = [];

    for (const { file, details } of read) {
      if (!isDefined(details)) {
        fresh.push({ tone: "critical", message: `${file.name} isn't a WOFF or WOFF2 font, or couldn't be read.` });
        continue;
      }

      if (isDefined(family) && isDefined(details.family) && details.family !== family) {
        fresh.push({
          tone: "caution",
          message: `${file.name} wasn't added. Every file in a font must come from the same family, and this one is from ${details.family}, not ${family}.`,
        });
        continue;
      }

      const coverage = getCoverageKey(details);
      const existing = held.get(coverage);

      if (isDefined(existing)) {
        fresh.push({ tone: "caution", message: `${file.name} wasn't added, because ${existing} is already uploaded.` });
        continue;
      }

      held.set(coverage, describeFile(details));
      uploads.push({
        file,
        pendingFile: { key: randomKey(12), filename: file.name, url: URL.createObjectURL(file), details },
      });
    }

    setNotices(fresh);

    if (isDefined(uploads)) {
      const category = uploads.map(({ pendingFile }) => pendingFile.details.category).find((kind) => isDefined(kind));

      fillDetails(family, category);
    }

    setPending((current) => [...current, ...uploads.map(({ pendingFile }) => pendingFile)]);

    const queue = [...uploads];

    /** Uploads the queued files one after another. */
    async function drain(): Promise<void> {
      const next = queue.shift();
      if (!isDefined(next)) return;

      await upload(next.file, next.pendingFile);
      await drain();
    }

    await Promise.all(Array.from({ length: Math.min(uploadConcurrency, queue.length) }, drain));
  }

  return (
    <Stack gap={3}>
      {isDefined(rows) && (
        <Stack gap={2}>
          {rows.map(({ key, url, weight, maxWeight, style, filename, uploading }) => (
            <FileRow
              key={key}
              url={url}
              weight={weight}
              maxWeight={maxWeight}
              style={style}
              filename={filename}
              uploading={uploading}
              duplicate={duplicates.has(key)}
              readOnly={readOnly}
              onRemove={() => {
                onChange(unset([{ _key: key }]));
              }}
            />
          ))}
        </Stack>
      )}
      {(["critical", "caution"] as const).map((tone) => {
        const messages = notices.filter((notice) => notice.tone === tone);

        return (
          isDefined(messages) && (
            <Card key={tone} tone={tone} padding={3} radius={2} border>
              <Stack gap={3}>
                {messages.map(({ message }) => (
                  <Text key={message} size={1}>
                    {message}
                  </Text>
                ))}
              </Stack>
            </Card>
          )
        );
      })}
      <DropZone
        readOnly={readOnly}
        onFiles={(selected) => {
          void handleFiles(selected);
        }}
      />
    </Stack>
  );
}
