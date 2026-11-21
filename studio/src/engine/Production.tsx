import { Fragment } from "react";
import { AbsoluteFill } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { SceneContent } from "./Scene";
import { AudioMix } from "./AudioMix";
import { Captions } from "./Captions";
import { overlapFrames, sceneFrames, type ProductionProps } from "./types";

export const Production = (props: ProductionProps) => {
  const overlap = overlapFrames(props);
  return <AbsoluteFill style={{ background: props.brand.background }}>
    <TransitionSeries>{props.scenes.map((scene, index) => <Fragment key={scene.id}>
      {index > 0 && overlap > 0 ? <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: overlap })} /> : null}
      <TransitionSeries.Sequence name={scene.id} durationInFrames={sceneFrames(scene, props.fps)}>
        <SceneContent scene={scene} brand={props.brand} />
      </TransitionSeries.Sequence>
    </Fragment>)}</TransitionSeries>
    <AudioMix cues={props.audio} />
    <Captions captions={props.captions} fontFamily={props.brand.fontFamily} />
  </AbsoluteFill>;
};
