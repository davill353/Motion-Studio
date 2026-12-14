import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P } from "../pound/theme";

// UGC ad template for Linda's scripted UGC lane (videos/ugc-*). Clips: public/ugc/<ad>/<short>-S<n>.mp4
export type UGCProps = {
  ad: string; short: string; search: string; hook: string; mids: string[]; end: string;
  vo: number[]; shots: string[]; have: string[];
  badge?: string; notes?: string[]; endSub?: string;
  cards?: Record<string, string[]>;   // shot name -> cards stacked one by one across that shot (built in the edit, no clip)
  screens?: Record<string, "inbox" | "sheet" | "voucher">; // shot name -> built demo screen with sample data
  demo?: string[];                     // shots that carry the DEMO · SAMPLE DATA label // optional: corner label, small source line per segment (hook, mid1, mid2), line under the end card
};
export const ugcDefaults: UGCProps = { ad: "ugc-december-diary", short: "december-diary", search: "AI UGC ads for salons", hook: "December is the worst month to miss a call.",
  mids: ["Full diary. Three phones ringing.", "Fewer calls missed, not more hours."], end: "Message us to get yours.", vo: [2.6, 10.8, 5.4, 2.2], shots: ["S1", "S2", "S3"], have: [] };
const FPS = 30, s = (x: number) => Math.round(x * FPS), GAP = 0.35, LEAD = 0.4, TAIL = 1.4;
export const ugcTimeline = (vo: number[]) => {
  const starts: number[] = []; let t = LEAD;
  vo.forEach((d) => { starts.push(t); t += d + GAP; });
  return { starts, total: starts[3] + vo[3] + TAIL };
};
export const ugcSeconds = (p: UGCProps) => ugcTimeline(p.vo).total;

