import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import type { Caption } from "./types";

export const Captions = ({ captions, fontFamily }: { captions: Caption[]; fontFamily: string }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const caption = captions.find((item) => frame >= Math.round(item.start * fps) && frame < Math.round(item.end * fps));
  if (!caption) return null;
  return <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", padding: "0 8% 12%", pointerEvents: "none" }}>
    <div style={{ color: "white", background: "rgba(0,0,0,0.82)", padding: "16px 26px", borderRadius: 12, fontFamily, fontSize: width * 0.036, textAlign: "center", lineHeight: 1.3 }}>{caption.text}</div>
  </AbsoluteFill>;
};
