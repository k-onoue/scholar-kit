#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
fail() {
  echo
  echo "$1"
  echo "See WebsiteCMS/AGENTS/installation.md for setup instructions."
  if [[ -t 0 ]]; then read -r "?Press Return to close."; fi
  exit 1
}

echo "ScholarKit · First-time setup"
if [[ "$(uname)" == Darwin && ! -d /Applications/Obsidian.app && ! -d "$HOME/Applications/Obsidian.app" ]]; then
  echo "Obsidian was not found. Download it from https://obsidian.md/download and install it in Applications."
  if [[ -t 0 ]]; then open 'https://obsidian.md/download'; fi
fi
if ! command -v npm >/dev/null || ! command -v node >/dev/null ||
   ! node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>=24||(a===22&&b>=12)?0:1)'; then
  if [[ -t 0 && "$(uname)" == Darwin ]]; then open 'https://nodejs.org/'; fi
  fail "Install the LTS release of Node.js, then open Setup.command again."
fi

echo "1/2  Installing site dependencies…"
npm ci --no-audit --no-fund || fail "Check your internet connection and Node.js installation, then try again."
echo "2/2  Installing the WebsiteCMS plugin…"
npm run setup || fail "Check the file and error message above."
echo
echo "Setup complete. In Obsidian, choose “Open folder as vault” and select this folder."
echo "  $PWD/WebsiteCMS"
echo "Enable WebsiteCMS under Settings → Community plugins, then open Admin in Reading view."
if [[ -t 0 && "$(uname)" == Darwin ]]; then
  open -R "$PWD/WebsiteCMS"
  if [[ -d /Applications/Obsidian.app || -d "$HOME/Applications/Obsidian.app" ]]; then open 'obsidian://choose-vault'; fi
  read -r "?Press Return to close."
fi
