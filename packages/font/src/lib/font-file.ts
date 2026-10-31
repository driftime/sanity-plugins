import { isDefined } from "@repo/lib/utils";

import type { SanityFontCategory, SanityFontStyle, SanityFontWeight } from "@/types";
import { fontWeights } from "@/types";

/** What a font file says about itself. */
export interface FontFileDetails {
  /** Name of the family the file belongs to, or undefined when the file doesn't name one. */
  family?: string;
  /** Kind of typeface, or undefined when the file doesn't say. */
  category?: SanityFontCategory;
  /** Weight the file holds, or the lightest a variable font file covers. */
  weight: SanityFontWeight;
  /** Heaviest weight a variable font file covers, or undefined for a file with one weight. */
  maxWeight?: SanityFontWeight;
  /** Style the file holds. */
  style: SanityFontStyle;
}

/** Tables the details are read from, as raw bytes keyed by tag. */
type FontTables = Map<string, DataView>;

/** The browser's decompression, taking any format name, since TypeScript's types don't list Brotli yet. */
type Decompressor = new (format: string) => DecompressionStream;

/** Tables the details are read from. */
const wantedTables = new Set(["OS/2", "fvar", "name", "post"]);

/** Tags WOFF2 abbreviates to an index, in the order the specification lists them. */
const knownTags = [
  "cmap",
  "head",
  "hhea",
  "hmtx",
  "maxp",
  "name",
  "OS/2",
  "post",
  "cvt ",
  "fpgm",
  "glyf",
  "loca",
  "prep",
  "CFF ",
  "VORG",
  "EBDT",
  "EBLC",
  "gasp",
  "hdmx",
  "kern",
  "LTSH",
  "PCLT",
  "VDMX",
  "vhea",
  "vmtx",
  "BASE",
  "GDEF",
  "GPOS",
  "GSUB",
  "EBSC",
  "JSTF",
  "MATH",
  "CBDT",
  "CBLC",
  "COLR",
  "CPAL",
  "SVG ",
  "sbix",
  "acnt",
  "avar",
  "bdat",
  "bloc",
  "bsln",
  "cvar",
  "fdsc",
  "feat",
  "fmtx",
  "fvar",
  "gvar",
  "hsty",
  "just",
  "lcar",
  "mort",
  "morx",
  "opbd",
  "prop",
  "trak",
  "Zapf",
  "Silf",
  "Glat",
  "Gloc",
  "Feat",
  "Sill",
];

/**
 * Checks whether a value is the browser's decompression.
 *
 * @param value - The value to check.
 * @returns True if the value can be constructed.
 */
function isDecompressor(value: unknown): value is Decompressor {
  return typeof value === "function";
}

/**
 * Creates the browser's decompression for a format.
 *
 * @param format - The format.
 * @returns The decompression.
 * @throws When the browser has no decompression, or doesn't support the format.
 */
function createDecompression(format: string) {
  const Decompression: unknown = globalThis.DecompressionStream;
  if (!isDecompressor(Decompression)) throw new Error("The browser can't decompress fonts.");

  return new Decompression(format);
}

/**
 * Checks whether the browser can decompress Brotli itself.
 *
 * @returns Whether it can.
 */
function supportsBrotli() {
  try {
    return isDefined(createDecompression("brotli"));
  } catch {
    return false;
  }
}

/**
 * Decompresses bytes, with the browser's own decompression where it can. Chrome and Edge can't decompress Brotli yet,
 * so they load a decoder for it, and only when a WOFF2 file is read.
 *
 * @param data - The compressed bytes.
 * @param format - The compression: zlib for WOFF, or Brotli for WOFF2.
 * @returns The decompressed bytes.
 */
