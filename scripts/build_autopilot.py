"""Build "On Autopilot": The AI Pound motion-graphics ad (kinetic type, no filmed clips).
Voiceover: David's ElevenLabs clone with word timestamps, cached in public/pound/autopilot/b<n>.wav (+ .json timings).
Output: renders/pound/autopilot-9x16.mp4 (-14 LUFS).
Usage: python3 scripts/build_autopilot.py            render
       python3 scripts/build_autopilot.py --still 4.2  check a frame (seconds)"""
import base64, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "HUCZkwri1gOtkkToCapk"   # David's cloned voice
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []
D = ROOT / "public/pound/autopilot"
# kind, question / headline, answer, chip label, spoken line, word in the line that triggers the answer
BEATS = [
    dict(kind="hook", q="Your business,", a="on autopilot.", say="Your business, on autopilot.", cue="on"),
    dict(kind="pair", q="Enquiries?", a="Answered.", chip="Enquiries", say="Enquiries? Answered.", cue="Answered"),
    dict(kind="pair", q="Booking reminders?", a="Sent.", chip="Reminders", say="Booking reminders? Sent.", cue="Sent"),
    dict(kind="pair", q="Reviews?", a="Requested.", chip="Reviews", say="Reviews? Requested.", cue="Requested"),
    dict(kind="pair", q="Unpaid invoices?", a="Chased.", chip="Invoices", say="Unpaid invoices? Chased.", cue="Chased"),
    dict(kind="pair", q="The weekly report?", a="Written.", chip="Weekly report", say="The weekly report? Written.", cue="Written"),
    dict(kind="payoff", q="And your evenings?", a="Back.", say="And your evenings? Back.", cue="Back"),
    dict(kind="brand", q="The AI Pound", a="Simple AI automations for small businesses.", say="The AI Pound. Simple AI automations, for small businesses.", cue="Simple"),
    dict(kind="end", q="Comment “automate”", a="and I'll send you the free guide.", say="Comment automate, and I'll send you the free guide.", cue="and"),
]
GAP = {"hook": 0.45, "pair": 0.3, "payoff": 0.6, "brand": 0.5, "end": 1.6}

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

def props():
    D.mkdir(parents=True, exist_ok=True); t = 0.4; beats = []
    for i, b in enumerate(BEATS):
        m = tts(i, b["say"]); text = "".join(m["chars"]); k = text.find(b["cue"])
        cue = m["starts"][k] if k >= 0 else m["dur"] * 0.5
        beats.append({**{x: b.get(x, "") for x in ("kind", "q", "a", "chip")}, "start": round(t, 3), "vo": round(m["dur"], 3), "cue": round(cue, 3), "audio": f"pound/autopilot/b{i}.wav"})
        t += m["dur"] + GAP[b["kind"]]
    p = {"beats": beats, "total": round(t, 3)}
    pf = D / "props.json"; pf.write_text(json.dumps(p, indent=1)); return p, pf

if __name__ == "__main__":
    p, pf = props()
    if sys.argv[1:2] == ["--still"]:
        out = ROOT / "renders/pound/autopilot-check.png"; out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "still", "Pound-Autopilot", str(out), f"--props={pf}", f"--frame={int(float(sys.argv[2]) * 30)}", *BR], cwd=ROOT, check=True, capture_output=True); print(out)
    else:
        raw, final = ROOT / "renders/pound/autopilot.raw.mp4", ROOT / "renders/pound/autopilot-9x16.mp4"; final.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "render", "Pound-Autopilot", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(final)], check=True)
        raw.unlink(); print("rendered", final.relative_to(ROOT), p["total"], "s")
