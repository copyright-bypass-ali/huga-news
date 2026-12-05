import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {count, ease, pop, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {Kicker, SceneProps, Stamp} from './common';

export const Rate: React.FC<SceneProps> = ({dur, words, props}) => {
  const f = useCurrentFrame();
  const tTwist = wordFrame(words, /twist/, 10);
  const tFell = wordFrame(words, /fell/, 40);
  const v = count(f, props.from, props.to, tFell, 20);
  const ang = interpolate(v, [3, 5], [-70, 70]);
  const gIn = pop(f, 2);
  return (
    <Camera dur={dur} from={1.04} to={1.12}>
      <PaperBackdrop tone="navy" />
      <Kicker text="UNEMPLOYMENT RATE" />
      <Layer depth={0.5} dur={dur}>
        <div style={{position: 'absolute', left: 560, top: 300, width: 800, height: 520, transform: `scale(${gIn})`}}>
          <PaperPiece seed="gauge" style={{inset: 0}} jag={0.8}>
            <svg viewBox="0 0 800 520" width="800" height="520">
              <path d="M120 440 A280 280 0 0 1 680 440" fill="none" stroke="#D8CDB4" strokeWidth="60" />
              <path d="M120 440 A280 280 0 0 1 400 160" fill="none" stroke={C.navy} strokeWidth="60" opacity="0.85" />
              <path d="M400 160 A280 280 0 0 1 680 440" fill="none" stroke={C.red} strokeWidth="60" opacity="0.85" />
              <text x="110" y="500" fontFamily="Anton" fontSize="34" fill={C.ink}>3%</text>
              <text x="650" y="500" fontFamily="Anton" fontSize="34" fill={C.ink}>5%</text>
              <g transform={`rotate(${ang} 400 440)`}>
                <path d="M390 440 L400 350 L410 440 Z" fill={C.ink} />
              </g>
              <circle cx="400" cy="440" r="22" fill={C.ink} />
            </svg>
          </PaperPiece>
          <div style={{position: 'absolute', left: 0, right: 0, top: 175, textAlign: 'center', fontFamily: F.head, fontSize: 140, color: C.navy}}>{v.toFixed(1)}%</div>
        </div>
      </Layer>
      <Layer depth={1} dur={dur}>
        <Stamp text="THE TWIST" at={tTwist} style={{left: 110, top: 250}} color={C.gold} size={86} rot={-10} />
        {f > tFell + 18 && (
          <div style={{position: 'absolute', left: 1430, top: 470, fontFamily: F.head, fontSize: 64, color: C.white, opacity: ease(f, tFell + 18, tFell + 28, 0, 1)}}>
            ▼ FROM {props.from.toFixed(1)}%
          </div>
        )}
      </Layer>
    </Camera>
  );
};
