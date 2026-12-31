import rss from "@astrojs/rss";
import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import { settings } from "~/config/settings";
import photos from "~/data/photos.generated.json";
import { createMediaContent, MEDIA_RSS_NAMESPACE } from "~/lib/rss-media";

export function getStaticPaths() {
  return settings.site.rssEnabled ? [{ params: { feed: "rss" } }] : [];
}

type Photo = {
  path: string;
  folderPath: string;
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

function getCaptureDateKey(value: string | null): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return null;

  return `${match[1]}-${match[2]}-${match[3]}`;
}

function getRssPubDate(value: string, dateKey: string): Date {
  if (/(?:Z|[+-]\d{2}:?\d{2})$/i.test(value)) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date;
  }
  return new Date(`${dateKey}T12:00:00.000Z`);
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
  const folders = new Map<string, Photo[]>();

  for (const photo of photos as Photo[]) {
    const folderPath = photo.folderPath ?? "";
    const folderPhotos = folders.get(folderPath) ?? [];
    folderPhotos.push(photo);
    folders.set(folderPath, folderPhotos);
  }

  const selectedFolders = [...folders.entries()]
    .map(([folderPath, folderPhotos]) => {
      const sortedPhotos = [...folderPhotos].sort((a, b) => {
        const firstDate = getCaptureDateKey(a.takenAt);
        const secondDate = getCaptureDateKey(b.takenAt);

        if (firstDate && secondDate) {
          const dateOrder = secondDate.localeCompare(firstDate);
          if (dateOrder !== 0) return dateOrder;
        }

        if (firstDate) return -1;
        if (secondDate) return 1;
        return a.path.localeCompare(b.path, "ja");
      });

      const photo = sortedPhotos[0];
      return {
        folderPath,
        folderPhotos,
        photo,
        dateKey: photo ? getCaptureDateKey(photo.takenAt) : null,
      };
    })
    .sort((a, b) => {
      if (a.dateKey && b.dateKey) {
        const dateOrder = b.dateKey.localeCompare(a.dateKey);
        if (dateOrder !== 0) return dateOrder;
      }
      if (a.dateKey) return -1;
      if (b.dateKey) return 1;
      return a.folderPath.localeCompare(b.folderPath, "ja");
    })
    .slice(0, settings.site.rssLimit);

  const items = await Promise.all(selectedFolders.map(async ({
    folderPath,
    folderPhotos,
    photo,
    dateKey,
  }) => {
    const folderLabel = folderPath || "ルートフォルダ";
    const image = photo ? imageMap.get(photo.path) : null;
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
    const folderUrl = new URL(
      "/?folder=" + encodeURIComponent(folderPath).replaceAll("%2F", "/"),
      context.site,
    ).toString();
    const photoDescription = photo
      ? photo.alt.trim() || photo.title.trim() || photo.description.trim() || folderLabel + "の写真"
      : folderLabel + "の写真";
    const description = photoDescription + "（" + folderPhotos.length + "枚）";

    const content = imageUrl
      ? "<p>" + escapeHtml(description) + "</p><p><a href=\"" + folderUrl +
        "\"><img src=\"" + imageUrl + "\" alt=\"" + escapeHtml(photoDescription) +
        "\" /></a></p>"
      : "<p>" + escapeHtml(description) + "</p>";

    return {
      title: folderLabel,
      description,
      link: folderUrl,
      ...(dateKey && photo?.takenAt
        ? { pubDate: getRssPubDate(photo.takenAt, dateKey) }
        : {}),
      content,
      customData: createMediaContent(imageUrl),
    };
  }));

  return rss({
    title: settings.site.name,
    description: settings.site.description,
    site: context.site,
    items,
    xmlns: {
      media: MEDIA_RSS_NAMESPACE,
    },
    customData: "<language>" + settings.site.lang + "</language>",
  });
}
