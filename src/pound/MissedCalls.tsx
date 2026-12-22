import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P, grad } from "./theme";

// "Missed Call Math #1": Friday 7pm at a restaurant. Top panel: calls ring out. Bottom panel: WhatsApp answers all three.
// Props come from scripts/build_missedcalls.py. All times (start/end/c1-c3) are absolute seconds.
export type MCBeat = { kind: "hook" | "missed" | "whatsapp" | "math" | "end"; start: number; end: number; c1: number; c2: number; c3: number; audio: string };
export type MissedCallsProps = { beats: MCBeat[]; total: number };
export const missedCallsDefaults: MissedCallsProps = { beats: [], total: 30 };
export const missedCallsSeconds = (p: MissedCallsProps) => p.total;

const FPS = 30, s = (x: number) => Math.round(x * FPS);
const F = P.font;
const fontFace = `@font-face { font-family: 'PlayfairI'; font-style: italic; font-weight: 700; src: url('${staticFile("fonts/PlayfairBoldItalic.woff2")}') format('woff2'); }`;
const serif = "'PlayfairI', Georgia, serif";
const fade = (f: number, at: number, len = 8) => interpolate(f, [at, at + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const pop = (f: number, fps: number, at: number) => spring({ frame: f - at, fps, config: { damping: 14, stiffness: 170 } });

const A_TOP = 470, B_TOP = 975, PH = 485, LEFT = 40, W = 1000;

const PanelFrame: React.FC<{ top: number; label: string; tone: "bad" | "good"; on: number; children: React.ReactNode }> = ({ top, label, tone, on, children }) => (
  <div style={{ position: "absolute", top, left: LEFT, width: W, height: PH, borderRadius: 30, overflow: "hidden", fontFamily: F, color: "#fff",
    background: tone === "bad" ? "linear-gradient(160deg,#2a1b25,#1a1726)" : "linear-gradient(160deg,#10302b,#0f2230)",
    border: `3px solid ${tone === "bad" ? "rgba(255,93,93,0.35)" : "rgba(110,231,168,0.35)"}`, opacity: 0.35 + 0.65 * on }}>
    <div style={{ position: "absolute", top: 22, left: 24, padding: "8px 18px", borderRadius: 999, fontWeight: 900, fontSize: 26, letterSpacing: 1.5,
      background: tone === "bad" ? "#ff5d5d" : P.mint, color: tone === "bad" ? "#fff" : P.navy }}>{label}</div>
    {children}
  </div>
);

// Top: the restaurant phone ringing out, missed calls stacking up
const Missed: React.FC<{ b: MCBeat }> = ({ b }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const calls = [[s(b.c1), "7:02pm", "Booking for 6?"], [s(b.c2), "7:05pm", "Allergen question"], [s(b.c3), "7:09pm", "Table for 4?"]] as const;
  const ringing = f >= s(b.start) && f < s(b.c3) + 20;
  const shake = ringing ? Math.sin(f * 1.9) * 9 : 0;
  return (
    <>
      <div style={{ position: "absolute", top: 100, left: 40, width: 260, height: 340, borderRadius: 36, background: "#0d1320", border: "4px solid #3a2f44",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", transform: `rotate(${shake}deg)` }}>
        <div style={{ fontSize: 96 }}>📞</div>
        <div style={{ fontWeight: 800, fontSize: 28, marginTop: 10, color: ringing ? "#ff8a8a" : "rgba(255,255,255,0.5)" }}>{ringing ? "Ringing…" : "No answer"}</div>
        <div style={{ fontSize: 20, color: "rgba(255,255,255,0.45)", marginTop: 6 }}>Host is seating guests</div>
      </div>
      <div style={{ position: "absolute", top: 110, left: 340, right: 30, display: "flex", flexDirection: "column", gap: 16 }}>
        {calls.map(([at, time, what], i) => { const p = pop(f, fps, at); if (f < at) return null;
          return <div key={i} style={{ transform: `translateX(${(1 - p) * 120}px)`, opacity: Math.min(1, p), background: "rgba(255,93,93,0.14)", border: "2px solid rgba(255,93,93,0.5)",
            borderRadius: 20, padding: "16px 22px" }}>
            <div style={{ fontWeight: 900, fontSize: 32, color: "#ff8a8a" }}>✕ Missed call · {time}</div>
            <div style={{ fontSize: 24, color: "rgba(255,255,255,0.7)", marginTop: 2 }}>{what}</div></div>; })}
      </div>
    </>
  );
};

// Bottom: three WhatsApp chats, each answered
const Chats: React.FC<{ b: MCBeat }> = ({ b }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig();
  const rows = [[s(b.start) + 4, s(b.c1), "Can I see the menu?", "Menu sent ✓"], [s(b.start) + 10, s(b.c2), "Is the risotto gluten-free?", "Allergen menu shared · passed to staff ✓"],
    [s(b.start) + 16, s(b.c3), "Table for 4 at 8:30?", "Table for 4, 8:30pm · confirmed ✓"]] as const;
  return (
    <div style={{ position: "absolute", top: 100, left: 30, right: 30, display: "flex", flexDirection: "column", gap: 16 }}>
      {rows.map(([qAt, aAt, q, a], i) => { if (f < qAt) return null; const pq = pop(f, fps, qAt), pa = pop(f, fps, aAt);
        return <div key={i} style={{ display: "flex", flexDirection: "column", gap: 8, transform: `translateY(${(1 - pq) * 30}px)`, opacity: Math.min(1, pq) }}>
          <div style={{ alignSelf: "flex-start", background: "#24323f", borderRadius: 18, padding: "10px 18px", fontSize: 27 }}>{q}</div>
          {f >= aAt - 12 && <div style={{ alignSelf: "flex-end", background: "#005c4b", borderRadius: 18, padding: "10px 18px", fontSize: 27, fontWeight: 700,
            transform: `scale(${f < aAt ? 1 : 0.9 + 0.1 * pa})`, opacity: f < aAt ? 0.7 : 1 }}>{f < aAt ? "typing…" : a}</div>}
        </div>; })}
    </div>
  );
};

const Header: React.FC<{ text: string; from: number; to: number }> = ({ text, from, to }) => {
  const f = useCurrentFrame();
  const o = Math.min(fade(f, from, 6), interpolate(f, [to - 6, to], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return <div style={{ position: "absolute", top: 340, left: 60, right: 130, fontFamily: F, fontWeight: 900, fontSize: 64, lineHeight: 1.05, color: "#fff", opacity: o,
    transform: `translateY(${(1 - fade(f, from, 6)) * 20}px)` }}>{text}</div>;
};

export const MissedCalls: React.FC<MissedCallsProps> = (p) => {
  const f = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  const B = (k: MCBeat["kind"]) => p.beats.find((b) => b.kind === k);
  const hook = B("hook"), missed = B("missed"), wa = B("whatsapp"), math = B("math"), end = B("end");
  if (!hook || !missed || !wa || !math || !end) return <AbsoluteFill style={{ background: P.navy }} />;
  const aOn = fade(f, s(missed.start) - 6) * (1 - 0.6 * fade(f, s(wa.start), 10));
  const bOn = fade(f, s(wa.start) - 6);
  const panelsOut = 1 - fade(f, s(math.start) - 4, 10);
  const hk = pop(f, fps, 0);
  return (
    <AbsoluteFill style={{ background: P.navy }}>
      <style>{fontFace}</style>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 30% 20%, rgba(110,231,168,0.14), transparent 50%)" }} />
      {p.beats.map((b, i) => <Sequence key={i} from={s(b.start)}><Audio src={staticFile(b.audio)} /></Sequence>)}

      {/* hook */}
      {f < s(missed.start) + 4 && <div style={{ position: "absolute", top: 560, left: 60, right: 130, fontFamily: F, color: "#fff", opacity: 1 - fade(f, s(missed.start) - 6, 8) }}>
        <div style={{ display: "inline-block", fontWeight: 800, fontSize: 30, letterSpacing: 3, color: P.navy, background: P.mint, padding: "10px 20px", borderRadius: 10 }}>MISSED CALL MATH · #1</div>
        <div style={{ fontWeight: 900, fontSize: 150, lineHeight: 1, marginTop: 36, transform: `scale(${0.85 + 0.15 * hk})`, transformOrigin: "left center" }}>Friday,<br />7pm.</div>
        <div style={{ fontFamily: serif, fontStyle: "italic", fontWeight: 700, fontSize: 92, lineHeight: 1.15, marginTop: 24, ...grad(), opacity: fade(f, s(hook.c1), 6) }}>Who actually gets the booking?</div>
      </div>}

      {/* split screen */}
      {f >= s(missed.start) - 6 && panelsOut > 0 && <div style={{ opacity: panelsOut }}>
        <Header text="The phone rings…" from={s(missed.start)} to={s(wa.start)} />
        <Header text="…or WhatsApp answers." from={s(wa.start)} to={s(math.start)} />
        <PanelFrame top={A_TOP} label="PHONE ONLY" tone="bad" on={aOn}><Missed b={missed} /></PanelFrame>
        <PanelFrame top={B_TOP} label="WITH WHATSAPP" tone="good" on={bOn}>{f >= s(wa.start) && <Chats b={wa} />}</PanelFrame>
      </div>}

      {/* the math */}
      {f >= s(math.start) - 4 && f < s(end.start) + 4 && <div style={{ position: "absolute", top: 600, left: 60, right: 60, textAlign: "center", fontFamily: F, color: "#fff",
        opacity: fade(f, s(math.start) - 4, 8) * (1 - fade(f, s(end.start) - 6, 8)) }}>
        <div style={{ fontWeight: 900, fontSize: 120, color: "#ff8a8a" }}>3 missed calls</div>
        <div style={{ fontSize: 60, fontWeight: 600, marginTop: 20, opacity: fade(f, s(math.c1), 6) }}>could be</div>
        <div style={{ fontWeight: 900, fontSize: 130, marginTop: 10, ...grad(), opacity: fade(f, s(math.c2), 6), transform: `scale(${0.8 + 0.2 * pop(f, fps, s(math.c2))})` }}>3 empty tables.</div>
      </div>}

      {/* end card */}
      {f >= s(end.start) - 6 && <div style={{ position: "absolute", top: 560, left: 60, right: 60, textAlign: "center", fontFamily: F, color: "#fff", opacity: fade(f, s(end.start) - 6, 8) }}>
        <div style={{ fontWeight: 900, fontSize: 104, lineHeight: 1.08 }}>How many calls did you miss last Friday?</div>
        <div style={{ fontWeight: 700, fontSize: 46, marginTop: 50, color: P.mint, opacity: fade(f, s(end.c2) + 10, 10) }}>Tell me in the comments 👇</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, marginTop: 90, opacity: 0.9 * fade(f, s(end.c2) + 20, 10) }}>
          <Img src={staticFile(P.logo)} style={{ width: 76, height: 76, borderRadius: 18 }} />
          <div style={{ fontWeight: 800, fontSize: 36 }}>The AI Pound · Practical AI for UK businesses</div>
        </div>
      </div>}

      <div style={{ position: "absolute", top: 160, right: 40, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8, fontFamily: F, fontWeight: 800, fontSize: 22, letterSpacing: 2 }}>
        <div style={{ color: "rgba(255,255,255,0.85)", background: "rgba(0,0,0,0.35)", padding: "6px 12px", borderRadius: 8 }}>AI VOICEOVER</div>
        <div style={{ color: "rgba(255,255,255,0.85)", background: "rgba(0,0,0,0.35)", padding: "6px 12px", borderRadius: 8 }}>DEMO · SAMPLE DATA</div>
      </div>
      <Audio src={staticFile("pound/audio/music.mp3")} volume={(fr) => 0.12 * Math.min(1, fr / 20) * Math.min(1, (durationInFrames - fr) / 36)} />
    </AbsoluteFill>
  );
};
