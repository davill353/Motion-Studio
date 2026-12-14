import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P, grad } from "./theme";

// "On Autopilot": The AI Pound kinetic-type ad. Question pill -> answer pill, ticks build up, payoff, brand, CTA.
// Props come from scripts/build_autopilot.py (David's voiceover with word timings).
export type Beat = { kind: "hook" | "pair" | "payoff" | "brand" | "end"; q: string; a: string; chip: string; start: number; vo: number; cue: number; audio: string };
export type AutopilotProps = { beats: Beat[]; total: number };
export const autopilotDefaults: AutopilotProps = { beats: [], total: 24 };
export const autopilotSeconds = (p: AutopilotProps) => p.total;

const FPS = 30, s = (x: number) => Math.round(x * FPS);
const fontFace = `@font-face { font-family: 'PlayfairI'; font-style: italic; font-weight: 400; src: url('${staticFile("fonts/PlayfairItalic.woff2")}') format('woff2'); }
@font-face { font-family: 'PlayfairI'; font-style: italic; font-weight: 700; src: url('${staticFile("fonts/PlayfairBoldItalic.woff2")}') format('woff2'); }`;
const serif = "'PlayfairI', Georgia, serif";

const Background: React.FC<{ glow: number }> = ({ glow }) => {
  const f = useCurrentFrame();
  const x1 = 30 + 18 * Math.sin(f / 70), y1 = 28 + 10 * Math.cos(f / 90);
  const x2 = 72 + 14 * Math.cos(f / 80), y2 = 74 + 9 * Math.sin(f / 60);
  return (
    <AbsoluteFill style={{ background: P.navy }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x1}% ${y1}%, rgba(110,231,168,${0.28 + glow * 0.25}), transparent 45%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(circle at ${x2}% ${y2}%, rgba(94,234,212,${0.22 + glow * 0.2}), transparent 50%)` }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(22,35,59,0.55), transparent 30%, transparent 70%, rgba(22,35,59,0.6))" }} />
    </AbsoluteFill>
  );
};

const pop = (f: number, fps: number, at: number) => spring({ frame: f - at, fps, config: { damping: 14, stiffness: 160 } });
const fadeIn = (f: number, at: number, len = 8) => interpolate(f, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const LogoTile: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ width: size, height: size, borderRadius: size * 0.24, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
    <Img src={staticFile(P.logo)} style={{ width: size * 0.82, height: size * 0.82, borderRadius: size * 0.18 }} />
  </div>
);

// One beat on screen. f = frame inside the beat window, len = window length in frames.
const BeatView: React.FC<{ b: Beat; len: number }> = ({ b, len }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const cue = s(b.cue);
  const out = interpolate(f, [len - 6, len], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const exitY = (1 - out) * -50;
  const qIn = pop(f, fps, 0), aIn = pop(f, fps, cue);
  const wrap: React.CSSProperties = { position: "absolute", left: 60, right: 130, opacity: out, transform: `translateY(${exitY}px)`, fontFamily: P.font, color: "#fff" };

  if (b.kind === "hook") return (
    <div style={{ ...wrap, top: 640, textAlign: "left" }}>
      <div style={{ fontWeight: 900, fontSize: 118, lineHeight: 1.02, opacity: fadeIn(f, 0), transform: `translateY(${(1 - qIn) * 50}px)` }}>{b.q}</div>
      <div style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 700, fontSize: 140, lineHeight: 1.1, marginTop: 6, ...grad(), opacity: fadeIn(f, cue, 5),
        transform: `translateY(${(1 - aIn) * 40}px) scale(${0.9 + 0.1 * aIn})`, transformOrigin: "left center" }}>{b.a}</div>
    </div>
  );

  if (b.kind === "pair") return (
    <div style={{ ...wrap, top: 640, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
      <div style={{ opacity: fadeIn(f, 0, 6), transform: `translateY(${(1 - qIn) * 40}px)`, background: "rgba(255,255,255,0.08)", border: "2px solid rgba(255,255,255,0.18)",
        borderRadius: 34, padding: "22px 40px 30px", fontFamily: serif, fontStyle: "italic", fontSize: 88, lineHeight: 1.1, color: "rgba(255,255,255,0.92)" }}>{b.q}</div>
      <div style={{ opacity: fadeIn(f, cue, 4), transform: `scale(${0.75 + 0.25 * aIn})`, transformOrigin: "left center", marginTop: 30, marginLeft: 70,
        display: "flex", alignItems: "center", gap: 26, background: P.mint, borderRadius: 34, padding: "20px 46px 20px 22px", boxShadow: "0 24px 60px rgba(110,231,168,0.35)" }}>
        <LogoTile size={92} />
        <div style={{ fontWeight: 900, fontSize: 92, color: P.navy, letterSpacing: -1 }}>{b.a}</div>
      </div>
    </div>
  );

  if (b.kind === "payoff") return (
    <div style={{ ...wrap, top: 600, textAlign: "center", right: 60 }}>
      <div style={{ fontFamily: serif, fontStyle: "italic", fontSize: 96, opacity: fadeIn(f, 0), transform: `translateY(${(1 - qIn) * 40}px)` }}>{b.q}</div>
      <div style={{ fontWeight: 900, fontSize: 250, lineHeight: 1, marginTop: 20, color: P.mint, opacity: fadeIn(f, cue, 4), transform: `scale(${0.6 + 0.4 * aIn})`,
        textShadow: "0 0 80px rgba(110,231,168,0.55)" }}>{b.a}</div>
    </div>
  );

  if (b.kind === "brand") return (
    <div style={{ ...wrap, top: 560, right: 60, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <div style={{ transform: `scale(${qIn})` }}><LogoTile size={230} /></div>
      <div style={{ fontWeight: 900, fontSize: 112, marginTop: 44, ...grad(), opacity: fadeIn(f, 4) }}>{b.q}</div>
      <div style={{ fontWeight: 600, fontSize: 48, lineHeight: 1.3, marginTop: 24, color: "rgba(255,255,255,0.8)", opacity: fadeIn(f, cue, 8), transform: `translateY(${(1 - fadeIn(f, cue, 8)) * 20}px)` }}>{b.a}</div>
    </div>
  );

  // end card
  const bar = pop(f, fps, 4);
  return (
    <div style={{ ...wrap, opacity: 1, transform: "none", top: 620, right: 60, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
      <div style={{ width: 300 * bar, height: 8, background: P.mint, borderRadius: 4, marginBottom: 46 }} />
      <div style={{ fontWeight: 900, fontSize: 96, lineHeight: 1.08, opacity: fadeIn(f, 0), transform: `translateY(${(1 - qIn) * 30}px)` }}>{b.q}</div>
      <div style={{ fontWeight: 600, fontSize: 48, lineHeight: 1.3, marginTop: 30, color: "rgba(255,255,255,0.78)", opacity: fadeIn(f, cue, 8) }}>{b.a}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 80, opacity: 0.85 * fadeIn(f, cue + 10, 10) }}>
        <Img src={staticFile(P.logo)} style={{ width: 70, height: 70, borderRadius: 16 }} />
        <div style={{ fontWeight: 800, fontSize: 32 }}>Made by The AI Pound</div>
      </div>
    </div>
  );
};

// Ticks that build up under the pairs: "✓ Enquiries" ...
const Chips: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const pairs = beats.filter((b) => b.kind === "pair");
  if (!pairs.length) return null;
  const brand = beats.find((b) => b.kind === "brand");
  const hide = brand ? interpolate(f, [s(brand.start) - 8, s(brand.start)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <div style={{ position: "absolute", left: 60, right: 130, top: 1250, display: "flex", flexWrap: "wrap", gap: 16, opacity: hide }}>
      {pairs.map((b, i) => {
        const at = s(b.start + b.cue); const a = pop(f, fps, at);
        if (f < at) return null;
        return <div key={i} style={{ transform: `scale(${a})`, fontFamily: P.font, fontWeight: 800, fontSize: 34, color: P.mint, border: `2px solid ${P.mint}`,
          borderRadius: 40, padding: "10px 24px", background: "rgba(110,231,168,0.08)" }}>✓ {b.chip}</div>;
      })}
    </div>
  );
};

export const Autopilot: React.FC<AutopilotProps> = (p) => {
  const f = useCurrentFrame(); const { durationInFrames } = useVideoConfig();
  const payoff = p.beats.find((b) => b.kind === "payoff");
  const glow = payoff ? interpolate(f, [s(payoff.start + payoff.cue), s(payoff.start + payoff.cue) + 12, s(payoff.start + payoff.vo + 0.6)], [0, 1, 0.3], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill>
      <style>{fontFace}</style>
      <Background glow={glow} />
      {p.beats.map((b, i) => {
        const from = s(b.start), to = i + 1 < p.beats.length ? s(p.beats[i + 1].start) : durationInFrames;
        return (
          <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)}>
            <BeatView b={b} len={b.kind === "end" ? 99999 : to - from} />
            <Audio src={staticFile(b.audio)} />
          </Sequence>
        );
      })}
      <Chips beats={p.beats} />
      <div style={{ position: "absolute", top: 160, right: 40, fontFamily: P.font, fontWeight: 800, fontSize: 22, letterSpacing: 2, color: "rgba(255,255,255,0.85)",
        background: "rgba(0,0,0,0.35)", padding: "6px 12px", borderRadius: 8 }}>AI VOICEOVER</div>
      <Audio src={staticFile("pound/audio/music.mp3")} volume={(fr) => 0.14 * Math.min(1, fr / 20) * Math.min(1, (durationInFrames - fr) / 36)} />
    </AbsoluteFill>
  );
};
