import { defineConfig } from "@sanity/pkg-utils";

export default defineConfig({
  dist: "dist",
  tsconfig: "tsconfig.dist.json",
  reactCompiler: true,
  // Each stays its own published file, so the build step can replace a placeholder and a site can drop `Icon`.
  deps: {
    onlyBundle: [/^@repo\//u],
    neverBundle: [
      "@driftime/sanity-plugin-icon/sets",
      "@driftime/sanity-plugin-icon/names",
      "@driftime/sanity-plugin-icon/icon",
    ],
  },
});
