/**
 * Creates Media RSS metadata for an item's primary image.
 * The URL is escaped because Astro RSS treats item customData as XML.
 */
export const MEDIA_RSS_NAMESPACE = "http://search.yahoo.com/mrss/";

export function createMediaContent(url: string | null): string | undefined {
  const normalizedUrl = url?.trim();
  if (!normalizedUrl) return undefined;

  const escapedUrl = normalizedUrl
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

  return `<media:content url="${escapedUrl}" medium="image" />`;
}
