export const settings = {
  site: {
    name: "Choco Photo Gallery",
    description: "写真を楽しむフォトギャラリー。",
    url: "https://example.com",
    favicon: "/favicon.svg",
    lang: "ja",
    locale: "ja_JP",
    titleSeparator: "|",
    rssEnabled: true,
    rssLimit: 5,
  },
  home: {
    heading: {
      showEyebrow: true,
      showTitle: true,
      showDescription: true,
    },
  },
  header: {
    // Order the available header actions here, or remove items to hide them.
    menu: ["rss", "search", "theme"] as const,
  },
  gallery: {
    rowHeight: 240,
    gap: 8,
    eagerCount: 12,
    // Number of photos rendered initially and appended with each infinite-scroll batch.
    loadBatchSize: 30,
    thumbnailMaxWidth: 900,
    lightboxMaxWidth: 2400,
    thumbnailQuality: 80,
    lightboxQuality: 90,
  },
  theme: {
    default: "system" as "system" | "light" | "dark",
  },
} as const;
