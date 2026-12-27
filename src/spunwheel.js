// Unit radius, unit half-width. Replace the entire rotating assembly with one
// draw. The brake stays in hub coordinates while the spoke contrast fades. As the
// wheel speeds up it fades in over the real spokes, so nothing ever pops.
import * as THREE from 'three';

const profile = [[0, .99], [.18, .99], [.24, .94], [.61, .92], [.67, .98],
  [.71, .98], [.74, .92], [.83, 1], [.94, .97], [.99, .83], [1, .65],
  [1, -.65], [.98, -.91], [.91, -1], [0, -1]];
const shape = new THREE.LatheGeometry(profile.slice().reverse().map(([r, x]) => new THREE.Vector2(r, x)), 40).rotateZ(-Math.PI / 2);
// Average the outboard face by radius once for each loaded wheel. Textured
// gold alloys have a white material multiplier and the tint in the map.
export function rimBands(h) {
  const bands = [0, 1, 2].map(() => new THREE.Color(0, 0, 0)), count = [0, 0, 0], c = new THREE.Color();
  for (const p of h.parts) {
    const { position: P, color: C } = p.g.attributes;
    for (let i = 0; i < P.count; i += Math.max(1, P.count >> 10)) {
      if (P.getX(i) * Math.sign(h.c.x) < h.w * .21) continue;
      const r = Math.hypot(P.getY(i), P.getZ(i)) / h.r;
      if (r > .73) continue;
      const k = r < .18 ? 0 : r < .57 ? 1 : 2;
      if (p.m?.name === 'tex_aurum') c.setHex(0xc49b65);
      else if (C) c.fromBufferAttribute(C, i);
      else c.copy(p.m?.color || c.setHex(0x96999c));
      bands[k].add(c); count[k]++;
    }
  }
  return bands.map((b, i) => count[i] ? b.multiplyScalar(1 / count[i]) : b.setHex(0x94999e));
}
export function spunWheel(radius, width, side, bands) {
  const motion = new THREE.Vector2();
  // always in the see-through pass: switching that on later would build a new shader mid-drive
  const mat = new THREE.MeshStandardMaterial({ color: bands?.[1] ?? 0x93979c, metalness: .65, roughness: .36, transparent: true });
  mat.onBeforeCompile = shader => {
    shader.uniforms.capTint = { value: bands?.[0] ?? mat.color };
    shader.uniforms.lipTint = { value: bands?.[2] ?? mat.color };
    shader.uniforms.motion = { value: motion };
    shader.vertexShader = 'varying vec3 hub;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhub = position;');
    shader.fragmentShader = 'varying vec3 hub; uniform vec2 motion; uniform vec3 capTint, lipTint;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float r = length(hub.yz);
        float angle = atan(hub.z, hub.y + .00001);
        float rubber = smoothstep(.70,.73,r);
        float a = angle - motion.x + .44 * r;
        float sweep = cos(7.*a) * .72 + cos(14.*a + .6) * .28;
        float spokes = .45 + (.16 + .28 * motion.y) * sweep;
        float lip = smoothstep(.60,.63,r) * (1. - smoothstep(.68,.71,r));
        float pad = smoothstep(.27,.32,r) * (1.-smoothstep(.51,.55,r)) * smoothstep(.87,.92,hub.z/max(.01,r));
        vec3 rotor = vec3(.12 + .025 * sin(r * 170.) + .06 * hub.y);
        rotor = mix(rotor, vec3(.78,.045,.012), pad);
        rotor *= 1.-smoothstep(.46,.56,r) * .92;
        // Composite the stationary brake behind the spokes in this draw.
        vec3 metal = mix(rotor, diffuseColor.rgb * (.52 + .28 * r), spokes);
        metal = mix(metal, max(lipTint, diffuseColor.rgb) * (1. + .65 * sin(95.*r)), lip);
        vec3 cap = capTint * (.22 + .96 * smoothstep(.075,.11,r)) + .28 * smoothstep(.14,.16,r);
        metal = mix(cap, metal, smoothstep(.16,.19,r));
        metal *= .82 + .35 * cos(angle + .55) + .12 * cos(3.*angle);
        float wall = .017 + .005 * sin(80.*r) + .002 * cos(5.*angle);
        diffuseColor.rgb = mix(metal, vec3(wall), rubber);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.-rubber;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(.33 - .13 * lip,.79,rubber);');
  };
  const m = new THREE.Mesh(shape, mat);
  m.userData.motion = motion;
  m.scale.set(side * width / 2 * 1.006, radius * 1.004, radius * 1.004); // a hair outside the real one while both show
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function rollWheel(w, angle, speed) {
  w.s.rotation.x = angle;
  if (!w.disc) return;
  const blur = THREE.MathUtils.smoothstep(Math.abs(speed), 5.5, 16.67), over = blur < .97;
  w.blur = blur;
  w.s.visible = over;
  w.disc.visible = blur > .03;
  w.disc.material.opacity = blur < .97 ? blur : 1;
  if (w.disc.userData.brakes) for (const m of w.disc.userData.brakes) m.visible = over;
  if (blur) {
    const motion = w.disc.userData.motion;
    motion.x += Math.atan2(Math.sin(angle - (w.lastAngle ?? angle)), Math.cos(angle - (w.lastAngle ?? angle))) * (1 - .88 * Math.sqrt(blur));
    motion.y = 1 - blur;
  } else w.disc.userData.motion.x = angle;
  w.lastAngle = angle;
}
