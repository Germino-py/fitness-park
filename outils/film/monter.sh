#!/usr/bin/env bash
# La vidéo de Progrès, refaite depuis la vraie appli (base jetable, membres inventés) :
#   bash serveur/base-locale.sh node serveur/essai.js outils/film/film.js   les images, dans /tmp/film (ESSAI=.7 pour un aperçu, SCENES=corps MODELES=f pour une partie)
#   bash outils/film/monter.sh                                             les deux vidéos et leur première image, dans img/film
set -euo pipefail
I="${OUT:-/tmp/film}"; S="$(cd "$(dirname "$0")/../.." && pwd)/img/film"; T="$(mktemp -d)"; mkdir -p "$S"; trap 'rm -rf "$T"' EXIT
for m in h f; do
  mkdir "$T/$m"; n=0
  for s in intro programme groupe mentors corps charges mesures fin; do d="$I/$s-$m"; [ -d "$d" ] || d="$I/$s-x"; for f in "$d"/*.jpg; do ln -s "$f" "$T/$m/$(printf %05d $n).jpg"; n=$((n+1)); done; done
  ffmpeg -v error -y -framerate 30 -i "$T/$m/%05d.jpg" -vf "scale=720:960:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -profile:v high -preset slow -crf "${CRF:-25}" -g 60 -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart -an "$S/progres-$m.mp4"
  ffmpeg -v error -y -i "$S/progres-$m.mp4" -frames:v 1 -c:v libwebp -quality 80 "$S/progres-$m.webp"
done
ls -l "$S"
