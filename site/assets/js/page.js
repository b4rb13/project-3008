// Project 3008: the pages people find when they go looking for the real thing.

import { ICONS, sleep, say } from "./core.js";
import { unlock } from "./achievements.js";
import { initDesktop, registerWindow } from "./desktop.js";
import { initSecrets } from "./secrets.js";
import { CONFIG } from "./config.js";
import { sound, startHdd, stopHdd } from "./audio.js";

const page = document.body.dataset.page;
const win = document.querySelector(".page-window");
const $ = (sel) => win.querySelector(sel);

for (const el of document.querySelectorAll("[data-icon]")) {
  const name = el.dataset.icon;
  el.innerHTML = name === "floppy" ? ICONS.floppy(16) : name === "floppy32" ? ICONS.floppy(32) : ICONS[name];
}

initDesktop();
initSecrets();
registerWindow(win, {
  label: win.querySelector(".title-text").textContent,
  onClose: () => location.assign("/"),
});

/* ---------- The pirate's path ---------- */

if (["download", "crack", "torrent"].includes(page)) {
  let visited = [];
  try {
    visited = JSON.parse(localStorage.getItem("p3008.pirate") || "[]");
    if (!visited.includes(page)) visited.push(page);
    localStorage.setItem("p3008.pirate", JSON.stringify(visited));
  } catch { visited = [page]; }
  setTimeout(() => {
    if (visited.length >= 3) unlock("pirate", "Download, crack and torrent. All three pirate pages, and nothing to plunder.");
    else say(`Pirate's path: ${visited.length} of 3 pages found.`, { title: "Arr" });
  }, 800);
}

/* ---------- Page behavior ---------- */

const pages = {
  async download() {
    const start = $(".dl-start");
    start.addEventListener("click", async () => {
      start.disabled = true;
      $(".dl-progress").hidden = false;
      const fill = $(".progress-fill");
      const bar = $(".progress");
      startHdd();
      for (let p = 0; p <= 99; p += 3 + Math.random() * 6) {
        fill.style.width = `${Math.floor(((bar.clientWidth - 6) * p) / 100 / 11) * 11}px`;
        await sleep(90);
      }
      stopHdd();
      sound("deny");
      $(".dl-status").textContent = "There is no download. There was never a download.";
      $(".dl-bytes").textContent = "0 bytes of 0 bytes. Transfer rate: 0 KB/s. Honesty: 100%.";
      start.textContent = "Downloaded nothing";
    });
  },

  crack() {
    const egg = $(".egg");
    const whole = eggSvg(false);
    egg.innerHTML = whole;
    $(".egg-crack").addEventListener("click", (e) => {
      egg.innerHTML = eggSvg(true);
      sound("crack");
      sound("peep");
      $(".egg-result").textContent = "It hatched. The chick runs at 5 FPS.";
      e.currentTarget.disabled = true;
    });
  },

  torrent() {
    $(".seed").addEventListener("click", (e) => {
      $(".seeders").textContent = "1 (you)";
      $(".ratio").textContent = "Still legally concerning";
      e.currentTarget.textContent = "Seeding nothing";
      e.currentTarget.disabled = true;
      say("You are now seeding 0 bytes to 3,007 people. Generous.");
    });
  },

  admin() {
    $(".admin-request").addEventListener("click", (e) => {
      $(".admin-result").textContent = "Access request delayed to Fall 2027.";
      e.currentTarget.disabled = true;
    });
  },

  404() {
    unlock("notfound", "This page doesn't exist. Neither does the PC version. You're in good company.");
  },

  press() {
    if (CONFIG.pressClip) {
      const fig = document.createElement("figure");
      fig.innerHTML = `<video controls playsinline preload="metadata"></video><figcaption>The 99% moment. Use freely.</figcaption>`;
      fig.querySelector("video").src = CONFIG.pressClip;
      $(".press-media").append(fig);
    }

    const { repoUrl, contactEmail } = CONFIG;
    if (repoUrl || contactEmail) $(".press-contact").hidden = false;
    if (repoUrl) {
      const a = $(".press-repo a");
      a.href = repoUrl;
      a.textContent = repoUrl.replace(/^https?:\/\//, "");
      $(".press-repo").hidden = false;
    }
    if (contactEmail) {
      const a = $(".press-email a");
      a.href = `mailto:${contactEmail}`;
      a.textContent = contactEmail;
      $(".press-email").hidden = false;
    }
  },
};

pages[page]?.();

/* ---------- The egg ---------- */

function eggSvg(cracked) {
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const rows = [[4, 0, 4], [3, 1, 6], [2, 2, 8], [2, 3, 8], [1, 4, 10], [1, 5, 10], [1, 6, 10], [0, 7, 12], [0, 8, 12], [0, 9, 12], [0, 10, 12], [0, 11, 12], [1, 12, 10], [1, 13, 10], [2, 14, 8], [4, 15, 4]];
  const shell = (from, to, dx = 0, dy = 0) => rows
    .filter(([, y]) => y >= from && y <= to)
    .map(([x, y, w]) => r(x + dx, y + dy, w, 1, "#f4f1e8") + r(x + dx + w - 2, y + dy, 2, 1, "#d6cfbd"))
    .join("");
  if (!cracked) return `<svg viewBox="0 0 12 16" shape-rendering="crispEdges">${shell(0, 15)}</svg>`;
  const chick = r(3, 5, 6, 5, "#ffd84d") + r(4, 4, 4, 1, "#ffd84d") + r(6, 6, 1, 1, "#111") + r(8, 7, 2, 1, "#ff8a00");
  const zigzag = [0, 2, 4, 6, 8, 10].map((x) => r(x, 10, 1, 1, "#d6cfbd")).join("");
  return `<svg viewBox="-2 -3 16 19" shape-rendering="crispEdges">${chick}${shell(10, 15)}${zigzag}${shell(0, 3, -2, -3)}</svg>`;
}
