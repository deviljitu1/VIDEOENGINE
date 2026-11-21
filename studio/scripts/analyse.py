"""Analyse a video for hook, pacing, motion, speech, emotion, music and loudness.
Run via:  npm run analyse -- <video file> [language: en|hi|auto]
Writes <video>.analysis/report.md, report.json and frames/ (hook strip + one frame per shot).
All local; models load one at a time to fit an 8 GB machine. Model output is an aid, not human listening.
"""
import gc
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")
STUDIO = Path(__file__).resolve().parent.parent
os.environ.setdefault("HF_HOME", str(STUDIO / ".models" / "hf"))
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
os.environ.setdefault("HF_HUB_OFFLINE", "1")  # models are pre-downloaded into .models/hf
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
os.environ.setdefault("TRANSFORMERS_VERBOSITY", "error")
import warnings  # noqa: E402
warnings.filterwarnings("ignore")

import cv2  # noqa: E402
import librosa  # noqa: E402
import numpy as np  # noqa: E402

video = Path(sys.argv[1]).resolve()
language = sys.argv[2] if len(sys.argv) > 2 else "auto"
if not video.exists():
    sys.exit(f"Video not found: {video}")
out = video.parent / (video.name + ".analysis")
(out / "frames").mkdir(parents=True, exist_ok=True)
report = {"file": str(video), "flags": []}


def run(args, **kw):
    return subprocess.run(args, capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)


def flag(level, text):
    report["flags"].append({"level": level, "text": text})


def step(name):
    print(f"• {name}", flush=True)


# 1. Technical metadata -------------------------------------------------------
step("metadata")
probe = json.loads(run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(video)]).stdout)
v = next(s for s in probe["streams"] if s["codec_type"] == "video")
a = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)
num, den = (int(x) for x in v["avg_frame_rate"].split("/"))
fps = num / den if den else 30.0
duration = float(probe["format"]["duration"])
w, h = int(v["width"]), int(v["height"])
report["technical"] = {"width": w, "height": h, "aspect": f"{w}:{h}", "fps": round(fps, 3), "duration": round(duration, 2),
                       "videoCodec": v["codec_name"], "pixFmt": v.get("pix_fmt"), "audio": bool(a),
                       "audioCodec": a["codec_name"] if a else None}
if (w, h) != (1080, 1920):
    flag("warn", f"Resolution is {w}×{h}; Instagram Reels are best delivered at 1080×1920 (9:16).")

# 2. Shots / cuts -------------------------------------------------------------
step("cuts (PySceneDetect)")
from scenedetect import ContentDetector, detect  # noqa: E402

scenes = detect(str(video), ContentDetector(threshold=27.0), show_progress=False)
shots = [(s.get_seconds(), e.get_seconds()) for s, e in scenes] or [(0.0, duration)]
cuts = [round(s, 2) for s, _ in shots[1:]]
lengths = [e - s for s, e in shots]
report["pacing"] = {"shots": len(shots), "cuts": cuts, "averageShotSeconds": round(float(np.mean(lengths)), 2),
                    "longestShot": {"start": round(shots[int(np.argmax(lengths))][0], 2), "seconds": round(max(lengths), 2)},
                    "cutsPerTenSeconds": round(len(cuts) / max(duration, 0.1) * 10, 2)}
first_cut = cuts[0] if cuts else None
if first_cut is None or first_cut > 3.0:
    flag("info", ("No cuts at all" if first_cut is None else f"First cut at {first_cut} s") + " — nothing changes shot in the first 3 s. Fine for a single-take hook only if the frame itself keeps changing.")

# 3. Motion energy on every frame (OpenCV) -------------------------------------
step("motion (OpenCV, every frame)")
cap = cv2.VideoCapture(str(video))
prev, energy = None, []
while True:
    ok, frame = cap.read()
    if not ok:
        break
    small = cv2.cvtColor(cv2.resize(frame, (90, 160)), cv2.COLOR_BGR2GRAY).astype(np.float32)
    energy.append(0.0 if prev is None else float(np.mean(np.abs(small - prev))))
    prev = small
