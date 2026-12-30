// Список машин и общие приёмы сборки деталей. Сами модели: carmodel.js (внедорожник) и real.js (по фото настоящих машин).
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { buildCar } from './carmodel.js?v=69';
import { buildBuggy } from './buggy.js?v=69';
import { buildSobol, buildPorsche, buildUral } from './real.js?v=69';
import { buildRam } from './ram.js?v=69';
import { buildWrangler } from './wrangler.js?v=69';
import { buildJimny } from './jimny.js?v=69';
const PI = Math.PI, H = PI / 2;
// общие приёмы поверх набора деталей
export function tools(K, mid) {
  const { add, tube, box, cyl, B } = K, c = new THREE.Vector3(...mid);
  // плоская панель по точкам, толщина внутрь
  const prism = (m, P, t = .02) => {
    let p = P.map(a => new THREE.Vector3(...a)); let n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize(); if (n.dot(p[0].clone().sub(c)) < 0) { p.reverse(); n.negate(); }
    const q = p.map(a => a.clone().addScaledVector(n, -t)), o = [], T = (...a) => a.forEach(v => o.push(v.x, v.y, v.z)), L = p.length;
    for (let i = 1; i < L - 1; i++) { T(p[0], p[i], p[i + 1]); T(q[0], q[i + 1], q[i]); } for (let i = 0; i < L; i++) { const j = (i + 1) % L; T(p[i], q[i], q[j]); T(p[i], q[j], p[j]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(o.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); add(m, g);
  };
  const mir = f => { f(1); f(-1); }, X = (s, a) => [a[0] * s, a[1], a[2]];
  const loop = (m, P, r) => P.forEach((a, i) => { tube(m, a, P[(i + 1) % P.length], r); add(m, new THREE.SphereGeometry(r, 8, 6), ...a); });
  const line = (m, P, r) => { for (let i = 0; i < P.length - 1; i++) { tube(m, P[i], P[i + 1], r); add(m, new THREE.SphereGeometry(r, 8, 6), ...P[i + 1]); } };
  // круглая фара
  const lamp = (x, y, z, r, bezel = K.chrome) => { const k = r / .113, sg = g => g.scale(k, k, k);
    add(bezel, sg(new THREE.TorusGeometry(.124, .016, 12, 40)), x, y, z); add(K.refl, sg(new THREE.LatheGeometry([[.012, 0], [.05, .012], [.085, .035], [.113, .075]].map(q => new THREE.Vector2(...q)), 36).rotateX(H)), x, y, z - .04 * k); add(K.dark, sg(cyl(.12, .05, 30).rotateX(H)), x, y, z - .07 * k);
    add(K.lampW, sg(new THREE.SphereGeometry(.036, 16, 10)), x, y, z - .01 * k); add(K.lampW, sg(new THREE.TorusGeometry(.098, .006, 8, 40)), x, y, z + .01 * k); add(K.lens, sg(new THREE.SphereGeometry(.114, 28, 10, 0, 6.3, 0, 1.25).rotateX(H).scale(1, 1, .34)), x, y, z); };
  const plate = (txt, x, y, z, w = .46, back = true) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 60; const g = cv.getContext('2d'); g.fillStyle = '#e8e6de'; g.fillRect(0, 0, 256, 60); g.strokeStyle = '#111'; g.lineWidth = 4; g.strokeRect(4, 4, 248, 52); g.fillStyle = '#111'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText(txt, 128, 44); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; add(K.dirty(new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), .6), new THREE.PlaneGeometry(w, w * .234), x, y, z, 0, back ? PI : 0); };
  const decal = (txt, w, h, col, font, s, x, y, z) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round(512 * h / w); const g = cv.getContext('2d'); g.fillStyle = col; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, cv.height / 2); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = K.dirty(new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2 })); add(m, new THREE.PlaneGeometry(w, h), s * x, y, z, 0, s * H); };
  const finish = g => { for (const [m, l] of B) { const me = new THREE.Mesh(mergeGeometries(l), m); me.castShadow = ![K.glass, K.lens, K.chrome, K.dial, K.refl].includes(m) && !m.transparent; if (m === K.glassF && !K.thick) { m.side = THREE.DoubleSide; m.forceSinglePass = true; } me.receiveShadow = true; me.renderOrder = m === K.lens ? 4 : m === K.glass || m === K.glassF ? 3 : 0; g.add(me); } B.clear(); /* заготовки больше не нужны */ };
  const steerW = (g, x, y, z, r, tilt) => { const sw = new THREE.Group(), l = [new THREE.TorusGeometry(r, .013, 10, 40), cyl(r * .27, .03, 20).rotateX(H)]; for (const a of [0, 2.09, 4.19]) l.push(box(.02, r * .9, .012, .005).translate(0, r * .5, 0).rotateZ(a + PI)); sw.add(new THREE.Mesh(mergeGeometries(l.map(q => q.index ? q.toNonIndexed() : q)), K.plastic)); sw.position.set(x, y, z); sw.rotation.x = tilt; g.add(sw); return sw; };
  const Y = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3();
  const rod = (g, r, m, sq) => { const me = new THREE.Mesh(sq ? new THREE.BoxGeometry(sq, 1, r) : new THREE.CylinderGeometry(r, r, 1, 14), m); me.castShadow = true; g.add(me); return me; }, span = (m, a, b) => { va.set(...a); vb.set(...b).sub(va); const L = vb.length() || 1e-3; m.position.copy(va).addScaledVector(vb, .5); m.scale.set(1, L, 1); m.quaternion.setFromUnitVectors(Y, vb.divideScalar(L)); };
  const wheels = (g, mk, n, disc) => Array.from({ length: n }, (_, i) => { const s = new THREE.Group(), w = mk(), f = new THREE.Group(); f.add(w); if (i % 2) f.rotation.y = PI; if (disc) f.add(new THREE.Mesh(disc, K.steel)); s.add(f); s.userData.spin = w; s.userData.side = i % 2 ? -1 : 1; g.add(s); return s; });
  return { prism, mir, X, loop, line, lamp, plate, decal, finish, steerW, rod, span, wheels };
}

