import React from 'react';
import {random, useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {ease, pop, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {Kicker, Person, SceneProps} from './common';

export const Workforce: React.FC<SceneProps> = ({dur, words}) => {
  const f = useCurrentFrame();
  const tRet = wordFrame(words, /retirement/, 50);
  const tImm = wordFrame(words, /immigration/, tRet + 25);
  const tZero = wordFrame(words, /zero/, dur - 80);
  const cols = 12, rows = 3;
  return (
    <Camera dur={dur} to={1.08}>
      <PaperBackdrop tone="paper" />
      <Kicker text="A SHRINKING WORKFORCE" color={C.navy} />
      <Layer depth={0.4} dur={dur}>
        <div style={{position: 'absolute', left: 200, top: 300}}>
          {Array.from({length: cols * rows}).map((_, i) => {
            const c = i % cols, r = Math.floor(i / cols);
            const rnd = random('p' + i);
            const leaves = rnd < 0.18 ? tRet : rnd < 0.3 ? tImm : null;
            const appear = pop(f, 2 + (c + r) * 1.5);
            const t = leaves === null ? 0 : Math.max(0, f - leaves - rnd * 12);
            const fly = t > 0 ? ease(t, 0, 26, 0, 1) : 0;
            const color = leaves === null ? (r % 2 ? C.navy : '#2B4A80') : leaves === tRet ? C.red : '#C9862B';
            return (
              <div key={i} style={{position: 'absolute', left: c * 125, top: r * 140, transform: `translate(${fly * (rnd - 0.5) * 300}px, ${-fly * 700}px) rotate(${fly * (rnd - 0.5) * 120}deg) scale(${appear})`, opacity: 1 - fly * 0.9}}>
                <Person color={color} size={88} />
              </div>
            );
          })}
        </div>
      </Layer>
      <Layer depth={0.9} dur={dur}>
        {[{t: tRet, txt: 'RETIREMENTS', col: C.red, x: 260}, {t: tImm, txt: 'IMMIGRATION ENFORCEMENT', col: '#C9862B', x: 820}].map((l) => (
          f >= l.t ? (
            <PaperPiece key={l.txt} seed={l.txt} color={l.col} style={{left: l.x, top: 700, transform: `scale(${pop(f, l.t)}) rotate(-2deg)`}} jag={2}>
              <div style={{fontFamily: F.head, color: C.white, fontSize: 48, padding: '8px 28px 4px', letterSpacing: 2}}>{l.txt}</div>
            </PaperPiece>
          ) : null
        ))}
        {f >= tZero && (
          <PaperPiece seed="be" color={C.navy} style={{left: 1180, top: 250, width: 600, transform: `scale(${pop(f, tZero)}) rotate(3deg)`}} shadow={1.5}>
            <div style={{padding: '26px 34px', color: C.white}}>
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 28, letterSpacing: 2, color: C.gold}}>JOBS NEEDED EACH MONTH TO KEEP PACE</div>
              <div style={{fontFamily: F.head, fontSize: 130, lineHeight: 1.05}}>0 – 40K</div>
            </div>
          </PaperPiece>
        )}
      </Layer>
    </Camera>
  );
};
