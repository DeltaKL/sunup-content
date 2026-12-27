#!/bin/sh
# Fetches the latest checkjebon data and Aldi's own pages, and rebuilds sunup-prices.json.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git clone -q --filter=blob:none --no-checkout https://github.com/supermarkt/checkjebon.git "$work/src"
cd "$work/src"
dated=$(git log -1 --format=%cs -- data/supermarkets.json)
before=$(date -u -d "$dated - 30 days" +%F)
old=$(git rev-list -1 --before="$before" HEAD)
git show HEAD:data/supermarkets.json > "$work/now.json"
git show "$old:data/supermarkets.json" > "$work/old.json"
cd "$work"
# Aldi failing must not stop the other shops.
node "$here/aldi.mjs" "$work/aldi.json" || echo "Aldi could not be read" >&2
node "$here/build.mjs" "$work/now.json" "$dated" "$work/old.json" "$work/aldi.json"