cap.release()
energy = np.array(energy)
per_sec = [round(float(energy[int(i * fps):int((i + 1) * fps)].mean()), 2) for i in range(int(np.ceil(len(energy) / fps)))]
moving = np.where(energy > 1.0)[0]
first_motion = round(moving[0] / fps, 2) if len(moving) else None
static, start = [], None
for i, e in enumerate(energy):
    if e < 0.3 and start is None:
        start = i
    elif e >= 0.3 and start is not None:
        if (i - start) / fps >= 1.5:
            static.append([round(start / fps, 2), round(i / fps, 2)])
        start = None
if start is not None and (len(energy) - start) / fps >= 1.5:
    static.append([round(start / fps, 2), round(len(energy) / fps, 2)])
report["motion"] = {"firstMotionSeconds": first_motion, "energyPerSecond": per_sec, "staticStretches": static}
if first_motion is None or first_motion > 0.5:
    flag("warn", f"First visible motion at {first_motion}s. In a Reel, something should move within ~0.3–0.5 s.")
for s0, s1 in static:
    flag("warn" if s0 < 3 else "info", f"Nearly static from {s0}s to {s1}s ({round(s1 - s0, 1)} s) — a likely drop-off point unless text is being read.")

# 4. Frames to look at --------------------------------------------------------
step("frames")
hook_times = [t for t in (0, 0.5, 1.0, 1.5, 2.0, 3.0) if t < duration]
for t in hook_times:
    run(["ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", str(video), "-frames:v", "1", "-vf", "scale=360:-1", str(out / "frames" / f"hook-{t:04.1f}s.jpg")])
hook_files = [str(out / "frames" / f"hook-{t:04.1f}s.jpg") for t in hook_times]
hook_files = [f for f in hook_files if Path(f).exists()]
if len(hook_files) > 1:
    run(["ffmpeg", "-v", "error", "-y", *sum((["-i", f] for f in hook_files), []), "-filter_complex",
         f"{''.join(f'[{i}:v]pad=iw+8:ih:0:0:gray[p{i}];' for i in range(len(hook_files)))}{''.join(f'[p{i}]' for i in range(len(hook_files)))}hstack=inputs={len(hook_files)}",
         "-frames:v", "1", str(out / "hook-strip.jpg")])
for i, (s, e) in enumerate(shots[:40]):
    run(["ffmpeg", "-v", "error", "-y", "-ss", str((s + e) / 2), "-i", str(video), "-frames:v", "1", "-vf", "scale=360:-1", str(out / "frames" / f"shot-{i + 1:02d}-{s:05.1f}s.jpg")])
for kind, filt in (("black", "blackdetect=d=0.3:pix_th=0.1"), ("freeze", "freezedetect=n=0.003:d=1")):
    log = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-vf", filt, "-an", "-f", "null", "-"]).stderr
    hits = re.findall(r"(black_start|freeze_start):\s*([\d.]+)", log)
    report.setdefault("defects", {})[kind] = [round(float(x), 2) for _, x in hits]
    for _, x in hits:
        flag("warn", f"{kind.title()} frames detected at {float(x):.2f}s.")

