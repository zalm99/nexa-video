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
import { FPS, type Episode, type EpisodeProps, type TimedBeat } from "../src/types.ts";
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
const MAX_SECONDS = 40;

/** Durasi kartu teks layar: cukup untuk efek ketik + waktu baca. */
function screenFrames(text: string, style: string, seconds?: number) {
  if (seconds) return Math.round(seconds * FPS);
  const typing = text.length * 1.3; // frame
  const read = style === "outro" ? 2.4 * FPS : 1.3 * FPS;
  return Math.round(typing + read + 10);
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
    // jeda sebelum bicara: kamera sempat bergerak; adegan jatuh butuh waktu lebih lama
    const lead = b.action === "jatuh" ? 26 : 14;
    const tail = 10;
    const audioFrames = Math.ceil(a.seconds * FPS);
    const duration = lead + audioFrames + tail;
    beats.push({
      type: "line",
      who: b.who,
      text: b.line,
      action: b.action,
      from: t,
      duration,
      audioFrom: t + lead,
      audioFrames,
      audio: a.audio,
      amps: a.amps,
    });
    t += duration;
  });

  // Durasi mengikuti dialog, dijaga di rentang 15–40 detik
  const minFrames = MIN_SECONDS * FPS;
  const last = beats[beats.length - 1];
  if (t < minFrames) {
    last.duration += minFrames - t;
    t = minFrames;
  }
  const seconds = t / FPS;
  for (const b of beats) {
    const label = b.type === "screen" ? `[layar] ${b.text.replace(/\n/g, " ")}` : `${b.who}: ${b.text}`;
    console.log(`  ${(b.from / FPS).toFixed(2).padStart(6)}s  ${label}`);
  }
  console.log(`  total ${seconds.toFixed(2)} detik`);
  if (seconds > MAX_SECONDS) {
    console.warn(`  ⚠ lebih dari ${MAX_SECONDS} detik; pertimbangkan memendekkan dialog.`);
  }

  const props: EpisodeProps = {
    title: ep.title,
    beats,
    durationInFrames: t,
    music: assets.music,
    sfx: { thud: assets.thud, blip: assets.blip },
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
      const frame = b.type === "line" ? Math.min(b.from + b.duration - 12, b.audioFrom + Math.floor(b.audioFrames * 0.5)) : b.from + b.duration - 15;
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
