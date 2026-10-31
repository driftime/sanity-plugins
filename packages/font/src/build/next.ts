import path from "node:path";
import { fileURLToPath } from "node:url";

import { writeFontCatalog } from "@/build/catalog";
import { catalogModulePath, isCatalogModule } from "@/build/module";

/** A webpack rule, limited to what the build step adds. */
interface WebpackRule {
  /** Matches the placeholder catalog. */
  test: (resource: string) => boolean;
  /** The loader that replaces it. */
  use: { loader: string }[];
}

/**
 * The parts of a webpack configuration the build step extends.
 *
 * @public
 */
export interface SanityFontWebpackConfig {
  /** Module settings, whose rules the build step adds to. */
  module?: { rules?: unknown[] };
}

/**
 * The parts of a Next.js configuration the build step extends, so the package doesn't depend on Next.js's own types.
 *
 * @public
 */
export interface SanityFontNextConfig {
  /** Turbopack settings, whose rules the build step adds to. */
  turbopack?: { rules?: Record<string, unknown> };
  /** Customises webpack, for projects that build with it instead of Turbopack. */
  webpack?: SanityFontWebpackCustomizer | null;
}

/**
 * Customises webpack, as Next.js's `webpack` option does. The context is typed `never` because the build step only
 * passes Next.js's own context through, so any context type a project's function declares is accepted.
 *
 * @public
 */
export type SanityFontWebpackCustomizer = (config: SanityFontWebpackConfig, context: never) => SanityFontWebpackConfig;

/** Path of the loader, published next to this file. */
const loaderPath = fileURLToPath(new URL("next-loader.js", import.meta.url));

/**
 * Adds the font build step to a Next.js configuration, for Studios embedded in a Next.js app. It works with both
 * Turbopack and webpack.
 *
 * @returns A function that extends the Next.js configuration into an async configuration function, which downloads the
 *   catalog before Next.js starts building.
 * @public
 */
export function withFonts() {
  const loader = { loader: loaderPath };
  const placeholder = path.basename(path.dirname(path.dirname(catalogModulePath)));

  return function extendConfig<Config extends SanityFontNextConfig>(config: Config) {
    const { turbopack, webpack } = config;
    const extendedConfig: Config = {
      ...config,
      turbopack: {
        ...turbopack,
        rules: { ...turbopack?.rules, [`**/${placeholder}/dist/catalog.js`]: { loaders: [loader], as: "*.js" } },
      },
      webpack(webpackConfig: SanityFontWebpackConfig, context: never) {
        const resolved = webpack?.(webpackConfig, context) ?? webpackConfig;
        const rule: WebpackRule = { test: isCatalogModule, use: [loader] };

        return { ...resolved, module: { ...resolved.module, rules: [...(resolved.module?.rules ?? []), rule] } };
      },
    };

    // Turbopack never finds a file that wasn't there when the build started, even with a cache from an earlier build.
    return async (phase: string) => {
      // `next start` also loads the configuration, where `node_modules` may be read-only and nothing is bundled.
      if (phase === "phase-development-server" || phase === "phase-production-build") {
        await writeFontCatalog(process.cwd());
      }

      return extendedConfig;
    };
  };
}
