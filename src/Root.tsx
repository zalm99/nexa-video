import React from "react";
import { Composition } from "remotion";
import { Scene } from "./Scene";
import { FPS, HEIGHT, WIDTH, type EpisodeProps } from "./types";

/** Props contoh untuk Remotion Studio; render sungguhan memakai `npm run episode`. */
const preview: EpisodeProps = {
  title: "Pratinjau",
  durationInFrames: 120,
  music: null,
  sfx: { thud: null, blip: null },
  beats: [{ type: "screen", text: "Day 0.\nPreview...", style: "boot", from: 0, duration: 120 }],
};

export const Root: React.FC = () => (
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
);
