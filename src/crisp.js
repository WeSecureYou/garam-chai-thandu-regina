// The last step on fine screens. The scene is drawn smaller than the screen, so what happens here decides whether it looks
// sharp or like a blown-up photo:
// 1. edges are smoothed (FXAA), but only real edges: the stock setting also smears every pixel that differs from its
//    neighbours, which is all there is to grass, leaves, brick and asphalt;
// 2. in the same go fine contrast is brought back, more where there is little and none where it would clip (after AMD's CAS);
// 3. the picture is enlarged to the screen's own pixels with a filter that keeps edges, not by the browser's soft stretch.
// ?crisp=0 is the old picture, ?crisp=1 leaves out the last step. To compare.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';

export const CRISP = +(new URLSearchParams(location.search).get('crisp') ?? 2);
const MOST = 5.4e6; // pixels: a 14 inch screen in full, a bit less than all of a 4K one
// how many of the screen's pixels the page's picture gets
export const outRatio = (w, h, p) => CRISP < 2 ? p : Math.max(p, Math.min(devicePixelRatio || 1, 2, Math.sqrt(MOST / (w * h))));

const swap = (s, a, b) => { if (!s.includes(a)) console.error('crisp: three.js changed: ' + a); return s.replace(a, b); };
let F = FXAAShader.fragmentShader;
F = swap(F, '_SubpixelBlending = 1.0', '_SubpixelBlending = 0.3');
F = swap(F, 'uniform vec2 resolution;', 'uniform vec2 resolution; uniform float uSharp;');
F = swap(F, 'vec4 ApplyFXAA( sampler2D tex2D, vec2 texSize, vec2 uv ) {', 'vec4 ApplyFXAA( sampler2D tex2D, vec2 texSize, vec2 uv ) {\nfloat onEdge = 0.;');
F = swap(F, 'float finalBlend = max( pixelBlend, edgeBlend );', 'float finalBlend = max( pixelBlend, edgeBlend ); onEdge = min( 1., finalBlend * 3. );');
F = swap(F, 'return Sample( tex2D, uv );\n\n\t\t}\n\n\t\tvoid main', `vec4 c = Sample( tex2D, uv );
			float hi = max( luminance.highest, 1e-3 ), amp = sqrt( clamp( min( luminance.lowest, 1. - hi ) / hi, 0., 1. ) );
			float w = -amp * uSharp * ( 1. - onEdge );
			float lum = ( luminance.m + w * ( luminance.n + luminance.e + luminance.s + luminance.w ) ) / ( 1. + 4. * w );
			c.rgb += clamp( lum - luminance.m, -.12, .12 );
			return c;

		}

		void main`);

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// Catmull-Rom in five reads, held between the four pixels around the spot so that no bright line runs along an edge
const UP = `varying vec2 v; uniform sampler2D t; uniform vec2 s;
void main(){
  vec2 p = v * s, b = floor(p - .5) + .5, f = p - b;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
  vec2 w = w1 + w2, m = (b + w2 / w) / s, a = (b - 1.) / s, z = (b + 2.) / s;
  float k0 = w.x * w0.y, k1 = w0.x * w.y, k2 = w.x * w.y, k3 = w3.x * w.y, k4 = w.x * w3.y;
  vec3 c = textureLod(t, vec2(m.x, a.y), 0.).rgb * k0 + textureLod(t, vec2(a.x, m.y), 0.).rgb * k1 + textureLod(t, m, 0.).rgb * k2
         + textureLod(t, vec2(z.x, m.y), 0.).rgb * k3 + textureLod(t, vec2(m.x, z.y), 0.).rgb * k4;
  c /= k0 + k1 + k2 + k3 + k4;
  ivec2 i = ivec2(b), e = ivec2(s) - 1;
  vec3 q0 = texelFetch(t, clamp(i, ivec2(0), e), 0).rgb, q1 = texelFetch(t, clamp(i + ivec2(1, 0), ivec2(0), e), 0).rgb,
       q2 = texelFetch(t, clamp(i + ivec2(0, 1), ivec2(0), e), 0).rgb, q3 = texelFetch(t, clamp(i + 1, ivec2(0), e), 0).rgb;
  vec3 lo = min(min(q0, q1), min(q2, q3)), hi = max(max(q0, q1), max(q2, q3)), d = (hi - lo) * .12;
  gl_FragColor = vec4(clamp(c, lo - d, hi + d), 1.);
}`;

export class Crisp extends Pass {
  constructor() {
    super(); this.needsSwap = false;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    const o = { depthTest: false, depthWrite: false, toneMapped: false };
    this.edge = new THREE.ShaderMaterial({ ...o, uniforms: { tDiffuse: { value: null }, resolution: { value: new THREE.Vector2() }, uSharp: { value: .17 } }, vertexShader: FXAAShader.vertexShader, fragmentShader: F });
    this.up = new THREE.ShaderMaterial({ ...o, uniforms: { t: { value: this.rt.texture }, s: { value: new THREE.Vector2(4, 4) } }, vertexShader: VS, fragmentShader: UP });
    this.q = new FullScreenQuad();
  }
  setSize(w, h) { w = Math.floor(w); h = Math.floor(h); this.edge.uniforms.resolution.value.set(1 / w, 1 / h); this.up.uniforms.s.value.set(w, h); this.rt.setSize(w, h); }
  render(r, out, inp) {
    const c = r.domElement, far = this.renderToScreen && CRISP > 1 && c.width > this.rt.width + 1;
    this.edge.uniforms.tDiffuse.value = inp.texture;
    this.q.material = this.edge; r.setRenderTarget(far ? this.rt : this.renderToScreen ? null : out); this.q.render(r);
    if (far) { this.q.material = this.up; r.setRenderTarget(null); this.q.render(r); }
  }
  dispose() { this.rt.dispose(); this.edge.dispose(); this.up.dispose(); this.q.dispose(); }
}
