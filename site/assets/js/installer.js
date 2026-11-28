// Project 3008: the setup wizard.
// Six pages, one progress bar, and a reaction for everything in between.

import { ICONS, CLIP, sleep, scaled, clock, formatDuration, say } from "./core.js";
import { unlock, count, TOTAL } from "./achievements.js";
import { registerWindow, openDialog, openSecrets, shake, setTaskLabel } from "./desktop.js";
import { runGame } from "./game.js";
import { sound, startHdd, stopHdd, startHoldMusic, stopHoldMusic, isMuted } from "./audio.js";
import { initShare } from "./share.js";

const STEPS = ["welcome", "license", "hardware", "files", "install", "finish"];
const FALL_2027 = Date.UTC(2027, 8, 23, 6, 1); // the September equinox

/* ---------- Side banner (pixel art, 4px per pixel) ---------- */

const SIDE_ART = (() => {
  const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const sky = [
    [0, 18, "#06125c"], [18, 12, "#0b1f8c"], [30, 8, "#16409a"], [38, 6, "#2b62a8"],
    [44, 4, "#5a8db4"], [48, 3, "#c98a4b"], [51, 4, "#eea24a"],
  ].map(([y, h, c]) => r(0, y, 41, h, c)).join("");
  const sunRows = [[45, 15, 5], [46, 13, 9], [47, 12, 11], [48, 11, 13], [49, 11, 13], [50, 10, 15], [51, 10, 15], [52, 10, 15], [53, 10, 15], [54, 10, 15]];
  const sun = sunRows.map(([y, x, w]) => r(x, y, w, 1, "#ffc56b")).join("");
  const sea = r(0, 55, 41, 29, "#081a52") + r(0, 55, 41, 1, "#12307a") +
    [[57, 11, 11], [60, 13, 7], [63, 14, 5], [67, 15, 3], [71, 16, 1]].map(([y, x, w]) => r(x, y, w, 1, "#e9a04f")).join("");
  const island = [[20, 81, 21, 3], [23, 79, 18, 2], [26, 78, 15, 1]].map(([x, y, w, h]) => r(x, y, w, h, "#020617")).join("");
  const trunk = [[31, 76, 8], [30, 68, 8], [29, 61, 7], [28, 55, 6]].map(([x, y, h]) => r(x, y, 2, h, "#020617")).join("");
  const fronds = [
    [22, 52, 7], [19, 53, 4], [17, 54, 2], [16, 55, 1], [30, 52, 7], [36, 53, 3], [38, 54, 2], [40, 55, 1],
    [24, 50, 5], [22, 49, 3], [30, 50, 5], [34, 49, 3], [27, 51, 4], [26, 48, 2], [32, 47, 2],
  ].map(([x, y, w]) => r(x, y, w, 1, "#020617")).join("");
  return `<svg viewBox="0 0 41 84" preserveAspectRatio="xMidYMax slice" shape-rendering="crispEdges">${sky}${sun}${sea}${island}${trunk}${fronds}
    <text x="4.6" y="15.6" font-family="Times New Roman, serif" font-style="italic" font-weight="bold" font-size="11" fill="#000">3008</text>
    <text x="4" y="15" font-family="Times New Roman, serif" font-style="italic" font-weight="bold" font-size="11" fill="#fff">3008</text>
    <text x="4.2" y="21" font-family="Tahoma, sans-serif" font-size="3.1" fill="#c9d3ff">the fork they missed</text></svg>`;
})();

/* ---------- Content ---------- */

const GPUS = [
  { id: "rtx5090", name: "GeForce RTX 5090", spec: "32 GB, 575 W", line: (f) => `Estimated performance: ${f} FPS. The bottleneck isn't your GPU. It's the concept.` },
  { id: "rx9070", name: "Radeon RX 9070 XT", spec: "16 GB", line: (f) => `Estimated performance: ${f} FPS. Different team, same result.` },
  { id: "igpu", name: "Integrated graphics", spec: "Shared memory", line: (f) => `Estimated performance: ${f} FPS. Honestly, no difference.` },
  { id: "mac", name: "A Mac", spec: "Any year", line: (f) => `Estimated performance: ${f} FPS. More than a Mac has ever been promised.` },
  { id: "potato", name: "A potato", spec: "Russet, organic", line: (f) => `Estimated performance: ${f} FPS. The potato is doing its best. Respect the potato.` },
  { id: "ps5", name: "A PS5 taped to a PC", spec: "Duct tape included", special: true },
];

