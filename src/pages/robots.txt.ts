import { settings } from "~/config/settings";

export function GET() {
  const rules = [
    "User-agent: *",
    settings.robots.allowAll ? "Allow: /" : "Disallow: /",
    ...settings.robots.customRules,
  ];

  if (settings.robots.includeSitemap) {
    const sitemapUrl = new URL("/sitemap-index.xml", settings.site.url).toString();
    rules.push(`Sitemap: ${sitemapUrl}`);
  }

  return new Response(rules.join("\n") + "\n", {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
