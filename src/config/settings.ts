export const settings = {
  site: { name: "Choco Photo Gallery", description: "写真を楽しむフォトギャラリー。", url: "https://example.com", lang: "ja", locale: "ja_JP", titleSeparator: "|" },
  gallery: { rowHeight: 240, gap: 8, eagerCount: 12 },
  theme: { default: "system" as "system" | "light" | "dark" },
} as const;
