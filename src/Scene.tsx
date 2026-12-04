import React from "react";
import { AbsoluteFill, Html5Audio, OffthreadVideo, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import "./fonts";
import { Background } from "./Background";
import { DeskWithCharacter } from "./Character";
import { CHARACTERS, DRAW_ORDER, FALL_SPOT } from "./characters";
import { Sticker } from "./Sticker";
import { Captions, HookHeader, ReactionBubble, ScreenCard, type Reaction } from "./Overlays";
import type { CharacterId, EpisodeProps, TimedBeat, TimedLine } from "./types";
import { HEIGHT, WIDTH } from "./types";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
/** Adegan digambar lebih tinggi dari layar supaya kamera bisa membidik baris depan. */
const SCENE_H = 2700;
/** Titik di layar tempat pembicara diletakkan saat di-zoom. */
const FOCUS_SCREEN_Y = 680;

type Cam = { fx: number; fy: number; z: number };
const WIDE: Cam = { fx: WIDTH / 2, fy: FOCUS_SCREEN_Y, z: 1 };
const LOGO_SHOT: Cam = { fx: WIDTH / 2, fy: 380, z: 1.9 };

function clampCam(c: Cam): Cam {
  const halfW = WIDTH / 2 / c.z;
  const fx = Math.min(WIDTH - halfW, Math.max(halfW, c.fx));
  const fy = Math.min(SCENE_H - (HEIGHT - FOCUS_SCREEN_Y) / c.z, Math.max(FOCUS_SCREEN_Y / c.z, c.fy));
  return { fx, fy, z: c.z };
}
const mixCam = (a: Cam, b: Cam, t: number): Cam => ({ fx: a.fx + (b.fx - a.fx) * t, fy: a.fy + (b.fy - a.fy) * t, z: a.z + (b.z - a.z) * t });

/** Klip layar penuh (mis. rekaman kantor 3D) dengan zoom pelan, kilat masuk dan badge LIVE. */
const ClipShot: React.FC<{ beat: TimedLine }> = ({ beat }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inK = spring({ frame: f, fps, config: { damping: 200 }, durationInFrames: Math.round(0.35 * fps) });
  const flash = interpolate(f, [0, Math.round(0.28 * fps)], [0.6, 0], clamp);
  const def = CHARACTERS[beat.who];
  const blink = Math.floor((f / fps) * 2) % 2 === 0;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `scale(${1.1 - 0.1 * inK + (0.04 * f) / beat.duration})` }}>
        <OffthreadVideo src={staticFile(beat.clip!)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(5,6,26,0.6) 0%, rgba(5,6,26,0) 20%, rgba(5,6,26,0) 55%, rgba(5,6,26,0.55) 100%)" }} />
      <div style={{ position: "absolute", left: 40, top: 300, display: "flex", alignItems: "center", gap: 14, padding: "6px 24px 2px", borderRadius: 30, background: "rgba(8,10,34,0.82)", border: `3px solid ${def.color}`, fontFamily: "'Baloo 2', sans-serif", fontWeight: 800, fontSize: 38, color: "#fff", opacity: inK }}>
        <span style={{ width: 20, height: 20, borderRadius: 10, background: "#ff3d6e", opacity: blink ? 1 : 0.35, boxShadow: "0 0 14px #ff3d6e" }} />
        LIVE · KANTOR 3D
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: flash }} />
    </AbsoluteFill>
  );
};

