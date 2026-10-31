import { isDefined } from "@repo/lib/utils";
import { createContext, useContext } from "react";
import type { ReactNode } from "react";

import { logger } from "@/config/defaults";
import type { SanityFontCategory } from "@/types";

/** What the font field shares with its files input, which can't otherwise change the font around it. */
interface FilesContextValues {
  /**
   * Sets the family name and kind of typeface where the font doesn't have them yet.
   *
   * @param family - The family name read from the files, or undefined when they don't name one.
   * @param category - The kind of typeface read from the files, or undefined when they don't say.
   */
  fillDetails: (family: string | undefined, category: SanityFontCategory | undefined) => void;
}

export type FilesProviderProps = FilesContextValues & {
  children: ReactNode;
};

const FilesContext = createContext<FilesContextValues | undefined>(undefined);

/**
 * Reads what the font field shares with its files input.
 *
 * @returns A function that fills in the family name and kind of typeface.
 * @throws When used outside the provider.
 */
export function useFilesContext() {
  const filesContext = useContext(FilesContext);

  if (!isDefined(filesContext)) {
    throw new Error(logger.format("The files input is only available inside a font field."));
  }

  return filesContext;
}

/**
 * Provides a way to fill in the font's family name and kind of typeface to its files input.
 *
 * @returns The provider.
 */
export function FilesProvider({ fillDetails, children }: FilesProviderProps) {
  return <FilesContext value={{ fillDetails }}>{children}</FilesContext>;
}
