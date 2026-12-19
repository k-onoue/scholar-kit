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

## Git からの導入確認

テンプレートの変更をコミットしたら、別の場所に `git clone` したコピーで [セットアップ](installation.md) を試します。最小構成の Preview、経歴・記事・写真を含めた Export、CV 専用の情報が配信先に入っていないことを確認します。

リポジトリには [LICENSE](../../LICENSE) と [NOTICE](../../NOTICE) を含めます。サイトを書き出すと `LICENSE.txt` と `NOTICE.txt` が生成され、Vite が同梱したライブラリのライセンスを `THIRD-PARTY-NOTICES.txt` にまとめます。公開先には生成したサイトだけを送信します。
