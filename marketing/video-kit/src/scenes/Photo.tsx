import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import type { PhotoScene } from "../types";
import { FONT, RED, pop } from "../theme";
import { useSceneFrame } from "./common";

/** Full-bleed photo with a slow push-in, a title that wipes in and a spinning price sticker. */
export const Photo: React.FC<{ scene: PhotoScene }> = ({ scene }) => {
  const { frame, fps, durationInFrames, outro } = useSceneFrame();
  const zoom = interpolate(frame, [0, durationInFrames], [1.18, 1.0]);
  const card = pop(frame, fps, 0, 12);
  const panX = interpolate(frame, [0, durationInFrames], [-40, 40]);
  const reveal = interpolate(frame, [4, 16], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sub = pop(frame, fps, 12);
  const sticker = pop(frame, fps, 16, 7);

  return (
    <AbsoluteFill style={{ fontFamily: FONT, background: "#000" }}>
      {/* Landscape photos: blurred copy fills the vertical frame, the sharp photo sits on top as a tilted card. */}
      <AbsoluteFill style={{ transform: `scale(${1.3 * outro})` }}>
        <Img src={staticFile(`img/${scene.image}`)} style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(40px) brightness(0.55) saturate(1.2)" }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 300 }}>
        <div
          style={{
            width: 960,
            borderRadius: 40,
            overflow: "hidden",
            boxShadow: "0 50px 120px rgba(0,0,0,0.6)",
            border: "6px solid rgba(255,255,255,0.9)",
            transform: `translateY(${(1 - card) * 700}px) rotate(${(1 - card) * 8 - 2}deg) scale(${0.96 + 0.04 * card})`,
          }}
        >
          <Img src={staticFile(`img/${scene.image}`)} style={{ width: "100%", display: "block", transform: `scale(${zoom}) translateX(${panX * 0.4}px)` }} />
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0) 50%, rgba(10,10,10,0.9) 80%)" }} />
      <AbsoluteFill style={{ justifyContent: "flex-end", padding: "0 80px 330px" }}>
        <div style={{ clipPath: `inset(0 ${100 - reveal}% 0 0)` }}>
          <div style={{ color: "#fff", fontSize: 104, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>{scene.title}</div>
        </div>
        {scene.subtitle ? (
          <div style={{ color: "#e9e9e9", fontSize: 46, fontWeight: 600, marginTop: 24, opacity: sub, transform: `translateY(${(1 - sub) * 30}px)` }}>{scene.subtitle}</div>
        ) : null}
        <div style={{ width: interpolate(frame, [6, 20], [0, 220], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), height: 10, background: RED, borderRadius: 10, marginTop: 30 }} />
      </AbsoluteFill>
      {scene.sticker ? (
        <div
          style={{
            position: "absolute",
            right: 50,
            top: 230,
            padding: "26px 34px",
            borderRadius: 28,
            background: RED,
            color: "#fff",
            fontSize: 58,
            fontWeight: 800,
            boxShadow: "0 20px 60px rgba(0,0,0,0.45)",
            transform: `rotate(${(1 - sticker) * -90 + 6}deg) scale(${sticker})`,
          }}
        >
          {scene.sticker}
        </div>
      ) : null}
      {scene.credit ? <div style={{ position: "absolute", left: 80, bottom: 270, color: "rgba(255,255,255,0.55)", fontSize: 24 }}>{scene.credit}</div> : null}
    </AbsoluteFill>
  );
};
