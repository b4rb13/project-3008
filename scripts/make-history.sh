#!/usr/bin/env bash
# Creates a fresh git repository whose history starts in 2013.
#
#   scripts/make-history.sh ../project-3008-repo
#
# Each early commit adds one line to WAITING.md, dated the day it happened.
# The last commit adds the whole project, dated now. Nothing is pushed:
# you add the GitHub remote and push yourself when you're ready.
set -euo pipefail

SRC="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:?Usage: scripts/make-history.sh <new folder>}"

if [ -e "$DEST" ] && [ -n "$(ls -A "$DEST" 2>/dev/null)" ]; then
  echo "Refusing to write into $DEST: it isn't empty." >&2
  exit 1
fi
mkdir -p "$DEST"
cd "$DEST"
git init -q -b main

commit() { # date, subject, line for WAITING.md, optional body
  printf '%s\n' "$3" >> WAITING.md
  git add WAITING.md
  GIT_AUTHOR_DATE="$1T12:00:00" GIT_COMMITTER_DATE="$1T12:00:00" \
    git commit -q -m "$2" ${4:+-m "$4"}
}

printf '# Waiting\n\nA log of everything that happened while we waited.\n\n' > WAITING.md

commit 2013-09-17 "Start the GTA VI PC port" \
  "- 2013-09-17: GTA V is out. Starting the GTA VI PC port now, to save time." \
  "How hard can it be. Secret word for the installer: BACKDATED"
commit 2015-04-14 "GTA V reaches PC. Noted." \
  "- 2015-04-14: GTA V reaches PC, 19 months after consoles. Noted."
commit 2018-10-26 "Red Dead 2 is out. Not on PC." \
  "- 2018-10-26: Red Dead Redemption 2 is out on consoles. PC players: first time?"
commit 2019-11-05 "Red Dead 2 reaches PC. Pattern detected." \
  "- 2019-11-05: Red Dead Redemption 2 reaches PC, about a year later. Pattern detected."
commit 2022-02-04 "It's official" \
  "- 2022-02-04: Rockstar confirms the next GTA is in development. Keep porting."
commit 2023-12-04 "Trailer 1. Back to work." \
  "- 2023-12-04: Trailer 1. Watched it 41 times. Back to work."
commit 2025-05-02 "Delayed to May 2026" \
  "- 2025-05-02: Delayed to May 26, 2026. Fine. More time to port."
commit 2025-05-06 "Trailer 2" \
  "- 2025-05-06: Trailer 2. Our build: black screen. Same energy."
commit 2025-11-06 "Delayed to November 2026" \
  "- 2025-11-06: Delayed again, to November 19, 2026. We're used to it."
commit 2026-11-19 "It's out. On consoles." \
  "- 2026-11-19: GTA VI is out on PS5 and Xbox Series X|S. Not on PC. Obviously."
commit 2026-11-21 "It boots" \
  "- 2026-11-21: It boots!!!"
commit 2026-11-22 "5 fps lets gooo" \
  "- 2026-11-22: 5 FPS. Let's go."
commit 2026-11-24 "Uh oh" \
  "- 2026-11-24: 3,007 repositories taken down. We're fine. We're fine."
commit 2026-11-25 "Write the lawyers a letter" \
  "- 2026-11-25: Wrote the lawyers a letter. It's very polite."

printf -- '- %s: Project 3008 goes public. Still waiting.\n' "$(date +%F)" >> WAITING.md
rsync -a --exclude .git --exclude node_modules --exclude .DS_Store --exclude .claude "$SRC/" ./
git add -A
git commit -q -m "Project 3008: the fork they missed"

echo "Created $(git rev-list --count HEAD) commits in $DEST"
echo
git log --format='  %ad  %s' --date=short
echo
echo "Next: create an empty GitHub repository, then run"
echo "  cd \"$DEST\" && git remote add origin <url> && git push -u origin main"
