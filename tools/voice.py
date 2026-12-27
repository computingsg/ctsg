"""Records the voice clips with Kokoro, an open text-to-speech model (Apache 2.0), voice af_heart.

Usage: python tools/voice.py clips.json MODEL.onnx VOICES.bin [part/parts]
Needs: pip install kokoro-onnx soundfile, and ffmpeg. Clips that already exist are skipped, so delete one to redo it.
"""
import json, os, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

clips, model, voices = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
part, parts = map(int, (sys.argv[4] if len(sys.argv) > 4 else "0/1").split("/"))
slow = set(clips.pop('_slow', []))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "voice")
tts = Kokoro(model, voices)
for name in sorted(clips)[part::parts]:
    mp3 = os.path.join(out, name + ".mp3")
    if os.path.exists(mp3):
        continue
    lab = name.startswith("lab-")
    young = "-".join(name.split("-")[:2]) in slow if lab else int(name.split("-")[1]) <= 2
    audio, rate = tts.create(clips[name], voice="af_heart", speed=0.9 if young else 0.98, lang="en-us")
    with tempfile.NamedTemporaryFile(suffix=".wav") as wav:
        sf.write(wav.name, audio, rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav.name, "-ac", "1", "-b:a", "48k", mp3], check=True)
