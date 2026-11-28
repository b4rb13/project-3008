// Project 3008: the game itself. 320x180, Ultra settings, a locked frame rate,
// authentic input lag and a crash at the 30-second mark.
// Everything here is original pixel art drawn with fillRect. No assets.

import { scaled, sleep, CLIP } from "./core.js";
import { unlock } from "./achievements.js";
import { openDialog } from "./desktop.js";
import { sound, startEngine, setEngine, holdEngine, stopEngine, crashLoop } from "./audio.js";

const W = 320;
const H = 180;
const CAR_X = 84;
const INPUT_LAG = 600;
const CRASH_AFTER = CLIP ? 15_000 : 30_000;

const SKY = ["#0b1d4d", "#132a63", "#1d3f7a", "#2d5a8e", "#4b7da3", "#7fa5b3", "#d9a066", "#f0b56c"];
const SKYLINE = [[10, 18], [12, 26], [8, 12], [14, 34], [10, 22], [9, 15], [12, 28], [11, 20], [16, 40], [10, 16], [13, 24], [9, 30]];
const FRONDS = [[-1, -0.3], [1, -0.3], [-0.95, 0.12], [0.95, 0.12], [-0.45, -0.75], [0.5, -0.7], [0.05, -0.9]];
const KEYS = { arrowright: "gas", d: "gas", arrowleft: "brake", a: "brake" };

let shadersCompiled = false;

const hash = (n) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

