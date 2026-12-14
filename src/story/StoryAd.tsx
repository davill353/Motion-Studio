import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P } from "../pound/theme";
import { DemoTag, Screen } from "../ugc/UGCAd";

// Story ad: generated clips (or built demo screen / end card) under word-by-word captions in David's voice.
// Props come from scripts/build_story.py. Clips: public/story/<id>/<shot>.mp4
export type Word = { w: string; t: number };
export type StoryBeat = { shot: string; start: number; vo: number; audio: string; words: Word[]; hl: string[] };
export type StoryProps = { id: string; search: string; badge: string; end: string; endSub: string; beats: StoryBeat[]; have: string[]; total: number };
export const storyDefaults: StoryProps = { id: "the-23rd", search: "AI for salon owners", badge: "AI-GENERATED DRAMATISATION", end: "Comment automate", endSub: "", beats: [], have: [], total: 30 };
export const storySeconds = (p: StoryProps) => p.total;

const FPS = 30, s = (x: number) => Math.round(x * FPS);
const clean = (w: string) => w.toLowerCase().replace(/[^a-z0-9'-]/g, "");

const Clip: React.FC<{ p: StoryProps; shot: string; len: number }> = ({ p, shot, len }) => {
  const f = useCurrentFrame();
  const zoom = 1.04 + 0.05 * (f / Math.max(1, len));
  if (!p.have.includes(shot)) return (
    <AbsoluteFill style={{ background: "#2a3346", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.6)", fontFamily: P.font, fontSize: 44, fontWeight: 700 }}>
      clip {shot} needed
    </AbsoluteFill>);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <OffthreadVideo src={staticFile(`story/${p.id}/${shot}.mp4`)} muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${zoom})` }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35), transparent 25%, transparent 55%, rgba(0,0,0,0.55))" }} />
    </AbsoluteFill>
  );
};

// Chunks of up to 3 words; each chunk shows from its first word until the next chunk starts.
const Captions: React.FC<{ b: StoryBeat; len: number }> = ({ b, len }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const chunks: Word[][] = [];
  b.words.forEach((w) => {
    const last = chunks[chunks.length - 1];
    if (!last || last.length >= 3 || /[.?!,]$/.test(last[last.length - 1].w)) chunks.push([w]); else last.push(w);
  });
  const t = f / FPS;
  let k = -1; chunks.forEach((c, i) => { if (t >= c[0].t) k = i; });
  if (k < 0 || f > len - 3) return null;
  const c = chunks[k]; const at = s(c[0].t);
  const a = spring({ frame: f - at, fps, config: { damping: 14, stiffness: 200 } });
  const hl = b.hl.map(clean);
  return (
    <div style={{ position: "absolute", left: 60, right: 130, top: 1290, textAlign: "center", transform: `scale(${0.85 + 0.15 * a})` }}>
      {c.map((w, i) => (
        <span key={i} style={{ fontFamily: P.font, fontWeight: 900, fontSize: 78, lineHeight: 1.12, textTransform: "uppercase", letterSpacing: -0.5,
          color: hl.includes(clean(w.w)) ? P.mint : "#fff", WebkitTextStroke: "3px rgba(0,0,0,0.85)", paintOrder: "stroke fill",
          textShadow: "0 6px 18px rgba(0,0,0,0.6)" }}>{w.w}{i < c.length - 1 ? " " : ""}</span>
      ))}
    </div>
  );
};

const End: React.FC<{ text: string; sub: string }> = ({ text, sub }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const w = spring({ frame: f - 4, fps, config: { damping: 18 } });
  const a = interpolate(f, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: P.navy, opacity: a, alignItems: "center", justifyContent: "center", fontFamily: P.font, color: "#fff", textAlign: "center", padding: "0 90px" }}>
      <div style={{ width: 300 * w, height: 8, background: P.mint, borderRadius: 4, marginBottom: 46 }} />
      <div style={{ fontWeight: 900, fontSize: 88, lineHeight: 1.1 }}>{text}</div>
      {sub ? <div style={{ fontWeight: 600, fontSize: 42, lineHeight: 1.3, marginTop: 30, color: "rgba(255,255,255,0.75)" }}>{sub}</div> : null}
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 70, opacity: 0.85 }}>
        <Img src={staticFile(P.logo)} style={{ width: 70, height: 70, borderRadius: 16 }} />
        <div style={{ fontWeight: 800, fontSize: 32 }}>Made by The AI Pound</div>
      </div>
    </AbsoluteFill>
  );
};

export const StoryAd: React.FC<StoryProps> = (p) => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {p.beats.map((b, i) => {
        const from = i ? s(b.start) : 0, to = i + 1 < p.beats.length ? s(p.beats[i + 1].start) : durationInFrames, len = Math.max(1, to - from);
        const off = s(b.start) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={len}>
            {b.shot === "END" ? <End text={p.end} sub={p.endSub} /> : b.shot === "DEMO" ? <><Screen kind="inbox" /><DemoTag /></> : <Clip p={p} shot={b.shot} len={len} />}
            {b.shot !== "END" ? <Sequence from={off}><Captions b={b} len={len - off} /></Sequence> : null}
            <Sequence from={off}><Audio src={staticFile(b.audio)} /></Sequence>
          </Sequence>
        );
      })}
      {f < s(3) ? <div style={{ position: "absolute", top: 340, left: 60, fontFamily: P.font, fontWeight: 800, fontSize: 30, color: P.mint,
        opacity: interpolate(f, [s(2.4), s(3)], [1, 0], { extrapolateLeft: "clamp" }), textShadow: "0 2px 10px rgba(0,0,0,0.7)" }}>{p.search}</div> : null}
      <div style={{ position: "absolute", top: 160, right: 40, fontFamily: P.font, fontWeight: 800, fontSize: 22, letterSpacing: 2, color: "rgba(255,255,255,0.9)",
        background: "rgba(0,0,0,0.45)", padding: "6px 12px", borderRadius: 8 }}>{p.badge}</div>
      <Audio src={staticFile("pound/audio/music.mp3")} volume={(fr) => 0.1 * Math.min(1, fr / 20) * Math.min(1, (durationInFrames - fr) / 36)} />
    </AbsoluteFill>
  );
};
