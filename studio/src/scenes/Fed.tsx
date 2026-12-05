import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {ease, pop, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {SceneProps} from './common';

const Building: React.FC = () => (
  <svg viewBox="0 0 700 420" width="700" height="420">
    <rect x="40" y="380" width="620" height="30" fill={C.paperDark} />
    <rect x="70" y="350" width="560" height="30" fill={C.paper} />
    <rect x="110" y="110" width="480" height="40" fill={C.paper} />
    <polygon points="90,110 350,20 610,110" fill={C.paper} />
    {Array.from({length: 7}).map((_, i) => (
      <rect key={i} x={135 + i * 66} y="155" width="34" height="195" fill={C.paper} />
    ))}
    <text x="350" y="140" textAnchor="middle" fontFamily="Anton" fontSize="26" fill={C.navy} letterSpacing="6">FEDERAL RESERVE</text>
  </svg>
);

export const Fed: React.FC<SceneProps> = ({dur, words, props}) => {
  const f = useCurrentFrame();
  const tWarn = wordFrame(words, /warning/, 10);
  const tSmall = wordFrame(words, /smaller/, 40);
  const tFed = wordFrame(words, /federal/, 90);
  const tHike = wordFrame(words, /hike/, tFed + 40);
  const camTo = f > tFed ? 1.15 : 1.05;
  const arrow = ease(f, tHike - 6, tHike + 14, 0, 1);
  return (
    <Camera dur={dur} from={1} to={camTo} drift={10}>
      <PaperBackdrop tone="navy" />
      <Layer depth={0.3} dur={dur}>
        <div style={{position: 'absolute', left: 610, top: 330, transform: `translateY(${(1 - pop(f, tFed - 10, 30, 14)) * 700}px)`, filter: 'drop-shadow(10px 16px 10px rgba(0,0,0,.45))'}}>
          <Building />
        </div>
      </Layer>
      <Layer depth={0.9} dur={dur}>
        {[{t: tWarn, txt: 'WARNING SIGN?', col: C.red, x: 150, r: -4}, {t: tSmall, txt: 'SMALLER WORKFORCE?', col: C.white, x: 1080, r: 3}].map((q) =>
          f >= q.t ? (
            <PaperPiece key={q.txt} seed={q.txt} color={q.col} style={{left: q.x, top: 220, transform: `scale(${pop(f, q.t)}) rotate(${q.r}deg)`, opacity: f > tFed ? ease(f, tFed, tFed + 10, 1, 0.25) : 1}} jag={2}>
              <div style={{fontFamily: F.head, fontSize: 64, color: q.col === C.white ? C.navy : C.white, padding: '10px 32px 4px', letterSpacing: 2}}>{q.txt}</div>
            </PaperPiece>
          ) : null,
        )}
        {f >= tHike - 6 && (
          <div style={{position: 'absolute', left: 1420, top: 560 - arrow * 120, opacity: arrow}}>
            <svg width="170" height="230" viewBox="0 0 170 230" style={{filter: 'drop-shadow(6px 10px 6px rgba(0,0,0,.4))'}}>
              <polygon points="85,0 170,100 115,100 115,230 55,230 55,100 0,100" fill={C.red} />
            </svg>
            <div style={{fontFamily: F.head, fontSize: 58, color: C.white, marginTop: 10, whiteSpace: 'nowrap', marginLeft: -40}}>RATE HIKE?</div>
          </div>
        )}
        {f >= tFed + 10 && (
          <PaperPiece seed="note" color={C.gold} style={{left: 260, top: 560, width: 330, height: 230, transform: `scale(${pop(f, tFed + 10)}) rotate(-6deg)`}} jag={0.5}>
            <div style={{padding: 26, fontFamily: F.head, color: C.ink}}>
              <div style={{fontSize: 44}}>{props.label}</div>
              <div style={{fontSize: 70, color: C.red}}>{props.day}</div>
            </div>
          </PaperPiece>
        )}
      </Layer>
    </Camera>
  );
};
