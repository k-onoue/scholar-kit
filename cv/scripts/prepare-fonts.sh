#!/bin/sh
# XeLaTeX needs a separate file for each weight of these variable fonts.
set -eu
cd "$(dirname "$0")/.."
src=${CV_FONT_DIR:-"$HOME/Library/Fonts"}
mkdir -p fonts

face() {
  input="$src/$1[wght].ttf"
  output="fonts/$3.ttf"
  if [ -s "$output" ] && ! [ "$input" -nt "$output" ]; then return; fi
  if [ ! -f "$input" ]; then
    echo "Missing $input. Set CV_FONT_DIR to the folder containing the variable fonts." >&2
    exit 1
  fi
  tmp=$(mktemp -d "${TMPDIR:-/tmp}/cv-face.XXXXXXXX")
  trap 'rm -f "$tmp/face.ttf"; rmdir "$tmp"' EXIT
  fonttools varLib.instancer -q --update-name-table --no-recalc-timestamp \
    "$input" "wght=$2" -o "$tmp/face.ttf"
  mv "$tmp/face.ttf" "$output"
  rmdir "$tmp"
  trap - EXIT
}

face HankenGrotesk 400 HankenGrotesk-Regular
face HankenGrotesk 700 HankenGrotesk-Bold
face HankenGrotesk-Italic 400 HankenGrotesk-Italic
face HankenGrotesk-Italic 700 HankenGrotesk-BoldItalic
if [ -f "$src/NotoSansJP[wght].ttf" ]; then
  face NotoSansJP 400 NotoSansJP-Regular
  face NotoSansJP 700 NotoSansJP-Bold
fi
