import React from "react";
import { Composition } from "remotion";
import { HEIGHT, Reel, WIDTH, totalFrames } from "./Reel";
import type { ReelProps } from "./types";
import example from "../examples/homemove-cost.json";

const FPS = 30;

export const Root: React.FC = () => (
  <Composition
    id="MotaReel"
    component={Reel as unknown as React.FC<Record<string, unknown>>}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={totalFrames(example as ReelProps, FPS)}
    defaultProps={example as unknown as Record<string, unknown>}
    calculateMetadata={({ props }) => ({ durationInFrames: totalFrames(props as unknown as ReelProps, FPS) })}
  />
);
