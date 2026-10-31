import { withFonts } from "@driftime/sanity-plugin-font/vite";
import { withIcons } from "@driftime/sanity-plugin-icon/vite";
import { defineCliConfig } from "sanity/cli";

import { dataset, projectId } from "@/environment";

export default defineCliConfig({
  api: {
    projectId,
    dataset,
  },
  vite: (config) => withFonts()(withIcons()({ ...config, resolve: { ...config.resolve, tsconfigPaths: true } })),
});
