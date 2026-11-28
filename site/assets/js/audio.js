// Project 3008: every sound here is synthesized in your browser, live.
// There are no audio files. Nothing is downloaded. Not even the beeps.

const KEY = "p3008.muted";
const VOLUME = 0.32;

let ctx = null;
let master = null;
let noiseBuffer = null;
let muted = (() => {
  if (new URLSearchParams(location.search).has("clip")) return false;
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
})();

/* ---------- Setup ---------- */

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : VOLUME;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

// Browsers only allow sound after you interact with the page.
for (const type of ["pointerdown", "keydown"]) {
  addEventListener(type, ensure, { capture: true, passive: true });
}

// Every button clicks. Like it did in 1999.
addEventListener("pointerdown", (e) => {
  if (e.button === 0 && e.target.closest?.("button:not(:disabled), .button")) sound("click");
}, { capture: true, passive: true });

export const isMuted = () => muted;

export function setMuted(value) {
  muted = value;
  try { localStorage.setItem(KEY, value ? "1" : "0"); } catch { /* fine */ }
  if (master) master.gain.setTargetAtTime(value ? 0 : VOLUME, ctx.currentTime, 0.02);
  document.dispatchEvent(new CustomEvent("sound:change", { detail: { muted: value } }));
}

/* ---------- Building blocks ---------- */

function tone({ freq, type = "square", at = 0, dur = 0.1, vol = 0.2, slide, attack = 0.005, release = 0.04, dest }) {
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.setValueAtTime(vol, t + Math.max(attack, dur - release));
  g.gain.linearRampToValueAtTime(0, t + dur);
  osc.connect(g).connect(dest || master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise({ at = 0, dur = 0.05, vol = 0.2, type = "bandpass", freq = 2000, q = 1, sweep, dest }) {
  if (!noiseBuffer) {
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  if (sweep) filter.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(g).connect(dest || master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

/* ---------- Sound effects ---------- */

const SOUNDS = {
  click() {
    noise({ dur: 0.012, vol: 0.12, type: "highpass", freq: 3500 });
  },
  pop() {
    tone({ freq: 880, slide: 1320, type: "sine", dur: 0.07, vol: 0.1 });
  },
  secret() {
    [784, 988, 1175, 1568].forEach((f, i) => tone({ freq: f, at: i * 0.07, dur: 0.1, vol: 0.09 }));
    tone({ freq: 1568, type: "triangle", at: 0.28, dur: 0.35, vol: 0.12, release: 0.3 });
  },
  exclaim() {
    tone({ freq: 880, type: "triangle", dur: 0.38, vol: 0.28, release: 0.3 });
    tone({ freq: 440, type: "sine", dur: 0.38, vol: 0.18, release: 0.3 });
    tone({ freq: 659, type: "triangle", at: 0.16, dur: 0.5, vol: 0.26, release: 0.42 });
  },
  question() {
    tone({ freq: 660, type: "triangle", dur: 0.14, vol: 0.22 });
    tone({ freq: 990, type: "triangle", at: 0.1, dur: 0.28, vol: 0.2, release: 0.22 });
  },
  error() {
    tone({ freq: 220, dur: 0.16, vol: 0.14 });
    tone({ freq: 165, at: 0.11, dur: 0.28, vol: 0.14, release: 0.2 });
  },
  deny() {
    tone({ freq: 140, dur: 0.12, vol: 0.12, type: "sawtooth" });
  },
  startup() {
    [60, 64, 67, 71, 74].forEach((n, i) => {
      tone({ freq: midi(n), type: "triangle", at: i * 0.09, dur: 1.9 - i * 0.09, vol: 0.07, attack: 0.25, release: 1.1 });
      tone({ freq: midi(n - 12), type: "sine", at: i * 0.09, dur: 1.9 - i * 0.09, vol: 0.05, attack: 0.3, release: 1.1 });
    });
    tone({ freq: midi(79), type: "sine", at: 0.5, dur: 1.2, vol: 0.05, slide: midi(84), attack: 0.2, release: 0.9 });
  },
  cheat() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ freq: f, at: i * 0.045, dur: 0.05, vol: 0.09 }));
  },
  cash() {
    tone({ freq: 1319, dur: 0.06, vol: 0.1 });
    tone({ freq: 1760, at: 0.06, dur: 0.06, vol: 0.1 });
    tone({ freq: 2093, at: 0.12, dur: 0.2, vol: 0.1, release: 0.15 });
  },
  jetpack() {
    noise({ dur: 1.4, vol: 0.25, type: "lowpass", freq: 300, sweep: 3000, q: 4 });
  },
  honk() {
    tone({ freq: 349, dur: 0.32, vol: 0.1, release: 0.05 });
    tone({ freq: 440, dur: 0.32, vol: 0.1, release: 0.05 });
  },
  squawk() {
    for (const at of [0, 0.16]) {
      tone({ freq: 900, slide: 1500, type: "sawtooth", at, dur: 0.06, vol: 0.08 });
      tone({ freq: 1500, slide: 700, type: "sawtooth", at: at + 0.06, dur: 0.08, vol: 0.08 });
      noise({ at, dur: 0.12, vol: 0.06, freq: 2200, q: 3 });
    }
  },
  stutter() {
    for (let i = 0; i < 4; i++) tone({ freq: 110, type: "sawtooth", at: i * 0.05, dur: 0.035, vol: 0.06 });
  },
  fan() {
    noise({ dur: 3.6, vol: 0.06, type: "lowpass", freq: 180, sweep: 1100, q: 0.7 });
  },
  crack() {
    noise({ dur: 0.05, vol: 0.4, freq: 3200, q: 2 });
    noise({ at: 0.07, dur: 0.04, vol: 0.3, freq: 2600, q: 2 });
  },
  peep() {
    tone({ freq: 2200, slide: 2900, type: "sine", at: 0.25, dur: 0.07, vol: 0.12 });
    tone({ freq: 2200, slide: 2900, type: "sine", at: 0.38, dur: 0.07, vol: 0.12 });
  },
};

export function sound(name) {
  if (muted || !ensure() || ctx.state !== "running") return;
  SOUNDS[name]?.();
}

/* ---------- Hard drive chatter (during installs) ---------- */

let hddTimer = 0;
export function startHdd() {
  stopHdd();
  const burst = () => {
    if (!muted && ensure() && ctx.state === "running") {
      const clicks = 1 + Math.floor(Math.random() * 4);
      for (let i = 0; i < clicks; i++) {
        noise({ at: i * (0.025 + Math.random() * 0.03), dur: 0.01, vol: 0.18, freq: 1200 + Math.random() * 1500, q: 6 });
      }
    }
    hddTimer = setTimeout(burst, 90 + Math.random() * 420);
  };
  burst();
}
export function stopHdd() {
  clearTimeout(hddTimer);
}

/* ---------- The engine, at 5 FPS ----------
   Its pitch only changes when a frame is drawn, so you can hear the frame rate. */

let engine = null;
export function startEngine() {
  if (!ensure() || engine) return;
  const t = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, t);
  out.gain.linearRampToValueAtTime(0.09, t + 0.3);
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 520;
  const a = ctx.createOscillator();
  const b = ctx.createOscillator();
  a.type = "sawtooth";
  b.type = "square";
  a.connect(filter);
  b.connect(filter);
  filter.connect(out).connect(master);
  a.start();
  b.start();
  engine = { a, b, out };
  setEngine(20);
}
export function setEngine(speed) {
  if (!engine) return;
  const f = 42 + speed * 0.85;
  const t = ctx.currentTime;
  engine.a.frequency.setValueAtTime(f, t);
  engine.b.frequency.setValueAtTime(f * 0.5 + 1.5, t);
}
export function holdEngine(silent) {
  if (!engine) return;
  engine.out.gain.setTargetAtTime(silent ? 0 : 0.09, ctx.currentTime, 0.03);
}
export function stopEngine() {
  if (!engine) return;
  const { a, b, out } = engine;
  engine = null;
  out.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
  a.stop(ctx.currentTime + 0.2);
  b.stop(ctx.currentTime + 0.2);
}

