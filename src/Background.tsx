import React, { useMemo } from "react";
import { random, useCurrentFrame, useVideoConfig } from "remotion";

const W = 1080;
const WIN_TOP = 150;
const HORIZON = 830; // bawah jendela
const WALL_BOTTOM = 940;
const H = 1920;

type Building = { x: number; w: number; h: number; windows: { x: number; y: number; c: string; seed: number }[]; antenna: boolean };

function skyline(layer: number, count: number, minH: number, maxH: number): Building[] {
  const out: Building[] = [];
  let x = -60;
  for (let i = 0; i < count && x < W + 60; i++) {
    const r = (k: string) => random(`b-${layer}-${i}-${k}`);
    const w = 70 + r("w") * 110;
    const h = minH + r("h") * (maxH - minH);
    const windows: Building["windows"] = [];
    if (layer > 0) {
      const cols = Math.floor((w - 16) / 18);
      const rows = Math.floor((h - 20) / 24);
      for (let cx = 0; cx < cols; cx++) {
        for (let cy = 0; cy < rows; cy++) {
          const s = random(`win-${layer}-${i}-${cx}-${cy}`);
          if (s > 0.42) continue;
          const c = s < 0.12 ? "#ffd98a" : s < 0.28 ? "#7fd3ff" : "#c79bff";
          windows.push({ x: 10 + cx * 18, y: 14 + cy * 24, c, seed: s });
        }
      }
    }
    out.push({ x, w, h, windows, antenna: r("a") > 0.7 });
    x += w + 4 + r("gap") * 18;
  }
  return out;
}

