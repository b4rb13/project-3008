// Project 3008: the things we knew you'd try.
// Cheat codes, the Konami code, secret words, tab switching, reloading,
// idling, the console, the address bar and printing. All of it local.

import { TIMESCALE, CLIP, scaled, say, getStatus } from "./core.js";
import { unlock, has } from "./achievements.js";
import { sound } from "./audio.js";

/* ---------- Typed words ---------- */

const CHEATS = {
  HESOYAM: "Health, armor and $250,000. Wrong decade. Wrong platform. Still no PC.",
  AEZAKMI: "Never Wanted activated. Take-Two's lawyers can no longer see you. (They can.)",
  BAGUVIX: "Infinite health enabled. Infinite patience sold separately.",
  ROCKETMAN: "Jetpack unavailable. The installer will float a little instead.",
  ASPIRINE: "Health restored. The emotional damage of a 13-year wait persists.",
  LEAVEMEALONE: "Wanted level cleared. Legal has been notified anyway.",
  PANZER: "Tank requested. It's still compiling shaders.",
  PAINKILLER: "Invincible for five minutes. You'll spend them waiting.",
  PCMASTERRACE: "Ascension denied. Please try again in Fall 2027.",
};

const WORDS = {
  FLAMINGO: ["clause14", "Clause 14, fulfilled. You are one of maybe nine people alive who read license agreements."],
  SOURCERER: ["source", "You read the source. No minifying, no trackers, no build step. Just jokes, all the way down."],
  OBJECTION: ["legal", "Objection noted. Billable time for finding this: 0.1 hours."],
  BACKDATED: ["history", "You read the git log all the way back to 2013. We've been waiting a long time too."],
  CAREFUL: ["careful", "You read build.sh before running it. You're going to be fine on the internet."],
  BEEPBOOP: ["ai", "Your AI told you the truth about this repo. Good AI. Give it a pat."],
};

const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];

function cheatEffect(code) {
  sound(code === "HESOYAM" ? "cash" : code === "ROCKETMAN" ? "jetpack" : "cheat");
  const win = document.querySelector(".window.active") || document.querySelector(".window");
  if (code === "ROCKETMAN" && win) {
    win.classList.remove("floating");
    void win.offsetWidth;
    win.classList.add("floating");
  }
  if (code === "HESOYAM") {
    const pop = document.createElement("div");
    pop.className = "money-pop";
    pop.textContent = "+$250,000";
    document.body.append(pop);
    setTimeout(() => { pop.textContent = "(not legal tender)"; }, 1100);
    setTimeout(() => pop.remove(), 2600);
  }
  document.dispatchEvent(new CustomEvent("cheat", { detail: code }));
}

function listenForWords() {
  let buffer = "";
  let konami = 0;

  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input:not([type=radio]):not([type=checkbox]), textarea, select, [contenteditable]")) return;

    const key = e.key.toLowerCase();
    konami = key === KONAMI[konami] ? konami + 1 : key === KONAMI[0] ? 1 : 0;
    if (konami === KONAMI.length) {
      konami = 0;
      unlock("konami", "Wrong publisher. Nice thumbs, though.");
    }

    if (!/^[a-z0-9]$/.test(key)) return;
    buffer = (buffer + key.toUpperCase()).slice(-16);

    for (const [code, line] of Object.entries(CHEATS)) {
      if (buffer.endsWith(code)) {
        buffer = "";
        if (has("cheat")) say(line, { title: `Cheat activated: ${code}` });
        else unlock("cheat", line);
        cheatEffect(code);
        return;
      }
    }
    for (const [word, [id, line]] of Object.entries(WORDS)) {
      if (buffer.endsWith(word)) {
        buffer = "";
        unlock(id, line);
        return;
      }
    }
  });
}

/* ---------- Leaving and coming back ---------- */

function watchTabs() {
  const original = document.title;
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hiddenAt = Date.now();
      document.title = "Your return has been delayed";
    } else {
      document.title = original;
      if (Date.now() - hiddenAt > 1200) {
        unlock("tab", "Welcome back. Nothing moved. Including the release date.");
      }
    }
  });
}