const CHECKS = [
  ["Checking processor", "OK"],
  ["Checking memory", "OK"],
  ["Checking graphics", "OK"],
  ["Checking disk space", "OK"],
  ["Checking patience", "INSUFFICIENT"],
  ["Checking for a lawyer", "NOT FOUND"],
];

const ROOT = "C:\\Program Files\\Definitely Legal\\Project 3008\\";

const LOG = [
  [0, "Creating folders", "data\\"],
  [3, "Extracting palm_trees.pak", "data\\palm_trees.pak"],
  [7, "Extracting palm_trees_final_FINAL.pak", "data\\palm_trees_final_FINAL.pak"],
  [11, "Decrypting sunsets", "data\\sky\\sunsets.bin"],
  [15, "Copying Florida (1 of 1)", "data\\world\\florida.map"],
  [20, "Recompiling flamingo AI. This may take a while", "bin\\flamingo_ai.dll"],
  [26, "Asking Take-Two for permission", "legal\\permission.request"],
  [33, "No reply. Proceeding anyway", "legal\\permission.request"],
  [38, "Teaching traffic to drive (partly successful)", "bin\\traffic.dll"],
  [44, "Hiring a lawyer", "legal\\lawyer.exe"],
  [49, "Lawyer not found. Continuing without one", "legal\\lawyer.exe"],
  [54, "Restoring forks 1 to 3,007 (failed)", "forks\\"],
  [60, "Installing 5 FPS", "bin\\framerate.dll"],
  [65, "Optimizing frame pacing", "bin\\framerate.dll"],
  [69, "Frame pacing could not be optimized. Skipping", "bin\\framerate.dll"],
  [74, "Writing registry key HKLM\\Software\\Project3008\\Hope = 1", "registry"],
  [79, "Deferring shader compilation to first launch, as is tradition", "shaders\\cache.bin"],
  [84, "Verifying integrity. None found", "bin\\"],
  [89, "Registering delay.dll", "bin\\delay.dll"],
  [93, "Almost there", "bin\\delay.dll"],
  [96, "Really almost there", "bin\\delay.dll"],
];

const TIPS = (fps) => [
  `Tip: the game runs at ${fps} FPS on every graphics card. We tested.`,
  "Tip: switching tabs won't make this faster. We checked.",
  "Did you know? PC players waited 19 months for GTA V.",
  "Tip: some old cheat codes still work here. You know the ones.",
  "Did you know? The leaked PC builds ran at 2 to 5 FPS. We matched them, faithfully.",
  "Tip: the Cancel button is mostly decorative.",
  "Did you know? This installer is 0% game and 100% jokes.",
];

const ETA = [
  [0, "Calculating…"], [8, "About 2 minutes"], [25, "About 11 seconds"], [40, "About 4 years"],
  [55, "About 40 seconds"], [70, "About 3 seconds"], [90, "Less than a second"], [99, "Any moment now"],
];

const CLOSE_LINES = [
  "Closing has been delayed.",
  "Still delayed.",
  "You can't close something that never fully opened.",
  "Okay, that one tickled.",
];

/* ---------- File verdicts ---------- */

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} bytes`;
  const units = ["KB", "MB", "GB", "TB"];
  let n = bytes / 1024;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n < 10 ? 1 : 0)} ${units[i]}`;
}

