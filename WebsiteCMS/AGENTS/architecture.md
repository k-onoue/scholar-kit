# ScholarKit の構成

[[Admin|Admin に戻る]]　·　[[AGENTS/agent-instructions|エージェントへの指示]]　·　[[AGENTS/guide|操作ガイド]]

ScholarKit はサイト全体のテンプレート名です。原稿と管理画面は、Obsidian の保管庫 [WebsiteCMS](../) にあります。Obsidian はこのフォルダだけを開きます。開発時はプロジェクト全体を開きます。

文書の原本は `WebsiteCMS/AGENTS/` にあります。Obsidian の閲覧モードでは、WebsiteCMS プラグインが保管庫外のソースファイルへのリンクを Finder で表示し、PDF は直接開きます。

```mermaid
flowchart TD
    A["WebsiteCMS / Admin"] --> B["Profile.yaml・Articles・Photos・publications.bib・favicon.png"]
    B --> C["公開指定と入力内容を確認"]
    C --> D["プレビュー用の一時サイト"]
    C --> E["公開用に再生成"]
    D --> F["Preview / Preview Post"]
    E --> G["Export / publish"]
    G --> H{"送信先とファイルを確認"}
    H -->|承認| I["専用の GitHub Pages"]
    H -->|キャンセル| J["手元に保存"]
    B --> K["任意の CV 生成"]
    K --> L["手元の PDF"]
```

| 場所 | 役割 |
| --- | --- |
| [WebsiteCMS/AGENTS](agent-instructions.md) | 操作ガイド、設計、エージェントへの指示。公開ファイルには含めない |
| [WebsiteCMS/Admin.md](../Admin.md) | 管理ノート。ボタンは専用プラグイン、チェックボックスは Bases が表示する |
| [WebsiteCMS/Profile.yaml](../Profile.yaml) | 名前と自己紹介、News、Links、CV、Softwares。職歴・学歴・受賞歴・研究助成は行ごとにホームへの掲載を指定 |
| [WebsiteCMS/Articles](../Articles/) | 記事の Markdown と `images/記事ファイル名/` に置く画像 |
| [WebsiteCMS/Photos](../Photos/)・[publications.bib](../publications.bib) | ホーム用の写真と業績。全件が掲載対象 |
| [config/site.yaml](../../config/site.yaml) | 公開 URL、時計、著作権表示の年、解析の設定 |
| [cms/plugin](../../cms/plugin/) | Obsidian のボタン、入力画面、プレビュー。Node.js 側の入口は `obsidian.mjs` |
| [cms/sync](../../cms/sync/)・[cms/images](../../cms/images/) | 入力の検査、掲載データの選別、画像処理、プレビューと書き出し |
| [site/src](../../site/src/) | SvelteKit の画面、記事の描画、デザイン |
| [cms/publish](../../cms/publish/) | 送信ファイルと公開先の確認、Git での送信 |
| [cv](../../cv/) | 任意の PDF 生成。サイト単体のビルドには TeX や Python が不要 |
| [examples](../../examples/) | 架空のデータを使った記入例。自動的には読み込まれない |

## 編集から表示まで

Admin のボタンを押すと、専用プラグインが `cms/plugin/obsidian.mjs` に操作を渡します。投稿の本文と公開用の項目を選び出し、SvelteKit が HTML に変換します。項目が空なら、そのセクションとナビゲーションを省きます。記事の URL は `/blog/slug/` です。

Preview は一時フォルダにサイトを作り、同じパソコンでだけ見られるようにします。Preview Post で対象の下書きを含められます。Export と Publish は毎回、公開対象を選び直します。Publish はさらにファイル一覧と内容が確認時と同じか検査してから、一時的な Git リポジトリで送信します。

## 再生成されるもの

`WebsiteCMS/.obsidian/plugins/website-tools/` はプラグインのコピーです。実装は `cms/plugin/` で編集します。`site/content/`、`site/static/blog/`、生成したアイコン、`publish/` は書き出し先です。ここに原稿や保管用のデータを置かないでください。
