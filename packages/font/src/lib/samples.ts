import { isDefined } from "@repo/lib/utils";

import { createStylesheetUrl } from "@/lib/google";
import type { SanityFontStyle, SanityFontWeight } from "@/types";

/** An uploaded file to show a sample from. */
interface SampleFile {
  /** Address the file is served from. */
  url: string;
  /** Weight the file holds, or the lightest a variable font file covers. */
  weight: SanityFontWeight;
  /** Heaviest weight a variable font file covers, or undefined for a file with one weight. */
  maxWeight?: SanityFontWeight;
  /** Style the file holds. */
  style: SanityFontStyle;
}

/** A font to show a sample of: some text from a Google family, or uploaded files. */
export type FontSample =
  | {
      source: "google";
      /** Name of the family. */
      family: string;
      /** Weights to load. */
      weights: SanityFontWeight[];
      /** Styles to load. */
      styles: SanityFontStyle[];
      /** Characters to load, which keeps each request to a few hundred bytes. */
      text: string;
    }
  | {
      source: "upload";
      /** The files to load. */
      files: SampleFile[];
    };

/** A font file to register, with the descriptors it's registered under. */
interface FaceSource {
  /** Address of the file. */
  url: string;
  /** Weight, or range of weights, the file covers. */
  weight: string;
  /** Style the file holds. */
  style: string;
}

/** Reads each `@font-face` rule in a Google Fonts stylesheet. */
const fontFacePattern = /@font-face\s*\{(?<body>[^}]*)\}/gu;

/**
 * Reads the files, weights, and styles out of a Google Fonts stylesheet.
 *
 * @param css - The stylesheet.
 * @returns The files.
 */
function parseStylesheet(css: string) {
  return [...css.matchAll(fontFacePattern)].flatMap(({ groups }): FaceSource[] => {
    const body = groups?.["body"] ?? "";
    const url = /src:\s*url\((?<url>[^)]+)\)/u.exec(body)?.groups?.["url"];
    const weight = /font-weight:\s*(?<weight>[\d ]+);/u.exec(body)?.groups?.["weight"];
    const style = /font-style:\s*(?<style>\w+);/u.exec(body)?.groups?.["style"];

    return isDefined(url) && isDefined(weight) && isDefined(style) ? [{ url, weight, style }] : [];
  });
}

/**
 * Lists the files a sample loads.
 *
 * @param sample - The sample.
 * @returns The files, or undefined when Google Fonts couldn't be reached.
 */
async function listFaceSources(sample: FontSample) {
  if (sample.source === "upload") {
    return sample.files.map(({ url, weight, maxWeight, style }) => ({
      url,
      weight: isDefined(maxWeight) && maxWeight > weight ? `${weight} ${maxWeight}` : `${weight}`,
      style,
    }));
  }

  const { family, weights, styles, text } = sample;
  const response = await fetch(createStylesheetUrl(family, weights, styles, "swap", text));
  if (!response.ok) return undefined;

  return parseStylesheet(await response.text());
}

/**
 * Loads a sample's files and registers them with the document under a name of their own, so a cut-down font made
 * for a preview never stands in for the real one anywhere else in the Studio.
 *
 * @param sample - The sample.
 * @param name - Name to register the files under.
 * @returns The name, or undefined when the files couldn't be loaded.
 */
async function loadSample(sample: FontSample, name: string) {
  try {
    const sources = await listFaceSources(sample);
    if (!isDefined(sources)) return undefined;

    const faces = await Promise.all(
      sources.map(async ({ url, weight, style }) => {
        const face = new FontFace(name, `url(${url})`, { weight, style });
        await face.load();

        return face;
      }),
    );

    for (const face of faces) document.fonts.add(face);

    return name;
  } catch {
    return undefined;
  }
}

/** Sample requests shared by every field in the session, keyed by what they load, since a font file never changes. */
const sampleRequests = new Map<string, Promise<string | undefined>>();

/** Number of samples requested so far, which names each one uniquely even after a failed one is retried. */
let sampleCount = 0;

/** Names of the samples that have loaded, keyed like the requests, so a sample shown again appears straight away. */
const loadedSamples = new Map<string, string>();

/**
 * Builds the key a sample is requested under.
 *
 * @param sample - The sample.
 * @returns The key.
 */
export function getSampleKey(sample: FontSample) {
  return JSON.stringify(sample);
}

/**
 * Loads a sample, reusing a request already made for the same files. A request that fails is forgotten, so a file that
 * was still uploading loads the next time it's shown.
 *
 * @param sample - The sample.
 * @returns Name the files are registered under, or undefined when they couldn't be loaded.
 */
export async function requestSample(sample: FontSample) {
  const key = getSampleKey(sample);
  let request = sampleRequests.get(key);

  if (!isDefined(request)) {
    sampleCount += 1;
    request = loadSample(sample, `font-sample-${sampleCount}`);
    sampleRequests.set(key, request);
  }

  const name = await request;

  if (isDefined(name)) loadedSamples.set(key, name);
  else sampleRequests.delete(key);

  return name;
}

/**
 * Reads a sample that has already loaded, without waiting.
 *
 * @param key - The sample's key.
 * @returns Name the files are registered under, or undefined when the sample hasn't loaded.
 */
export function readLoadedSample(key: string) {
  return loadedSamples.get(key);
}
