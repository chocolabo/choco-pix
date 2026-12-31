import type { Settings } from "./settings.types";

export const settings: Settings = {
  site: {
    // サイト名
    name: "Choco Pix",
    // サイトの説明文
    description: "写真を楽しむフォトギャラリー。",
    // 公開サイトのURL（Astroのsite設定とrobots.txtのSitemap URLにも使用）
    url: "https://example.com",
    // public/内のファビコン画像。SVG・PNG・ICO・JPG・GIF・WebP・AVIFに対応。空文字列で非表示
    favicon: "/favicon.svg",
    // ページの言語
    lang: "ja",
    // OGPなどで使用するロケール
    locale: "ja_JP",
    // ページタイトルのサイト名とページ名の区切り文字
    titleSeparator: "|",
    // RSSフィードを有効にするか
    rssEnabled: true,
    // RSSに掲載するフォルダ数（1フォルダにつき1件）
    rssLimit: 5,
  },
  ui: {
    // 操作UIの言語（en・ja）
    language: "en",
  },
  about: {
    // Aboutページとヘッダーメニューのリンクを表示するか
    enabled: true,
    // ヘッダーメニューに表示する名称
    menuLabel: "About",
    // ページ上部の小見出し
    eyebrow: "ABOUT",
    // ページタイトル
    title: "About",
    // ページの説明文（検索エンジン・SNS向け）
    description: "サイトについて、運営者プロフィール、使用機材をご紹介します。",
    // サイトについて
    site: {
      // セクションを表示するか
      enabled: true,
      // セクション見出し
      title: "このサイトについて",
      // 説明文。改行はそのまま表示
      description: "写真を楽しむフォトギャラリーです。",
    },
    // 運営者プロフィール
    profile: {
      // セクションを表示するか
      enabled: true,
      // セクション見出し
      title: "プロフィール",
      // 名前
      name: "",
      // 肩書き・補足（任意）
      role: "",
      // public/内のプロフィール画像パス。空文字列で画像を非表示
      image: "",
      // プロフィール画像の代替テキスト
      imageAlt: "プロフィール画像",
      // 自己紹介文。改行はそのまま表示
      description: "",
    },
    // 使用機材
    equipment: {
      // セクションを表示するか
      enabled: true,
      // セクション見出し
      title: "使用機材",
      // カメラ（チップラベルで表示）
      cameras: [],
      // レンズ（チップラベルで表示）
      lenses: [],
    },
  },
  home: {
    // トップページの各見出し要素を表示するか
    heading: {
      showEyebrow: true,
      showTitle: true,
      showDescription: true,
    },
  },
  header: {
    // ヘッダー項目の表示順。about・rss・search・themeを指定し、不要な項目は削除
    menu: ["about", "rss", "search", "theme"],
    // ヘッダーに表示するLucideアイコン名。Lucideのkebab-case名を指定
    icons: {
      about: "user-round",
      rss: "rss",
      search: "search",
      themeLight: "sun",
      themeDark: "moon",
    },
  },
  gallery: {
    // 写真一覧の行の高さ（px）
    rowHeight: 240,
    // 写真間の余白（px）
    gap: 8,
    // 優先して読み込む画像の枚数
    eagerCount: 12,
    // 初回表示枚数と無限スクロールで一度に追加する枚数
    loadBatchSize: 30,
    // 一覧用画像の最大幅（px）
    thumbnailMaxWidth: 900,
    // 拡大表示用画像の最大幅（px）
    lightboxMaxWidth: 2400,
    // 一覧用WebP画像の品質（1〜100）
    thumbnailQuality: 80,
    // 拡大表示用WebP画像の品質（1〜100）
    lightboxQuality: 90,
    // photos.meta.jsonに存在する、実際の画像がないファイル名のメタデータを削除するか（falseの場合は警告のみ）
    deleteMissingMetadata: false,
    // 拡大表示時のキャプションに各情報を表示するか
    lightboxCaption: {
      // 写真の代替テキスト
      showAlt: false,
      // 写真のタイトル
      showTitle: true,
      // 写真の説明文
      showDescription: true,
      // 写真のタグ
      showTags: false,
      // EXIF情報全体を表示するか
      showExif: true,
      // 撮影日時を表示するか
      showExifDate: true,
      // 撮影日時の表記。"locale" はUI言語に合わせる。任意の形式では YYYY=年、MM=月、DD=日、HH=時、mm=分、ss=秒
      dateTimeFormat: "locale",
      // カメラを表示するか
      showExifCamera: true,
      // レンズを表示するか
      showExifLens: true,
      // 絞り値を表示するか
      showExifAperture: true,
      // シャッター速度を表示するか
      showExifShutterSpeed: true,
      // ISO感度を表示するか
      showExifIso: true,
    },
  },
  security: {
    // 画像の右クリック・ドラッグによる簡単な保存操作を抑制する（完全な保存防止ではありません）
    preventImageDownload: true,
  },
  robots: {
    // すべてのクローラーにサイト全体のクロールを許可する（falseの場合はDisallow: /）
    allowAll: true,
    // SitemapのURLをrobots.txtに記載するか
    includeSitemap: true,
    // 追加のrobots.txtディレクティブ（例: "User-agent: Googlebot", "Disallow: /private/"）
    customRules: [],
  },
  theme: {
    // 初期テーマ（system・light・dark）
    default: "system",
  },
};