function judgeFile(file, fps) {
  const name = file.name.toLowerCase();
  const ext = name.includes(".") ? name.split(".").pop() : "";
  const size = formatSize(file.size);
  if (/crack|keygen|repack|torrent|warez/.test(name)) return ["Bold of you to bring that here. Setup has seen nothing. Setup knows nothing.", "exe"];
  if (["exe", "msi", "bat", "cmd", "scr", "com"].includes(ext)) return ["Is that a crack? Please don't run cracks. We're a web page, and even we're worried.", "exe"];
  if (["iso", "pkg", "img", "dmg"].includes(ext)) return ["A disc image! Checking region: Florida. Checking contents: vibes. Not GTA VI."];
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return ["An archive! Opening it… it's not GTA VI. It's never GTA VI."];
  if (["png", "jpg", "jpeg", "gif", "heic", "webp", "bmp"].includes(ext)) return [`That's a picture. GTA VI is more of a moving picture. At ${fps} FPS, admittedly, close.`];
  if (["mp4", "mov", "mkv", "webm", "avi"].includes(ext)) return ["A video. Is it the trailer? We've seen the trailer. Everyone has seen the trailer."];
  if (["pdf", "doc", "docx", "pages", "txt", "md", "rtf"].includes(ext)) return ["A document. Is it your resignation letter? Respect. Still not GTA VI."];
  if (["mp3", "wav", "m4a", "flac", "ogg"].includes(ext)) return ["An audio file. Nice. We were expecting a lot more Florida, though."];
  if (["js", "ts", "py", "rs", "go", "c", "cpp", "h", "java", "cs", "swift"].includes(ext)) return ["Source code. Are you trying to port it yourself? Join the other 3,007."];
  if (file.size === 0) return ["This file is empty. Honestly, the closest match so far."];
  if (file.size > 50 * 1024 ** 3) return [`${size}. Now that's a big file. Still not GTA VI, but we respect the commitment.`];
  return [`${size}. The game is slightly bigger. Also, this is not the game.`];
}

/* ---------- The wizard ---------- */

