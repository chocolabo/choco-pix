# Astro Choco Photo Gallery

Astroで構築する、シンプルで軽量なフォトギャラリー。

## Stack

- Astro 7 / TypeScript
- PhotoSwipe 5（MIT License）
- exifr（MIT License）
- Sharp（画像処理）
- Kosugi Maru（日本語フォント・Apache-2.0）
- Montserrat（英数字フォント・SIL OFL 1.1）
- Fontsource（ローカル配信）
- npm

## Development

```sh
npm install
npm run dev
```

写真を追加すると、起動・チェック・ビルドの前にEXIF情報と写真データが自動生成されます。手動で更新する場合は `npm run photos:generate` を実行します。

フォントはFontsourceパッケージからローカル配信します。Google Fontsなどの外部フォントサーバーへの接続は不要です。

## Build

```sh
npm run check
npm run build
npm run preview
```

## Photo management

写真は `src/images/` 以下にフォルダ分けして保存します。フォルダ名や階層は自由です。

```text
src/images/
└── 2026/
    └── 2026-11-14/
        ├── photo-01.jpg
        ├── photo-02.jpg
        └── photos.meta.json
```

各フォルダの `photos.meta.json` には、ファイル名をキーにして写真ごとの情報を記述します。ファイルがない場合や新しい写真を追加した場合は、生成スクリプトが項目を補います。各写真の `alt`・`title`・`description`・`tags` が未記載の場合も、それぞれ空文字列または空配列で自動追加します。既存の値や独自項目は上書きせず、写真がなくなった後のメタデータも自動削除しません。

```json
{
  "photo-01.jpg": {
    "alt": "夕暮れの海辺",
    "title": "夕暮れ",
    "description": "海辺で撮影した夕景。",
    "tags": ["海", "夕景"],
    "camera": "OLYMPUS E-M10MarkIV",
    "lens": "smc PENTAX-M 135mm F3.5"
  }
}
```

EXIFから撮影日時・メーカー・カメラ・レンズ・絞り値・シャッター速度・ISO感度を取得します。WebPはSharpでEXIFチャンクを取り出して必要なTIFFタグを読み取り、その他の対応形式はexifrで読み取ります。GPS位置情報は取得・保存しません。カメラやレンズ名がEXIFに記録されていない場合は、`photos.meta.json` の `camera` と `lens` で個別に指定できます。手動指定がある場合はEXIFの値より優先します。

カメラ名とレンズ名の表記揺れは、`src/data/camera-aliases.json` と `src/data/lens-aliases.json` で統一できます。キーにEXIFや `photos.meta.json` に記録される名前、値に表示したい名前を指定します。写真データの生成時に、WebPを含むすべての対応画像へ適用されます。手動指定の `camera` と `lens` も同じ対応表で変換されます。

生成された `src/data/photos.generated.json` は自動生成ファイルで、Git管理対象外です。直接編集せず、写真と `photos.meta.json` を編集してください。


## Fonts

日本語にはKosugi Maru、英数字にはMontserratを使用します。フォントファイルはFontsourceのnpmパッケージに含まれ、Astro/Viteのビルド時にサイト内アセットとして出力されます。通常の閲覧時にGoogle Fontsなどの外部フォントサーバーへ接続する必要はありません。

- Kosugi Maru: `@fontsource/kosugi-maru`（weight 400、Apache-2.0）
- Montserrat: `@fontsource-variable/montserrat`（variable weight 100–900、SIL OFL 1.1）

ライセンス原文は `public/licenses/` に配置し、公開サイトからも確認できるようにしています。CSSのフォント指定は `src/styles/global.css` の `:root` にあります。

## Search and filters

The current photo count and filtered result count are displayed in the header. The count is shown only on the photo gallery page.

Open the search modal from the header search icon. The gallery supports keyword search across file names, titles, descriptions, tags, camera names, and lens names, plus filters for tag, camera, lens, and shooting-date range. Filtering runs immediately in the browser and updates the PhotoSwipe slide list to include only matching photos. Search conditions remain active when the modal is closed. Only the keyword is stored in the `q` URL parameter (for example, `/?q=猫`): it is restored when the page is reloaded or the URL is shared, and the parameter is removed when the keyword is cleared. Tag, camera, lens, shooting-date, and sort conditions remain local to the current page and are not added to the URL. The same modal also lets you sort photos by shooting date, either newest first or oldest first. Photos without shooting-date metadata appear last in either sort order. The gallery uses infinite scrolling: `settings.gallery.loadBatchSize` in `src/config/settings.ts` controls both the number of photos shown initially and the number added each time the page is scrolled near the bottom. The default is 30 photos per batch. The `eagerCount` setting controls how many of the initially shown images are loaded eagerly; images beyond that number use lazy loading.

## RSS feed

RSS配信は `src/config/settings.ts` の `settings.site.rssEnabled` で切り替えます。配信する場合は `true`、停止する場合は `false` に設定してください。無効時はヘッダーのRSSアイコンとRSS自動検出リンクを表示せず、ビルド時に `/rss.xml` も生成しません。

RSS配信が有効な場合、撮影日時が記録されている写真を対象に、撮影日ごとに1枚を代表写真として選び、最新の撮影日から `settings.site.rssLimit` 件を掲載します。各項目には撮影日、代替テキストまたは説明文、画像を含めます。

公開前に `src/config/settings.ts` と `astro.config.mjs` のサイトURLを実際の公開URLへ変更してください。現在は `https://example.com` が設定されています。

## Header menu

ヘッダーに表示する操作アイコンと順番は `src/config/settings.ts` の `settings.header.menu` で設定します。

```ts
header: {
  menu: ["rss", "search", "theme"] as const,
},
```

利用できる項目は `rss`（RSSフィード）、`search`（写真検索）、`theme`（テーマ切り替え）です。配列から項目を削除すると非表示になり、配列の順番を変更するとヘッダーでの表示順も変わります。RSSアイコンは `settings.site.rssEnabled` が `true` の場合に限り表示されます。

## Top page heading

トップページ上部の紹介エリアは、`src/config/settings.ts` の `settings.home.heading` で各要素の表示・非表示を個別に切り替えられます。

```ts
home: {
  heading: {
    showEyebrow: true,     // 「PHOTO COLLECTION」
    showTitle: true,       // メイン見出し
    showDescription: true, // 説明文
  },
},
```

表示したい項目は `true`、非表示にしたい項目は `false` にします。3項目すべてを `false` にすると、紹介エリア全体が表示されません。

## Configuration

サイト情報とギャラリー表示設定は `src/config/settings.ts` にまとめています。

## License

本プロジェクトはMIT Licenseです。依存パッケージのライセンスは [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md) を参照してください。
