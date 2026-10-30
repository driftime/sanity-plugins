import { isDefined, readPath } from "@repo/lib/utils";
import { stegaClean } from "@sanity/client/stega";

import { defaultTitleField, logger } from "@/config/defaults";
import { createLinkFragment } from "@/groq/fragments";
import { appendDestination, composeAnchorHref, composeEmailHref, composePhoneHref } from "@/lib/destinations";
import { isExpandedReference } from "@/lib/references";
import { createRouteResolver } from "@/lib/routes";
import type { SanityCheckedLinkRoutes, SanityLinkRouteInput, SanityLinkRoutes } from "@/lib/routes";
import { createUrl, resolveRelativeHref } from "@/lib/urls";
import type { SanityLink, SanityLinkDestination, SanityLinkDocument } from "@/types";
import { linkDestinations, linkMarkTypeName, linkTypeName } from "@/types";

/**
 * Functions that adjust a resolved link, one per kind of destination. Each receives the address the plugin
 * built and the stored link. Returning undefined makes the link resolve to nothing, as an unresolvable
 * route does.
 *
 * @public
 */
export type SanityLinkResolvers<TDocument extends SanityLinkDocument = SanityLinkDocument> = {
  [K in SanityLinkDestination]?: (
    href: string,
    link: Extract<SanityLink<TDocument>, { type: K }>,
  ) => string | undefined | Promise<string | undefined>;
};

/** Resolvers type-checked against the kinds of destination, so a misspelt key is an error instead of never running. */
export type SanityCheckedLinkResolvers<TResolvers, TDocument extends SanityLinkDocument = SanityLinkDocument> = {
  [K in keyof TResolvers]: K extends SanityLinkDestination
    ? (
        href: string,
        link: Extract<SanityLink<TDocument>, { type: K }>,
      ) => string | undefined | Promise<string | undefined>
    : never;
};

/**
 * Site settings the link resolver needs. A site whose documents hold more fields can narrow the document
 * type.
 *
 * @public
 */
export interface SanityLinkResolverConfig<
  TRoutes extends SanityLinkRoutes = SanityLinkRoutes,
  TDocument extends SanityLinkDocument = SanityLinkDocument,
  TResolvers extends SanityLinkResolvers<TDocument> = SanityLinkResolvers<TDocument>,
> {
  /** Absolute URL the site is served from, used to tell internal links from external ones. */
  baseUrl: string;
  /** Path patterns keyed by document type. Without them, page links resolve to nothing. */
  routes?: TRoutes & SanityCheckedLinkRoutes<TRoutes>;
  /** Functions that can adjust the resolved address, one per kind of destination. */
  resolvers?: TResolvers & SanityCheckedLinkResolvers<TResolvers, TDocument>;
  /** Whether external links open in a new tab. Defaults to `true`. */
  openExternalInNewTab?: boolean;
  /** Where a page's title is read from, for the text of page links without a label. */
  title?: SanityLinkTitleConfig<TDocument>;
}

/**
 * Where a page's title is read from, by both the link fragment and the resolver.
 *
 * @public
 */
export interface SanityLinkTitleConfig<TDocument extends SanityLinkDocument = SanityLinkDocument> {
  /** Field holding a page's title. Defaults to `title`. */
  field?: string;
  /** Reads the title from a fetched page. Defaults to reading `field`. */
  resolver?: (document: TDocument) => string | undefined;
}

/**
 * A link resolved into the parts needed to render it.
 *
 * @public
 */
export interface SanityResolvedLink {
  /** Address the link points to. */
  href: string;
  /** Link text, written by the author or taken from the destination. */
  label?: string;
  /** Whether the link downloads a file instead of opening a page. */
  download: boolean;
  /** Whether the destination is on another site. */
  isExternal: boolean;
  /** Whether the link should open in a new tab. */
  opensNewTab: boolean;
  /** Whether the destination is a location within a page. */
  hasAnchor: boolean;
}

