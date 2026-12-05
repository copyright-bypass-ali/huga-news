import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {ease, fmtK, pop, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {Highlight, SceneProps} from './common';

export const Evidence: React.FC<SceneProps> = ({dur, words, props}) => {
  const f = useCurrentFrame();
  const tOct = wordFrame(words, /october/, 60);
  const tRev = wordFrame(words, /revised/, tOct + 10);
  const tTo = wordFrame(words, /^to$/, tRev + 30);
  const clipIn = pop(f, 0);
  const bars = props.bars as {label: string; value: number}[];
  const max = 180000;
  const barAt = [tOct, tTo, 14];
  return (
    <Camera dur={dur} to={1.06} drift={-18}>
      <PaperBackdrop tone="paper" />
      <Layer depth={0.5} dur={dur}>
        <PaperPiece seed="clip" style={{left: 140, top: 230, width: 820, height: 560, transform: `translateY(${(1 - clipIn) * 600}px) rotate(-2deg)`}} jag={1}>
          <div style={{padding: '36px 46px', color: C.ink}}>
            <div style={{fontFamily: F.type, fontSize: 30, letterSpacing: 4, borderBottom: `3px solid ${C.ink}`, paddingBottom: 10}}>{props.outlet} · DEC 4, 2026</div>
            <div style={{fontFamily: F.body, fontWeight: 900, fontSize: 58, lineHeight: 1.12, marginTop: 26}}>
              <Highlight at={10} dur={30}>{props.headline}</Highlight>
            </div>
            <div style={{fontFamily: F.type, fontSize: 24, marginTop: 26, opacity: 0.7}}>Data: U.S. Bureau of Labor Statistics</div>
          </div>
        </PaperPiece>
      </Layer>
      <Layer depth={0.9} dur={dur}>
        <div style={{position: 'absolute', left: 1050, top: 230, width: 760, height: 620}}>
          <div style={{fontFamily: F.head, fontSize: 46, color: C.navy, letterSpacing: 2}}>MONTHLY JOB GAINS</div>
          <div style={{position: 'absolute', left: 0, right: 0, top: 470, height: 6, background: C.ink}} />
          {bars.map((b, i) => {
            const g = ease(f, barAt[i], barAt[i] + 18, 0, 1);
            const h = (Math.abs(b.value) / max) * 360 * g;
            const neg = b.value < 0;
            const color = neg ? C.red : i === 0 ? '#9AA6BD' : C.navy;
            return (
              <div key={i} style={{position: 'absolute', left: 30 + i * 250, width: 190, top: neg ? 476 : 470 - h, height: Math.max(h, neg ? 26 * g : 0)}}>
                <PaperPiece seed={'bar' + i} color={color} style={{inset: 0}} jag={1.5}>
                  {i === 0 && <div style={{position: 'absolute', inset: 6, border: '4px dashed rgba(255,255,255,.7)'}} />}
                </PaperPiece>
                <div style={{position: 'absolute', left: 0, right: 0, top: neg ? 40 : -70, textAlign: 'center', fontFamily: F.head, fontSize: 52, color: neg ? C.red : C.navy, opacity: g}}>
                  {b.value > 0 ? '+' : ''}{fmtK(b.value * g)}
                </div>
                <div style={{position: 'absolute', left: -20, right: -20, top: neg ? 110 : h + 18, textAlign: 'center', fontFamily: F.body, fontWeight: 800, fontSize: 24, color: C.ink, opacity: g}}>{b.label}</div>
              </div>
            );
          })}
        </div>
      </Layer>
    </Camera>
  );
};
