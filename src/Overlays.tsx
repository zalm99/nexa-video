import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { CHARACTERS } from "./characters";
import type { CharacterId, TimedLine, TimedScreen, WordTiming } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const UI = "'Baloo 2', sans-serif";
const LOGO = "'Orbitron', sans-serif";
const MONO = "'JetBrains Mono', monospace";
/** Garis tepi gelap di belakang teks supaya terbaca di atas latar apa pun. */
const outline = (px: number): React.CSSProperties => ({ WebkitTextStroke: `${px}px #0b0e26`, paintOrder: "stroke fill" });

/** Potong kalimat jadi potongan 1–3 kata (gaya caption TikTok/Reels). */
function chunkWords(words: WordTiming[]): WordTiming[][] {
  const chunks: WordTiming[][] = [];
  let cur: WordTiming[] = [];
  let chars = 0;
  for (const w of words) {
    if (cur.length && (cur.length >= 3 || chars + w.w.length > 16)) {
      chunks.push(cur);
      cur = [];
      chars = 0;
    }
    cur.push(w);
    chars += w.w.length + 1;
    if (/[.,!?:…]$/.test(w.w)) {
      chunks.push(cur);
      cur = [];
      chars = 0;
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

/** Caption besar 1–3 kata; kata yang sedang diucapkan menyala dengan warna pembicara. */
export const Captions: React.FC<{ beat: TimedLine; frame: number }> = ({ beat, frame }) => {
  const { fps } = useVideoConfig();
  const def = CHARACTERS[beat.who];
  const t = (frame - beat.audioFrom) / fps;
  const end = beat.from + beat.duration;
  if (t < -0.12 || frame >= end) return null;
  const chunks = chunkWords(beat.words);
  let ci = 0;
  chunks.forEach((c, i) => {
    if (t >= c[0].start - 0.06) ci = i;
  });
  const chunk = chunks[ci];
  const chunkFrame = beat.audioFrom + Math.round((chunk[0].start - 0.06) * fps);
  const pop = spring({ frame: frame - chunkFrame, fps, config: { damping: 11, stiffness: 260 }, durationInFrames: Math.round(0.35 * fps) });
  const badgeIn = spring({ frame: frame - (beat.audioFrom - Math.round(0.12 * fps)), fps, config: { damping: 14 } });
  const out = interpolate(frame, [end - Math.round(0.12 * fps), end], [1, 0], clamp);

  return (
    <div style={{ position: "absolute", left: 50, right: 110, top: 1230, textAlign: "center", opacity: out }}>
      <div style={{ position: "absolute", left: -60, right: -60, top: -40, height: 330, background: "radial-gradient(ellipse at 50% 55%, rgba(3,4,18,0.7), rgba(3,4,18,0) 70%)" }} />
      <div
        style={{
          position: "relative",
          display: "inline-flex",
          alignItems: "center",
          gap: 12,
          padding: "6px 22px 2px 10px",
          borderRadius: 40,
          background: "rgba(8,10,34,0.8)",
          border: `3px solid ${def.color}`,
          fontFamily: UI,
          fontWeight: 800,
          fontSize: 34,
          color: def.color,
          letterSpacing: 2,
          transform: `scale(${badgeIn})`,
          boxShadow: `0 0 24px ${def.color}66`,
        }}
      >
        <span style={{ width: 26, height: 26, borderRadius: 13, background: def.color, display: "inline-block", marginTop: -4, boxShadow: `0 0 12px ${def.color}` }} />
        {def.name.toUpperCase()}
      </div>
      <div
        style={{
          position: "relative",
          marginTop: 14,
          fontFamily: UI,
          fontWeight: 800,
          fontSize: 96,
          lineHeight: 1.05,
          color: "#fff",
          transform: `translateY(${(1 - pop) * 26}px) scale(${0.82 + pop * 0.18})`,
          ...outline(14),
          textShadow: "0 8px 0 rgba(0,0,0,0.35)",
        }}
      >
        {chunk.map((w, i) => {
          const next = chunk[i + 1]?.start ?? chunks[ci + 1]?.[0].start ?? Infinity;
          const active = t >= w.start - 0.03 && t < next - 0.03;
          const isNumber = /\d/.test(w.w);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                margin: "0 0.2em",
                color: active ? def.color : isNumber ? "#ffd23f" : "#fff",
                transform: `scale(${active ? 1.1 : 1})`,
              }}
            >
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Judul hook: besar saat intro, lalu mengecil jadi header di atas sepanjang video. */
export const HookHeader: React.FC<{ hook: string; label: string; title: string; frame: number; introEnd: number; outroFrom: number }> = ({
  hook,
  label,
  title,
  frame,
  introEnd,
  outroFrom,
}) => {
  const { fps } = useVideoConfig();
  const shrink = spring({ frame: frame - (introEnd - Math.round(0.35 * fps)), fps, config: { damping: 200 }, durationInFrames: Math.round(0.5 * fps) });
  const hide = interpolate(frame, [outroFrom, outroFrom + Math.round(0.2 * fps)], [1, 0], clamp);
  if (hide <= 0) return null;
  const words = hook.split(/\s+/);
  const top = interpolate(shrink, [0, 1], [300, 168]);
  const size = interpolate(shrink, [0, 1], [92, 48]);
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top, textAlign: "center", opacity: hide }}>
      <div style={{ fontFamily: UI, fontWeight: 800, fontSize: size, lineHeight: 1.08, color: "#fff", whiteSpace: shrink > 0.5 ? "nowrap" : "normal", ...outline(size * 0.15), textShadow: "0 6px 0 rgba(0,0,0,0.35)" }}>
        {words.map((w, i) => {
          const s = spring({ frame: frame - Math.round((0.15 + i * 0.1) * fps), fps, config: { damping: 10, stiffness: 200 } });
          const upper = w === w.toUpperCase() && /\p{L}/u.test(w);
          return (
            <span key={i} style={{ display: "inline-block", margin: "0 0.16em", transform: `scale(${s})`, color: upper ? "#ffd23f" : "#fff" }}>
              {w}
            </span>
          );
        })}
      </div>
      <div
        style={{
          display: "inline-block",
          marginTop: 12,
          padding: "4px 22px 0",
          borderRadius: 30,
          background: "linear-gradient(90deg,#4f8cff,#b57bff)",
          fontFamily: UI,
          fontWeight: 800,
          fontSize: 30,
          color: "#fff",
          letterSpacing: 2,
          opacity: shrink,
          transform: `scale(${0.6 + 0.4 * shrink})`,
        }}
      >
        {label} · {title.toUpperCase()}
      </div>
    </div>
  );
};

const Cursor: React.FC<{ frame: number; color: string }> = ({ frame, color }) => (
  <span style={{ display: "inline-block", width: "0.5em", height: "1em", background: color, marginLeft: 6, verticalAlign: "-0.12em", opacity: Math.floor(frame / 16) % 2 ? 1 : 0 }} />
);

/** Teks layar: intro "boot", kartu tengah, atau outro. */
export const ScreenCard: React.FC<{ beat: TimedScreen; frame: number; handle: string | null; powered: number }> = ({ beat, frame, handle, powered }) => {
  const { fps } = useVideoConfig();
  const local = (frame - beat.from) / fps; // detik
  const end = beat.from + beat.duration;
  const typed = (text: string, startSec: number, cps: number) => text.slice(0, Math.max(0, Math.floor((local - startSec) * cps)));

  if (beat.style === "boot") {
    const fromBlack = interpolate(local, [0, 0.35], [1, 0], clamp);
    const panelOut = interpolate(frame, [end - Math.round(0.3 * fps), end], [1, 0], clamp);
    const glitch = local < 0.5 && Math.floor(local * 30) % 3 === 0 ? 6 : 0;
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ background: "#03041a", opacity: fromBlack }} />
        <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.04) 0 2px, transparent 2px 6px)", opacity: panelOut * 0.6 }} />
        <div style={{ position: "absolute", left: 120, right: 120, top: 1180, opacity: panelOut, transform: `translateX(${glitch}px)` }}>
          <div style={{ padding: "30px 40px", borderRadius: 26, background: "rgba(6,8,30,0.82)", border: "2px solid #4f8cff88", boxShadow: "0 0 40px #4f8cff44" }}>
            <div style={{ fontFamily: LOGO, fontWeight: 600, fontSize: 24, letterSpacing: 8, color: "#8fa8ff", marginBottom: 14 }}>NEXA OS · v1.0</div>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 66, color: "#7fe3ff", whiteSpace: "pre-wrap", lineHeight: 1.15, textShadow: "0 0 20px #4f8cffaa" }}>
              {typed(beat.text, 0.1, 28)}
              <Cursor frame={frame} color="#7fe3ff" />
            </div>
            <div style={{ marginTop: 22, height: 12, borderRadius: 6, background: "rgba(127,227,255,0.15)", overflow: "hidden" }}>
              <div style={{ width: `${(powered / 6) * 100}%`, height: "100%", background: "linear-gradient(90deg,#4f8cff,#b57bff)", boxShadow: "0 0 20px #7f9bff" }} />
            </div>
            <div style={{ fontFamily: MONO, fontWeight: 700, fontSize: 24, color: "#8fa8ff", marginTop: 10 }}>memuat karyawan... {powered}/6</div>
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (beat.style === "outro") {
    const bg = interpolate(local, [0, 0.3], [0, 1], clamp);
    const logo = spring({ frame: frame - beat.from - Math.round(0.1 * fps), fps, config: { damping: 11 } });
    const [first, ...rest] = beat.text.split("\n");
    const second = rest.join("\n");
    const t2start = 0.45 + first.length / 45;
    const shown2 = typed(second, t2start, 45);
    const btn = spring({ frame: frame - beat.from - Math.round((t2start + second.length / 45) * fps), fps, config: { damping: 9 } });
    const pulse = 1 + Math.sin(local * 6) * 0.04;
    return (
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(5,6,26,${0.75 * bg}), rgba(5,6,26,${0.93 * bg}) 40%, rgba(5,6,26,${0.96 * bg}))`, alignItems: "center", paddingTop: 470 }}>
        <div
          style={{
            fontFamily: LOGO,
            fontWeight: 900,
            fontSize: 190,
            letterSpacing: 18,
            paddingLeft: 18,
            background: "linear-gradient(90deg,#5fb2ff,#c07bff)",
            WebkitBackgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 0 30px #7f6bff)",
            transform: `scale(${0.5 + logo * 0.5})`,
            opacity: Math.min(1, logo * 1.5),
          }}
        >
          NEXA
        </div>
        <div style={{ fontFamily: LOGO, fontWeight: 600, fontSize: 34, letterSpacing: 26, color: "#bfa6ff", marginTop: -10, opacity: logo }}>OFFICE</div>
        <div style={{ width: 900, textAlign: "center", marginTop: 80, fontFamily: UI, fontWeight: 800, fontSize: 72, color: "#fff", lineHeight: 1.12, minHeight: 170 }}>{typed(first, 0.35, 45)}</div>
        <div style={{ width: 900, textAlign: "center", marginTop: 10, fontFamily: UI, fontWeight: 600, fontSize: 54, color: "#cbd5ff", lineHeight: 1.2, minHeight: 70 }}>{shown2}</div>
        <div
          style={{
            marginTop: 40,
            padding: "14px 64px 8px",
            borderRadius: 60,
            background: "linear-gradient(90deg,#4f8cff,#b57bff)",
            fontFamily: UI,
            fontWeight: 800,
            fontSize: 56,
            color: "#fff",
            boxShadow: "0 0 50px #8f6bff",
            transform: `scale(${btn * pulse})`,
          }}
        >
          + Follow
        </div>
        {handle ? <div style={{ marginTop: 26, fontFamily: UI, fontWeight: 800, fontSize: 46, color: "#bfa6ff", opacity: btn }}>@{handle}</div> : null}
      </AbsoluteFill>
    );
  }

  const fade = Math.min(interpolate(local, [0, 0.2], [0, 1], clamp), interpolate(frame, [end - Math.round(0.2 * fps), end], [1, 0], clamp));
  return (
    <AbsoluteFill style={{ opacity: fade, background: "rgba(5,6,26,0.7)", justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 860, padding: 50, borderRadius: 36, background: "rgba(20,24,70,0.85)", border: "3px solid #6f7bff", textAlign: "center", fontFamily: UI, fontWeight: 800, fontSize: 72, color: "#fff", whiteSpace: "pre-wrap" }}>
        {typed(beat.text, 0.1, 40)}
      </div>
    </AbsoluteFill>
  );
};

export type Reaction = { who: CharacterId; emoji: string; at: number; x: number; y: number };

/** Gelembung emoji reaksi, melayang naik ala live-stream. x,y = posisi layar karakter (sudah dibatasi ke tepi). */
export const ReactionBubble: React.FC<{ r: Reaction; frame: number }> = ({ r, frame }) => {
  const { fps } = useVideoConfig();
  const local = (frame - r.at) / fps;
  if (local < 0 || local > 1.6) return null;
  const def = CHARACTERS[r.who];
  const s = spring({ frame: frame - r.at, fps, config: { damping: 9, stiffness: 220 } });
  const rise = local * 110;
  const fade = interpolate(local, [1.15, 1.6], [1, 0], clamp);
  const wobble = Math.sin(local * 9) * 6;
  return (
    <div style={{ position: "absolute", left: r.x - 70, top: r.y - 70 - rise, width: 140, textAlign: "center", opacity: fade, transform: `scale(${s}) rotate(${wobble}deg)` }}>
      <div
        style={{
          width: 124,
          height: 124,
          margin: "0 auto",
          borderRadius: 62,
          background: "rgba(8,10,34,0.85)",
          border: `5px solid ${def.color}`,
          boxShadow: `0 0 26px ${def.color}aa`,
          fontSize: 72,
          lineHeight: "118px",
          fontFamily: "'Noto Color Emoji', sans-serif",
        }}
      >
        {r.emoji}
      </div>
      <div style={{ marginTop: 6, fontFamily: UI, fontWeight: 800, fontSize: 26, color: def.color, ...outline(6) }}>{def.name.toUpperCase()}</div>
    </div>
  );
};
