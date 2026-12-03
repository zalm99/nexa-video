/**
 * Musik latar dan efek suara buatan sendiri (sintesis), tanpa lisensi pihak ketiga.
 * Hasil disimpan di public/music dan public/sfx; hanya dibuat sekali.
 */
import path from "node:path";
import { PUBLIC, exists, run, writeAtomic } from "./lib.ts";

const SR = 44100;

function toWav(left: Float32Array, right: Float32Array): Buffer {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + i * 4);
  }
  return buf;
}

async function encode(file: string, l: Float32Array, r: Float32Array) {
  const mp3 = await run("ffmpeg", ["-v", "error", "-f", "wav", "-i", "pipe:0", "-b:a", "160k", "-f", "mp3", "pipe:1"], toWav(l, r));
  writeAtomic(file, mp3);
}

const midi = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** Noise deterministik (tidak berubah antar render). */
function noiseGen(seed = 1) {
  let x = seed;
  return () => {
    x = (x * 16807) % 2147483647;
    return (x / 2147483647) * 2 - 1;
  };
}

/**
 * Beat lo-fi/funky 96 BPM, 20 detik, bisa di-loop:
 * kick + snare + hi-hat swing, bass, stab chord electric piano, dan pad tipis.
 */
function music() {
  const bpm = 96;
  const beat = 60 / bpm;
  const bar = beat * 4;
  const chords = [
    [57, 60, 64, 67], // Am7
    [53, 57, 60, 64], // Fmaj7
    [48, 52, 55, 59], // Cmaj7
    [55, 59, 62, 65], // G7
  ];
  const bars = 8;
  const n = Math.round(bar * bars * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const noise = noiseGen(3);
  let hp = 0;
  let prev = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const barIdx = Math.floor(t / bar);
    const chord = chords[barIdx % 4];
    const tb = t % bar; // posisi dalam bar
    const tBeat = t % beat;
    const beatIdx = Math.floor(tb / beat);

    // kick: ketukan 1 & 3, plus "and" ketukan 3
    let kick = 0;
    for (const k of [0, 2, 2.5]) {
      const dt = tb - k * beat;
      if (dt >= 0 && dt < 0.35) kick += Math.sin(2 * Math.PI * (50 + 90 * Math.exp(-dt * 30)) * dt) * Math.exp(-dt * 9);
    }
    // snare: ketukan 2 & 4 (noise + nada)
    let snare = 0;
    if (beatIdx === 1 || beatIdx === 3) {
      const dt = tBeat;
      snare = (noise() * 0.7 + Math.sin(2 * Math.PI * 190 * dt) * 0.4) * Math.exp(-dt * 16);
    }
    // hi-hat: seperdelapan dengan swing
    const eighth = beat / 2;
    const swing = 0.06;
    const e = Math.floor(tb / eighth);
    const eStart = e * eighth + (e % 2 ? swing : 0);
    const dh = tb - eStart;
    const raw = noise();
    hp = 0.6 * (hp + raw - prev); // high-pass sederhana
    prev = raw;
    const hat = dh >= 0 ? hp * Math.exp(-dh * (e % 2 ? 60 : 40)) * (e % 2 ? 0.6 : 1) : 0;

    // bass: root, pola sinkop
    const root = midi(chord[0] - 24);
    const bassHits = [0, 1.5, 2, 3.5];
    let bass = 0;
    for (const b of bassHits) {
      const dt = tb - b * beat;
      if (dt >= 0 && dt < beat * 1.2) {
        const f = b === 3.5 ? root * 2 : root;
        bass += (Math.sin(2 * Math.PI * f * dt) + 0.25 * Math.sin(4 * Math.PI * f * dt)) * Math.exp(-dt * 2.5);
      }
    }
    // stab electric piano di "and" ketukan 2 dan 4
    let keys = 0;
    for (const k of [1.5, 3.5]) {
      const dt = tb - k * beat;
      if (dt >= 0 && dt < 0.8) {
        for (const note of chord) {
          const f = midi(note);
          keys += (Math.sin(2 * Math.PI * f * dt) + 0.35 * Math.sin(2 * Math.PI * f * 2 * dt) * Math.exp(-dt * 8)) * Math.exp(-dt * 4.5);
        }
      }
    }
    // pad tipis di belakang
    let pad = 0;
    for (const note of chord) pad += Math.sin(2 * Math.PI * midi(note + 12) * t);
    const padEnv = Math.min(1, tb / 0.3) * Math.min(1, (bar - tb) / 0.3);

    const mono = kick * 0.55 + snare * 0.22 + bass * 0.2 + keys * 0.05 + pad * 0.012 * padEnv;
    L[i] = (mono + hat * 0.07) * 0.75;
    R[i] = (mono + hat * 0.05 + keys * 0.01) * 0.75;
  }
  // gema tipis untuk ruang
  const d = Math.floor(beat * 0.75 * SR);
  for (let i = d; i < n; i++) {
    L[i] += R[i - d] * 0.18;
    R[i] += L[i - d] * 0.18;
  }
  return [L, R] as const;
}

