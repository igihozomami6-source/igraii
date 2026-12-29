// Гладкая оболочка кузова: одна поверхность по боковому силуэту, из которой «вырезаются» стёкла, фары, швы и накладки.
// Половина кузова x >= 0, при выдаче деталь отражается на вторую сторону. x влево, y вверх, z вперёд.
import * as THREE from './lib/three.module.js';
const V3 = THREE.Vector3;
const lerp = (a, b, t) => a + (b - a) * t;
// скругление многоугольника: точки [a, b, радиус?]
export function rp(P, r = .03, k = 5) {
  const o = [], n = P.length;
  for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n], q = p[2] ?? r; if (!q) { o.push([p[0], p[1]]); continue; }
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]), ta = Math.min(q / da, .48), tb = Math.min(q / db, .48), A = [lerp(p[0], a[0], ta), lerp(p[1], a[1], ta)], B = [lerp(p[0], b[0], tb), lerp(p[1], b[1], tb)];
    for (let j = 0; j <= k; j++) { const t = j / k, u = 1 - t; o.push([u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]]); } }
  return o;
}
export const circ = (a, b, r, n = 32, r2 = r, rot = 0) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r2, c = Math.cos(rot), s = Math.sin(rot); return [a + x * c - y * s, b + x * s + y * c]; });
// кольцо как набор выпуклых кусков
export const ring = (a, b, r0, r1, t0, t1, n = 26) => Array.from({ length: n }, (_, i) => { const u = lerp(t0, t1, i / n), v = lerp(t0, t1, (i + 1) / n), P = (t, r) => [a + Math.cos(t) * r, b + Math.sin(t) * r]; return [P(u, r0), P(u, r1), P(v, r1), P(v, r0)]; });
// полоса вдоль ломаной
export const strip = (P, w) => P.slice(1).map((b, i) => { const a = P[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * w / 2, ny = dx / l * w / 2, ex = dx / l * w * .3, ey = dy / l * w * .3; return [[a[0] - ex + nx, a[1] - ey + ny], [b[0] + ex + nx, b[1] + ey + ny], [b[0] + ex - nx, b[1] + ey - ny], [a[0] - ex - nx, a[1] - ey - ny]]; });
const AX = { x: p => [p.z, p.y], z: p => [p.x, p.y], y: p => [p.x, p.z] };
const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function convexes(P) {
  if (area(P) < 0) P = [...P].reverse(); let ok = true; const n = P.length;
  for (let i = 0; i < n && ok; i++) { const a = P[i], b = P[(i + 1) % n], c = P[(i + 2) % n]; if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) < -1e-7) ok = false; }
  if (ok) return [P]; const v = P.map(a => new THREE.Vector2(...a));
  return THREE.ShapeUtils.triangulateShape(v, []).map(t => { const q = t.map(i => P[i]); return area(q) < 0 ? q.reverse() : q; });
}
export class Shell {
  // top: точки силуэта [z, y] по часовой: низ спереди, нос, крыша, корма; hw(z,y): полуширина; r(z,y): радиус ребра; mid: осевая линия; warp: правка точки
  constructor({ sil, hw, r, mid, warp = p => p, n = 210, flat = 12, arc = 8, rings = 20, tris }) {
    if (tris) { this.t = tris; return; }
    const c = new THREE.CatmullRomCurve3(sil.map(a => new V3(0, a[1], a[0])), true, 'centripetal'); c.arcLengthDivisions = 1200; const S = c.getSpacedPoints(n).slice(0, n), G = [];
    const m = flat + arc + rings;
    S.forEach((s, i) => { const a = S[(i + n - 1) % n], b = S[(i + 1) % n], tz = b.z - a.z, ty = b.y - a.y, l = Math.hypot(tz, ty), T = mid(s.z, s.y); let nz = -ty / l, ny = tz / l; if ((T[0] - s.z) * nz + (T[1] - s.y) * ny < 0) { nz = -nz; ny = -ny; }
      const R = r(s.z, s.y), W0 = hw(s.z, s.y), row = [];
      for (let j = 0; j < flat; j++) row.push([(W0 - R) * j / flat, s.y, s.z]);
      for (let j = 0; j < arc; j++) { const q = j / arc * Math.PI / 2, d = R * (1 - Math.cos(q)), z = s.z + nz * d, y = s.y + ny * d; row.push([lerp(W0, hw(z, y), 1 - Math.cos(q)) - R * (1 - Math.sin(q)), y, z]); }
      const z0 = s.z + nz * R, y0 = s.y + ny * R; for (let j = 0; j <= rings; j++) { const t = j / rings, z = lerp(z0, T[0], t), y = lerp(y0, T[1], t); row.push([hw(z, y), y, z]); }
      G.push(row.map(p => warp(new V3(...p)))); });
    const at = (i, j) => G[(i + n) % n][j], N = G.map((row, i) => row.map((p, j) => { if (j === m) return new V3(1, 0, 0);
      const a = at(i + 1, j).clone().sub(at(i - 1, j)), b = j ? at(i, j + 1).clone().sub(at(i, j - 1)) : at(i, 1).clone().sub(new V3(-at(i, 1).x, at(i, 1).y, at(i, 1).z)); return b.cross(a).normalize(); }));
    // направление наружу: проверяем по крыше
    { let hi = 0; for (let i = 0; i < n; i++) if (G[i][0].y > G[hi][0].y) hi = i; if (N[hi][0].y < 0) N.forEach(r2 => r2.forEach(v => v.negate())); N.forEach((r2, i) => { r2[m].copy(r2[m - 1]); }); }
    this.t = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const I = (i + 1) % n, q = [[i, j], [I, j], [I, j + 1], [i, j + 1]].map(([a, b]) => ({ p: G[a][b], n: N[a][b] })); this.tri(q[0], q[1], q[2]); this.tri(q[0], q[2], q[3]); }
  }
  tri(a, b, c) { const e = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)); if (e.lengthSq() < 1e-14) return; const f = a.n.x + b.n.x + c.n.x, g = a.n.y + b.n.y + c.n.y, h = a.n.z + b.n.z + c.n.z; this.t.push(e.x * f + e.y * g + e.z * h < 0 ? [a, c, b] : [a, b, c]); }
  // вырезать область: ax - проекция ('x' сбоку, 'y' сверху, 'z' спереди или функция), when - условие на точку и нормаль
  take(ax, polys, when = null) {
    const pr = typeof ax === 'function' ? ax : AX[ax]; if (typeof polys[0][0] === 'number') polys = convexes(polys); else polys = polys.flatMap(convexes);
    const got = []; let T = this.t;
    for (const P of polys) { const n = P.length, a0 = Math.min(...P.map(p => p[0])), a1 = Math.max(...P.map(p => p[0])), b0 = Math.min(...P.map(p => p[1])), b1 = Math.max(...P.map(p => p[1])), rest = [];
      for (const t of T) { const q = t.map(v => v.q0 === pr ? v.q : (v.q0 = pr, v.q = pr(v.p)));
        if (Math.max(q[0][0], q[1][0], q[2][0]) <= a0 || Math.min(q[0][0], q[1][0], q[2][0]) >= a1 || Math.max(q[0][1], q[1][1], q[2][1]) <= b0 || Math.min(q[0][1], q[1][1], q[2][1]) >= b1 || when && !when({ x: (t[0].p.x + t[1].p.x + t[2].p.x) / 3, y: (t[0].p.y + t[1].p.y + t[2].p.y) / 3, z: (t[0].p.z + t[1].p.z + t[2].p.z) / 3 }, t[0].n)) { rest.push(t); continue; }
        let inn = t; const outs = [];
        for (let i = 0; i < n && inn.length; i++) { const A = P[i], B = P[(i + 1) % n], ex = B[0] - A[0], ey = B[1] - A[1], l = Math.hypot(ex, ey); if (l < 1e-9) continue; const d = v => { const q2 = v.q0 === pr ? v.q : (v.q0 = pr, v.q = pr(v.p)); return (ex * (q2[1] - A[1]) - ey * (q2[0] - A[0])) / l; };
          const I = [], O = []; for (let k = 0; k < inn.length; k++) { const u = inn[k], w = inn[(k + 1) % inn.length], du = d(u), dw = d(w); if (du > -1e-6) I.push(u); if (du < 1e-6) O.push(u); if (du > 1e-6 && dw < -1e-6 || du < -1e-6 && dw > 1e-6) { const f = du / (du - dw), x = { p: u.p.clone().lerp(w.p, f), n: u.n.clone().lerp(w.n, f).normalize() }; I.push(x); O.push(x); } }
          if (O.length > 2) outs.push(O); inn = I.length > 2 ? I : []; }
        if (!inn.length) { rest.push(t); continue; }
        const fan = (o, l) => { for (let i = 1; i < l.length - 1; i++) { const e = l[i].p.clone().sub(l[0].p).cross(l[i + 1].p.clone().sub(l[0].p)); if (e.lengthSq() > 1e-16) o.push([l[0], l[i], l[i + 1]]); } };
        for (const o of outs) fan(rest, o); fan(got, inn); }
      T = rest; }
    this.t = T; return new Shell({ tris: got });
  }
  // точка и нормаль поверхности в проекции
  at(ax, a, b, when = null) { const pr = typeof ax === 'function' ? ax : AX[ax]; let best = null;
    for (const t of this.t) { const q = t.map(v => pr(v.p)), D = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (q[1][1] - q[0][1]); if (Math.abs(D) < 1e-12) continue; const u = ((a - q[0][0]) * (q[2][1] - q[0][1]) - (q[2][0] - q[0][0]) * (b - q[0][1])) / D, v = ((q[1][0] - q[0][0]) * (b - q[0][1]) - (a - q[0][0]) * (q[1][1] - q[0][1])) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const p = t[0].p.clone().multiplyScalar(1 - u - v).addScaledVector(t[1].p, u).addScaledVector(t[2].p, v), n = t[0].n.clone().multiplyScalar(1 - u - v).addScaledVector(t[1].n, u).addScaledVector(t[2].n, v).normalize(); if (when && !when(p, n)) continue; const k = ax === 'x' ? p.x : ax === 'y' ? p.y : p.z; if (!best || k > best.k) best = { p, n, k }; } return best; }
  // геометрия: off - сдвиг наружу, skirt - глубина торца, sides - какие половины, back - обратная сторона
  geo({ off = 0, skirt = 0, sides = [1, -1], uv = null } = {}) {
    const P = [], N = [], U = [], key = v => Math.round(v.p.x * 2e4) + ',' + Math.round(v.p.y * 2e4) + ',' + Math.round(v.p.z * 2e4), E = new Map();
    if (skirt) for (const t of this.t) for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3], ka = key(a), kb = key(b); if (ka === kb) continue; const r = kb + '|' + ka; if (E.has(r)) E.delete(r); else E.set(ka + '|' + kb, [a, b]); }
    // настоящий край: отбрасываем внутренние рёбра, которые соседний треугольник делит на части
    const all = [...E.values()].map(([a, b]) => ({ a: a.p, b: b.p, d: b.p.clone().sub(a.p), e: [a, b] })), mp = new V3(), pq = new V3();
    const EE = all.filter(q => { mp.copy(q.a).add(q.b).multiplyScalar(.5); return !all.some(w => { if (w === q || w.d.dot(q.d) >= 0) return false; const L2 = w.d.lengthSq(), t = pq.copy(mp).sub(w.a).dot(w.d) / L2; return t > -.001 && t < 1.001 && pq.addScaledVector(w.d, -t).lengthSq() < 1e-7; }); }).map(q => q.e);
    for (const s of sides) { const put = (v, o, n = v.n) => { P.push((v.p.x + v.n.x * o) * s, v.p.y + v.n.y * o, v.p.z + v.n.z * o); N.push(n.x * s, n.y, n.z); const q = uv ? uv(v.p) : [0, 0]; U.push(q[0], q[1]); };
      for (const [a, b, c] of this.t) { if (s > 0) { put(a, off); put(b, off); put(c, off); } else { put(a, off); put(c, off); put(b, off); } }
      if (skirt) for (const [a, b] of EE) { if (a.p.x < 1e-4 && b.p.x < 1e-4) continue; const e = b.p.clone().sub(a.p), n = e.cross(a.n).normalize(), q = [[a, off], [a, off - skirt], [b, off - skirt], [a, off], [b, off - skirt], [b, off]]; for (const [v, o] of s > 0 ? q : q.reverse()) put(v, o, n); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  }
}