/* ---------- The crash: a stuck audio loop, then silence ---------- */

export function crashLoop() {
  if (muted || !ensure()) return;
  for (let i = 0; i < 14; i++) {
    const at = i * 0.085;
    tone({ freq: 96, type: "sawtooth", at, dur: 0.07, vol: 0.1, attack: 0.001, release: 0.005 });
    tone({ freq: 193, type: "square", at, dur: 0.07, vol: 0.05, attack: 0.001, release: 0.005 });
    noise({ at, dur: 0.07, vol: 0.05, freq: 900, q: 1 });
  }
}

/* ---------- Hold music ----------
   An original loop, played through a telephone-line filter.
   Your wait is important to us. */

const BAR = 2.0; // seconds
const CHORDS = [[48, 52, 55, 59], [45, 48, 52, 55], [50, 53, 57, 60], [43, 47, 50, 53]];
const MELODY = [
  [76, 79, 83, 79], [81, 79, 76, 72], [74, 77, 81, 84], [83, 81, 79, 77],
  [76, null, 79, 76], [72, 76, 81, 79], [77, 76, 74, 69], [71, 74, 79, null],
];

let hold = null;

export function startHoldMusic() {
  if (!ensure() || hold) return;
  const line = ctx.createBiquadFilter();
  line.type = "bandpass";
  line.frequency.value = 1100;
  line.Q.value = 0.55;
  const out = ctx.createGain();
  out.gain.value = 0.55;
  line.connect(out).connect(master);

  hold = { out, bar: 0, next: ctx.currentTime + 0.15, timer: 0 };
  const schedule = () => {
    while (hold && hold.next < ctx.currentTime + 0.6) {
      const t0 = hold.next - ctx.currentTime;
      const chord = CHORDS[hold.bar % 4];
      tone({ freq: midi(chord[0] - 12), type: "triangle", at: t0, dur: BAR * 0.48, vol: 0.2, dest: line });
      tone({ freq: midi(chord[0] - 12), type: "triangle", at: t0 + BAR / 2, dur: BAR * 0.48, vol: 0.18, dest: line });
      for (const n of chord.slice(1)) tone({ freq: midi(n + 12), type: "sine", at: t0, dur: BAR * 0.95, vol: 0.05, attack: 0.2, release: 0.5, dest: line });
      MELODY[hold.bar % 8].forEach((n, i) => {
        if (n) tone({ freq: midi(n), type: "triangle", at: t0 + i * (BAR / 4), dur: BAR / 4 - 0.03, vol: 0.14, dest: line });
      });
      hold.bar++;
      hold.next += BAR;
    }
  };
  schedule();
  hold.timer = setInterval(schedule, 150);
}

export function stopHoldMusic() {
  if (!hold) return;
  clearInterval(hold.timer);
  hold.out.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  const out = hold.out;
  hold = null;
  setTimeout(() => out.disconnect(), 400);
}
