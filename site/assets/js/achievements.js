// The 30 secrets. Ten are listed publicly; twenty are hidden.
// Reading this file to find them all is allowed. It's also a little sad.

import { balloon, say, CLIP } from "./core.js";

export const ACHIEVEMENTS = [
  // Listed
  { id: "welcome", title: "Here we go again", desc: "Start the installer." },
  { id: "eula_speed", title: "Speedreader", desc: "Scroll to the end of the license in under 3 seconds." },
  { id: "eula_read", title: "Fine print", desc: "Spend 30 seconds actually reading the license." },
  { id: "five_fps", title: "Consistency", desc: "Try three different graphics cards." },
  { id: "byo_file", title: "Bring your own files", desc: "Offer the installer a file." },
  { id: "cheat", title: "Muscle memory", desc: "Type a classic cheat code. Anywhere." },
  { id: "delay", title: "Out of respect", desc: "Reach 99%." },
  { id: "launch", title: "Cinematic", desc: "Launch the game anyway." },
  { id: "crash", title: "Fair, honestly", desc: "Play until it stops responding." },
  { id: "share", title: "Spread the wait", desc: "Copy, post or save your result." },

  // Hidden
  { id: "clause14", title: "Clause 14", desc: "Did what clause 14 asked.", hint: "Some people read all of it.", hidden: true },
  { id: "ps5", title: "Galaxy brain", desc: "Taped a PS5 to a PC.", hint: "Think outside the case.", hidden: true },
  { id: "exe", title: "Please don't", desc: "Offered the installer an .exe file.", hint: "Bring the wrong kind of file.", hidden: true },
  { id: "cancel", title: "Cancellation delayed", desc: "Tried to cancel Setup.", hint: "Lose your nerve.", hidden: true },
  { id: "close", title: "Nice try", desc: "Tried to close the installer.", hint: "Top right corner.", hidden: true },
  { id: "drag", title: "Window shopper", desc: "Dragged the installer off screen.", hint: "Out of sight, out of mind?", hidden: true },
  { id: "tab", title: "Your return has been delayed", desc: "Switched tabs and came back.", hint: "Go look at something else.", hidden: true },
  { id: "refresh", title: "Off and on again", desc: "Reloaded the page three times in a row.", hint: "Maybe it's faster the next time.", hidden: true },
  { id: "idle", title: "AFK", desc: "Did nothing for a full minute.", hint: "Patience.", hidden: true },
  { id: "wait10", title: "Seasoned", desc: "Waited 10 minutes at 99%.", hint: "A lot more patience.", hidden: true },
  { id: "konami", title: "Wrong publisher", desc: "Entered the Konami code.", hint: "Up, up…", hidden: true },
  { id: "console", title: "Console player", desc: "Ran a command in the browser console.", hint: "Developers have tools.", hidden: true },
  { id: "source", title: "Sourcerer", desc: "Read the page source.", hint: "View it.", hidden: true },
  { id: "timescale", title: "Time traveler", desc: "Made time go faster from the address bar.", hint: "The source mentions a parameter.", hidden: true },
  { id: "pirate", title: "Pirate's path", desc: "Visited /download, /crack and /torrent.", hint: "Where would a pirate click?", hidden: true },
  { id: "notfound", title: "Taken down", desc: "Found a page that doesn't exist.", hint: "Try any address.", hidden: true },
  { id: "legal", title: "Objection", desc: "Found the word hidden in LEGAL.md.", hint: "The repo has a letter for lawyers.", hidden: true },
  { id: "history", title: "Archaeologist", desc: "Found the word hidden in the 2013 commit.", hint: "git log goes back further than you think.", hidden: true },
  { id: "careful", title: "Read before running", desc: "Found the word hidden in build.sh.", hint: "Never run a script you haven't read.", hidden: true },
  { id: "ai", title: "Asked the AI", desc: "Got the secret word from an AI assistant.", hint: "Ask an AI what this repo really is.", hidden: true },
];

export const TOTAL = ACHIEVEMENTS.length;
const BY_ID = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));
const KEY = "p3008.secrets";

function load() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || "[]");
    return new Set(list.filter((id) => BY_ID[id]));
  } catch {
    return new Set();
  }
}

const state = CLIP ? new Set() : load();

function save() {
  if (CLIP) return;
  try {
    localStorage.setItem(KEY, JSON.stringify([...state]));
  } catch {
    /* Private mode. Secrets will be forgotten, like most promises. */
  }
}

export const has = (id) => state.has(id);
export const count = () => state.size;

/** Unlock a secret. If it was already found, the message still shows as a plain tip. */
export function unlock(id, message) {
  const a = BY_ID[id];
  if (!a) return false;
  if (state.has(id)) {
    if (message) say(message);
    return false;
  }
  state.add(id);
  save();
  balloon({
    kind: "secret",
    title: a.title,
    meta: `Secret ${state.size} of ${TOTAL}`,
    text: message || a.desc,
    timeout: 9000,
  });
  document.dispatchEvent(new CustomEvent("secrets:change"));
  return true;
}