export function runGame({ fps }) {
  return new Promise((resolve) => {
    const root = document.getElementById("game");
    const stage = root.querySelector(".stage");
    const canvas = root.querySelector("canvas");
    const ctx = canvas.getContext("2d");
    const hud = {
      fps: root.querySelector(".hud-fps"),
      speed: root.querySelector(".hud-speed"),
      stutter: root.querySelector(".hud-stutter"),
    };
    const shaders = root.querySelector(".shaders");
    const pausedEl = root.querySelector(".paused");
    const boards = [["NOW AT", `${fps} FPS`], ["LAWYER?", "1-800-FORK"], ["HIRING:", "FRAMES"], ["PC PORT", "FALL 2027"], ["SHADERS", "COMPILING"], ["VISIT", "FLORIDA"]];

    let s;
    let raf = 0;
    let running = false;
    let paused = false;
    let pausedAt = 0;
    let lastReal = 0;
    let acc = 0;
    let interval = 1000 / fps;
    let stutterUntil = 0;
    let nextStutter = 0;
    let crashAt = 0;
    let shaderNo = 3;
    let stuttering = false;
    const queue = [];
    const drawn = [];

    /* ---------- Drawing helpers ---------- */

    const rect = (c, x, y, w, h) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const disc = (cx, cy, r, c) => {
      ctx.fillStyle = c;
      for (let dy = -r; dy <= r; dy++) {
        const hw = Math.floor(Math.sqrt(r * r - dy * dy));
        ctx.fillRect(Math.round(cx - hw), Math.round(cy + dy), hw * 2 + 1, 1);
      }
    };
    const label = (text, x, y, color = "#fff") => {
      ctx.font = 'bold 8px "Lucida Console", monospace';
      ctx.textBaseline = "top";
      ctx.fillStyle = "#000";
      ctx.fillText(text, Math.round(x) + 1, Math.round(y) + 1);
      ctx.fillStyle = color;
      ctx.fillText(text, Math.round(x), Math.round(y));
    };

    function palm(x, baseY, h, size, trunk, ring, leaf) {
      const t = Math.max(2, Math.round(2 * size));
      for (let i = 0; i < h; i += 2) {
        const off = Math.round(((i / h) ** 2) * 5 * size);
        rect((i / 2) % 2 ? trunk : ring, x + off, baseY - i - 2, t, 2);
      }
      const tx = x + Math.round(5 * size);
      const ty = baseY - h;
      const len = Math.round(13 * size);
      ctx.fillStyle = leaf;
      for (const [dx, dy] of FRONDS) {
        for (let k = 0; k < len; k++) {
          ctx.fillRect(Math.round(tx + dx * k), Math.round(ty + dy * k + (0.05 * k * k) / size), t, Math.max(1, Math.round(size)));
        }
      }
    }

    function palmRow(parallax, spacing, phase, baseY, h, size, colors) {
      const off = s.x * parallax;
      const first = Math.floor((off - phase - 80) / spacing);
      for (let k = first; k < first + Math.ceil((W + 160) / spacing) + 1; k++) {
        const x = k * spacing + phase - off + hash(k) * spacing * 0.3;
        if (x > -60 && x < W + 20) palm(x, baseY, h + Math.round(hash(k + 9) * 8), size, ...colors);
      }
    }

    function billboard(x, [a, b]) {
      rect("#4a4a4a", x + 9, 106, 2, 18);
      rect("#4a4a4a", x + 49, 106, 2, 18);
      rect("#1e1e1e", x, 84, 60, 24);
      rect("#f2efe6", x + 1, 85, 58, 22);
      ctx.font = 'bold 8px "Lucida Console", monospace';
      ctx.textBaseline = "top";
      ctx.fillStyle = "#151515";
      ctx.fillText(a, Math.round(x) + 4, 87);
      ctx.fillStyle = "#b3261e";
      ctx.fillText(b, Math.round(x) + 4, 96);
    }

    function car(cx, cy) {
      rect("rgba(0,0,0,0.28)", cx + 2, cy + 18, 40, 2);
      rect("#f3f1ea", cx, cy + 6, 42, 8);
      rect("#f3f1ea", cx + 30, cy + 4, 10, 2);
      rect("#f3f1ea", cx + 10, cy, 20, 6);
      rect("#f3f1ea", cx + 7, cy + 3, 3, 3);
      rect("#79a8c9", cx + 12, cy + 1, 7, 4);
      rect("#79a8c9", cx + 21, cy + 1, 7, 4);
      rect("#ffd400", cx + 2, cy + 9, 38, 1);
      rect("#c9c4b5", cx, cy + 12, 42, 2);
      rect("#ffe9a3", cx + 40, cy + 7, 2, 2);
      rect("#d9342b", cx, cy + 7, 2, 2);
      for (const wx of [cx + 9, cx + 32]) {
        disc(wx, cy + 14, 4, "#121212");
        disc(wx, cy + 14, 1, "#9a9a9a");
      }
      if (s.gas) {
        rect("#cfcfcf", cx - 4, cy + 11, 3, 2);
        rect("#e6e6e6", cx - 9, cy + 9, 3, 2);
      }
    }

    function flamingo(fx, fy, flying) {
      if (flying) {
        rect("#c25478", fx - 4, fy - 10, 7, 1);
      } else {
        rect("#c25478", fx + 5, fy - 8, 1, 8);
        rect("#c25478", fx + 7, fy - 8, 1, 6);
        rect("#c25478", fx + 6, fy - 3, 2, 1);
      }
      rect("#d9668f", fx, fy - 12, 2, 2);
      rect("#f28cb1", fx + 1, fy - 13, 10, 5);
      rect("#f28cb1", fx + 10, fy - 20, 2, 8);
      rect("#f28cb1", fx + 10, fy - 22, 4, 3);
      rect("#222", fx + 14, fy - 21, 2, 2);
      if (flying) rect("#d9668f", fx + 3, fy - (drawn.length % 2 ? 17 : 12), 6, 3);
    }

    /* ---------- World ---------- */

    function reset() {
      s = { x: 0, v: 30, gas: false, brake: false, honk: 0, bounce: 0, f: { wx: 300, y: 0, vy: 0, flying: false, squawk: 0 } };
      queue.length = 0;
      drawn.length = 0;
    }

    function update(dt) {
      if (s.gas) s.v = Math.min(150, s.v + 70 * dt);
      else if (s.brake) s.v = Math.max(0, s.v - 110 * dt);
      else s.v += (24 - s.v) * Math.min(1, 0.4 * dt);
      s.x += s.v * dt;
      s.bounce = s.v > 1 ? 1 - s.bounce : 0;
      s.honk -= dt;

      const f = s.f;
      const fx = f.wx - s.x;
      if (!f.flying && fx < CAR_X + 46 && fx > CAR_X - 12 && s.v > 6) {
        f.flying = true;
        f.vy = -30;
        f.squawk = 1.4;
        sound("squawk");
      }
      if (f.flying) {
        f.y += f.vy * dt;
        f.vy -= 18 * dt;
        f.wx += 40 * dt;
      }
      f.squawk -= dt;
      if (fx < -40 || f.y < -120) s.f = { wx: s.x + 340 + Math.random() * 260, y: 0, vy: 0, flying: false, squawk: 0 };
    }

    function draw() {
      SKY.forEach((c, i) => rect(c, 0, i * 12, W, 12));
      disc(236, 92, 18, "#ffd27a");
      disc(236, 92, 13, "#ffe3a3");

      // One distant city, then a long stretch of open water so the sun gets a turn.
      const city = SKYLINE.reduce((sum, [w]) => sum + w + 2, 0);
      const period = city + 300;
      for (let start = -((s.x * 0.12 + 40) % period) - period; start < W; start += period) {
        let bx = start;
        SKYLINE.forEach(([w, h], i) => {
          rect("#1a2f55", bx, 96 - h, w, h);
          if (i % 3 === 0) rect("#ffd27a", bx + 3, 96 - h + 5, 1, 1);
          bx += w + 2;
        });
      }

      rect("#1c4a73", 0, 96, W, 22);
      rect("#235a85", 0, 96, W, 2);
      const shimmer = drawn.length % 2;
      [[100, 22], [104, 16], [108, 11], [112, 7], [115, 4]].forEach(([y, w], i) => rect("#e8a85c", 236 - w / 2 + ((i + shimmer) % 2), y, w, 1));
      const tick = Math.floor(s.x / 7) + drawn.length;
      for (let i = 0; i < 12; i++) rect("#9cc3dc", hash(i + tick) * W, 99 + hash(i * 3 + tick) * 17, 2, 1);

      rect("#cfae74", 0, 118, W, 10);
      palmRow(0.45, 70, 10, 124, 22, 0.8, ["#3d3a33", "#2f2c27", "#25472f"]);

      const off = s.x * 0.8;
      const first = Math.floor((off - 220) / 300);
      for (let k = first; k < first + 3; k++) {
        const x = k * 300 + 140 - off;
        if (x > -64 && x < W) billboard(x, boards[((k % boards.length) + boards.length) % boards.length]);
      }

      rect("#c3c8cc", 0, 123, W, 1);
      for (let px = -(s.x % 16); px < W; px += 16) rect("#8d949b", px, 123, 2, 5);

      rect("#3b3d46", 0, 128, W, 36);
      rect("#d9d4c0", 0, 128, W, 1);
      rect("#d9d4c0", 0, 163, W, 1);
      for (let dx = -(s.x % 32); dx < W; dx += 32) rect("#efe6c8", dx, 145, 14, 2);

      rect("#e2c387", 0, 164, W, 16);
      for (let i = 0; i < 34; i++) rect("#cda96a", (((i * 53 - s.x) % W) + W) % W, 166 + ((i * 7) % 12), 1, 1);

      const f = s.f;
      flamingo(f.wx - s.x, 174 + f.y, f.flying);
      if (f.squawk > 0) label("SQUAWK!", f.wx - s.x - 6, 174 + f.y - 34, "#ffd1e3");

      const cy = 134 + s.bounce;
      car(CAR_X, cy);
      if (s.honk > 0) label("HONK", CAR_X + 8, cy - 12, "#ffe14d");

      palmRow(1.8, 460, 200, 190, 92, 2.2, ["#2b241c", "#221c15", "#173323"]);
    }

    /* ---------- Input (delivered 600 ms late, for authenticity) ---------- */

    const push = (type, on = true) => queue.push({ at: performance.now() + INPUT_LAG, type, on });

    function onKeyDown(e) {
      const key = e.key.toLowerCase();
      if (key === "escape") {
        togglePause();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) push("honk");
        return;
      }
      if (KEYS[key]) {
        e.preventDefault();
        if (!e.repeat) push(KEYS[key], true);
      }
    }
    function onKeyUp(e) {
      const type = KEYS[e.key.toLowerCase()];
      if (type) push(type, false);
    }
    function onPointerDown(e) {
      const r = stage.getBoundingClientRect();
      push(e.clientX - r.left > r.width / 2 ? "gas" : "brake", true);
    }
    function onPointerUp() {
      push("gas", false);
      push("brake", false);
    }

    function togglePause() {
      if (!running) return;
      paused = !paused;
      pausedEl.hidden = !paused;
      holdEngine(paused);
      if (paused) {
        pausedAt = performance.now();
      } else {
        const lost = performance.now() - pausedAt;
        crashAt += lost;
        nextStutter += lost;
      }
    }

    /* ---------- Loop ---------- */

    function frame(now) {
      raf = requestAnimationFrame(frame);
      if (!running || paused) {
        lastReal = now;
        return;
      }
      const dt = Math.min(500, now - lastReal);
      lastReal = now;

      while (queue.length && queue[0].at <= now) {
        const input = queue.shift();
        if (input.type === "honk") {
          s.honk = 0.6;
          sound("honk");
        }
        else s[input.type] = input.on;
      }

      if (now >= crashAt) return crash();
      if (now < stutterUntil) return;
      hud.stutter.hidden = true;
      if (stuttering) {
        stuttering = false;
        holdEngine(false);
      }
      if (now >= nextStutter) {
        stuttering = true;
        holdEngine(true);
        sound("stutter");
        stutterUntil = now + 1400;
        nextStutter = now + scaled(CLIP ? 6000 : 7000 + Math.random() * 4000) + 1400;
        shaderNo += 1 + Math.floor(Math.random() * 3);
        hud.stutter.textContent = `Compiling shader ${shaderNo} of 48,213…`;
        hud.stutter.hidden = false;
        return;
      }

      acc += dt;
      if (acc < interval) return;
      const step = Math.min(acc, 500) / 1000;
      acc = 0;
      interval = (1000 / fps) * (0.8 + Math.random() * 0.4);

      update(step);
      draw();
      setEngine(s.v);
      drawn.push(now);
      while (drawn.length && drawn[0] < now - 1000) drawn.shift();
      hud.fps.textContent = `FPS ${drawn.length}`;
      hud.speed.textContent = `${Math.round(s.v * 0.6)} mph`;
    }

    function start() {
      reset();
      root.classList.remove("crashed");
      const now = performance.now();
      crashAt = now + scaled(CRASH_AFTER);
      nextStutter = now + scaled(CLIP ? 5000 : 6000);
      stutterUntil = 0;
      lastReal = now;
      acc = interval;
      running = true;
      stuttering = false;
      startEngine();
      draw();
    }

    async function crash() {
      running = false;
      root.classList.add("crashed");
      hud.stutter.hidden = true;
      stopEngine();
      crashLoop();
      await sleep(1250);
      openDialog({
        title: "Project3008.exe",
        icon: "error",
        text: ["Project3008.exe has stopped responding.", "Honestly? Fair."],
        buttons: [
          {
            label: "Send report to Take-Two",
            onClick(_, btn) {
              btn.textContent = "Sent to /dev/null";
              btn.disabled = true;
            },
          },
          { label: "Restart game", onClick(d) { d.close(); start(); } },
          { label: "Close program", isDefault: true, onClick(d) { d.close(); exit(); } },
        ],
        onClose(d) { d.close(); exit(); },
      });
      setTimeout(() => unlock("crash", "Thirty seconds of GTA VI on PC. That's thirty more than everyone else got."), 1200);
    }

    function exit() {
      cancelAnimationFrame(raf);
      stopEngine();
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      stage.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      root.hidden = true;
      root.classList.remove("crashed");
      resolve();
    }

    /* ---------- Shader compilation, as is tradition ---------- */

    async function compileShaders() {
      if (shadersCompiled) {
        shaders.hidden = true;
        return;
      }
      shaders.hidden = false;
      sound("fan");
      const countEl = shaders.querySelector(".shader-count");
      const note = shaders.querySelector(".shader-note");
      shaders.querySelector(".progress-fill").style.width = "2%";
      let skipped = false;
      const skip = (e) => {
        if (e.type === "pointerdown" || e.code === "Space") {
          e.preventDefault();
          skipped = true;
        }
      };
      document.addEventListener("keydown", skip);
      shaders.addEventListener("pointerdown", skip);

      let n = 1;
      const t0 = performance.now();
      while (!skipped && performance.now() - t0 < scaled(CLIP ? 2500 : 4200)) {
        if (Math.random() < 0.35) n++;
        countEl.textContent = `${n} / 48,213`;
        await sleep(120);
      }
      note.textContent = skipped ? "Skipped. Stutters incoming." : `Okay, fine. Skipping the other ${(48213 - n).toLocaleString("en-US")}.`;
      document.removeEventListener("keydown", skip);
      shaders.removeEventListener("pointerdown", skip);
      await sleep(1200);
      shaders.hidden = true;
      shadersCompiled = true;
    }

    /* ---------- Go ---------- */

    (async () => {
      ctx.imageSmoothingEnabled = false;
      document.activeElement?.blur?.();
      root.hidden = false;
      root.focus();
      pausedEl.hidden = true;
      hud.stutter.hidden = true;
      hud.fps.textContent = `FPS ${fps}`;
      reset();
      draw();
      await compileShaders();
      document.addEventListener("keydown", onKeyDown);
      document.addEventListener("keyup", onKeyUp);
      stage.addEventListener("pointerdown", onPointerDown);
      document.addEventListener("pointerup", onPointerUp);
      unlock("launch", "Launching at 99%. Bold. We respect it.");
      start();
      raf = requestAnimationFrame(frame);
    })();
  });
}
