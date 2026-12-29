// Дворники: две щётки ходят по лобовому, стирают грязь и кровь в своём секторе. Сам рисунок грязи лежит в шейдере лобового (carmodel.js, kind 4).
import * as THREE from './lib/three.module.js';
import { carU } from './carmodel.js?v=65';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), Y = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
const rubber = new THREE.MeshStandardMaterial({ color: '#0b0c0d', roughness: .7 });
export function makeWipers(model) {
  let gm = null; model.group.traverse(o => { if (!gm && o.isMesh && o.material.name === 'tintF') gm = o; }); if (!gm) return null;
  // форма стекла по его же вершинам: ширина, высота, наклон и выгиб
  const P = gm.geometry.attributes.position, V = []; let y0 = 9, y1 = -9, hw = 0; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); V.push([Math.abs(x), y, z]); y0 = Math.min(y0, y); y1 = Math.max(y1, y); hw = Math.max(hw, Math.abs(x)); }
  const zAt = (x, y) => { x = Math.abs(x); let a = 0, b = 0, m = -9; for (const v of V) { const d = (v[0] - x) ** 2 + ((v[1] - y) * 1.6) ** 2, w = 1 / (d * d + 1e-6); a += w; b += w * v[2]; } return b / a; };
  // у плоского стекла вершины только по углам, поэтому наклон берём по крайним рядам
  const row = y => { let s = 0, n = 0; for (const v of V) if (Math.abs(v[1] - y) < (y1 - y0) * .12) { s += v[2]; n++; } return s / n; }, zb = row(y0), zt = row(y1), flat = V.length < 120, dy = y1 - y0, S = Math.hypot(dy, zb - zt), up = S / dy;
  const at = (x, s) => { const y = y0 + s / up; return [x, y, flat ? zb + (zt - zb) * (s / S) : zAt(x, y)]; }, no = [0, (zb - zt) / S, dy / S];
  const L = Math.min(S * .93, hw * .92), px = Math.min(hw * .88, L + .02), am = clamp(Math.PI - Math.acos(clamp((hw * .97 - px) / L, -1, 1)), 1.45, 2.5), U = gm.material.userData.ws; U.uWp.value.set(y0 + .02, up, px, L); U.uWa.value = am;
  const k = clamp(S / .6, .6, 1.15), arms = [-1, 1].map(s => { const g = new THREE.Group(); g.userData.nodent = true; const M = (r, r2 = r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(r, 1, r2), rubber); m.castShadow = false; g.add(m); return m; }; const o = { s, a: M(.017 * k, .012 * k), b: M(.011 * k, .024 * k), c: new THREE.Mesh(new THREE.CylinderGeometry(.018 * k, .022 * k, .03 * k, 12), rubber) }; g.add(o.c); model.group.add(g); return o; });
  const span = (m, a, b) => { va.set(...a); vb.set(...b).sub(va); const l = vb.length() || 1e-3; m.position.copy(va).addScaledVector(vb, .5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(Y, vb.divideScalar(l)); };
  const pose = a => { for (const o of arms) { const q = (r, h) => { const p = at(o.s * (px - Math.cos(a) * r), .02 + Math.sin(a) * r); return [p[0], p[1] + no[1] * h, p[2] + no[2] * h]; }; span(o.b, q(L * .24, .012), q(L, .012)); span(o.a, q(0, .03), q(L * .62, .03)); o.c.position.set(...q(0, .015)); } };
  let run = 0, ph = 0, wait = 0, idle = 0, spray = 0; const g = U.uWg.value, b = U.uWb.value, max = .95;
  pose(.05);
  return { U,
    // брызги: грязь и кровь ложатся на всё стекло
    mud(v) { g.x = clamp(g.x + v, 0, max); g.y = clamp(g.y + v, 0, max); carU.uWin.value = Math.min(1, carU.uWin.value + v * .8); },
    blood(v) { b.x = clamp(b.x + v, 0, 1); b.y = clamp(b.y + v, 0, 1); carU.uWin.value = 1; wait = Math.min(wait, 0); },
    clean() { g.set(0, 0, 0, 0); b.set(0, 0, 0); run = 0; pose(.05); carU.uWin.value = .2; },
    get on() { return run > 0; },
    // возвращает 'spray' в начале промывки и 'swish' на каждом взмахе
    tick(d, wet) {
      let e = null; if (!run) { const dirt = Math.max(g.y, b.y * 1.4); idle += d; wait = dirt > .14 ? wait + d : 0; if (wait > 1.1 || (idle > (wet ? 9 : 26) && (wet || dirt > .03))) { run = dirt > .5 ? 4 : dirt > .14 ? 3 : 1; ph = 0; wait = idle = 0; spray = dirt > .05 ? 1 : 0; e = spray ? 'spray' : 'swish'; g.z = g.y * (spray ? .3 : .75); b.z = b.y * (spray ? .34 : .8); } if (!run) return e; }
      const p0 = ph; ph += d / .62; const tri = x => { const q = x % 2; return q < 1 ? q : 2 - q; }, a = .05 + (am - .05) * (.5 - .5 * Math.cos(tri(ph) * Math.PI)); g.w = ph % 2 < 1 ? a : -a; pose(a);
      if (Math.floor(ph) > Math.floor(p0)) { g.y = g.z; b.y = b.z; g.z *= spray ? .3 : .8; b.z *= spray ? .34 : .8; if (spray) { carU.uWin.value = .12 + (carU.uWin.value - .12) * .6; g.x *= .93; b.x *= .9; } if (Math.floor(ph) % 2 === 0 && --run <= 0) { run = 0; g.w = 0; g.z = g.y; b.z = b.y; pose(.05); } else e = 'swish'; }
      return e; } };
}
