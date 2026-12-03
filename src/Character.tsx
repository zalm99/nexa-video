import React from "react";
import type { CharacterDef } from "./characters";

export type CharacterState = {
  frame: number;
  /** 0..1: sedang bicara (berbaur saat transisi) */
  speaking: number;
  /** amplitudo audio 0..1 untuk lip-sync */
  amp: number;
  /** arah tengok −1 (kiri) .. 1 (kanan) */
  lookX: number;
  /** intensitas mengetik 0..1 */
  typing: number;
  /** 0..1 jatuh dari kursi (khusus Si Magang) */
  fall: number;
  /** tampilkan cincin loading di atas kepala */
  loading: boolean;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Pola kedip: tiap karakter punya ritme sendiri, kadang kedip dua kali. */
function blinkFactor(frame: number, seed: number) {
  const period = 95 + (seed % 5) * 17;
  const t = (frame + seed * 13) % period;
  const double = seed % 3 === 0 && t > 8 && t < 14;
  if (t < 5 || double) {
    const k = double ? t - 8 : t;
    return Math.abs(k - 2.5) / 2.5; // 1 → 0 → 1
  }
  return 1;
}

const Eyes: React.FC<{ def: CharacterDef; blink: number; lookX: number; frame: number }> = ({ def, blink, lookX }) => {
  const dx = lookX * 12;
  const c = def.color;
  const eye = (side: -1 | 1) => {
    const cx = side * 27 + dx;
    const cy = -250;
    if (def.id === "sage") {
      return (
        <g key={side}>
          <rect x={cx - 14} y={cy - 8 * blink} width={28} height={Math.max(2, 16 * blink)} rx={3} fill={c} />
          <rect x={cx - 21} y={cy - 17} width={42} height={34} rx={6} fill="none" stroke="#e6ecff" strokeWidth={3} opacity={0.9} />
        </g>
      );
    }
    const r = def.id === "bimo" || def.id === "magang" ? 16 : 13;
    return (
      <g key={side}>
        <ellipse cx={cx} cy={cy} rx={r} ry={Math.max(1.5, (r + 3) * blink)} fill={c} />
        {blink > 0.6 ? <circle cx={cx - 4} cy={cy - 6} r={4} fill="#fff" opacity={0.9} /> : null}
        {def.id === "luna" ? (
          <g stroke={c} strokeWidth={3} strokeLinecap="round">
            <line x1={cx + side * 10} y1={cy - 14 * blink} x2={cx + side * 20} y2={cy - 22 * blink - 2} />
            <line x1={cx + side * 4} y1={cy - 16 * blink} x2={cx + side * 9} y2={cy - 26 * blink - 2} />
          </g>
        ) : null}
        {def.id === "arden" ? (
          <line x1={cx - 15} y1={cy - 26 + (side === 1 ? 4 : 0)} x2={cx + 15} y2={cy - 26 + (side === 1 ? 0 : 4)} stroke={c} strokeWidth={5} strokeLinecap="round" />
        ) : null}
      </g>
    );
  };
  return (
    <g>
      {eye(-1)}
      {eye(1)}
      {def.id === "sage" ? <line x1={-6 + dx} y1={-250} x2={6 + dx} y2={-250} stroke="#e6ecff" strokeWidth={3} /> : null}
    </g>
  );
};

const Mouth: React.FC<{ def: CharacterDef; amp: number; speaking: number; lookX: number }> = ({ def, amp, speaking, lookX }) => {
  const dx = lookX * 10;
  const a = amp * speaking;
  const smiley = def.id === "mira" || def.id === "bimo" || def.id === "magang";
  if (a < 0.04) {
    if (smiley) {
      return <path d={`M ${dx - 16} -216 Q ${dx} -202 ${dx + 16} -216`} stroke={def.color} strokeWidth={5} fill="none" strokeLinecap="round" />;
    }
    if (def.id === "luna") {
      return <path d={`M ${dx - 13} -213 Q ${dx} -208 ${dx + 13} -213`} stroke={def.color} strokeWidth={5} fill="none" strokeLinecap="round" />;
    }
    return <rect x={dx - 14} y={-216} width={28} height={5} rx={2.5} fill={def.color} />;
  }
  const rx = 13 + a * 7;
  const ry = 3 + a * 14;
  return (
    <g>
      <ellipse cx={dx} cy={-213} rx={rx} ry={ry} fill={def.color} />
      <ellipse cx={dx} cy={-213 + ry * 0.25} rx={rx * 0.62} ry={ry * 0.55} fill="#0b0e26" opacity={0.75} />
    </g>
  );
};

const Accessories: React.FC<{ def: CharacterDef; frame: number; layer: "back" | "front" }> = ({ def, frame, layer }) => {
  switch (def.id) {
    case "arden":
      return layer === "front" ? (
        <path d="M -76 -262 Q -40 -338 40 -318 Q 86 -305 80 -262 Q 40 -300 -10 -296 Q -50 -292 -76 -262 Z" fill="#1f3f8f" />
      ) : null;
    case "luna":
      return layer === "back" ? (
        <path d="M -100 -170 Q -112 -320 0 -326 Q 112 -320 100 -170 Q 92 -150 74 -160 L 74 -250 L -74 -250 L -74 -160 Q -92 -150 -100 -170 Z" fill="#5b2fa0" />
      ) : (
        <g>
          <path d="M -80 -262 Q -70 -330 0 -322 Q 70 -330 82 -262 Q 30 -300 -10 -284 Q -50 -270 -80 -262 Z" fill="#6f3cc0" />
          <circle cx={-86} cy={-190} r={7} fill="#e8d4ff" />
          <circle cx={86} cy={-190} r={7} fill="#e8d4ff" />
        </g>
      );
    case "bimo":
      return layer === "front" ? (
        <g>
          <path d="M -74 -268 Q -70 -338 0 -338 Q 70 -338 74 -268 Z" fill="#a8431a" />
          <ellipse cx={-80} cy={-272} rx={34} ry={10} fill="#7d2f10" transform="rotate(-12 -80 -272)" />
          <circle cx={0} cy={-337} r={7} fill="#ffb27a" />
        </g>
      ) : null;
    case "sage":
      return layer === "front" ? <rect x={-72} y={-318} width={144} height={34} rx={14} fill="#4c5770" /> : null;
    case "mira":
      return layer === "front" ? (
        <g>
          <path d="M -86 -232 Q -86 -338 0 -338 Q 86 -338 86 -232" stroke="#0e7a68" strokeWidth={11} fill="none" strokeLinecap="round" />
          <rect x={-104} y={-262} width={30} height={52} rx={14} fill="#2fd4b5" />
          <rect x={74} y={-262} width={30} height={52} rx={14} fill="#2fd4b5" />
          <path d="M -92 -214 Q -84 -176 -40 -186" stroke="#0e7a68" strokeWidth={6} fill="none" strokeLinecap="round" />
          <circle cx={-38} cy={-186} r={8} fill="#2fd4b5" />
        </g>
      ) : null;
    case "magang": {
      const on = Math.floor(frame / 12) % 2 === 0;
      return layer === "front" ? (
        <g>
          <line x1={0} y1={-300} x2={0} y2={-348} stroke="#a8820a" strokeWidth={6} />
          <circle cx={0} cy={-354} r={13} fill="#ffd23f" opacity={on ? 1 : 0.55} />
          {on ? <circle cx={0} cy={-354} r={22} fill="#ffd23f" opacity={0.25} /> : null}
          <circle cx={-68} cy={-276} r={5} fill="#a8820a" />
          <circle cx={68} cy={-276} r={5} fill="#a8820a" />
        </g>
      ) : null;
    }
    default:
      return null;
  }
};

/** Karakter lengkap (kursi, badan, kepala, tangan) dalam koordinat lokal: (0,0) = tepi atas meja. */
const Body: React.FC<{ def: CharacterDef; s: CharacterState }> = ({ def, s }) => {
  const { frame, speaking, amp, lookX, typing } = s;
  const phase = frame / 22 + def.seed;
  const breath = Math.sin(phase) * 2.6;
  const headBob = Math.sin(phase - 0.6) * 2.2 - amp * speaking * 4;
  const tilt = lookX * 8 + speaking * Math.sin(frame / 9 + def.seed) * 3;
  const isMagang = def.id === "magang";
  const shellTop = isMagang ? "#fff1b8" : "#f4f6ff";
  const shellBottom = isMagang ? "#e0a800" : "#b9c2e6";

  // tangan mengetik bergantian
  const tL = typing * Math.max(0, Math.sin(frame * 0.95 + def.seed)) * 9;
  const tR = typing * Math.max(0, Math.sin(frame * 0.95 + def.seed + 2.1)) * 9;
  // tangan kanan diangkat saat bicara (gestur)
  const g = speaking;
  const gestureY = -150 + Math.sin(frame / 7) * 10 - amp * 18;
  const rHand = { x: mix(44, 112, g), y: mix(-4 - tR, gestureY, g) };
  const rElbow = { x: mix(100, 132, g), y: mix(-50, -60, g) };
  const lHand = { x: -44, y: -4 - tL };

  return (
    <g>
      <defs>
        <linearGradient id={`torso-${def.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={def.color} />
          <stop offset="1" stopColor={def.shade} />
        </linearGradient>
        <radialGradient id={`shell-${def.id}`} cx="0.35" cy="0.3" r="0.85">
          <stop offset="0" stopColor={shellTop} />
          <stop offset="1" stopColor={shellBottom} />
        </radialGradient>
      </defs>

      {/* badan */}
      <g transform={`translate(0 ${breath * 0.5}) scale(${1 + speaking * 0.02})`}>
        <rect x={isMagang ? -56 : -74} y={-160} width={isMagang ? 112 : 148} height={200} rx={isMagang ? 26 : 56} fill={`url(#torso-${def.id})`} />
        <ellipse cx={-26} cy={-120} rx={26} ry={14} fill="#fff" opacity={0.18} />
        {def.id === "arden" ? (
          <g>
            <polygon points="-28,-158 0,-96 28,-158" fill="#e8eeff" />
            <polygon points="-8,-150 8,-150 12,-96 0,-80 -12,-96" fill="#1f3f8f" />
          </g>
        ) : (
          <circle cx={0} cy={-104} r={10} fill={isMagang ? "#a8820a" : "#ffffff"} opacity={isMagang ? 0.8 : 0.55} />
        )}
        <rect x={-15} y={-178} width={30} height={26} rx={8} fill="#2a2f5a" />
      </g>

      {/* kepala */}
      <g transform={`translate(${lookX * 12} ${headBob}) rotate(${tilt} 0 -170)`}>
        <Accessories def={def} frame={frame} layer="back" />
        <circle cx={-84} cy={-238} r={15} fill={def.color} />
        <circle cx={84} cy={-238} r={15} fill={def.color} />
        <rect x={-80} y={-306} width={160} height={134} rx={isMagang ? 30 : 60} fill={`url(#shell-${def.id})`} />
        <ellipse cx={-36} cy={-284} rx={30} ry={11} fill="#fff" opacity={0.55} />
        <rect x={-62} y={-284} width={124} height={88} rx={isMagang ? 18 : 36} fill="#0b0e26" stroke={def.color} strokeWidth={3} strokeOpacity={0.8} />
        <rect x={-54} y={-278} width={50} height={10} rx={5} fill="#fff" opacity={0.08} />
        <Eyes def={def} blink={blinkFactor(frame, def.seed)} lookX={lookX} frame={frame} />
        <Mouth def={def} amp={amp} speaking={speaking} lookX={lookX} />
        {def.id === "mira" ? (
          <g opacity={0.55}>
            <ellipse cx={-58} cy={-186} rx={11} ry={6} fill="#ff9ec7" />
            <ellipse cx={58} cy={-186} rx={11} ry={6} fill="#ff9ec7" />
          </g>
        ) : null}
        <Accessories def={def} frame={frame} layer="front" />
      </g>

      {/* lengan */}
      <g stroke={def.shade} strokeWidth={26} strokeLinecap="round" fill="none">
        <path d={`M -60 -128 Q -104 -50 ${lHand.x} ${lHand.y}`} />
        <path d={`M 60 -128 Q ${rElbow.x} ${rElbow.y} ${rHand.x} ${rHand.y}`} />
      </g>
      <circle cx={lHand.x} cy={lHand.y} r={16} fill={def.color} />
      <circle cx={rHand.x} cy={rHand.y} r={16} fill={def.color} />
    </g>
  );
};

/** Meja + kursi + karakter. Posisi & skala diambil dari def. */
export const DeskWithCharacter: React.FC<{ def: CharacterDef; state: CharacterState }> = ({ def, state }) => {
  const W = def.deskWidth;
  const { frame, fall } = state;
  const isMagang = def.id === "magang";
  // Jatuh ke kiri, terkapar di lantai di depan meja
  const fallTf = `translate(${fall * 60} ${fall * 215}) rotate(${-fall * 96} 0 30)`;
  const bodyScale = isMagang ? 0.82 : 1;
  const bodyY = isMagang ? 22 : 0;
  const body = (
    <g transform={fallTf}>
      <g transform={`translate(0 ${bodyY}) scale(${bodyScale})`}>
        <Body def={def} s={state} />
      </g>
    </g>
  );
  const drawBodyInFront = fall > 0.35;
  const holoX = def.holoSide * (W / 2 - 30);
  const scroll = (frame * 2 + def.seed * 7) % 18;

  return (
    <g transform={`translate(${def.x} ${def.y}) scale(${def.scale})`}>
      {/* bayangan */}
      <ellipse cx={0} cy={182} rx={W * 0.62} ry={24} fill="#000" opacity={0.45} />

      {/* kursi */}
      <g transform={`rotate(${fall * 18} 0 40)`}>
        <rect x={-82} y={-262} width={164} height={240} rx={36} fill="#151a44" stroke={def.color} strokeOpacity={0.35} strokeWidth={3} />
        <rect x={-60} y={-240} width={120} height={14} rx={7} fill={def.color} opacity={0.35} />
      </g>

      {drawBodyInFront ? null : body}

      {/* layar hologram */}
      <g transform={`translate(${holoX} -120) skewY(${def.holoSide * -8})`}>
        <rect x={-62} y={-52} width={124} height={92} rx={10} fill={def.color} opacity={0.14} stroke={def.color} strokeOpacity={0.75} strokeWidth={2.5} />
        <g opacity={0.8}>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-48} y={-38 + i * 18 + (scroll % 18) * 0} width={30 + ((i * 37 + def.seed + Math.floor(frame / 10)) % 60)} height={7} rx={3.5} fill={def.color} opacity={0.75 - i * 0.12} />
          ))}
        </g>
        <polygon points="-10,40 10,40 22,118 -22,118" fill={def.color} opacity={0.08} />
      </g>

      {/* meja */}
      <defs>
        <linearGradient id={`desk-${def.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#323a82" />
          <stop offset="1" stopColor="#1b2056" />
        </linearGradient>
      </defs>
      <polygon points={`${-W / 2},-14 ${W / 2},-14 ${W / 2 + 18},24 ${-W / 2 - 18},24`} fill={`url(#desk-${def.id})`} />
      <rect x={-W / 2 - 18} y={24} width={W + 36} height={150} rx={8} fill="#10133a" />
      <rect x={-W / 2 - 18} y={24} width={W + 36} height={6} fill={def.color} opacity={0.95} />
      <rect x={-W / 2 - 18} y={20} width={W + 36} height={14} fill={def.color} opacity={0.3} filter="url(#softGlow)" />
      {/* papan nama */}
      <text x={0} y={92} textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight={800} fontSize={isMagang ? 30 : 36} fill={def.color} letterSpacing={2}>
        {def.name.toUpperCase()}
      </text>
      <text x={0} y={128} textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight={600} fontSize={22} fill="#c9d2ff" opacity={0.7} letterSpacing={3}>
        {def.role.toUpperCase()}
      </text>
      {/* keyboard */}
      <polygon points="-66,-6 66,-6 76,14 -76,14" fill="#1b2150" stroke={def.color} strokeOpacity={0.6} strokeWidth={2} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => {
        const lit = state.typing > 0.2 && (Math.floor(frame / 3) + i * 3 + def.seed) % 7 === 0;
        return <rect key={i} x={-58 + i * 17} y={0} width={13} height={7} rx={2} fill={def.color} opacity={lit ? 0.95 : 0.25} />;
      })}
      {/* gelas kopi kecil */}
      {!isMagang ? (
        <g transform={`translate(${-def.holoSide * (W / 2 - 34)} -14)`}>
          <rect x={-14} y={-30} width={28} height={32} rx={6} fill="#e8eeff" />
          <rect x={-14} y={-20} width={28} height={8} fill={def.color} opacity={0.8} />
          <path d={`M -4 -36 Q 2 ${-46 - Math.sin(frame / 10) * 4} -2 -58`} stroke="#fff" strokeOpacity={0.35} strokeWidth={3} fill="none" />
        </g>
      ) : null}

      {drawBodyInFront ? body : null}

      {/* cincin "loading" di atas kepala yang terkapar */}
      {state.loading ? (
        <g transform={`translate(-150 130) rotate(${frame * 12})`}>
          <circle r={30} fill="#0b0e26" opacity={0.6} />
          <circle r={26} fill="none" stroke="#ffd23f" strokeOpacity={0.25} strokeWidth={8} />
          <circle r={26} fill="none" stroke="#ffd23f" strokeWidth={8} strokeDasharray="45 200" strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
};
