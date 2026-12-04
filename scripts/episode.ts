/**
 * Satu perintah: suara → timeline → render MP4.
 *   npm run episode -- episodes/001-hari-pertama.json
 *   npm run episode -- episodes/001-hari-pertama.json --stills   (pratinjau PNG per beat, cepat)
 *   npm run episode -- episodes/001-hari-pertama.json --kit      (hanya cover + caption + foto profil)
 */
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { FPS, type Episode, type EpisodeProps, type TimedBeat, type WordTiming } from "../src/types.ts";
import { ensureAudioAssets } from "./audio-assets.ts";
import { ROOT, ensureDir, loadEpisode } from "./lib.ts";
import { episodeAudio } from "./tts.ts";

const MIN_SECONDS = 15;

/** Bahan unggahan Instagram: cover Reels, foto profil, dan caption siap tempel. */
async function uploadKit(serveUrl: string, browserExecutable: string | null, id: string, ep: Episode) {
  const out = path.join(ROOT, "out");
  ensureDir(out);
  const num = id.match(/^(\d+)/)?.[1];
  const coverProps = {
    episode: num ? `EP. ${String(Number(num)).padStart(2, "0")}` : "NEXA OFFICE",
    title: ep.title,
    tagline: "Kantor yang semua karyawannya AI",
    hook: ep.cover ?? null,
  };
  const cover = await selectComposition({ serveUrl, id: "Cover", inputProps: coverProps, browserExecutable });
  const coverFile = path.join(out, `${id}-cover.png`);
  await renderStill({ serveUrl, composition: cover, inputProps: coverProps, output: coverFile, browserExecutable });
  console.log(`  🖼  ${path.relative(ROOT, coverFile)}`);

  const profileFile = path.join(out, "profile-picture.png");
  if (!existsSync(profileFile)) {
    const profile = await selectComposition({ serveUrl, id: "ProfilePicture", inputProps: {}, browserExecutable });
    await renderStill({ serveUrl, composition: profile, inputProps: {}, output: profileFile, browserExecutable });
    console.log(`  🖼  ${path.relative(ROOT, profileFile)}`);
  }

  if (ep.caption) {
    const tags = (ep.hashtags ?? []).map((t) => `#${t.replace(/^#/, "")}`).join(" ");
    const captionFile = path.join(out, `${id}-caption.txt`);
    writeFileSync(captionFile, `${ep.caption}\n\n${tags}\n`);
    console.log(`  📝 ${path.relative(ROOT, captionFile)}`);
  }
}
const MAX_SECONDS = 90;
const sec = (x: number) => Math.round(x * FPS);

/** Durasi kartu teks layar. Intro dibuat singkat (hook!), outro cukup lama untuk dibaca. */
function screenFrames(text: string, style: string, seconds?: number) {
  if (seconds) return sec(seconds);
  if (style === "boot") return sec(2.6);
  if (style === "outro") return sec(1.0 + text.length * 0.025 + 2.2);
  return sec(text.length * 0.04 + 1.4);
}

/**
 * Pasangkan waktu kata dari teks yang diucapkan (tts) ke kata di subtitle.
 * Jumlah kata sama → 1:1; berbeda → dibagi proporsional per panjang kata.
 */
function displayWords(line: string, spoken: WordTiming[], seconds: number): WordTiming[] {
  const shown = line.split(/\s+/).filter(Boolean);
  if (spoken.length === shown.length) return shown.map((w, i) => ({ ...spoken[i], w }));
  const start = spoken[0]?.start ?? 0;
  const end = spoken[spoken.length - 1]?.end ?? seconds;
  const total = shown.reduce((n, w) => n + w.length + 1, 0);
  let acc = 0;
  return shown.map((w) => {
    const s0 = start + ((end - start) * acc) / total;
    acc += w.length + 1;
    return { w, start: s0, end: start + ((end - start) * acc) / total };
  });
}

function wordTime(words: WordTiming[], token: string | undefined): number | undefined {
  if (!token) return undefined;
  const norm = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  return words.find((w) => norm(w.w) === norm(token))?.start;
}