const SkylineLayer: React.FC<{ layer: number; color: string; offsetX: number; frame: number; opacity?: number }> = ({
  layer,
  color,
  offsetX,
  frame,
  opacity = 1,
}) => {
  const buildings = useMemo(
    () =>
      layer === 0
        ? skyline(0, 20, 220, 470)
        : layer === 1
          ? skyline(1, 16, 160, 380)
          : skyline(2, 12, 80, 250),
    [layer],
  );
  return (
    <g transform={`translate(${offsetX} 0)`} opacity={opacity}>
      {buildings.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${HORIZON - b.h})`}>
          <rect width={b.w} height={b.h + 10} fill={color} rx={layer === 2 ? 6 : 3} />
          {/* tepi kena cahaya neon */}
          <rect width={3} height={b.h} fill={layer === 0 ? "#6f5bd6" : "#4f8cff"} opacity={0.35} />
          {b.windows.map((wd, k) => {
            const flicker = wd.seed < 0.03 ? 0.4 + 0.6 * Math.abs(Math.sin(frame / 7 + k)) : 1;
            return <rect key={k} x={wd.x} y={wd.y} width={9} height={12} rx={1.5} fill={wd.c} opacity={(0.55 + wd.seed) * flicker} />;
          })}
          {b.antenna ? (
            <>
              <rect x={b.w / 2 - 2} y={-40} width={4} height={40} fill={color} />
              <circle cx={b.w / 2} cy={-42} r={5} fill="#ff4f7a" opacity={Math.floor((frame + i * 9) / 20) % 2 ? 1 : 0.2} />
            </>
          ) : null}
        </g>
      ))}
    </g>
  );
};

/** Latar kantor; camX dipakai untuk paralaks skyline (−1..1). */
export const Background: React.FC<{ camX: number }> = ({ camX }) => {
  // waktu animasi berbasis 30 fps supaya kecepatan kedip/kerlip sama di fps berapa pun
  const frame = (useCurrentFrame() * 30) / useVideoConfig().fps;
  const stars = useMemo(
    () =>
      new Array(70).fill(0).map((_, i) => ({
        x: random(`sx${i}`) * W,
        y: WIN_TOP + random(`sy${i}`) * 380,
        r: 0.8 + random(`sr${i}`) * 1.8,
        p: random(`sp${i}`) * 100,
      })),
    [],
  );
  const neonFlicker = frame % 97 < 3 ? 0.55 : 1;

  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#03041a" />
          <stop offset="0.55" stopColor="#140c3c" />
          <stop offset="1" stopColor="#3a1a6e" />
        </linearGradient>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b0f2e" />
          <stop offset="1" stopColor="#151a44" />
        </linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#141a46" />
          <stop offset="0.5" stopColor="#0b0f2c" />
          <stop offset="1" stopColor="#05071a" />
        </linearGradient>
        <linearGradient id="ceiling" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#04051a" />
          <stop offset="1" stopColor="#0c1035" />
        </linearGradient>
        <linearGradient id="neonText" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5fb2ff" />
          <stop offset="1" stopColor="#c07bff" />
        </linearGradient>
        <linearGradient id="glassShine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.07" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff6e8" />
          <stop offset="0.6" stopColor="#ffe1c0" />
          <stop offset="1" stopColor="#ffe1c0" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="floorGlowBlue" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#4f8cff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#4f8cff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="floorGlowPurple" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#b57bff" stopOpacity="0.3" />
          <stop offset="1" stopColor="#b57bff" stopOpacity="0" />
        </radialGradient>
        <filter id="neonGlow" x="-30%" y="-60%" width="160%" height="220%">
          <feGaussianBlur stdDeviation="14" result="b1" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b2" />
          <feMerge>
            <feMergeNode in="b1" />
            <feMergeNode in="b2" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="softGlow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <clipPath id="windowClip">
          <rect x={0} y={WIN_TOP} width={W} height={HORIZON - WIN_TOP} />
        </clipPath>
      </defs>

      {/* Langit + skyline di balik kaca */}
      <g clipPath="url(#windowClip)">
        <rect x={0} y={WIN_TOP} width={W} height={HORIZON - WIN_TOP} fill="url(#sky)" />
        {stars.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={0.35 + 0.45 * Math.abs(Math.sin((frame + s.p) / 18))} />
        ))}
        <circle cx={880 - camX * 6} cy={250} r={70} fill="url(#moon)" opacity={0.85} />
        <SkylineLayer layer={0} color="#251a5c" offsetX={-camX * 8} frame={frame} opacity={0.9} />
        <SkylineLayer layer={1} color="#17123f" offsetX={-camX * 16} frame={frame} />
        <SkylineLayer layer={2} color="#0c0a26" offsetX={-camX * 26} frame={frame} />
        {/* kabut neon di cakrawala */}
        <rect x={0} y={HORIZON - 120} width={W} height={120} fill="#7a4dff" opacity={0.12} />
        {/* pantulan di kaca */}
        <polygon points={`120,${WIN_TOP} 300,${WIN_TOP} 60,${HORIZON} -120,${HORIZON}`} fill="url(#glassShine)" />
        <polygon points={`640,${WIN_TOP} 720,${WIN_TOP} 480,${HORIZON} 400,${HORIZON}`} fill="url(#glassShine)" />
      </g>

      {/* Logo NEXA: neon di panel kaca */}
      <g opacity={neonFlicker}>
        <rect x={250} y={250} width={580} height={230} rx={28} fill="#0a0d2e" opacity={0.55} stroke="#4f8cff" strokeOpacity={0.35} strokeWidth={2} />
        <text
          x={540}
          y={405}
          textAnchor="middle"
          fontFamily="'Orbitron', sans-serif"
          fontWeight={900}
          fontSize={150}
          letterSpacing={14}
          fill="none"
          stroke="url(#neonText)"
          strokeWidth={7}
          filter="url(#neonGlow)"
        >
          NEXA
        </text>
        <text x={540} y={455} textAnchor="middle" fontFamily="'Orbitron', sans-serif" fontWeight={600} fontSize={30} letterSpacing={22} fill="#bfa6ff" opacity={0.9}>
          OFFICE
        </text>
      </g>

      {/* Rangka jendela */}
      {[0, 270, 540, 810, 1080].map((x) => (
        <rect key={x} x={x - 7} y={WIN_TOP} width={14} height={HORIZON - WIN_TOP} fill="#0a0c24" />
      ))}
      <rect x={0} y={530} width={W} height={10} fill="#0a0c24" opacity={0.9} />
      {[270, 540, 810].map((x) => (
        <rect key={`l${x}`} x={x - 1} y={WIN_TOP} width={2} height={HORIZON - WIN_TOP} fill="#4f8cff" opacity={0.25} />
      ))}

      {/* Plafon dengan strip lampu neon */}
      <rect x={0} y={0} width={W} height={WIN_TOP} fill="url(#ceiling)" />
      {[
        { y: 40, c: "#4f8cff", inset: 120 },
        { y: 95, c: "#b57bff", inset: 40 },
      ].map((s, i) => (
        <g key={i}>
          <rect x={s.inset} y={s.y} width={W - s.inset * 2} height={6} rx={3} fill={s.c} filter="url(#softGlow)" opacity={0.9} />
          <rect x={s.inset} y={s.y + 1} width={W - s.inset * 2} height={4} rx={2} fill="#ffffff" opacity={0.85} />
        </g>
      ))}
      <rect x={0} y={WIN_TOP - 10} width={W} height={12} fill="#070920" />

      {/* Dinding belakang di bawah jendela */}
      <rect x={0} y={HORIZON} width={W} height={WALL_BOTTOM - HORIZON} fill="url(#wall)" />
      <rect x={0} y={HORIZON} width={W} height={4} fill="#b57bff" opacity={0.7} filter="url(#softGlow)" />
      <rect x={0} y={WALL_BOTTOM - 4} width={W} height={4} fill="#4f8cff" opacity={0.45} />

      {/* Tanaman pot di sudut, biar hangat */}
      {[
        { x: 70, s: 1 },
        { x: 1010, s: -1 },
      ].map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${WALL_BOTTOM + 20}) scale(${p.s} 1)`}>
          <ellipse cx={0} cy={50} rx={46} ry={10} fill="#000" opacity={0.35} />
          <path d="M -34 -10 L 34 -10 L 26 50 L -26 50 Z" fill="#2a2f6a" />
          <rect x={-34} y={-14} width={68} height={10} rx={4} fill="#3a4190" />
          {[-50, -20, 10, 35].map((a, k) => (
            <ellipse
              key={k}
              cx={0}
              cy={-60}
              rx={14}
              ry={58}
              fill={k % 2 ? "#1e8f78" : "#2fd4b5"}
              opacity={0.85}
              transform={`rotate(${a + Math.sin((frame + k * 20) / 40) * 3} 0 -10)`}
            />
          ))}
        </g>
      ))}

      {/* Lantai mengkilap */}
      <rect x={0} y={WALL_BOTTOM} width={W} height={H - WALL_BOTTOM} fill="url(#floor)" />
      {/* garis perspektif lantai */}
      <g stroke="#5a6bff" strokeOpacity={0.12} strokeWidth={2}>
        {new Array(13).fill(0).map((_, i) => {
          const bx = -600 + i * 190;
          return <line key={i} x1={540 + (bx - 540) * 0.12} y1={WALL_BOTTOM} x2={bx} y2={H} />;
        })}
        {[0.04, 0.12, 0.24, 0.4, 0.62, 0.9].map((k, i) => (
          <line key={`h${i}`} x1={0} x2={W} y1={WALL_BOTTOM + (H - WALL_BOTTOM) * k} y2={WALL_BOTTOM + (H - WALL_BOTTOM) * k} />
        ))}
      </g>
      {/* pantulan neon di lantai */}
      <ellipse cx={540} cy={1010} rx={420} ry={60} fill="url(#floorGlowPurple)" />
      <ellipse cx={200} cy={1250} rx={300} ry={120} fill="url(#floorGlowBlue)" />
      <ellipse cx={900} cy={1420} rx={300} ry={140} fill="url(#floorGlowPurple)" />
      <rect x={520} y={WALL_BOTTOM} width={40} height={420} fill="#b57bff" opacity={0.06} filter="url(#softGlow)" />
    </g>
  );
};
