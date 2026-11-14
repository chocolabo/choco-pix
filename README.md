# Astro Choco Photo Gallery

Astro製の静的フォトギャラリーです。写真を追加するだけで一覧を作成でき、検索・絞り込み・拡大表示にも対応しています。

## 主な機能

- JPG / JPEG / PNG / WebP / AVIFに対応
- EXIFから撮影日時・カメラ・レンズなどを取得
- キーワード、タグ、カメラ、レンズ、撮影日で検索・絞り込み
- 撮影日時で並び替え
- PhotoSwipeによる拡大表示
- 無限スクロール、ライトモード・ダークモード
- RSSフィード・サイトマップの生成

## セットアップ

Node.js **22.23.4以上** と npm が必要です。GitHubから取得する場合は、Gitも用意してください。

~~~bash
git clone https://github.com/chocolabo/astro-choco-photo-gallery.git
cd astro-choco-photo-gallery
npm install
npm run dev
~~~

ブラウザーで `http://localhost:4321/` を開くと、開発中のギャラリーを確認できます。終了するときはターミナルで `Ctrl + C` を押します。

## 写真を追加する

写真を `src/images/` に保存します。フォルダは自由に作成できます。

~~~text
src/images/
└── 2026/
    └── 2026-11-15/
        ├── photo-01.jpg
        ├── photo-02.jpg
        └── photos.meta.json
~~~

写真情報ファイルの `photos.meta.json` は、写真情報の生成時に自動作成されます。手動で編集する場合は、写真のファイル名をキーにして次のように記入します。

~~~json
{
  "photo-01.jpg": {
    "alt": "夕暮れの海辺",
    "title": "海辺の夕景",
    "description": "海辺から撮影した夕暮れの風景です。",
    "tags": ["海", "夕景"],
    "camera": "OLYMPUS E-M10MarkIV",
    "lens": "M.ZUIKO DIGITAL 14-42mm"
  }
}
~~~

| 項目 | 内容 |
| --- | --- |
| `alt` | 画像の代替テキスト |
| `title` | 写真のタイトル |
| `description` | 写真の説明 |
| `tags` | 検索に使うタグ（配列） |
| `camera` / `lens` | カメラ名・レンズ名（任意） |

`alt`・`title`・`description`・`tags` は、この順番で記述します。不足している項目は自動で空の値が補われます。既存の値は上書きされません。

撮影日時・カメラ・レンズ・絞り値・シャッター速度・ISO感度は、写真にEXIF情報があれば自動取得します。`camera` と `lens` を手動指定した場合は、EXIFより優先されます。GPS情報は取得しません。

カメラ名・レンズ名の表記を統一したい場合は、`src/data/camera-aliases.json` と `src/data/lens-aliases.json` を編集します。

写真情報は `npm run dev`・`npm run check`・`npm run build` の実行時に自動生成されます。手動で更新する場合は `npm run photos:generate` を実行してください。`src/data/photos.generated.json` は自動生成ファイルのため、直接編集しないでください。

## 設定

サイト全体の設定は `src/config/settings.ts` で変更できます。

| 設定 | 内容 |
| --- | --- |
| `site.name` | サイト名 |
| `site.description` | サイトの説明 |
| `site.url` | 公開サイトのURL |
| `site.favicon` | ファビコンのパス |
| `site.rssEnabled` | RSSの有効・無効 |
| `site.rssLimit` | RSSに掲載する撮影日の数 |
| `home.heading.*` | トップページの見出し表示 |
| `header.menu` | ヘッダーの項目と並び順 |
| `gallery.rowHeight` | 写真一覧の行の高さ（px） |
| `gallery.gap` | 写真間の余白（px） |
| `gallery.loadBatchSize` | 初回表示枚数と追加表示枚数 |
| `gallery.eagerCount` | 優先して読み込む画像の枚数 |
| `gallery.thumbnailMaxWidth` | 一覧用画像の最大幅 |
| `gallery.lightboxMaxWidth` | 拡大表示用画像の最大幅 |
| `gallery.thumbnailQuality` / `gallery.lightboxQuality` | 画像の品質（1〜100） |

ヘッダーの項目には `rss`・`search`・`theme` を指定できます。例えば検索を先頭にする場合は `menu: ["search", "rss", "theme"]` とします。使わない項目は配列から削除します。

無限スクロールは `gallery.loadBatchSize` の枚数ずつ追加表示します。例えば20枚ずつにする場合は `loadBatchSize: 20` にします。

### ファビコン

画像ファイルを `public/` に置き、`site.favicon` にパスを指定します。

~~~ts
favicon: "/favicon.png",
~~~

SVG・PNG・ICO・JPG / JPEG・GIF・WebP・AVIFに対応しています。表示しない場合は `favicon: ""` とします。

### 公開前のURL設定

公開前に、実際のサイトURLを次の2か所に設定してください。

- `src/config/settings.ts` の `site.url`
- `astro.config.mjs` の `site`

両方に同じURLを指定します。初期値の `https://example.com` のまま公開しないでください。

## 検索・RSS

ヘッダーの検索アイコンから、キーワード・タグ・カメラ・レンズ・撮影日で絞り込めます。キーワードはURLの `q` パラメーターに保存され、共有や再読み込みができます。その他の条件はURLには保存されません。

RSSを有効にすると、`/rss.xml` で配信します。撮影日時がある写真を対象に、撮影日ごとに1枚を掲載します。

## チェック・ビルド・公開

~~~bash
npm run check
npm run build
npm run preview
~~~

`npm run build` で公開用ファイルが `dist/` に生成されます。`npm run preview` で公開前の表示を確認し、問題がなければ **distフォルダの中身** を静的サイト対応のサーバーやホスティングサービスにアップロードしてください。

## 主なファイル

| ファイル・フォルダ | 用途 |
| --- | --- |
| `src/images/` | 写真と `photos.meta.json` |
| `src/config/settings.ts` | サイト・ギャラリーの設定 |
| `src/data/camera-aliases.json` | カメラ名の表記統一 |
| `src/data/lens-aliases.json` | レンズ名の表記統一 |
| `public/` | ファビコンなどの公開ファイル |
| `src/styles/global.css` | デザイン・レイアウト |
| `src/data/photos.generated.json` | 自動生成データ（直接編集しない） |

写真を公開する前に、個人情報や公開してよい画像かを確認してください。GitHubに写真を保存する場合は、リポジトリの公開範囲にも注意してください。

## ライセンス

プロジェクト本体はMIT Licenseです。依存ライブラリ・フォントのライセンスは `THIRD_PARTY_LICENSES.md` と `public/licenses/` を確認してください。
