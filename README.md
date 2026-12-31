# Choco Pix

Choco Pixは、Astro製の静的フォトギャラリーです。写真を追加するだけで一覧を生成し、検索・絞り込み・拡大表示ができます。

## セットアップ

Node.js 22.23.4以上とnpmが必要です。

~~~bash
git clone https://github.com/chocolabo/choco-pix.git
cd choco-pix
npm install
npm run dev
~~~

## 写真の追加

写真を `src/images/` 以下に保存します。フォルダは自由に分けられます。

対応形式：JPG / JPEG / PNG / WebP / AVIF（拡張子の大文字・小文字に対応）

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

撮影日時・カメラ・レンズ・絞り値・シャッター速度・ISO感度は、画像にEXIF情報があれば自動取得します。タイムゾーン情報のない撮影日時はカメラ側の現地時刻として保持し、ビルド環境のタイムゾーンによる変換は行いません。EXIFにタイムゾーン情報がある場合は、そのオフセットも保持します。GPS情報は取得しません。カメラ名・レンズ名の表記は `src/data/camera-aliases.json` と `src/data/lens-aliases.json` で統一できます。

写真情報は開発・チェック・ビルド時に自動生成されます。手動実行する場合：

~~~bash
npm run photos:generate
~~~

`src/data/photos.generated.json` は自動生成ファイルのため、直接編集しないでください。

## URLパラメータによる写真の絞り込み

トップページでは、URLパラメータで撮影日またはフォルダを指定して写真を絞り込めます。

撮影日を指定する例：`https://example.com/?date=2026-12-23`

フォルダを指定する例：`https://example.com/?folder=travel`

`date` は指定した日付と撮影日が一致する写真を表示します。`folder` は `src/images/` からの相対フォルダパスが一致する写真を表示します。パラメータを省略すると全写真が表示されます。

## RSS

RSSは `/rss.xml` の1本を生成します。フィード内では、画像が入っているフォルダごとに1件の項目を作成し、フォルダ内で撮影日時が最も新しい写真を代表画像として掲載します。項目のリンクを開くと、該当フォルダの写真だけが表示されます。

`site.rssLimit` はRSSに掲載するフォルダ数の上限です。

## Photo Manager

写真をブラウザで確認しながら、タグや写真情報を編集できるローカル専用の管理画面です。

リポジトリのルートで起動します。

~~~bash
npm run manager
~~~

ブラウザで http://127.0.0.1:4317 を開きます。終了するときはターミナルで `Ctrl+C` を押してください。起動時には写真情報が自動生成されます。

写真の検索・プレビュー、タグの個別編集と一括編集、Alt（代替テキスト）・タイトル・説明文の編集に対応しています。編集内容は各写真フォルダの `photos.meta.json` に保存されます。

詳しい操作方法や保存時の注意事項は [Photo Managerのドキュメント](tools/photo-manager/README.md) を参照してください。

Photo Managerは `127.0.0.1` にのみバインドされ、LANやインターネットから接続できません。公開サイトのAstroページにも含まれません。Gitのcommit/pushは自動実行されません。
## 設定

サイトやギャラリーの設定は `src/config/settings.ts` で変更します。画像の右クリック・ドラッグによる簡単な保存操作を抑制したい場合は、`security.preventImageDownload` を `true` にします（完全な保存防止ではありません）。操作UIの言語は `ui.language` で指定でき、`en`（英語）または `ja`（日本語）を選べます。初期設定は英語です。これは操作UIだけに適用され、ページ本文の言語は `site.lang` で指定します。Aboutページでは、サイト紹介（`about.site`）・プロフィール（`about.profile`）・使用機材（`about.equipment`）を個別に表示・非表示にでき、見出しや本文、プロフィール画像、カメラ・レンズの一覧も設定できます。カメラとレンズはチップラベルで表示されます。プロフィール画像は `public/` に置き、`image` にパスを指定してください。ヘッダーの各アイコンは `header.icons` でLucideのアイコン名を指定できます。About・RSS・検索・ライトモード・ダークモードのアイコンをそれぞれ変更できます。ヘッダーメニューの表示項目と順番は `header.menu` で変更できます。各項目の説明は設定ファイル内のコメントを参照してください。初期テーマは `theme.default` で `system`・`light`・`dark` から指定できます。ブラウザに保存済みのテーマ選択がある場合は、保存済みの選択が優先されます。

ファビコンは画像を `public/` に置き、`site.favicon` にパスを指定します。SVG・PNG・ICO・JPG / JPEG・GIF・WebP・AVIFに対応しています。

配布用テンプレートの初期URLは `https://example.com` です。実際のサイトとして公開する場合は、`src/config/settings.ts` の `site.url` だけを公開URLに変更してください。この値はAstroのサイトURL、サイトマップ、生成される `robots.txt` のSitemap URLに共通して使用されます。 `robots` ではクローラーへのクロール許可（`allowAll`）、Sitemap URLの記載（`includeSitemap`）、追加ディレクティブ（`customRules`）を設定できます。

## チェック・ビルド

~~~bash
npm test
npm run check
npm run build
npm run preview
~~~

ビルド結果は `dist/` に出力されます。公開時は `dist/` の中身を静的サイト対応のサーバーへ配置してください。

写真を公開する前に、個人情報や公開してよい画像かを確認してください。GitHubに写真を保存する場合は、リポジトリの公開範囲にも注意してください。

## ライセンス

プロジェクト本体はMIT Licenseです。依存ライブラリ・フォントのライセンスは `THIRD_PARTY_LICENSES.md` と `public/licenses/` を確認してください。
