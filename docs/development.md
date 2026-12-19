# 開発時の手順

このテンプレートは、初めて使う人が名前と自己紹介だけでサイトを確認できることを優先します。変更前に [構成](architecture.md) と対象のファイルを確認してください。

## 編集の範囲

- 開発中のプロジェクト内で作業します。別の保管庫、既存のサイト、端末全体の設定に変更を加えません。
- 配布用の初期データは架空のものにします。個人の原稿、写真、識別子、認証情報、検証用ファイル、解析先、ローカルの絶対パスを取り込まないでください。
- 個人利用中のコピーでは編集済みの原稿を保護します。構造を変えるときは既存データの移行とテストも用意します。
- プレビュー、公開、CV は分離します。下書き、CV の連絡先、プラグイン設定が送信対象に入らないことを確認します。外部公開やリモートへの送信は依頼された範囲で行います。
- 導入に新しい必須ソフトを足す前に、標準機能だけで使う場合への影響を確認します。手順の変更は docs に反映し、[AGENTS.md](../AGENTS.md) は索引に保ちます。

## 動作確認

プロジェクト直下で行います。最初は `npm ci`、続いて `npm run setup` を実行します。プラグインや操作ガイドの更新は `npm run website:install` の後、保管庫を開き直して確認します。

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

個人用の変更を加える前のテンプレートで、`git ls-files` と `git diff --check` を確認します。配布する変更をコミットしてから実行します。

```sh
mkdir -p dist
git archive --format=zip --prefix=obsidian-website-template/ -o dist/obsidian-website-template.zip HEAD
```

ZIP を別の場所に展開し、Setup.command、最小構成の Preview、サンプル記事と画像を入れた Export を確認します。`git archive` には追跡中のファイルが入るため、個人用に使っているプロジェクトをそのまま配布しないでください。
