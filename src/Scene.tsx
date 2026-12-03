import React from "react";
import { AbsoluteFill, Html5Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "./fonts";
import { Background } from "./Background";
import { DeskWithCharacter } from "./Character";
import { CHARACTERS, DRAW_ORDER, FALL_SPOT } from "./characters";
import { ScreenCard, Subtitle } from "./Overlays";
import type { CharacterId, EpisodeProps, TimedBeat, TimedLine } from "./types";
import { HEIGHT, WIDTH } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Adegan digambar lebih tinggi dari layar supaya kamera bisa membidik baris depan. */
const SCENE_H = 2700;
/** Titik di layar tempat pembicara diletakkan saat di-zoom. */
const FOCUS_SCREEN_Y = 680;

type Cam = { fx: number; fy: number; z: number };
const WIDE: Cam = { fx: WIDTH / 2, fy: FOCUS_SCREEN_Y, z: 1 };

function camFor(beat: TimedBeat | undefined): Cam {
  if (!beat || beat.type === "screen") return WIDE;
  const d = CHARACTERS[beat.who];
  // saat jatuh, bidik tubuh yang terkapar di lantai (bukan kepala di kursi)
  const fallOffset = beat.action === "jatuh" ? { x: FALL_SPOT.x * d.scale, y: (FALL_SPOT.y + 110) * d.scale } : { x: 0, y: 0 };
  return { fx: d.x + fallOffset.x, fy: d.y - 120 * d.scale + fallOffset.y, z: 1.55 / Math.sqrt(d.scale) };
}

function clampCam(c: Cam): Cam {
  const halfW = WIDTH / 2 / c.z;
  const fx = Math.min(WIDTH - halfW, Math.max(halfW, c.fx));
  const fy = Math.min(SCENE_H - (HEIGHT - FOCUS_SCREEN_Y) / c.z, Math.max(FOCUS_SCREEN_Y / c.z, c.fy));
  return { fx, fy, z: c.z };
}

/** Bobot "sorotan" tiap karakter (0..1), berbaur halus antar baris dialog. */
function speakerWeights(beats: TimedBeat[], frame: number) {
  const w: Record<CharacterId, number> = { arden: 0, luna: 0, bimo: 0, sage: 0, mira: 0, magang: 0 };
  for (const b of beats) {
    if (b.type !== "line") continue;
    const end = b.from + b.duration;
    if (frame < b.from - 2 || frame > end + 10) continue;
    const v = Math.min(interpolate(frame, [b.from, b.from + 10], [0, 1], clamp), interpolate(frame, [end - 4, end + 8], [1, 0], clamp));
    w[b.who] = Math.max(w[b.who], v);
  }
  return w;
}

export const Scene: React.FC<EpisodeProps> = ({ beats, music, sfx, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const idx = Math.max(0, beats.findIndex((b) => frame >= b.from && frame < b.from + b.duration));
  const beat = beats[idx];
  const line = beat?.type === "line" ? beat : undefined;

  // ── Kamera: berpindah dengan pegas ke pembicara, lalu zoom pelan selama ia bicara
  const prev = clampCam(camFor(beats[idx - 1]));
  const target = clampCam(camFor(beat));
  const move = beat ? spring({ frame: frame - beat.from, fps, config: { damping: 200 }, durationInFrames: 22 }) : 1;
  const push = beat ? 1 + (line ? 0.06 : 0.025) * interpolate(frame, [beat.from, beat.from + beat.duration], [0, 1], clamp) : 1;
  const cam = clampCam({
    fx: prev.fx + (target.fx - prev.fx) * move,
    fy: prev.fy + (target.fy - prev.fy) * move,
    z: (prev.z + (target.z - prev.z) * move) * push,
  });
  const camTransform = `translate(${WIDTH / 2 - cam.fx * cam.z} ${FOCUS_SCREEN_Y - cam.fy * cam.z}) scale(${cam.z})`;

  // ── Sorotan, arah tengok, ketik
  const weights = speakerWeights(beats, frame);
  const spotlight = Math.max(...Object.values(weights));
  const activeLines = beats.filter((b): b is TimedLine => b.type === "line" && frame >= b.from && frame < b.from + b.duration + 10);

  const ampOf = (id: CharacterId) => {
    const b = activeLines.find((l) => l.who === id);
    if (!b) return 0;
    const i = frame - b.audioFrom;
    return i >= 0 && i < b.amps.length ? b.amps[i] : 0;
  };

  const fallBeat = beats.find((b): b is TimedLine => b.type === "line" && b.who === "magang" && b.action === "jatuh");
  let fall = 0;
  if (fallBeat && frame >= fallBeat.from) {
    const down = spring({ frame: frame - fallBeat.from - 4, fps, config: { damping: 8, stiffness: 140, mass: 0.7 } });
    const end = fallBeat.from + fallBeat.duration;
    const up = interpolate(frame, [end + 12, end + 32], [1, 0], clamp);
    fall = down * up;
  }
  const impactFrame = fallBeat ? fallBeat.from + 12 : -1;

  return (
    <AbsoluteFill style={{ background: "#05061a" }}>
      <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="hole" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#000" stopOpacity="1" />
            <stop offset="0.6" stopColor="#000" stopOpacity="0.85" />
            <stop offset="1" stopColor="#000" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6e0" stopOpacity="0.5" />
            <stop offset="1" stopColor="#fff6e0" stopOpacity="0.05" />
          </linearGradient>
          <radialGradient id="pool" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fff6e0" stopOpacity="0.45" />
            <stop offset="1" stopColor="#fff6e0" stopOpacity="0" />
          </radialGradient>
          <mask id="dimMask" maskUnits="userSpaceOnUse" x={-200} y={-200} width={WIDTH + 400} height={SCENE_H + 400}>
            <rect x={-200} y={-200} width={WIDTH + 400} height={SCENE_H + 400} fill="#fff" />
            {DRAW_ORDER.map((id) => {
              const d = CHARACTERS[id];
              return weights[id] > 0 ? (
                <ellipse key={id} cx={d.x + (id === "magang" ? fall * FALL_SPOT.x * d.scale : 0)} cy={d.y - 90 * d.scale + (id === "magang" ? fall * FALL_SPOT.y * d.scale : 0)} rx={300 * d.scale} ry={360 * d.scale} fill="url(#hole)" opacity={weights[id]} />
              ) : null;
            })}
          </mask>
        </defs>

        <g transform={camTransform}>
          <Background camX={(cam.fx - WIDTH / 2) / (WIDTH / 2)} />
          <rect x={0} y={HEIGHT} width={WIDTH} height={SCENE_H - HEIGHT} fill="#05071a" />

          {DRAW_ORDER.map((id) => {
            const d = CHARACTERS[id];
            const self = weights[id];
            let look = 0;
            let attention = 0;
            for (const other of DRAW_ORDER) {
              if (other === id || weights[other] === 0) continue;
              const o = CHARACTERS[other];
              look += weights[other] * Math.max(-1, Math.min(1, (o.x - d.x) / 320));
              attention = Math.max(attention, weights[other]);
            }
            // ketika tidak ada yang bicara, sesekali melirik ke sekitar
            const idleGlance = Math.sin(frame / 70 + d.seed) > 0.85 ? Math.sin(d.seed) * 0.5 : 0;
            look = look * (1 - self) + idleGlance * (1 - attention) * (1 - self);
            return (
              <DeskWithCharacter
                key={id}
                def={d}
                state={{
                  frame,
                  speaking: self,
                  amp: ampOf(id),
                  lookX: look,
                  typing: Math.max(0, 1 - self) * (1 - 0.6 * attention),
                  fall: id === "magang" ? fall : 0,
                  loading: id === "magang" && fall > 0.5 && !!line && line.who === "magang",
                }}
              />
            );
          })}

          {/* kantor lain meredup */}
          <rect x={-200} y={-200} width={WIDTH + 400} height={SCENE_H + 400} fill="#02030f" opacity={0.62 * spotlight} mask="url(#dimMask)" />

          {/* lampu sorot turun dari plafon ke meja pembicara */}
          {DRAW_ORDER.map((id) => {
            const w = weights[id];
            if (w <= 0) return null;
            const d = CHARACTERS[id];
            const x = d.x + (id === "magang" ? fall * FALL_SPOT.x * d.scale : 0);
            const drop = interpolate(w, [0, 1], [0.3, 1]);
            const bottom = d.y + (60 + (id === "magang" ? fall * 200 : 0)) * d.scale;
            const top = 0;
            const yEnd = top + (bottom - top) * drop;
            const spread = (d.deskWidth * 0.62 + 30) * d.scale;
            return (
              <g key={id} opacity={w} style={{ mixBlendMode: "screen" }}>
                <polygon points={`${x - 34},${top} ${x + 34},${top} ${x + spread},${yEnd} ${x - spread},${yEnd}`} fill="url(#cone)" />
                <ellipse cx={x} cy={d.y + (10 + (id === "magang" ? fall * 250 : 0)) * d.scale} rx={spread * 1.1} ry={70 * d.scale} fill="url(#pool)" opacity={drop} />
                <ellipse cx={x} cy={d.y - 200 * d.scale} rx={190 * d.scale} ry={200 * d.scale} fill={d.color} opacity={0.12} />
                <rect x={x - 48} y={top} width={96} height={18} rx={6} fill="#2a2f6a" />
                <rect x={x - 38} y={top + 14} width={76} height={6} rx={3} fill="#fff6e0" />
              </g>
            );
          })}

          {/* efek komik saat Si Magang jatuh */}
          {fallBeat && frame >= impactFrame && frame < impactFrame + 30 ? (
            <g
              transform={`translate(${CHARACTERS.magang.x + 60} ${CHARACTERS.magang.y + 110}) rotate(-12) scale(${spring({ frame: frame - impactFrame, fps, config: { damping: 9 } })})`}
              opacity={interpolate(frame, [impactFrame + 20, impactFrame + 30], [1, 0], clamp)}
            >
              <text textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight={800} fontSize={74} fill="#ffd23f" stroke="#0b0e26" strokeWidth={10} paintOrder="stroke">
                GUBRAK!
              </text>
            </g>
          ) : null}
        </g>

        {/* vinyet */}
        <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.55" />
        </radialGradient>
        <rect width={WIDTH} height={HEIGHT} fill="url(#vignette)" />
      </svg>

      {line ? <Subtitle beat={line} frame={frame} /> : null}
      {beats.map((b, i) =>
        b.type === "screen" && frame >= b.from && frame < b.from + b.duration ? <ScreenCard key={i} beat={b} frame={frame} /> : null,
      )}

      {/* ── Audio */}
      {beats.map((b, i) =>
        b.type === "line" ? (
          <Sequence key={`v${i}`} from={b.audioFrom} durationInFrames={b.audioFrames + 6} layout="none">
            <Html5Audio src={staticFile(b.audio)} />
          </Sequence>
        ) : sfx.blip ? (
          <Sequence key={`s${i}`} from={b.from + 4} durationInFrames={15} layout="none">
            <Html5Audio src={staticFile(sfx.blip)} volume={0.5} />
          </Sequence>
        ) : null,
      )}
      {fallBeat && sfx.thud ? (
        <Sequence from={impactFrame - 2} durationInFrames={20} layout="none">
          <Html5Audio src={staticFile(sfx.thud)} volume={0.9} />
        </Sequence>
      ) : null}
      {music ? (
        <Html5Audio
          src={staticFile(music)}
          loop
          volume={(f) => {
            const talking = beats.some((b) => b.type === "line" && f >= b.audioFrom - 4 && f < b.audioFrom + b.audioFrames + 4);
            const fade = Math.min(interpolate(f, [0, 20], [0, 1], clamp), interpolate(f, [durationInFrames - 30, durationInFrames], [1, 0], clamp));
            return (talking ? 0.06 : 0.16) * fade;
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
