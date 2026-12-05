import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {count, pop, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {Kicker, SceneProps, Stamp} from './common';

export const Claims: React.FC<SceneProps> = ({dur, words, props}) => {
  const f = useCurrentFrame();
  const tLow = wordFrame(words, /lowest/, 30);
  const tYears = wordFrame(words, /years/, tLow + 30);
  const year = Math.round(count(f, 2026, 2026 - props.years, tLow - 4, tYears - tLow + 6));
  const flip = Math.floor(f / 2) % 2;
  return (
    <Camera dur={dur} to={1.08} drift={-20}>
      <PaperBackdrop tone="paper" />
      <Kicker text="FIRST-TIME JOBLESS CLAIMS" color={C.navy} />
      <Layer depth={0.6} dur={dur}>
        <PaperPiece seed="cal" color={C.white} style={{left: 700, top: 300, width: 520, height: 540, transform: `scale(${pop(f, 0)}) rotate(${year < 2026 && year > 2026 - props.years ? (flip ? -1.5 : 1.5) : 0}deg)`}} jag={0.6}>
          <div style={{height: 120, background: C.red, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: F.head, color: C.white, fontSize: 60, letterSpacing: 4}}>LOWEST SINCE</div>
          <div style={{textAlign: 'center', fontFamily: F.head, fontSize: 230, color: C.navy, marginTop: 40}}>{year}</div>
        </PaperPiece>
      </Layer>
      <Layer depth={1} dur={dur}>
        <Stamp text={`~${props.years} YEARS`} at={tYears + 4} style={{left: 1220, top: 640}} size={96} rot={-9} />
      </Layer>
    </Camera>
  );
};
