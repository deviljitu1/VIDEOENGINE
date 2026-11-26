---
name: video-music-selection
description: "Choose whether music helps a Frameforge video, research relevant internet or Instagram Reels tracks, and integrate approved music while preserving supplied voice, soundtrack and editing-style instructions. Use for music requests or an unresolved soundtrack choice during video planning. Do not add music to every video or activate for unrelated edits with a settled audio choice."
---

# Video Music Selection

Work in `<WORKSPACE>`. Read its `AGENTS.md`, the client's profile and the current video's brief and audio decisions. The root Frameforge timeline owns the finished video and its separately editable audio tracks.

## Decide before searching or adding

Music is an optional creative choice for this video. Match the subject, purpose, mood, audience, pacing, reference style and existing sound. A trend alone does not make a song relevant. A voice-led explanation, intimate speech, natural sound or an already complete reference soundtrack may work best without new music.

| User instruction or current state | Action |
| --- | --- |
| No music, voice only, keep the audio, or the approved edit is already silent | Preserve that choice. Do not search, suggest a replacement or add a song unless the user reopens the choice. |
| User supplies music, says same audio, or has approved a soundtrack | Use that recording and timing. Search only if asked to replace it or the actual file is missing. |
| User supplies voice and an editing-style reference | Keep the supplied voice as the main audio and timing anchor. Match the reference's visual style. Do not replace the voice with the reference's narrator, copy its song automatically, generate a new voice, or rewrite the spoken content. |
| Find songs, suggest music, or show options | Research and recommend. Wait for the track choice before adding it. |
| Find the best music and add it, use this song, or approved music in the current plan | This authorizes selection and integration. Proceed without asking again unless a material constraint prevents that choice. |
| Only the visuals are specified, including raw footage only | Inspect existing audio. Do not assume this authorizes a song, a new voiceover, or silence. If music would help and the choice matters, make a relevant proposal and ask once. |
| A trim, caption fix, colour correction or other narrow edit with settled audio | Keep the soundtrack. Do not reopen music selection. |

Where music adds little, retain the appropriate existing voice, natural sound or silence and continue. Do not force a music question into every video request.

For an unresolved choice, show a concrete recommendation with a link or short available preview and one sentence explaining its fit. Ask one compact question, for example: "Use this track, find a different one, or keep your supplied voice without music?" For a footage montage, offer "keep it silent" instead of a voice-only option. Keep the question pending and do not add music while waiting. Bundle it with the existing concept/storyboard review when practical. Once answered, retain the choice through later revisions.

## Research for this particular video

- Write a short music brief: audio role (foreground music or background under voice), mood, energy progression, vocal/instrumental preference, approximate cut rhythm, usable length, ending and any must-use recording. Respect the user's language and artist preferences.
- Search the internet when asked to find music. If the user requests Instagram Reels audio, check Instagram's actual audio page and relevant example Reels when accessible. Record title, artist, exact version and audio URL. Do not substitute a cover, slowed remix or original-audio upload without identifying it.
- Prefer one strong candidate and at most two useful alternatives. Compare musical fit and available sections, not just popularity. Do not claim a track is currently trending from an old article or a Reel count alone. Distinguish a verified page from a failed playback or a blocked account check.
- Use the user's requested sources. Otherwise look for appropriate tracks with a clear usable source, such as the artist's site, Mixkit, Pixabay or Meta Sound Collection. Do not require paid APIs or installs when the existing browser and tools suffice.
- An Instagram sound page confirms catalogue presence, not availability for every account, region, ad or exported file. If the song can only be applied inside Instagram, give its exact sound link and cue instructions with a matching upload-ready export. Do not promise native audio attribution from embedding an MP3.
- Keep full recordings, promotional previews and excerpts accurately labelled. Do not claim a preview is a full track or that playback access supplies a production licence. Record source and known usage terms without inventing permission. Do not bypass protected downloads or paywalls. A user's decision for one song does not become a permanent copyright waiver for every project.

Use a short excerpt in the actual scene context when playback is available. Be clear if selection is based on descriptions and measurements rather than subjective listening. Avoid calling waveform analysis a listening review.

## Integrate without losing the voice or style

1. Preserve the current timeline and previous exports. Store the selected original file under the client's current video `assets/audio/`; retain an audio manifest with title, artist, source page, exact version, file type, selected source range and processing.
2. Read the selected audio with `.\tools\media-reader\read.ps1 <audio> --no-speech` for music. Run one reader at a time. Use the existing voice recording and its word timings as the primary timing anchor whenever the user supplied voice. Avoid downloading speech models for a music-only task.
3. For voice-led edits, fit an approved unobtrusive bed around the voice. Usually prefer an instrumental or sparse arrangement; competing lyrics, busy midrange and big drops can distract. Duck or automate music around speech. Do not remove meaningful voice pauses or change the visual style just to hit music beats.
4. For music-led footage, choose a coherent phrase and align important cuts or reveals to measured beats or musical changes where that improves the edit. Avoid cutting on every beat by habit. Stay within each source clip's usable ranges and preserve the intended closing hold.
5. Put music on a separate editable Frameforge audio track. Keep voice, original location sound and sound effects separate too. Add a clean start and ending without artificial silence or abrupt truncation. Measure gain and true peak rather than relying on a fixed volume number.
6. Export a new version from Frameforge, review the picture and music together when playback is available, run `.\tools\media-reader\read.ps1 qa <final.mp4>` and the workspace sound check. With voice, pass the actual voice and music stems to check intelligibility. Fix applicable failures. For an intentionally silent/voice-only result, record why absent music checks are inapplicable instead of adding music to satisfy them.
7. Update the video's audio decision, source/cue notes, latest export and delivery status. Keep a silent or voice-only alternative when requested or useful for applying native Instagram audio. Do not publish or upload the video as part of selecting music.

## Persist the choice

Add or update an `audio` entry in the video's existing `contract.json` rather than creating another approval system. Useful fields are `mode` (`keep-existing`, `voice-only`, `voice-plus-music`, `music-only`, `natural-sound` or `silent`), `voiceFile`, `musicFile`, `sourceUrl`, `sourceIn`, `reason`, `authorization` (the user's actual request/choice), and `referenceStyle`. Retain supplied recordings as locks and treat adding a new bed as a separate decision. Reopen the choice only when the user asks or the brief materially changes.
