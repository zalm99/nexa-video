import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EnvHttpProxyAgent, setGlobalDispatcher } from "undici";
import type { Action, CharacterId, Episode } from "../src/types.ts";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PUBLIC = path.join(ROOT, "public");
export const TTS_DIR = path.join(PUBLIC, "tts");

const API = "https://api.elevenlabs.io";

// fetch bawaan Node mengabaikan HTTPS_PROXY; agen ini memakainya bila diset (dan langsung bila tidak).
setGlobalDispatcher(new EnvHttpProxyAgent());

export type VoiceSettings = {
  stability: number;
  similarity_boost: number;
  style: number;
  use_speaker_boost: boolean;
  speed: number;
};

export type VoiceConfig = {
  model_id: string;
  output_format: string;
  voices: Record<
    CharacterId,
    {
      voice_id: string;
      public_owner_id?: string;
      library_name?: string;
      settings: VoiceSettings;
      pitch_semitones?: number;
    }
  >;
};

export const CHARACTER_IDS: CharacterId[] = ["yusril", "luna", "bimo", "sage", "mira", "magang"];
export const ACTIONS: Action[] = ["pidato", "palet", "joget", "grafik", "lambai", "jatuh"];

export function loadVoices(): VoiceConfig {
  return JSON.parse(readFileSync(path.join(ROOT, "config/voices.json"), "utf8"));
}

export function loadEpisode(file: string): Episode {
  const ep = JSON.parse(readFileSync(path.resolve(file), "utf8")) as Episode;
  if (!ep.title || !Array.isArray(ep.beats) || ep.beats.length === 0) {
    throw new Error(`${file}: butuh "title" dan "beats" (array tidak kosong)`);
  }
  ep.beats.forEach((b, i) => {
    if ("screen" in b) return;
    if (!("who" in b) || !CHARACTER_IDS.includes(b.who) || !b.line) {
      throw new Error(
        `${file}: beat #${i + 1} harus {"screen": "..."} atau {"who": <${CHARACTER_IDS.join("|")}>, "line": "..."}`,
      );
    }
    // Tag suara ([sighs], [laughs], [whispers] …) dibaca ElevenLabs v4 tapi tidak tampil di subtitle
    if (/\[[^\]]*\]/.test(b.line)) {
      b.tts ??= b.line;
      b.line = b.line.replace(/\[[^\]]*\]/g, " ").replace(/\s+([,.!?…])/g, "$1").replace(/\s+/g, " ").trim();
    }
    if (b.action && !ACTIONS.includes(b.action)) {
      throw new Error(`${file}: beat #${i + 1}: action "${b.action}" tidak dikenal (${ACTIONS.join(", ")})`);
    }
    if (b.clip && !existsSync(path.join(PUBLIC, b.clip))) {
      throw new Error(`${file}: beat #${i + 1}: klip "${b.clip}" tidak ada di public/ (rekam dulu dengan scripts/capture-3d.cjs)`);
    }
    for (const who of Object.keys(b.reactions ?? {})) {
      if (!CHARACTER_IDS.includes(who as CharacterId)) throw new Error(`${file}: beat #${i + 1}: reactions untuk "${who}" tidak dikenal`);
    }
  });
  return ep;
}

export function hashOf(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

export function ensureDir(dir: string) {
  mkdirSync(dir, { recursive: true });
}

/** Tulis file lewat file sementara supaya cache tidak pernah berisi file setengah jadi. */
export function writeAtomic(file: string, data: string | Buffer) {
  ensureDir(path.dirname(file));
  const tmp = `${file}.tmp-${process.pid}`;
  writeFileSync(tmp, data);
  renameSync(tmp, file);
}

export function run(cmd: string, args: string[], input?: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ["pipe", "pipe", "pipe"] });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    p.stdout.on("data", (d) => out.push(d));
    p.stderr.on("data", (d) => err.push(d));
    p.on("error", reject);
    p.on("close", (code) =>
      code === 0
        ? resolve(Buffer.concat(out))
        : reject(new Error(`${cmd} keluar dengan kode ${code}:\n${Buffer.concat(err).toString().slice(-2000)}`)),
    );
    if (input) p.stdin.end(input);
    else p.stdin.end();
  });
}

/**
 * Kunci API dipasang oleh proxy jaringan sebagai header xi-api-key. Di luar lingkungan itu,
 * isi ELEVENLABS_API_KEY dan header akan dikirim dari sini.
 */
async function eleven(pathname: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (process.env.ELEVENLABS_API_KEY) headers.set("xi-api-key", process.env.ELEVENLABS_API_KEY);
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(API + pathname, { ...init, headers });
    if ((res.status === 429 || res.status >= 500) && attempt < 4) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }
    if (!res.ok) {
      throw new Error(`ElevenLabs ${init.method ?? "GET"} ${pathname} → ${res.status}: ${(await res.text()).slice(0, 500)}`);
    }
    return res;
  }
}

/** Pastikan semua voice di config ada di akun (voice dari library ditambahkan otomatis). */
export async function ensureVoicesInAccount(cfg: VoiceConfig) {
  const owned = new Set<string>();
  let token: string | undefined;
  do {
    const q = new URLSearchParams({ page_size: "100" });
    if (token) q.set("next_page_token", token);
    const data = (await (await eleven(`/v2/voices?${q}`)).json()) as {
      voices: { voice_id: string }[];
      has_more: boolean;
      next_page_token?: string;
    };
    data.voices.forEach((v) => owned.add(v.voice_id));
    token = data.has_more ? data.next_page_token : undefined;
  } while (token);

  for (const [who, v] of Object.entries(cfg.voices)) {
    if (owned.has(v.voice_id)) continue;
    if (!v.public_owner_id) {
      throw new Error(`Voice ${v.voice_id} (${who}) tidak ada di akun dan tidak punya public_owner_id untuk ditambahkan.`);
    }
    console.log(`  + menambahkan voice library "${v.library_name ?? v.voice_id}" untuk ${who}`);
    await eleven(`/v1/voices/add/${v.public_owner_id}/${v.voice_id}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ new_name: `NEXA ${who} - ${v.library_name ?? v.voice_id}`.slice(0, 100) }),
    });
  }
}

export type Alignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

/** TTS + timestamp per karakter (untuk caption yang pas dengan suara). */
export async function synthesize(
  cfg: VoiceConfig,
  who: CharacterId,
  text: string,
): Promise<{ audio: Buffer; alignment: Alignment }> {
  const v = cfg.voices[who];
  const res = await eleven(
    `/v1/text-to-speech/${v.voice_id}/with-timestamps?output_format=${encodeURIComponent(cfg.output_format)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, model_id: cfg.model_id, voice_settings: v.settings }),
    },
  );
  const data = (await res.json()) as { audio_base64: string; alignment: Alignment };
  return { audio: Buffer.from(data.audio_base64, "base64"), alignment: data.alignment };
}

export function exists(file: string) {
  return existsSync(file);
}
