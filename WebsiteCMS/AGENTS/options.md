# 任意の機能

通常のサイトは Obsidian と Node.js だけで作れます。ここでは必要になったときに追加できる機能を説明します。

## CV を PDF にする

1. Admin の **Profile.yaml** から `cv` 以下を自分の内容に書き換えます。[経歴の編集](guide.md#経歴を編集する) でホームにも掲載する行を選びます。連絡先・研究関心・言語は CV 専用です。リンクは `web` と `cv` で掲載先を指定できます。[Profile の記入例](../../examples/Profile-with-CV.yaml) と [BibTeX の例](../../examples/publications.bib) も参照できます。
2. 生成する Mac に uv、Python 3.12 以上、FontTools、XeLaTeX、latexmk を用意します。プレビューには Poppler の `pdftoppm` も使います。プロジェクト直下で `uv sync` を実行すると Python 用ライブラリが入ります。別途 `fonttools` コマンドが使えることを確認してください。
3. `~/Library/Fonts/` に `HankenGrotesk[wght].ttf` と `HankenGrotesk-Italic[wght].ttf` を置きます。日本語には `NotoSansJP[wght].ttf` と xeCJK を使います。顔写真を入れる場合は `cv/profile.pdf` を用意します。
4. Admin を開き直して **Preview CV** で確認し、**Save CV** で `cv/resume.pdf` に保存します。ターミナルからは `npm run cv` でも生成できます。

[変換処理](../../cms/sync/profile.mjs) が Profile から CV 用項目を選び、[レンダラー](../../cv/scripts/render_cv.py) が BibTeX と合わせて [LaTeX のひな型](../../cv/templates/cv-template.tex.tpl) に流し込みます。XeLaTeX で一時フォルダに PDF を生成し、プレビューでは各ページを画像にします。CV のメールアドレスや PDF はサイトへ送信しません。

業績は `keywords` に `journal`、`international`、`domestic`、`preprint` などを指定できます。`non-archival` は発表の欄に入ります。その他の項目は Other Publications に入り、空の分類は隠れます。Web と CV の分類はそれぞれ [サイトの表示処理](../../site/src/lib/content/publications.ts) と [CV の設定](../../cv/templates/cv-layout.json) で変更できます。

CV は白地に黒い文字と細い区切り線で組版します。空の項目は見出しごと省略します。PDF を使わずサイトだけを運用する場合は、生成用のソフトを入れずに経歴を掲載できます。

## 画像

記事の画像は通常 WebP に変換します。iPhone の HEIC、HEIF と BMP の変換には、該当形式を読み込める ImageMagick の `magick` コマンドも必要です。変換が失敗した場合は元ファイルを使います。画像を表示できるか、撮影情報が残っていないか、公開前に確認してください。

ホームの Photos は別扱いです。WebP、PNG、JPEG、GIF、AVIF をそのまま掲載するので、ファイルを置く前にサイズや位置情報を確認してください。

## アクセス解析

初期状態では解析はオフです。サイトの字体と一部のアイコンには Google Fonts と cdnjs を利用します。

- **GoatCounter** を使う場合は公開先 URL を設定し、Obsidian のコマンドパレットで **WebsiteCMS: Analytics** を開きます。自分のサイトコードと統計読み取り用トークンを入力します。サイトコードは [config/site.yaml](../../config/site.yaml)、トークンは Mac のキーチェーンに保存します。再公開すると指定した公開先で計測を開始します。
- **Google Search Console** は、公開先の所有権を自分で確認した後、同じ設定ファイルの `searchConsole` を `true` にします。Admin を開き直すと該当サイトの管理画面へのリンクが表示されます。
