# Astro Choco Photo Gallery

Astro製の静的フォトギャラリーです。写真を追加するだけで一覧を生成し、検索・絞り込み・拡大表示ができます。

## セットアップ

Node.js 22.23.4以上とnpmが必要です。

~~~bash
git clone https://github.com/chocolabo/astro-choco-photo-gallery.git
cd astro-choco-photo-gallery
npm install
npm run dev
~~~

## 写真の追加

写真を `src/images/` 以下に保存します。フォルダは自由に分けられます。

対応形式：JPG / JPEG / PNG / WebP / AVIF

各フォルダの `photos.meta.json` で写真ごとの情報を管理します。ファイルがない場合や写真を追加した場合は、写真情報の生成時に自動作成・補完されます。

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

`alt`・`title`・`description`・`tags` は上記の順番で記述します。不足項目は空の値で補完され、既存の値や独自項目は保持されます。`camera` と `lens` は任意で、EXIF情報より優先されます。

撮影日時・カメラ・レンズ・絞り値・シャッター速度・ISO感度は、画像にEXIF情報があれば自動取得します。GPS情報は取得しません。カメラ名・レンズ名の表記は `src/data/camera-aliases.json` と `src/data/lens-aliases.json` で統一できます。

写真情報は開発・チェック・ビルド時に自動生成されます。手動実行する場合：

~~~bash
npm run photos:generate
~~~

`src/data/photos.generated.json` は自動生成ファイルのため、直接編集しないでください。

## 設定

サイトやギャラリーの設定は `src/config/settings.ts` で変更します。Aboutページでは、サイト紹介（`about.site`）・プロフィール（`about.profile`）・使用機材（`about.equipment`）を個別に表示・非表示にでき、見出しや本文、プロフィール画像、カメラ・レンズの一覧も設定できます。カメラとレンズはチップラベルで表示されます。プロフィール画像は `public/` に置き、`image` にパスを指定してください。ヘッダーのAboutアイコンは `about.icon` でLucideのアイコン名（例：`book-user`、`info`、`user-round`、`camera`）を指定できます。ヘッダーメニューの表示項目と順番は `header.menu` で変更できます。各項目の説明は設定ファイル内のコメントを参照してください。

ファビコンは画像を `public/` に置き、`site.favicon` にパスを指定します。SVG・PNG・ICO・JPG / JPEG・GIF・WebP・AVIFに対応しています。

公開前に、`src/config/settings.ts` の `site.url` と `astro.config.mjs` の `site` を、公開するサイトのURLに変更してください。

## チェック・ビルド

~~~bash
npm run check
npm run build
npm run preview
~~~

ビルド結果は `dist/` に出力されます。公開時は `dist/` の中身を静的サイト対応のサーバーへ配置してください。

写真を公開する前に、個人情報や公開してよい画像かを確認してください。GitHubに写真を保存する場合は、リポジトリの公開範囲にも注意してください。

## ライセンス

プロジェクト本体はMIT Licenseです。依存ライブラリ・フォントのライセンスは `THIRD_PARTY_LICENSES.md` と `public/licenses/` を確認してください。
