#!/usr/bin/env bash
# Renders design/og.html to site/og.png (the link preview image) with headless Chrome.
set -euo pipefail
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --screenshot="$PWD/site/og.png" "file://$PWD/design/og.html" 2>/dev/null
echo "Wrote site/og.png"
