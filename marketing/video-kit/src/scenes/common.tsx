import React from "react";
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { DARK, RED } from "../theme";

/** Moving dark background: two soft red glows drifting, plus film grain. Never a flat colour. */
export const LiveBackground: React.FC<{ seed?: string; light?: boolean }> = ({ seed = "bg", light }) => {
  const frame = useCurrentFrame();
  const x1 = 30 + 20 * Math.sin(frame / 40 + random(seed) * 6);
  const y1 = 25 + 15 * Math.cos(frame / 55);
  const x2 = 70 + 18 * Math.cos(frame / 47 + random(seed + "b") * 6);
  const y2 = 75 + 12 * Math.sin(frame / 38);
  const base = light ? "#F6F4F1" : DARK;
  const glow = light ? "rgba(215,25,32,0.16)" : "rgba(215,25,32,0.45)";
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${x1}% ${y1}%, ${glow}, transparent 45%), radial-gradient(circle at ${x2}% ${y2}%, ${light ? "rgba(20,20,20,0.08)" : "rgba(255,89,101,0.25)"}, transparent 40%), ${base}`,
      }}
    >
      <Grain />
    </AbsoluteFill>
  );
};

export const Grain: React.FC = () => {
  const frame = useCurrentFrame();
  const shift = Math.floor(frame / 2) % 4;
  return (
    <AbsoluteFill
      style={{
        opacity: 0.07,
        backgroundImage:
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        backgroundPosition: `${shift * 37}px ${shift * 53}px`,
        mixBlendMode: "overlay",
      }}
    />
  );
};

/** Words of a line, *starred* words marked as highlighted. */
export const splitWords = (text: string) =>
  text.split(/\s+/).filter(Boolean).map((w) => ({ word: w.replace(/\*/g, ""), hot: /^\*.*\*[.,!?]*$/.test(w) || /^\*/.test(w) }));

/** A rounded label that slides in, used for captions and badges. */
export const Chip: React.FC<{ children: React.ReactNode; progress: number; dark?: boolean; style?: React.CSSProperties }> = ({ children, progress, dark, style }) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 14,
      padding: "18px 30px",
      borderRadius: 999,
      background: dark ? DARK : "#fff",
      color: dark ? "#fff" : DARK,
      fontWeight: 800,
      fontSize: 44,
      boxShadow: "0 18px 50px rgba(0,0,0,0.35)",
      transform: `translateY(${(1 - progress) * 40}px) scale(${0.8 + 0.2 * progress})`,
      opacity: progress,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Subtle camera shake for impact moments. */
export const useShake = (from: number, length = 8, power = 14) => {
  const frame = useCurrentFrame();
  const t = frame - from;
  if (t < 0 || t > length) return "translate(0,0)";
  const k = 1 - t / length;
  return `translate(${(random(`sx${frame}`) - 0.5) * power * k}px, ${(random(`sy${frame}`) - 0.5) * power * k}px)`;
};

export const Underline: React.FC<{ progress: number }> = ({ progress }) => (
  <span
    style={{
      position: "absolute",
      left: -10,
      right: -10,
      bottom: 6,
      height: "42%",
      background: RED,
      transformOrigin: "left center",
      transform: `scaleX(${progress}) skewX(-8deg)`,
      zIndex: -1,
      borderRadius: 8,
    }}
  />
);

export const useSceneFrame = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const outro = interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 1.04], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { frame, fps, durationInFrames, outro };
};
