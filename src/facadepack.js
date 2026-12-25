// One painted wall layer (colour, height and material canvases) into its bytes of the two texture arrays, upside down as
// the graphics chip wants it. Used by the painter (citytex.js) and by the unpacker of the ready made pictures (facadework.js).
export function pack(k, cd, hd, md, OS, A, M) {
  const o = k * OS * OS * 4;
  for (let y = 0; y < OS; y++) for (let x = 0; x < OS; x++) { const d = ((OS - 1 - y) * OS + x) * 4 + o, i = (y * OS + x) * 4; A[d] = cd[i]; A[d + 1] = cd[i + 1]; A[d + 2] = cd[i + 2]; A[d + 3] = md[i + 2];
    const l = hd[(y * OS + (x + OS - 1) % OS) * 4], r = hd[(y * OS + (x + 1) % OS) * 4], u = hd[(((y + OS - 1) % OS) * OS + x) * 4], b = hd[(((y + 1) % OS) * OS + x) * 4];
    M[d] = md[i]; M[d + 1] = md[i + 1]; M[d + 2] = Math.max(0, Math.min(255, 128 + (l - r) * .6)); M[d + 3] = Math.max(1, Math.min(255, 128 + (b - u) * .6)); }
}
