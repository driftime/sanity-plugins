import { isDefined } from "@repo/lib/utils";
import { Card, Flex, Stack, Text } from "@sanity/ui";
import type { ComponentProps } from "react";

import { defaultPreviewText } from "@/config/defaults";
import { useFontSample } from "@/hooks/use-font-sample";
import { useStoredSample } from "@/hooks/use-stored-sample";
import type { FontVariant } from "@/lib/requirements";
import { describeVariant } from "@/lib/requirements";
import type { SanityFont } from "@/types";

export type SampleProps = Omit<ComponentProps<typeof Card>, "children"> & {
  value: Partial<SanityFont>;
  text: string | undefined;
  variants: FontVariant[];
};

export function Sample({ value, text, variants, ...props }: SampleProps) {
  const items = variants.map((variant) => ({
    ...variant,
    specimen: text ?? defaultPreviewText,
    caption: `${describeVariant(variant)} (${variant.weight})`,
  }));

  const { name, loading } = useFontSample(useStoredSample(value, items.map(({ specimen }) => specimen).join(" ")));

  return (
    <Card padding={4} radius={2} border {...props}>
      <Flex gap={5} wrap="wrap">
        {items.map(({ weight, style, specimen, caption }) => (
          <Stack key={`${weight}-${style}`} gap={3}>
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
              {specimen}
            </Text>
            <Text size={0} align="center" muted>
              {caption}
            </Text>
          </Stack>
        ))}
      </Flex>
    </Card>
  );
}