# 5. Audio -------------------------------------------------------------------
if a:
    tmp = Path(tempfile.mkdtemp()) / "audio.wav"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-ac", "1", "-ar", "16000", str(tmp)])
    y, sr = librosa.load(str(tmp), sr=16000, mono=True)

    step("loudness")
    loud = run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(video), "-af", "loudnorm=print_format=json", "-f", "null", "-"]).stderr
    lv = json.loads(re.search(r"\{\s*\"input_i\"[\s\S]*?\}", loud).group(0))
    report["loudness"] = {"integratedLUFS": float(lv["input_i"]), "truePeakDbTP": float(lv["input_tp"]), "rangeLU": float(lv["input_lra"])}
    if float(lv["input_tp"]) > -1:
        flag("warn", f"True peak {lv['input_tp']} dBTP is above -1 dBTP: risk of clipping after Instagram's encode.")
    if not -18 <= float(lv["input_i"]) <= -12:
        flag("info", f"Loudness {lv['input_i']} LUFS; social video usually sits around -14 to -16 LUFS.")

    step("music (librosa)")
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr)
    beat_t = librosa.frames_to_time(beats, sr=sr)
    rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=sr // 10)[0]
    rms_db = 20 * np.log10(np.maximum(rms, 1e-6))
    silences, start = [], None
    for i, d in enumerate(rms_db):
        if d < -45 and start is None:
            start = i
        elif d >= -45 and start is not None:
            if (i - start) / 10 >= 0.7:
                silences.append([round(start / 10, 2), round(i / 10, 2)])
            start = None
    offsets = [round(float(np.min(np.abs(beat_t - c))) * 1000) for c in cuts] if len(beat_t) and cuts else []
    report["music"] = {"tempoBPM": round(float(np.atleast_1d(tempo)[0]), 1), "beats": len(beat_t),
                       "cutToNearestBeatMs": offsets, "cutsOnBeat": sum(o <= 80 for o in offsets), "silences": silences}

    step("speech (local Whisper)")
    tjson = out / "transcript.json"
    run(["uv", "run", "--offline", "--python", "3.12", "--with", "faster-whisper", "python", "-I",
         str(STUDIO / "scripts" / "transcribe.py"), str(tmp), str(tjson), language], cwd=str(STUDIO))
    segments = json.loads(tjson.read_text(encoding="utf-8"))["segments"] if tjson.exists() else []
    words = [wd for s in segments for wd in s["words"]]
    if words:
        spoken = sum(wd["end"] - wd["start"] for wd in words)
        first3 = " ".join(wd["word"] for wd in words if wd["start"] < 3.0)
        report["speech"] = {"firstWordSeconds": words[0]["start"], "words": len(words),
                            "wordsPerSecond": round(len(words) / max(words[-1]["end"] - words[0]["start"], 0.1), 2),
                            "spokenShare": round(spoken / duration, 2), "first3Seconds": first3,
                            "lastLine": segments[-1]["text"], "transcript": " ".join(s["text"] for s in segments)}
        if words[0]["start"] > 1.0:
            flag("info", f"First spoken word at {words[0]['start']:.2f}s; the hook relies on visuals/text until then.")
        if report["speech"]["wordsPerSecond"] > 3.6:
            flag("info", "Fast delivery (>3.6 words/s); check captions are readable.")
    else:
        report["speech"] = None
        flag("info", "No speech detected; hook and message depend entirely on on-screen text and visuals.")

    step("voice emotion (wav2vec2 / IEMOCAP)")
    from transformers import pipeline  # noqa: E402

    emo = pipeline("audio-classification", model="superb/wav2vec2-base-superb-er", device=-1)
    names = {"neu": "neutral", "hap": "happy/energetic", "ang": "angry/intense", "sad": "sad/low"}
    windows = [(s["start"], s["end"]) for s in segments if s["end"] - s["start"] > 0.6][:40]  # speech only; no voice, no voice emotion
    timeline = []
    for s0, s1 in windows:
        clip = y[int(s0 * sr):int(s1 * sr)]
        if len(clip) < sr // 2:
            continue
        top = emo({"raw": clip, "sampling_rate": sr}, top_k=2)
        timeline.append({"start": round(float(s0), 2), "end": round(float(s1), 2), "label": names.get(top[0]["label"], top[0]["label"]),
                         "score": round(top[0]["score"], 2), "second": names.get(top[1]["label"], top[1]["label"])})
    del emo
    gc.collect()
    report["voiceEmotion"] = timeline
    if timeline and timeline[0]["label"] in ("neutral", "sad/low") and timeline[0]["start"] < 3:
        flag("info", f"Opening line reads as '{timeline[0]['label']}' to the emotion model; a hook usually benefits from more energy or tension (confirm by listening).")

    step("sound character (CLAP zero-shot)")
    from transformers import ClapModel, ClapProcessor  # noqa: E402
    import torch  # noqa: E402

    torch.set_num_threads(4)
    labels = ["upbeat energetic music", "calm soft background music", "tense dramatic music", "corporate background music",
              "lo-fi chill music", "a person speaking clearly", "a person speaking over loud music", "silence",
              "whoosh transition sound effects", "comedic sound effects", "notification pop sounds", "crowd or room noise"]
    model = ClapModel.from_pretrained("laion/clap-htsat-unfused")
    proc = ClapProcessor.from_pretrained("laion/clap-htsat-unfused")
    y48, _ = librosa.load(str(tmp), sr=48000, mono=True)
    character = []
    for s0 in np.arange(0, duration, 5.0):
        clip = y48[int(s0 * 48000):int(min(s0 + 5, duration) * 48000)]
        if len(clip) < 48000:
            continue
        inp = proc(text=labels, audio=[clip], sampling_rate=48000, return_tensors="pt", padding=True)
        with torch.no_grad():
            probs = model(**inp).logits_per_audio.softmax(dim=-1)[0].numpy()
        order = np.argsort(-probs)[:3]
        character.append({"start": float(s0), "top": [[labels[i], round(float(probs[i]), 2)] for i in order]})
    del model, proc
    gc.collect()
    report["soundCharacter"] = character
    if any(c["top"][0][0] == "a person speaking over loud music" for c in character):
        flag("warn", "CLAP hears 'speaking over loud music' in at least one window; check the voice/music balance.")

