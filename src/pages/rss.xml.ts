import rss from "@astrojs/rss";
import type { ImageMetadata } from "astro";
import { settings } from "~/config/settings";
import photos from "~/data/photos.generated.json";

type Photo = {
  takenAt: string | null;
  alt: string;
  title: string;
  description: string;
  path: string;
};

type ImageModule = {
  default: ImageMetadata;
};

const imageModules = import.meta.glob("/src/images/**/*.{jpg,jpeg,png,webp,avif}", {
  eager: true,
}) as Record<string, ImageModule>;

const imageMap = new Map<string, ImageMetadata>();

for (const [modulePath, module] of Object.entries(imageModules)) {
  const prefix = "/src/images/";
  if (modulePath.startsWith(prefix)) {
    imageMap.set(modulePath.slice(prefix.length), module.default);
  }
}

function toYMD(takenAt: string | null) {
  if (!takenAt) return null;

  const date = new Date(takenAt);
  if (Number.isNaN(date.getTime())) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}${month}${day}`;
}

function formatDate(ymd: string) {
  return `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function GET(context: { site: URL }) {
  const seen = new Set<string>();

  const items = (photos as Photo[])
    .map((photo) => {
      const ymd = toYMD(photo.takenAt);
      if (!ymd) return null;
      return { ymd, photo };
    })
    .filter((item): item is { ymd: string; photo: Photo } => item !== null)
    .filter(({ ymd }) => {
      if (seen.has(ymd)) return false;
      seen.add(ymd);
      return true;
    })
    .sort((a, b) => b.ymd.localeCompare(a.ymd))
    .slice(0, settings.site.rssLimit)
    .map(({ ymd, photo }) => {
      const formattedDate = formatDate(ymd);
      const link = new URL(`/?q=${ymd}`, context.site).toString();
      const image = imageMap.get(photo.path);
      const imageUrl = image ? new URL(image.src, context.site).toString() : null;
      const description = photo.description || photo.alt || `${formattedDate}に撮影した写真`;
      const title = photo.title || formattedDate;
      const imageAlt = photo.alt || title;

      return {
        title: formattedDate,
        description,
        link,
        pubDate: new Date(photo.takenAt ?? formattedDate),
        content: imageUrl
          ? `<p>${escapeHtml(description)}</p><p><a href="${link}"><img src="${imageUrl}" alt="${escapeHtml(imageAlt)}" /></a></p>`
          : `<p>${escapeHtml(description)}</p>`,
      };
    });

  return rss({
    title: settings.site.name,
    description: settings.site.description,
    site: context.site,
    items,
  });
}
