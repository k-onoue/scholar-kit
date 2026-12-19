#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
fail() {
  echo
  echo "$1"
  echo "手順は WebsiteCMS/AGENTS/installation.md を参照してください。"
  if [[ -t 0 ]]; then read -r "?Return で閉じます。"; fi
  exit 1
}

echo "WebsiteCMS · 初回セットアップ"
if [[ "$(uname)" == Darwin && ! -d /Applications/Obsidian.app && ! -d "$HOME/Applications/Obsidian.app" ]]; then
  echo "Obsidian が見つかりません。https://obsidian.md/download からインストールしてください。"
  if [[ -t 0 ]]; then open 'https://obsidian.md/download'; fi
fi
if ! command -v npm >/dev/null || ! command -v node >/dev/null ||
   ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>=24||(a===22&&b>=12)?0:1)'; then
  if [[ -t 0 && "$(uname)" == Darwin ]]; then open 'https://nodejs.org/'; fi
  fail "Node.js の LTS 版を入れてから、もう一度 Setup.command を開いてください。"
fi

echo "1/2  サイトのライブラリを準備します。"
npm ci --no-audit --no-fund || fail "インターネット接続と Node.js を確認して、再実行してください。"
echo "2/2  WebsiteCMS プラグインを入れます。"
npm run setup || fail "上に表示されたファイル名と内容を確認してください。"
echo
echo "準備ができました。Obsidian で「保管庫としてフォルダを開く」を選び、次のフォルダを開きます。"
echo "  $PWD/WebsiteCMS"
echo "設定 → コミュニティプラグイン → WebsiteCMS を有効にして、Admin を開いてください。"
if [[ -t 0 && "$(uname)" == Darwin ]]; then
  open -R "$PWD/WebsiteCMS"
  if [[ -d /Applications/Obsidian.app || -d "$HOME/Applications/Obsidian.app" ]]; then open 'obsidian://choose-vault'; fi
  read -r "?Return で閉じます。"
fi
