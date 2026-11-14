# Astro Choco Photo Gallery

Astroで構築する、シンプルで軽量なフォトギャラリー。

## Stack

- Astro 7 / TypeScript
- PhotoSwipe 5（MIT License）
- Sharp（画像処理）
- npm

## Development

```sh
npm install
npm run dev
```

## Build

```sh
npm run check
npm run build
npm run preview
```

## Configuration

サイト情報とギャラリー設定は `src/config/settings.ts` にまとめています。

## Photos

写真管理機能は次の工程で追加します。現時点のトップページはレイアウト確認用の仮データを参照しています。

## License

本プロジェクトはMIT Licenseです。依存パッケージのライセンスは [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md) を参照してください。
