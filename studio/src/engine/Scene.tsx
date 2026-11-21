import { AbsoluteFill, CanvasImage, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Brand, Scene } from "./types";

export const SceneContent = ({ scene, brand }: { scene: Scene; brand: Brand }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const progress = interpolate(frame, [0, Math.max(1, Math.round(fps * 0.5))], [0, 1], {
    easing: Easing.bezier(0.16, 1, 0.3, 1), extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ background: brand.background, color: brand.foreground, fontFamily: brand.fontFamily, padding: "8%", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
    <div style={{ opacity: scene.entrance === "none" ? 1 : progress, translate: scene.entrance === "rise" ? `0 ${(1 - progress) * 36}px` : "0 0", scale: scene.entrance === "scale" ? 0.94 + progress * 0.06 : 1, width: "100%" }}>
      {scene.image ? <CanvasImage src={staticFile(scene.image)} style={{ maxWidth: "80%", maxHeight: height * 0.45, objectFit: "contain" }} /> : null}
      {scene.title ? <h1 style={{ fontSize: width * 0.055, lineHeight: 1.1, margin: "0 0 24px", overflowWrap: "anywhere" }}>{scene.title}</h1> : null}
      {scene.body ? <p style={{ fontSize: width * 0.026, lineHeight: 1.4, margin: 0 }}>{scene.body}</p> : null}
    </div>
  </AbsoluteFill>;
};
