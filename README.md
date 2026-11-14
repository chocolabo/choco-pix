# Astro Choco Photo Gallery

Astroで作った、写真を一覧表示するための静的フォトギャラリーです。
写真をフォルダに追加するだけで一覧に反映でき、撮影情報の表示、検索、絞り込み、ライトボックス表示などに対応しています。

プログラミングに慣れていない方でも使い始められるように、準備から写真の追加、設定、公開までを説明します。

## 目次

- [このギャラリーでできること](#このギャラリーでできること)
- [1. はじめる前の準備](#1-はじめる前の準備)
- [2. ダウンロードと初回セットアップ](#2-ダウンロードと初回セットアップ)
- [3. 開発用ページを開く](#3-開発用ページを開く)
- [4. 写真を追加する](#4-写真を追加する)
- [5. 写真の情報を設定する](#5-写真の情報を設定する)
- [6. 設定ファイルを変更する](#6-設定ファイルを変更する)
- [7. 検索・絞り込み・無限スクロール](#7-検索絞り込み無限スクロール)
- [8. RSSフィード](#8-rssフィード)
- [9. チェックと公開用ファイルの作成](#9-チェックと公開用ファイルの作成)
- [10. よくあるトラブル](#10-よくあるトラブル)
- [フォルダ構成](#フォルダ構成)
- [ライセンス](#ライセンス)

## このギャラリーでできること

- 写真をフォルダに追加すると、ギャラリーの一覧に自動反映
- JPG、JPEG、PNG、WebP、AVIF形式の写真に対応
- EXIF情報から撮影日時、カメラ、レンズ、絞り値、シャッター速度、ISO感度を取得
- 写真ごとに代替テキスト、タイトル、説明、タグを設定
- キーワード、タグ、カメラ、レンズ、撮影日で検索・絞り込み
- 撮影日時の新しい順・古い順に並び替え
- 写真をクリックするとPhotoSwipeで拡大表示
- スクロールに合わせて写真を追加表示する無限スクロール
- ライトモード・ダークモードの切り替え
- RSSフィードとサイトマップの生成

このプロジェクトは静的サイトとしてビルドされます。公開時にNode.jsを常時起動するサーバーは必要ありません。ビルドしてできたファイルを、静的サイトを配信できるレンタルサーバーやホスティングサービスに配置して利用できます。

## 1. はじめる前の準備

事前に次のソフトウェアを用意してください。

| ソフトウェア | 用途 |
| --- | --- |
| Node.js 22.23.4以上 | ギャラリーの開発・ビルド |
| npm | ライブラリのインストールやコマンドの実行 |
| Git | GitHubからソースコードを取得する場合に使用 |
| テキストエディター | 設定ファイルや写真情報の編集。Visual Studio Codeがおすすめ |

Node.jsにはnpmが付属しています。インストール後、ターミナルで次のコマンドを実行して、利用できることを確認します。

~~~bash
node -v
npm -v
git --version
~~~

Node.jsのバージョンが22.23.4未満の場合は、対応するバージョンに更新してください。このプロジェクトではNode.jsのバージョンチェックを有効にしています。

## 2. ダウンロードと初回セットアップ

### ソースコードを取得する

Gitを使う場合は、ターミナルで次のコマンドを実行します。

~~~bash
git clone https://github.com/chocolabo/astro-choco-photo-gallery.git
cd astro-choco-photo-gallery
~~~

Gitを使わない場合は、GitHubのリポジトリページからZIPファイルをダウンロードして展開しても構いません。

### ライブラリをインストールする

プロジェクトのフォルダ内で、次のコマンドを実行します。

~~~bash
npm install
~~~

初回は必要なライブラリがダウンロードされます。インストールにはインターネット接続が必要です。

インストール後に package-lock.json が更新された場合は、その変更も保存してください。ライブラリのバージョンを記録するためのファイルです。

## 3. 開発用ページを開く

次のコマンドを実行します。

~~~bash
npm run dev
~~~

ターミナルに表示されたURLをブラウザーで開きます。通常は次のURLです。

~~~text
http://localhost:4321/
~~~

ファイルを編集すると、開発用ページにも変更が反映されます。ターミナルで Ctrl + C を押すと開発サーバーを終了できます。

開発サーバーの起動前には、写真情報の生成処理が自動的に実行されます。写真を追加したり、写真情報を編集したりした後は、必要に応じて開発サーバーを再起動してください。

## 4. 写真を追加する

### 写真を保存する場所

写真は、プロジェクト内の **src/images/** に保存します。フォルダを自由に作成して整理できます。

例えば、年や撮影日で分ける場合は次のようにします。

~~~text
src/
└── images/
    ├── 2025/
    │   ├── 2025-12-24/
    │   │   ├── photo-01.jpg
    │   │   └── photo-02.jpg
    │   └── 2025-12-30/
    │       └── photo-03.jpg
    └── 2026/
        └── 2026-01-01/
            └── photo-04.jpg
~~~

フォルダ名に決まりはありません。自分が管理しやすい名前を付けてください。画像ファイル名は、同じフォルダ内で重複しないようにします。

### 対応している画像形式

次の拡張子の画像を読み込みます。

- .jpg
- .jpeg
- .png
- .webp
- .avif

拡張子の大文字・小文字は区別しません。

### 写真を公開する前に

このギャラリーに登録した写真は、公開サイトから閲覧できる状態になります。個人情報が写った写真や、公開する予定のない写真は追加しないでください。

また、写真はソースコードと一緒にGitで管理されます。GitHubにアップロードする場合は、リポジトリ自体の公開範囲にも注意してください。

## 5. 写真の情報を設定する

### photos.meta.json とは

写真の代替テキストやタイトル、説明、タグなどを管理するファイルです。写真を保存したフォルダごとに作成されます。

写真を追加してから次のいずれかを実行すると、フォルダ内に photos.meta.json がない場合は自動作成されます。写真ごとの情報も初期状態で追加されます。

- npm run dev
- npm run check
- npm run build
- npm run photos:generate

### 記入例

例えば、同じフォルダに photo-01.jpg がある場合は、photos.meta.json に次のように記述します。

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

写真のファイル名がキーになります。ファイル名とキーを同じにしてください。

### 各項目の意味

| 項目 | 内容 |
| --- | --- |
| alt | 写真の内容を伝える代替テキスト。画像が表示されない場合や読み上げなどに使われます |
| title | 写真のタイトル |
| description | 写真についての説明 |
| tags | 検索に使うタグ。複数指定できます |
| camera | カメラ名。EXIF情報より手動指定を優先します |
| lens | レンズ名。EXIF情報より手動指定を優先します |

alt、title、descriptionは文字列で記入します。tagsは配列で記入し、複数のタグを付ける場合はカンマで区切ります。cameraとlensは必要なときだけ手動で入力してください。

alt、title、description、tagsの4項目は、必ずこの順番で並びます。camera、lensなどの追加項目は、その後ろに配置されます。

### 自動で追加される項目について

photos.meta.json がない場合や、写真を新しく追加した場合は、生成スクリプトが写真の項目を追加します。

alt、title、descriptionが未記入の場合は空文字列、tagsが未記入の場合は空配列が設定されます。既存の値や独自に追加した項目は上書きしません。項目の順番が異なる場合は、標準の4項目が先頭になるように整えます。

写真ファイルを削除・改名しても、古いメタデータは自動削除されません。ファイル名を変更した場合は、photos.meta.json 内のキーも新しいファイル名に合わせて変更してください。

### EXIF情報について

対応する写真にEXIF情報が含まれている場合、次の情報を自動で取得します。

- 撮影日時
- カメラのメーカー・機種名
- レンズ名
- 絞り値
- シャッター速度
- ISO感度

カメラやレンズの情報が写真に記録されていない場合は、photos.meta.json の camera と lens に手動で入力できます。手動入力した情報はEXIFの値より優先されます。

GPS位置情報は取得・保存しません。

### カメラ名・レンズ名の表記を統一する

同じカメラやレンズでも、写真によってEXIFの記録名が異なることがあります。その場合は、次のファイルで表示名を統一できます。

- src/data/camera-aliases.json：カメラ名の対応表
- src/data/lens-aliases.json：レンズ名の対応表

左側にEXIFや手動入力で使われる名前、右側にギャラリーで表示したい名前を指定します。

~~~json
{
  "OLYMPUS CORPORATION E-M10MarkIV": "OLYMPUS E-M10MarkIV",
  "PENTAX PENTAX K-x": "PENTAX K-x"
}
~~~

追加するときは、既存の項目の後ろにカンマを付けて記入してください。JSONの書き方が正しくないと写真情報を生成できないため、注意してください。

### 写真情報を手動で再生成する

通常は開発サーバー起動時やビルド時に自動実行されます。手動で実行したい場合は、次のコマンドを使います。

~~~bash
npm run photos:generate
~~~

生成された src/data/photos.generated.json はギャラリーが利用する自動生成ファイルです。直接編集しないでください。写真の情報を変更する場合は、写真ファイルや photos.meta.json を編集します。

## 6. 設定ファイルを変更する

ギャラリー全体の設定は **src/config/settings.ts** にまとめています。サイト名や表示枚数などを変更するときは、このファイルを編集してください。

### サイト情報

~~~ts
site: {
  name: "Choco Photo Gallery",
  description: "写真を楽しむフォトギャラリー。",
  url: "https://example.com",
  lang: "ja",
  locale: "ja_JP",
  titleSeparator: "|",
  rssEnabled: true,
  rssLimit: 5,
},
~~~

| 項目 | 内容 |
| --- | --- |
| name | サイト名。ヘッダーやページタイトルなどに使われます |
| description | サイトの説明文 |
| url | サイトのURL。公開前に実際のURLへ変更してください |
| lang | ページの言語 |
| locale | OGPなどで使用する地域・言語コード |
| titleSeparator | ページタイトルでサイト名とページ名を区切る文字 |
| rssEnabled | RSSフィードを有効にする場合はtrue、無効にする場合はfalse |
| rssLimit | RSSに掲載する撮影日の数。1日につき代表写真1枚を掲載します |

### トップページの見出し

~~~ts
home: {
  heading: {
    showEyebrow: true,
    showTitle: true,
    showDescription: true,
  },
},
~~~

それぞれ true で表示、false で非表示になります。

- showEyebrow：PHOTO COLLECTION の小さな見出し
- showTitle：トップページのタイトル
- showDescription：トップページの説明文

3つすべてをfalseにすると、トップページの見出し部分は表示されません。

### ヘッダーのメニュー

~~~ts
header: {
  menu: ["rss", "search", "theme"] as const,
},
~~~

表示するメニューと並び順を設定します。指定できる項目は次の3つです。

| 値 | 表示 |
| --- | --- |
| rss | RSSフィードへのリンク |
| search | 写真検索ボタン |
| theme | ライト・ダークモード切り替え |

例えば検索ボタンを先頭にしたい場合は、次のようにします。

~~~ts
menu: ["search", "rss", "theme"] as const,
~~~

使わない項目は配列から削除してください。RSSは、site.rssEnabledがfalseの場合は表示されません。

### 写真一覧・画像の設定

~~~ts
gallery: {
  rowHeight: 240,
  gap: 8,
  eagerCount: 12,
  loadBatchSize: 30,
  thumbnailMaxWidth: 900,
  lightboxMaxWidth: 2400,
  thumbnailQuality: 80,
  lightboxQuality: 90,
},
~~~

| 項目 | 初期値 | 内容 |
| --- | ---: | --- |
| rowHeight | 240 | 写真一覧の行の高さ（px） |
| gap | 8 | 写真と写真の間隔（px） |
| eagerCount | 12 | 最初に優先して読み込む画像の枚数 |
| loadBatchSize | 30 | 最初に表示する枚数と、スクロール時に追加する枚数 |
| thumbnailMaxWidth | 900 | 一覧用画像の最大幅（px） |
| lightboxMaxWidth | 2400 | 拡大表示用画像の最大幅（px） |
| thumbnailQuality | 80 | 一覧用WebP画像の品質 |
| lightboxQuality | 90 | 拡大表示用WebP画像の品質 |

無限スクロールで一度に表示する枚数を変えたい場合は、loadBatchSizeを変更します。

例えば20枚ずつ表示する場合は、次のようにします。

~~~ts
loadBatchSize: 20,
~~~

この値は初回表示にも、スクロール時の追加表示にも使われます。eagerCountは画像の優先読み込み枚数であり、画面に表示する枚数を決める設定ではありません。

### 公開前にサイトURLを変更する

公開する前に、次の2か所を実際のサイトURLに変更してください。両方に同じURLを設定します。

1. src/config/settings.ts の site.url
2. astro.config.mjs の site

例えば、公開URLが https://photo.example.com の場合は次のようにします。

src/config/settings.ts：

~~~ts
url: "https://photo.example.com",
~~~

astro.config.mjs：

~~~js
export default defineConfig({
  site: "https://photo.example.com",
  integrations: [sitemap()],
});
~~~

URLがexample.comのままだと、canonical URLやサイトマップ、RSSで正しいサイトURLを使えません。

### ファビコンを変更する

ブラウザーのタブなどに表示されるファビコンは、\x60src/config/settings.ts\x60 の \x60settings.site.favicon\x60 で指定します。

~~~ts
site: {
  // ...
  favicon: "/favicon.svg",
},
~~~

画像ファイルは **public/** フォルダ内に置きます。設定にはpublicフォルダからの相対URLを指定してください。

例えば、\x60public/favicon.png\x60 を使う場合は次のようにします。

~~~ts
favicon: "/favicon.png",
~~~

次の形式に対応しています。ファイルの拡張子からMIMEタイプを自動判定します。

| 形式 | 設定例 |
| --- | --- |
| SVG | \x60/favicon.svg\x60 |
| PNG | \x60/favicon.png\x60 |
| ICO | \x60/favicon.ico\x60 |
| JPG / JPEG | \x60/favicon.jpg\x60 |
| GIF | \x60/favicon.gif\x60 |
| WebP | \x60/favicon.webp\x60 |
| AVIF | \x60/favicon.avif\x60 |

ファビコンを表示しない場合は、\x60favicon\x60 を空文字列にします。

~~~ts
favicon: "",
~~~

ファイル名や保存場所を変更した場合は、設定のパスも合わせて変更してください。

## 7. 検索・絞り込み・無限スクロール

ヘッダーの虫眼鏡アイコンから検索モーダルを開けます。

検索できる項目：

- ファイル名・フォルダ名
- alt・title・description
- タグ
- カメラ名・レンズ名

タグ、カメラ、レンズ、撮影日の範囲でも絞り込めます。撮影日時の新しい順・古い順の並び替えにも対応しています。

キーワードだけはURLのqパラメーターに保存されます。例えば、キーワードが「海」の場合は次のようなURLになります。

~~~text
https://photo.example.com/?q=海
~~~

このURLを共有すると、相手も同じキーワードで検索した状態を開けます。タグやカメラなど、その他の絞り込み条件はURLには保存されません。

### 無限スクロール

写真一覧は、ページを下へスクロールすると自動で次の写真が追加表示されます。一度に追加する枚数は、設定ファイルの gallery.loadBatchSize で変更できます。

検索や絞り込みを変更すると、該当する写真の先頭から表示し直します。PhotoSwipeでは、絞り込みに一致した写真を続けて閲覧できます。

## 8. RSSフィード

RSSを有効にすると、次のURLでフィードを配信します。

~~~text
https://photo.example.com/rss.xml
~~~

RSSの設定は src/config/settings.ts の site で変更します。

- rssEnabled：trueで有効、falseで無効
- rssLimit：RSSに掲載する撮影日の数

撮影日時が取得できた写真を対象に、撮影日ごとに1枚を掲載します。撮影日時が記録されていない写真はRSSには掲載されません。

## 9. チェックと公開用ファイルの作成

### コードをチェックする

~~~bash
npm run check
~~~

TypeScriptやAstroのコードに問題がないか確認します。写真情報の生成も自動で実行されます。

### 公開用ファイルを作成する

~~~bash
npm run build
~~~

チェックに成功すると、公開用ファイルが **dist/** に生成されます。ビルド前にも写真情報の生成が自動で実行されます。

### 公開前にローカルで確認する

ビルド後に次のコマンドを実行します。

~~~bash
npm run preview
~~~

ターミナルに表示されたURLを開き、公開時に近い状態で表示を確認してください。

### サーバーへアップロードする

公開用ファイルはdistフォルダの中にあります。静的サイトを配信できるサーバーやホスティングサービスに、distの中身をアップロードしてください。

公開先の設定方法はサーバーやホスティングサービスによって異なります。独自ドメインを使う場合は、ホスティング側のドメイン設定も行ってください。

サイトマップはビルド時に生成されます。RSSを有効にしている場合はrss.xmlも生成されます。

## 10. よくあるトラブル

### npm installでエラーになる

Node.jsのバージョンを確認してください。

~~~bash
node -v
npm -v
~~~

Node.js 22.23.4以上を使用してください。古いバージョンでは依存ライブラリの条件を満たさず、インストールに失敗することがあります。

### 写真が表示されない

次の点を確認してください。

1. 写真がsrc/images/以下に保存されているか
2. 拡張子が対応形式（jpg、jpeg、png、webp、avif）か
3. ファイル名やフォルダ名の大文字・小文字が正しいか
4. npm run photos:generate を実行したか

### photos.meta.jsonのエラーが出る

JSONの書き方を確認してください。特に次の点に注意します。

- 文字列は半角のダブルクォーテーションで囲む
- 項目と項目の間はカンマで区切る
- 最後の項目の後ろにはカンマを付けない
- tagsは配列として記入する

### 変更が画面に反映されない

設定ファイルや写真情報を変更した後、開発サーバーを一度終了し、npm run dev で再起動してください。

### 公開したサイトでURLやサイトマップが正しくない

src/config/settings.ts の site.url と astro.config.mjs の site が、公開サイトのURLと一致しているか確認してください。

## フォルダ構成

主なファイルとフォルダは次のとおりです。

~~~text
astro-choco-photo-gallery/
├── public/
│   ├── favicon.svg
│   ├── robots.txt
│   └── licenses/
├── scripts/
│   └── generate-photo-data.mjs
├── src/
│   ├── components/
│   │   └── PhotoGallery.astro
│   ├── config/
│   │   └── settings.ts
│   ├── data/
│   │   ├── camera-aliases.json
│   │   ├── lens-aliases.json
│   │   └── photos.generated.json  （自動生成・Git管理対象外）
│   ├── images/                    （写真を保存する場所）
│   ├── layouts/
│   │   └── BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro
│   │   └── [feed].xml.ts
│   └── styles/
│       └── global.css
├── astro.config.mjs
├── package.json
├── package-lock.json
└── README.md
~~~

主に編集するファイル：

| ファイル・フォルダ | 用途 |
| --- | --- |
| src/images/ | 写真を保存する |
| src/images/内のphotos.meta.json | 写真ごとの情報を記入する |
| src/config/settings.ts | サイト名、表示、検索、画像などの設定 |
| src/data/camera-aliases.json | カメラ名の表記を統一する |
| src/data/lens-aliases.json | レンズ名の表記を統一する |
| public/favicon.svg | ファビコン画像 |
| src/styles/global.css | デザインや色、レイアウトの調整 |

通常の写真追加や設定変更では、PhotoGallery.astroやスクリプトを編集する必要はありません。

## ライセンス

このプロジェクト本体はMIT Licenseです。

使用しているライブラリやフォントには、それぞれ個別のライセンスがあります。詳細は THIRD_PARTY_LICENSES.md と public/licenses/ を確認してください。
