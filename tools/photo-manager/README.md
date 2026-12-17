# Photo Manager

Choco Pixの写真をブラウザで確認しながらタグ編集する、ローカル専用の管理画面です。

## 起動

リポジトリのルートで次を実行します。

```bash
npm run photos:generate
npm run manager
```

ブラウザで http://127.0.0.1:4317 を開きます。終了するときはターミナルで Ctrl+C を押してください。

ポートを変更する場合：

```bash
PHOTO_MANAGER_PORT=4320 npm run manager
```

Windows PowerShell：

```powershell
$env:PHOTO_MANAGER_PORT = "4320"
npm run manager
```

## 保存とGit

タグの保存先は、各写真フォルダの `photos.meta.json` です。保存操作はローカルファイルを更新するだけで、Gitのcommit/pushは実行しません。タグ編集が一区切りついたら、差分を確認して手動でコミット・プッシュしてください。

管理画面は `127.0.0.1` にのみバインドされ、LANやインターネットから接続できません。公開サイトのAstroページにも含まれません。

写真一覧を更新したときは、管理画面を起動する前に `npm run photos:generate` を実行してください。
