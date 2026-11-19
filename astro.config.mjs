import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { settings } from "./src/config/settings.ts";

export default defineConfig({
  site: settings.site.url,
  integrations: [sitemap()],
});