async function main() {
  const args = process.argv.slice(2);
  const stills = args.includes("--stills");
  const kitOnly = args.includes("--kit");
  const file = args.find((a) => !a.startsWith("--"));
  if (!file) {
    console.error("Pakai: npm run episode -- episodes/<file>.json");
    process.exit(1);
  }
  const id = path.basename(file, ".json");
  const ep = loadEpisode(file);
  console.log(`\n▶ ${id}: "${ep.title}"\n\n1/3 Suara (ElevenLabs, dengan cache)`);
  const audio = await episodeAudio(ep);
  const assets = await ensureAudioAssets();

  console.log("\n2/3 Timeline");
  const beats: TimedBeat[] = [];
  let t = 0;
  ep.beats.forEach((b, i) => {
    if ("screen" in b) {
      const style = b.style ?? (i === 0 ? "boot" : i === ep.beats.length - 1 ? "outro" : "card");
      const duration = screenFrames(b.screen, style, b.seconds);
      beats.push({ type: "screen", text: b.screen, style, from: t, duration });
      t += duration;
      return;
    }
    const a = audio[i]!;
    // jeda sebelum bicara: kamera sempat tiba; adegan jatuh butuh waktu untuk jatuh dulu
    // v4 bicara lebih natural → jeda antar baris dibuat rapat seperti obrolan
    const lead = sec(b.action === "jatuh" ? 0.8 : b.sticker ? 0.5 : 0.16);
    const tail = sec(0.12 + (b.hold ?? 0) + (b.sticker?.countdown ?? 0));
    const audioFrames = Math.ceil(a.seconds * FPS);
    const duration = lead + audioFrames + tail;
    const words = displayWords(b.line, a.words, a.seconds);
    beats.push({
      type: "line",
      who: b.who,
      text: b.line,
      action: b.action,
      reactions: b.reactions ?? {},
      zoomAt: wordTime(words, b.zoomAt),
      from: t,
      duration,
      audioFrom: t + lead,
      audioFrames,
      audio: a.audio,
      amps: a.amps,
      words,
      clip: b.clip,
      sticker: b.sticker,
    });
    t += duration;
  });

  // Durasi mengikuti dialog; minimal 15 detik
  const minFrames = MIN_SECONDS * FPS;
  const last = beats[beats.length - 1];
  if (t < minFrames) {
    last.duration += minFrames - t;
    t = minFrames;
  }
  const seconds = t / FPS;
  for (const b of beats) {
    const label = b.type === "screen" ? `[layar] ${b.text.replace(/\n/g, " ")}` : `${b.who}${b.action ? ` (${b.action})` : ""}: ${b.text}`;
    console.log(`  ${(b.from / FPS).toFixed(2).padStart(6)}s  ${label}`);
  }
  console.log(`  total ${seconds.toFixed(2)} detik @ ${FPS} fps`);
  if (seconds > MAX_SECONDS) {
    console.warn(`  ⚠ lebih dari ${MAX_SECONDS} detik; pertimbangkan memendekkan dialog.`);
  }

  const num = id.match(/^(\d+)/)?.[1];
  const props: EpisodeProps = {
    title: ep.title,
    hook: ep.hook ?? null,
    handle: ep.handle ?? null,
    episodeLabel: num ? `EP. ${String(Number(num)).padStart(2, "0")}` : "NEXA",
    beats,
    durationInFrames: t,
    music: assets.music,
    sfx: assets.sfx,
  };

  console.log("\n3/3 Render");
  const browserExecutable =
    process.env.REMOTION_BROWSER ??
    ["/opt/pw-browsers/chromium_headless_shell"].find((p) => existsSync(p)) ??
    null;
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), publicDir: path.join(ROOT, "public") });
  if (kitOnly) {
    await uploadKit(serveUrl, browserExecutable, id, ep);
    return;
  }
  const composition = await selectComposition({ serveUrl, id: "Episode", inputProps: props, browserExecutable });
  if (stills) {
    const dir = path.join(ROOT, "out", `${id}-stills`);
    ensureDir(dir);
    for (const [i, b] of beats.entries()) {
      const frame = b.type === "line" ? b.audioFrom + Math.floor(b.audioFrames * 0.75) : b.style === "outro" ? b.from + b.duration - 5 : b.from + Math.floor(b.duration * 0.55);
      const output = path.join(dir, `${String(i + 1).padStart(2, "0")}-${b.type === "line" ? b.who : "layar"}.png`);
      await renderStill({ serveUrl, composition, inputProps: props, frame, output, browserExecutable });
      console.log(`  🖼  ${path.relative(ROOT, output)} (frame ${frame})`);
    }
    return;
  }
  const outFile = path.join(ROOT, "out", `${id}.mp4`);
  ensureDir(path.dirname(outFile));
  let lastPct = -1;
  await renderMedia({
    serveUrl,
    composition,
    inputProps: props,
    codec: "h264",
    crf: 18,
    audioBitrate: "192k",
    outputLocation: outFile,
    browserExecutable,
    onProgress: ({ progress }) => {
      const pct = Math.floor(progress * 10) * 10;
      if (pct !== lastPct) {
        lastPct = pct;
        process.stdout.write(`  ${pct}%`);
      }
    },
  });
  console.log(`\n\n✔ Video: ${path.relative(ROOT, outFile)} (${seconds.toFixed(1)} detik)\n\nKit upload`);
  await uploadKit(serveUrl, browserExecutable, id, ep);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
