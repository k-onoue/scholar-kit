# WebsiteCMS の使い方

[Admin](../Admin.md) の **Profile** で名前と自己紹介を保存し、**Preview** で確認します。この時点ではインターネットに公開されません。

## 最初のページ

1. **Profile** の Name と About を書き換え、Save を押します。自己紹介には段落、強調、リンクが使えます。メールアドレスは CV だけに記入します。
2. **Preview** を開きます。編集を続けたら Refresh を押します。
3. **Export** を押すと配信用フォルダができます。Open folder で中身を確認できます。別のサービスで公開する場合はこの中身だけを渡してください。
4. GitHub Pages に公開する場合は下の「公開する」を参照してください。

## 経歴を編集する

Admin → **Profile.yaml** から `cv` の一覧を編集します。最初に入っている経歴は架空の見本です。表示する順に上から並べます。

| ホームと CV の見出し | 一覧 | 項目名 |
| --- | --- | --- |
| Experience（職歴） | `experience` | `position` に役職 |
| Education（学歴） | `education` | `degree` に学位・課程 |
| Awards（受賞歴） | `awards` | `title` に賞名 |
| Grants（研究助成） | `grants` | `title` に助成名 |

すべての項目に `period`（年または期間）と `organization`（所属先・授与団体・助成機関）を入力します。論文題目や研究課題などの補足は `description` に箇条書きで追加できます。

```yaml
  grants:
    - period: 2025–2026
      title: Graduate Research Grant
      organization: Example Education Foundation
      description:
        - "Project: Drawing the neighborhood from memory"
      web: true
```

- `web: true` の行は説明も含めてホームと CV の両方に載ります。ホームの **Background** から最初の経歴に移動できます。
- `web: false` または指定なしで CV のみに残せます。両方から消す場合は行を削除し、空の一覧には `[]` を使います。
- ホームには CV の連絡先、研究関心、言語、PDF は出ません。経歴がすべて非公開なら Background も表示されません。

**Preview** でホームを確認します。PDF の作成には [CV の準備](options.md#CV%20を%20PDF%20にする) が必要です。

## 見本の写真と記事を差し替える

初期状態では、ホームの写真 3 枚と、写真 2 枚を載せた [[Articles/20251018_riverside|秋の川辺で見つけたもの]] が公開対象です。**Preview** でホームを開き、Posts から記事を読めます。

- ホームの写真は **Photos** で開くフォルダの `sample-*.webp` です。自分の写真に入れ替えるか、不要な写真をフォルダの外に移します。
- 記事の写真は `Articles/images/20251018_riverside/` にあります。記事に貼り付けた写真だけが、その記事と一緒に書き出されます。
- 見本の記事を手元に残して非公開にするには、Admin の表で **Published** をオフにします。**Home** だけをオフにしても個別 URL は公開されます。

## 記事を書く

- **New Draft** で Posts を選び、タイトルを入力します。Slug は記事の URL の末尾です。英数字の短い名前に日付が付きます。日本語だけのタイトルでは、空欄なら日付と post が使われます。公開後は同じ値を使います。
- 画像は記事に貼り付けるか Finder からドロップします。Photos ボタンの写真はホーム用です。
- **Preview Post** はその記事を含めて表示します。公開するには Admin の表で Published をオンにします。Home だけを外すと一覧には出ませんが、個別 URL は読めます。
- Pinned は先頭固定です。公開する記事のうち 1 件だけに指定できます。非公開に戻すには Published を外して公開し直します。

## 写真・業績・お知らせ

- **Photos** の直下に置いた WebP、PNG、JPEG、GIF、AVIF は全てホームに載ります。位置情報を含む写真は事前に確認してください。
- [Favicon](../favicon.png) は正方形の PNG に差し替えます。512 × 512 px 以上を推奨します。
- **Publications** に書いた BibTeX は全件掲載対象です。ファイルが空なら欄は表示されません。
- **New Draft** から News、Softwares も作れます。Profile.yaml の対象項目を編集し、published と homepage を両方 true にすると掲載できます。日付は YYYY-MM-DD です。
- 記事画像は WebP に変換します。変換できない場合は原本をそのまま使い、公開確認画面にファイル名を表示します。撮影情報が残り、形式によっては一部のブラウザで表示できません。

## 公開する

1. GitHub 上で自分のユーザー名に合わせた公開リポジトリを空で作ります。例は username.github.io です。README やライセンスを追加せず、このサイト専用にします。
2. Git の認証を準備します。[公開手順](publishing.md) に Mac での設定方法があります。
3. **Publish…** に GitHub ユーザー名を入力し、Save destination を押します。この段階では送信しません。
4. ホームと記事を確認し、**Publish…** を再度押します。URL と公開予定の一覧を確認し、**Publish to GitHub** で送信します。
5. 初回は GitHub の Settings → Pages で Deploy from a branch、main、/(root) を選びます。デプロイ後に公開ページを確認します。

**下書きと元原稿のバックアップは別途必要です。** プロジェクト全体の非公開バックアップを保存してください。公開履歴に入ったファイルは、掲載を取り消しても履歴に残ることがあります。

CV やアクセス解析を使うときは [任意の機能](options.md) を参照してください。

## うまくいかないとき

ボタンが見えない場合は閲覧モードと WebsiteCMS プラグインを確認します。記事一覧がなければコアプラグインの Bases を有効にします。プレビューでエラーが出たら、表示されたファイルと項目を確認します。再セットアップでは原稿を上書きしません。

[Admin に戻る](../Admin.md)
