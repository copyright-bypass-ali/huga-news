import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {Word, ease, pop} from '../lib/motion';
import {PaperPiece} from '../lib/paper';

export type SceneProps = {dur: number; words: Word[]; props: any; fps: number};

/** Top-centre section label on a torn red paper strip. */
export const Kicker: React.FC<{text: string; at?: number; color?: string}> = ({text, at = 4, color = C.red}) => {
  const f = useCurrentFrame();
  const s = pop(f, at);
  return (
    <div style={{position: 'absolute', top: 150, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
      <div style={{position: 'relative', transform: `scale(${s}) rotate(-1.5deg)`}}>
        <PaperPiece seed={'kick' + text} color={color} style={{position: 'relative', padding: 0}} jag={2}>
          <div style={{fontFamily: F.head, color: C.white, fontSize: 54, letterSpacing: 3, padding: '10px 40px 6px'}}>{text}</div>
        </PaperPiece>
      </div>
    </div>
  );
};

/** Rubber-stamp slam (scale-in from big + slight shake). */
export const Stamp: React.FC<{text: string; at: number; color?: string; style?: React.CSSProperties; size?: number; rot?: number}> = ({text, at, color = C.red, style, size = 90, rot = -8}) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  const t = f - at;
  const s = ease(t, 0, 7, 2.4, 1);
  const o = ease(t, 0, 4, 0, 0.95);
  const shake = t < 10 ? Math.sin(t * 2.5) * (10 - t) * 0.6 : 0;
  return (
    <div style={{position: 'absolute', transform: `translate(${shake}px,0) rotate(${rot}deg) scale(${s})`, opacity: o, ...style}}>
      <div style={{border: `8px solid ${color}`, color, fontFamily: F.head, fontSize: size, padding: '6px 28px 0', letterSpacing: 4, borderRadius: 8, mixBlendMode: 'multiply', whiteSpace: 'nowrap'}}>
        {text}
      </div>
    </div>
  );
};

/** Gold marker highlight that sweeps across its children, line by line. */
export const Highlight: React.FC<{at: number; dur?: number; children: React.ReactNode; color?: string}> = ({at, dur = 14, children, color = C.gold}) => {
  const f = useCurrentFrame();
  const w = ease(f, at, at + dur, 0, 100);
  return (
    <span style={{backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat', backgroundSize: `${w}% 70%`, backgroundPosition: '0 70%', WebkitBoxDecorationBreak: 'clone', boxDecorationBreak: 'clone', padding: '0 6px'} as React.CSSProperties}>
      {children}
    </span>
  );
};

/** Paper person silhouette (head + shoulders). */
export const Person: React.FC<{color: string; size?: number}> = ({color, size = 90}) => (
  <svg width={size} height={size * 1.4} viewBox="0 0 100 140" style={{filter: 'drop-shadow(3px 5px 3px rgba(0,0,0,.35))'}}>
    <circle cx="50" cy="34" r="24" fill={color} />
    <path d="M8 140 C8 92 26 70 50 70 C74 70 92 92 92 140 Z" fill={color} />
  </svg>
);
