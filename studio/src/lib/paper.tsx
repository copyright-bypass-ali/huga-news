import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {C} from '../theme';

/** Stop-motion "boil": a tiny random wobble that changes 8x per second, like hand-moved paper. */
export const useBoil = (seed: string, amount = 1) => {
  const f = useCurrentFrame();
  const step = Math.floor(f / 4);
  const r = (k: string) => (random(`${seed}-${k}-${step}`) - 0.5) * 2;
  return {
    rot: r('r') * 0.5 * amount,
    x: r('x') * 1.5 * amount,
    y: r('y') * 1.5 * amount,
  };
};

/** Irregular torn/cut edge as a CSS polygon. */
export const cutEdge = (seed: string, jag = 0.6, points = 14) => {
  const pts: string[] = [];
  const j = (k: string) => random(`${seed}${k}`) * jag;
  for (let i = 0; i <= points; i++) pts.push(`${(i / points) * 100}% ${j('t' + i)}%`);
  for (let i = 0; i <= points; i++) pts.push(`${100 - j('r' + i)}% ${(i / points) * 100}%`);
  for (let i = points; i >= 0; i--) pts.push(`${(i / points) * 100}% ${100 - j('b' + i)}%`);
  for (let i = points; i >= 0; i--) pts.push(`${j('l' + i)}% ${(i / points) * 100}%`);
  return `polygon(${pts.join(',')})`;
};

/** Global paper grain overlay (SVG turbulence), multiplied on top of everything. */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.18}) => (
  <svg style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'multiply', opacity, pointerEvents: 'none'}}>
    <filter id="grain">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" />
      <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.38  0 0 0 0 0.28  0 0 0 0.9 0" />
    </filter>
    <rect width="100%" height="100%" filter="url(#grain)" />
  </svg>
);

/** A cut piece of paper with a soft cast shadow and stop-motion wobble. */
export const PaperPiece: React.FC<{
  seed: string;
  color?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
  jag?: number;
  shadow?: number;
  boil?: number;
}> = ({seed, color = C.paper, style, children, jag = 0.6, shadow = 1, boil = 1}) => {
  const b = useBoil(seed, boil);
  return (
    <div
      style={{
        position: 'absolute',
        filter: `drop-shadow(${6 * shadow}px ${10 * shadow}px ${8 * shadow}px rgba(0,0,0,0.35))`,
        transform: `translate(${b.x}px, ${b.y}px) rotate(${b.rot}deg)`,
        ...style,
      }}
    >
      <div style={{width: '100%', height: '100%', background: color, clipPath: cutEdge(seed, jag), position: 'relative'}}>
        {children}
      </div>
    </div>
  );
};

/** Background: layered paper sheets in brand colours with a faint star pattern. */
export const PaperBackdrop: React.FC<{tone?: 'navy' | 'paper' | 'red'}> = ({tone = 'navy'}) => {
  const base = tone === 'navy' ? C.navy : tone === 'red' ? C.redDeep : C.paperDark;
  const star = tone === 'paper' ? 'rgba(11,30,63,0.06)' : 'rgba(255,255,255,0.05)';
  return (
    <div style={{position: 'absolute', inset: -80, background: base}}>
      <svg width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <defs>
          <pattern id={`stars-${tone}`} width="140" height="140" patternUnits="userSpaceOnUse">
            <path d="M70 52 l6 18 h19 l-15 11 6 18 -16 -11 -16 11 6 -18 -15 -11 h19z" fill={star} />
          </pattern>
          <radialGradient id={`vig-${tone}`} cx="50%" cy="45%" r="75%">
            <stop offset="55%" stopColor="rgba(0,0,0,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.45)" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill={`url(#stars-${tone})`} />
        <rect width="100%" height="100%" fill={`url(#vig-${tone})`} />
      </svg>
    </div>
  );
};
