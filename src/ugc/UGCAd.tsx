import React from "react";
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { P } from "../pound/theme";

// UGC ad template for Linda's scripted UGC lane (videos/ugc-*). Clips: public/ugc/<ad>/<short>-S<n>.mp4
export type UGCProps = {
  ad: string; short: string; search: string; hook: string; mids: string[]; end: string;
  vo: number[]; shots: string[]; have: string[];
  badge?: string; notes?: string[]; endSub?: string; // optional: corner label, small source line per segment (hook, mid1, mid2), line under the end card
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

const Clip: React.FC<{ p: UGCProps; shot: string }> = ({ p, shot }) => {
  const frame = useCurrentFrame();
  const ok = p.have.includes(shot);
  const z = 1.04 + frame * 0.0012;
  return ok ? (
    <AbsoluteFill><OffthreadVideo src={staticFile(`ugc/${p.ad}/${p.short}-${shot}.mp4`)} muted style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})` }} /></AbsoluteFill>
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
  const lowerThird = (text: string) => (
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
