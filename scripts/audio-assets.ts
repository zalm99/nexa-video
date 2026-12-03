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

/** Pad synthwave lembut 32 detik yang bisa di-loop: Am – F – C – G, plus arpeggio pelan. */
function music() {
  const bar = 4; // detik per akor
  const chords = [
    [57, 60, 64, 69], // Am
    [53, 57, 60, 65], // F
    [48, 55, 60, 64], // C
    [55, 59, 62, 67], // G
  ];
  const total = bar * chords.length * 2;
  const n = total * SR;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const ci = Math.floor(t / bar) % chords.length;
    const tc = t % bar;
    // crossfade halus antar akor supaya loop mulus
    const env = Math.min(1, tc / 0.8) * Math.min(1, (bar - tc) / 0.8) * 0.85 + 0.15;
    let l = 0;
    let r = 0;
    for (const note of chords[ci]) {
      const f = midi(note);
      // dua osilator sedikit didetune untuk lebar stereo
      l += Math.sin(2 * Math.PI * f * 0.998 * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * t);
      r += Math.sin(2 * Math.PI * f * 1.002 * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.003 * t);
    }
    const bass = Math.sin(2 * Math.PI * midi(chords[ci][0] - 12) * t) * 0.9;
    // arpeggio pelan: satu not per 0.5 detik, envelope pluck
    const step = Math.floor(t / 0.5);
    const tp = t % 0.5;
    const arpNote = chords[ci][step % 4] + 12;
    const arp = Math.sin(2 * Math.PI * midi(arpNote) * t) * Math.exp(-tp * 6) * 0.5;
    const wobble = 0.9 + 0.1 * Math.sin(2 * Math.PI * 0.25 * t);
    L[i] = (l * 0.05 * env * wobble + bass * 0.08 * env + arp * 0.12) * 0.8;
    R[i] = (r * 0.05 * env * wobble + bass * 0.08 * env + arp * 0.09) * 0.8;
  }
  // gema sederhana (feedback delay) untuk suasana ruang
  const d = Math.floor(0.37 * SR);
  for (let i = d; i < n; i++) {
    L[i] += R[i - d] * 0.35;
    R[i] += L[i - d] * 0.35;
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
    ["music/nexa-night-pad.mp3", music],
    ["sfx/thud.mp3", thud],
    ["sfx/blip.mp3", blip],
  ] as const;
  for (const [rel, make] of items) {
    const file = path.join(PUBLIC, rel);
    if (exists(file)) continue;
    console.log(`  ♪ membuat ${rel}`);
    const [l, r] = make();
    await encode(file, l, r);
  }
  return { music: "music/nexa-night-pad.mp3", thud: "sfx/thud.mp3", blip: "sfx/blip.mp3" };
}
