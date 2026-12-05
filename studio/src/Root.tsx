import React from 'react';
import {Composition} from 'remotion';
import {FPS, H, W} from './theme';
import {NewsVideo, Story} from './NewsVideo';
import {Timings, buildTimeline} from './timeline';
import story from '../content/jobs-nov-2026/script.json';
import timings from './generated/jobs-nov-2026.json';

export const Root: React.FC = () => {
  const t = timings as Timings;
  const {total} = buildTimeline(t);
  return (
    <Composition
      id="NewsPreview"
      component={NewsVideo as any}
      durationInFrames={total}
      fps={FPS}
      width={W}
      height={H}
      defaultProps={{story: story as Story, timings: t}}
    />
  );
};