export const DemoTag: React.FC = () => (
  <div style={{ position: "absolute", top: 330, left: 60, background: "#16233B", color: "#6EE7A8", fontFamily: P.font, fontWeight: 900, fontSize: 26, letterSpacing: 2,
    padding: "8px 16px", borderRadius: 10, border: "2px solid #6EE7A8" }}>DEMO · SAMPLE DATA</div>
);
const Cards: React.FC<{ items: string[]; len: number }> = ({ items, len }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, #1b2a46, #16233B 70%)", justifyContent: "center", padding: "0 130px 0 60px" }}>
      {items.map((t, i) => {
        const a = spring({ frame: frame - Math.round((len * fps * i) / items.length), fps, config: { damping: 16 } });
        const m = t.match(/^(\d+)\.\s*(.*)$/);
        return (
          <div key={i} style={{ opacity: a, transform: `translateY(${(1 - a) * 40}px)`, background: "#1f2f4f", borderRadius: 26, padding: "34px 36px", marginBottom: 28,
            display: "flex", alignItems: "center", gap: 28, fontFamily: P.font, boxShadow: "0 16px 40px rgba(0,0,0,0.35)", border: "1px solid rgba(110,231,168,0.25)" }}>
            {m ? <div style={{ fontSize: 92, fontWeight: 900, color: "#6EE7A8", minWidth: 70 }}>{m[1]}</div> : null}
            <div style={{ fontSize: 58, fontWeight: 900, color: m ? "#fff" : "#6EE7A8", lineHeight: 1.12 }}>{m ? m[2] : t}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
export const Screen: React.FC<{ kind: "inbox" | "sheet" | "voucher" }> = ({ kind }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const ap = (d: number) => spring({ frame: frame - d, fps, config: { damping: 18 } });
  const box: React.CSSProperties = { position: "absolute", left: 70, right: 70, top: 410, transform: "scale(0.86)", transformOrigin: "top center", background: "#fff", borderRadius: 28, overflow: "hidden", fontFamily: P.font, color: "#1d2733", boxShadow: "0 30px 70px rgba(0,0,0,0.5)" };
  const bar = (t: string) => <div style={{ background: "#1f3a5f", color: "#fff", padding: "26px 30px", fontSize: 34, fontWeight: 800 }}>{t}</div>;
  let body: React.ReactNode = null;
  if (kind === "inbox") {
    const msgs = [["Sam (sample)", "Are you open between Christmas and New Year?"], ["Priya (sample)", "Do you sell gift vouchers?"], ["Jo (sample)", "Can I get in before Christmas?"], ["Chris (sample)", "Question about my skin reaction"]];
    body = (<div style={{ padding: 26 }}>
      {msgs.map(([n, q], i) => { const a = ap(8 + i * 22), clin = i === 3;
        return (<div key={i} style={{ opacity: a, transform: `translateX(${(1 - a) * 40}px)`, borderBottom: "1px solid #e3e8ee", padding: "18px 4px" }}>
          <div style={{ fontSize: 26, color: "#5b6775", fontWeight: 700 }}>{n}</div>
          <div style={{ fontSize: 32, fontWeight: 600, margin: "4px 0 10px" }}>{q}</div>
          <div style={{ display: "inline-block", fontSize: 24, fontWeight: 800, padding: "6px 14px", borderRadius: 20, background: clin ? "#fff1e6" : "#e6f6ef", color: clin ? "#b54708" : "#12805c" }}>
            {clin ? "→ Sent to the clinic team" : "✓ Answered automatically"}</div></div>); })}
    </div>);
  } else if (kind === "sheet") {
    const rows = [["Missed call", "07700 900123", "Called back ✓"], ["Voucher request", "Web form", "Sent ✓"], ["“Did I pay?”", "WhatsApp", "Receipt sent ✓"], ["New enquiry", "Email", "Replied ✓"]];
    body = (<div style={{ padding: 22 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr", fontSize: 24, fontWeight: 800, color: "#5b6775", padding: "8px 10px", borderBottom: "2px solid #dde3ea" }}><div>Queue</div><div>From</div><div>Status</div></div>
      {rows.map((r, i) => { const a = ap(10 + i * 24);
        return (<div key={i} style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr 1fr", fontSize: 28, padding: "20px 10px", borderBottom: "1px solid #eef1f4", background: a > 0.5 && a < 0.98 ? "#e6f6ef" : "#fff", opacity: Math.max(0.15, a) }}>
          <div style={{ fontWeight: 700 }}>{r[0]}</div><div>{r[1]}</div><div style={{ color: "#12805c", fontWeight: 800 }}>{a > 0.6 ? r[2] : "…"}</div></div>); })}
    </div>);
  } else {
    const a1 = ap(6), a2 = ap(70);
    body = (<div style={{ padding: 30 }}>
      <div style={{ opacity: a1 }}>
        {[["Name", "Alex (sample)"], ["Voucher for", "Gift voucher"], ["Send to", "alex@example.com"]].map(([k, v]) => (
          <div key={k} style={{ marginBottom: 18 }}><div style={{ fontSize: 24, fontWeight: 700, color: "#5b6775" }}>{k}</div>
            <div style={{ border: "2px solid #c7d0da", borderRadius: 12, padding: "14px 16px", fontSize: 30 }}>{v}</div></div>))}
        <div style={{ background: "#12805c", color: "#fff", textAlign: "center", padding: "18px", borderRadius: 12, fontSize: 32, fontWeight: 800 }}>Buy voucher</div>
      </div>
      <div style={{ opacity: a2, transform: `translateY(${(1 - a2) * 30}px)`, marginTop: 26, background: "#e6f6ef", borderRadius: 16, padding: "20px 22px" }}>
        <div style={{ fontSize: 26, fontWeight: 800, color: "#12805c" }}>✓ Confirmation email sent automatically</div>
        <div style={{ fontSize: 26, marginTop: 6 }}>“Thanks Alex, your voucher is attached. Happy Christmas!”</div>
      </div>
    </div>);
  }
  return (<AbsoluteFill style={{ background: "radial-gradient(circle at 50% 30%, #1b2a46, #16233B 70%)" }}>
    <div style={box}>{bar(kind === "inbox" ? "Inbox · auto reply on" : kind === "sheet" ? "January queues" : "Gift voucher form")}{body}</div></AbsoluteFill>);
};

const Clip: React.FC<{ p: UGCProps; shot: string }> = ({ p, shot }) => {
  const frame = useCurrentFrame(); const { fps, durationInFrames } = useVideoConfig();
  if (p.cards?.[shot]) return <Cards items={p.cards[shot]} len={durationInFrames / fps} />;
  if (p.screens?.[shot]) return <><Screen kind={p.screens[shot]} /><DemoTag /></>;
  const ok = p.have.includes(shot);
  const z = 1.04 + frame * 0.0012;
  const tag = p.demo?.includes(shot) ? <DemoTag /> : null;
  return ok ? (
    <AbsoluteFill><OffthreadVideo src={staticFile(`ugc/${p.ad}/${p.short}-${shot}.mp4`)} muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} />{tag}</AbsoluteFill>
  ) : (
    <AbsoluteFill style={{ background: "linear-gradient(160deg, #1b2a46, #0e1626)", alignItems: "center", justifyContent: "center", color: "rgba(255,255,255,0.35)", fontFamily: P.font, fontSize: 48, fontWeight: 800 }}>
      clip {p.short}-{shot}.mp4
    </AbsoluteFill>
  );
};

const Fade: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  return <div style={{ opacity: o, transform: `translateY(${(1 - o) * 16}px)`, ...style }}>{children}</div>;
};

const End: React.FC<{ text: string; sub?: string }> = ({ text, sub }) => {
  const frame = useCurrentFrame(); const { fps } = useVideoConfig();
  const w = spring({ frame: frame - 4, fps, config: { damping: 18 } });
  const a = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#16233B", opacity: a, alignItems: "center", justifyContent: "center", fontFamily: P.font, color: "#fff", textAlign: "center", padding: "0 90px" }}>
      <div style={{ width: 300 * w, height: 8, background: "#6EE7A8", borderRadius: 4, marginBottom: 46 }} />
      <div style={{ fontWeight: 900, fontSize: 82, lineHeight: 1.1 }}>{text}</div>
      {sub ? <div style={{ fontWeight: 600, fontSize: 40, lineHeight: 1.3, marginTop: 34, color: "rgba(255,255,255,0.75)" }}>{sub}</div> : null}
      <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 70, opacity: 0.85 }}>
        <Img src={staticFile(P.logo)} style={{ width: 70, height: 70, borderRadius: 16 }} />
        <div style={{ fontWeight: 800, fontSize: 32 }}>Made by The AI Pound</div>
      </div>
    </AbsoluteFill>
  );
};

export const UGCAd: React.FC<UGCProps> = (p) => {
  const { starts, total } = ugcTimeline(p.vo);
  const seg1Shots = p.shots.slice(1, -1); // middle shots share the first mid segment (3 shots: S2; 4: S2,S3; 5: S2,S3,S4)
  const seg2Shot = p.shots[p.shots.length - 1];
  const seg1Len = starts[2] - starts[1];
  const lowerThird = (text: string) => !text ? null : (
    <Fade style={{ position: "absolute", left: 60, right: 140, top: 1130 }}>
      <span style={{ display: "inline", background: "rgba(10,16,30,0.78)", color: "#6EE7A8", fontFamily: P.font, fontWeight: 900, fontSize: 62, lineHeight: 1.35,
        padding: "6px 18px", borderRadius: 12, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>{text}</span>
    </Fade>
  );
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {/* footage */}
      <Sequence durationInFrames={s(starts[1])}><Clip p={p} shot="S1" /></Sequence>
      {seg1Shots.map((sh, i) => (
        <Sequence key={sh} from={s(starts[1] + (seg1Len * i) / seg1Shots.length)} durationInFrames={s(seg1Len / seg1Shots.length) + 1}><Clip p={p} shot={sh} /></Sequence>
      ))}
      <Sequence from={s(starts[2])} durationInFrames={s(starts[3] - starts[2])}><Clip p={p} shot={seg2Shot} /></Sequence>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, transparent 22%, transparent 55%, rgba(0,0,0,0.45) 100%)" }} />
      {/* text */}
      <Sequence durationInFrames={s(starts[1])}>
        <div style={{ position: "absolute", top: 230, left: 0, right: 0, textAlign: "center", fontFamily: P.font, fontWeight: 800, fontSize: 36, color: "#6EE7A8", letterSpacing: 1,
          textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{p.search}</div>
        <Fade style={{ position: "absolute", top: 760, left: 70, right: 70, display: "flex", justifyContent: "center" }}>
          <div style={{ background: "#16233B", color: "#fff", fontFamily: P.font, fontWeight: 900, fontSize: 70, lineHeight: 1.12, textAlign: "center", padding: "30px 36px", borderRadius: 26,
            boxShadow: "0 20px 50px rgba(0,0,0,0.45)" }}>{p.hook}</div>
        </Fade>
      </Sequence>
      <Sequence from={s(starts[1])} durationInFrames={s(starts[2] - starts[1])}>{lowerThird(p.mids[0])}</Sequence>
      <Sequence from={s(starts[2])} durationInFrames={s(starts[3] - starts[2])}>{lowerThird(p.mids[1])}</Sequence>
      <Sequence from={s(starts[3])}><End text={p.end} sub={p.endSub} /></Sequence>
      {(p.notes || []).map((n, i) => n ? (
        <Sequence key={`n${i}`} from={s(i === 0 ? 0 : starts[i])} durationInFrames={s(starts[i + 1] - (i === 0 ? 0 : starts[i]))}>
          <Fade style={{ position: "absolute", left: 60, right: 140, top: i === 0 ? 1010 : 1420, fontFamily: P.font, fontWeight: 700, fontSize: 30, color: "rgba(255,255,255,0.85)", textShadow: "0 2px 8px rgba(0,0,0,0.9)", textAlign: i === 0 ? "center" : "left" }}>{n}</Fade>
        </Sequence>) : null)}
      {(p.badge ?? "EXAMPLE CREATIVE") ? <div style={{ position: "absolute", top: 160, right: 40, fontFamily: P.font, fontWeight: 800, fontSize: 22, letterSpacing: 2, color: "rgba(255,255,255,0.85)",
        background: "rgba(0,0,0,0.45)", padding: "6px 12px", borderRadius: 8 }}>{p.badge ?? "EXAMPLE CREATIVE"}</div> : null}
      {/* sound */}
      <Audio src={staticFile("pound/audio/music.mp3")} volume={(f) => 0.1 * Math.min(1, f / 15) * Math.min(1, (s(total) - f) / 25)} />
      {p.vo.map((_, i) => <Sequence key={i} from={s(starts[i])} durationInFrames={s(p.vo[i] + 0.3)}><Audio src={staticFile(`ugc/${p.ad}/vo${i + 1}.wav`)} /></Sequence>)}
    </AbsoluteFill>
  );
};