export const Scene: React.FC<EpisodeProps> = ({ beats, music, sfx, durationInFrames, hook, handle, title, episodeLabel }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = (x: number) => Math.round(x * fps);
  const t = frame / fps;
  /** Waktu animasi berbasis 30 fps, supaya ritme napas/kedip tetap sama di fps berapa pun. */
  const f30 = t * 30;

  const idx = Math.max(0, beats.findIndex((b) => frame >= b.from && frame < b.from + b.duration));
  const beat = beats[idx];
  const line = beat?.type === "line" ? beat : undefined;
  const intro = beats[0]?.type === "screen" && beats[0].style === "boot" ? beats[0] : undefined;
  const introEnd = intro ? intro.from + intro.duration : 0;
  const outro = beats.find((b) => b.type === "screen" && b.style === "outro");
  const lines = beats.filter((b): b is TimedLine => b.type === "line");

  // ── Si Magang: jatuh, lalu tetap terkapar sampai akhir
  const fallBeat = lines.find((b) => b.who === "magang" && b.action === "jatuh");
  const impactFrame = fallBeat ? fallBeat.from + sec(0.2) : -1;
  const fall = fallBeat && frame >= fallBeat.from ? spring({ frame: frame - fallBeat.from - sec(0.05), fps, config: { damping: 8, stiffness: 140, mass: 0.7 } }) : 0;
  const isFallen = (b: TimedBeat) => !!fallBeat && b.type === "line" && b.who === "magang" && b.from >= fallBeat.from;

  // ── Kamera
  const camRaw = (b: TimedBeat | undefined, f: number): Cam => {
    if (!b) return WIDE;
    if (b.type === "screen") {
      if (b.style === "boot") {
        const k = spring({ frame: f - b.from - sec(0.45), fps, config: { damping: 200 }, durationInFrames: sec(1.7) });
        return mixCam(LOGO_SHOT, WIDE, k);
      }
      return WIDE;
    }
    const d = CHARACTERS[b.who];
    let cam: Cam = { fx: d.x, fy: d.y - 120 * d.scale, z: 1.55 / Math.sqrt(d.scale) };
    if (isFallen(b)) cam = { fx: d.x + FALL_SPOT.x * d.scale, fy: d.y + (FALL_SPOT.y + 110) * d.scale, z: cam.z };
    // zoom pelan selama bicara
    cam.z *= 1 + 0.07 * interpolate(f, [b.from, b.from + b.duration], [0, 1], clamp);
    // zoom dramatis ke wajah pada kata tertentu
    if (b.zoomAt !== undefined) {
      const at = b.audioFrom + sec(b.zoomAt);
      const punch = spring({ frame: f - at, fps, config: { damping: 15, stiffness: 170 } });
      cam = { fx: cam.fx + d.holoSide * 90 * d.scale * punch, fy: cam.fy - 70 * d.scale * punch, z: cam.z * (1 + 0.3 * punch) };
    }
    return clampCam(cam);
  };
  const prevCam = idx > 0 ? camRaw(beats[idx - 1], beat.from) : beat?.type === "screen" ? WIDE : LOGO_SHOT;
  const move = beat ? spring({ frame: frame - beat.from, fps, config: { damping: 200 }, durationInFrames: sec(0.45) }) : 1;
  let cam = mixCam(prevCam, camRaw(beat, frame), beat?.type === "screen" && beat.style === "boot" ? 1 : move);
  // gerak "handheld" halus supaya tidak terasa kaku
  cam = { ...cam, fx: cam.fx + Math.sin(t * 0.8) * 5 + Math.sin(t * 1.9) * 2, fy: cam.fy + Math.cos(t * 0.6) * 4 };
  // guncangan saat GUBRAK
  if (fallBeat && frame >= impactFrame && frame < impactFrame + sec(0.55)) {
    const k = 1 - (frame - impactFrame) / sec(0.55);
    cam = { ...cam, fx: cam.fx + (Math.sin(t * 90) * 16 * k) / cam.z, fy: cam.fy + (Math.cos(t * 77) * 12 * k) / cam.z };
  }
  cam = clampCam(cam);
  const camTransform = `translate(${WIDTH / 2 - cam.fx * cam.z} ${FOCUS_SCREEN_Y - cam.fy * cam.z}) scale(${cam.z})`;
  const toScreen = (x: number, y: number) => ({ x: WIDTH / 2 + (x - cam.fx) * cam.z, y: FOCUS_SCREEN_Y + (y - cam.fy) * cam.z });

  // ── Sorotan per karakter (0..1), berbaur halus antar baris
  const weights: Record<CharacterId, number> = { yusril: 0, luna: 0, bimo: 0, sage: 0, mira: 0, magang: 0 };
  for (const b of lines) {
    const end = b.from + b.duration;
    if (frame < b.from - 2 || frame > end + sec(0.3)) continue;
    const v = Math.min(interpolate(frame, [b.from, b.from + sec(0.25)], [0, 1], clamp), interpolate(frame, [end - sec(0.1), end + sec(0.25)], [1, 0], clamp));
    weights[b.who] = Math.max(weights[b.who], v);
  }
  const spotlight = Math.max(...Object.values(weights));

  // ── Intro: karyawan menyala satu per satu
  const powerOnAt = (i: number) => (intro ? intro.from + sec(0.75 + i * 0.22) : -1);
  const powerOf = (i: number) => (intro ? interpolate(frame, [powerOnAt(i), powerOnAt(i) + sec(0.3)], [0, 1], clamp) : 1);
  const powered = DRAW_ORDER.filter((_, i) => frame >= powerOnAt(i) + sec(0.3)).length;

  // ── Reaksi emoji
  const reactions: Reaction[] = [];
  for (const b of lines) {
    const base = b.action === "jatuh" ? impactFrame + sec(0.15) : b.audioFrom + sec(Math.max(0.5, (b.audioFrames / fps) * 0.6));
    Object.entries(b.reactions).forEach(([who, emoji], k) => {
      reactions.push({ who: who as CharacterId, emoji: emoji!, at: base + sec(k * 0.18), x: 0, y: 0 });
    });
  }
  const reactOf = (id: CharacterId) => {
    const r = reactions.find((x) => x.who === id && frame >= x.at && frame < x.at + sec(0.5));
    return r ? (frame - r.at) / sec(0.5) : 0;
  };
  const headPos = (id: CharacterId) => {
    const d = CHARACTERS[id];
    if (id === "magang" && fall > 0.5) return { x: d.x + (FALL_SPOT.x - 110) * d.scale, y: d.y + 120 * d.scale };
    return { x: d.x, y: d.y - 330 * d.scale };
  };
  const visibleReactions = reactions
    .filter((r) => frame >= r.at && frame < r.at + sec(1.6))
    .map((r, i) => {
      const h = headPos(r.who);
      const p = toScreen(h.x, h.y);
      return { ...r, x: Math.min(900, Math.max(110, p.x)), y: Math.min(1020, Math.max(420, p.y)) + (i % 2) * 30 };
    });

  // ── Aksi per karakter
  const actionState = (id: CharacterId) => {
    const b = lines.find((l) => l.who === id && l.action && frame >= l.from && frame < l.from + l.duration + sec(0.3));
    if (!b || !b.action) return { action: null, actionW: 0, actionT: 0 };
    const end = b.from + b.duration;
    if (b.action === "jatuh") {
      const w = interpolate(frame, [b.from, b.from + sec(0.1), b.from + sec(0.5), b.from + sec(0.8)], [0, 1, 1, 0], clamp);
      return { action: b.action, actionW: w, actionT: (frame - b.from) / fps };
    }
    const start = b.audioFrom - sec(0.15);
    const w = Math.min(interpolate(frame, [start, start + sec(0.25)], [0, 1], clamp), interpolate(frame, [end - sec(0.2), end + sec(0.15)], [1, 0], clamp));
    return { action: b.action, actionW: w, actionT: Math.max(0, (frame - start) / fps) };
  };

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
              const fx = id === "magang" ? fall : 0;
              return weights[id] > 0 ? (
                <ellipse key={id} cx={d.x + fx * FALL_SPOT.x * d.scale} cy={d.y - 90 * d.scale + fx * FALL_SPOT.y * d.scale} rx={300 * d.scale} ry={360 * d.scale} fill="url(#hole)" opacity={weights[id]} />
              ) : null;
            })}
          </mask>
          <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75">
            <stop offset="0.6" stopColor="#000" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.55" />
          </radialGradient>
        </defs>

        <g transform={camTransform}>
          <Background camX={(cam.fx - WIDTH / 2) / (WIDTH / 2)} />
          <rect x={0} y={HEIGHT} width={WIDTH} height={SCENE_H - HEIGHT} fill="#05071a" />

          {DRAW_ORDER.map((id, i) => {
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
            const idleGlance = Math.sin(f30 / 70 + d.seed) > 0.85 ? Math.sin(d.seed) * 0.5 : 0;
            look = look * (1 - self) + idleGlance * (1 - attention) * (1 - self);
            const speakingLine = lines.find((l) => l.who === id && frame >= l.audioFrom && frame < l.audioFrom + l.amps.length);
            const amp = speakingLine ? speakingLine.amps[frame - speakingLine.audioFrom] : 0;
            return (
              <DeskWithCharacter
                key={id}
                def={d}
                state={{
                  frame: f30,
                  speaking: self,
                  amp,
                  lookX: look,
                  typing: powerOf(i) * Math.max(0, 1 - self) * (1 - 0.6 * attention),
                  fall: id === "magang" ? fall : 0,
                  loading: id === "magang" && fall > 0.5 && line?.who === "magang" && line.action === "jatuh",
                  power: powerOf(i),
                  ...actionState(id),
                  react: reactOf(id),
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
            const fx = id === "magang" ? fall : 0;
            const x = d.x + fx * FALL_SPOT.x * d.scale;
            const drop = interpolate(w, [0, 1], [0.3, 1]);
            const yEnd = (d.y + (60 + fx * 200) * d.scale) * drop;
            const spread = (d.deskWidth * 0.62 + 30) * d.scale;
            return (
              <g key={id} opacity={w} style={{ mixBlendMode: "screen" }}>
                <polygon points={`${x - 34},0 ${x + 34},0 ${x + spread},${yEnd} ${x - spread},${yEnd}`} fill="url(#cone)" />
                <ellipse cx={x} cy={d.y + (10 + fx * 250) * d.scale} rx={spread * 1.1} ry={70 * d.scale} fill="url(#pool)" opacity={drop} />
                <ellipse cx={x} cy={d.y - 200 * d.scale} rx={190 * d.scale} ry={200 * d.scale} fill={d.color} opacity={0.12} />
                <rect x={x - 48} y={0} width={96} height={18} rx={6} fill="#2a2f6a" />
                <rect x={x - 38} y={14} width={76} height={6} rx={3} fill="#fff6e0" />
              </g>
            );
          })}

          {/* efek komik saat Si Magang jatuh */}
          {fallBeat && frame >= impactFrame && frame < impactFrame + sec(0.9) ? (
            <g
              transform={`translate(${CHARACTERS.magang.x + 60} ${CHARACTERS.magang.y + 110}) rotate(-12) scale(${spring({ frame: frame - impactFrame, fps, config: { damping: 9 } })})`}
              opacity={interpolate(frame, [impactFrame + sec(0.65), impactFrame + sec(0.9)], [1, 0], clamp)}
            >
              <text textAnchor="middle" fontFamily="'Baloo 2', sans-serif" fontWeight={800} fontSize={78} fill="#ffd23f" stroke="#0b0e26" strokeWidth={10} paintOrder="stroke">
                GUBRAK!
              </text>
            </g>
          ) : null}
        </g>

        <rect width={WIDTH} height={HEIGHT} fill="url(#vignette)" />
        {/* kilat putih singkat saat zoom dramatis */}
        {lines.map((b, i) => {
          if (b.zoomAt === undefined) return null;
          const at = b.audioFrom + sec(b.zoomAt);
          const o = interpolate(frame, [at, at + sec(0.05), at + sec(0.3)], [0, 0.35, 0], clamp);
          return o > 0 ? <rect key={i} width={WIDTH} height={HEIGHT} fill="#fff" opacity={o} /> : null;
        })}
      </svg>

      {lines.map((b, i) =>
        b.clip ? (
          <Sequence key={`c${i}`} from={b.from} durationInFrames={b.duration} layout="none">
            <ClipShot beat={b} />
          </Sequence>
        ) : null,
      )}
      {(line?.clip ? [] : visibleReactions).map((r, i) => (
        <ReactionBubble key={`${r.who}-${r.at}-${i}`} r={r} frame={frame} />
      ))}
      {line?.sticker ? <Sticker beat={line} frame={frame} /> : null}
      {line ? <Captions beat={line} frame={frame} /> : null}
      {hook ? <HookHeader hook={hook} label={episodeLabel} title={title} frame={frame} introEnd={introEnd || sec(1)} outroFrom={outro?.from ?? durationInFrames} /> : null}
      {beats.map((b, i) =>
        b.type === "screen" && frame >= b.from && frame < b.from + b.duration ? <ScreenCard key={i} beat={b} frame={frame} handle={handle} powered={powered} /> : null,
      )}

      {/* ── Audio */}
      {lines.map((b, i) => (
        <Sequence key={`v${i}`} from={b.audioFrom} durationInFrames={b.audioFrames + sec(0.1)} layout="none">
          <Html5Audio src={staticFile(b.audio)} />
        </Sequence>
      ))}
      {sfx ? (
        <>
          {/* wuss saat kamera berpindah ke pembicara lain */}
          {lines.map((b, i) => {
            const prev = beats[beats.indexOf(b) - 1];
            if (prev?.type === "line" && prev.who === b.who) return null;
            return (
              <Sequence key={`w${i}`} from={Math.max(0, b.from - sec(0.08))} durationInFrames={sec(0.5)} layout="none">
                <Html5Audio src={staticFile(sfx.whoosh)} volume={0.22} />
              </Sequence>
            );
          })}
          {intro
            ? DRAW_ORDER.map((_, i) => (
                <Sequence key={`b${i}`} from={powerOnAt(i)} durationInFrames={sec(0.35)} layout="none">
                  <Html5Audio src={staticFile(sfx.blip)} volume={0.28} playbackRate={1 + i * 0.06} />
                </Sequence>
              ))
            : null}
          {reactions.map((r, i) => (
            <Sequence key={`p${i}`} from={r.at} durationInFrames={sec(0.15)} layout="none">
              <Html5Audio src={staticFile(sfx.pop)} volume={0.45} />
            </Sequence>
          ))}
          {lines.map((b, i) =>
            b.zoomAt !== undefined ? (
              <Sequence key={`s${i}`} from={b.audioFrom + sec(b.zoomAt) - sec(0.02)} durationInFrames={sec(1.1)} layout="none">
                <Html5Audio src={staticFile(sfx.sting)} volume={0.7} />
              </Sequence>
            ) : null,
          )}
          {lines.map((b, i) =>
            b.action === "pidato" || b.action === "palet" || b.action === "joget" ? (
              <Sequence key={`k${i}`} from={b.audioFrom} durationInFrames={sec(0.9)} layout="none">
                <Html5Audio src={staticFile(sfx.sparkle)} volume={0.5} />
              </Sequence>
            ) : null,
          )}
          {/* stiker muncul (pop) + detak hitung mundur */}
          {lines.map((b, i) =>
            b.sticker ? (
              <React.Fragment key={`q${i}`}>
                <Sequence from={b.from} durationInFrames={sec(0.3)} layout="none">
                  <Html5Audio src={staticFile(sfx.pop)} volume={0.6} />
                </Sequence>
                {b.sticker.answer !== undefined ? (
                  <Sequence from={b.audioFrom + sec(0.35)} durationInFrames={sec(1)} layout="none">
                    <Html5Audio src={staticFile(sfx.sparkle)} volume={0.7} />
                  </Sequence>
                ) : null}
                {Array.from({ length: b.sticker.countdown ?? 0 }, (_, k) => (
                  <Sequence key={k} from={b.from + b.duration - sec(0.15) - sec((b.sticker!.countdown ?? 0) - k)} durationInFrames={sec(0.3)} layout="none">
                    <Html5Audio src={staticFile(sfx.blip)} volume={0.55} playbackRate={k === (b.sticker!.countdown ?? 0) - 1 ? 1.5 : 1} />
                  </Sequence>
                ))}
              </React.Fragment>
            ) : null,
          )}
          {outro ? (
            <Sequence from={outro.from + sec(0.1)} durationInFrames={sec(0.9)} layout="none">
              <Html5Audio src={staticFile(sfx.sparkle)} volume={0.6} />
            </Sequence>
          ) : null}
          {fallBeat ? (
            <Sequence from={impactFrame - sec(0.03)} durationInFrames={sec(0.6)} layout="none">
              <Html5Audio src={staticFile(sfx.thud)} volume={0.9} />
            </Sequence>
          ) : null}
        </>
      ) : null}
      {music ? (
        <Html5Audio
          src={staticFile(music)}
          loop
          volume={(f) => {
            const talking = lines.some((b) => f >= b.audioFrom - sec(0.1) && f < b.audioFrom + b.audioFrames + sec(0.1));
            const fade = Math.min(interpolate(f, [0, sec(0.3)], [0, 1], clamp), interpolate(f, [durationInFrames - sec(1), durationInFrames], [1, 0], clamp));
            return (talking ? 0.09 : 0.22) * fade;
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
