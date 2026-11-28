// Project 3008: small shared pieces. Icons, time, status, balloon tips.
// There is no tracking in here. There is no tracking anywhere. Have a look.

import { sound } from "./audio.js";

/* ---------- Time ----------
   Add ?timescale=10 to the address to make everything 10x faster.
   (Yes, there's a secret for finding this.) */

const rawScale = Number(new URLSearchParams(location.search).get("timescale"));
export const TIMESCALE = Number.isFinite(rawScale) && rawScale > 1 ? Math.min(rawScale, 100) : 1;
export const scaled = (ms) => ms / TIMESCALE;
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms / TIMESCALE));
export const clock = () => performance.now() * TIMESCALE;

/* ---------- Clip mode ----------
   Add ?clip to the address for recording: fixed timings, fresh secrets,
   sound on, and no reactions to things the recording setup does by itself
   (switching apps, idling, reloading). */
export const CLIP = new URLSearchParams(location.search).has("clip");

export function formatDuration(ms, { long = false } = {}) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (long) {
    if (h) return `${h}h ${m}m ${s}s`;
    if (m) return `${m}m ${s}s`;
    return `${s}s`;
  }
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

/* ---------- Status ----------
   status.json is rewritten by a GitHub Action as the fork count grows.
   It's the only file this page ever fetches, and it lives right here. */

const STATUS_DEFAULTS = { fps: 5, forks: null, goal: 3008, stars: null, pcAnnounced: false, pcReleaseDate: null, pcReleaseLabel: null };
let statusPromise;
export function getStatus() {
  statusPromise ??= fetch("/status.json", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then((data) => ({ ...STATUS_DEFAULTS, ...data }));
  return statusPromise;
}

/* ---------- Icons (pixel art, drawn inline) ---------- */

export const ICONS = {
  floppy: (size = 16) => `<svg class="title-icon" width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><rect x="1" y="1" width="14" height="14" fill="#0a246a"/><rect x="2" y="2" width="12" height="12" fill="#1c3f9e"/><rect x="4" y="1" width="8" height="5" fill="#c8c8c8"/><rect x="9" y="2" width="2" height="3" fill="#0a246a"/><rect x="3" y="8" width="10" height="6" fill="#fff"/><rect x="4" y="10" width="8" height="1" fill="#8a8a8a"/><rect x="4" y="12" width="5" height="1" fill="#8a8a8a"/></svg>`,
  warn: `<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5 30.5 28.5h-29z" fill="#ffd400" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/><rect x="14.4" y="10" width="3.2" height="11" fill="#000"/><rect x="14.4" y="23" width="3.2" height="3.2" fill="#000"/></svg>`,
  question: `<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="#fff" stroke="#000" stroke-width="1"/><circle cx="16" cy="16" r="12" fill="#1f56c8"/><text x="16" y="23.5" text-anchor="middle" font-family="Times New Roman, serif" font-weight="bold" font-size="21" fill="#fff">?</text></svg>`,
  error: `<svg class="icon" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="#d8231b" stroke="#6b0f0b" stroke-width="1"/><path d="M10.5 10.5l11 11m0-11-11 11" stroke="#fff" stroke-width="3.6" stroke-linecap="square"/></svg>`,
  info: `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.5" fill="#1f56c8"/><rect x="7" y="7" width="2" height="5.5" fill="#fff"/><rect x="7" y="3.5" width="2" height="2" fill="#fff"/></svg>`,
  secret: `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .9l2.2 4.5 4.9.7-3.6 3.5.9 4.9L8 12.2l-4.4 2.3.9-4.9L.9 6.1l4.9-.7z" fill="#ffc400" stroke="#7a5a00" stroke-width=".9" stroke-linejoin="round"/></svg>`,
};

/* ---------- Balloon tips ---------- */

const MAX_BALLOONS = 2;
let lastText = "";
let lastAt = 0;

function balloonLayer() {
  let layer = document.querySelector(".balloons");
  if (!layer) {
    layer = document.createElement("div");
    layer.className = "balloons";
    layer.setAttribute("aria-live", "polite");
    document.body.append(layer);
  }
  return layer;
}

export function balloon({ title = "Project 3008 Setup", text, meta = "", kind = "info", timeout = 7000 }) {
  const now = Date.now();
  if (text === lastText && now - lastAt < 1500) return;
  lastText = text;
  lastAt = now;

  const layer = balloonLayer();
  const el = document.createElement("div");
  el.className = `balloon ${kind}`;
  el.setAttribute("role", "status");

  const head = document.createElement("div");
  head.className = "b-head";
  head.innerHTML = kind === "secret" ? ICONS.secret : ICONS.info;
  const strong = document.createElement("span");
  strong.textContent = title;
  head.append(strong);
  if (meta) {
    const m = document.createElement("span");
    m.className = "b-meta";
    m.textContent = meta;
    head.append(m);
  }

  const body = document.createElement("div");
  body.textContent = text;

  const close = document.createElement("button");
  close.className = "b-close";
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss");
  close.textContent = "✕";

  el.append(head, body, close);
  layer.append(el);
  sound(kind === "secret" ? "secret" : "pop");
  while (layer.children.length > MAX_BALLOONS) layer.firstElementChild.remove();

  let timer;
  const dismiss = () => {
    clearTimeout(timer);
    el.classList.add("leaving");
    setTimeout(() => el.remove(), 170);
  };
  const arm = () => { timer = setTimeout(dismiss, timeout); };
  close.addEventListener("click", dismiss);
  el.addEventListener("mouseenter", () => clearTimeout(timer));
  el.addEventListener("mouseleave", arm);
  arm();
}

export const say = (text, options = {}) => balloon({ text, ...options });
