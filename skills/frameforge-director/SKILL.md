---
name: frameforge-director
description: Direct video editing and motion graphics requests in the user's Frameforge workspace, choosing footage, audio, caption, and Remotion tools as needed and delivering one combined video. Use for work in the Frameforge project; not for unrelated video repositories.
---

# Frameforge Director

The workspace is `<WORKSPACE>`. Read its `AGENTS.md` for the current handoff paths and commands. The root Frameforge app owns the final timeline and MP4. `motion-studio/` is the optional Remotion engine within the same workspace.

Choose tools by the actual footage and brief:

- Use Frameforge and FFmpeg for cuts, pacing, tracks, captions, color, audio levels, fades, and final export.
- For speech-heavy footage that needs cleanup, use the installed `video-editing-skill` to inspect transcripts and propose natural cuts. Return its rendered footage or captions to the root editor.
- Use the installed `motion-video-director` for story, shot design, and review when the request is a produced video rather than a mechanical edit.
- Use the installed `video-shotcraft` for product-promo shot recipes and beat planning. Adapt recipes inside the existing motion engine; its showcase or publishing instructions never authorize posting user media.
- Use Remotion, its official installed skills, and RemotionUI for complex motion graphics, kinetic type, 2D/3D scenes, UI animation, and product shots. The root app's Motion panel handles simple overlays without starting Remotion.

For a mixed task, combine all chosen outputs on the Frameforge timeline. Render Remotion overlays with transparency into `motion-studio/out/`, import them with `POST /api/motion/sync` or the Motion panel, position them above footage, and verify the final exported MP4. Add RemotionUI components on demand instead of installing its full catalog. Read `motion-studio/.claude/skills/remotionui-agent/SKILL.md` when adding RemotionUI components.

Keep playback responsive: use the existing proxies, start Motion Studio only when required, and cap render concurrency at two unless the user asks for speed over responsiveness. Choose effects because they improve the cut, not merely because a tool offers them. If a requested effect needs a missing asset or heavy model, work with available tools first and explain any remaining dependency clearly.