/**
 * What resolving a link returns: a promise when a resolver is declared to return one, and the resolved link
 * otherwise. A resolver that may return either counts as synchronous, since its declaration doesn't say.
 *
 * @public
 */
export type SanityLinkResolution<TResolvers> = [
  {
    [K in keyof TResolvers]-?: NonNullable<TResolvers[K]> extends (...args: never[]) => infer TAnswer
      ? [Exclude<TAnswer, PromiseLike<unknown>>] extends [never]
        ? true
        : never
      : never;
  }[keyof TResolvers],
] extends [never]
  ? SanityResolvedLink | undefined
  : Promise<SanityResolvedLink | undefined>;

/**
 * What a link can be resolved from: a stored link, a route declared in code for a link no author wrote, or an
 * address to use as it is.
 *
 * @public
 */
export type SanityLinkInput<
  TRoutes extends SanityLinkRoutes = SanityLinkRoutes,
  TDocument extends SanityLinkDocument = SanityLinkDocument,
> = SanityLink<TDocument> | SanityLinkRouteInput<TRoutes> | string | null | undefined;

/** The parts of a link built from its destination, before its address is checked. */
interface ComposedLink {
  /** Address the link points to, or undefined when the destination has none. */
  href?: string;
  /** Link text. */
  label?: string;
  /** Whether the link downloads a file. */
  download?: boolean;
}

/** A resolver read from the table by key, which loses the link type it was declared for. */
type UncorrelatedResolver = (href: string, link: never) => unknown;

/**
 * Creates a title reader for a field path, used when a site sets a field but no resolver.
 *
 * @param field - Dotted path to the title field.
 * @returns A function that reads the title, or undefined when it isn't a string.
 */
function createTitleResolver(field: string) {
  return (document: SanityLinkDocument) => {
    const title = readPath(document, field.split("."));

    return typeof title === "string" ? title : undefined;
  };
}

/**
 * Returns the configured route table, or an empty one.
 *
 * @param routes - The configured routes.
 * @returns The route table.
 */
function readRouteTable<TRoutes extends SanityLinkRoutes>(routes: TRoutes | undefined): TRoutes;
function readRouteTable(routes: SanityLinkRoutes | undefined) {
  return routes ?? {};
}

/**
 * Checks whether a resolver is declared `async`, which is known before it runs.
 *
 * @param resolver - The resolver to check.
 * @returns Whether the resolver is declared `async`.
 */
function isAsyncResolver(resolver: UncorrelatedResolver | undefined) {
  return isDefined(resolver) && resolver.constructor.name === "AsyncFunction";
}

/**
 * Checks whether a link source is a stored link rather than a route declared in code.
 *
 * @param input - The stored link or route.
 * @returns True if the source is a stored link.
 */
function isStoredLink<TDocument extends SanityLinkDocument>(
  input: SanityLink<TDocument> | { _type: string },
): input is SanityLink<TDocument> {
  const type: string = stegaClean(input._type);

  return type === linkTypeName || type === linkMarkTypeName;
}

/**
 * Removes stega characters from a stored link's destination, so links resolve the same way in Presentation mode.
 *
 * @param link - The stored link.
 * @returns The link with its destination cleaned.
 */
function cleanDestination<TLink extends SanityLink>(link: TLink): TLink {
  return { ...link, type: stegaClean(link.type) };
}

/**
 * Checks that a stored link's destination is one the plugin knows, logging an error when it isn't.
 *
 * @param link - The stored link, with its destination cleaned.
 * @returns Whether the destination is known.
 */
function hasKnownDestination(link: SanityLink) {
  const isKnown = linkDestinations.includes(link.type);
  if (!isKnown) logger.error(`A link has the unknown destination "${link.type}", so it resolves to nothing.`);

  return isKnown;
}

/**
 * Adds the author's anchor and parameters to a page link's address, after any resolver has run.
 *
 * @param link - The stored link, with its destination cleaned.
 * @param composed - The link's parts.
 * @returns The parts with the additions, or undefined when the link leads nowhere.
 */
