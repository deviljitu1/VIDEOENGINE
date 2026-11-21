import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { AudioMix } from "./engine/AudioMix";

export const Diagnostics = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  return <AbsoluteFill style={{ background: "#141414", fontFamily: "Arial, sans-serif", color: "white", padding: width * 0.06 }}>
    <div style={{ fontSize: width * 0.035 }}>TECHNICAL TEST · NO CREATIVE BRIEF</div>
    <div style={{ display: "flex", height: height * 0.2, marginTop: height * 0.1 }}>
      {["#ffffff", "#ffff00", "#00ffff", "#00ff00", "#ff00ff", "#ff0000", "#0000ff"].map((color) => <div key={color} style={{ background: color, flex: 1 }} />)}
    </div>
    <div style={{ position: "absolute", left: interpolate(frame, [0, 59], [width * 0.06, width * 0.9]), top: height * 0.65, width: width * 0.04, height: height * 0.06, background: frame >= 15 && frame < 19 ? "white" : "#777" }} />
    <div style={{ position: "absolute", bottom: height * 0.08, fontSize: width * 0.03 }}>Frame {frame.toString().padStart(2, "0")} / 59 · {fps} fps · sync cue at 0.50s</div>
    <AudioMix cues={[{ id: "diagnostic-click", src: "diagnostics/click.ogg", start: 0.5, duration: 0.2, role: "sfx", gainDb: -12 }]} />
  </AbsoluteFill>;
};
