import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import "./fonts";
import { Background } from "./Background";
import { DeskWithCharacter } from "./Character";
import { CHARACTERS, DRAW_ORDER, FALL_SPOT } from "./characters";
import type { CharacterState } from "./Character";
import { HEIGHT, WIDTH, type CharacterId, type CoverHook } from "./types";

const UI = "'Baloo 2', sans-serif";
const LOGO = "'Orbitron', sans-serif";

export type CoverProps = { episode: string; title: string; tagline: string; hook?: CoverHook | null };

const outline = (px: number): React.CSSProperties => ({ WebkitTextStroke: `${px}px #0b0e26`, paintOrder: "stroke fill" });

const idle = (frame: number): CharacterState => ({
  frame,
  speaking: 0,
  amp: 0,
  lookX: 0,
  typing: 0,
  fall: 0,
  loading: false,
  power: 1,
  action: null,
  actionW: 0,
  actionT: 0,
  react: 0,
});

/**
 * Sampul "clickbait": close-up momen paling lucu + teks besar yang memancing penasaran.
 * Semua elemen penting ada di y 240–1680 (potongan 3:4 di grid profil).
 */
const HookCover: React.FC<{ episode: string; hook: CoverHook }> = ({ episode, hook }) => {
  const focus = CHARACTERS[hook.focus];
  const fallen = hook.focus === "magang" && hook.fallen;
  // titik fokus kamera di adegan
  const fx = WIDTH / 2;
  const fy = fallen ? 1700 : focus.y - 180 * focus.scale;
  const z = 1.3;
  const toScreen = (x: number, y: number) => ({ x: WIDTH / 2 + (x - fx) * z, y: 960 + (y - fy) * z });
  const focusPos = fallen
    ? { x: focus.x + (FALL_SPOT.x - 20) * focus.scale, y: focus.y + 170 * focus.scale }
    : { x: focus.x, y: focus.y - 200 * focus.scale };
  const fp = toScreen(focusPos.x, focusPos.y);
  const reactors = Object.entries(hook.reactions ?? {}) as [CharacterId, string][];

  return (
    <AbsoluteFill style={{ background: "#05061a" }}>
      {hook.image ? (
        <>
          <Img src={staticFile(hook.image)} style={{ position: "absolute", inset: 0, width: WIDTH, height: HEIGHT, objectFit: "cover" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(5,6,26,0.75) 0%, rgba(5,6,26,0.1) 32%, rgba(5,6,26,0.05) 60%, rgba(5,6,26,0.8) 100%)" }} />
        </>
      ) : (
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <defs>
          <radialGradient id="coverSpot" cx={fp.x / WIDTH} cy={fp.y / HEIGHT} r="0.55">
            <stop offset="0" stopColor="#000" stopOpacity="0" />
            <stop offset="0.45" stopColor="#000" stopOpacity="0.15" />
            <stop offset="1" stopColor="#000" stopOpacity="0.75" />
          </radialGradient>
          <radialGradient id="coverGlow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={focus.color} stopOpacity="0.55" />
            <stop offset="1" stopColor={focus.color} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${WIDTH / 2 - fx * z} ${960 - fy * z}) scale(${z})`}>
          <Background camX={0} />
          <rect x={0} y={HEIGHT} width={WIDTH} height={900} fill="#05071a" />
          <ellipse cx={focusPos.x} cy={focusPos.y} rx={330} ry={240} fill="url(#coverGlow)" />
          {DRAW_ORDER.map((id, i) => {
            const d = CHARACTERS[id];
            const isFocus = id === hook.focus;
            const reacting = reactors.some(([r]) => r === id);
            return (
              <DeskWithCharacter
                key={id}
                def={d}
                state={{
                  ...idle(40 + i * 7),
                  lookX: isFocus ? 0 : Math.max(-1, Math.min(1, (focusPos.x - d.x) / 260)),
                  fall: isFocus && fallen ? 1 : 0,
                  loading: !!(isFocus && fallen),
                  speaking: isFocus ? 0.7 : 0,
                  amp: isFocus ? 0.7 : 0,
                  // ekspresi kaget: mata membesar di puncak lompatan
                  react: reacting ? 0.5 : 0,
                }}
              />
            );
          })}
          {fallen ? (
            <text
              x={focus.x + 170}
              y={focus.y + 120}
              transform={`rotate(-12 ${focus.x + 170} ${focus.y + 120})`}
              textAnchor="middle"
              fontFamily={UI}
              fontWeight={800}
              fontSize={92}
              fill="#ffd23f"
              stroke="#0b0e26"
              strokeWidth={12}
              paintOrder="stroke"
            >
              GUBRAK!
            </text>
          ) : null}
        </g>
        <rect width={WIDTH} height={HEIGHT} fill="url(#coverSpot)" />
        {/* garis gerak komik di sekitar fokus */}
        {new Array(14).fill(0).map((_, i) => {
          const a = (i / 14) * Math.PI * 2 + 0.2;
          const r1 = 250;
          const r2 = 330 + (i % 3) * 30;
          return (
            <line
              key={i}
              x1={fp.x + Math.cos(a) * r1}
              y1={fp.y + Math.sin(a) * r1 * 0.75}
              x2={fp.x + Math.cos(a) * r2}
              y2={fp.y + Math.sin(a) * r2 * 0.75}
              stroke="#fff"
              strokeOpacity={0.55}
              strokeWidth={6}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      )}

      {/* gelembung reaksi */}
      {(hook.image ? [] : reactors).map(([id, emoji]) => {
        const d = CHARACTERS[id];
        // di samping kepala (ke arah tengah), supaya wajah kagetnya tetap terlihat
        const head = toScreen(d.x, d.y - 240 * d.scale);
        const dir = head.x < WIDTH / 2 ? 1 : -1;
        const x = Math.min(960, Math.max(120, head.x + dir * 150));
        const y = Math.min(1150, Math.max(700, head.y + 110));
        return (
          <div key={id} style={{ position: "absolute", left: x - 68, top: y - 68, width: 136, height: 136, borderRadius: 68, background: "rgba(8,10,34,0.88)", border: `6px solid ${d.color}`, boxShadow: `0 0 30px ${d.color}`, textAlign: "center", fontSize: 80, lineHeight: "126px", fontFamily: "'Noto Color Emoji', sans-serif", transform: `rotate(${dir * -8}deg)` }}>
            {emoji}
          </div>
        );
      })}

      {/* teks atas */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 262, textAlign: "center" }}>
        <div style={{ display: "inline-block", padding: "6px 30px 0", borderRadius: 40, background: "linear-gradient(90deg,#4f8cff,#b57bff)", fontFamily: UI, fontWeight: 800, fontSize: 40, color: "#fff", letterSpacing: 3 }}>
          {episode}
        </div>
        <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 150, lineHeight: 0.95, color: "#ffd23f", marginTop: 14, transform: "rotate(-3deg)", ...outline(22), textShadow: "0 10px 0 rgba(0,0,0,0.4)" }}>{hook.top}</div>
        <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 64, lineHeight: 1.05, color: "#fff", marginTop: 14, padding: "0 50px", ...outline(12) }}>{hook.sub}</div>
      </div>

      {/* teks bawah: punchline */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1380, textAlign: "center" }}>
        <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 70, color: "#fff", ...outline(13) }}>{hook.bottom}</div>
        <div
          style={{
            display: "inline-block",
            marginTop: 6,
            padding: "10px 46px 0",
            borderRadius: 26,
            background: "#ff3d6e",
            fontFamily: UI,
            fontWeight: 800,
            fontSize: 118,
            lineHeight: 1.05,
            color: "#fff",
            transform: "rotate(2deg)",
            boxShadow: "0 0 50px #ff3d6eaa, 0 12px 0 #8a0f33",
          }}
        >
          {hook.punch}
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Cover Reels 9:16. Dengan `hook` → sampul close-up yang memancing klik; tanpa itu → sampul kantor biasa. */
export const Cover: React.FC<CoverProps> = ({ episode, title, tagline, hook }) =>
  hook ? (
    <HookCover episode={episode} hook={hook} />
  ) : (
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
