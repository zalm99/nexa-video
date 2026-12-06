export type CharacterId = "yusril" | "luna" | "bimo" | "sage" | "mira" | "magang";

/**
 * Aksi khusus saat sebuah baris diucapkan.
 * pidato: kepalan tangan ke atas · palet: pamer palet warna · joget: menari
 * grafik: grafik di layar hologram · lambai: melambai · jatuh: jatuh dari kursi (Si Magang)
 */
export type Action = "pidato" | "palet" | "joget" | "grafik" | "lambai" | "jatuh";

/** Satu beat di file episodes/*.json */
export type ScreenBeat = { screen: string; style?: "boot" | "card" | "outro"; seconds?: number };
export type LineBeat = {
  who: CharacterId;
  line: string;
  /** teks yang diucapkan bila berbeda dari subtitle */
  tts?: string;
  action?: Action;
  /** emoji reaksi karakter lain, mis. { "bimo": "😂" } */
  reactions?: Partial<Record<CharacterId, string>>;
  /** zoom dramatis + efek "dun dun" saat kata ini diucapkan */
  zoomAt?: string;
  /** jeda tambahan setelah baris (detik), mis. untuk joget */
  hold?: number;
  /** klip video layar penuh (relatif public/), mis. rekaman kantor 3D; dialog tampil di atasnya */
  clip?: string;
  /** stiker interaktif: kuis (dengan hitung mundur / jawaban) atau polling */
  sticker?: Sticker;
};
/** quiz: answer = indeks jawaban benar (untuk beat pembuka jawaban); countdown = detik hitung mundur di akhir baris */
export type Sticker = { type: "quiz" | "poll"; q: string; options: string[]; answer?: number; countdown?: number; /** judul kecil di atas pertanyaan */ label?: string };
export type EpisodeBeat = ScreenBeat | LineBeat;

/** Sampul yang memancing klik: close-up satu karakter + teks besar. */
export type CoverHook = {
  /** teks besar di atas, mis. "HARI PERTAMA" */
  top: string;
  /** teks kecil di bawahnya */
  sub: string;
  /** teks bawah sebelum punchline */
  bottom: string;
  /** punchline dalam kotak merah */
  punch: string;
  /** karakter yang disorot */
  focus: CharacterId;
  /** Si Magang dalam posisi terkapar */
  fallen?: boolean;
  /** emoji kaget dari karakter lain */
  reactions?: Partial<Record<CharacterId, string>>;
  /** gambar latar (relatif public/) menggantikan adegan 2D, mis. still dari kantor 3D */
  image?: string;
};

export type Episode = {
  /** sampul yang memancing klik (opsional) */
  cover?: CoverHook;
  title: string;
  /** judul besar di atas video (hook), tampil sepanjang video */
  hook?: string;
  /** username Instagram untuk outro, tanpa @ */
  handle?: string;
  /** teks caption Instagram (opsional) */
  caption?: string;
  /** tanpa tanda # */
  hashtags?: string[];
  beats: EpisodeBeat[];
};

/** Waktu tiap kata (detik, relatif terhadap awal audio). */
export type WordTiming = { w: string; start: number; end: number };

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
  action?: Action;
  reactions: Partial<Record<CharacterId, string>>;
  /** detik (relatif audio) untuk zoom dramatis */
  zoomAt?: number;
  from: number;
  duration: number;
  /** frame absolut saat audio mulai */
  audioFrom: number;
  audioFrames: number;
  /** path relatif terhadap public/ */
  audio: string;
  /** amplitudo 0..1 per frame audio, untuk lip-sync */
  amps: number[];
  words: WordTiming[];
  clip?: string;
  sticker?: Sticker;
};

export type TimedBeat = TimedScreen | TimedLine;

export type Sfx = Record<"thud" | "blip" | "whoosh" | "pop" | "sting" | "sparkle", string>;

export type EpisodeProps = {
  title: string;
  hook: string | null;
  handle: string | null;
  episodeLabel: string;
  beats: TimedBeat[];
  durationInFrames: number;
  music: string | null;
  sfx: Sfx | null;
};

export const FPS = 60;
export const WIDTH = 1080;
export const HEIGHT = 1920;
