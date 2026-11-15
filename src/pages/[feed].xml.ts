import rss from "@astrojs/rss";
import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import { settings } from "~/config/settings";
import photos from "~/data/photos.generated.json";

export function getStaticPaths() {
  return settings.site.rssEnabled ? [{ params: { feed: "rss" } }] : [];
}

type Photo = {
  path: string;
  takenAt: string | null;
  alt: string;
  title: string;
  description: string;
};

type ImageModule = {
  default: ImageMetadata;
};

const imageModules = import.meta.glob<ImageModule>(
  "/src/images/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}",
  { eager: true },
);

const imageMap = new Map<string, ImageMetadata>();
for (const [modulePath, module] of Object.entries(imageModules)) {
  const prefix = "/src/images/";
  if (modulePath.startsWith(prefix)) {
    imageMap.set(modulePath.slice(prefix.length), module.default);
  }
}

function getLocalDateKey(value: string | null): string | null {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function GET(context: { site: URL }) {
  const seenDates = new Set<string>();

  const selectedPhotos = (photos as Photo[])
    .map((photo) => {
      const dateKey = getLocalDateKey(photo.takenAt);
      if (!dateKey) return null;
      return { dateKey, photo };
    })
    .filter((item): item is { dateKey: string; photo: Photo } => item !== null)
    .filter(({ dateKey }) => {
      if (seenDates.has(dateKey)) return false;
      seenDates.add(dateKey);
      return true;
    })
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey))
    .slice(0, settings.site.rssLimit);

  const items = await Promise.all(selectedPhotos.map(async ({ dateKey, photo }) => {
    const image = imageMap.get(photo.path);
    const optimizedImage = image
      ? await getImage({
          src: image,
          width: Math.min(image.width, settings.gallery.thumbnailMaxWidth),
          format: "webp",
          quality: settings.gallery.thumbnailQuality,
        })
      : null;
    const imageUrl = optimizedImage
      ? new URL(optimizedImage.src, context.site).toString()
      : null;
    const photoUrl = imageUrl ?? new URL("/", context.site).toString();
    const displayDate = dateKey.replaceAll("-", "/");
    const description =
      photo.alt.trim() ||
      photo.title.trim() ||
      photo.description.trim() ||
      `${displayDate}に撮影した写真`;

    const content = imageUrl
      ? `<p>${escapeHtml(description)}</p><p><a href="${photoUrl}"><img src="${imageUrl}" alt="${escapeHtml(description)}" /></a></p>`
      : `<p>${escapeHtml(description)}</p>`;

    return {
      title: displayDate,
      description,
      link: photoUrl,
      pubDate: new Date(`${dateKey}T12:00:00`),
      content,
    };
  }));

  return rss({
    title: settings.site.name,
    description: settings.site.description,
    site: context.site,
    items,
    customData: `<language>${settings.site.lang}</language>`,
  });
}
