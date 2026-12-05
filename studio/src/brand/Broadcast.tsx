import React from 'react';
import {Img, OffthreadVideo, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Word, cueFrame, ease} from '../lib/motion';

/** Commentary/broadcast frame: big story panel left, source picture right, breaking bar + ticker below. */
export const PANEL = {x: 80, y: 96, w: 1040, h: 585}; // 16:9, holds a scaled 1920x1080 scene
export const SIDE = {x: 1170, y: 186, w: 670, h: 377};
const ACCENT = '#3FA9FF';

export type MediaItem = {key: string; file: string; title?: string; author?: string; license?: string; source_url?: string};
export type MediaCue = {key: string; alt?: string[]; cue?: string; title: string; focus?: string; fit?: 'cover' | 'contain'; bg?: string};

/** Animated dark-blue studio backdrop: gradient, perspective grid, drifting HUD boxes, light sweep. */
export const StudioBg: React.FC = () => {
  const f = useCurrentFrame();
  const sweep = ((f * 6) % 2600) - 400;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: 'radial-gradient(ellipse at 50% 35%, #12407A 0%, #0A2550 45%, #05132E 100%)'}}>
      <svg width="1920" height="1080" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="fadeUp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={ACCENT} stopOpacity="0" />
            <stop offset="1" stopColor={ACCENT} stopOpacity="0.35" />
          </linearGradient>
        </defs>
        {/* floor grid */}
        {Array.from({length: 26}).map((_, i) => (
          <line key={'v' + i} x1={960 + (i - 13) * 40} y1={700} x2={960 + (i - 13) * 260} y2={1080} stroke="url(#fadeUp)" strokeWidth="1.5" />
        ))}
        {Array.from({length: 8}).map((_, i) => {
          const y = 700 + Math.pow((i + ((f / 40) % 1)) / 8, 2) * 380;
          return <line key={'h' + i} x1="0" x2="1920" y1={y} y2={y} stroke={ACCENT} strokeOpacity={0.12 + i * 0.02} strokeWidth="1.5" />;
        })}
        {/* HUD boxes */}
        {[[40, 60, 120, 70], [1700, 40, 160, 90], [1840, 300, 60, 120], [20, 380, 50, 160], [1250, 620, 90, 40], [700, 30, 70, 40]].map(([x, y, w, h], i) => (
          <rect key={i} x={x} y={y + Math.sin((f + i * 30) / 50) * 6} width={w} height={h} fill="none" stroke={ACCENT} strokeOpacity={0.18 + 0.1 * Math.sin((f + i * 17) / 20)} strokeWidth="2" />
        ))}
        {Array.from({length: 40}).map((_, i) => (
          <circle key={'d' + i} cx={(i * 211) % 1920} cy={(i * 137) % 680} r={1.6} fill={ACCENT} opacity={0.2 + 0.2 * Math.sin((f + i * 13) / 15)} />
        ))}
      </svg>
      <div style={{position: 'absolute', top: 0, bottom: 0, left: sweep, width: 260, background: 'linear-gradient(90deg, rgba(63,169,255,0), rgba(63,169,255,.07), rgba(63,169,255,0))', transform: 'skewX(-20deg)'}} />
    </div>
  );
};

/** Framed panel with a thin glowing border. */
export const Frame: React.FC<{x: number; y: number; w: number; h: number; children: React.ReactNode; inAt?: number}> = ({x, y, w, h, children, inAt = 0}) => {
  const f = useCurrentFrame();
  const o = ease(f, inAt, inAt + 12, 0, 1);
  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: o, transform: `scale(${0.97 + 0.03 * o})`}}>
      <div style={{position: 'absolute', inset: -8, border: `2px solid rgba(63,169,255,.55)`, boxShadow: '0 0 30px rgba(63,169,255,.25)'}} />
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#000', border: '3px solid rgba(255,255,255,.85)'}}>{children}</div>
    </div>
  );
};

/** Plays one scene (designed at 1920x1080) scaled into the main panel. */
export const PanelScene: React.FC<{children: React.ReactNode}> = ({children}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, transform: `scale(${PANEL.w / 1920})`, transformOrigin: '0 0'}}>{children}</div>
);

const isVideo = (f: string) => /\.(mp4|webm|mov)$/i.test(f);

