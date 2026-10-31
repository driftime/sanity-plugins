import { defineConfig } from "@sanity/pkg-utils";

export default defineConfig({
  dist: "dist",
  tsconfig: "tsconfig.dist.json",
  reactCompiler: true,
  // Each stays its own published file, so the build step can replace a placeholder and a site can drop FontStyles.
  deps: {
    onlyBundle: [/^@repo\//u],
    neverBundle: [
      "@driftime/sanity-plugin-font/catalog",
      "@driftime/sanity-plugin-font/names",
      "@driftime/sanity-plugin-font/font-styles",
    ],
  },
});
