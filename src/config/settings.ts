export const settings = {
  site: {
    name: "Choco Photo Gallery",
    description: "写真を楽しむフォトギャラリー。",
    url: "https://example.com",
    lang: "ja",
    locale: "ja_JP",
    titleSeparator: "|",
  },
  gallery: {
    /** 1行の写真の高さの目安（px） */
    rowHeight: 240,
    /** 写真間の余白（px） */
    gap: 8,
    /** 初期表示で eager load する枚数 */
    eagerCount: 12,
  },
  theme: {
    default: "system" as "system" | "light" | "dark",
  },
} as const;
