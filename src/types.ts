export type CharacterId = "arden" | "luna" | "bimo" | "sage" | "mira" | "magang";

/** Satu beat di file episodes/*.json */
export type EpisodeBeat =
  | { screen: string; style?: "boot" | "card" | "outro"; seconds?: number }
  | { who: CharacterId; line: string; tts?: string; action?: "jatuh" };

export type Episode = {
  title: string;
  /** teks caption Instagram (opsional) */
  caption?: string;
  /** tanpa tanda # */
  hashtags?: string[];
  beats: EpisodeBeat[];
};

/** Beat yang sudah diberi waktu (frame) dan audio, siap dirender. */
export type TimedScreen = {
  type: "screen";
  text: string;
  style: "boot" | "card" | "outro";
  from: number;
  duration: number;
};

export type TimedLine = {
  type: "line";
  who: CharacterId;
  text: string;
  action?: "jatuh";
  from: number;
  duration: number;
  /** frame absolut saat audio mulai */
  audioFrom: number;
  audioFrames: number;
  /** path relatif terhadap public/ */
  audio: string;
  /** amplitudo 0..1 per frame audio, untuk lip-sync */
  amps: number[];
};

export type TimedBeat = TimedScreen | TimedLine;

export type EpisodeProps = {
  title: string;
  beats: TimedBeat[];
  durationInFrames: number;
  music: string | null;
  sfx: { thud: string | null; blip: string | null };
};

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
