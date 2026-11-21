"""Free local text-to-speech with Kokoro-82M (Apache-2.0 weights), CPU only, offline after setup.
Usage (from studio/):  npm run voice:local -- <text-or-.txt-file> <new-output.wav> [voice] [speed]
Voices: English US af_heart, af_bella, am_michael, am_fenrir ... | English UK bf_emma, bm_george ...
        Hindi hf_alpha, hf_beta, hm_omega, hm_psi   (language is chosen from the voice's first letter)
Prints generation time, real-time factor and peak memory so you can see what this PC can handle.
"""
import os
import sys
import time
from pathlib import Path

import psutil
import soundfile as sf
from kokoro_onnx import Kokoro

LANGS = {"a": "en-us", "b": "en-gb", "h": "hi", "e": "es", "f": "fr-fr", "i": "it", "p": "pt-br", "j": "ja", "z": "cmn"}
if len(sys.argv) < 3:
    sys.exit(__doc__)
text_arg, out = sys.argv[1], Path(sys.argv[2])
voice = sys.argv[3] if len(sys.argv) > 3 else "af_heart"
speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
text = Path(text_arg).read_text(encoding="utf-8") if text_arg.endswith(".txt") and Path(text_arg).exists() else text_arg
if out.exists():
    sys.exit(f"{out} already exists; choose a new filename.")

models = Path(__file__).resolve().parent.parent / ".models" / "kokoro"
proc = psutil.Process(os.getpid())
t0 = time.perf_counter()
kokoro = Kokoro(str(models / "kokoro-v1.0.onnx"), str(models / "voices-v1.0.bin"))
t1 = time.perf_counter()
samples, rate = kokoro.create(text, voice=voice, speed=speed, lang=LANGS.get(voice[0], "en-us"))
t2 = time.perf_counter()
# Hindi voices come out hot (true peak up to about -0.3 dBTP). Scale down so the sample peak stays at or below -3 dBFS.
peak_level = float(abs(samples).max()) if len(samples) else 0.0
if peak_level > 0.708:
    samples = samples * (0.708 / peak_level)
out.parent.mkdir(parents=True, exist_ok=True)
sf.write(str(out), samples, rate, subtype="PCM_16")
seconds = len(samples) / rate
peak = getattr(proc.memory_info(), "peak_wset", proc.memory_info().rss) / 1048576
print(f"Saved {out} | voice {voice} | {seconds:.1f}s audio | load {t1 - t0:.1f}s, generate {t2 - t1:.1f}s "
      f"(real-time factor {(t2 - t1) / max(seconds, 0.01):.2f}) | peak memory {peak:.0f} MB")
