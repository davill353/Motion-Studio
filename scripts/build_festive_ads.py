"""Build Linda's five festive ads (videos/festive-away-message, -three-questions, -january-admin, -nine-pm-voucher, -twelve-days).
Generated clips go in public/ugc/<ad>/<short>-S<n>.mp4 (prompts in each folder's 01-...-prompts.md). Cards and demo screens are built in the edit.
Voiceover: David's ElevenLabs clone, cached in public/ugc/<ad>/vo1-4.wav. Output: renders/festive/<short>-9x16.mp4 (-14 LUFS).
Usage: python3 scripts/build_festive_ads.py [short ...]            render those whose clips are all present
       python3 scripts/build_festive_ads.py --still <short> <sec>   check a frame"""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICE = "HUCZkwri1gOtkkToCapk"   # David's cloned voice
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []
END = "Comment automate"
ADS = {
 "away-message": dict(search="AI auto reply for clinics", hook="Your clinic shuts. The messages don't.",
   mids=["Four questions. Forty times a day.", "Facts answered. Clinical stuff still reaches you."], shots=["S1", "S2", "S3"], screens={"S3": "inbox"},
   lines=["Your clinic shuts on the twenty-third. The messages don't.",
          "Opening hours, gift vouchers, can I get in before Christmas. The same four questions, forty times a day.",
          "An auto reply that answers those, and hands anything clinical straight to you, is an afternoon's work.",
          "If you want this, comment automate."]),
 "three-questions": dict(search="AI receptionist for salons", hook="Every salon gets the same three questions.",
   mids=["", "Two are facts. One needs the diary."], shots=["S1", "C1", "S3"], cards={"C1": ["Are you open?", "Do you sell vouchers?", "Can I get in before Christmas?"]},
   lines=["Every salon in December gets the same three questions.",
          "Are you open? Do you sell vouchers? Can I get in before Christmas?",
          "Two of those are facts. The third needs your diary, not your attention.",
          "If you want this, comment automate."]),
 "january-admin": dict(search="automate your small business", hook="December's mess becomes January's admin.",
   mids=["They don't disappear. They queue.", ""], shots=["S1", "S2", "S3"], screens={"S3": "sheet"},
   lines=["December's mess becomes January's admin.",
          "The missed calls, the voucher requests, the did I pay messages. They don't disappear. They queue.",
          "Four of those queues can answer themselves, before you open on the second.",
          "If you want this, comment automate."]),
 "nine-pm-voucher": dict(search="AI for small business owners", hook="9pm. The 23rd. Someone wants a gift voucher.",
   mids=["Answer it or lose it.", "Form. Price list. Confirmation."], shots=["S1", "S2", "S3"], screens={"S3": "voucher"},
   lines=["Nine pm, the twenty-third, and someone wants a gift voucher.",
          "You're either answering that, or you've lost it. There is no third option in December.",
          "A form, a price list and an automatic confirmation takes that off you for good.",
          "If you want this, comment automate."]),
 "twelve-days": dict(search="AI automation for small business", hook="Twelve days off. Twelve jobs still done.",
   mids=["", ""], shots=["S1", "C1", "C2"], cards={"C1": ["1. The same four questions", "2. Unpaid invoices", "3. January posts"],
                                                    "C2": ["4. Booking reminders", "5. Review requests", "6. The weekly report"]},
   lines=["Twelve days off. Twelve jobs still done.",
          "Answering the same four questions. Chasing unpaid invoices. Writing the January posts.",
          "Booking reminders. Review requests. The weekly report nobody wants to write.",
          "None of these need you awake. If you want this, comment automate."]),
}
def dur(p): return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]).decode()), 2)

def vo(short, lines):
    d = ROOT / f"public/ugc/festive-{short}"; d.mkdir(parents=True, exist_ok=True); out = []
    for i, text in enumerate(lines):
        wav, txt, mp3 = d / f"vo{i+1}.wav", d / f"vo{i+1}.txt", d / f"vo{i+1}.mp3"
        if not (wav.exists() and txt.exists() and txt.read_text() == text):
            body = {"text": text, "model_id": "eleven_multilingual_v2", "previous_text": lines[i-1] if i else None, "next_text": lines[i+1] if i + 1 < len(lines) else None,
                    "voice_settings": {"stability": 0.5, "similarity_boost": 0.8, "style": 0.2, "use_speaker_boost": True}}
            code = subprocess.run(["curl", "-sS", "--max-time", "90", "-X", "POST", f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
                "-H", "xi-api-key: proxy-injected", "-H", "Content-Type: application/json", "-d", json.dumps(body), "-o", str(mp3), "-w", "%{http_code}"], capture_output=True, text=True).stdout
            if code != "200": raise SystemExit(f"{short} line {i+1}: HTTP {code}")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "44100", str(wav)], check=True); mp3.unlink(); txt.write_text(text)
        out.append(dur(wav))
    return out

def props(short):
    a = ADS[short]; ad = f"festive-{short}"; built = set(a.get("cards", {})) | set(a.get("screens", {}))
    have = [s for s in a["shots"] if s in built or (ROOT / f"public/ugc/{ad}/{short}-{s}.mp4").exists()]
    p = {"ad": ad, "short": short, "search": a["search"], "hook": a["hook"], "mids": a["mids"], "end": END, "vo": vo(short, a["lines"]), "shots": a["shots"], "have": have,
         "badge": "AI VOICEOVER", "cards": a.get("cards", {}), "screens": a.get("screens", {}), "demo": [], "endSub": "Comment “automate” and I'll send you the free guide."}
    pf = ROOT / f"public/ugc/{ad}/props.json"; pf.write_text(json.dumps(p)); return p, pf

if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--still"]:
        p, pf = props(args[1]); out = ROOT / f"renders/festive/{args[1]}-check.png"
        subprocess.run(["npx", "remotion", "still", "UGC-Ad", str(out), f"--props={pf}", f"--frame={int(float(args[2]) * 30)}", *BR], cwd=ROOT, check=True, capture_output=True); print(out)
    else:
        for short in (args or list(ADS)):
            p, pf = props(short)
            missing = [s for s in p["shots"] if s not in p["have"]]
            if missing: print(f"skip {short}: voiceover ready ({sum(p['vo']):.1f}s), waiting for clips {missing}"); continue
            raw, final = ROOT / f"renders/festive/{short}.raw.mp4", ROOT / f"renders/festive/{short}-9x16.mp4"
            subprocess.run(["npx", "remotion", "render", "UGC-Ad", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(final)], check=True)
            raw.unlink(); print("rendered", final.relative_to(ROOT), dur(final), "s")
