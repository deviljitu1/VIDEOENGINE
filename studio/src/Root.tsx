import { Composition, Folder } from "remotion";
import { Diagnostics } from "./Diagnostics";
import { Production } from "./engine/Production";
import { profiles, totalFrames } from "./engine/types";
import { JobCompositions } from "./JobCompositions";
import { CharacterCompositions } from "./characters/compositions";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="Production" component={Production} durationInFrames={1} fps={30} width={1920} height={1080}
        defaultProps={{ profile: "landscape", fps: 30, transitionSeconds: 0.35, brand: { background: "#141414", foreground: "#ffffff", accent: "#bcbcbc", fontFamily: "Arial, sans-serif" }, scenes: [], audio: [], captions: [] }}
        calculateMetadata={({ props }) => ({ ...profiles[props.profile], fps: props.fps, durationInFrames: totalFrames(props) })}
      />
      <Folder name="Diagnostics">
        <Composition id="RenderCheck" component={Diagnostics} durationInFrames={60} fps={30} width={1280} height={720} />
      </Folder>
      <CharacterCompositions />
      <JobCompositions />
    </>
  );
};