# 6. Write report ------------------------------------------------------------
(out / "report.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
t = report["technical"]
md = [f"# Video analysis: {video.name}", "",
      f"{t['width']}×{t['height']} · {t['fps']} fps · {t['duration']} s · {t['videoCodec']} · audio: {t['audioCodec'] or 'none'}", "",
      "## Flags", *([f"- **{f['level'].upper()}** {f['text']}" for f in report["flags"]] or ["- None raised by the automatic checks."]), "",
      "## Hook (first 3 s)", f"- First motion: {report['motion']['firstMotionSeconds']} s",
      f"- First cut: {'none' if first_cut is None else str(first_cut) + ' s'}"]
if a and report.get("speech"):
    s = report["speech"]
    md += [f"- First spoken word: {s['firstWordSeconds']:.2f} s", f"- Spoken in first 3 s: \"{s['first3Seconds']}\""]
md += ["- Frames: `hook-strip.jpg` and `frames/hook-*.jpg`", "",
       "## Pacing and motion", f"- {report['pacing']['shots']} shots, average {report['pacing']['averageShotSeconds']} s, "
       f"{report['pacing']['cutsPerTenSeconds']} cuts per 10 s; longest shot {report['pacing']['longestShot']['seconds']} s at {report['pacing']['longestShot']['start']} s",
       f"- Static stretches: {report['motion']['staticStretches'] or 'none'}",
       f"- Motion energy per second: {report['motion']['energyPerSecond']}"]
if a:
    l, m = report["loudness"], report["music"]
    md += ["", "## Audio", f"- Loudness {l['integratedLUFS']} LUFS, true peak {l['truePeakDbTP']} dBTP, range {l['rangeLU']} LU",
           f"- Tempo ≈ {m['tempoBPM']} BPM; {m['cutsOnBeat']} of {len(cuts)} cuts within 80 ms of a beat; silences: {m['silences'] or 'none'}"]
    if report.get("speech"):
        s = report["speech"]
        md += [f"- Speech: {s['words']} words, {s['wordsPerSecond']} words/s, speech covers {int(s['spokenShare'] * 100)}% of the video",
               f"- Last line: \"{s['lastLine']}\"", "", "### Transcript", s["transcript"]]
    md += ["", "### Voice emotion (model estimate)", *([f"- {e['start']}–{e['end']} s: {e['label']} ({e['score']}), then {e['second']}" for e in report["voiceEmotion"]] or ["- No speech to assess."]),
           "", "### Sound character (CLAP estimate, 5 s windows)", *[f"- {c['start']:.0f} s: " + ", ".join(f"{n} {p}" for n, p in c["top"]) for c in report["soundCharacter"]]]
md += ["", "---", "Automatic measurements and model estimates. They support, but do not replace, watching and listening to the video."]
(out / "report.md").write_text("\n".join(md), encoding="utf-8")
print(f"\nReport: {out / 'report.md'}")