/** Right-hand source window: licensed photo/footage with slow push, source tag, and a title strip. */
export const SourceWindow: React.FC<{cues: MediaCue[]; media: Record<string, MediaItem>; words: Word[]; dir: string; dur: number}> = ({cues, media, words, dir, dur}) => {
  const f = useCurrentFrame();
  const items = cues
    .map((c) => ({...c, key: [c.key, ...(c.alt || [])].find((k) => media[k]) || ''}))
    .filter((c) => c.key);
  if (!items.length) return null;
  const starts = items.map((c, i) => (i === 0 ? 0 : cueFrame(words, c.cue, Math.round((dur * i) / items.length)) - 6));
  const cur = starts.reduce((a, t, i) => (f >= t ? i : a), 0);
  const c = items[cur];
  const m = media[c.key];
  const credit = [m.author, m.license].filter(Boolean).join(' · ');
  const titleIn = ease(f, starts[cur] + 4, starts[cur] + 14, 0, 1);
  return (
    <>
      <Frame x={SIDE.x} y={SIDE.y} w={SIDE.w} h={SIDE.h} inAt={2}>
        {items.map((it, i) => {
          if (i < cur - 1 || i > cur) return null;
          const t0 = starts[i];
          const local = f - t0;
          const o = i === cur ? ease(f, t0, t0 + 10, 0, 1) : 1;
          const s = interpolate(local, [0, 10, 200], [1.18, 1.08, 1.28], {extrapolateRight: 'clamp'}); // punch in, then a steady push
          const mi = media[it.key];
          const src = staticFile(`${dir}/media/${mi.file}`);
          const style: React.CSSProperties = {position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: it.fit || 'cover', objectPosition: it.focus || '50% 30%', transform: `scale(${s})`, opacity: o, background: it.bg || '#000', padding: it.fit === 'contain' ? 40 : 0, boxSizing: 'border-box'};
          return isVideo(mi.file) ? <OffthreadVideo key={i} src={src} muted style={style} /> : <Img key={i} src={src} style={style} />;
        })}
        <div style={{position: 'absolute', right: 10, top: 10, background: 'rgba(0,0,0,.72)', color: C.white, fontFamily: F.body, fontWeight: 600, fontSize: 17, padding: '5px 10px', maxWidth: 520, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>
          Source: Wikimedia Commons{credit ? ' · ' + credit : ''}
        </div>
      </Frame>
      <div style={{position: 'absolute', left: SIDE.x - 8, top: SIDE.y + SIDE.h + 16, width: SIDE.w + 16, height: 78, border: '2px solid rgba(63,169,255,.55)', background: 'rgba(5,19,46,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: F.head, fontSize: 46, color: C.white, letterSpacing: 1.5, opacity: titleIn, transform: `translateY(${(1 - titleIn) * 10}px)`, whiteSpace: 'nowrap'}}>{c.title}</div>
      </div>
    </>
  );
};

/** Breaking bar (per-beat headline) + scrolling ticker. */
export const LowerBar: React.FC<{headline: React.ReactNode; ticker: string}> = ({headline, ticker}) => {
  const f = useCurrentFrame();
  const shift = -(f * 3) % (ticker.length * 16);
  return (
    <div style={{position: 'absolute', left: 80, right: 80, top: 760}}>
      <div style={{display: 'flex', height: 96, boxShadow: '0 8px 20px rgba(0,0,0,.45)'}}>
        <div style={{background: C.red, color: C.white, fontFamily: F.head, fontSize: 40, lineHeight: 1, width: 230, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>BREAKING<br />NEWS</div>
        <div style={{flex: 1, background: C.white, display: 'flex', alignItems: 'center', padding: '0 28px', overflow: 'hidden'}}>
          <div style={{fontFamily: F.head, fontSize: 56, color: '#0A0F1C', whiteSpace: 'nowrap', letterSpacing: 0.5}}>{headline}</div>
        </div>
      </div>
      <div style={{height: 64, background: '#05070D', overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
        <div style={{whiteSpace: 'nowrap', transform: `translateX(${shift}px)`, color: C.white, fontFamily: F.head, fontSize: 36, letterSpacing: 1}}>
          {(ticker.replace(/•/g, '•••')).repeat(4)}
        </div>
      </div>
    </div>
  );
};

/** HUGA NEWS logo for the broadcast frame (top-right, above the source window). */
export const BroadcastBug: React.FC = () => (
  <div style={{position: 'absolute', left: SIDE.x - 8, top: 92, display: 'flex', alignItems: 'stretch', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.4))'}}>
    <div style={{background: C.white, color: C.navy, fontFamily: F.head, fontSize: 48, lineHeight: 1, padding: '8px 14px 4px'}}>HUGA</div>
    <div style={{display: 'flex', flexDirection: 'column'}}>
      <div style={{background: C.red, color: C.white, fontFamily: F.head, fontSize: 24, padding: '2px 10px', lineHeight: 1.1}}>NEWS</div>
      <div style={{background: C.navy, color: C.white, fontFamily: F.head, fontSize: 24, padding: '2px 10px', lineHeight: 1.1, borderTop: `2px solid ${C.white}`}}>USA</div>
    </div>
    <div style={{marginLeft: 16, alignSelf: 'center', fontFamily: F.head, fontSize: 30, color: ACCENT, letterSpacing: 3}}>NEWS ANALYSIS</div>
  </div>
);

/** Real hearing moment with its own sound, shown wide across both panels, quote on the breaking bar. */
export const Soundbite: React.FC<{src: string; speaker: string; tag?: string}> = ({src, speaker, tag}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 8, 300], [1.12, 1.03, 1.12], {extrapolateRight: 'clamp'});
  const tagIn = ease(f, 4, 14, 0, 1);
  return (
    <Frame x={PANEL.x} y={PANEL.y} w={SIDE.x + SIDE.w - PANEL.x} h={PANEL.h} inAt={-12}>
      <OffthreadVideo src={src} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 35%', transform: `scale(${s})`}} />
      <div style={{position: 'absolute', left: 24, top: 22, display: 'flex', gap: 10, opacity: tagIn}}>
        <div style={{background: C.red, color: C.white, fontFamily: F.head, fontSize: 30, padding: '4px 14px', letterSpacing: 2}}>{tag || 'SENATE HEARING · DEC 3'}</div>
      </div>
      <div style={{position: 'absolute', left: 24, bottom: 22, opacity: tagIn, transform: `translateX(${(1 - tagIn) * -30}px)`, background: 'rgba(5,19,46,.85)', borderLeft: `6px solid ${C.gold}`, padding: '8px 18px', fontFamily: F.head, fontSize: 40, color: C.white, letterSpacing: 1}}>
        {speaker}
      </div>
      <div style={{position: 'absolute', right: 14, top: 18, background: 'rgba(0,0,0,.72)', color: C.white, fontFamily: F.body, fontWeight: 600, fontSize: 17, padding: '5px 10px'}}>Source: U.S. Senate Banking Committee video · Public domain</div>
    </Frame>
  );
};
