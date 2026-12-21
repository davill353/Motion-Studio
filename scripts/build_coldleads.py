"""Build "After-Hours Audit #1: 3 reasons clinic leads go cold after 6pm". The AI Pound kinetic-type video (no filmed clips).
Voiceover: David's ElevenLabs clone with character timestamps, cached in public/pound/coldleads/b<n>.wav (+ .json timings).
Output: renders/pound/cold-leads-9x16.mp4 (-14 LUFS).
Usage: python3 scripts/build_coldleads.py            render
       python3 scripts/build_coldleads.py --still 4.2  check a frame (seconds)"""
import base64, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "HUCZkwri1gOtkkToCapk"   # David's cloned voice
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []
D = ROOT / "public/pound/coldleads"
# kind, on-screen number / headline / body, spoken line, and the spoken words that trigger the headline and the body
BEATS = [
    dict(kind="hook", head="3 reasons", body="clinic leads go cold", tail="after 6pm.", say="Three reasons clinic leads go cold after six p.m.", c1="clinic", c2="after", c3=None),
    dict(kind="reason", num="1", head="Slow replies.", body="People often message more than one clinic. The first clear reply usually wins.",
         say="One. Slow replies. People often message more than one clinic, and the first clear reply usually wins.", c1="Slow", c2="People"),
    dict(kind="reason", num="2", head="Website forms.", body="Nobody wants to fill in 8 boxes on their phone just to ask a price.",
         say="Two. Website forms. Nobody wants to fill in eight boxes on their phone, just to ask a price.", c1="Website", c2="Nobody"),
    dict(kind="reason", num="3", head="Hidden basics.", body="Opening hours, parking and starting fees shouldn't need a phone call.",
         say="Three. Hidden basics. Opening hours, parking, and starting fees shouldn't need a phone call.", c1="Hidden", c2="Opening"),
    dict(kind="fix", head="Put your FAQs and booking into WhatsApp.", say="The fix? Put your FAQs and booking into WhatsApp. Reply in seconds, and hand over to your team when needed.",
         c1="Put", c2="Reply", c3="hand"),
    dict(kind="end", head="How fast does your clinic reply after 6pm?", body="Save this for your next campaign.",
         say="So, how fast does your clinic reply after six p.m.? Save this one.", c1="how", c2="Save"),
]
GAP = {"hook": 0.3, "reason": 0.3, "fix": 0.35, "end": 1.8}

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
    return round(m["starts"][k], 3) if k >= 0 else round(default, 3)

def props():
    D.mkdir(parents=True, exist_ok=True); t = 0.3; beats = []
    for i, b in enumerate(BEATS):
        m = tts(i, b["say"]); d = m["dur"]
        beats.append({**{x: b.get(x, "") for x in ("kind", "num", "head", "body", "tail")}, "start": round(t, 3), "vo": round(d, 3),
                      "c1": at(m, b.get("c1"), 0.2), "c2": at(m, b.get("c2"), d * 0.5), "c3": at(m, b.get("c3"), d * 0.8), "audio": f"pound/coldleads/b{i}.wav"})
        t += d + GAP[b["kind"]]
    p = {"beats": beats, "total": round(t, 3)}
    pf = D / "props.json"; pf.write_text(json.dumps(p, indent=1)); return p, pf

if __name__ == "__main__":
    p, pf = props()
    if sys.argv[1:2] == ["--still"]:
        out = ROOT / "renders/pound/cold-leads-check.png"; out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "still", "Pound-ColdLeads", str(out), f"--props={pf}", f"--frame={int(float(sys.argv[2]) * 30)}", *BR], cwd=ROOT, check=True, capture_output=True); print(out)
    else:
        raw, final = ROOT / "renders/pound/cold-leads.raw.mp4", ROOT / "renders/pound/cold-leads-9x16.mp4"; final.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "render", "Pound-ColdLeads", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(final)], check=True)
        raw.unlink(); print("rendered", final.relative_to(ROOT), p["total"], "s")
