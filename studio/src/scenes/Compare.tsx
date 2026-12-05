import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {ease, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {Kicker, SceneProps} from './common';

export const Compare: React.FC<SceneProps> = ({dur, words, props}) => {
  const f = useCurrentFrame();
  const tBig = wordFrame(words, /hundred/, 30);
  const bars = props.bars as {label: string; value: number; note: string}[];
  const at = [tBig - 6, 4];
  return (
    <Camera dur={dur} from={1.02} to={1.08}>
      <PaperBackdrop tone="navy" />
      <Kicker text="BREAKEVEN JOB GROWTH" />
      <Layer depth={0.7} dur={dur}>
        <div style={{position: 'absolute', left: 560, top: 740, width: 800, height: 8, background: C.white}} />
        {bars.map((b, i) => {
          const g = ease(f, at[i], at[i] + 22, 0, 1);
          const h = (b.value / 160000) * 400 * g;
          return (
            <div key={i} style={{position: 'absolute', left: 640 + i * 380, width: 260, top: 740 - h, height: h}}>
              <PaperPiece seed={'cmp' + i} color={i ? C.red : C.white} style={{inset: 0}} jag={1.2} />
              <div style={{position: 'absolute', left: -40, right: -40, top: -96, textAlign: 'center', fontFamily: F.head, fontSize: 80, color: i ? C.red : C.white, opacity: g, textShadow: '0 4px 10px rgba(0,0,0,.4)'}}>{b.note}</div>
              <div style={{position: 'absolute', left: 0, right: 0, top: h + 20, textAlign: 'center', fontFamily: F.head, fontSize: 52, color: C.white}}>{b.label}</div>
            </div>
          );
        })}
      </Layer>
    </Camera>
  );
};