function appendAuthoredDestination(link: SanityLink, composed: ComposedLink | undefined) {
  if (link.type !== "page" || !isDefined(composed?.href)) return composed;

  const { anchor, searchParams } = link;

  return { ...composed, href: appendDestination(composed.href, anchor, searchParams) };
}

/**
 * Binds a site's routes and settings to the link resolver, so links resolve the same way everywhere.
 *
 * @param linkConfig - The site settings.
 * @returns The link and route resolvers, and the GROQ fragments they rely on.
 * @public
 * @throws When the base URL isn't absolute.
 */
export function defineLinkConfig<
  const TRoutes extends SanityLinkRoutes = SanityLinkRoutes,
  TDocument extends SanityLinkDocument = SanityLinkDocument,
  TResolvers extends SanityLinkResolvers<TDocument> = SanityLinkResolvers<TDocument>,
>(linkConfig: SanityLinkResolverConfig<TRoutes, TDocument, TResolvers>) {
  const {
    baseUrl,
    resolvers,
    openExternalInNewTab = true,
    title: { field: titleField = defaultTitleField, resolver: resolveTitle = createTitleResolver(titleField) } = {},
  } = linkConfig;

  const routes = readRouteTable(linkConfig.routes);

  // Reading a resolver by link type loses the type it was declared for, so calls go through `runResolver`.
  const declaredResolvers: Partial<Record<SanityLinkDestination, UncorrelatedResolver>> = {
    page: resolvers?.page,
    anchor: resolvers?.anchor,
    url: resolvers?.url,
    email: resolvers?.email,
    phone: resolvers?.phone,
    file: resolvers?.file,
  };

  // An `async` resolver is known before it runs; one that just returns a promise is known once it has.
  let isAsynchronous = Object.values(declaredResolvers).some((resolver) => isAsyncResolver(resolver));

  // Thrown rather than logged, because no link can be resolved without a readable base URL.
  const { origin } = (() => {
    try {
      return new URL(baseUrl);
    } catch {
      throw new TypeError(logger.format(`The base URL "${baseUrl}" isn't an absolute URL.`));
    }
  })();

  const { resolveRoute, routeParamsFragment } = createRouteResolver(routes);
  const linkFragment = createLinkFragment(routeParamsFragment, titleField);

  /**
   * Builds a stored link's parts according to its destination. A page link's anchor and parameters are added
   * later, so resolvers see the path without them.
   *
   * @param link - The stored link, with its destination cleaned.
   * @returns The link's parts, or undefined when it leads nowhere.
   */
  function composeLink(link: SanityLink<TDocument>): ComposedLink | undefined {
    switch (link.type) {
      case "page": {
        const { reference, label } = link;
        if (!isExpandedReference(reference)) return undefined;

        const path = resolveRoute(reference);
        if (!isDefined(path)) return undefined;

        return { href: path, label: label ?? resolveTitle(reference) };
      }
      case "anchor": {
        const { anchor, label } = link;

        return { href: composeAnchorHref(anchor), label };
      }
      case "url": {
        const { url, label } = link;

        return { href: stegaClean(url), label };
      }
      case "email": {
        const { email, subject, label } = link;

        return { href: composeEmailHref(email, subject), label };
      }
      case "phone": {
        const { phone, label } = link;

        return { href: composePhoneHref(phone), label };
      }
      case "file": {
        const { file, label } = link;
        if (!isExpandedReference(file?.asset)) return undefined;

        const address = stegaClean(file.asset.url);
        const filename = stegaClean(file.asset.originalFilename);
        const href =
          isDefined(address) && isDefined(filename) ? `${address}?dl=${encodeURIComponent(filename)}` : address;

        return { href, label, download: true };
      }
      default: {
        return undefined;
      }
    }
  }

  /**
   * Passes an address to the resolver for the link's destination, which decides the final address.
   *
   * @param link - The stored link, with its destination cleaned.
   * @param href - The address the plugin built.
   * @returns The final address, undefined for a link that leads nowhere, or a promise of either.
   */
  function runResolver(link: SanityLink<TDocument>, href: string): string | undefined | Promise<string | undefined> {
    switch (link.type) {
      case "page": {
        return resolvers?.page?.(href, link);
      }
      case "anchor": {
        return resolvers?.anchor?.(href, link);
      }
      case "url": {
        return resolvers?.url?.(href, link);
      }
      case "email": {
        return resolvers?.email?.(href, link);
      }
      case "phone": {
        return resolvers?.phone?.(href, link);
      }
      case "file": {
        return resolvers?.file?.(href, link);
      }
      default: {
        return undefined;
      }
    }
  }

  /**
   * Completes a link's parts with what rendering it needs. An address on this site becomes root-relative, so it
   * routes client-side instead of reloading the page.
   *
   * @param composed - The link's parts.
   * @returns The resolved link, or undefined when it has no usable address.
   */
  function completeLink(composed: ComposedLink | undefined): SanityResolvedLink | undefined {
    const { href, label, download = false } = composed ?? {};
    const url = createUrl(href, origin);

    if (!isDefined(href) || !isDefined(url)) {
      if (isDefined(composed)) logger.error("Could not resolve an address from the given link, route, or href.");

      return undefined;
    }

    const isExternal = ["http:", "https:"].includes(url.protocol) && url.origin !== origin;

    return {
      href: resolveRelativeHref(href, origin) ?? href,
      label,
      download,
      isExternal,
      opensNewTab: isExternal && !download && openExternalInNewTab,
      hasAnchor: isDefined(url.hash),
    };
  }

  /**
   * Resolves a stored link, passing the built address to its destination's resolver before adding the
   * author's anchor and parameters.
   *
   * @param stored - The stored link.
   * @returns The resolved link, or a promise of it when the resolver returns one.
   */
  function resolveStoredLink(
    stored: SanityLink<TDocument>,
  ): SanityResolvedLink | undefined | Promise<SanityResolvedLink | undefined> {
    const link = cleanDestination(stored);
    if (!hasKnownDestination(link)) return undefined;

    const composed = composeLink(link);
    const { href } = composed ?? {};

    if (!isDefined(href) || !isDefined(declaredResolvers[link.type])) {
      return completeLink(appendAuthoredDestination(link, composed));
    }

    /**
     * Replaces the built address with the resolver's answer.
     *
     * @param answer - The resolver's address.
     * @returns The resolved link.
     */
    function completeAnswer(answer: string | undefined) {
      const answered = isDefined(answer) ? { ...composed, href: answer } : undefined;

      return completeLink(appendAuthoredDestination(link, answered));
    }

    const answer = runResolver(link, href);
    if (!(answer instanceof Promise)) return completeAnswer(answer);

    isAsynchronous = true;

    return answer.then((resolved) => completeAnswer(resolved));
  }

  /**
   * Resolves a stored link, a route declared in code, or an address into what rendering it needs.
   *
   * @param input - The stored link, route, or address.
   * @returns The resolved link, or undefined when it leads nowhere, as a promise when any resolver returns one.
   */
  function resolveLink(input: SanityLinkInput<TRoutes, TDocument>): SanityLinkResolution<TResolvers>;
  function resolveLink(input: SanityLinkInput<TRoutes, TDocument>) {
    const resolved = ((): SanityResolvedLink | undefined | Promise<SanityResolvedLink | undefined> => {
      if (!isDefined(input)) return undefined;
      if (typeof input === "string") return completeLink({ href: stegaClean(input) });
      if (isStoredLink(input)) return resolveStoredLink(input);

      if (!isDefined(stegaClean(input._type))) {
        logger.error("A link has no `_type`, so it resolves to nothing. Include `_type` in the query's projection.");

        return undefined;
      }

      return completeLink({ href: resolveRoute(input) });
    })();

    return isAsynchronous ? Promise.resolve(resolved) : resolved;
  }

  return { resolveLink, resolveRoute, routeParamsFragment, linkFragment };
}
