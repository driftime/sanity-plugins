import { isDefined } from "@repo/lib/utils";

import { writeFontCatalog } from "@/build/catalog";
import { createCatalogModule, isCatalogModule } from "@/build/module";
import { pluginName } from "@/config/defaults";

/**
 * A Vite plugin, limited to the hooks the build step uses, so the package doesn't depend on Vite's own types.
 *
 * @public
 */
export interface SanityFontVitePlugin {
  /** Name Vite reports the plugin under. */
  name: string;
  /**
   * Keeps the placeholder catalog out of Vite's pre-bundling in development, which would fix it in place, while the
   * rest of the plugin and its dependencies are pre-bundled as usual.
   *
   * @returns The configuration to merge.
   */
  config: () => { optimizeDeps: { exclude: string[] } };
  /**
   * Reads the project folder once Vite has resolved its configuration.
   *
   * @param config - Vite's resolved configuration.
   */
  configResolved: (config: { root: string }) => void;
  /**
   * Claims the module the catalog is loaded from.
   *
   * @param id - The module requested.
   * @returns The module's resolved id, or undefined when it isn't the catalog.
   */
  resolveId: (id: string) => string | undefined;
  /**
   * Generates the catalog module in place of the placeholder, and the module holding the catalog itself.
   *
   * @param id - The resolved module id.
   * @returns The module's code, or undefined when it isn't the build step's.
   */
  load: (id: string) => Promise<string | undefined>;
}

/** Module the catalog is loaded from, so it's only downloaded when a picker opens. */
const catalogDataModule = `virtual:${pluginName}/catalog-data`;

/**
 * Creates the Vite plugin that downloads the Google Fonts catalog when the Studio starts or builds.
 *
 * @returns The Vite plugin.
 * @public
 */
export function googleFonts(): SanityFontVitePlugin {
  let root = process.cwd();

  return {
    name: pluginName,
    config() {
      return { optimizeDeps: { exclude: [`${pluginName}/catalog`] } };
    },
    configResolved(config) {
      ({ root } = config);
    },
    resolveId(id) {
      return id === catalogDataModule ? `\0${id}` : undefined;
    },
    async load(id) {
      if (isCatalogModule(id)) {
        const catalog = await writeFontCatalog(root);

        return createCatalogModule(isDefined(catalog) ? catalogDataModule : undefined);
      }
      if (id !== `\0${catalogDataModule}`) return undefined;

      const catalog = await writeFontCatalog(root);

      return `export default JSON.parse(${JSON.stringify(JSON.stringify(catalog?.families ?? []))});`;
    },
  };
}

/**
 * Adds the font build step to a Vite configuration, for the `vite` option in `sanity.cli.ts` or a framework's own
 * Vite settings.
 *
 * @returns A function that extends the Vite configuration.
 * @public
 */
export function withFonts() {
  return function extendConfig<Config extends { plugins?: unknown[] }>(config: Config): Config {
    return { ...config, plugins: [...(config.plugins ?? []), googleFonts()] };
  };
}
