// Consumers render this in server components, where the compiler's memo cache hook can't run.
"use no memo";

import { isDefined } from "@repo/lib/utils";
import { Fragment } from "react";

import type { SanityResolvedFont } from "@/lib/resolve";

/**
 * Props for adding resolved fonts to the page.
 *
 * @public
 */
export interface SanityFontStylesProps {
  /** Resolved font, or fonts, to add. Fonts that are undefined, because nothing was chosen, are skipped. */
  font: SanityResolvedFont | undefined | (SanityResolvedFont | undefined)[];
}

/**
 * Adds the rules behind resolved fonts' classes to the page, with Google's stylesheet and hints that start their files
 * downloading early. It can sit anywhere: React moves its links and styles into the document's head, and a font added
 * more than once is only added once.
 *
 * @returns The links and styles.
 * @public
 */
export function FontStyles({ font }: SanityFontStylesProps) {
  const fonts = (Array.isArray(font) ? font : [font]).filter((entry) => isDefined(entry));
  const preconnect = new Map(
    fonts.flatMap(({ preconnect: origins }) => origins).map((origin) => [origin.href, origin]),
  );
  const preload = new Map(fonts.flatMap(({ preload: files }) => files).map((file) => [file.href, file]));

  return (
    <>
      {[...preconnect.values()].map(({ href, crossOrigin }) => (
        <link key={href} rel="preconnect" href={href} crossOrigin={crossOrigin ? "" : undefined} />
      ))}
      {[...preload.values()].map(({ href, type }) => (
        <link key={href} rel="preload" as="font" href={href} type={type} crossOrigin="" />
      ))}
      {fonts.map(({ className, variable, stylesheet, css }) => {
        const key = isDefined(variable) ? variable : className;

        return (
          <Fragment key={key}>
            {isDefined(stylesheet) && <link rel="stylesheet" href={stylesheet} precedence="default" />}
            <style href={key} precedence="default">
              {css}
            </style>
          </Fragment>
        );
      })}
    </>
  );
}
