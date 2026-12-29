#!/usr/bin/env bash
#
# Pravi deploy arhivu za cPanel. Build ide isključivo lokalno - shared hosting
# nema dovoljno memorije za `next build`.
#
#   npm run build:cpanel  ->  deploy/nesa-komerc-prodavnica-cpanel.zip

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

OUT=".next/standalone"
DEPLOY="deploy"
ZIP="$DEPLOY/nesa-komerc-prodavnica-cpanel.zip"

if [ ! -f .env.production ]; then
  echo "Nema .env.production - prekidam (vidi DEPLOY.md)." >&2
  exit 1
fi

# .env.local ima prioritet nad .env.production pri buildu i može da drži lokalnu adresu.
# Vrednosti učitane u shell pobeđuju sve .env fajlove, pa ona ne može da završi u arhivi.
echo "==> Učitavam .env.production"
set -a
# shellcheck disable=SC1091
. ./.env.production
set +a
echo "    API:  $NEXT_PUBLIC_API_URL"
echo "    Sajt: $NEXT_PUBLIC_SITE_URL"

# Build čita podnožje, brendove i radno vreme sa API-ja. Provera ide pre brisanja starog builda.
if ! curl -fsS -m 20 -o /dev/null "$NEXT_PUBLIC_API_URL/categories"; then
  echo "API ne odgovara, a build bez njega ne može da prođe. Pokušajte ponovo kad proradi." >&2
  exit 1
fi

echo "==> Čistim prethodni build"
rm -rf .next "$DEPLOY"

echo "==> next build"
NODE_ENV=production npm run build

# Standalone output namerno ne sadrži statičke fajlove - Next ih očekuje pored
# sopstvenog server.js. Bez ovog koraka CSS/JS/slike vraćaju 404.
echo "==> Kopiram .next/static i public u standalone"
mkdir -p "$OUT/.next/static" "$OUT/public"
cp -R .next/static/. "$OUT/.next/static/"
cp -R public/. "$OUT/public/"

# Lokalna podešavanja se nikad ne pakuju
cp .env.production "$OUT/.env.production"
rm -f "$OUT/.env.local" "$OUT/.env"

echo "==> Pakujem arhivu"
mkdir -p "$DEPLOY"
zip -qr "$ZIP" .next/standalone server.js package.json -x '*.DS_Store' -x '*/.DS_Store'

echo
echo "Gotovo: $ZIP ($(du -h "$ZIP" | cut -f1))"
echo "Raspakujte sadržaj u root cPanel aplikacije (vidi DEPLOY.md)."
