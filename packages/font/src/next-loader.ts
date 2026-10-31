import type { LoaderContext } from "@/build/loader";
import { generateCatalogModule } from "@/build/loader";

/**
 * Webpack and Turbopack loader that replaces the placeholder catalog with the one the build step downloaded.
 *
 * @param this - The loader context.
 * @returns The catalog module's code.
 * @public
 */
async function fontCatalogLoader(this: LoaderContext) {
  const code = await generateCatalogModule(this.resourcePath);

  return code;
}

export default fontCatalogLoader;
