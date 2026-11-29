import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile } from "remotion";
import type { PhoneScene } from "../types";
import { DARK, FONT, RED, pop } from "../theme";
import { Chip, LiveBackground, useSceneFrame } from "./common";

/** App screenshot in a phone that flies up with a 3D tilt, a tap ripple and a badge. */
export const Phone: React.FC<{ scene: PhoneScene; bpm: number }> = ({ scene }) => {
  const { frame, fps, durationInFrames, outro } = useSceneFrame();
  const enter = pop(frame, fps, 0, 13);
  const tilt = interpolate(frame, [0, durationInFrames], [14, -6]);
  const drift = interpolate(frame, [0, durationInFrames], [0, -60]);
  const tapAt = Math.round(durationInFrames * 0.45);
  const tap = interpolate(frame, [tapAt, tapAt + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const press = frame >= tapAt && frame < tapAt + 5 ? 0.97 : 1;
  const W = 640;
  const H = W * (1688 / 780);

  return (
    <AbsoluteFill style={{ fontFamily: FONT }}>
      <LiveBackground seed={scene.image} light />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 170 }}>
        <Chip progress={pop(frame, fps, 3)} dark style={{ fontSize: 50, maxWidth: 900, textAlign: "center", borderRadius: 34 }}>
          {scene.caption}
        </Chip>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1800, paddingTop: 170 }}>
        <div
          style={{
            width: W,
            height: H,
            borderRadius: 70,
            padding: 18,
            background: DARK,
            boxShadow: "0 60px 120px rgba(0,0,0,0.35), 0 0 0 4px #2b2b2b inset",
            transform: `translateY(${(1 - enter) * 900 + drift}px) rotateY(${tilt}deg) rotateX(6deg) scale(${(0.92 + 0.08 * enter) * press * outro})`,
            position: "relative",
          }}
        >
          <div style={{ width: "100%", height: "100%", borderRadius: 54, overflow: "hidden", position: "relative", background: "#fff" }}>
            <Img src={staticFile(`img/${scene.image}`)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
            {scene.tap ? (
              <div
                style={{
                  position: "absolute",
                  left: `${scene.tap.x * 100}%`,
                  top: `${scene.tap.y * 100}%`,
                  width: 160,
                  height: 160,
                  marginLeft: -80,
                  marginTop: -80,
                  borderRadius: "50%",
                  border: `10px solid ${RED}`,
                  opacity: tap > 0 ? 1 - tap : 0,
                  transform: `scale(${0.3 + tap * 1.4})`,
                }}
              />
            ) : null}
          </div>
          <div style={{ position: "absolute", top: 34, left: "50%", width: 170, height: 40, marginLeft: -85, borderRadius: 30, background: DARK }} />
        </div>
      </AbsoluteFill>
      {scene.badge ? (
        <div style={{ position: "absolute", right: 70, bottom: 420 }}>
          <Chip progress={pop(frame, fps, tapAt + 4, 8)} style={{ background: RED, color: "#fff", fontSize: 52, transform: `rotate(-4deg) scale(${pop(frame, fps, tapAt + 4, 8)})` }}>
            {scene.badge}
          </Chip>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
