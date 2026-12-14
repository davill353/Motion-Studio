"""Build story ads (videos/story-<id>/). Narrator: David's ElevenLabs clone with word timings, cached in public/story/<id>/vo<n>.wav (+ .json).
Clips: public/story/<id>/S<n>.mp4 (missing ones show a placeholder). Output: renders/story/<id>-9x16.mp4 (-14 LUFS).
Usage: python3 scripts/build_story.py [id]              render
       python3 scripts/build_story.py <id> --still 4.2   check a frame (seconds)"""
import base64, json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "HUCZkwri1gOtkkToCapk"   # David's cloned voice
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []
STORIES = {
 "the-23rd": dict(search="AI for salon owners", end="Comment automate", endSub="Comment “automate” and I'll send you the free guide.", beats=[
    ("S1", "This is Jade. She runs a salon on her own.", ["Jade", "salon", "own"]),
    ("S2", "December means forty messages a night. Are you open? Do you do vouchers? Can I get in before Christmas?", ["forty", "night", "open?", "vouchers?", "Christmas?"]),
    ("S3", "One night she fell asleep, and three bookings went somewhere else.", ["asleep", "three", "else."]),
    ("DEMO", "So she set up one simple auto-reply. Hours, vouchers, and a booking link.", ["auto-reply.", "booking", "link."]),
    ("S4", "Next morning, the bookings were already in. She hadn't answered a single message.", ["already", "single", "message."]),
    ("END", "If your evenings look like Jade's, comment automate.", []),
 ]),
}
GAP, LEAD, TAIL = 0.35, 0.3, 1.6

def tts(d, i, text, lines):
    wav, meta = d / f"vo{i+1}.wav", d / f"vo{i+1}.json"
    if wav.exists() and meta.exists() and json.loads(meta.read_text()).get("text") == text: return json.loads(meta.read_text())
    body = {"text": text, "model_id": "eleven_multilingual_v2", "previous_text": lines[i-1] if i else None, "next_text": lines[i+1] if i + 1 < len(lines) else None,
            "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True}}
    raw = subprocess.run(["curl", "-sS", "--max-time", "90", "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_128",
                          "-H", "xi-api-key: proxy-injected", "-H", "Content-Type: application/json", "-d", json.dumps(body)], capture_output=True, text=True, check=True).stdout
    r = json.loads(raw)
    if "audio_base64" not in r: raise SystemExit(f"line {i+1}: {raw[:300]}")
    mp3 = d / f"vo{i+1}.mp3"; mp3.write_bytes(base64.b64decode(r["audio_base64"]))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "44100", str(wav)], check=True); mp3.unlink()
    chars, starts = r["alignment"]["characters"], r["alignment"]["character_start_times_seconds"]
    words, cur, t0 = [], "", None
    for c, t in zip(chars, starts):
        if c.isspace():
            if cur: words.append({"w": cur, "t": round(t0, 3)}); cur = ""
        else:
            if not cur: t0 = t
            cur += c
    if cur: words.append({"w": cur, "t": round(t0, 3)})
    m = {"text": text, "words": words, "dur": float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(wav)]).decode())}
    meta.write_text(json.dumps(m)); return m

def props(sid):
    st = STORIES[sid]; d = ROOT / f"public/story/{sid}"; d.mkdir(parents=True, exist_ok=True)
    lines = [b[1] for b in st["beats"]]; t = LEAD; beats = []
    for i, (shot, text, hl) in enumerate(st["beats"]):
        m = tts(d, i, text, lines)
        beats.append({"shot": shot, "start": round(t, 3), "vo": round(m["dur"], 3), "audio": f"story/{sid}/vo{i+1}.wav", "words": m["words"], "hl": hl})
        t += m["dur"] + GAP
    have = sorted(p.stem for p in d.glob("S*.mp4"))
    p = {"id": sid, "search": st["search"], "badge": "AI-GENERATED DRAMATISATION", "end": st["end"], "endSub": st["endSub"], "beats": beats, "have": have, "total": round(t - GAP + TAIL, 3)}
    pf = d / "props.json"; pf.write_text(json.dumps(p)); return p, pf

if __name__ == "__main__":
    a = sys.argv[1:]; sid = a[0] if a and not a[0].startswith("--") else "the-23rd"
    p, pf = props(sid)
    if "--still" in a:
        out = ROOT / f"renders/story/{sid}-check.png"; out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "still", "Story-Ad", str(out), f"--props={pf}", f"--frame={int(float(a[a.index('--still') + 1]) * 30)}", *BR], cwd=ROOT, check=True, capture_output=True); print(out)
    else:
        raw, final = ROOT / f"renders/story/{sid}.raw.mp4", ROOT / f"renders/story/{sid}-9x16.mp4"; final.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["npx", "remotion", "render", "Story-Ad", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(final)], check=True)
        raw.unlink(); print("rendered", final.relative_to(ROOT), p["total"], "s", "clips:", p["have"])
