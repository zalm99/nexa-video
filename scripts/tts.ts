/**
 * Buat audio per baris dialog (dengan cache) + amplitudo per frame untuk lip-sync.
 *   npm run tts -- episodes/001-hari-pertama.json
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { FPS, type CharacterId, type Episode } from "../src/types.ts";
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
  type VoiceConfig,
} from "./lib.ts";

export type LineAudio = {
  /** relatif terhadap public/ */
  audio: string;
  seconds: number;
  amps: number[];
};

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
  // sedikit dihaluskan supaya mulut tidak bergetar
  const smooth = amps.map((a, i) => 0.25 * (amps[i - 1] ?? a) + 0.5 * a + 0.25 * (amps[i + 1] ?? a));
  return { seconds: samples.length / SAMPLE_RATE, amps: smooth.map((a) => Math.round(a * 1000) / 1000) };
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
    text,
  })}`;
}

export async function lineAudio(cfg: VoiceConfig, who: CharacterId, text: string): Promise<LineAudio> {
  const v = cfg.voices[who];
  const name = cacheName(cfg, who, text);
  const mp3 = path.join(TTS_DIR, `${name}.mp3`);
  const meta = path.join(TTS_DIR, `${name}.json`);

  if (exists(mp3) && exists(meta)) {
    console.log(`  ✓ cache   ${who.padEnd(6)} "${text}"`);
  } else {
    console.log(`  ⇣ ElevenLabs ${who.padEnd(6)} "${text}" (${text.length} karakter)`);
    let audio = await synthesize(cfg, who, text);
    const semis = v.pitch_semitones ?? 0;
    if (semis) {
      audio = await run(
        "ffmpeg",
        ["-v", "error", "-i", "pipe:0", "-af", `rubberband=pitch=${2 ** (semis / 12)}:formant=preserved`, "-b:a", "128k", "-f", "mp3", "pipe:1"],
        audio,
      );
    }
    writeAtomic(mp3, audio);
    writeAtomic(meta, JSON.stringify(await analyse(mp3)));
  }
  const { seconds, amps } = JSON.parse(readFileSync(meta, "utf8"));
  return { audio: `tts/${name}.mp3`, seconds, amps };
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
