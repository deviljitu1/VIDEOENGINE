import { Audio } from "@remotion/media";
import { Sequence, staticFile, useVideoConfig } from "remotion";
import type { AudioCue } from "./types";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export const AudioMix = ({ cues }: { cues: AudioCue[] }) => {
  const { fps } = useVideoConfig();
  const voices = cues.filter((cue) => cue.role === "voiceover");
  return <>{cues.map((cue) => <Sequence key={cue.id} name={`${cue.role}: ${cue.id}`} from={Math.round(cue.start * fps)} durationInFrames={Math.max(1, Math.round(cue.duration * fps))}>
    <Audio src={staticFile(cue.src)} trimBefore={Math.round((cue.trimBefore ?? 0) * fps)} loop={cue.loop} volume={(frame) => {
      const seconds = frame / fps;
      const timelineTime = cue.start + seconds;
      const fadeIn = cue.fadeIn ?? (cue.role === "sfx" ? 0 : 0.1);
      const fadeOut = cue.fadeOut ?? (cue.role === "sfx" ? 0 : 0.1);
      const fade = Math.min(fadeIn > 0 ? clamp(seconds / fadeIn) : 1, fadeOut > 0 ? clamp((cue.duration - seconds) / fadeOut) : 1);
      const voiceActivity = Math.max(0, ...voices.map((voice) => Math.min(clamp((timelineTime - voice.start + 0.12) / 0.12), clamp((voice.start + voice.duration + 0.2 - timelineTime) / 0.2))));
      const duckDb = cue.role === "music" || cue.role === "ambience" ? -10 * voiceActivity : 0;
      return Math.min(1, Math.pow(10, (cue.gainDb + duckDb) / 20) * fade);
    }} />
  </Sequence>)}</>;
};
