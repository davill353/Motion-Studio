import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P } from "../pound/theme";

// "12 Scams of Christmas": one awareness short per day (videos/festive-2026/02-twelve-scams.md).
// Data: public/festive/scams/episodes.json. Voiceover: public/festive/scams/dayN/vo1-5.wav (built by scripts/build_twelve_scams.py).
export type ScamProps = {
  day: number; name: string; kind: "sms" | "whatsapp" | "call" | "ad" | "email" | "post"; from: string; msgs: string[];
  ai: string; sign: string; action: string; dur: number[];
};
export const scamDefaults: ScamProps = {
  day: 1, name: "The missed parcel text", kind: "sms", from: "DELIVERY",
  msgs: ["We missed you! Your parcel is being held at our depot. Pay £1.45 to rebook delivery: parcel-redeliver-uk.co"],
  ai: "These texts used to be full of spelling mistakes. AI fixed that.", sign: "A small fee to redeliver your parcel.",
  action: "Don't tap the link. Forward it, free, to 7726.", dur: [3.2, 3.4, 4.6, 3.6, 1.8],
};
const FPS = 30, f = (x: number) => Math.round(x * FPS), LEAD = 0.3, GAP = 0.35, TAIL = 1.6;
export const scamTimeline = (dur: number[]) => {
  const st: number[] = []; let t = LEAD;
  dur.forEach((d) => { st.push(t); t += d + GAP; });
  return { st, total: st[4] + dur[4] + TAIL };
};
export const scamSeconds = (p: ScamProps) => scamTimeline(p.dur).total;
const WORDS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

const useIn = (delay = 0) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 16, mass: 0.7 } });
};

const Snow: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {Array.from({ length: 34 }).map((_, i) => {
        const x = (i * 211) % 1080, speed = 0.6 + ((i * 37) % 10) / 12, size = 3 + ((i * 13) % 6);
        const y = ((i * 157 + frame * speed * 2) % 2000) - 40;
        return <div key={i} style={{ position: "absolute", left: x + Math.sin((frame + i * 20) / 40) * 14, top: y, width: size, height: size, borderRadius: "50%", background: "rgba(255,255,255,0.18)" }} />;
      })}
    </AbsoluteFill>
  );
};

const Header: React.FC<{ day: number }> = ({ day }) => (
  <div style={{ position: "absolute", top: 250, left: 60, right: 130, display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: P.font }}>
    <div style={{ color: P.mint, fontWeight: 900, fontSize: 34, letterSpacing: 3 }}>12 SCAMS OF CHRISTMAS</div>
    <div style={{ background: P.mint, color: P.navy, fontWeight: 900, fontSize: 30, padding: "8px 18px", borderRadius: 40 }}>DAY {day} OF 12</div>
  </div>
);

const Bubble: React.FC<{ text: string; delay: number; kind: ScamProps["kind"] }> = ({ text, delay, kind }) => {
  const a = useIn(delay);
  const bg = kind === "whatsapp" ? "#e7ffdb" : kind === "email" || kind === "post" ? "#ffffff" : "#e9e9ee";
  return (
    <div style={{ opacity: a, transform: `translateY(${(1 - a) * 30}px) scale(${0.96 + a * 0.04})`, background: bg, color: "#111", borderRadius: 26, padding: "22px 26px",
      fontSize: 34, lineHeight: 1.32, fontWeight: 500, marginBottom: 18, maxWidth: "92%", boxShadow: "0 4px 14px rgba(0,0,0,0.12)" }}>{text}</div>
  );
};

