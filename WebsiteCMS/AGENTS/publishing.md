# 公開手順

まず **Export** で手元に書き出します。GitHub Pages を使う場合だけ、専用の公開先を作って **Publish…** から送信します。

## 公開前に確認する

初回は [架空の経歴](guide.md#経歴を編集する) と [見本の写真と記事](guide.md#見本の写真と記事を差し替える) を確認します。名前だけを変更すると、見本の職歴・学歴・受賞歴・研究助成も自分の名前で掲載されます。

- **Preview** で名前、リンク、掲載する写真と記事を確認します。ホームに出ない記事も Published がオンなら個別の URL で読めます。
- **Export → Open folder** で `publish/` を開きます。ホーム用の写真と BibTeX の業績は全件が対象です。記事画像を変換できなかった場合は元画像のファイル名が表示されます。撮影場所などの情報も確認してください。
- `publish/` は毎回作り直します。保管したいデータは置かないでください。下書き、原稿、CV、プラグインを含むプロジェクト全体のバックアップは非公開で別途取ります。

## GitHub Pages の初回設定

1. 自分の GitHub ユーザー名が `username` なら、[GitHub](https://github.com/new) で `username.github.io` という **Public** リポジトリを作ります。README、ライセンス、.gitignore は追加せず、空にしてください。既存のサイトを使っている場合は下の「別の方法で公開する」へ進んでください。
2. Git を HTTPS で使えるようにします。Mac のターミナルで `git --version` を実行し、開発ツールを求められたら案内に従います。既に HTTPS で GitHub へ送信できる場合は次へ進みます。
3. 未設定なら [GitHub CLI](https://cli.github.com/) を入れ、[gh auth login](https://cli.github.com/manual/gh_auth_login) を使ってブラウザで GitHub.com にログインします。HTTPS を選び、Git への認証も許可します。既にログイン済みで Git が使えない場合は [gh auth setup-git](https://cli.github.com/manual/gh_auth_setup-git) でこの Mac の Git 認証設定を変更できます。トークンを原稿や設定ファイルに貼り付ける必要はありません。
4. Admin の **Publish…** にユーザー名だけを入力し、**Save destination** を押します。公開 URL は [config/site.yaml](../../config/site.yaml) に保存されます。この時点では送信しません。
5. もう一度 **Publish…** を押し、送信先と一覧を確認します。**Publish to GitHub** を押すと確認した配信用ファイルと管理用の目印 `.website-pages` が main ブランチに送られます。
6. GitHub のリポジトリの Settings → Pages で [公開元](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) に Deploy from a branch、`main`、`/(root)` を選び、保存します。反映後に `https://username.github.io/` を開きます。

## 2 回目から

編集、Preview、Publish…、公開先と内容の確認、Publish to GitHub の順です。コミット名は `save` です。差分がなければ、新しいコミットは作りません。

公開専用リポジトリは毎回サイト全体を差し替えます。GitHub 上でファイルを追加したり、目印を消したりしないでください。既存の別サイトや複数のブランチが見つかった場合は送信を止めます。公開を取り消しても過去の履歴が残ることがあります。

## 別の方法で公開する

既存サイトがある場合や独自ドメインを使う場合は、`config/site.yaml` の `url` に公開 URL を末尾のスラッシュなしで設定し、**Export** します。`publish/` の中身だけを静的サイト対応の公開先に配置します。`https://example.org/` のようにドメイン直下に置く構成です。`/project/` のようなサブパスには対応していません。
