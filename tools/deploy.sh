#!/bin/sh
# Publishes the built game (dist) to GitHub Pages, branch gh-pages: https://codedbyemre.github.io/saskin-berber/
# Run it through `npm run deploy`, which tests and builds first.
set -e
cd "$(dirname "$0")/.."
remote=$(git remote get-url origin)
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
git clone -q --depth 1 -b gh-pages "$remote" "$out" 2>/dev/null || { git init -q -b gh-pages "$out" && git -C "$out" remote add origin "$remote"; }
find "$out" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$out"/
touch "$out/.nojekyll"
git -C "$out" add -A
if git -C "$out" diff --cached --quiet; then echo "Nothing new to publish."; exit 0; fi
git -C "$out" -c user.name=codedbyEmre -c user.email=codedbyEmre@users.noreply.github.com commit -q -m "${MSG:-Publish the game}"
git -C "$out" push -q origin gh-pages
echo "Published: https://codedbyemre.github.io/saskin-berber/"