async function decompress(data: Uint8Array, format: "deflate" | "brotli") {
  if (format === "brotli" && !supportsBrotli()) {
    const { decompress: decode } = await import("brotli/decompress");

    return decode(data);
  }

  const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(createDecompression(format));

  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/**
 * Reads four bytes as a table tag.
 *
 * @param view - The bytes.
 * @param offset - Where the tag starts.
 * @returns The tag.
 */
function readTag(view: DataView, offset: number) {
  return String.fromCodePoint(
    view.getUint8(offset),
    view.getUint8(offset + 1),
    view.getUint8(offset + 2),
    view.getUint8(offset + 3),
  );
}

/**
 * Finds the wanted tables in a WOFF file, each compressed on its own.
 *
 * @param view - The file.
 * @returns The tables.
 */
async function readWoffTables(view: DataView): Promise<FontTables> {
  const count = view.getUint16(12);
  const entries = Array.from({ length: count }, (_, index) => {
    const entry = 44 + index * 20;

    return {
      tag: readTag(view, entry),
      offset: view.getUint32(entry + 4),
      length: view.getUint32(entry + 8),
      originalLength: view.getUint32(entry + 12),
    };
  });

  const tables = await Promise.all(
    entries
      .filter(({ tag }) => wantedTables.has(tag))
      .map(async ({ tag, offset, length, originalLength }) => {
        const data = new Uint8Array(view.buffer, view.byteOffset + offset, length);
        const table = length < originalLength ? await decompress(data, "deflate") : data;

        return [tag, new DataView(table.buffer, table.byteOffset, table.byteLength)] as const;
      }),
  );

  return new Map(tables);
}

/**
 * Reads a WOFF2 variable-length number, which spends seven bits of each byte on the value.
 *
 * @param view - The file.
 * @param offset - Where the number starts.
 * @returns The number, and where the next value starts.
 */
function readBase128(view: DataView, offset: number) {
  let value = 0;

  for (let index = 0; index < 5; index += 1) {
    const byte = view.getUint8(offset + index);

    // The low seven bits carry the value, and the high bit says whether another byte follows.
    value = value * 128 + (byte % 128);
    if (byte < 128) return { value, next: offset + index + 1 };
  }

  throw new Error("The number is longer than WOFF2 allows.");
}

/**
 * Finds the wanted tables in a WOFF2 file, whose tables are compressed together. The tables read are never
 * transformed, so they're used exactly as they come out.
 *
 * @param view - The file.
 * @returns The tables, or undefined for a file of several fonts.
 */
async function readWoff2Tables(view: DataView): Promise<FontTables | undefined> {
  if (readTag(view, 4) === "ttcf") return undefined;

  const count = view.getUint16(12);
  const compressedLength = view.getUint32(20);
  const entries: { tag: string; length: number }[] = [];
  let offset = 48;

  for (let index = 0; index < count; index += 1) {
    const flags = view.getUint8(offset);
    // The low six bits index the known tags, and the top two give the transform version.
    const known = knownTags[flags % 64];
    const tag = known ?? readTag(view, offset + 1);
    const version = Math.floor(flags / 64);
    const original = readBase128(view, offset + (isDefined(known) ? 1 : 5));
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    const stored = transformed ? readBase128(view, original.next) : undefined;

    entries.push({ tag, length: stored?.value ?? original.value });
    offset = stored?.next ?? original.next;
  }

  const data = await decompress(new Uint8Array(view.buffer, view.byteOffset + offset, compressedLength), "brotli");
  const tables: FontTables = new Map();
  let start = 0;

  for (const { tag, length } of entries) {
    if (wantedTables.has(tag)) tables.set(tag, new DataView(data.buffer, data.byteOffset + start, length));
    start += length;
  }

  return tables;
}

/**
 * Rounds a weight to the nearest one a font can be loaded in.
 *
 * @param value - The weight.
 * @returns The nearest weight from 100 to 900.
 */
function roundWeight(value: number): SanityFontWeight {
  const rounded = Math.min(900, Math.max(100, Math.round(value / 100) * 100));

  return fontWeights.find((weight) => weight === rounded) ?? 400;
}

/**
 * Reads the weight range of a variable font from its axes.
 *
 * @param table - The `fvar` table, or undefined for a font that isn't variable.
 * @returns The lightest and heaviest weights, or undefined when the font has no weight axis.
 */
function readWeightAxis(table: DataView | undefined) {
  if (!isDefined(table)) return undefined;

  const axesOffset = table.getUint16(4);
  const axisCount = table.getUint16(8);
  const axisSize = table.getUint16(10);

  for (let index = 0; index < axisCount; index += 1) {
    const axis = axesOffset + index * axisSize;

    // Axis values are 16.16 fixed-point numbers.
    if (readTag(table, axis) === "wght") {
      return { min: table.getInt32(axis + 4) / 65_536, max: table.getInt32(axis + 12) / 65_536 };
    }
  }

  return undefined;
}

/**
 * Reads the kind of typeface from the classifications a font records about itself: the fixed-pitch flag for monospace,
 * then the IBM family class, then the PANOSE classification.
 *
 * @param metrics - The `OS/2` table.
 * @param post - The `post` table, or undefined when the file has none.
 * @returns The kind of typeface, or undefined when the font doesn't say.
 */
function readCategory(metrics: DataView, post: DataView | undefined): SanityFontCategory | undefined {
  const familyClass = metrics.getUint8(30);
  const panoseFamily = metrics.getUint8(32);
  const panoseSerif = metrics.getUint8(33);
  const panoseProportion = metrics.getUint8(35);

  if ((isDefined(post) && post.getUint32(12) !== 0) || (panoseFamily === 2 && panoseProportion === 9)) {
    return "monospace";
  }

  // IBM classes: 1 to 7 are serif styles, 8 sans serif, 9 ornamentals, and 10 scripts.
  if (familyClass >= 1 && familyClass <= 7) return "serif";
  if (familyClass === 8) return "sans-serif";
  if (familyClass === 9) return "display";
  if (familyClass === 10) return "handwriting";

  // PANOSE families: 2 is Latin text (serif styles 2 to 10, sans 11 to 15), 3 hand-written, and 4 decorative.
  if (panoseFamily === 3) return "handwriting";
  if (panoseFamily === 4) return "display";
  if (panoseFamily === 2 && panoseSerif >= 2 && panoseSerif <= 10) return "serif";
  if (panoseFamily === 2 && panoseSerif >= 11 && panoseSerif <= 15) return "sans-serif";

  return undefined;
}

/**
 * Reads the family name, preferring the typographic family over the legacy one, which can include the weight.
 *
 * @param table - The `name` table, or undefined when the file has none.
 * @returns The family name, or undefined when there isn't one.
 */
function readFamilyName(table: DataView | undefined) {
  if (!isDefined(table)) return undefined;

  const count = table.getUint16(2);
  const storage = table.getUint16(4);
  const records = Array.from({ length: count }, (_, index) => {
    const record = 6 + index * 12;

    return {
      platform: table.getUint16(record),
      language: table.getUint16(record + 4),
      name: table.getUint16(record + 6),
      length: table.getUint16(record + 8),
      offset: table.getUint16(record + 10),
    };
  });

  for (const wanted of [16, 1]) {
    // Windows names in US English first, then any Windows name, then Mac names.
    const record =
      records.find(({ platform, language, name }) => platform === 3 && language === 0x04_09 && name === wanted) ??
      records.find(({ platform, name }) => platform === 3 && name === wanted) ??
      records.find(({ platform, name }) => platform === 1 && name === wanted);
    if (!isDefined(record)) continue;

    const bytes = new Uint8Array(table.buffer, table.byteOffset + storage + record.offset, record.length);
    const name = new TextDecoder(record.platform === 3 ? "utf-16be" : "macintosh").decode(bytes).trim();
    if (isDefined(name)) return name;
  }

  return undefined;
}

/**
 * Reads a WOFF or WOFF2 file's family name, its weight or, for a variable font, its range of weights, and its style.
 *
 * @param buffer - The file.
 * @returns The details, or undefined when the file isn't a WOFF or WOFF2 font, holds several fonts, or can't be read.
 */
export async function readFontFile(buffer: ArrayBuffer): Promise<FontFileDetails | undefined> {
  try {
    const view = new DataView(buffer);
    const signature = readTag(view, 0);
    let tables: FontTables | undefined = undefined;

    if (signature === "wOFF") tables = await readWoffTables(view);
    else if (signature === "wOF2") tables = await readWoff2Tables(view);

    const metrics = tables?.get("OS/2");
    if (!isDefined(tables) || !isDefined(metrics)) return undefined;

    const selection = metrics.getUint16(62);
    const axis = readWeightAxis(tables.get("fvar"));
    const family = readFamilyName(tables.get("name"));
    const category = readCategory(metrics, tables.get("post"));
    const weight = roundWeight(axis?.min ?? metrics.getUint16(4));
    const maxWeight = isDefined(axis) ? roundWeight(axis.max) : undefined;

    return {
      ...(isDefined(family) && { family }),
      ...(isDefined(category) && { category }),
      weight,
      ...(isDefined(maxWeight) && maxWeight > weight && { maxWeight }),
      // Bit 0 of `fsSelection` marks italic, and bit 9 oblique.
      style: selection % 2 === 1 || Math.floor(selection / 512) % 2 === 1 ? "italic" : "normal",
    };
  } catch {
    return undefined;
  }
}