const Phone: React.FC<{ p: ScamProps }> = ({ p }) => {
  const a = useIn(0);
  const call = p.kind === "call", ad = p.kind === "ad";
  const top = { sms: "Messages", whatsapp: "WhatsApp", call: "Incoming call", ad: "Feed", email: "Inbox", post: "Group post" }[p.kind];
  return (
    <div style={{ position: "absolute", left: 230, top: 400, width: 620, height: 860, transform: `translateY(${(1 - a) * 80}px)`, opacity: a,
      background: "#0b0f19", borderRadius: 64, padding: 18, boxShadow: "0 40px 90px rgba(0,0,0,0.55)" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 48, overflow: "hidden", fontFamily: P.font,
        background: call ? "linear-gradient(180deg,#24324f,#101826)" : p.kind === "whatsapp" ? "#efe7dd" : "#f6f6f8", position: "relative" }}>
        {call ? (
          <div style={{ textAlign: "center", paddingTop: 110, color: "#fff" }}>
            <div style={{ width: 150, height: 150, borderRadius: "50%", background: "rgba(255,255,255,0.15)", margin: "0 auto 34px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 70 }}>📞</div>
            <div style={{ fontSize: 26, opacity: 0.7, letterSpacing: 2 }}>INCOMING CALL</div>
            <div style={{ fontSize: 44, fontWeight: 800, marginTop: 14, padding: "0 30px" }}>{p.from}</div>
            <div style={{ margin: "60px 34px 0", textAlign: "left" }}>{p.msgs.map((m, i) => <Bubble key={i} text={m} delay={14 + i * 22} kind={p.kind} />)}</div>
          </div>
        ) : (
          <>
            <div style={{ background: p.kind === "whatsapp" ? "#075e54" : "#ffffff", color: p.kind === "whatsapp" ? "#fff" : "#111", padding: "34px 30px 22px", borderBottom: "1px solid rgba(0,0,0,0.08)" }}>
              <div style={{ fontSize: 22, opacity: 0.6, letterSpacing: 1 }}>{top}</div>
              <div style={{ fontSize: 36, fontWeight: 800, marginTop: 4 }}>{p.from}</div>
            </div>
            <div style={{ padding: 30 }}>
              {ad ? (
                <div style={{ opacity: useIn(12), background: "#fff", borderRadius: 26, overflow: "hidden", boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
                  <div style={{ height: 300, background: "linear-gradient(135deg,#c0392b,#8e1b14)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 54, fontWeight: 900, textAlign: "center", padding: 30 }}>{p.msgs[0]}</div>
                  <div style={{ padding: "22px 26px", fontSize: 30, color: "#222", fontWeight: 600 }}>{p.msgs[1]}</div>
                </div>
              ) : p.msgs.map((m, i) => <Bubble key={i} text={m} delay={12 + i * 24} kind={p.kind} />)}
            </div>
          </>
        )}
        <div style={{ position: "absolute", top: 18, right: 22, background: "#e11d48", color: "#fff", fontWeight: 900, fontSize: 22, letterSpacing: 2, padding: "6px 14px", borderRadius: 8, transform: "rotate(4deg)" }}>EXAMPLE</div>
      </div>
    </div>
  );
};

const Card: React.FC<{ label: string; text: string; color?: string }> = ({ label, text, color = P.mint }) => {
  const a = useIn(0);
  return (
    <div style={{ position: "absolute", left: 60, right: 130, top: 560, opacity: a, transform: `translateY(${(1 - a) * 40}px)`, fontFamily: P.font }}>
      <div style={{ color, fontWeight: 900, fontSize: 40, letterSpacing: 3, marginBottom: 26 }}>{label}</div>
      <div style={{ color: "#fff", fontWeight: 900, fontSize: 84, lineHeight: 1.1 }}>{text}</div>
    </div>
  );
};

const Caption: React.FC<{ text: string }> = ({ text }) => {
  const a = useIn(6);
  return (
    <div style={{ position: "absolute", left: 60, right: 130, top: 1290, opacity: a, fontFamily: P.font, textAlign: "center" }}>
      <span style={{ background: "rgba(10,16,30,0.85)", color: P.mint, fontWeight: 800, fontSize: 40, lineHeight: 1.4, padding: "6px 16px", borderRadius: 12,
        boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{text}</span>
    </div>
  );
};

const Title: React.FC<{ p: ScamProps }> = ({ p }) => {
  const a = useIn(2), b = useIn(10);
  return (
    <AbsoluteFill style={{ fontFamily: P.font, color: "#fff" }}>
      <div style={{ position: "absolute", top: 400, left: 0, right: 0, textAlign: "center", color: P.mint, fontWeight: 800, fontSize: 36, letterSpacing: 1 }}>Christmas scams 2026</div>
      <div style={{ position: "absolute", top: 600, left: 60, right: 130, textAlign: "center", opacity: a, transform: `scale(${0.9 + a * 0.1})` }}>
        <div style={{ fontSize: 300, fontWeight: 900, lineHeight: 1, color: P.mint }}>{p.day}</div>
        <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: 4, opacity: 0.7, marginTop: 10 }}>DAY {WORDS[p.day - 1].toUpperCase()} OF TWELVE</div>
      </div>
      <div style={{ position: "absolute", top: 1080, left: 60, right: 130, textAlign: "center", opacity: b, transform: `translateY(${(1 - b) * 30}px)`, fontSize: 78, fontWeight: 900, lineHeight: 1.08 }}>{p.name}</div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ day: number }> = ({ day }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const words = ["Stop.", "Check.", "Call back."];
  return (
    <AbsoluteFill style={{ background: P.navy, fontFamily: P.font, color: "#fff", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <Snow />
      <div style={{ marginTop: -120 }}>
        {words.map((w, i) => {
          const a = spring({ frame: frame - i * 9, fps, config: { damping: 14 } });
          return <div key={w} style={{ fontSize: 120, fontWeight: 900, lineHeight: 1.08, opacity: a, transform: `translateY(${(1 - a) * 40}px)`, color: i === 2 ? P.mint : "#fff" }}>{w}</div>;
        })}
        <div style={{ marginTop: 56, fontSize: 32, fontWeight: 800, letterSpacing: 3, opacity: 0.75 }}>DAY {day} OF 12</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16, marginTop: 40, opacity: 0.85 }}>
          <Img src={staticFile(P.logo)} style={{ width: 60, height: 60, borderRadius: 14 }} />
          <div style={{ fontWeight: 800, fontSize: 30 }}>The AI Pound</div>
        </div>
      </div>
      <div style={{ position: "absolute", bottom: 500, left: 60, right: 130, fontSize: 24, color: "rgba(255,255,255,0.55)", fontWeight: 600 }}>
        Example messages are made up for this video. Scammed? Call your bank on 159 · reportfraud.police.uk
      </div>
    </AbsoluteFill>
  );
};

export const TwelveScams: React.FC<ScamProps> = (p) => {
  const { st, total } = scamTimeline(p.dur);
  const frame = useCurrentFrame();
  const phoneOut = interpolate(frame, [f(st[2]) - 6, f(st[2]) + 6], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 30%, ${P.navy2}, ${P.navy} 70%)` }}>
      <Snow />
      <Sequence durationInFrames={f(st[1])}><Title p={p} /></Sequence>
      <Sequence from={f(st[1])} durationInFrames={f(st[2] - st[1]) + 6}>
        <AbsoluteFill style={{ opacity: phoneOut }}><Phone p={p} /><Caption text={p.ai} /></AbsoluteFill>
      </Sequence>
      <Sequence from={f(st[2])} durationInFrames={f(st[3] - st[2])}><Card label="THE GIVEAWAY" text={p.sign} color="#fca5a5" /></Sequence>
      <Sequence from={f(st[3])} durationInFrames={f(st[4] - st[3])}><Card label="WHAT TO DO" text={p.action} /></Sequence>
      {frame < f(st[4]) ? <Header day={p.day} /> : null}
      <Sequence from={f(st[4])}><End day={p.day} /></Sequence>
      <Audio src={staticFile("pound/audio/music.mp3")} volume={(fr) => 0.08 * Math.min(1, fr / 15) * Math.min(1, (f(total) - fr) / 25)} />
      {p.dur.map((d, i) => <Sequence key={i} from={f(st[i])} durationInFrames={f(d + 0.3)}><Audio src={staticFile(`festive/scams/day${p.day}/vo${i + 1}.wav`)} /></Sequence>)}
    </AbsoluteFill>
  );
};
