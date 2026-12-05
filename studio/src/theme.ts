import {staticFile} from 'remotion';

export const C = {
  navy: '#0B1E3F',
  navyDeep: '#06122A',
  red: '#D7262E',
  redDeep: '#A3161D',
  paper: '#F3ECDD',
  paperDark: '#E4D8BF',
  ink: '#151515',
  gold: '#FFC928',
  white: '#FFFFFF',
  green: '#1E8E4E',
};

export const FPS = 30;
export const W = 1920;
export const H = 1080;

export const F = {
  head: 'Anton, Impact, sans-serif',
  body: 'Inter, Arial, sans-serif',
  type: 'SpecialElite, Courier, monospace',
};

export const fontCss = `
@font-face{font-family:Anton;src:url(${staticFile('fonts/Anton-Regular.ttf')});}
@font-face{font-family:Inter;src:url(${staticFile('fonts/Inter.ttf')});font-weight:100 900;}
@font-face{font-family:SpecialElite;src:url(${staticFile('fonts/SpecialElite.ttf')});}
`;
