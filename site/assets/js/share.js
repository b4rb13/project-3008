// Project 3008: the result card. Drawn in your browser, saved by your browser.

import { formatDuration, say } from "./core.js";
import { unlock } from "./achievements.js";

const SERIF = '"Times New Roman", Times, serif';
const UI = "Tahoma, Verdana, sans-serif";

function shareText(r) {
  return `I waited ${formatDuration(r.waited, { long: true })} for GTA VI on PC. Found ${r.found} of ${r.total} secrets. Final frame rate: ${r.fps} FPS.\n\nProject 3008, the fork they missed:`;
}

export function drawCard(r) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const c = canvas.getContext("2d");

  const bg = c.createLinearGradient(0, 0, 0, 630);
  bg.addColorStop(0, "#0b1f8c");
  bg.addColorStop(0.5, "#061266");
  bg.addColorStop(1, "#000010");
  c.fillStyle = bg;
  c.fillRect(0, 0, 1200, 630);

  const shadowText = (text, x, y, font, color, offset) => {
    c.font = font;
    c.fillStyle = "#000";
    c.fillText(text, x + offset, y + offset);
    c.fillStyle = color;
    c.fillText(text, x, y);
  };

  c.textBaseline = "alphabetic";
  shadowText("Project 3008 Setup", 80, 92, `italic bold 40px ${SERIF}`, "#c9d3ff", 3);
  shadowText(`I waited ${formatDuration(r.waited, { long: true })}`, 80, 228, `italic bold 96px ${SERIF}`, "#ffffff", 6);
  shadowText("for GTA VI on PC.", 80, 330, `italic bold 96px ${SERIF}`, "#ffffff", 6);

  // The progress bar, frozen at 99%
  const x = 80, y = 380, w = 1040, h = 46;
  c.fillStyle = "#d4d0c8";
  c.fillRect(x - 6, y - 6, w + 12, h + 12);
  c.fillStyle = "#808080";
  c.fillRect(x, y, w, 2);
  c.fillRect(x, y, 2, h);
  c.fillStyle = "#fff";
  c.fillRect(x + 2, y + 2, w - 2, h - 2);
  c.fillStyle = "#0a246a";
  const inner = w - 12;
  const filled = Math.floor((inner * 0.99) / 22) * 22;
  for (let bx = 0; bx < filled; bx += 22) c.fillRect(x + 6 + bx, y + 6, 18, h - 12);

  c.font = `24px ${UI}`;
  c.fillStyle = "#ffffff";
  c.fillText(r.pcAnnounced
    ? "99%. The official PC version has been announced. Our final 1% is now 100% obsolete."
    : "99%. Out of respect for the source material, the final 1% has been delayed to Fall 2027.", 80, 470);

  const stats = [["Secrets found", `${r.found} of ${r.total}`], ["Frame rate", `${r.fps} FPS`], ["Status", "Still on PS5"]];
  stats.forEach(([k, v], i) => {
    const sx = 80 + i * 330;
    c.font = `20px ${UI}`;
    c.fillStyle = "#93a3e6";
    c.fillText(k, sx, 535);
    c.font = `bold 30px ${UI}`;
    c.fillStyle = "#ffffff";
    c.fillText(v, sx, 572);
  });

  c.font = `20px ${UI}`;
  c.fillStyle = "#93a3e6";
  c.textAlign = "right";
  c.fillText(`${location.host}  ·  the fork they missed`, 1120, 608);
  return canvas;
}

export function initShare({ root, getResult }) {
  const copy = root.querySelector(".share-copy");
  const post = root.querySelector(".share-post");
  const save = root.querySelector(".share-save");
  const url = `${location.origin}/`;

  const refreshPost = () => {
    const params = new URLSearchParams({ text: shareText(getResult()), url });
    post.href = `https://x.com/intent/tweet?${params}`;
  };
  post.addEventListener("pointerdown", refreshPost);
  post.addEventListener("focus", refreshPost);
  post.addEventListener("click", () => {
    refreshPost();
    unlock("share", "Posted. Now everyone knows you waited. Solidarity.");
  });

  copy.addEventListener("click", async () => {
    const text = `${shareText(getResult())} ${url}`;
    try {
      await navigator.clipboard.writeText(text);
      copy.textContent = "Copied";
      setTimeout(() => { copy.textContent = "Copy result"; }, 1800);
      unlock("share", "Copied. Paste it somewhere people are still waiting.");
    } catch {
      say(`Your browser blocked copying. Here it is: ${text}`, { timeout: 15000 });
    }
  });

  save.addEventListener("click", () => {
    drawCard(getResult()).toBlob((blob) => {
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = "project-3008-result.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 2000);
      unlock("share", "Saved. A picture of a progress bar. Frame it.");
    }, "image/png");
  });
}
