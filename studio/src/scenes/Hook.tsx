import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, F} from '../theme';
import {count, ease, fmtK, pop, wordFrame} from '../lib/motion';
import {PaperBackdrop, PaperPiece} from '../lib/paper';
import {Camera, Layer} from '../brand/Brand';
import {Kicker, SceneProps, Stamp} from './common';

export const Hook: React.FC<SceneProps> = ({dur, words, props}) => {
  const f = useCurrentFrame();
  const tExp = wordFrame(words, /ninety/, 12);
  const tLost = wordFrame(words, /lost/, dur - 50);
  const tSix = wordFrame(words, /^six/, tLost + 6);
  const exp = count(f, 0, props.expected, tExp - 4, 22);
  const act = count(f, 0, props.actual, tSix - 2, 16);
  const cardIn = pop(f, 2);
  const strike = ease(f, tLost - 4, tLost + 6, 0, 100);
  const redIn = pop(f, tLost - 2, 30, 10);
  return (
    <Camera dur={dur} to={1.09}>
      <PaperBackdrop tone="navy" />
      <Kicker text="NOVEMBER JOBS REPORT" />
      <Layer depth={0.4} dur={dur}>
        <PaperPiece seed="exp" style={{left: 220, top: 330, width: 700, height: 380, transform: `scale(${cardIn}) rotate(-3deg)`}}>
          <div style={{padding: '40px 50px', fontFamily: F.head}}>
            <div style={{color: C.navy, fontSize: 52, letterSpacing: 3}}>EXPECTED</div>
            <div style={{position: 'relative', display: 'inline-block'}}>
              <div style={{color: C.navy, fontSize: 190, lineHeight: 1}}>+{fmtK(exp)}</div>
              <div style={{position: 'absolute', left: -10, top: '52%', height: 18, width: `${strike}%`, background: C.red, transform: 'rotate(-4deg)', borderRadius: 9}} />
            </div>
            <div style={{fontFamily: F.body, fontWeight: 700, color: C.ink, fontSize: 30, marginTop: 6}}>new jobs (Reuters poll of economists)</div>
          </div>
        </PaperPiece>
      </Layer>
      <Layer depth={0.9} dur={dur}>
        {f >= tLost - 2 && (
          <PaperPiece seed="act" color={C.red} style={{left: 1000, top: 380, width: 720, height: 400, transform: `scale(${redIn}) rotate(3deg)`}} shadow={1.6}>
            <div style={{padding: '40px 50px', fontFamily: F.head, color: C.white}}>
              <div style={{fontSize: 52, letterSpacing: 3}}>ACTUAL</div>
              <div style={{fontSize: 210, lineHeight: 1}}>{fmtK(act)}</div>
              <div style={{fontFamily: F.body, fontWeight: 800, fontSize: 30}}>jobs in November</div>
            </div>
          </PaperPiece>
        )}
        <Stamp text="MISS" at={tSix + 14} style={{left: 1480, top: 300}} color={C.gold} size={80} rot={12} />
      </Layer>
    </Camera>
  );
};
