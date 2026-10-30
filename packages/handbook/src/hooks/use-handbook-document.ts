import { useEffect, useState } from "react";
import { useDocumentStore } from "sanity";

import { apiVersion } from "@/config/defaults";
import { handbookDocumentsQuery, handbookQuery } from "@/groq/documents";
import type { SanityHandbook } from "@/types";

/**
 * Reads the published Handbook document with its guides expanded, updating when any Handbook document is published.
 *
 * @returns The Handbook document, or undefined while it loads or when there isn't one.
 */
export function useHandbookDocument() {
  const documentStore = useDocumentStore();
  const [handbook, setHandbook] = useState<SanityHandbook>();

  useEffect(() => {
    const subscription = documentStore
      .listenQuery(
        { fetch: handbookQuery, listen: handbookDocumentsQuery },
        {},
        { apiVersion, perspective: "published", throttleTime: 1000 },
      )
      .subscribe((result: SanityHandbook | null) => {
        setHandbook(result ?? undefined);
      });

    return () => {
      subscription.unsubscribe();
    };
  }, [documentStore]);

  return handbook;
}
