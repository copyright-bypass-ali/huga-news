import {continueRender, delayRender, staticFile} from 'remotion';

let loaded = false;
export const loadFonts = () => {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const handle = delayRender('fonts');
  const faces = [
    new FontFace('Anton', `url(${staticFile('fonts/Anton-Regular.ttf')})`),
    new FontFace('Inter', `url(${staticFile('fonts/Inter.ttf')})`, {weight: '100 900'}),
    new FontFace('SpecialElite', `url(${staticFile('fonts/SpecialElite.ttf')})`),
  ];
  Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff))))
    .then(() => continueRender(handle))
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
};
