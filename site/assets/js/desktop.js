// Project 3008: the desktop. Windows you can drag, minimize, maximize
// and (mostly) not close. Plus the taskbar, the tray and dialogs.

import { ICONS, say } from "./core.js";
import { sound, isMuted, setMuted } from "./audio.js";
import { ACHIEVEMENTS, TOTAL, count, has } from "./achievements.js";

const windows = new Map();
let zTop = 10;

const desk = () => document.querySelector(".desk");
const taskButtons = () => document.querySelector(".task-buttons");

/* ---------- Window manager ---------- */

export function focusWindow(win) {
  for (const w of windows.keys()) w.classList.toggle("active", w === win);
  win.style.zIndex = String(++zTop);
  syncTaskbar();
}

function syncTaskbar() {
  for (const [win, info] of windows) {
    info.button?.classList.toggle("on", !win.hidden && win.classList.contains("active"));
  }
}

export function minimizeWindow(win) {
  win.hidden = true;
  win.classList.remove("active");
  syncTaskbar();
}

export function restoreWindow(win) {
  win.hidden = false;
  focusWindow(win);
}

function returnToCenter(win) {
  win.classList.add("returning");
  win.style.setProperty("--dx", "0px");
  win.style.setProperty("--dy", "0px");
  setTimeout(() => win.classList.remove("returning"), 480);
}

function visibleFraction(win) {
  const r = win.getBoundingClientRect();
  const d = desk().getBoundingClientRect();
  const w = Math.max(0, Math.min(r.right, d.right) - Math.max(r.left, d.left));
  const h = Math.max(0, Math.min(r.bottom, d.bottom) - Math.max(r.top, d.top));
  return (w * h) / Math.max(1, r.width * r.height);
}

function enableDrag(win, info) {
  const bar = win.querySelector(".title-bar");
  let start = null;

  bar.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button") || win.classList.contains("maximized")) return;
    focusWindow(win);
    start = {
      x: e.clientX,
      y: e.clientY,
      dx: parseFloat(win.style.getPropertyValue("--dx")) || 0,
      dy: parseFloat(win.style.getPropertyValue("--dy")) || 0,
    };
    bar.setPointerCapture(e.pointerId);
  });

  bar.addEventListener("pointermove", (e) => {
    if (!start) return;
    win.style.setProperty("--dx", `${start.dx + e.clientX - start.x}px`);
    win.style.setProperty("--dy", `${start.dy + e.clientY - start.y}px`);
  });

  const end = () => {
    if (!start) return;
    start = null;
    if (visibleFraction(win) < 0.45) {
      if (info.onOffscreen) info.onOffscreen(win);
      setTimeout(() => returnToCenter(win), 900);
    }
  };
  bar.addEventListener("pointerup", end);
  bar.addEventListener("pointercancel", end);
}

/**
 * Wire up a .window element. Options:
 *   label        taskbar text
 *   taskbar      show a taskbar button (default true)
 *   onClose      what the close button does (default: hide)
 *   onMinimize / onMaximize / onOffscreen   optional reactions
 */
export function registerWindow(win, options = {}) {
  const info = { taskbar: true, ...options };
  windows.set(win, info);

  win.addEventListener("pointerdown", () => focusWindow(win));

  win.querySelector('[data-action="minimize"]')?.addEventListener("click", () => {
    minimizeWindow(win);
    info.onMinimize?.(win);
  });
  win.querySelector('[data-action="maximize"]')?.addEventListener("click", () => {
    win.classList.toggle("maximized");
    info.onMaximize?.(win, win.classList.contains("maximized"));
  });
  win.querySelector('[data-action="close"]')?.addEventListener("click", () => {
    if (info.onClose) info.onClose(win);
    else closeWindow(win);
  });

  if (info.taskbar && taskButtons()) {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `${ICONS.floppy(16)}<span></span>`;
    b.querySelector("span").textContent = info.label || win.querySelector(".title-text")?.textContent || "Window";
    b.addEventListener("click", () => {
      if (win.hidden) restoreWindow(win);
      else if (win.classList.contains("active")) minimizeWindow(win);
      else focusWindow(win);
    });
    taskButtons().append(b);
    info.button = b;
  }

  enableDrag(win, info);
  focusWindow(win);
  return win;
}

export function setTaskLabel(win, text) {
  const info = windows.get(win);
  if (info?.button) info.button.querySelector("span").textContent = text;
}

export function closeWindow(win) {
  const info = windows.get(win);
  info?.button?.remove();
  windows.delete(win);
  win.remove();
  const next = [...windows.keys()].filter((w) => !w.hidden).pop();
  if (next) focusWindow(next);
}

export function shake(win) {
  win.classList.remove("shake");
  void win.offsetWidth;
  win.classList.add("shake");
}

/* ---------- Building windows ---------- */

export function createWindow({ title, className = "", body = "" }) {
  const win = document.createElement("section");
  win.className = `window ${className}`.trim();
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", title);
  win.innerHTML = `
    <div class="title-bar">
      ${ICONS.floppy(16)}
      <span class="title-text"></span>
      <span class="controls">
        <button type="button" data-action="close" aria-label="Close">✕</button>
      </span>
    </div>
    <div class="window-body"></div>`;
  win.querySelector(".title-text").textContent = title;
  if (typeof body === "string") win.querySelector(".window-body").innerHTML = body;
  else win.querySelector(".window-body").append(body);
  return win;
}

/* ---------- Dialogs ----------
   openDialog({ title, icon: 'warn'|'question'|'error', text: [..paragraphs], buttons: [{label, onClick, isDefault}] })
   Returns { close, update } */

