#!/usr/bin/env bash
# Points every link, preview tag and bot reply at the site's real address.
#
#   scripts/set-domain.sh https://new-address [https://old-address]
#
# The old address defaults to the original placeholder. Run it again with
# the old address when you move to a custom domain.
set -euo pipefail
cd "$(dirname "$0")/.."
NEW="${1:?Usage: scripts/set-domain.sh https://new-address [https://old-address]}"
OLD="${2:-https://project3008.example}"
NEW="${NEW%/}"
OLD="${OLD%/}"
for url in "$NEW" "$OLD"; do
  case "$url" in https://*) ;; *) echo "Use full https:// addresses." >&2; exit 1 ;; esac
done

FILES=$(grep -rlF "$OLD" --exclude-dir=.git --exclude-dir=scripts --exclude-dir=.vercel . || true)
if [ -z "$FILES" ]; then
  echo "Nothing to replace: $OLD isn't used anywhere."
  exit 0
fi
for f in $FILES; do
  perl -pi -e "s#\Q$OLD\E#$NEW#g" "$f"
  echo "Updated $f"
done
