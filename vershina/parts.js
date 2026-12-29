// Общие детали для Ram и Wrangler: расширители арок, сетка решётки, объёмные буквы, задний ход подвески.
import * as THREE from './lib/three.module.js';
const PI = Math.PI;
// поверхность по рядам точек [x, y, z], гладкая
export function sheet(rows, uv0 = false, flip = false) {
  const w = rows[0].length, pos = [], uv = [], ix = [];
  rows.forEach((r, j) => r.forEach((p, i) => { pos.push(...p); uv.push(i / (w - 1), j / (rows.length - 1)); }));
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; flip ? ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) : ix.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv0 ? uv.fill(0) : uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// протянуть сечение вдоль пути: path - точки [z, y] спереди назад, sec - сечение [x, вынос наружу]; углы сечения острые
export function sweep(path, sec, s = 1) {
  const n = path.length, N = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }), out = [];
  for (let k = 0; k < sec.length - 1; k++) out.push(sheet(path.map((p, i) => [sec[k], sec[k + 1]].map(q => { const [x, d] = typeof q === 'function' ? q(i / (n - 1), p) : q; return [s * x, p[1] + N[i][1] * d, p[0] + N[i][0] * d]; })), true, s > 0));
  return out;
}
// скруглённая ломаная (открытая)
export function smooth(P, step = .03) { const c = new THREE.CurvePath(), v = P.map(p => new THREE.Vector2(p[0], p[1])); let a = v[0]; for (let i = 1; i < v.length; i++) { const r = P[i][2] || 0; if (i === v.length - 1 || !r) { c.add(new THREE.LineCurve(a, v[i])); a = v[i]; continue; } const p = v[i].clone().add(v[i - 1].clone().sub(v[i]).setLength(r)), q = v[i].clone().add(v[i + 1].clone().sub(v[i]).setLength(r)); c.add(new THREE.LineCurve(a, p)); c.add(new THREE.QuadraticBezierCurve(p, v[i], q)); a = q; }
  const L = c.getLength(), n = Math.ceil(L / step), o = []; for (let i = 0; i <= n; i++) { const t = c.getPointAt(i / n); o.push([t.x, t.y]); } return o; }
