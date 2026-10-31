import { isDefined } from "@repo/lib/utils";
import { TrashIcon } from "@sanity/icons/Trash";
import { Badge, Box, Button, Card, Flex, Stack, Text } from "@sanity/ui";
import type { ComponentProps } from "react";

import { useFontSample } from "@/hooks/use-font-sample";
import { describeFile } from "@/lib/requirements";
import type { SanityFontStyle, SanityFontWeight } from "@/types";

export type FileRowProps = Omit<ComponentProps<typeof Card>, "children"> & {
  url: string | undefined;
  weight: SanityFontWeight | undefined;
  maxWeight: SanityFontWeight | undefined;
  style: SanityFontStyle | undefined;
  filename: string | undefined;
  uploading: boolean;
  duplicate: boolean;
  readOnly: boolean | undefined;
  onRemove: () => void;
};

export function FileRow({
  url,
  weight,
  maxWeight,
  style,
  filename,
  uploading,
  duplicate,
  readOnly,
  onRemove,
  ...props
}: FileRowProps) {
  const label = describeFile({ weight, maxWeight, style });
  const { name, loading } = useFontSample(
    isDefined(url) && isDefined(weight)
      ? {
          source: "upload",
          files: [{ url, weight, ...(isDefined(maxWeight) && { maxWeight }), style: style ?? "normal" }],
        }
      : undefined,
  );

  return (
    <Card padding={3} radius={2} border tone={duplicate ? "caution" : "default"} {...props}>
      <Flex align="center" gap={3}>
        <Box style={{ width: 40, flexShrink: 0 }}>
          <Text
            size={3}
            align="center"
            style={{
              fontFamily: isDefined(name) ? `"${name}"` : undefined,
              fontWeight: weight,
              fontStyle: style,
              opacity: loading ? 0 : 1,
              transition: "opacity 150ms ease-out",
            }}
          >
            Aa
          </Text>
        </Box>
        <Stack flex={1} gap={2} style={{ minWidth: 0 }}>
          <Text size={1} weight="medium" textOverflow="ellipsis">
            {label}
          </Text>
          {isDefined(filename) && (
            <Text size={1} muted textOverflow="ellipsis" translate="no">
              {filename}
            </Text>
          )}
        </Stack>
        {duplicate && <Badge tone="caution">Duplicate</Badge>}
        <Button
          type="button"
          mode="bleed"
          tone="critical"
          icon={TrashIcon}
          loading={uploading}
          disabled={readOnly === true || uploading}
          onClick={onRemove}
          aria-label={uploading ? `Uploading ${label}` : `Remove ${label}`}
        />
      </Flex>
    </Card>
  );
}
