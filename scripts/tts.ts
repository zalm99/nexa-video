/**
 * Buat audio per baris dialog (dengan cache), amplitudo per frame untuk lip-sync,
 * dan waktu per kata untuk caption.
 *   npm run tts -- episodes/001-hari-pertama.json
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FPS, type CharacterId, type Episode, type WordTiming } from "../src/types.ts";
import {
  TTS_DIR,
  ensureVoicesInAccount,
  exists,
  hashOf,
  loadEpisode,
  loadVoices,
  run,
  synthesize,
  writeAtomic,
  type Alignment,
  type VoiceConfig,
} from "./lib.ts";

export type LineAudio = {
  /** relatif terhadap public/ */
  audio: string;
  seconds: number;
  amps: number[];
  /** waktu per kata dari teks yang diucapkan */
  words: WordTiming[];
};

type Meta = { fps: number; seconds: number; amps: number[]; words: WordTiming[] };

const SAMPLE_RATE = 16000;

/** Decode mp3 → PCM mono, hitung RMS per frame video, normalisasi 0..1. */
async function analyse(mp3: string): Promise<{ seconds: number; amps: number[] }> {
  const pcm = await run("ffmpeg", ["-v", "error", "-i", mp3, "-ac", "1", "-ar", String(SAMPLE_RATE), "-f", "s16le", "-"]);
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2));
  const per = SAMPLE_RATE / FPS;
  const raw: number[] = [];
  for (let start = 0; start < samples.length; start += per) {
    const end = Math.min(samples.length, Math.floor(start + per));
    let sum = 0;
    for (let i = Math.floor(start); i < end; i++) sum += (samples[i] / 32768) ** 2;
    raw.push(Math.sqrt(sum / Math.max(1, end - Math.floor(start))));
  }
  const sorted = [...raw].sort((a, b) => a - b);
  const ref = sorted[Math.floor(sorted.length * 0.95)] || 1;
  const gate = ref * 0.12;
  const amps = raw.map((r) => (r < gate ? 0 : Math.min(1, (r - gate) / (ref - gate))));
  // dihaluskan (jendela ~70 ms) supaya mulut tidak bergetar
  const k = Math.max(1, Math.round(FPS / 30));
  const smooth = amps.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let j = i - k; j <= i + k; j++) {
      if (amps[j] === undefined) continue;
      const w = k + 1 - Math.abs(j - i);
      sum += amps[j] * w;
      n += w;
    }
    return sum / n;
  });
  return { seconds: samples.length / SAMPLE_RATE, amps: smooth.map((a) => Math.round(a * 1000) / 1000) };
}

/** Gabungkan timestamp per karakter menjadi timestamp per kata. */
function wordsFrom(al: Alignment): WordTiming[] {
  const words: WordTiming[] = [];
  let cur: WordTiming | null = null;
  let inTag = false; // [sighs], [laughs] … ikut di alignment tapi bukan kata
  al.characters.forEach((ch, i) => {
    if (ch === "[") inTag = true;
    if (inTag) {
      if (ch === "]") inTag = false;
      return;
    }
    if (/\s/.test(ch)) {
      if (cur) words.push(cur);
      cur = null;
      return;
    }
    const s = al.character_start_times_seconds[i];
    const e = al.character_end_times_seconds[i];
    if (!cur) cur = { w: ch, start: s, end: e };
    else {
      cur.w += ch;
      cur.end = e;
    }
  });
  if (cur) words.push(cur);
  return words.map((w) => ({ w: w.w, start: Math.round(w.start * 1000) / 1000, end: Math.round(w.end * 1000) / 1000 }));
}

/** Nama file cache: berubah kalau voice, setelan, model atau teks berubah. */
function cacheName(cfg: VoiceConfig, who: CharacterId, text: string) {
  const v = cfg.voices[who];
  return `${who}-${hashOf({
    model: cfg.model_id,
    format: cfg.output_format,
    voice: v.voice_id,
    settings: v.settings,
    pitch: v.pitch_semitones ?? 0,
    timestamps: true,
    text,
  })}`;
}

export async function lineAudio(cfg: VoiceConfig, who: CharacterId, text: string): Promise<LineAudio> {
  const v = cfg.voices[who];
  const name = cacheName(cfg, who, text);
  const mp3 = path.join(TTS_DIR, `${name}.mp3`);
  const metaFile = path.join(TTS_DIR, `${name}.json`);

  if (exists(mp3) && exists(metaFile)) {
    console.log(`  ✓ cache   ${who.padEnd(6)} "${text}"`);
  } else {
    console.log(`  ⇣ ElevenLabs ${who.padEnd(6)} "${text}" (${text.length} karakter)`);
    const { audio: raw, alignment } = await synthesize(cfg, who, text);
    let audio = raw;
    const semis = v.pitch_semitones ?? 0;
    if (semis) {
      // rubberband mengubah nada tanpa mengubah tempo, jadi timestamp tetap berlaku
      audio = await run(
        "ffmpeg",
        ["-v", "error", "-i", "pipe:0", "-af", `rubberband=pitch=${2 ** (semis / 12)}:formant=preserved`, "-b:a", "128k", "-f", "mp3", "pipe:1"],
        audio,
      );
    }
    writeAtomic(mp3, audio);
    const meta: Meta = { fps: FPS, ...(await analyse(mp3)), words: wordsFrom(alignment) };
    writeAtomic(metaFile, JSON.stringify(meta));
  }
  let meta = JSON.parse(readFileSync(metaFile, "utf8")) as Meta;
  if (meta.fps !== FPS) {
    // fps berubah: hitung ulang amplitudo dari mp3 yang sama, tanpa memanggil API
    meta = { ...meta, fps: FPS, ...(await analyse(mp3)) };
    writeAtomic(metaFile, JSON.stringify(meta));
  }
  return { audio: `tts/${name}.mp3`, seconds: meta.seconds, amps: meta.amps, words: meta.words };
}

/** Buat audio untuk semua baris; hasil sejajar dengan episode.beats (null untuk teks layar). */
export async function episodeAudio(ep: Episode): Promise<(LineAudio | null)[]> {
  const cfg = loadVoices();
  const needsApi = ep.beats.some(
    (b) => "who" in b && !exists(path.join(TTS_DIR, `${cacheName(cfg, b.who, b.tts ?? b.line)}.json`)),
  );
  if (needsApi) await ensureVoicesInAccount(cfg);

  const out: (LineAudio | null)[] = [];
  for (const b of ep.beats) {
    out.push("who" in b ? await lineAudio(cfg, b.who, b.tts ?? b.line) : null);
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) {
    console.error("Pakai: npm run tts -- episodes/<file>.json");
    process.exit(1);
  }
  await episodeAudio(loadEpisode(file));
}
