import { defaultIconProps } from "@repo/lib/icons";
import { isDefined } from "@repo/lib/utils";
import { CloseIcon } from "@sanity/icons/Close";
import { EarthGlobeIcon } from "@sanity/icons/EarthGlobe";
import { UploadIcon } from "@sanity/icons/Upload";
import { Box, Button, Dialog, Flex, Stack, Tab, TabList, TabPanel } from "@sanity/ui";
import type { ReactNode } from "react";
import { useState } from "react";
import type { ObjectInputProps } from "sanity";
import { set, setIfMissing, unset } from "sanity";

import { Picker } from "@/components/picker/picker";
import { Sample } from "@/components/sample";
import { FilesProvider } from "@/contexts/files";
import { TypeIcon } from "@/icons/type";
import type { CatalogFamily } from "@/lib/catalog";
import { getFamilyName } from "@/lib/family";
import { resolveFontOptions } from "@/lib/options";
import { listFileVariants, listVariants } from "@/lib/requirements";
import { getStaleFields } from "@/lib/sources";
import type { FontSchemaType, SanityFontConfig } from "@/plugin";
import type { SanityFont, SanityFontSource } from "@/types";

/** Label and icon of each source's tab. */
const sourceTabs: Record<SanityFontSource, { label: string; icon: typeof UploadIcon }> = {
  google: { label: "Google Fonts", icon: EarthGlobeIcon },
  upload: { label: "Upload", icon: UploadIcon },
};

interface SourcesProps {
  id: string;
  offered: SanityFontSource[];
  selected: SanityFontSource;
  readOnly: boolean | undefined;
  onSelect: (source: SanityFontSource) => void;
  children: ReactNode;
}

function Sources({ id, offered, selected, readOnly, onSelect, children }: SourcesProps) {
  if (offered.length < 2) return <>{children}</>;

  return (
    <Stack gap={4}>
      <TabList gap={1}>
        {offered.map((source) => {
          const { label, icon: Icon } = sourceTabs[source];

          return (
            <Tab
              key={source}
              id={`${id}-tab-${source}`}
              aria-controls={`${id}-panel`}
              icon={<Icon />}
              label={label}
              selected={source === selected}
              disabled={readOnly}
              onClick={() => {
                onSelect(source);
              }}
            />
          );
        })}
      </TabList>
      <TabPanel id={`${id}-panel`} aria-labelledby={`${id}-tab-${selected}`}>
        {children}
      </TabPanel>
    </Stack>
  );
}

export type InputProps = ObjectInputProps<Partial<SanityFont>, FontSchemaType>;

/**
 * Builds the patches that switch a font to another source, clearing the fields the previous one set. Otherwise
 * they'd stay hidden in the document and reappear if the author switched back.
 *
 * @param typeName - The font type's schema name.
 * @param source - The new source.
 * @returns The patches.
 */
function createSourcePatches(typeName: string, source: SanityFontSource) {
  return [
    setIfMissing({ _type: typeName }),
    set(source, ["source" satisfies keyof SanityFont]),
    ...getStaleFields(source).map((field) => unset([field])),
  ];
}

/**
 * Creates the font field input, bound to the plugin's configuration. A field's own lists replace the plugin's rather
 * than adding to them.
 *
 * @param config - The plugin configuration.
 * @returns The input component.
 */
export function createInput(config: SanityFontConfig) {
  function Input(props: InputProps) {
    const { id, schemaType, value, onChange, readOnly, renderDefault } = props;
    const { source: storedSource, family: storedFamily } = value ?? {};
    const family = getFamilyName(value);

    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<SanityFontSource>();

    const { sources, categories, families, weights, styles, subsets, preview } = resolveFontOptions(
      schemaType.options,
      config,
    );
    const [defaultSource = "google"] = sources;
    const selected = tab ?? (isDefined(storedSource) && sources.includes(storedSource) ? storedSource : defaultSource);

    const variants = listVariants(weights, styles);
    const sampleVariants =
      storedSource === "upload"
        ? listFileVariants(value?.files ?? [], variants)
        : listVariants(value?.weights ?? [], value?.styles ?? []);

    // The upload fields are only shown for an upload, so switching to that tab stores the source straight away.
    function handleSelectSource(source: SanityFontSource) {
      setTab(source);

      if (source === "upload" && storedSource !== "upload") onChange(createSourcePatches(schemaType.name, source));
    }

    function handleSelectFamily(selection: CatalogFamily) {
      onChange([
        ...createSourcePatches(schemaType.name, "google"),
        set(selection.family, ["family" satisfies keyof SanityFont]),
        set(selection.category, ["category" satisfies keyof SanityFont]),
        set(weights, ["weights" satisfies keyof SanityFont]),
        set(styles, ["styles" satisfies keyof SanityFont]),
      ]);
      setOpen(false);
    }

    function handleOpen() {
      if (selected === "upload" && storedSource !== "upload") onChange(createSourcePatches(schemaType.name, "upload"));

      setOpen(true);
    }

    function handleClose() {
      setTab(undefined);
      setOpen(false);
    }

    return (
      <Stack gap={3}>
        <Flex gap={2}>
          <Button
            id={id}
            type="button"
            mode="ghost"
            icon={<TypeIcon {...defaultIconProps} />}
            text={family ?? "Select font"}
            disabled={readOnly}
            onClick={handleOpen}
            aria-label={isDefined(family) ? `${family} currently selected` : "Select font"}
          />
          {isDefined(value) && (
            <Button
              type="button"
              mode="ghost"
              tone="critical"
              icon={<CloseIcon />}
              text="Clear"
              disabled={readOnly}
              onClick={() => {
                onChange(unset());
              }}
              aria-label="Clear the selected font"
            />
          )}
        </Flex>
        {isDefined(family) && isDefined(sampleVariants) && (
          <Sample value={value ?? {}} text={preview.text} variants={sampleVariants} />
        )}
        {open && (
          <Dialog id={`${id}-dialog`} header="Select font" width={1} onClose={handleClose} onClickOutside={handleClose}>
            <Box padding={4}>
              <Sources id={id} offered={sources} selected={selected} readOnly={readOnly} onSelect={handleSelectSource}>
                {selected === "google" && (
                  <Picker
                    id={id}
                    selected={storedSource === "google" ? storedFamily : undefined}
                    categories={categories}
                    families={families}
                    variants={variants}
                    subsets={subsets}
                    onSelect={handleSelectFamily}
                  />
                )}
                {selected === "upload" && (
                  <FilesProvider
                    fillDetails={(name, category) => {
                      onChange([
                        ...(isDefined(name) ? [setIfMissing(name, ["family" satisfies keyof SanityFont])] : []),
                        ...(isDefined(category)
                          ? [setIfMissing(category, ["category" satisfies keyof SanityFont])]
                          : []),
                      ]);
                    }}
                  >
                    {renderDefault(props)}
                  </FilesProvider>
                )}
              </Sources>
            </Box>
          </Dialog>
        )}
      </Stack>
    );
  }

  return Input;
}
