#!/usr/bin/env bash
#
# Project 3008 build script.
#
# Good. You opened the script before running it. Most people don't.
# Do this with every script from the internet, and twice with scripts
# from repositories named after leaked games.
#
# Here is everything this script does:
#   1. Prints a build log.
#   2. Pauses between lines, for drama.
#   3. Tells you where the installer is.
# It doesn't download anything, install anything or touch your files.
#
# For reading this far, type CAREFUL on the installer page.

set -euo pipefail

bold=$(tput bold 2>/dev/null || true)
dim=$(tput dim 2>/dev/null || true)
reset=$(tput sgr0 2>/dev/null || true)

step() {
  printf '  %-44s %s\n' "$1" "${dim}$2${reset}"
  sleep 0.35
}

printf '\n%sProject 3008, build 3008%s\n\n' "$bold" "$reset"
step "Locating GTA VI game files" "none found (expected)"
step "Recompiling 0 functions" "done"
step "Linking 0 objects" "done"
step "Optimizing for 5 FPS" "done"
step "Bundling Florida" "done"
step "Checking for lawyers" "one nearby"
step "Asking Take-Two for permission" "no reply"
printf '\n  %sBuild complete. Output: 0 bytes.%s\n' "$bold" "$reset"
printf '  There was nothing to build. There never is.\n\n'
printf '  The installer runs in your browser:  https://project-3008.vercel.app\n'
printf '  Or run it locally:                   npx serve site\n\n'
