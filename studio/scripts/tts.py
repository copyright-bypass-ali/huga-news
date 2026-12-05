"""Generate narration for a story, one WAV per beat, plus word timings.

Usage:
  python scripts/tts.py content/<id>/script.json [--provider auto|replicavox|cartesia|deepgram|pyai|fish|openai|google|kokoro] [--voice ID]

auto (default) tries providers in TTS_ORDER (default replicavox,cartesia,deepgram,pyai,inworld,fish,openai,google,kokoro),
skipping any without a key, and uses the first that voices every beat. Per-provider voices:
REPLICAVOX_VOICE, CARTESIA_VOICE (name or id), FISH_VOICE, OPENAI_VOICE, GOOGLE_VOICE, KOKORO_VOICE.

Writes public/<id>/beat_<n>.wav and src/generated/<id>.json (durations + word times).
OpenAI needs OPENAI_API_KEY, Fish needs FISH_API_KEY, Google needs GOOGLE_TTS_API_KEY.
Keys come from the environment or studio/.env (git-ignored). Never commit keys.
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


def google_beats(beats, outdir, voice):
    """Google Cloud Text-to-Speech (Chirp 3 HD voices). Needs GOOGLE_TTS_API_KEY."""
    import base64, urllib.request
    key = os.environ.get("GOOGLE_TTS_API_KEY")
    if not key:
        sys.exit("GOOGLE_TTS_API_KEY is not set")
    voice = voice or "en-US-Chirp3-HD-Charon"
    res = []
    for i, b in enumerate(beats):
        body = json.dumps({"input": {"text": b["text"]},
                           "voice": {"languageCode": "-".join(voice.split("-")[:2]), "name": voice},
                           "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000}}).encode()
        req = urllib.request.Request("https://texttospeech.googleapis.com/v1/text:synthesize", data=body,
                                     headers={"Content-Type": "application/json", "X-Goog-Api-Key": key})
        audio = base64.b64decode(json.loads(urllib.request.urlopen(req, timeout=120).read())["audioContent"])
        p = outdir / f"beat_{i}.wav"
        p.write_bytes(audio)
        res.append((p, None))
    return res


def replicavox_beats(beats, outdir, voice):
    """ReplicaVox (OpenAI-compatible). Needs REPLICAVOX_API_KEY. Free plan is personal use only;
    monetized videos need a paid plan. Model from REPLICAVOX_MODEL (default replicavox-expressive-v2)."""
    import urllib.request
    key = os.environ.get("REPLICAVOX_API_KEY")
    if not key:
        sys.exit("REPLICAVOX_API_KEY is not set")
    model = os.environ.get("REPLICAVOX_MODEL", "replicavox-expressive-v2")
    res = []
    for i, b in enumerate(beats):
        body = json.dumps({"model": model, "voice": voice or "Archer", "input": b["text"],
                           "response_format": "wav"}).encode()
        req = urllib.request.Request("https://api.replicavox.com/v1/audio/speech", data=body,
                                     headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json",
                                              "User-Agent": "huga-studio/1.0"})
        raw = outdir / f"beat_{i}.raw"
        raw.write_bytes(urllib.request.urlopen(req, timeout=180).read())
        p = outdir / f"beat_{i}.wav"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-ar", "24000", "-ac", "1", p], check=True)
        raw.unlink()
        res.append((p, None))
    return res


def _http(url, key, body=None, extra=None, timeout=180):
    import urllib.request
    h = {"Authorization": f"Bearer {key}", "User-Agent": "huga-studio/1.0"}
    if body is not None:
        h["Content-Type"] = "application/json"
    h.update(extra or {})
    req = urllib.request.Request(url, data=None if body is None else json.dumps(body).encode(), headers=h)
    return urllib.request.urlopen(req, timeout=timeout).read()


CARTESIA_HDR = {"Cartesia-Version": "2026-08-14"}


def cartesia_voice_id(key, voice):
    """Accept a voice UUID, or a name like "Miles" that is looked up in the voice library."""
    if re.fullmatch(r"[0-9a-f-]{36}", voice):
        return voice
    import urllib.parse
    voice = voice.split(" - ")[0].strip()  # the website shows "Name - description"
    data = json.loads(_http("https://api.cartesia.ai/voices?" + urllib.parse.urlencode({"q": voice, "limit": 100}),
                            key, extra=CARTESIA_HDR))
    items = data.get("data", data) if isinstance(data, dict) else data
    for v in items:
        if v.get("name", "").lower().startswith(voice.lower()):
            return v["id"]
    raise RuntimeError(f"Cartesia voice '{voice}' not found; set CARTESIA_VOICE to its id")


def cartesia_beats(beats, outdir, voice):
    """Cartesia Sonic. Needs CARTESIA_API_KEY. Free plan is non-commercial; Pro ($5/mo) allows it."""
    key = os.environ.get("CARTESIA_API_KEY")
    if not key:
        sys.exit("CARTESIA_API_KEY is not set")
    vid = cartesia_voice_id(key, voice or "Miles")
    model = os.environ.get("CARTESIA_MODEL", "sonic-3.6")
    res = []
    for i, b in enumerate(beats):
        audio = _http("https://api.cartesia.ai/tts/bytes", key, extra=CARTESIA_HDR, body={
            "model_id": model, "transcript": b["text"], "voice": {"id": vid}, "language": "en",
            "output_format": {"container": "wav", "encoding": "pcm_s16le", "sample_rate": 24000}})
        p = outdir / f"beat_{i}.wav"
        p.write_bytes(audio)
        res.append((p, None))
    return res


def load_env():
    """Read KEY=VALUE lines from studio/.env (never committed) into the environment."""
    f = ROOT / ".env"
    if f.exists():
        for line in f.read_text().splitlines():
            if "=" in line and not line.lstrip().startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"'))


def deepgram_beats(beats, outdir, voice):
    """Deepgram Aura-2. Needs DEEPGRAM_API_KEY ($200 free credit for new accounts, ~$0.03 per 1K chars)."""
    import urllib.request, urllib.parse
    key = os.environ.get("DEEPGRAM_API_KEY")
    if not key:
        sys.exit("DEEPGRAM_API_KEY is not set")
    q = urllib.parse.urlencode({"model": voice or "aura-2-orpheus-en", "encoding": "linear16",
                                "container": "wav", "sample_rate": 24000})
    res = []
    for i, b in enumerate(beats):
        req = urllib.request.Request(f"https://api.deepgram.com/v1/speak?{q}", data=json.dumps({"text": b["text"]}).encode(),
                                     headers={"Authorization": f"Token {key}", "Content-Type": "application/json",
                                              "User-Agent": "huga-studio/1.0"})
        p = outdir / f"beat_{i}.wav"
        p.write_bytes(urllib.request.urlopen(req, timeout=180).read())
        res.append((p, None))
    return res


def pyai_beats(beats, outdir, voice):
    """PyAI Speak (OpenAI-style /v1/audio/speech). Needs PYAI_API_KEY (use a live key, not a test key)."""
    key = os.environ.get("PYAI_API_KEY")
    if not key:
        sys.exit("PYAI_API_KEY is not set")
    res = []
    for i, b in enumerate(beats):
        audio = _http("https://api.pyai.com/v1/audio/speech", key, body={
            "model": os.environ.get("PYAI_MODEL", "pyai-speak"), "input": b["text"],
            "voice": voice or "stock_dorit_en_us", "response_format": "wav", "stream": False})
        p = outdir / f"beat_{i}.wav"
        p.write_bytes(audio)
        res.append((p, None))
    return res


def inworld_beats(beats, outdir, voice):
    """Inworld TTS. Needs INWORLD_API_KEY (the Base64 key from the Inworld Portal, sent as-is with Basic auth)."""
    import base64
    key = os.environ.get("INWORLD_API_KEY")
    if not key:
        sys.exit("INWORLD_API_KEY is not set")
    res = []
    for i, b in enumerate(beats):
        data = json.loads(_http("https://api.inworld.ai/tts/v1/voice", key, extra={"Authorization": f"Basic {key}"}, body={
            "text": b["text"], "voiceId": voice or "Dennis", "modelId": os.environ.get("INWORLD_MODEL", "inworld-tts-2"),
            "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000}, "applyTextNormalization": "ON"}))
        p = outdir / f"beat_{i}.wav"
        p.write_bytes(base64.b64decode(data["audioContent"]))
        res.append((p, None))
    return res


PROVIDERS = {
    "replicavox": (lambda bt, o, v: replicavox_beats(bt, o, v), "REPLICAVOX_API_KEY", None),
    "cartesia": (lambda bt, o, v: cartesia_beats(bt, o, v), "CARTESIA_API_KEY", None),
    "deepgram": (lambda bt, o, v: deepgram_beats(bt, o, v), "DEEPGRAM_API_KEY", "aura-2-orpheus-en"),
    "pyai": (lambda bt, o, v: pyai_beats(bt, o, v), "PYAI_API_KEY", "stock_dorit_en_us"),
    "inworld": (lambda bt, o, v: inworld_beats(bt, o, v), "INWORLD_API_KEY", "Dennis"),
    "fish": (lambda bt, o, v: fish_beats(bt, o, v), "FISH_API_KEY", None),
    "openai": (lambda bt, o, v: openai_beats(bt, o, v), "OPENAI_API_KEY", "ash"),
    "google": (lambda bt, o, v: google_beats(bt, o, v), "GOOGLE_TTS_API_KEY", None),
    "kokoro": (lambda bt, o, v: kokoro_beats(bt, o, v), None, "am_michael"),
}
DEFAULT_ORDER = "replicavox,cartesia,deepgram,pyai,inworld,fish,openai,google,kokoro"


def normalise(res, beats):
    """Re-encode every clip through ffmpeg so the WAV header is correct (streamed APIs such as
    Deepgram and Cartesia send a placeholder length), then sanity-check the durations."""
    out = []
    for (p, words), b in zip(res, beats):
        tmp = p.with_suffix(".norm.wav")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(p), "-ar", "24000", "-ac", "1",
                        "-c:a", "pcm_s16le", str(tmp)], check=True)
        tmp.replace(p)
        dur = wav_duration(p)
        limit = max(10.0, len(b["text"].split()) * 1.5)  # ~0.4 s per word is normal speech
        if not 0.3 < dur < limit:
            raise RuntimeError(f"{p.name}: implausible duration {dur:.1f}s")
        out.append((p, words))
    return out


def produce(name, beats, outdir, voice):
    fn = PROVIDERS[name][0]
    return normalise(fn(beats, outdir, voice), beats)


def run_auto(beats, outdir):
    """Try providers in TTS_ORDER until one voices every beat. One provider per video,
    so the voice never changes mid-story. Providers without a key are skipped."""
    for name in os.environ.get("TTS_ORDER", DEFAULT_ORDER).split(","):
        name = name.strip()
        if name not in PROVIDERS:
            continue
        fn, keyvar, default_voice = PROVIDERS[name]
        if keyvar and not os.environ.get(keyvar):
            print(f"[auto] skip {name}: no {keyvar}")
            continue
        voice = os.environ.get(f"{name.upper()}_VOICE") or default_voice
        try:
            print(f"[auto] trying {name}")
            return name, produce(name, beats, outdir, voice)
        except (Exception, SystemExit) as e:  # quota, auth, network...
            print(f"[auto] {name} failed: {str(e)[:200]}")
    sys.exit("all voice providers failed")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--provider", default="auto", choices=["auto"] + list(PROVIDERS))
    ap.add_argument("--voice", default=None)
    a = ap.parse_args()
    load_env()
    story = json.loads(Path(a.script).read_text(encoding="utf-8"))
    sid = story["id"]
    outdir = ROOT / "public" / sid
    outdir.mkdir(parents=True, exist_ok=True)
    if a.provider == "auto":
        used, res = run_auto(story["beats"], outdir)
    else:
        _, _, default_voice = PROVIDERS[a.provider]
        used = a.provider
        res = produce(used, story["beats"], outdir, a.voice or os.environ.get(f"{used.upper()}_VOICE") or default_voice)
    beats = []
    for b, (p, words) in zip(story["beats"], res):
        dur = wav_duration(p)
        beats.append({"audio": f"{sid}/{p.name}", "duration": round(dur, 3),
                      "words": words or estimate_words(b["text"], dur)})
    gen = ROOT / "src" / "generated"
    gen.mkdir(parents=True, exist_ok=True)
    (gen / f"{sid}.json").write_text(json.dumps({"provider": used, "beats": beats}, indent=1), encoding="utf-8")
    print(f"{used}: {len(beats)} beats, {sum(b['duration'] for b in beats):.1f}s total")


if __name__ == "__main__":
    main()
