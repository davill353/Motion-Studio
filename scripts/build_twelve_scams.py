"""Build the '12 Scams of Christmas' shorts (videos/festive-2026/02-twelve-scams.md).
Voiceover: David's ElevenLabs clone, cached per line in public/festive/scams/dayN/. Output: renders/festive/12-scams/day-NN-9x16.mp4 (-14 LUFS).
Usage: python3 scripts/build_twelve_scams.py [day ...]   (no args = all 12)"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "HUCZkwri1gOtkkToCapk"   # David's cloned voice
EPS = json.loads((ROOT / "public/festive/scams/episodes.json").read_text())
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []
OUT = ROOT / "renders/festive/12-scams"; OUT.mkdir(parents=True, exist_ok=True)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]).decode())

def vo(ep):
    d = ROOT / f"public/festive/scams/day{ep['day']}"; d.mkdir(parents=True, exist_ok=True); out = []
    for i, text in enumerate(ep["vo"]):
        wav, txt, mp3 = d / f"vo{i+1}.wav", d / f"vo{i+1}.txt", d / f"vo{i+1}.mp3"
        if not (wav.exists() and txt.exists() and txt.read_text() == text):
            body = {"text": text, "model_id": "eleven_multilingual_v2", "previous_text": ep["vo"][i-1] if i else None,
                    "next_text": ep["vo"][i+1] if i + 1 < len(ep["vo"]) else None,
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.2, "use_speaker_boost": True}}
            code = subprocess.run(["curl", "-sS", "--max-time", "90", "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
                "-H", "xi-api-key: proxy-injected", "-H", "Content-Type: application/json", "-d", json.dumps(body), "-o", str(mp3), "-w", "%{http_code}"],
                capture_output=True, text=True).stdout
            if code != "200": raise SystemExit(f"day {ep['day']} line {i+1}: HTTP {code}")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "44100", str(wav)], check=True); mp3.unlink(); txt.write_text(text)
        out.append(round(dur(wav), 2))
    return out

for ep in [e for e in EPS if not sys.argv[1:] or str(e["day"]) in sys.argv[1:]]:
    props = {k: ep[k] for k in ["day", "name", "kind", "from", "msgs", "ai", "sign", "action"]}; props["dur"] = vo(ep)
    pf = ROOT / f"public/festive/scams/day{ep['day']}/props.json"; pf.write_text(json.dumps(props))
    raw, final = OUT / f"day-{ep['day']:02d}.raw.mp4", OUT / f"day-{ep['day']:02d}-9x16.mp4"
    subprocess.run(["npx", "remotion", "render", "Festive-12-Scams", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(final)], check=True)
    raw.unlink(); print("rendered", final.relative_to(ROOT), round(dur(final), 1), "s", flush=True)