export function openDialog({ title, icon = "warn", text = [], buttons = [], onClose }) {
  const layer = document.createElement("div");
  layer.className = "modal-layer";
  const win = createWindow({ title, className: "dialog active" });
  win.setAttribute("aria-modal", "true");
  const body = win.querySelector(".window-body");
  body.innerHTML = `<div class="dialog-body"><span class="dialog-icon"></span><div class="dialog-text"></div></div><div class="dialog-buttons"></div>`;
  layer.append(win);
  document.body.append(layer);
  const previous = document.activeElement;

  const ctrl = {
    el: win,
    close() {
      layer.remove();
      document.removeEventListener("keydown", onKey, true);
      previous?.focus?.();
    },
    update({ icon: i, text: t, buttons: b, title: tt }) {
      if (tt) win.querySelector(".title-text").textContent = tt;
      if (i) body.querySelector(".dialog-icon").innerHTML = ICONS[i];
      if (t) {
        const box = body.querySelector(".dialog-text");
        box.replaceChildren(...t.map((line) => {
          const p = document.createElement("p");
          p.textContent = line;
          return p;
        }));
      }
      if (b) {
        const row = body.querySelector(".dialog-buttons");
        row.replaceChildren(...b.map((spec) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.textContent = spec.label;
          if (spec.isDefault) btn.classList.add("default");
          btn.addEventListener("click", () => (spec.onClick ? spec.onClick(ctrl, btn) : ctrl.close()));
          return btn;
        }));
        (row.querySelector(".default") || row.querySelector("button"))?.focus();
      }
    },
  };

  const onKey = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose ? onClose(ctrl) : ctrl.close();
    }
  };
  document.addEventListener("keydown", onKey, true);
  win.querySelector('[data-action="close"]').addEventListener("click", () => (onClose ? onClose(ctrl) : ctrl.close()));

  ctrl.update({ icon, text, buttons });
  sound({ warn: "exclaim", question: "question", error: "error" }[icon]);
  return ctrl;
}

/* ---------- Secrets window ---------- */

let secretsWin = null;

function renderSecrets() {
  if (!secretsWin) return;
  secretsWin.querySelector(".secrets-summary").textContent =
    `You've found ${count()} of ${TOTAL} secrets. Ten are listed here. The rest you'll have to find.`;
  const list = secretsWin.querySelector(".secrets-list");
  list.replaceChildren(...ACHIEVEMENTS.map((a) => {
    const found = has(a.id);
    const li = document.createElement("li");
    li.className = found ? "found" : "locked";
    const shown = found || !a.hidden;
    li.innerHTML = `<span class="check" aria-hidden="true"></span><span class="s-title"></span><span class="s-desc"></span>`;
    li.querySelector(".s-title").textContent = shown ? a.title : "Hidden secret";
    li.querySelector(".s-desc").textContent = shown ? a.desc : `Hint: ${a.hint}`;
    li.setAttribute("aria-label", `${found ? "Found" : "Not found"}: ${shown ? a.title : "hidden secret"}`);
    return li;
  }));
}

export function openSecrets() {
  if (secretsWin) {
    restoreWindow(secretsWin);
    return;
  }
  secretsWin = createWindow({
    title: "Secrets",
    className: "secrets-window",
    body: `<p class="secrets-summary"></p><ul class="secrets-list sunken"></ul><div style="display:flex;justify-content:flex-end"><button type="button" class="default" data-close>OK</button></div>`,
  });
  desk().append(secretsWin);
  renderSecrets();
  const close = () => {
    closeWindow(secretsWin);
    secretsWin = null;
  };
  secretsWin.querySelector("[data-close]").addEventListener("click", close);
  registerWindow(secretsWin, { label: "Secrets", onClose: close });
  secretsWin.querySelector("[data-close]").focus();
}

/* ---------- Taskbar & tray ---------- */

const SPEAKER = (off) => `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 5.5h3l4-3.2v11.4l-4-3.2h-3z" fill="#000"/>${off
  ? '<path d="M10.5 5.5l4.5 5m0-5l-4.5 5" stroke="#c00" stroke-width="1.6"/>'
  : '<path d="M10.6 5.6c1.1 1 1.1 3.8 0 4.8M12.6 3.6c2.2 2 2.2 6.8 0 8.8" stroke="#000" stroke-width="1.3" fill="none"/>'}</svg>`;

export function initDesktop() {
  const tray = document.querySelector(".tray");
  if (!tray) return;
  tray.innerHTML = `
    <button type="button" class="tray-sound"></button>
    <button type="button" class="tray-secrets" title="Secrets found">${ICONS.secret}<span class="tray-count"></span></button>
    <span class="tray-clock" title="PC release date: to be announced"></span>`;

  const countEl = tray.querySelector(".tray-count");
  const updateCount = () => {
    countEl.textContent = `${count()}/${TOTAL}`;
    renderSecrets();
  };
  updateCount();
  document.addEventListener("secrets:change", updateCount);
  tray.querySelector(".tray-secrets").addEventListener("click", openSecrets);

  const speaker = tray.querySelector(".tray-sound");
  const drawSpeaker = () => {
    const off = isMuted();
    speaker.innerHTML = SPEAKER(off);
    speaker.title = off ? "Sound is off" : "Sound is on";
    speaker.setAttribute("aria-label", off ? "Turn sound on" : "Turn sound off");
  };
  drawSpeaker();
  speaker.addEventListener("click", () => {
    setMuted(!isMuted());
    say(isMuted() ? "Sound off. The silence also runs at 5 FPS." : "Sound on. Mostly beeps, all of them made from math.");
  });
  document.addEventListener("sound:change", drawSpeaker);

  const clockEl = tray.querySelector(".tray-clock");
  const tick = () => {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  };
  tick();
  setInterval(tick, 10_000);
}
