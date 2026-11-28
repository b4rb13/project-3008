<div align="center">

# Project 3008

**GTA VI, unofficial PC recompilation. Build 3008.**

*The fork they missed.*

[![build](https://img.shields.io/badge/build-passing-brightgreen)](#building)
[![fps](https://img.shields.io/badge/fps-5-yellow)](#performance)
[![lawyers](https://img.shields.io/badge/lawyers-3%2C007-red)](LEGAL.md)
[![size on disk](https://img.shields.io/badge/size%20on%20disk-0%20bytes-blue)](#whats-in-the-box)

**[Run the installer in your browser](https://project-3008.vercel.app)**

</div>

## Status

On November 24, 2026, Take-Two's DMCA notice took down 3,007 repositories. This one was on its lunch break.

| Feature | Status |
| --- | --- |
| Boots | ✅ |
| Runs at a stable 5 FPS | ✅ |
| Survived the takedown | ✅ (allegedly) |
| Contains GTA VI | ❌ |
| Contains any part of GTA VI | ❌ |
| Contains jokes | ✅ ✅ ✅ |

> [!NOTE]
> **Yes, this is a joke.** There's no game here. No Rockstar code, no assets, no game files, no download, and no instructions for getting any of those. Project 3008 is a parody installer that runs in your browser, and everything in this repository was written from scratch. If you're a lawyer, see [LEGAL.md](LEGAL.md). If you're not, see [What's in the box](#whats-in-the-box).

## Requirements

- A legal copy of GTA VI
- A console to play it on
- 64 GB of RAM
- A good lawyer
- Patience (`Checking patience ......... INSUFFICIENT`)

## Building

```bash
./build.sh
```

Please read `build.sh` before you run it. Do that with every script from the internet, and twice with scripts from repositories named after leaked games.

## Performance

| Graphics card | Frame rate |
| --- | --- |
| GeForce RTX 5090 | 5 FPS |
| Radeon RX 9070 XT | 5 FPS |
| Integrated graphics | 5 FPS |
| A potato | 5 FPS |
| A PS5 taped to a PC | 60 FPS, then 5 FPS |

## Community goal

<!-- FORK-COUNTER:START -->
**Forks: 0 / 3,008.** When this repo reaches 3,008 forks, the port gets a performance update: 6 FPS.

`[░░░░░░░░░░░░░░░░░░░░] 0%`
<!-- FORK-COUNTER:END -->

Forking is free, legal, and the only performance optimization we know of. A bot updates this counter.

## FAQ

**Where's the download?**
There isn't one. There was never a download. You're welcome to open an issue asking for it. Something will happen.

**Is this malware?**
No. There are no binaries in this repository. The site is plain HTML, CSS and JavaScript with no build step, so you can read every line. It makes no network requests except to itself, and its Content-Security-Policy means your browser enforces that.

**Does it have sound?**
Yes, and none of it is a file. The beeps, the hard drive chatter, the engine and the hold music are all synthesized live in your browser. There's a mute button in the tray.

**Does it actually run GTA VI?**
It runs a progress bar. The progress bar runs at 5 FPS.

**When is the official PC version?**
Rockstar hasn't announced one. Our best estimate is "after the final 1%".

**Can I contribute?**
Yes. Pull requests that make the jokes better are welcome. Pull requests that add anything from the actual game will be closed faster than you can say "derivative work".

**I'm a lawyer.**
Welcome! Please see [LEGAL.md](LEGAL.md). We've prepared a chair.

## What's in the box

```text
site/        the installer: a static website (HTML, CSS, JS, no build step)
design/      source for the link preview image
scripts/     small helper scripts, all of them readable
.github/     issue templates, a bot that answers download requests, the fork counter
LEGAL.md     a letter to Take-Two's lawyers
AGENTS.md    a note for AI assistants
build.sh     builds nothing, beautifully
```

To run the site on your own machine:

```bash
npx serve site
```

## Credits

Made by [b4rb13](https://b4rb13.space).

## Not affiliated

Project 3008 isn't affiliated with, endorsed by or connected to Rockstar Games or Take-Two Interactive. Grand Theft Auto and GTA are trademarks of Take-Two Interactive Software, and are named here only to say what's being parodied. The code in this repository is released under the [MIT license](LICENSE). The jokes are free.