export const VEH = {
  suv: { n: 'Внедорожник', d: 'Ровный во всём', col: '#c8371c', build: c => Object.assign(buildCar(c), { view: { D: 5.9, H: 2.15, menu: 5.6, my: .35, cab: [0, .82, .95], lamps: [.6, .16, 1.98], tail: [0, -.25, -3.1], ex: [-.62, -.33, -2.1], hook: [0, -.02, 2.12], beam: 1 } }) },
  truck: { n: 'Урал NEXT 6×6', d: 'Тяжёлый, пройдёт почти везде', col: '#4b5638', build: buildUral },
  sedan: { n: 'Porsche 911 Dakar', d: 'Быстрый, полный привод, цепляет днищем', col: '#9fb0b2', build: buildPorsche },
  sobol: { n: 'Соболь 4×4', d: 'Двойная кабина, борт с тентом', col: '#555b45', build: buildSobol },
  buggy: { n: 'Багги', d: 'Лёгкий и прыгучий, длинный ход подвески', col: '#e08a12', build: buildBuggy },
  ram: { n: 'Ram 1500 TRX', d: 'Компрессорный V8, 702 л.с., длинный ход подвески, широкий', col: '#a3150f', build: buildRam },
  jeep: { n: 'Wrangler Rubicon', d: 'Два неразрезных моста, блокировки и самая короткая понижайка', col: '#5f9c18', build: buildWrangler },
  jimny: { n: 'Suzuki Jimny', d: 'Три двери, 1,2 тонны: короткий и лёгкий, пролезет где угодно, но мотор всего 102 л.с.', col: '#c0d30e', build: buildJimny }
};