export function initInstaller({ fps, status = {} }) {
  const announced = Boolean(status.pcAnnounced);
  const pcDate = status.pcReleaseDate ? Date.parse(`${status.pcReleaseDate}T00:00:00Z`) : NaN;
  const countdownTo = announced && Number.isFinite(pcDate) ? pcDate : FALL_2027;
  const win = document.getElementById("installer");
  const $ = (sel, root = win) => root.querySelector(sel);
  const pages = Object.fromEntries(STEPS.map((s) => [s, $(`[data-step="${s}"]`)]));
  const back = $(".btn-back");
  const next = $(".btn-next");
  const cancel = $(".btn-cancel");

  const state = {
    step: "welcome",
    accepted: false,
    gpu: false,
    triedGpus: new Set(),
    fileOffered: false,
    installStarted: false,
    waitStart: 0,
    waitTimer: 0,
    closes: 0,
    minimized: false,
  };

  // Icons and art
  for (const el of win.querySelectorAll('[data-icon="floppy"]')) el.innerHTML = ICONS.floppy(el.classList.contains("head-icon") ? 32 : 16);
  for (const el of win.querySelectorAll(".side-art")) el.innerHTML = SIDE_ART;

  /* ----- Window behavior ----- */

  registerWindow(win, {
    label: "Project 3008 Setup",
    onClose() {
      shake(win);
      sound("deny");
      unlock("close", CLOSE_LINES[Math.min(state.closes++, CLOSE_LINES.length - 1)]);
    },
    onMinimize() {
      if (!state.minimized) say(`Out of sight. Still ${fps} FPS.`);
      state.minimized = true;
    },
    onMaximize(_, maximized) {
      say(maximized ? `Maximum performance mode: ${fps} FPS.` : `Minimum performance mode: also ${fps} FPS.`);
    },
    onOffscreen() {
      unlock("drag", "Hiding it won't make it go away. Nothing does.");
    },
  });

  /* ----- Navigation ----- */

  function setButtons() {
    const s = state.step;
    back.disabled = ["welcome", "install", "finish"].includes(s);
    next.innerHTML = s === "finish" ? "<u>F</u>inish" : "<u>N</u>ext&nbsp;&gt;";
    next.disabled = (s === "license" && !state.accepted) || (s === "hardware" && !state.gpu) || s === "install";
    cancel.disabled = s === "finish";
  }

  function show(step) {
    state.step = step;
    for (const [name, el] of Object.entries(pages)) el.hidden = name !== step;
    win.querySelector(".pages").scrollTop = 0;
    setButtons();
    pages[step].querySelector("h2")?.focus({ preventScroll: true });
    enter[step]?.();
  }

  next.addEventListener("click", () => {
    const s = state.step;
    if (s === "welcome") {
      if (!sessionStorage.getItem("p3008.start")) sessionStorage.setItem("p3008.start", String(Date.now()));
      sound("startup");
      unlock("welcome", "Here we go again. Thirteen years of waiting, and now a progress bar.");
    }
    if (s === "files" && !state.fileOffered) {
      say("No files? Nobody has them. Continuing anyway.");
    }
    if (s === "finish") return finish();
    show(STEPS[STEPS.indexOf(s) + 1]);
  });

  back.addEventListener("click", () => show(STEPS[Math.max(0, STEPS.indexOf(state.step) - 1)]));

  cancel.addEventListener("click", () => {
    if (state.step === "install") {
      sound("deny");
      unlock("cancel", "Cancel is unavailable during installation. So is installation, technically.");
      return;
    }
    openDialog({
      title: "Exit Setup",
      icon: "question",
      text: ["Setup is not complete. If you exit now, you'll have waited 13 years for nothing.", "Exit Setup?"],
      buttons: [
        { label: "Keep waiting", isDefault: true },
        {
          label: "Exit Setup",
          onClick(dialog) {
            dialog.update({
              icon: "warn",
              text: ["Exiting has been delayed to Fall 2027.", "Setup will now continue, out of habit."],
              buttons: [{ label: "OK", isDefault: true }],
            });
            unlock("cancel");
          },
        },
      ],
    });
  });

  // Enter presses the default button, like it did in 1999.
  win.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.target.closest("button, a, .eula") && !next.disabled) {
      e.preventDefault();
      next.click();
    }
  });

  /* ----- Page behavior ----- */

  const enter = {};

  // License
  {
    const eula = $(".eula");
    const radios = [...win.querySelectorAll('input[name="eula"]')];
    let shownAt = 0;
    let reachedEnd = false;
    let readTimer = 0;

    enter.license = () => {
      shownAt = performance.now();
      clearTimeout(readTimer);
      readTimer = setTimeout(() => {
        if (state.step === "license") {
          unlock("eula_read", "Thirty seconds reading a license agreement. Your lawyer would be proud. You don't have a lawyer.");
        }
      }, scaled(30_000));
    };

    eula.addEventListener("scroll", () => {
      if (reachedEnd || eula.scrollTop + eula.clientHeight < eula.scrollHeight - 6) return;
      reachedEnd = true;
      radios.forEach((r) => (r.disabled = false));
      if (performance.now() - shownAt < 3000) {
        unlock("eula_speed", "You didn't read it. Nobody does. That's how they get you.");
      }
    });

    for (const radio of radios) {
      radio.addEventListener("change", () => {
        state.accepted = radio.value === "yes" && radio.checked;
        if (radio.value === "no" && radio.checked) say("Bold. Unfortunately, there's no other way to wait.");
        setButtons();
      });
    }
  }

  // Hardware
  {
    const grid = $(".gpu-grid");
    const log = $(".check-log");
    const estimate = $(".estimate");
    let checked = false;

    for (const gpu of GPUS) {
      const label = document.createElement("label");
      label.innerHTML = `<input type="radio" name="gpu" value="${gpu.id}"><span><span class="gpu-name"></span><span class="gpu-spec"></span></span>`;
      label.querySelector(".gpu-name").textContent = gpu.name;
      label.querySelector(".gpu-spec").textContent = gpu.spec;
      grid.append(label);
    }

    enter.hardware = async () => {
      if (checked) return;
      checked = true;
      for (const [what, result] of CHECKS) {
        await sleep(320);
        log.textContent += `${what.padEnd(26, ".")} ${result}\n`;
      }
    };

    grid.addEventListener("change", async (e) => {
      const gpu = GPUS.find((g) => g.id === e.target.value);
      if (!gpu) return;
      state.gpu = true;
      state.triedGpus.add(gpu.id);
      setButtons();

      if (gpu.special) {
        estimate.textContent = "Estimated performance: 60 FPS.";
        await sleep(1300);
        if (grid.querySelector("input:checked")?.value !== "ps5") return;
        estimate.innerHTML = `<s>60 FPS.</s> Wait. That's just a PS5 with extra steps. Estimated performance: ${fps} FPS.`;
        unlock("ps5", "You taped a PS5 to a PC. That isn't a port. That's a hostage situation.");
      } else {
        estimate.textContent = gpu.line(fps);
      }
      if (state.triedGpus.size >= 3) {
        unlock("five_fps", `Three graphics cards, one result: ${fps} FPS. Consistency is a feature.`);
      }
    });
  }

  // Game files
  {
    const zone = $(".dropzone");
    const input = $(".file-input");
    const verdict = $(".verdict");

    async function offer(file) {
      if (!file) return;
      verdict.innerHTML = `<span class="checking"></span>`;
      verdict.firstChild.textContent = `Checking “${file.name}” (${formatSize(file.size)})…`;
      await sleep(1000);
      const [line, special] = judgeFile(file, fps);
      verdict.textContent = line;
      state.fileOffered = true;
      if (special === "exe") unlock("exe", line);
      else unlock("byo_file", "Setup looked at the file's name and size. Nothing else. We're a web page, not a pirate.");
    }

    $(".browse").addEventListener("click", () => input.click());
    input.addEventListener("change", () => {
      offer(input.files[0]);
      input.value = "";
    });
    zone.addEventListener("dragover", (e) => {
      e.preventDefault();
      zone.classList.add("over");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("over");
      offer(e.dataTransfer.files[0]);
    });
    // Dropping a file anywhere else shouldn't open it in the browser.
    for (const type of ["dragover", "drop"]) document.addEventListener(type, (e) => e.preventDefault());
  }

  // Installing
  {
    const page = pages.install;
    const action = $(".install-action", page);
    const filePath = $(".install-file", page);
    const bar = $(".progress", page);
    const fill = $(".progress-fill", page);
    const pct = $(".pct", page);
    const eta = $(".eta", page);
    const log = $(".install-log", page);
    const waiting = $(".waiting", page);
    const tip = $(".tip", page);

    function render(p) {
      const inner = bar.clientWidth - 6;
      fill.style.width = `${Math.floor((inner * p) / 100 / 11) * 11}px`;
      const whole = Math.floor(p);
      pct.textContent = `${whole}%`;
      bar.setAttribute("aria-valuenow", String(whole));
      eta.textContent = `Time remaining: ${[...ETA].reverse().find(([at]) => p >= at)[1]}`;
      setTaskLabel(win, `Project 3008 Setup (${whole}%)`);
    }

    function addLog(text, file) {
      action.textContent = `${text}…`;
      filePath.textContent = ROOT + file;
      const line = document.createElement("div");
      line.textContent = text;
      log.append(line);
      while (log.children.length > 7) log.firstElementChild.remove();
    }

    enter.install = async () => {
      if (state.installStarted) return;
      state.installStarted = true;

      const tips = TIPS(fps);
      let t = 0;
      tip.textContent = tips[0];
      const tipTimer = setInterval(() => { tip.textContent = tips[++t % tips.length]; }, scaled(4500));
      startHdd();

      let p = 0;
      let li = 0;
      while (p < 99) {
        let inc, wait;
        if (CLIP) {
          [inc, wait] = p < 30 ? [2, 140] : p < 62 ? [1.6, 200] : p < 90 ? [2.5, 130] : [0.5, 300];
        } else if (p < 30) { inc = 1 + Math.random() * 2; wait = 160; }
        else if (p < 62) { inc = 0.5 + Math.random() * 1.5; wait = Math.random() < 0.08 ? 1400 : 260; }
        else if (p < 90) { inc = 1 + Math.random() * 2.5; wait = 150; }
        else { inc = 0.3 + Math.random() * 0.6; wait = 380; }
        p = Math.min(99, p + inc);
        render(p);
        while (li < LOG.length && LOG[li][0] <= p) { addLog(LOG[li][1], LOG[li][2]); li++; }
        await sleep(wait);
      }
      addLog("Finishing up", "bin\\delay.dll");
      render(99);
      await sleep(1700);
      stopHdd();
      clearInterval(tipTimer);
      reached99();
    };

    function reached99() {
      state.waitStart = clock();
      state.waitTimer = setInterval(tickWaiting, 250);
      openDialog({
        title: "Project 3008 Setup",
        icon: "warn",
        text: announced
          ? [
            "The official PC version has been announced. Out of respect for it, our final 1% is now 100% obsolete.",
            "We know many of you were looking forward to the last 1%. So were we. Thank you for your patience.",
          ]
          : [
            "Out of respect for the source material, the final 1% has been delayed to Fall 2027.",
            "We know many of you were looking forward to the last 1%. Thank you for your patience.",
          ],
        buttons: [
          { label: announced ? "Wait anyway" : "Wait for Fall 2027", isDefault: true, onClick(d) { d.close(); showWaiting(); } },
          { label: "Launch anyway", onClick(d) { d.close(); launch(); } },
        ],
        onClose(d) { d.close(); showWaiting(); },
      });
      setTimeout(() => unlock("delay", announced
        ? "The final 1%, made obsolete by the real thing. Honestly, the best possible ending."
        : "The final 1%, delayed. You knew this was coming. Everyone knew this was coming."), 1500);
    }

    function showWaiting() {
      log.hidden = true;
      waiting.hidden = false;
      action.textContent = countdownTo === FALL_2027 ? "Waiting for Fall 2027…" : "Waiting for the official PC version…";
      tip.textContent = announced
        ? "Tip: the official PC version is coming. You can still launch ours at 99%. It's worse."
        : "Tip: you can launch at 99%. Rockstar would never. We would.";
      startHoldMusic();
      nowPlaying();
      tickWaiting();
      $(".launch-anyway", page).focus();
    }

    function tickWaiting() {
      const left = Math.max(0, countdownTo - Date.now());
      const days = Math.floor(left / 86_400_000);
      $(".countdown", page).textContent = left > 0 ? `${days} days, ${formatDuration(left % 86_400_000)}` : "It's out. Go play it. Seriously.";
      const waited = clock() - state.waitStart;
      $(".waited", page).textContent = `You've been waiting at 99% for ${formatDuration(waited)}.`;
      if (waited >= 600_000) {
        unlock("wait10", "Ten minutes at 99%. PC players waited 19 months for GTA V. You're doing great.");
      }
    }

    function nowPlaying() {
      $(".now-playing", page).textContent = isMuted()
        ? "♪ The hold music is muted. Your wait is still important to us."
        : "♪ Now playing: hold music. Your wait is important to us.";
    }
    document.addEventListener("sound:change", nowPlaying);

    $(".launch-anyway", page).addEventListener("click", launch);
  }

  /* ----- Launch, crash, finish ----- */

  async function launch() {
    clearInterval(state.waitTimer);
    stopHoldMusic();
    win.hidden = false;
    await runGame({ fps });
    show("finish");
  }

  const result = () => {
    const start = Number(sessionStorage.getItem("p3008.start")) || performance.timeOrigin;
    return { waited: Date.now() - start, found: count(), total: TOTAL, fps, pcAnnounced: announced };
  };

  function fillResults() {
    const r = result();
    $(".r-time").textContent = formatDuration(r.waited, { long: true });
    $(".r-secrets").textContent = `${r.found} of ${r.total}`;
    $(".r-fps").textContent = `${fps} FPS`;
  }

  enter.finish = () => {
    setTaskLabel(win, "Project 3008 Setup (99%)");
    fillResults();
  };
  document.addEventListener("secrets:change", () => state.step === "finish" && fillResults());
  initShare({ root: pages.finish, getResult: result });

  function finish() {
    if ($(".visit-site").checked) window.open("https://b4rb13.space", "_blank", "noopener");
    openDialog({
      title: "Project 3008 Setup",
      icon: "question",
      text: [
        "Thanks for waiting with us.",
        `You found ${count()} of ${TOTAL} secrets. The rest are still out there, waiting. You know how that feels.`,
      ],
      buttons: [
        { label: "Find more secrets", isDefault: true, onClick(d) { d.close(); openSecrets(); } },
        { label: "Start over", onClick(d) { d.close(); sessionStorage.removeItem("p3008.start"); location.assign(location.pathname); } },
      ],
    });
  }

  // The day the real thing is announced
  if (announced) {
    const when = status.pcReleaseLabel || (Number.isFinite(pcDate)
      ? new Date(pcDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" })
      : "");
    const news = $(".news");
    news.textContent = `Update: the official PC version has been announced${when ? ` for ${when}` : ""}. Project 3008 remains unofficial, unnecessary and ${fps} FPS.`;
    news.hidden = false;
    if (Number.isFinite(pcDate)) $(".countdown-label").textContent = "The official PC version arrives in";
    setTimeout(() => say("The official PC version has been announced. Project 3008 is now 100% obsolete. Installing anyway is encouraged.", { title: "News" }), 1500);
  }

  show("welcome");
}
