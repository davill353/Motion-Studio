import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P, grad } from "./theme";

// "After-Hours Audit #1: 3 reasons clinic leads go cold after 6pm". Kinetic type: number, headline, body words appear as they're spoken.
// Props come from scripts/build_coldleads.py (David's voiceover with word timings). c1/c2/c3 = seconds into the beat's voiceover.
export type CLBeat = { kind: "hook" | "reason" | "fix" | "end"; num: string; head: string; body: string; tail: string; start: number; vo: number; c1: number; c2: number; c3: number; audio: string };
export type ColdLeadsProps = { beats: CLBeat[]; total: number };
export const coldLeadsDefaults: ColdLeadsProps = { beats: [], total: 32 };
export const coldLeadsSeconds = (p: ColdLeadsProps) => p.total;

const FPS = 30, s = (x: number) => Math.round(x * FPS);
const fontFace = `@font-face { font-family: 'PlayfairI'; font-style: italic; font-weight: 700; src: url('${staticFile("fonts/PlayfairBoldItalic.woff2")}') format('woff2'); }`;
const serif = "'PlayfairI', Georgia, serif";
const pop = (f: number, fps: number, at: number) => spring({ frame: f - at, fps, config: { damping: 14, stiffness: 160 } });
const fade = (f: number, at: number, len = 8) => interpolate(f, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const x1 = 28 + 16 * Math.sin(f / 70), y1 = 26 + 10 * Math.cos(f / 90), x2 = 74 + 12 * Math.cos(f / 80), y2 = 76 + 9 * Math.sin(f / 60);
  return (
    <AbsoluteFill style={{ background: P.navy }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x1}% ${y1}%, rgba(110,231,168,0.22), transparent 45%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x2}% ${y2}%, rgba(94,234,212,0.18), transparent 50%)` }} />
    </AbsoluteFill>
  );
};

// Body text: words appear one by one between `from` and `to` (frames).
const Words: React.FC<{ text: string; from: number; to: number; style: React.CSSProperties }> = ({ text, from, to, style }) => {
  const f = useCurrentFrame(); const w = text.split(" ");
  return <div style={style}>{w.map((x, i) => { const at = from + ((to - from) * i) / w.length, o = fade(f, at, 5);
    return <span key={i} style={{ opacity: o, display: "inline-block", transform: `translateY(${(1 - o) * 14}px)`, marginRight: "0.26em" }}>{x}</span>; })}</div>;
};

// Small picture under each reason
const Visual: React.FC<{ n: string; at: number }> = ({ n, at }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const card: React.CSSProperties = { background: "rgba(255,255,255,0.07)", border: "2px solid rgba(255,255,255,0.14)", borderRadius: 26, fontFamily: P.font, color: "#fff" };
  if (n === "1") {
    const rows = [["Clinic A", "Replies tomorrow, 9:14am", false], ["Clinic B", "No reply", false], ["Clinic C", "Replied in seconds ✓", true]] as const;
    return <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{rows.map(([a, b, win], i) => { const p = pop(f, fps, at + i * 7);
      return <div key={i} style={{ ...card, transform: `translateX(${(1 - p) * 80}px)`, opacity: Math.min(1, p), padding: "20px 28px", display: "flex", justifyContent: "space-between",
        fontSize: 36, fontWeight: 700, ...(win ? { background: "rgba(110,231,168,0.16)", borderColor: P.mint } : {}) }}><span>{a}</span><span style={{ color: win ? P.mint : "rgba(255,255,255,0.55)" }}>{b}</span></div>; })}</div>;
  }
  if (n === "2") {
    const x = pop(f, fps, at + 8 * 4 + 6);
    return <div style={{ ...card, padding: 26, width: 520, position: "relative" }}>{Array.from({ length: 8 }).map((_, i) => { const p = fade(f, at + i * 4, 4);
      return <div key={i} style={{ height: 30, borderRadius: 8, background: "rgba(255,255,255,0.16)", marginBottom: i < 7 ? 12 : 0, opacity: p, width: `${70 + ((i * 37) % 30)}%` }} />; })}
      <div style={{ position: "absolute", right: -40, top: -40, width: 120, height: 120, borderRadius: 60, background: "#ef6b6b", color: "#fff", fontSize: 76, fontWeight: 900,
        display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${x})` }}>✕</div></div>;
  }
  const chips = ["Opening hours?", "Parking?", "Starting fees?"];
  return <div style={{ display: "flex", flexWrap: "wrap", gap: 18 }}>{chips.map((c, i) => { const p = pop(f, fps, at + i * 8);
    return <div key={i} style={{ ...card, transform: `scale(${p})`, padding: "18px 30px", fontSize: 40, fontWeight: 800 }}>{c}</div>; })}</div>;
};

