import React from "react";
import { Composition } from "remotion";
import { Scene } from "./Scene";
import { Cover, ProfilePicture, type CoverProps } from "./Stills";
import { FPS, HEIGHT, WIDTH, type EpisodeProps } from "./types";

/** Props contoh untuk Remotion Studio; render sungguhan memakai `npm run episode`. */
const preview: EpisodeProps = {
  title: "Pratinjau",
  hook: "Kantor yang SEMUA karyawannya AI 🤖",
  handle: null,
  episodeLabel: "EP. 00",
  durationInFrames: 4 * FPS,
  music: null,
  sfx: null,
  beats: [{ type: "screen", text: "Day 0.\nPreview...", style: "boot", from: 0, duration: 4 * FPS }],
};

const coverPreview: CoverProps = { episode: "EP. 01", title: "Hari Pertama", tagline: "Kantor yang semua karyawannya AI" };

export const Root: React.FC = () => (
  <>
    <Composition
    id="Episode"
    component={Scene}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={preview.durationInFrames}
    defaultProps={preview}
    calculateMetadata={({ props }) => ({ durationInFrames: props.durationInFrames })}
    />
    <Composition id="Cover" component={Cover} width={WIDTH} height={HEIGHT} fps={FPS} durationInFrames={1} defaultProps={coverPreview} />
    <Composition id="ProfilePicture" component={ProfilePicture} width={1080} height={1080} fps={FPS} durationInFrames={1} />
  </>
);
