import { Field } from "@repo/components/field";
import { Hidden } from "@repo/components/hidden";
import { createSanityIcon } from "@repo/lib/icons";
import { isDefined, isRecord } from "@repo/lib/utils";
import { defineArrayMember, defineField, defineType } from "sanity";

import { FilesInput } from "@/components/files/files";
import { createInput } from "@/components/input";
import { fontCategoryLabels } from "@/config/categories";
import { TypeIcon } from "@/icons/type";
import { getFamilyName } from "@/lib/family";
import { readFontOptions, resolveFontOptions } from "@/lib/options";
import { createFontPreview } from "@/lib/preview";
import {
  describeFile,
  describeVariant,
  findDuplicateFiles,
  listMissingVariants,
  listVariants,
} from "@/lib/requirements";
import { isUpload } from "@/lib/sources";
import type { SanityFontConfig } from "@/plugin";
import type { SanityFont, SanityFontCategory, SanityFontFile } from "@/types";
import { fontCategories, fontFileTypeName, fontTypeName } from "@/types";

/** Weights listed in the upload fields, each with its name. */

/**
 * Validates a font against the kinds of typeface its field allows and the weights and styles it requires.
 *
 * @param value - The font.
 * @param categories - The kinds of typeface allowed.
 * @param variants - The weights and styles required.
 * @returns True when the font is valid, or what's wrong.
 */
function validateFont(
  value: Partial<SanityFont>,
  categories: SanityFontCategory[],
  variants: ReturnType<typeof listVariants>,
) {
  const { source, family, category, weights, styles, files } = value;

  if (source === "upload" && isDefined(category) && !categories.includes(category)) {
    const allowed = new Intl.ListFormat("en-US", { type: "disjunction" }).format(
      categories.map((member) => fontCategoryLabels[member]),
    );

    return `This field only takes ${allowed} fonts. Choose another kind, or upload a different font.`;
  }

  if (source === "upload") {
    const missing = listMissingVariants(files ?? [], variants);
    if (!isDefined(missing)) return true;

    const list = new Intl.ListFormat("en-US").format(missing.map((variant) => describeVariant(variant)));

    return `Upload a file for ${list}, which this field needs.`;
  }

  if (!isDefined(family)) return "Select a font.";

  const loaded = listVariants(weights ?? [], styles ?? []);
  const stale = variants.some(
    (variant) => !loaded.some(({ weight, style }) => weight === variant.weight && style === variant.style),
  );

  return stale ? "Select the font again to load the weights and styles this field needs." : true;
}

/**
 * Creates the font object type, applying the plugin's settings to fields that don't set their own.
 *
 * @param config - The plugin configuration.
 * @returns The font type.
 */