const BeatView: React.FC<{ b: CLBeat; len: number }> = ({ b, len }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const out = interpolate(f, [len - 6, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const wrap: React.CSSProperties = { position: "absolute", left: 60, right: 130, opacity: out, transform: `translateY(${(1 - out) * -40}px)`, fontFamily: P.font, color: "#fff" };
  const c1 = s(b.c1), c2 = s(b.c2), c3 = s(b.c3), end = s(b.vo) - 6;

  if (b.kind === "hook") { const n = pop(f, fps, 0);
    return (
      <div style={{ ...wrap, top: 470 }}>
        <div style={{ display: "inline-block", fontWeight: 800, fontSize: 30, letterSpacing: 3, color: P.navy, background: P.mint, padding: "10px 20px", borderRadius: 10, opacity: fade(f, 0) }}>AFTER-HOURS AUDIT · #1</div>
        <div style={{ fontWeight: 900, fontSize: 168, lineHeight: 1, marginTop: 40, transform: `scale(${0.85 + 0.15 * n})`, transformOrigin: "left center", opacity: fade(f, 0, 6) }}>{b.head}</div>
        <Words text={b.body} from={c1} to={c2 - 3} style={{ fontWeight: 800, fontSize: 92, lineHeight: 1.08, marginTop: 18 }} />
        <div style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 700, fontSize: 150, lineHeight: 1.15, ...grad(), opacity: fade(f, c2, 5), transform: `translateY(${(1 - pop(f, fps, c2)) * 30}px)` }}>{b.tail}</div>
        <div style={{ fontSize: 50, fontWeight: 600, color: "rgba(255,255,255,0.78)", marginTop: 26, opacity: fade(f, c3, 8) }}>(and how to fix them)</div>
      </div>);
  }

  if (b.kind === "reason") { const n = pop(f, fps, 0);
    return (
      <div style={{ ...wrap, top: 400 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 34 }}>
          <div style={{ width: 170, height: 170, borderRadius: 40, background: P.mint, color: P.navy, fontWeight: 900, fontSize: 130, display: "flex", alignItems: "center", justifyContent: "center",
            transform: `scale(${n}) rotate(${(1 - n) * -12}deg)`, flexShrink: 0 }}>{b.num}</div>
          <div style={{ fontWeight: 900, fontSize: 92, lineHeight: 1.02, opacity: fade(f, c1, 5), transform: `translateX(${(1 - pop(f, fps, c1)) * 40}px)` }}>{b.head}</div>
        </div>
        <Words text={b.body} from={c2} to={end} style={{ fontWeight: 600, fontSize: 60, lineHeight: 1.22, marginTop: 50, color: "rgba(255,255,255,0.92)" }} />
        <div style={{ marginTop: 60 }}><Visual n={b.num} at={c2 + 6} /></div>
      </div>);
  }

  if (b.kind === "fix") {
    const ticks: [string, number][] = [["Replies in seconds", c2], ["Books the slot", Math.round((c2 + c3) / 2)], ["Hands over to your team", c3]];
    return (
      <div style={{ ...wrap, top: 430 }}>
        <div style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 700, fontSize: 130, ...grad(), opacity: fade(f, 0, 6) }}>The fix?</div>
        <Words text={b.head} from={c1} to={c2 - 4} style={{ fontWeight: 900, fontSize: 86, lineHeight: 1.08, marginTop: 16 }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 20, marginTop: 56 }}>{ticks.map(([t, a], i) => { const p = pop(f, fps, a);
          return <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, opacity: f < a ? 0 : 1, transform: `translateX(${(1 - p) * 60}px)` }}>
            <div style={{ width: 66, height: 66, borderRadius: 33, background: P.mint, color: P.navy, fontWeight: 900, fontSize: 44, display: "flex", alignItems: "center", justifyContent: "center" }}>✓</div>
            <div style={{ fontWeight: 800, fontSize: 54 }}>{t}</div></div>; })}</div>
      </div>);
  }

  // end card: the question, save prompt, brand
  return (
    <div style={{ ...wrap, opacity: 1, transform: "none", top: 520, right: 60, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <Words text={b.head} from={c1} to={c2 - 6} style={{ fontWeight: 900, fontSize: 98, lineHeight: 1.08 }} />
      <div style={{ fontWeight: 700, fontSize: 52, marginTop: 44, color: P.mint, opacity: fade(f, c2, 8) }}>🔖 {b.body}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 90, opacity: 0.9 * fade(f, c2 + 12, 10) }}>
        <Img src={staticFile(P.logo)} style={{ width: 76, height: 76, borderRadius: 18 }} />
        <div style={{ fontWeight: 800, fontSize: 36 }}>The AI Pound · Practical AI for UK businesses</div>
      </div>
    </div>);
};

export const ColdLeads: React.FC<ColdLeadsProps> = (p) => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const reasons = p.beats.filter((b) => b.kind === "reason");
  return (
    <AbsoluteFill>
      <style>{fontFace}</style>
      <Background />
      {p.beats.map((b, i) => {
        const from = s(b.start), to = i + 1 < p.beats.length ? s(p.beats[i + 1].start) : durationInFrames;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>
            <BeatView b={b} len={b.kind === "end" ? 99999 : to - from} />
            <Audio src={staticFile(b.audio)} />
          </Sequence>);
      })}
      {/* progress dots for the 3 reasons */}
      <div style={{ position: "absolute", left: 60, top: 1400, display: "flex", gap: 14 }}>{reasons.map((r, i) => {
        const on = f >= s(r.start), shown = f >= s(reasons[0].start) && f < s((p.beats.find((b) => b.kind === "fix") || r).start);
        return <div key={i} style={{ width: on ? 56 : 20, height: 20, borderRadius: 10, background: on ? P.mint : "rgba(255,255,255,0.25)", opacity: shown ? 1 : 0 }} />; })}</div>
      <div style={{ position: "absolute", top: 160, right: 40, fontFamily: P.font, fontWeight: 800, fontSize: 22, letterSpacing: 2, color: "rgba(255,255,255,0.85)",
        background: "rgba(0,0,0,0.35)", padding: "6px 12px", borderRadius: 8 }}>AI VOICEOVER</div>
      <Audio src={staticFile("pound/audio/music.mp3")} volume={(fr) => 0.12 * Math.min(1, fr / 20) * Math.min(1, (durationInFrames - fr) / 36)} />
    </AbsoluteFill>);
};
