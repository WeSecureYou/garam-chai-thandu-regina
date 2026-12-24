// A single-seat racing car: carbon tub, halo, wings front and rear, open wheels.
import { PAINT, GLOSS, TRIM, STEEL, BRUSHED, RUBBER, TAIL } from './vehicles-mats.js';
const K = 0x15171b, D = 0x24272d;
export function f1(b, c) {
  const wr = .345, fz = 1.78, rz = -1.72; b.setWear({ saltBase: 0, saltHeight: .1, saltAmount: 0, rustLevel: 0, snowLevel: .05, arches: [] });
  b.box(1.5, .035, 2.7, 0, .075, -.35, K, TRIM, { r: .01, seg: 1 }); b.box(1.05, .035, 1.2, 0, .08, 1.35, K, TRIM, { r: .01, seg: 1 });
  // nose and tub
  b.loft({ z0: .2, z1: 2.72, step: .12, smooth: true, crease: 60, top: [[.2, .7], [.9, .64], [1.7, .5], [2.4, .34], [2.72, .25]], bot: [[.2, .1], [1.2, .14], [2.2, .17], [2.72, .16]], half: [[.2, .36], [.9, .3], [1.7, .2], [2.4, .13], [2.72, .1]], rt: .1, rb: .08, color: c, fin: PAINT, ends: .06 });
  // cockpit sides, engine cover with its fin and the air intake above the driver
  for (const s of [-1, 1]) b.loft({ z0: -.75, z1: .28, step: .1, smooth: true, crease: 60, top: [[-.75, .74], [.28, .69]], bot: [[-.75, .1], [.28, .1]], half: [[-.75, .07], [.28, .06]], rt: .04, rb: .03, color: c, fin: PAINT, ends: .03, x: s * .33 });
  b.box(.6, .1, 1, 0, .15, -.22, K, TRIM, { r: .02, seg: 1 });
  b.loft({ z0: -2.15, z1: -.45, step: .1, smooth: true, crease: 55, top: [[-2.15, .42], [-1.4, .68], [-.75, .98], [-.45, .97]], bot: [[-2.15, .2], [-.45, .1]], half: [[-2.15, .09], [-1.4, .2], [-.75, .3], [-.45, .2]], rt: .15, rb: .08, color: c, fin: PAINT, ends: .05 });
  b.box(.2, .13, .05, 0, .9, -.41, 0x050607, GLOSS, { r: .04, seg: 1 }); b.box(.02, .34, .85, 0, .78, -1.5, c, PAINT, { r: .008, seg: 1 });
  // side pods, deep at the front and tucked in towards the rear wheels
  for (const s of [-1, 1]) {
    b.box(.42, .36, 1.15, s * .55, .34, -.42, c, PAINT, { r: .1, seg: 2, ry: s * .05 }); b.box(.34, .2, .7, s * .46, .28, -1.2, c, PAINT, { r: .08, seg: 2, ry: s * .2 }); b.box(.34, .22, .05, s * .56, .38, .17, 0x07080a, GLOSS, { r: .04, seg: 1 });
    b.box(.05, .09, .16, s * .56, .72, .36, D, GLOSS, { r: .02, seg: 1 }); b.bar([s * .32, .66, .3], [s * .55, .71, .36], .012, K, TRIM, { seg: 5 });
    b.tube([[0, .87, .52], [s * .2, .9, .3], [s * .32, .89, -.1], [s * .28, .82, -.46]], .034, K, TRIM, { n: 12, seg: 7 }); // halo
    for (const [z, x, y0, y1, dz] of [[fz, .7, .24, .3, .28], [fz, .7, .46, .42, .22], [rz, .66, .22, .24, .3], [rz, .66, .46, .4, .26]]) { b.bar([s * .14, y1, z - dz], [s * x, y0, z], .016, K, TRIM, { seg: 5 }); b.bar([s * .14, y1, z + dz], [s * x, y0, z], .016, K, TRIM, { seg: 5 }); }
    b.box(.03, .34, .62, s * .97, .24, 2.6, c, PAINT, { r: .01, seg: 1 }); b.box(.035, .62, .62, s * .5, .72, -2.42, K, GLOSS, { r: .01, seg: 1 }); // end plates
    b.bar([s * .12, .2, -2.1], [s * .12, .8, -2.4], .02, K, TRIM, { seg: 5 });
  }
  b.bar([0, .72, .62], [0, .88, .5], .026, K, TRIM, { seg: 6 });
  b.box(1.94, .025, .3, 0, .13, 2.72, K, GLOSS, { r: .008, seg: 1, rx: .08 }); b.box(1.9, .022, .2, 0, .21, 2.5, c, PAINT, { r: .008, seg: 1, rx: .3 }); b.box(1.9, .02, .16, 0, .29, 2.36, 0xf0f0ec, PAINT, { r: .008, seg: 1, rx: .45 });
  b.box(1, .03, .34, 0, .86, -2.36, K, GLOSS, { r: .01, seg: 1, rx: .2 }); b.box(1, .025, .24, 0, .99, -2.52, c, PAINT, { r: .01, seg: 1, rx: .5 }); b.box(1, .02, .2, 0, .42, -2.36, K, GLOSS, { r: .01, seg: 1, rx: .2 });
  b.lamp(TAIL, 0xff2018, 0, .34, -2.5, { box: [.1, .16, .03], seg: 1 }); b.cyl(.055, .05, .2, 0, .36, -2.24, 0x8b8f95, BRUSHED, { axis: 'z', seg: 12 });
  return { wheels: [fz, rz, wr, .37, 'sport', .8] };
}
