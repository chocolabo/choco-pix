import { settings } from "~/config/settings";

export function GET() {
  const sitemapUrl = new URL("/sitemap-index.xml", settings.site.url).toString();
  const content = [
    "User-agent: *",
    "Allow: /",
    `Sitemap: ${sitemapUrl}`,
    "",
  ].join("\\n");

  return new Response(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