export function createFontType(config: SanityFontConfig) {
  return defineType({
    name: fontTypeName satisfies SanityFont["_type"],
    type: "object",
    icon: createSanityIcon(TypeIcon),
    description: "Font chosen from Google Fonts or uploaded.",
    // Uses a primitive field's flat frame on purpose, instead of Sanity's collapsible object fieldset.
    components: { field: Field, input: createInput(config) },
    validation: (rule) =>
      rule.custom((value: Partial<SanityFont> | undefined, context) => {
        if (!isDefined(value)) return true;

        const { categories, weights, styles } = resolveFontOptions(readFontOptions(context.type?.options), config);

        return validateFont(value, categories, listVariants(weights, styles));
      }),
    preview: {
      select: {
        source: "source",
        family: "family",
        files: "files",
      },
      prepare(selection: Pick<SanityFont, "source" | "family" | "files">) {
        const { source, family, files } = selection;

        return {
          title: getFamilyName({ source, family, files }) ?? "No font",
          subtitle: source === "upload" ? "Uploaded" : "Google Fonts",
          media: createFontPreview({ _type: fontTypeName, source, family, files }),
        };
      },
    },
    fields: [
      defineField({
        name: "source" satisfies keyof SanityFont,
        type: "string",
        description: "Where the font comes from, chosen from the tabs.",
        // Sanity drops an object whose fields are all hidden, so this field stays in the form but renders nothing.
        components: { field: Hidden },
      }),
      defineField({
        name: "family" satisfies keyof SanityFont,
        type: "string",
        description: "Name the site uses for the font, filled in from the font files.",
        placeholder: "Defaults to the family in the font files",
        hidden: ({ parent }) => !isUpload(parent),
        validation: (rule) =>
          rule.custom((value, context) => {
            const files = isRecord(context.parent) ? context.parent["files"] : undefined;

            return isUpload(context.parent) && Array.isArray(files) && isDefined(files) && !isDefined(value)
              ? "Enter the name of the font family."
              : true;
          }),
      }),
      defineField({
        name: "category" satisfies keyof SanityFont,
        type: "string",
        description: "Kind of typeface, which decides the fallback shown while the font loads.",
        options: {
          list: fontCategories.map((category) => ({ title: fontCategoryLabels[category], value: category })),
        },
        hidden: ({ parent }) => !isUpload(parent),
      }),
      defineField({
        name: "weights" satisfies keyof SanityFont,
        type: "array",
        description: "Weights to load from Google Fonts, saved when the family is chosen.",
        of: [defineArrayMember({ type: "number" })],
        hidden: true,
      }),
      defineField({
        name: "styles" satisfies keyof SanityFont,
        type: "array",
        description: "Styles to load from Google Fonts, saved when the family is chosen.",
        of: [defineArrayMember({ type: "string" })],
        hidden: true,
      }),
      defineField({
        name: "files" satisfies keyof SanityFont,
        type: "array",
        description: "WOFF2 or WOFF files, one for each weight and style, or a single variable font.",
        components: { input: FilesInput },
        hidden: ({ parent }) => !isUpload(parent),
        validation: (rule) => [
          rule.custom((value, context) =>
            isUpload(context.parent) && !isDefined(value) ? "Upload the font's files." : true,
          ),
          rule
            .custom((value: SanityFontFile[] | undefined) => {
              const duplicates = findDuplicateFiles(value ?? []);
              if (!isDefined(duplicates)) return true;

              const list = new Intl.ListFormat("en-US").format(duplicates.map((file) => describeFile(file)));

              return `More than one file holds ${list}. Remove the duplicates.`;
            })
            .warning(),
        ],
        of: [
          defineArrayMember({
            name: fontFileTypeName satisfies SanityFontFile["_type"],
            type: "file",
            options: { accept: ".woff2,.woff" },
            preview: {
              select: {
                asset: "asset",
                weight: "weight",
                maxWeight: "maxWeight",
                style: "style",
                filename: "asset.originalFilename",
              },
              prepare(
                selection: Pick<SanityFontFile, "asset" | "weight" | "maxWeight" | "style"> & { filename?: string },
              ) {
                const { asset, weight, maxWeight, style, filename } = selection;

                return {
                  title: describeFile({ weight, maxWeight, style }),
                  subtitle: filename,
                  media: isDefined(asset)
                    ? createFontPreview({
                        _type: fontTypeName,
                        source: "upload",
                        files: [{ _type: fontFileTypeName, _key: "preview", asset, weight, maxWeight, style }],
                      })
                    : undefined,
                };
              },
            },
            validation: (rule) =>
              rule.custom((value: Partial<SanityFontFile> | undefined) =>
                isDefined(value?.asset?._ref) && !isDefined(value.weight)
                  ? "This file has no weight or style. Remove it and upload it again."
                  : true,
              ),
            fields: [
              defineField({
                name: "family" satisfies keyof SanityFontFile,
                type: "string",
                description: "Name of the family the file belongs to, read from the file.",
                hidden: true,
              }),
              defineField({
                name: "weight" satisfies keyof SanityFontFile,
                type: "number",
                description: "Weight the file holds, or the lightest a variable font file covers, read from the file.",
                hidden: true,
              }),
              defineField({
                name: "maxWeight" satisfies keyof SanityFontFile,
                type: "number",
                description: "Heaviest weight a variable font file covers, read from the file.",
                hidden: true,
              }),
              defineField({
                name: "style" satisfies keyof SanityFontFile,
                type: "string",
                description: "Style the file holds, read from the file.",
                hidden: true,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}
