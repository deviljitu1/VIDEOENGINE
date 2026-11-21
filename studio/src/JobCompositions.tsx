// Job compositions, grouped by project. Keep ids unchanged: job render scripts select them by id.
import { Composition, Folder } from "remotion";
import { DealDockAdvanced } from "./DealDockAdvanced";
import { DealDockDemo } from "./DealDockDemo";
import { DealDockKinetic } from "./DealDockKinetic";
import { DealDockLaunch } from "./DealDockLaunch";

export const JobCompositions: React.FC = () => (
  <Folder name="Jobs">
    <Folder name="DealDock">
      <Composition id="DealDockKinetic20261111" component={DealDockKinetic} durationInFrames={911} fps={30} width={1080} height={1920} />
      <Composition id="DealDockAdvanced20261110" component={DealDockAdvanced} durationInFrames={911} fps={30} width={1080} height={1920} />
      <Composition id="DealDockLaunch20261110" component={DealDockLaunch} durationInFrames={911} fps={30} width={1080} height={1920} />
      <Composition id="DealDockLaunchDemo" component={DealDockDemo} durationInFrames={450} fps={30} width={1080} height={1920} />
    </Folder>
  </Folder>
);
