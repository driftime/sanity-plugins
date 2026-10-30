import { guideFragment } from "@/groq/fragments";
import { guideTypeName, handbookTypeName } from "@/types";

/** Handbook document with its guide references expanded. */
export const handbookQuery = `
  *[_type == "${handbookTypeName}"][0] {
    ...,
    groups[] {
      ...,
      guides[] {
        ...,
        ${guideFragment}
      }
    }
  }
`;

/** Handbook and guide documents, listened to so the tool refetches when they change. */
export const handbookDocumentsQuery = `*[_type == "${handbookTypeName}" || _type == "${guideTypeName}"]`;
