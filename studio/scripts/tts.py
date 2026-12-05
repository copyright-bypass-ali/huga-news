"""Generate narration for a story, one WAV per beat, plus word timings.

Usage:
  python scripts/tts.py content/<id>/script.json --provider openai|kokoro|fish [--voice ID]

Writes public/<id>/beat_<n>.wav and src/generated/<id>.json (durations + word times).
OpenAI needs OPENAI_API_KEY, Fish needs FISH_API_KEY. Never commit keys.
"""
import argparse, json, os, re, subprocess, sys, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OPENAI_STYLE = ("Calm, confident storyteller news anchor. Clear American accent, "
                "measured pace, slight emphasis on numbers, warm but serious.")


def wav_duration(path):
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def estimate_words(text, dur):
    """Spread words over the clip by character length (used when the TTS gives no timings)."""
    words = text.split()
    weights = [len(w) + 2 + (6 if re.search(r"[.,?!]$", w) else 0) for w in words]
    total, t, out = sum(weights), 0.05, []
    span = max(dur - 0.15, 0.1)
    for w, wt in zip(words, weights):
        d = span * wt / total
        out.append({"word": w, "start": round(t, 3), "end": round(t + d, 3)})
        t += d
    return out


def kokoro_beats(beats, outdir, voice):
    """Kokoro via kokoro-onnx. Model files: KOKORO_MODEL / KOKORO_VOICES env vars
    (download from github.com/thewh1teagle/kokoro-onnx releases, model-files-v1.0)."""
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(os.environ.get("KOKORO_MODEL", "models/kokoro-v1.0.onnx"),
               os.environ.get("KOKORO_VOICES", "models/voices-v1.0.bin"))
    res = []
    for i, b in enumerate(beats):
        samples, sr = k.create(b["text"], voice=voice, speed=1.0, lang="en-us")
        p = outdir / f"beat_{i}.wav"
        sf.write(p, samples, sr)
        res.append((p, None))
    return res


def openai_beats(beats, outdir, voice):
    import urllib.request
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        sys.exit("OPENAI_API_KEY is not set")
    res = []
    for i, b in enumerate(beats):
        body = json.dumps({"model": "gpt-4o-mini-tts", "voice": voice, "input": b["text"],
                           "instructions": OPENAI_STYLE, "response_format": "wav"}).encode()
        req = urllib.request.Request("https://api.openai.com/v1/audio/speech", data=body,
                                     headers={"Authorization": f"Bearer {key}",
                                              "Content-Type": "application/json"})
        raw = outdir / f"beat_{i}.raw.wav"
        raw.write_bytes(urllib.request.urlopen(req, timeout=120).read())
        p = outdir / f"beat_{i}.wav"
        # normalise header/rate so Remotion and wave can read it
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-ar", "24000", "-ac", "1", p], check=True)
        raw.unlink()
        res.append((p, None))
    return res


def fish_beats(beats, outdir, voice):
    """Fish Audio cloud TTS. Needs FISH_API_KEY. Model from FISH_MODEL (default s3-pro;
    s3-pro-free is free for testing). `voice` is an optional Fish voice reference_id."""
    import urllib.request
    key = os.environ.get("FISH_API_KEY")
    if not key:
        sys.exit("FISH_API_KEY is not set")
    model = os.environ.get("FISH_MODEL", "s3-pro")
    res = []
    for i, b in enumerate(beats):
        payload = {"text": b["text"], "format": "wav"}
        if voice:
            payload["reference_id"] = voice
        req = urllib.request.Request("https://api.fish.audio/v1/tts", data=json.dumps(payload).encode(),
                                     headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                                              "model": model})
        raw = outdir / f"beat_{i}.raw.wav"
        raw.write_bytes(urllib.request.urlopen(req, timeout=180).read())
        p = outdir / f"beat_{i}.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-ar", "24000", "-ac", "1", p], check=True)
        raw.unlink()
        res.append((p, None))
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--provider", default="openai", choices=["openai", "kokoro", "fish"])
    ap.add_argument("--voice", default=None)
    a = ap.parse_args()
    story = json.loads(Path(a.script).read_text())
    sid = story["id"]
    outdir = ROOT / "public" / sid
    outdir.mkdir(parents=True, exist_ok=True)
    if a.provider == "kokoro":
        res = kokoro_beats(story["beats"], outdir, a.voice or "am_michael")
    elif a.provider == "fish":
        res = fish_beats(story["beats"], outdir, a.voice)
    else:
        res = openai_beats(story["beats"], outdir, a.voice or "ash")
    beats = []
    for b, (p, words) in zip(story["beats"], res):
        dur = wav_duration(p)
        beats.append({"audio": f"{sid}/{p.name}", "duration": round(dur, 3),
                      "words": words or estimate_words(b["text"], dur)})
    gen = ROOT / "src" / "generated"
    gen.mkdir(parents=True, exist_ok=True)
    (gen / f"{sid}.json").write_text(json.dumps({"provider": a.provider, "beats": beats}, indent=1))
    print(f"{len(beats)} beats, {sum(b['duration'] for b in beats):.1f}s total")


if __name__ == "__main__":
    main()