function watchReloads() {
  const nav = performance.getEntriesByType("navigation")[0];
  let streak = 0;
  try {
    streak = nav?.type === "reload" ? Number(sessionStorage.getItem("p3008.reloads") || 0) + 1 : 0;
    sessionStorage.setItem("p3008.reloads", String(streak));
  } catch { /* fine */ }
  if (streak >= 3) {
    unlock("refresh", `Refreshing won't make it faster. Attempt #${streak + 1}. Have you tried turning it off and on again? You have.`);
  } else if (streak >= 1) {
    setTimeout(() => say(`Refreshing won't make it faster. Attempt #${streak + 1}.`), 600);
  }
}

function watchIdle() {
  let timer;
  let done = false;
  const reset = () => {
    if (done) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      done = true;
      unlock("idle", "Take your time. We're used to waiting.");
    }, scaled(60_000));
  };
  for (const type of ["pointermove", "pointerdown", "keydown", "wheel", "touchstart"]) {
    document.addEventListener(type, reset, { passive: true });
  }
  reset();
}

/* ---------- The address bar ---------- */

function watchAddressBar() {
  const params = new URLSearchParams(location.search);
  if (TIMESCALE > 1) {
    setTimeout(() => unlock("timescale", `Time now runs ${TIMESCALE}x faster. If only it were that easy.`), 800);
  }
  if (params.has("debug")) setTimeout(() => say("Debug mode? This is the release build."), 900);
}

/* ---------- Phones ---------- */

function watchPlatform() {
  if (matchMedia("(pointer: coarse)").matches && innerWidth < 760) {
    setTimeout(() => say("You're on a phone. This is a PC port. We'll allow it.", { title: "Wrong platform" }), 2500);
  }
}

/* ---------- The console ---------- */

async function greetConsole() {
  const { fps } = await getStatus();
  console.log(
    "%cProject 3008",
    "font: italic bold 42px 'Times New Roman', serif; color: #fff; background: linear-gradient(#0b1f8c, #000010); padding: 6px 18px 10px; text-shadow: 3px 3px 0 #000;"
  );
  console.log(
    "%cLooking for the download link? There isn't one.\nNot in the Network tab either. This page only ever talks to itself.\n\nType help and press Enter.\n\nMade by b4rb13.space",
    "font: 13px Tahoma, sans-serif; line-height: 1.6;"
  );

  const commands = {
    help: "Commands: download, unlock, fps, sudo. No parentheses needed. We made it easy for you.",
    download: "There is no download. There was never a download.",
    unlock: `Unlocking 60 FPS… unlocked: ${fps} FPS. Close enough.`,
    fps: `Current: ${fps} FPS. Target: ${fps} FPS. Best ever recorded: ${fps} FPS.`,
    sudo: "lawyer is not in the sudoers file. This incident will be reported.",
  };
  for (const [name, reply] of Object.entries(commands)) {
    if (name in window) continue;
    Object.defineProperty(window, name, {
      configurable: true,
      get() {
        unlock("console", "You used the console. On a PC. Which is more than GTA VI has done.");
        return reply;
      },
    });
  }
}

/* ---------- Printing ---------- */

function preparePrint() {
  const cert = document.createElement("div");
  cert.className = "certificate";
  cert.innerHTML = `
    <h2>Certificate of Waiting</h2>
    <p>This certifies that the bearer has waited for GTA VI on PC</p>
    <p>since September 2013,</p>
    <p>and is still waiting as of <span class="cert-date"></span>.</p>
    <p class="cert-fine">Issued by Project 3008, the fork they missed. Not affiliated with Rockstar Games or Take-Two Interactive. Has no legal value. Neither does waiting.</p>`;
  document.body.append(cert);
  addEventListener("beforeprint", () => {
    cert.querySelector(".cert-date").textContent = new Date().toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });
  });
}

export function initSecrets() {
  listenForWords();
  greetConsole();
  preparePrint();
  if (CLIP) {
    console.info("Clip mode: fixed timings, fresh secrets, sound on, and no reactions to tab switching, idling or reloading.");
    return;
  }
  watchTabs();
  watchReloads();
  watchIdle();
  watchAddressBar();
  watchPlatform();
}
