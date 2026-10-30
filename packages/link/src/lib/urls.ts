import { isDefined } from "@repo/lib/utils";

import { placeholderOrigin } from "@/config/defaults";

/**
 * Parses an address as a URL, resolving a relative address against an origin.
 *
 * @param href - The address.
 * @param origin - The origin.
 * @returns The URL, or undefined when the address can't be parsed.
 */
export function createUrl(href: string | undefined, origin: string) {
  if (!isDefined(href)) return undefined;

  try {
    return new URL(href, origin);
  } catch {
    return undefined;
  }
}

/**
 * Converts an absolute URL on this site to a root-relative address, so it routes client-side instead of
 * reloading the page.
 *
 * @param href - The absolute URL.
 * @param origin - The site's origin.
 * @returns The root-relative address, or undefined when the address is relative or on another site.
 */
export function resolveRelativeHref(href: string, origin: string) {
  try {
    const url = new URL(href);
    if (url.origin !== origin) return undefined;

    return url.pathname + url.search + url.hash;
  } catch {
    return undefined;
  }
}

/**
 * Splits a path into its non-empty segments.
 *
 * @param path - The path.
 * @returns The segments.
 */
function splitSegments(path: string) {
  return path.split("/").filter((segment) => isDefined(segment));
}

/**
 * Works out whether a resolved link leads to the current page, or to the current page or one of its parent paths.
 * Only a relative address can match, since a resolved link on this site is always relative. The root only contains
 * itself, and an address with an anchor is never the current page, since it points to a location within one.
 *
 * @param href - The resolved link's address, or undefined when it leads nowhere.
 * @param pathname - The current path, or undefined when it isn't known yet.
 * @returns Whether the address is the current page, and whether it's the current page or one of its parents.
 * @public
 */
export function resolveActivePath(href: string | undefined, pathname: string | undefined) {
  const url = createUrl(href, placeholderOrigin);
  if (!isDefined(pathname) || url?.origin !== placeholderOrigin) {
    return { isActivePath: false, containsActivePath: false };
  }

  const linkSegments = splitSegments(url.pathname);
  const pageSegments = splitSegments(pathname);

  return {
    isActivePath: !isDefined(url.hash) && linkSegments.join("/") === pageSegments.join("/"),
    containsActivePath: isDefined(linkSegments)
      ? linkSegments.every((segment, index) => pageSegments.at(index) === segment)
      : !isDefined(pageSegments),
  };
}
