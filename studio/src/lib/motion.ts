import {Easing, interpolate, spring} from 'remotion';
import {FPS} from '../theme';

export type Word = {word: string; start: number; end: number};

/** Frame (relative to the beat) where the first word matching `re` starts; fallback if missing. */
export const wordFrame = (words: Word[], re: RegExp, fallback = 0) => {
  const w = words.find((x) => re.test(x.word.toLowerCase()));
  return w ? Math.round(w.start * FPS) : fallback;
};

export const pop = (frame: number, at: number, fps = FPS, damping = 12) =>
  spring({frame: frame - at, fps, config: {damping, stiffness: 180, mass: 0.7}});

export const ease = (frame: number, from: number, to: number, a: number, b: number) =>
  interpolate(frame, [from, to], [a, b], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

/** Count from a to b between frames start..start+dur, with ease-out. */
export const count = (frame: number, a: number, b: number, start: number, dur: number) =>
  interpolate(frame, [start, start + dur], [a, b], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });

export const fmtK = (n: number) => {
  const s = Math.round(Math.abs(n)).toLocaleString('en-US');
  return (n < 0 ? '−' : '') + s;
};
