import { isDefined } from "@repo/lib/utils";
import { createElement } from "react";

import { Preview } from "@/components/preview";
import { getFamilyName } from "@/lib/family";
import type { SanityFont } from "@/types";

/**
 * Creates preview media for a stored font, so each document shows a sample in its own font instead of an icon.
 *
 * @param value - The stored font.
 * @returns The media component, or undefined when neither a family nor a file was stored.
 * @public
 */
export function createFontPreview(value: SanityFont | undefined) {
  if (!isDefined(value) || (!isDefined(getFamilyName(value)) && !isDefined(value.files))) return undefined;

  return function FontPreview() {
    return createElement(Preview, { value });
  };
}