export const inside = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };
// соты из объёмных шестигранных рамок; zf(x, y) - поверхность, poly - область на половине x >= 0
export function honey(poly, zf, { a = .024, b = .015, t = .0032, d = .014 } = {}) {
  const pos = [], x1 = Math.max(...poly.map(p => p[0])), y0 = Math.min(...poly.map(p => p[1])), y1 = Math.max(...poly.map(p => p[1])), px = a * 1.5, py = b * 2, hx = (k, q) => { const u = [[1, 0], [.5, 1], [-.5, 1], [-1, 0], [-.5, -1], [.5, -1]][k % 6]; return [u[0] * (a - q * 1.3), u[1] * (b - q)]; };
  for (let i = -Math.ceil(x1 / px); i <= Math.ceil(x1 / px); i++) for (let j = Math.floor(y0 / py) - 1; j <= Math.ceil(y1 / py); j++) { const cx = i * px, cy = (j + (i % 2 ? .5 : 0)) * py; if (!inside(poly, Math.abs(cx), cy)) continue; const z = zf(Math.abs(cx), cy);
    for (let k = 0; k < 6; k++) { const A = hx(k, 0), B = hx(k + 1, 0), C = hx(k, t), D = hx(k + 1, t), Q = (p, q, r, s) => pos.push(...p, ...q, ...r, ...p, ...r, ...s), at = (p, dz) => [cx + p[0], cy + p[1], z - dz]; Q(at(A, 0), at(B, 0), at(D, .003), at(C, .003)); Q(at(C, .003), at(D, .003), at(D, d), at(C, d)); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); return g;
}
const GL = {
  R: [1, [[0, 0], [.27, 0], [.27, .33], [.42, .33], [.67, 0], [1, 0], [.72, .37], [.86, .42], [.94, .53], [.94, .84], [.84, 1], [0, 1]], [[.27, .54], [.27, .79], [.67, .79], [.67, .54]]],
  A: [1.12, [[0, 0], [.29, 0], [.36, .2], [.76, .2], [.83, 0], [1.12, 0], [.74, 1], [.38, 1]], [[.43, .4], [.56, .76], [.69, .4]]],
  M: [1.22, [[0, 0], [.25, 0], [.25, .62], [.5, .16], [.72, .16], [.97, .62], [.97, 0], [1.22, 0], [1.22, 1], [.92, 1], [.61, .46], [.3, 1], [0, 1]]],
  T: [.96, [[.34, 0], [.62, 0], [.62, .76], [.96, .76], [.96, 1], [0, 1], [0, .76], [.34, .76]]],
  J: [.8, [[0, .2], [.12, .04], [.3, 0], [.55, 0], [.8, .16], [.8, 1], [.52, 1], [.52, .3], [.44, .22], [.32, .22], [.24, .34], [0, .34]]],
  X: [1.08, [[0, 0], [.32, 0], [.54, .32], [.76, 0], [1.08, 0], [.71, .52], [1.05, 1], [.74, 1], [.54, .7], [.34, 1], [.03, 1], [.37, .52]]]
};
// надпись из объёмных букв по центру нуля, лицом к +z
export function letters(txt, h, { wide = 1.5, gap = .14, depth = .012, bevel = .0025, lean = 0 } = {}) {
  let x = 0; const o = [], W = [...txt].reduce((s, c) => s + GL[c][0] + gap, -gap);
  for (const c of txt) { const [w, P, H2] = GL[c], pt = ([a, b]) => new THREE.Vector2((x + a - W / 2 + (b - .5) * lean) * h * wide, (b - .5) * h), sh = new THREE.Shape(P.map(pt)); if (H2) sh.holes.push(new THREE.Path(H2.map(pt))); o.push(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, bevelOffset: -bevel })); x += w + gap; } return o;
}
export const coil = (r, wire, turns) => { class C extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * turns * PI * 2; return o.set(Math.cos(a) * r, t - .5, Math.sin(a) * r); } } return new THREE.TubeGeometry(new C(), Math.round(turns * 16), wire, 7); };
// светящийся экран: 'dash' - приборы, 'map' - карта с маршрутом
export function screen(kind, tint = '#ff5a36') {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = kind === 'dash' ? 170 : 340; const q = cv.getContext('2d'), W = cv.width, Hh = cv.height; q.fillStyle = '#07090b'; q.fillRect(0, 0, W, Hh); q.textAlign = 'center'; q.textBaseline = 'middle';
  if (kind === 'dash') { for (const [x, n, t] of [[88, 8, 'об/мин'], [424, 12, 'км/ч']]) { for (let i = 0; i <= n * 2; i++) { const a = 2.35 + i / n / 2 * 4.7; q.strokeStyle = i > n * 1.7 ? tint : '#dfe6ea'; q.lineWidth = i % 2 ? 2 : 4; q.beginPath(); q.moveTo(x + Math.cos(a) * 74, 86 + Math.sin(a) * 74); q.lineTo(x + Math.cos(a) * (i % 2 ? 66 : 60), 86 + Math.sin(a) * (i % 2 ? 66 : 60)); q.stroke(); } q.strokeStyle = tint; q.lineWidth = 5; q.beginPath(); q.moveTo(x, 86); q.lineTo(x - 44, 118); q.stroke(); q.fillStyle = tint; q.beginPath(); q.arc(x, 86, 8, 0, 7); q.fill(); q.fillStyle = '#9fb0b8'; q.font = '16px Arial'; q.fillText(t, x, 134); }
    q.fillStyle = '#eef3f5'; q.font = 'bold 46px Arial'; q.fillText('4WD', 256, 66); q.font = '22px Arial'; q.fillStyle = tint; q.fillText('ГРЯЗЬ', 256, 112); }
  else { q.fillStyle = '#1c2a22'; q.fillRect(0, 34, W, Hh - 80); q.strokeStyle = '#3d5546'; q.lineWidth = 2; for (let k = 0; k < 9; k++) { q.beginPath(); for (let x = 0; x <= W; x += 16) { const y = 60 + k * 28 + Math.sin(x * .012 + k * .7) * 22 + Math.sin(x * .031 + k) * 7; x ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); } q.strokeStyle = tint; q.lineWidth = 7; q.beginPath(); q.moveTo(70, 280); q.bezierCurveTo(190, 260, 130, 160, 260, 170); q.bezierCurveTo(380, 180, 330, 90, 440, 70); q.stroke(); q.fillStyle = '#fff'; q.beginPath(); q.arc(260, 170, 11, 0, 7); q.fill(); q.fillStyle = '#dfe6ea'; q.font = 'bold 20px Arial'; q.fillText('ДО ВЕРШИНЫ', 256, 18); for (let i = 0; i < 6; i++) { q.fillStyle = i ? '#2b353b' : tint; q.fillRect(14 + i * 82, Hh - 38, 72, 30); } }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: t, emissiveIntensity: .9, roughness: .3 });
}
