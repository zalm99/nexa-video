import React from "react";
import { AbsoluteFill, interpolate, spring, useVideoConfig } from "remotion";
import { CHARACTERS } from "./characters";
import type { TimedLine, TimedScreen } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Subtitle besar dengan nama pembicara; kata menyala mengikuti jalannya audio. */
export const Subtitle: React.FC<{ beat: TimedLine; frame: number }> = ({ beat, frame }) => {
  const { fps } = useVideoConfig();
  const def = CHARACTERS[beat.who];
  const local = frame - (beat.audioFrom - 6);
  if (local < 0) return null;
  const pop = spring({ frame: local, fps, config: { damping: 14, stiffness: 180 } });
  const out = interpolate(frame, [beat.from + beat.duration - 5, beat.from + beat.duration], [1, 0], clamp);
  const progress = interpolate(frame, [beat.audioFrom, beat.audioFrom + beat.audioFrames * 0.92], [0, 1], clamp);

  const words = beat.text.split(/\s+/);
  const total = words.reduce((n, w) => n + w.length + 1, 0);
  let acc = 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 54,
        right: 54,
        top: 1250,
        opacity: out,
        transform: `translateY(${(1 - pop) * 40}px) scale(${0.92 + pop * 0.08})`,
        transformOrigin: "50% 0%",
      }}
    >
      <div
        style={{
          display: "inline-block",
          background: def.color,
          color: "#0b0e26",
          fontFamily: "'Baloo 2', sans-serif",
          fontWeight: 800,
          fontSize: 38,
          letterSpacing: 2,
          padding: "6px 26px 0",
          borderRadius: "22px 22px 0 0",
          marginLeft: 28,
          boxShadow: `0 0 30px ${def.color}88`,
        }}
      >
        {def.name.toUpperCase()} <span style={{ fontWeight: 600, opacity: 0.7, fontSize: 28 }}>· {def.role}</span>
      </div>
      <div
        style={{
          background: "rgba(8, 10, 34, 0.86)",
          border: `4px solid ${def.color}`,
          borderRadius: 34,
          padding: "26px 38px 22px",
          boxShadow: `0 0 40px ${def.color}55, 0 20px 50px rgba(0,0,0,0.5)`,
          fontFamily: "'Baloo 2', sans-serif",
          fontWeight: 800,
          fontSize: 64,
          lineHeight: 1.18,
          color: "#ffffff",
        }}
      >
        {beat.action === "jatuh" ? (
          <div style={{ fontSize: 34, fontWeight: 600, color: def.color, opacity: 0.85, marginBottom: 4 }}>(jatuh dari kursi)</div>
        ) : null}
        {words.map((w, i) => {
          const start = acc / total;
          acc += w.length + 1;
          const lit = progress >= start;
          return (
            <span key={i} style={{ opacity: lit ? 1 : 0.38, color: lit && i === 0 ? "#fff" : undefined }}>
              {w}
              {i < words.length - 1 ? " " : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
};

function typed(text: string, frame: number, from: number, speed = 1.3) {
  const n = Math.max(0, Math.floor((frame - from) / speed));
  return { shown: text.slice(0, n), done: n >= text.length };
}

const Cursor: React.FC<{ frame: number; color: string }> = ({ frame, color }) => (
  <span style={{ display: "inline-block", width: "0.5em", height: "1em", background: color, marginLeft: 6, verticalAlign: "-0.12em", opacity: Math.floor(frame / 8) % 2 ? 1 : 0 }} />
);

/** Kartu teks layar: "boot" (pembuka), "outro" (penutup), "card" (di tengah). */
export const ScreenCard: React.FC<{ beat: TimedScreen; frame: number }> = ({ beat, frame }) => {
  const { fps } = useVideoConfig();
  const local = frame - beat.from;
  const end = beat.from + beat.duration;
  const isLast = beat.style === "outro";
  const fadeIn = beat.style === "boot" ? 1 : interpolate(local, [0, 10], [0, 1], clamp);
  const fadeOut = isLast ? 1 : interpolate(frame, [end - 10, end], [1, 0], clamp);
  const { shown } = typed(beat.text, frame, beat.from + 6);

  if (beat.style === "boot") {
    const bar = interpolate(local, [6, beat.duration - 12], [0, 1], clamp);
    return (
      <AbsoluteFill style={{ opacity: fadeOut, background: "radial-gradient(ellipse at 50% 45%, rgba(20,16,70,0.92), rgba(3,4,20,0.97))", justifyContent: "center", alignItems: "center" }}>
        <AbsoluteFill style={{ background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.035) 0 2px, transparent 2px 6px)" }} />
        <div style={{ width: 860 }}>
          <div style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 600, fontSize: 30, letterSpacing: 10, color: "#8fa8ff", marginBottom: 40 }}>NEXA OS · v1.0</div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 96, color: "#7fe3ff", whiteSpace: "pre-wrap", lineHeight: 1.2, textShadow: "0 0 24px #4f8cffaa" }}>
            {shown}
            <Cursor frame={frame} color="#7fe3ff" />
          </div>
          <div style={{ marginTop: 60, height: 16, borderRadius: 8, background: "rgba(127,227,255,0.15)", overflow: "hidden" }}>
            <div style={{ width: `${bar * 100}%`, height: "100%", background: "linear-gradient(90deg,#4f8cff,#b57bff)", boxShadow: "0 0 20px #7f9bff" }} />
          </div>
          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: 28, color: "#8fa8ff", marginTop: 16 }}>
            memuat karyawan... {Math.round(bar * 6)}/6
          </div>
        </div>
      </AbsoluteFill>
    );
  }

  if (isLast) {
    const logo = spring({ frame: local, fps, config: { damping: 12 } });
    const [first, ...rest] = beat.text.split("\n");
    const t1 = typed(first, frame, beat.from + 12, 1.1);
    const t2 = typed(rest.join("\n"), frame, beat.from + 14 + first.length * 1.1, 1.1);
    const pulse = 1 + Math.sin(local / 6) * 0.04;
    return (
      <AbsoluteFill style={{ opacity: fadeIn, background: "linear-gradient(180deg, rgba(5,6,26,0.9), rgba(5,6,26,0.94) 45%, rgba(5,6,26,0.97))", alignItems: "center", paddingTop: 560 }}>
        <div
          style={{
            fontFamily: "'Orbitron', sans-serif",
            fontWeight: 900,
            fontSize: 190,
            letterSpacing: 18,
            background: "linear-gradient(90deg,#5fb2ff,#c07bff)",
            WebkitBackgroundClip: "text",
            color: "transparent",
            filter: "drop-shadow(0 0 30px #7f6bff)",
            transform: `scale(${0.6 + logo * 0.4})`,
            opacity: logo,
          }}
        >
          NEXA
        </div>
        <div style={{ fontFamily: "'Orbitron', sans-serif", fontWeight: 600, fontSize: 34, letterSpacing: 26, color: "#bfa6ff", marginTop: -10, opacity: logo }}>OFFICE</div>
        <div style={{ width: 900, textAlign: "center", marginTop: 90, fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 70, color: "#fff", lineHeight: 1.15 }}>{t1.shown}</div>
        <div style={{ width: 900, textAlign: "center", marginTop: 30, fontFamily: "'Baloo 2', sans-serif", fontWeight: 600, fontSize: 52, color: "#cbd5ff", lineHeight: 1.2, minHeight: 130 }}>{t2.shown}</div>
        <div
          style={{
            marginTop: 40,
            padding: "14px 64px 8px",
            borderRadius: 60,
            background: "linear-gradient(90deg,#4f8cff,#b57bff)",
            fontFamily: "'Baloo 2', sans-serif",
            fontWeight: 800,
            fontSize: 54,
            color: "#fff",
            boxShadow: "0 0 50px #8f6bff",
            transform: `scale(${pulse})`,
            opacity: t2.done ? 1 : 0,
          }}
        >
          + Follow
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ opacity: fadeIn * fadeOut, background: "rgba(5,6,26,0.7)", justifyContent: "center", alignItems: "center" }}>
      <div style={{ width: 900, padding: 50, borderRadius: 36, background: "rgba(20,24,70,0.8)", border: "3px solid #6f7bff", textAlign: "center", fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 72, color: "#fff", whiteSpace: "pre-wrap" }}>
        {shown}
      </div>
    </AbsoluteFill>
  );
};
