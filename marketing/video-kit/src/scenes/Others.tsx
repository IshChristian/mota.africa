import React from "react";
import { AbsoluteFill, Img, interpolate, random, staticFile } from "remotion";
import type { CtaScene, ListScene, PriceScene } from "../types";
import { DARK, FONT, RED, RED_LIGHT, pop } from "../theme";
import { LiveBackground, useSceneFrame, useShake } from "./common";

/** "1. Pick the right truck": a huge number crashes in, the tip slides under it. */
export const List: React.FC<{ scene: ListScene }> = ({ scene }) => {
  const { frame, fps, outro } = useSceneFrame();
  const n = pop(frame, fps, 0, 8);
  const line = pop(frame, fps, 6, 12);
  const shake = useShake(2, 7, 18);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <LiveBackground seed={`list${scene.number}`} />
      <AbsoluteFill style={{ justifyContent: "center", padding: "0 90px", transform: `${shake} scale(${outro})` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          <div
            style={{
              fontSize: 420,
              fontWeight: 800,
              lineHeight: 0.8,
              color: "transparent",
              WebkitTextStroke: `10px ${RED_LIGHT}`,
              transform: `scale(${2.2 - 1.2 * n}) rotate(${(1 - n) * -20}deg)`,
              opacity: Math.min(1, n * 1.5),
            }}
          >
            {scene.number}
          </div>
          {scene.icon ? <div style={{ fontSize: 170, transform: `scale(${pop(frame, fps, 8, 7)}) rotate(${Math.sin(frame / 7) * 10}deg)` }}>{scene.icon}</div> : null}
        </div>
        <div style={{ color: "#fff", fontSize: 92, fontWeight: 800, lineHeight: 1.08, letterSpacing: -2, marginTop: 50, opacity: line, transform: `translateX(${(1 - line) * -120}px)` }}>
          {scene.text}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** A price range that counts up, with a "guide price" note. */
export const Price: React.FC<{ scene: PriceScene }> = ({ scene }) => {
  const { frame, fps, outro } = useSceneFrame();
  const t = interpolate(frame, [4, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const eased = 1 - Math.pow(1 - t, 3);
  const fmt = (v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(Math.round(v)));
  const shake = useShake(26, 8, 16);
  const label = pop(frame, fps, 0);
  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <LiveBackground seed={scene.label} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center", padding: "0 70px", transform: `${shake} scale(${outro})` }}>
        <div style={{ color: RED_LIGHT, fontSize: 52, fontWeight: 800, letterSpacing: 4, textTransform: "uppercase", opacity: label, transform: `translateY(${(1 - label) * 30}px)` }}>{scene.label}</div>
        <div style={{ color: "#fff", fontSize: 190, fontWeight: 800, letterSpacing: -6, lineHeight: 1, marginTop: 30 }}>
          {fmt(scene.from * eased)}–{fmt(scene.to * eased)}
        </div>
        <div style={{ color: "#fff", fontSize: 70, fontWeight: 800, marginTop: 10 }}>{scene.unit || "RWF"}</div>
        {scene.note ? <div style={{ color: "#cfcfcf", fontSize: 40, marginTop: 40, opacity: pop(frame, fps, 24) }}>{scene.note}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** End card: logo bounces in, button pulses, confetti bursts. */
export const Cta: React.FC<{ scene: CtaScene }> = ({ scene }) => {
  const { frame, fps } = useSceneFrame();
  const logo = pop(frame, fps, 0, 8);
  const title = pop(frame, fps, 6, 12);
  const btn = pop(frame, fps, 12, 9);
  const pulse = 1 + 0.04 * Math.sin(frame / 3.2);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, background: RED }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 40%, rgba(255,255,255,0.18), transparent 55%)` }} />
      {new Array(36).fill(0).map((_, i) => {
        const a = random(`a${i}`) * Math.PI * 2;
        const speed = 18 + random(`s${i}`) * 26;
        const t = Math.max(0, frame - 2);
        const x = 540 + Math.cos(a) * speed * t;
        const y = 760 + Math.sin(a) * speed * t + 0.9 * t * t;
        const size = 14 + random(`z${i}`) * 22;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: size, height: size * 0.5, background: i % 3 ? "#fff" : DARK, opacity: interpolate(t, [0, 40], [1, 0], { extrapolateRight: "clamp" }), transform: `rotate(${t * 20 + i * 40}deg)` }} />
        );
      })}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center", padding: "0 80px" }}>
        <Img src={staticFile("img/mota-logo.png")} style={{ width: 360, transform: `scale(${logo}) rotate(${(1 - logo) * -25}deg)`, filter: "drop-shadow(0 20px 40px rgba(0,0,0,0.3))" }} />
        <div style={{ color: "#fff", fontSize: 96, fontWeight: 800, letterSpacing: -3, lineHeight: 1.05, marginTop: 50, opacity: title, transform: `translateY(${(1 - title) * 40}px)` }}>{scene.title}</div>
        <div
          style={{
            marginTop: 60,
            padding: "34px 64px",
            borderRadius: 999,
            background: "#fff",
            color: RED,
            fontSize: 60,
            fontWeight: 800,
            transform: `scale(${btn * pulse})`,
            boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
          }}
        >
          {scene.button || "Link in bio"} →
        </div>
        <div style={{ color: "#fff", fontSize: 44, fontWeight: 700, marginTop: 50, opacity: btn }}>{scene.url}</div>
        {scene.phone ? <div style={{ color: "rgba(255,255,255,0.85)", fontSize: 40, marginTop: 14, opacity: btn }}>📞 {scene.phone}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