/** "Wuss" saat kamera pindah: noise yang disaring naik-turun. */
function whoosh() {
  const n = Math.floor(0.45 * SR);
  const L = new Float32Array(n);
  const noise = noiseGen(9);
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const p = t / 0.45;
    const cutoff = 0.02 + 0.25 * Math.sin(Math.PI * p);
    lp += cutoff * (noise() - lp);
    L[i] = lp * Math.sin(Math.PI * p) * 1.6;
  }
  return [L, L] as const;
}

/** "Pop" kecil untuk emoji reaksi. */
function pop() {
  const n = Math.floor(0.12 * SR);
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    L[i] = Math.sin(2 * Math.PI * (500 + 900 * (t / 0.12)) * t) * Math.exp(-t * 40) * 0.5;
  }
  return [L, L] as const;
}

/** "Dun dun!" dramatis. */
function sting() {
  const n = Math.floor(1.1 * SR);
  const L = new Float32Array(n);
  const hits = [
    { at: 0, f: 98 },
    { at: 0.32, f: 92.5 },
  ];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let v = 0;
    for (const h of hits) {
      const dt = t - h.at;
      if (dt < 0) continue;
      for (const m of [1, 2, 3, 4]) v += (Math.sin(2 * Math.PI * h.f * m * dt) / m) * Math.exp(-dt * (h.at ? 2.2 : 5));
    }
    L[i] = v * 0.4;
  }
  return [L, L] as const;
}

/** Kilau berdenting untuk aksi pamer/pidato/outro. */
function sparkle() {
  const n = Math.floor(0.9 * SR);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const notes = [88, 91, 95, 100];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let l = 0;
    let r = 0;
    notes.forEach((note, k) => {
      const dt = t - k * 0.07;
      if (dt < 0) return;
      const v = Math.sin(2 * Math.PI * midi(note) * dt) * Math.exp(-dt * 6) * 0.18;
      if (k % 2) r += v;
      else l += v;
      (k % 2 ? (l += v * 0.4) : (r += v * 0.4));
    });
    L[i] = l;
    R[i] = r;
  }
  return [L, R] as const;
}

/** Bunyi "gedebuk" saat Si Magang jatuh. */
function thud() {
  const n = Math.floor(0.6 * SR);
  const L = new Float32Array(n);
  let seed = 7;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    seed = (seed * 16807) % 2147483647;
    const noise = (seed / 2147483647) * 2 - 1;
    const f = 140 * Math.exp(-t * 9) + 45;
    L[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 7) * 0.9 + noise * Math.exp(-t * 40) * 0.35;
  }
  return [L, L] as const;
}

/** Bunyi "bip" digital untuk kartu teks layar. */
function blip() {
  const n = Math.floor(0.35 * SR);
  const L = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = t < 0.12 ? 880 : 1320;
    const tt = t < 0.12 ? t : t - 0.12;
    L[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-tt * 18) * 0.35;
  }
  return [L, L] as const;
}

export async function ensureAudioAssets() {
  const items = [
    ["music/nexa-lofi-beat.mp3", music],
    ["sfx/thud.mp3", thud],
    ["sfx/blip.mp3", blip],
    ["sfx/whoosh.mp3", whoosh],
    ["sfx/pop.mp3", pop],
    ["sfx/sting.mp3", sting],
    ["sfx/sparkle.mp3", sparkle],
  ] as const;
  for (const [rel, make] of items) {
    const file = path.join(PUBLIC, rel);
    if (exists(file)) continue;
    console.log(`  ♪ membuat ${rel}`);
    const [l, r] = make();
    await encode(file, l, r);
  }
  return {
    music: "music/nexa-lofi-beat.mp3",
    sfx: {
      thud: "sfx/thud.mp3",
      blip: "sfx/blip.mp3",
      whoosh: "sfx/whoosh.mp3",
      pop: "sfx/pop.mp3",
      sting: "sfx/sting.mp3",
      sparkle: "sfx/sparkle.mp3",
    },
  };
}
