"""Render Linda's scripted UGC ads (videos/ugc-*) with the UGCAd template.
Clips go in public/ugc/<ad>/<short>-S<n>.mp4 (see videos/UGC-CLIP-CHECKLIST.md); voiceovers are already in public/ugc/<ad>/vo1-4.wav.
Usage: python3 scripts/build_ugc_v2.py [ad ...]          render ads whose clips are all present (or the ads named)
       python3 scripts/build_ugc_v2.py --preview <ad>    render a still with placeholders for missing clips
Output: renders/ugc/<short>-9x16.mp4 (loudness -14 LUFS)."""
import json, pathlib, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((ROOT / "public/ugc/ugc-config.json").read_text())
BR = ["--browser-executable=/opt/pw-browsers/chromium"] if pathlib.Path("/opt/pw-browsers/chromium").exists() else []

def props(ad):
    c = cfg[ad]; short = ad.replace("ugc-", "")
    have = [s for s in c["shots"] if (ROOT / f"public/ugc/{ad}/{short}-{s}.mp4").exists()]
    return {"ad": ad, "short": short, "search": c["search"], "hook": c["hook"], "mids": c["mids"], "end": c["end"], "vo": c["vo"], "shots": c["shots"], "have": have}

def render(ad, still=False):
    p = props(ad); pf = ROOT / f"public/ugc/{ad}/props.json"; pf.write_text(json.dumps(p))
    if still:
        out = ROOT / f"renders/ugc/{p['short']}-preview.png"
        subprocess.run(["npx", "remotion", "still", "UGC-Ad", str(out), f"--props={pf}", "--frame=45", *BR], cwd=ROOT, check=True, capture_output=True)
        return out
    if len(p["have"]) < len(p["shots"]):
        print(f"skip {ad}: missing {sorted(set(p['shots']) - set(p['have']))}"); return None
    raw = ROOT / f"renders/ugc/{p['short']}.raw.mp4"; out = ROOT / f"renders/ugc/{p['short']}-9x16.mp4"
    subprocess.run(["npx", "remotion", "render", "UGC-Ad", str(raw), f"--props={pf}", "--crf=18", *BR], cwd=ROOT, check=True, capture_output=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(out)], check=True)
    raw.unlink(); print("rendered", out.relative_to(ROOT)); return out

if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--preview"]:
        a = args[1]; print(render(a if a.startswith("ugc-") else f"ugc-{a}", still=True))
    else:
        for ad in (args or list(cfg)):
            render(ad if ad.startswith("ugc-") else f"ugc-{ad}")
