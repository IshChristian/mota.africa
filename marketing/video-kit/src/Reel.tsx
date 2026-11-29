import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Img, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { cube } from "@remotion/transitions/cube";
import { flip } from "@remotion/transitions/flip";
import { iris } from "@remotion/transitions/iris";
import { clockWipe } from "@remotion/transitions/clock-wipe";
import { pushCut } from "@remotion/transitions/push-cut";
import type { ReelProps, Scene, Transition } from "./types";
import { RED, TRANSITION_FRAMES, beatPulse } from "./theme";
import { Hook } from "./scenes/Hook";
import { Phone } from "./scenes/Phone";
import { Photo } from "./scenes/Photo";
import { Cta, List, Price } from "./scenes/Others";

export const WIDTH = 1080;
export const HEIGHT = 1920;

const DEFAULT_TRANSITIONS: Transition[] = ["push", "slide-left", "wipe", "cube", "push", "iris", "slide-up", "flip"];
const DEFAULT_BEATS: Record<Scene["type"], number> = { hook: 4, phone: 4, photo: 4, list: 3, price: 4, cta: 5 };

export const beatFrames = (bpm: number, fps: number) => (60 / bpm) * fps;
export const sceneFrames = (s: Scene, bpm: number, fps: number) => Math.round((s.beats ?? DEFAULT_BEATS[s.type]) * beatFrames(bpm, fps));
export const totalFrames = (p: ReelProps, fps: number) =>
  p.scenes.reduce((sum, s) => sum + sceneFrames(s, p.bpm, fps), 0) - TRANSITION_FRAMES * Math.max(0, p.scenes.length - 1);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const presentation = (name: Transition): any => {
  switch (name) {
    case "slide-left": return slide({ direction: "from-right" });
    case "slide-up": return slide({ direction: "from-bottom" });
    case "wipe": return wipe({ direction: "from-left" });
    case "cube": return cube({ direction: "from-right" });
    case "flip": return flip({ direction: "from-right" });
    case "iris": return iris({ width: WIDTH, height: HEIGHT });
    case "clock": return clockWipe({ width: WIDTH, height: HEIGHT });
    default: return pushCut({ flashColor: "#ffffff", flashOpacity: 0.55, flashFrames: 3 });
  }
};

const useFont = () => {
  const [handle] = useState(() => delayRender("Loading Manrope"));
  useEffect(() => {
    const font = new FontFace("Manrope", `url(${staticFile("fonts/Manrope.ttf")}) format('truetype')`, { weight: "200 800" });
    font.load().then((f) => { (document.fonts as unknown as { add: (x: FontFace) => void }).add(f); continueRender(handle); }).catch(() => continueRender(handle));
  }, [handle]);
};

const SceneView: React.FC<{ scene: Scene; bpm: number; wordGap: number }> = ({ scene, bpm, wordGap }) => {
  switch (scene.type) {
    case "hook": return <Hook scene={scene} wordGap={wordGap} />;
    case "phone": return <Phone scene={scene} bpm={bpm} />;
    case "photo": return <Photo scene={scene} />;
    case "list": return <List scene={scene} />;
    case "price": return <Price scene={scene} />;
    case "cta": return <Cta scene={scene} />;
  }
};

/** Whole video gets a gentle zoom thump on every beat, like editors do in CapCut. */
const BeatCamera: React.FC<{ bpm: number; children: React.ReactNode }> = ({ bpm, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return <AbsoluteFill style={{ transform: `scale(${beatPulse(frame, fps, bpm, 0.018)})` }}>{children}</AbsoluteFill>;
};

const BrandBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 0, left: 0, height: 10, width: `${(frame / durationInFrames) * 100}%`, background: RED }} />
      <Img src={staticFile("img/mota-logo.png")} style={{ position: "absolute", top: 80, right: 60, width: 130, opacity: 0.9 }} />
    </AbsoluteFill>
  );
};

export const Reel: React.FC<ReelProps> = (props) => {
  useFont();
  const { fps, durationInFrames } = useVideoConfig();
  const { bpm, scenes } = props;
  const half = Math.round(beatFrames(bpm, fps) / 2);
  const wordGap = Math.max(4, half);

  // Where each scene starts on the final timeline (transitions overlap scenes).
  const starts: number[] = [];
  let at = 0;
  scenes.forEach((s, i) => { starts.push(at); at += sceneFrames(s, bpm, fps) - (i < scenes.length - 1 ? TRANSITION_FRAMES : 0); });

  const volume = props.musicVolume ?? 0.8;
  const fadeOut = (f: number) => interpolate(f, [durationInFrames - 20, durationInFrames], [volume, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <BeatCamera bpm={bpm}>
        <TransitionSeries>
          {scenes.map((scene, i) => (
            <React.Fragment key={i}>
              {i > 0 ? (
                <TransitionSeries.Transition presentation={presentation(scene.transition ?? DEFAULT_TRANSITIONS[(i - 1) % DEFAULT_TRANSITIONS.length])} timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })} />
              ) : null}
              <TransitionSeries.Sequence durationInFrames={sceneFrames(scene, bpm, fps)}>
                <SceneView scene={scene} bpm={bpm} wordGap={wordGap} />
              </TransitionSeries.Sequence>
            </React.Fragment>
          ))}
        </TransitionSeries>
      </BeatCamera>
      {props.showBrand !== false ? <BrandBar /> : null}

      {/* Sound: music bed, a whoosh on every cut, pops on the hook words, impacts and a riser into the end card. */}
      <Audio src={staticFile(`audio/${props.music}`)} volume={fadeOut} />
      {starts.slice(1).map((s, i) => (
        <Sequence key={`w${i}`} from={Math.max(0, s - 3)} durationInFrames={20}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.55} />
        </Sequence>
      ))}
      {scenes.map((scene, i) => {
        if (scene.type !== "hook") return null;
        const n = scene.text.split(/\s+/).filter(Boolean).length;
        return (
          <React.Fragment key={`h${i}`}>
            {new Array(n).fill(0).map((_, k) => (
              <Sequence key={k} from={starts[i] + k * wordGap} durationInFrames={6}>
                <Audio src={staticFile("audio/pop.wav")} volume={0.45} />
              </Sequence>
            ))}
            <Sequence from={starts[i] + (n - 1) * wordGap} durationInFrames={27}>
              <Audio src={staticFile("audio/impact.wav")} volume={0.6} />
            </Sequence>
          </React.Fragment>
        );
      })}
      {scenes.map((scene, i) =>
        scene.type === "list" || scene.type === "price" ? (
          <Sequence key={`i${i}`} from={starts[i] + 2} durationInFrames={27}>
            <Audio src={staticFile("audio/impact.wav")} volume={0.35} />
          </Sequence>
        ) : scene.type === "phone" ? (
          <Sequence key={`c${i}`} from={starts[i] + Math.round(sceneFrames(scene, bpm, fps) * 0.45)} durationInFrames={5}>
            <Audio src={staticFile("audio/click.wav")} volume={0.7} />
          </Sequence>
        ) : scene.type === "cta" ? (
          <React.Fragment key={`r${i}`}>
            <Sequence from={Math.max(0, starts[i] - 36)} durationInFrames={36}>
              <Audio src={staticFile("audio/riser.wav")} volume={0.4} />
            </Sequence>
            <Sequence from={starts[i]} durationInFrames={27}>
              <Audio src={staticFile("audio/impact.wav")} volume={0.7} />
            </Sequence>
          </React.Fragment>
        ) : null,
      )}
    </AbsoluteFill>
  );
};
