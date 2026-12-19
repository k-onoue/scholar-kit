# 自分のサイトに合わせる

文章や写真は [Admin](../Admin.md) で変更できます。画面の見た目や使える項目を増やすときは、コーディングエージェントでプロジェクト全体を開きます。

## よく使う設定

| 変えたいもの | 編集場所 |
| --- | --- |
| 名前、自己紹介 | Admin → Profile |
| 職歴、学歴、受賞歴、研究助成 | Admin → Profile.yaml の [経歴](guide.md#経歴を編集する)。公開する行だけ `web: true` を指定 |
| お知らせ、ソフトウェア、リンク | Admin → Profile.yaml。[記入例](../../examples/Profile-with-CV.yaml) の必要な行だけを参考にする |
| ブラウザのアイコン | [favicon.png](../favicon.png) を正方形の PNG に差し替える |
| 公開先、時計、著作権表示 | [config/site.yaml](../../config/site.yaml)。日本時間を表示するなら `clockOffsetHours` を `9` にする。`copyrightYear` は既定で今年 |
| 背景色と文字の書体 | [app.css](../../site/src/app.css) と [app.html](../../site/src/app.html) |
| ホームと各セクション | [ホーム](../../site/src/routes/+page.svelte) と [部品](../../site/src/lib/components/) |
| セクションの順序 | [catalog.mjs](../../cms/sync/catalog.mjs) の `sections` とヘッダーの表示を確認 |

## フッターの表示とライセンス

フッターには著作権の表示年と Profile の名前に続けて「Powered by ScholarKit, a template by Keisuke Onoue.」と表示します。作者名をクリックすると作者のサイトが開きます。文言やレイアウトは [Footer.svelte](../../site/src/lib/components/Footer.svelte) で変更できます。

ScholarKit のコード、文書、見本の写真 5 枚は [Apache License 2.0](../../LICENSE) で提供します。自分で追加した記事や写真の利用条件は別途設定できます。作者リンクはテンプレートのデザインの一部です。再配布時の条件は [ライセンス第 4 条](https://www.apache.org/licenses/LICENSE-2.0) と [NOTICE](../../NOTICE) を確認してください。

## エージェントへの頼み方

[エージェントへの指示](agent-instructions.md) を確認し、プロジェクト直下の [AGENTS.md](../../AGENTS.md) を読んでもらってから、どこをどう変えたいか伝えます。次の文を自分の希望に合わせて使えます。

> 明るいテーマのリンクを深い緑にしてください。ダークモードの色と原稿は今のままにして、スマートフォン幅とパソコン幅の両方で表示を確認してください。公開は自分で行います。

> Profile で所属を入力できるようにしてください。入力があれば名前の下に表示し、空欄なら今と同じ見た目にしてください。以前の原稿もそのまま読めるようにして、操作ガイドとテストも更新してください。

変更後は **Preview** で見え方を確認し、**Export** で公開内容を確認します。[任意の機能](options.md) も必要なものだけ追加できます。
