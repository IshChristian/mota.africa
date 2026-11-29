import { Easing, interpolate, spring } from "remotion";

export const RED = "#D71920";
export const RED_LIGHT = "#FF5965";
export const DARK = "#141414";
export const CREAM = "#F6F4F1";
export const FONT = "'Manrope', 'Inter', 'Helvetica Neue', Arial, sans-serif";

export const TRANSITION_FRAMES = 9;

export const pop = (frame: number, fps: number, delay = 0, damping = 11) =>
  spring({ frame: frame - delay, fps, config: { damping, stiffness: 180, mass: 0.6 } });

export const ease = (frame: number, from: number, to: number, out: [number, number]) =>
  interpolate(frame, [from, to], out, { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.2, 0.8, 0.2, 1) });

/** A small scale "thump" on every beat, like an editor's zoom-on-beat. */
export const beatPulse = (frame: number, fps: number, bpm: number, strength = 0.025) => {
  const beatFrames = (60 / bpm) * fps;
  const phase = (frame % beatFrames) / beatFrames;
  return 1 + strength * Math.exp(-phase * 7);
};
