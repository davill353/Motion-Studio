"""Build "Missed Call Math #1": Friday 7pm restaurant split screen (animated, no filmed clips).
Top: phone calls going unanswered. Bottom: WhatsApp answering all three. Voiceover: David's ElevenLabs clone.
Cached in public/pound/missedcalls/b<n>.wav (+ .json timings). Output: renders/pound/missed-call-math-1-9x16.mp4 (-14 LUFS).
Usage: python3 scripts/build_missedcalls.py            render
       python3 scripts/build_missedcalls.py --still 4.2  check a frame (seconds)"""
import base64, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "HUCZkwri1gOtkkToCapk"   # David's cloned voice
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []
D = ROOT / "public/pound/missedcalls"
# kind, spoken line, and three words whose timing triggers things on screen
BEATS = [
    dict(kind="hook", say="Friday, seven p.m. Who actually gets the booking?", c1="Who", c2="booking", c3=None),
    dict(kind="missed", say="Your host is busy seating guests. Three people ring to book a table, or ask about allergens. Nobody answers.",
         c1="Three", c2="allergens", c3="Nobody"),
    dict(kind="whatsapp", say="On WhatsApp, all three get a reply at once. Menu sent. Allergen menu shared, and passed to staff. Table for four, confirmed.",
         c1="Menu", c2="Allergen", c3="Table"),
    dict(kind="math", say="Three missed calls could be three empty tables.", c1="could", c2="empty", c3=None),
    dict(kind="end", say="So, how many calls did you miss last Friday?", c1="how", c2="last", c3=None),
]
GAP = {"hook": 0.3, "missed": 0.35, "whatsapp": 0.4, "math": 0.4, "end": 2.2}

def tts(i, text):
    wav, meta = D / f"b{i}.wav", D / f"b{i}.json"
    if wav.exists() and meta.exists() and json.loads(meta.read_text()).get("text") == text:
        return json.loads(meta.read_text())
    lines = [b["say"] for b in BEATS]
    body = {"text": text, "model_id": "eleven_multilingual_v2", "previous_text": lines[i - 1] if i else None, "next_text": lines[i + 1] if i + 1 < len(lines) else None,
            "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True}}
    raw = subprocess.run(["curl", "-sS", "--max-time", "90", "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
                          "-H", "xi-api-key: proxy-injected", "-H", "Content-Type: application/json", "-d", json.dumps(body)], capture_output=True, text=True, check=True).stdout
    r = json.loads(raw)
    if "audio_base64" not in r: raise SystemExit(f"beat {i}: {raw[:300]}")
    mp3 = D / f"b{i}.mp3"; mp3.write_bytes(base64.b64decode(r["audio_base64"]))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "44100", str(wav)], check=True); mp3.unlink()
    al = r["alignment"]; m = {"text": text, "chars": al["characters"], "starts": al["character_start_times_seconds"],
                              "dur": float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)]).decode())}
    meta.write_text(json.dumps(m)); return m

def at(m, word, default):
    text = "".join(m["chars"]); k = text.find(word) if word else -1
    return m["starts"][k] if k >= 0 else default

def props():
    D.mkdir(parents=True, exist_ok=True); t = 0.3; beats = []
    for i, b in enumerate(BEATS):
        m = tts(i, b["say"]); d = m["dur"]
        # c1..c3 are absolute seconds in the video
        beats.append({"kind": b["kind"], "start": round(t, 3), "end": round(t + d, 3), "audio": f"pound/missedcalls/b{i}.wav",
                      **{c: round(t + at(m, b.get(c), d * f), 3) for c, f in (("c1", 0.2), ("c2", 0.5), ("c3", 0.8))}})
        t += d + GAP[b["kind"]]
    p = {"beats": beats, "total": round(t, 3)}
    pf = D / "props.json"; pf.write_text(json.dumps(p, indent=1)); return p, pf

if __name__ == "__main__":
    p, pf = props()
    if sys.argv[1:2] == ["--still"]:
        out = ROOT / "renders/pound/missed-calls-check.png"; out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "still", "Pound-MissedCalls", str(out), f"--props={pf}", f"--frame={int(float(sys.argv[2]) * 30)}", *BR], cwd=ROOT, check=True, capture_output=True); print(out)
    else:
        raw, final = ROOT / "renders/pound/missed-calls.raw.mp4", ROOT / "renders/pound/missed-call-math-1-9x16.mp4"; final.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "render", "Pound-MissedCalls", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(final)], check=True)
        raw.unlink(); print("rendered", final.relative_to(ROOT), p["total"], "s")
