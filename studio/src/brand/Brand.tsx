import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Word} from '../lib/motion';
import {ease} from '../lib/motion';

/** HUGA NEWS USA corner bug. */
export const Bug: React.FC = () => {
  const f = useCurrentFrame();
  const x = ease(f, 0, 18, -320, 0);
  return (
    <div style={{position: 'absolute', left: 48, top: 40, transform: `translateX(${x}px)`, display: 'flex', alignItems: 'stretch', filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.35))'}}>
      <div style={{background: C.white, color: C.navy, fontFamily: F.head, fontSize: 52, lineHeight: 1, padding: '8px 16px 6px', letterSpacing: 1}}>HUGA</div>
      <div style={{display: 'flex', flexDirection: 'column'}}>
        <div style={{background: C.red, color: C.white, fontFamily: F.head, fontSize: 26, padding: '3px 12px', lineHeight: 1.1}}>NEWS</div>
        <div style={{background: C.navy, color: C.white, fontFamily: F.head, fontSize: 26, padding: '3px 12px', lineHeight: 1.1, borderTop: `2px solid ${C.white}`}}>USA</div>
      </div>
    </div>
  );
};

/** Bottom ticker: red BREAKING tag + scrolling navy band. */
export const Ticker: React.FC<{text: string}> = ({text}) => {
  const f = useCurrentFrame();
  const y = ease(f, 6, 24, 120, 0);
  const shift = -(f * 3.2) % (text.length * 17.5);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 74, transform: `translateY(${y}px)`, display: 'flex', boxShadow: '0 -6px 18px rgba(0,0,0,.35)'}}>
      <div style={{background: C.red, color: C.white, fontFamily: F.head, fontSize: 38, padding: '0 28px', display: 'flex', alignItems: 'center', zIndex: 2, letterSpacing: 2}}>
        BREAKING
      </div>
      <div style={{flex: 1, background: C.navyDeep, overflow: 'hidden', display: 'flex', alignItems: 'center', borderTop: `4px solid ${C.white}`}}>
        <div style={{whiteSpace: 'nowrap', transform: `translateX(${shift}px)`, color: C.white, fontFamily: F.body, fontWeight: 700, fontSize: 30, textTransform: 'uppercase', letterSpacing: 0.5}}>
          {text.repeat(4)}
        </div>
      </div>
    </div>
  );
};

/** Source credit chip, shown per beat above the ticker. */
export const SourceTag: React.FC<{label: string | null}> = ({label}) => {
  const f = useCurrentFrame();
  if (!label) return null;
  const o = interpolate(f, [8, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', right: 48, bottom: 96, opacity: o, background: 'rgba(6,18,42,.82)', color: C.white, fontFamily: F.body, fontSize: 20, fontWeight: 600, padding: '6px 14px', borderLeft: `5px solid ${C.gold}`, letterSpacing: 0.3}}>
      SOURCE: {label}
    </div>
  );
};

/** Word-synced captions: shows the current phrase, highlights the spoken word in gold. */
export const Captions: React.FC<{words: Word[]; fps: number}> = ({words, fps}) => {
  const f = useCurrentFrame();
  const t = f / fps;
  // group into phrases of up to 6 words, breaking on punctuation
  const groups: Word[][] = [];
  let cur: Word[] = [];
  words.forEach((w) => {
    cur.push(w);
    if (cur.length >= 6 || /[.,?!;:]$/.test(w.word)) {
      groups.push(cur);
      cur = [];
    }
  });
  if (cur.length) groups.push(cur);
  const g = groups.find((gr) => t >= gr[0].start - 0.05 && t <= gr[gr.length - 1].end + 0.25);
  if (!g) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 150, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: 'rgba(6,18,42,.78)', padding: '10px 26px', borderRadius: 6, maxWidth: 1400, textAlign: 'center'}}>
        {g.map((w, i) => {
          const on = t >= w.start - 0.02;
          const now = t >= w.start && t <= w.end + 0.05;
          return (
            <span key={i} style={{fontFamily: F.body, fontWeight: 800, fontSize: 40, color: now ? C.gold : on ? C.white : 'rgba(255,255,255,.45)', marginRight: 12}}>
              {w.word.replace(/^[^\w$%−-]+/, '')}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Paper-strip wipe between scenes: red, white, navy strips sweep across. */
export const Wipe: React.FC<{dur: number}> = ({dur}) => {
  const f = useCurrentFrame();
  const strips = [C.red, C.white, C.navy];
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden'}}>
      {strips.map((c, i) => {
        const x = interpolate(f, [i * 2, dur + i * 2], [-130, 130], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <div key={i} style={{position: 'absolute', top: -200, bottom: -200, left: `${x}%`, width: '110%', background: c, transform: 'skewX(-14deg)', boxShadow: '0 0 30px rgba(0,0,0,.4)'}} />
        );
      })}
    </div>
  );
};

/** Slow camera push with parallax: children read depth via CSS var. */
export const Camera: React.FC<{dur: number; children: React.ReactNode; from?: number; to?: number; drift?: number}> = ({dur, children, from = 1, to = 1.07, drift = 20}) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, dur], [from, to]);
  const x = interpolate(f, [0, dur], [drift, -drift]);
  return <div style={{position: 'absolute', inset: 0, transform: `scale(${s}) translateX(${x}px)`, transformOrigin: '50% 45%'}}>{children}</div>;
};

/** Parallax layer: moves opposite to camera drift by depth (0 = far, 1 = near). */
export const Layer: React.FC<{depth: number; dur: number; children: React.ReactNode}> = ({depth, dur, children}) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [0, dur], [depth * 30, -depth * 30]);
  const s = interpolate(f, [0, dur], [1, 1 + depth * 0.04]);
  return <div style={{position: 'absolute', inset: 0, transform: `translateX(${x}px) scale(${s})`}}>{children}</div>;
};
