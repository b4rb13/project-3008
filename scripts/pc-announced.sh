#!/usr/bin/env bash
# The day Rockstar announces the official PC version, run this, then commit and push.
#
#   scripts/pc-announced.sh 2027-03-12            # announced, with a release date
#   scripts/pc-announced.sh 2027-03-12 "Spring"   # with your own wording for the date
#   scripts/pc-announced.sh                       # announced, no date yet
#   scripts/pc-announced.sh --off                 # undo
#
# It only edits site/status.json. The fork counter keeps these fields when it
# rewrites that file.
set -euo pipefail
cd "$(dirname "$0")/.."
python3 - "$@" <<'PY'
import datetime, json, sys

args = sys.argv[1:]
path = "site/status.json"
status = json.load(open(path))

if args[:1] == ["--off"]:
    status.update(pcAnnounced=False, pcReleaseDate=None, pcReleaseLabel=None)
else:
    date = args[0] if args else None
    if date:
        try:
            datetime.date.fromisoformat(date)
        except ValueError:
            sys.exit(f"Use a date like 2027-03-12, not {date!r}.")
    status.update(pcAnnounced=True, pcReleaseDate=date, pcReleaseLabel=args[1] if len(args) > 1 else None)

with open(path, "w") as f:
    json.dump(status, f, indent=2)
    f.write("\n")
print(json.dumps(status, indent=2))
print("\nNow commit and push: git commit -am 'The PC version is real' && git push")
PY
