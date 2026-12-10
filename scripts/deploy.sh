#!/bin/sh
# Build and publish dist/ to the gh-pages branch (GitHub Pages serves that branch).
set -e
cd "$(dirname "$0")/.."
npm test
npm run build
touch dist/.nojekyll
REMOTE=$(git remote get-url origin)
TMP=$(mktemp -d)
cp -R dist/. "$TMP"
cd "$TMP"
git init -q -b gh-pages
git add -A
git commit -qm "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git push -qf "$REMOTE" gh-pages
cd - >/dev/null
rm -rf "$TMP"
echo "Published. GitHub Pages updates in about a minute."
