import React from "react";
import { AbsoluteFill } from "remotion";
import "./fonts";
import { Background } from "./Background";
import { DeskWithCharacter } from "./Character";
import { CHARACTERS, DRAW_ORDER } from "./characters";
import { HEIGHT, WIDTH } from "./types";

const UI = "'Baloo 2', sans-serif";
const LOGO = "'Orbitron', sans-serif";

export type CoverProps = { episode: string; title: string; tagline: string };

/** Cover Reels 9:16. Teks dijaga di area tengah 3:4 supaya tetap terbaca di grid profil. */
export const Cover: React.FC<CoverProps> = ({ episode, title, tagline }) => (
  <AbsoluteFill style={{ background: "#05061a" }}>
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
      <g transform="translate(-54 -150) scale(1.1)">
        <Background camX={0} />
        {DRAW_ORDER.map((id, i) => (
          <DeskWithCharacter
            key={id}
            def={CHARACTERS[id]}
            state={{
              frame: 40 + i * 7,
              speaking: id === "magang" ? 0.6 : 0,
              amp: id === "magang" ? 0.6 : 0,
              lookX: id === "magang" ? 0 : Math.max(-1, Math.min(1, (CHARACTERS.magang.x - CHARACTERS[id].x) / 320)),
              typing: 0.3,
              fall: 0,
              loading: false,
              power: 1,
              action: null,
              actionW: 0,
              actionT: 0,
              react: 0,
            }}
          />
        ))}
      </g>
      <defs>
        <linearGradient id="coverBand" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05061a" stopOpacity="0" />
          <stop offset="0.35" stopColor="#05061a" stopOpacity="0.88" />
          <stop offset="1" stopColor="#05061a" stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <rect x={0} y={1180} width={WIDTH} height={HEIGHT - 1180} fill="url(#coverBand)" />
    </svg>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1330, textAlign: "center" }}>
      <div
        style={{
          display: "inline-block",
          padding: "8px 34px 2px",
          borderRadius: 40,
          background: "linear-gradient(90deg,#4f8cff,#b57bff)",
          fontFamily: UI,
          fontWeight: 800,
          fontSize: 44,
          color: "#fff",
          letterSpacing: 4,
        }}
      >
        {episode}
      </div>
      <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 132, lineHeight: 1.05, color: "#fff", marginTop: 18, textShadow: "0 0 40px #7f6bff" }}>{title}</div>
      <div style={{ fontFamily: UI, fontWeight: 600, fontSize: 44, color: "#cbd5ff", marginTop: 10 }}>{tagline}</div>
    </div>
  </AbsoluteFill>
);

/** Foto profil 1080x1080; isi penting di dalam lingkaran (Instagram memotong bulat). */
export const ProfilePicture: React.FC = () => (
  <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, #2a1a6e 0%, #0b0d2e 55%, #04051a 100%)", alignItems: "center", justifyContent: "center" }}>
    <div
      style={{
        position: "absolute",
        width: 860,
        height: 860,
        borderRadius: "50%",
        border: "10px solid transparent",
        background: "radial-gradient(circle at 50% 42%, #2a1a6e 0%, #0b0d2e 70%) padding-box, linear-gradient(135deg,#4f8cff,#b57bff) border-box",
        boxShadow: "0 0 80px #6f5bffaa, inset 0 0 80px #6f5bff55",
      }}
    />
    <div style={{ position: "relative", textAlign: "center", marginTop: -20 }}>
      <div
        style={{
          fontFamily: LOGO,
          fontWeight: 900,
          fontSize: 230,
          letterSpacing: 14,
          background: "linear-gradient(90deg,#5fb2ff,#c07bff)",
          WebkitBackgroundClip: "text",
          color: "transparent",
          filter: "drop-shadow(0 0 30px #7f6bff)",
          paddingLeft: 14,
        }}
      >
        NEXA
      </div>
      <div style={{ fontFamily: LOGO, fontWeight: 600, fontSize: 56, letterSpacing: 34, color: "#bfa6ff", marginTop: -10, paddingLeft: 34 }}>OFFICE</div>
      <div style={{ display: "flex", gap: 22, justifyContent: "center", marginTop: 46 }}>
        {DRAW_ORDER.map((id) => (
          <div key={id} style={{ width: 34, height: 34, borderRadius: "50%", background: CHARACTERS[id].color, boxShadow: `0 0 18px ${CHARACTERS[id].color}` }} />
        ))}
      </div>
    </div>
  </AbsoluteFill>
);
