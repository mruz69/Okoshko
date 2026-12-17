#!/bin/bash
# Сборка PDF из .md: bash build.sh вход.md выход.pdf [short]
# short = одна страница без оглавления (инструкция владельцу)
set -e
IN="$1"; OUT="$2"; MODE="${3:-full}"; TMP=$(mktemp --suffix=.md)
sed -e 's/⭐/★/g' -e 's/✏️/✎/g' -e 's/📝 //g' -e 's/🗂 //g' -e 's/📘 //g' -e "s/(🔒)/(значок замка)/g" -e "s/ 🔒/ (значок замка)/g" -e 's/＋/+/g' "$IN" > "$TMP"
if [ "$MODE" = "short" ]; then
  EXTRA="-V fontsize=10pt -V geometry:margin=1.3cm"
else
  EXTRA="--toc --toc-depth=2 -V fontsize=11pt -V geometry:margin=1.7cm"
fi
pandoc "$TMP" -o "$OUT" --pdf-engine=xelatex $EXTRA \
  -V documentclass=article -V papersize=a5 \
  -V mainfont="DejaVu Sans" -V monofont="DejaVu Sans Mono" \
  -V colorlinks=true -V linkcolor=blue -V urlcolor=blue \
  -H header.tex
rm -f "$TMP"
