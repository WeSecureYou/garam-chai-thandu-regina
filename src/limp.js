// A hurt walk, laid over anybody's own: the clock of the walk hurries over the sore leg and takes its time on the good one, so
// the steps fall uneven; the back leans out over the sore leg while it carries, and the head hangs a little. Which leg
// is sore is the person's own. The feet are held to the ground by feet.js as in any walk.
import { applyCharEuler } from './avatars.js';

const { cos, exp, sqrt, max, min, atan, tan, PI } = Math;
const sm = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const HURRY = .34; // how much faster than its mean the clock runs in the middle of the sore step

export const limpOf = P => P.limp > 0 ? sm(0, 5, P.limp) : 0; // 0 sound, 1 can hardly put weight on it; wears off with the seconds left
export const setLimp = (av, dt, hurt, speed) => { const want = hurt * (1 - .85 * sm(2.6, 4.5, speed)); av.limp = want < .001 && (av.limp || 0) < .004 ? 0 : (av.limp || 0) + (want - (av.limp || 0)) * (1 - exp(-dt * 4)); };
// phase 0 is the left foot touching down, .5 the right one (one clip holds two strides); the sore leg carries alone about a third of the way on
const angle = av => { const a = av.phase * av.strides - (av.sore ? .8 : .3); return (a - Math.round(a)) * 2 * PI; }, carries = av => cos(angle(av));
export const limpClock = av => { const a = HURRY * av.limp; return (1 + a * carries(av)) / sqrt(1 - a * a) ; }; // the whole stride still takes as long as before
// the body goes on at an even pace while the clock does not: by this much (of a full round of the clip) the clip's feet have to be moved along
// the way for a foot on the ground to stay on its spot
export const limpShift = av => { const a = HURRY * av.limp, th = angle(av); return (th - 2 * atan(sqrt((1 - a) / (1 + a)) * tan(max(-1.5707, min(1.5707, th / 2))))) / (2 * PI * av.strides); };
export function limpPose(av, speed) {
  const w = av.limp * sm(.15, .7, speed), B = av.bones, R = av.root, c = carries(av), on = max(0, c), sd = av.sore ? -1 : 1; if (w < .01) return;
  applyCharEuler(B.get('Bip01_Spine'), R, .05 * w, 0, -sd * .07 * on * w); applyCharEuler(B.get('Bip01_Spine1'), R, (.05 + .05 * on) * w, 0, -sd * .08 * on * w);
  applyCharEuler(B.get('Bip01_Head'), R, .08 * w, 0, sd * .07 * on * w); applyCharEuler(B.get(`Bip01_${av.sore ? 'L' : 'R'}_UpperArm`), R, 0, 0, sd * -.22 * on * w); // the other arm goes out for balance
}
