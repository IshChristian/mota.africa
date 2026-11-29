import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import type { HookScene } from "../types";
import { FONT, RED, RED_LIGHT, pop } from "../theme";
import { LiveBackground, Underline, splitWords, useSceneFrame, useShake } from "./common";

/** First 1-2 seconds: big words slam in one by one, the key word gets a red marker. */
export const Hook: React.FC<{ scene: HookScene; wordGap: number }> = ({ scene, wordGap }) => {
  const { frame, fps, outro } = useSceneFrame();
  const words = splitWords(scene.text);
  const lastWordAt = (words.length - 1) * wordGap;
  const shake = useShake(lastWordAt, 9, 22);
  const zoom = interpolate(frame, [0, 90], [1.08, 1], { extrapolateRight: "clamp" }) * outro;
  const size = words.length > 7 ? 104 : words.length > 4 ? 124 : 150;

  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      {scene.image ? (
        <AbsoluteFill>
          <Img src={staticFile(`img/${scene.image}`)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${1.25 - frame * 0.002})`, filter: "brightness(0.45) saturate(1.1)" }} />
          <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,20,20,0.2), rgba(20,20,20,0.85))" }} />
        </AbsoluteFill>
      ) : (
        <LiveBackground seed={scene.text} />
      )}
      <AbsoluteFill style={{ justifyContent: "center", padding: "0 90px", transform: `${shake} scale(${zoom})` }}>
        {scene.kicker ? (
          <div style={{ color: RED_LIGHT, fontSize: 46, fontWeight: 800, letterSpacing: 6, textTransform: "uppercase", marginBottom: 30, opacity: 1 }}>{scene.kicker}</div>
        ) : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 26px", alignItems: "baseline" }}>
          {words.map((w, i) => {
            const p = i === 0 ? Math.max(0.55, pop(frame, fps, -2, 9)) : pop(frame, fps, i * wordGap, 9);
            const hi = interpolate(frame, [i * wordGap + 4, i * wordGap + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <span
                key={i}
                style={{
                  position: "relative",
                  zIndex: 1,
                  color: "#fff",
                  fontSize: size,
                  fontWeight: 800,
                  lineHeight: 1.05,
                  letterSpacing: -3,
                  display: "inline-block",
                  transformOrigin: "left bottom",
                  opacity: Math.min(1, p * 1.4),
                  transform: `translateY(${(1 - p) * 70}px) scale(${1.6 - 0.6 * p}) rotate(${(1 - p) * (i % 2 ? 6 : -6)}deg)`,
                  textShadow: "0 10px 40px rgba(0,0,0,0.45)",
                }}
              >
                {w.hot ? <Underline progress={hi} /> : null}
                {w.word}
              </span>
            );
          })}
        </div>
        {scene.emoji ? (
          <div style={{ fontSize: 150, marginTop: 40, transform: `scale(${pop(frame, fps, lastWordAt + 3, 7)}) rotate(${Math.sin(frame / 6) * 8}deg)`, transformOrigin: "left center" }}>{scene.emoji}</div>
        ) : null}
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 90, bottom: 260, width: interpolate(frame, [0, lastWordAt + 10], [0, 260], { extrapolateRight: "clamp" }), height: 10, borderRadius: 10, background: RED }} />
    </AbsoluteFill>
  );
};
