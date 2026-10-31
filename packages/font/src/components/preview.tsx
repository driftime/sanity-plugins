import { isDefined } from "@repo/lib/utils";
import type { ComponentProps } from "react";

import { useFontSample } from "@/hooks/use-font-sample";
import { useStoredSample } from "@/hooks/use-stored-sample";
import type { SanityFont } from "@/types";

export type PreviewProps = Omit<ComponentProps<"span">, "children"> & {
  value: Partial<SanityFont>;
};

export function Preview({ value, style, ...props }: PreviewProps) {
  const { name } = useFontSample(useStoredSample(value, "Aa"));

  return (
    <span style={{ fontFamily: isDefined(name) ? `"${name}"` : undefined, lineHeight: 1, ...style }} {...props}>
      Aa
    </span>
  );
}
