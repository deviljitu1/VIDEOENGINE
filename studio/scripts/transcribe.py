"""Word-timed transcript of a voice file, using the local faster-whisper model (offline).
Usage: uv run --offline --python 3.12 --with faster-whisper python -I scripts/transcribe.py <audio> <out.json> [language]
"""
import json
import os
import sys
from pathlib import Path

os.environ.setdefault("HF_HUB_OFFLINE", "1")
# Windows consoles default to a legacy code page; Devanagari/Hinglish output would crash without this.
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
from faster_whisper import WhisperModel  # noqa: E402

audio, target = Path(sys.argv[1]), Path(sys.argv[2])
language = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != "auto" else None
models = Path(__file__).resolve().parent.parent / ".models" / "whisper"
model = WhisperModel("small", device="cpu", compute_type="int8", download_root=str(models))
# Decode with ffmpeg (16 kHz mono) instead of PyAV, which can mismatch faster-whisper's version.
import subprocess  # noqa: E402
import numpy as np  # noqa: E402
pcm = subprocess.run(["ffmpeg", "-v", "error", "-nostdin", "-i", str(audio), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                     capture_output=True, check=True).stdout
samples = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
segments, info = model.transcribe(samples, language=language, beam_size=5, word_timestamps=True, vad_filter=True)
result = {"language": info.language, "languageProbability": round(info.language_probability, 3), "duration": info.duration, "segments": []}
for s in segments:
    result["segments"].append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip(),
                               "words": [{"start": round(w.start, 3), "end": round(w.end, 3), "word": w.word.strip()} for w in s.words or []]})
    print(f"{s.start:7.2f}-{s.end:7.2f} {s.text.strip()}", flush=True)
target.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
