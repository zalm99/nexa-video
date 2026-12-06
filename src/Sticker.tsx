import React from "react";
import { interpolate, spring, useVideoConfig } from "remotion";
import { CHARACTERS } from "./characters";
import type { TimedLine } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const UI = "'Baloo 2', sans-serif";
const LETTERS = ["A", "B", "C", "D"];

/**
 * Stiker interaktif ala Instagram di atas adegan:
 * - quiz: pertanyaan + pilihan A/B/C, hitung mundur di akhir baris; dengan `answer` → jawaban benar disorot
 * - poll: dua pilihan besar, ajakan komen A atau B
 */
export const Sticker: React.FC<{ beat: TimedLine; frame: number }> = ({ beat, frame }) => {
  const { fps } = useVideoConfig();
  const s = beat.sticker;
  if (!s) return null;
  const end = beat.from + beat.duration;
  if (frame < beat.from || frame >= end) return null;
  const color = CHARACTERS[beat.who].color;
  const local = frame - beat.from;
  const pop = spring({ frame: local, fps, config: { damping: 12, stiffness: 180 } });
  // stiker jawaban menyingkir cepat supaya adegan lucunya terlihat
  const gone = s.answer !== undefined ? beat.audioFrom + Math.round(1.7 * fps) : end - Math.round(0.15 * fps);
  const out = interpolate(frame, [gone, gone + Math.round(0.2 * fps)], [1, 0], clamp);
  if (out <= 0) return null;
  const revealAt = beat.audioFrom - beat.from + Math.round(0.35 * fps);
  const reveal = s.answer !== undefined ? spring({ frame: local - revealAt, fps, config: { damping: 10, stiffness: 200 } }) : 0;
  const cdFrames = Math.round((s.countdown ?? 0) * fps);
  const cdStart = end - cdFrames - Math.round(0.15 * fps);
  const cdLeft = cdFrames && frame >= cdStart ? Math.max(1, Math.ceil((end - Math.round(0.15 * fps) - frame) / fps)) : 0;
  const cdTick = cdLeft ? ((frame - cdStart) % fps) / fps : 0;
  const isPoll = s.type === "poll";

  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 470,
        opacity: out,
        transform: `translateY(${(1 - out) * -120}px) scale(${0.6 + pop * 0.4}) rotate(${(1 - pop) * -6 + (isPoll ? 0 : -1.5)}deg)`,
        transformOrigin: "50% 0%",
        fontFamily: UI,
      }}
    >
      <div style={{ borderRadius: 44, background: "#fff", boxShadow: "0 24px 60px rgba(0,0,0,0.45)", overflow: "hidden" }}>
        <div
          style={{
            padding: "26px 40px 20px",
            background: isPoll ? "linear-gradient(90deg,#ff5ab4,#ff8a3d,#ffd23f)" : `linear-gradient(90deg,${color},#6fe3ff)`,
            color: "#fff",
            fontWeight: 800,
            fontSize: 58,
            lineHeight: 1.08,
            textAlign: "center",
            textShadow: "0 3px 0 rgba(0,0,0,0.2)",
          }}
        >
          <div style={{ fontSize: 30, letterSpacing: 4, opacity: 0.9 }}>{s.label ?? (isPoll ? "POLLING" : s.answer !== undefined ? "JAWABANNYA…" : "TEBAK DULU!")}</div>
          {s.q}
        </div>
        <div style={{ padding: "26px 32px 30px", display: isPoll ? "flex" : "block", gap: 22 }}>
          {s.options.map((o, i) => {
            const inn = spring({ frame: local - Math.round((0.15 + i * 0.12) * fps), fps, config: { damping: 13 } });
            const right = s.answer === i;
            const dim = s.answer !== undefined && !right ? reveal : 0;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: isPoll ? "column" : "row",
                  alignItems: "center",
                  gap: isPoll ? 10 : 22,
                  marginTop: isPoll || i === 0 ? 0 : 18,
                  padding: isPoll ? "26px 14px 22px" : "14px 22px",
                  borderRadius: 30,
                  background: right ? `rgba(47,212,120,${0.12 + reveal * 0.88})` : "#f1f0f8",
                  border: `4px solid ${right && reveal > 0.2 ? "#1fb866" : "#e2e0ee"}`,
                  color: right && reveal > 0.5 ? "#fff" : "#1b1840",
                  opacity: inn * (1 - dim * 0.6),
                  transform: `translateX(${(1 - inn) * (i % 2 ? 80 : -80)}px) scale(${1 + (right ? Math.sin(Math.min(1, reveal) * Math.PI) * 0.08 : 0)})`,
                  fontWeight: 800,
                  fontSize: isPoll ? 46 : 50,
                  textAlign: isPoll ? "center" : "left",
                  lineHeight: 1.05,
                }}
              >
                <span
                  style={{
                    flex: "none",
                    width: isPoll ? 92 : 70,
                    height: isPoll ? 92 : 70,
                    borderRadius: 50,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: right && reveal > 0.5 ? "#fff" : isPoll ? (i ? "#ff8a3d" : "#2fd4b5") : color,
                    color: right && reveal > 0.5 ? "#1fb866" : "#fff",
                    fontSize: isPoll ? 56 : 42,
                    paddingTop: 6,
                  }}
                >
                  {right && reveal > 0.5 ? "✓" : LETTERS[i]}
                </span>
                <span style={{ paddingTop: 6 }}>{o}</span>
              </div>
            );
          })}
        </div>
        <div style={{ textAlign: "center", fontWeight: 800, fontSize: 36, color: "#6b6890", padding: "0 30px 24px", marginTop: -6 }}>
          {isPoll ? "Komen A atau B 👇" : s.answer !== undefined ? "Kamu benar? Komen ✅ atau ❌" : "Jawab di komen sebelum dibuka 👇"}
        </div>
      </div>
      {cdLeft ? (
        <div
          style={{
            position: "absolute",
            right: -30,
            top: -50,
            width: 150,
            height: 150,
            borderRadius: 80,
            background: "#ff3d6e",
            border: "8px solid #fff",
            color: "#fff",
            fontWeight: 800,
            fontSize: 96,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            paddingTop: 10,
            boxShadow: "0 10px 30px rgba(0,0,0,0.4)",
            transform: `scale(${1.25 - Math.min(1, cdTick * 4) * 0.25})`,
          }}
        >
          {cdLeft}
        </div>
      ) : null}
    </div>
  );
};
