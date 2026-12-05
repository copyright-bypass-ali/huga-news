"""Use one narration file (e.g. downloaded from openai.fm) instead of per-beat TTS.

Usage: python scripts/align.py content/<id>/script.json path/to/narration.(wav|mp3)

Finds beat boundaries from the pauses between beats (ffmpeg silencedetect), then
spreads each beat's words over its span. Copies the audio to public/<id>/narration.wav
and writes src/generated/<id>.json in single-file mode.
"""
import json, re, subprocess, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from tts import estimate_words  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def silences(path, noise="-35dB", d=0.25):
    out = subprocess.run(["ffmpeg", "-i", path, "-af", f"silencedetect=noise={noise}:d={d}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    return list(zip(starts, ends))


def main():
    script, audio = sys.argv[1], sys.argv[2]
    story = json.loads(Path(script).read_text())
    sid, beats = story["id"], story["beats"]
    dst = ROOT / "public" / sid / "narration.wav"
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", audio, "-ar", "48000", "-ac", "2", str(dst)], check=True)
    total = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(dst)],
                                 capture_output=True, text=True).stdout)
    sil = silences(str(dst))
    lead = sil[0][1] if sil and sil[0][0] < 0.05 else 0.0
    tail = sil[-1][0] if sil and sil[-1][1] >= total - 0.05 else total
    inner = [s for s in sil if s[0] > lead + 0.5 and s[1] < tail - 0.5]
    n = len(beats) - 1
    # expected break times from text length; pick the pause near each one, preferring long pauses
    chars = [len(b["text"]) for b in beats]
    exp, acc = [], 0
    for c in chars[:-1]:
        acc += c
        exp.append(lead + (tail - lead) * acc / sum(chars))
    cuts, used = [], set()
    for t in exp:
        best, score = None, -1e9
        for j, (s0, s1) in enumerate(inner):
            if j in used or (cuts and s0 <= cuts[-1][0]):
                continue
            sc = (s1 - s0) * 4 - abs((s0 + s1) / 2 - t)
            if sc > score:
                best, score = j, sc
        if best is None or abs(sum(inner[best]) / 2 - t) > 4:
            print(f"warning: no pause near {t:.1f}s; using text-length estimate")
            cuts.append((t, t))
        else:
            used.add(best)
            cuts.append(inner[best])
    out = []
    for i, b in enumerate(beats):
        s = lead if i == 0 else cuts[i - 1][1]
        e = tail if i == n else cuts[i][0]
        out.append({"start": round(s, 3), "duration": round(e - s, 3), "words": estimate_words(b["text"], e - s)})
    gen = ROOT / "src" / "generated" / f"{sid}.json"
    gen.write_text(json.dumps({"provider": "file", "audio": f"{sid}/narration.wav", "beats": out}, indent=1))
    print(f"{len(out)} beats aligned over {total:.1f}s")


if __name__ == "__main__":
    main()
