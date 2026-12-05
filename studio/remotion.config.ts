import {Config} from '@remotion/cli/config';
// Use a system Chrome when REMOTION_CHROME is set (e.g. cloud sandboxes without download access).
if (process.env.REMOTION_CHROME) Config.setBrowserExecutable(process.env.REMOTION_CHROME);
Config.setVideoImageFormat('jpeg');
Config.setConcurrency(4);
