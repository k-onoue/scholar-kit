# 開発時の手順

編集前に [エージェントへの指示](agent-instructions.md) と [構成](architecture.md) を確認してください。

## 動作確認

プロジェクト直下で行います。最初は `npm ci`、続いて `npm run setup` を実行します。プラグイン本体の更新は `npm run website:install` の後、保管庫を開き直して確認します。

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発用プレビュー。原稿変更後は再起動して反映 |
| `npm test` | 原稿、画像変換、下書きの除外、ローカルの Git 送信テスト |
| `npm run check` | Svelte と型の検査 |
| `npm run build` → `npm run verify:public` | 配信用ファイルを作り、許可したパスと記事を検査 |
| `npm run test:browser` | ビルド後に Chrome でモバイル幅、デスクトップ幅、両テーマ、記事を確認 |
| `uv run python -m unittest discover -s cv/scripts` | CV を変更した場合に実行 |

`npm run website:check` は同期予定を表示します。`npm run website:sync` は原本の YAML と BibTeX の整形を伴う開発用のコマンドです。CV を設定しているときは PDF の生成環境も使います。

## 配布用 ZIP

ZIP には [LICENSE](../../LICENSE) と [NOTICE](../../NOTICE) を同梱します。サイトを書き出すと `LICENSE.txt` と `NOTICE.txt` が生成され、Vite が同梱したライブラリのライセンスを `THIRD-PARTY-NOTICES.txt` にまとめます。

個人用の変更を加える前のテンプレートで、`git ls-files` と `git diff --check` を確認します。配布する変更をコミットしてから実行します。

```sh
mkdir -p dist
git archive --format=zip --prefix=obsidian-website-template/ -o dist/obsidian-website-template.zip HEAD
```

ZIP を別の場所に展開し、Setup.command、最小構成の Preview、サンプル記事と画像を入れた Export を確認します。`git archive` には追跡中のファイルが入るため、個人用に使っているプロジェクトをそのまま配布しないでください。
