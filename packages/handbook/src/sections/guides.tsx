import { createSanityIcon } from "@repo/lib/icons";
import { isDefined } from "@repo/lib/utils";

import { PortableText } from "@/components/content/portable-text";
import { BookOpenTextIcon } from "@/icons/book-open-text";
import type { SanityHandbook } from "@/types";

/**
 * Builds a sidebar section for each guide group.
 *
 * @param handbook - The Handbook document.
 * @returns One section per group, with an entry per published guide.
 */
export function guidesSections(handbook: SanityHandbook) {
  return (handbook.groups ?? []).map(({ title, guides }) => ({
    title,
    // A guide that isn't published comes back as a bare reference, with no title to show.
    entries: (guides ?? [])
      .filter((guide) => isDefined(guide.title))
      .map((guide) => ({
        id: guide._key,
        title: guide.title,
        description: guide.description,
        icon: createSanityIcon(BookOpenTextIcon),
        render: () => <PortableText value={guide.content} />,
      })),
  }));
}
