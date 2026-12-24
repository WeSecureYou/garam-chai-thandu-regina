// Lines the game itself wrote get a signature, so the voice service can tell them from text made up by someone else.
import { createHmac } from 'node:crypto';
export const sign = t => process.env.GOOGLE_TTS_KEY ? createHmac('sha256', process.env.GOOGLE_TTS_KEY).update('line:' + t).digest('base64url').slice(0, 22) : undefined;
