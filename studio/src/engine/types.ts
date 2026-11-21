export type OutputProfile = "landscape" | "portrait" | "square";
export const profiles = {
  landscape: { width: 1920, height: 1080 },
  portrait: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

export type Brand = {
  background: string;
  foreground: string;
  accent: string;
  fontFamily: string;
};
export type Scene = {
  id: string;
  duration: number;
  title?: string;
  body?: string;
  image?: string;
  entrance?: "rise" | "scale" | "none";
};
export type AudioCue = {
  id: string;
  src: string;
  start: number;
  duration: number;
  role: "music" | "voiceover" | "sfx" | "ambience";
  gainDb: number;
  trimBefore?: number;
  fadeIn?: number;
  fadeOut?: number;
  loop?: boolean;
};
export type Caption = { start: number; end: number; text: string };
export type ProductionProps = {
  profile: OutputProfile;
  fps: number;
  transitionSeconds: number;
  brand: Brand;
  scenes: Scene[];
  audio: AudioCue[];
  captions: Caption[];
};

export const sceneFrames = (scene: Scene, fps: number) =>
  Math.max(1, Math.round(scene.duration * fps));
export const overlapFrames = (props: ProductionProps) => {
  if (props.scenes.length < 2) return 0;
  return Math.max(0, Math.min(
    Math.round(props.transitionSeconds * props.fps),
    ...props.scenes.map((scene) => sceneFrames(scene, props.fps) - 1),
  ));
};
export const totalFrames = (props: ProductionProps) =>
  Math.max(1, props.scenes.reduce((sum, scene) => sum + sceneFrames(scene, props.fps), 0)
    - overlapFrames(props) * Math.max(0, props.scenes.length - 1));
