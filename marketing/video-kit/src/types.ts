// A reel is a list of scenes. The daily marketing run writes one JSON file in this shape
// (see examples/*.json) and renders it; the template does the motion, transitions and sound.

export type Transition = "push" | "slide-left" | "slide-up" | "wipe" | "cube" | "flip" | "iris" | "clock";

type Base = {
  /** Length in beats (one beat ≈ 0.54 s at 112 BPM). Cuts land on the beat. */
  beats?: number;
  /** How this scene enters. */
  transition?: Transition;
};

export type HookScene = Base & {
  type: "hook";
  /** Short punchy line; words appear one by one. Wrap a word in *stars* to highlight it in red. */
  text: string;
  /** Small line above, e.g. "POV:" or "Kigali, listen". */
  kicker?: string;
  emoji?: string;
  /** Optional photo behind the text (path under public/img). */
  image?: string;
};

export type PhoneScene = Base & {
  type: "phone";
  /** App screenshot under public/img, e.g. "app/choose-ride.webp". */
  image: string;
  caption: string;
  /** Where the tap ripple appears, as 0..1 of the screen. */
  tap?: { x: number; y: number };
  /** Short label that pops next to the phone, e.g. "2 min away". */
  badge?: string;
};

export type PhotoScene = Base & {
  type: "photo";
  image: string;
  title: string;
  subtitle?: string;
  /** Sticker that spins in, e.g. "25k–45k RWF". */
  sticker?: string;
  credit?: string;
};

export type ListScene = Base & {
  type: "list";
  number: number;
  text: string;
  icon?: string;
};

export type PriceScene = Base & {
  type: "price";
  label: string;
  from: number;
  to: number;
  unit?: string;
  note?: string;
};

export type CtaScene = Base & {
  type: "cta";
  title: string;
  url: string;
  phone?: string;
  button?: string;
};

export type Scene = HookScene | PhoneScene | PhotoScene | ListScene | PriceScene | CtaScene;

export type ReelProps = {
  /** File in public/audio: beat-amapiano.wav (112 BPM) or beat-pop.wav (120 BPM). */
  music: string;
  bpm: number;
  /** 0..1, default 0.8 */
  musicVolume?: number;
  /** Which logo to show: the MOTA logo (rides, drivers) or the MOTA HomeMove logo. */
  brand?: "mota" | "homemove";
  /** Top progress bar + small MOTA mark. */
  showBrand?: boolean;
  scenes: Scene[];
};
