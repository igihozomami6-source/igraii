// Животные саванны и гор: тела собраны из колец вдоль хребта, походка считается в шейдере, стада пасутся и уступают дорогу машине.
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { noise } from './terrain.js?v=70';
const V = THREE.Vector3, TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
// кости: 0 тело, 1 нога (верх), 2 голова с шеей, 3 хвост, 4 ухо, 5 хобот. aL = [кость, y оси, z оси, вес или фаза]
export function part(pts, { rm = null, seg = 12, sub = 4, col = [1, 1, 1], bone = 0, py = 0, pz = 0, w = 0, wf = null, cf = null, flat = 0 } = {}) { // точки [x,y,z,rx,ry]
  const n = pts.length, P = []; for (let i = 0; i < n - 1; i++) for (let k = 0; k < sub; k++) { const g = j => pts[clamp(j, 0, n - 1)], t = k / sub; P.push([0, 1, 2, 3, 4].map(c => { const v = cr(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c], t); return c > 2 ? Math.max(.002, v) : v; })); } P.push(pts[n - 1]);
  const pos = [], cl = [], aL = [], ix = [], m = P.length; for (let i = 0; i < m; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(m - 1, i + 1)], T = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), X = Math.abs(T.x) > .92 ? new V(0, 0, 1) : new V(1, 0, 0), U = new V().crossVectors(T, X).normalize(), R = new V().crossVectors(U, T).normalize(), [x, y, z, rx, ry] = P[i], t = i / (m - 1);
    for (let j = 0; j < seg; j++) { const q = j / seg * TAU, kr = rm ? rm(q, i / (m - 1)) : 1, c = Math.cos(q) * kr, s = Math.sin(q) * kr, p = [x + R.x * c * rx + U.x * s * ry, y + R.y * c * rx + U.y * s * ry, z + R.z * c * rx + U.z * s * ry]; pos.push(...p); const k = cf ? cf(t, p, s) : col; cl.push(...k); aL.push(bone, py, pz, wf ? wf(t, p) : w); } }
  for (let i = 0; i < m - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; ix.push(a, a + seg, b, b, a + seg, b + seg); }
  for (const e of [0, m - 1]) { const c = pos.length / 3; pos.push(P[e][0], P[e][1], P[e][2]); const t = e ? 1 : 0; cl.push(...(cf ? cf(t, P[e], 0) : col)); aL.push(bone, py, pz, wf ? wf(t, P[e]) : w); for (let j = 0; j < seg; j++) { const a = e * seg + j, b = e * seg + (j + 1) % seg; ix.push(...(e ? [a, c, b] : [a, b, c])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(aL, 4)); g.setIndex(ix); g.computeVertexNormals();
  // внутрь или наружу: сверяем по центру первого кольца
  let s = 0; const nn = g.attributes.normal; for (let i = 0; i < m; i++) for (let j = 0; j < seg; j += 3) { const k = i * seg + j; s += (pos[k * 3] - P[i][0]) * nn.getX(k) + (pos[k * 3 + 1] - P[i][1]) * nn.getY(k) + (pos[k * 3 + 2] - P[i][2]) * nn.getZ(k); } if (s < 0) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const q = a[i]; a[i] = a[i + 1]; a[i + 1] = q; } g.computeVertexNormals(); } return g; }
const mirr = f => [f(1), f(-1)];
export const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// четвероногое по размерам: ноги, корпус, шея с головой, хвост, уши
function beast(o) {
  const G = [], b = C(o.c), be = C(o.belly || o.c), dk = C(o.dark || '#1a1512'), leg = C(o.leg || o.c), body = (t, p, s) => { const k = clamp((o.sh * .72 - p[1]) / (o.sh * .22), 0, 1); return [0, 1, 2].map(i => lerp(b[i], be[i], k)); };
  G.push(part(o.body, { seg: 18, cf: body }));
  const pv = o.neck[0], N = o.neck, wf = (t) => clamp(t * 1.6, 0, 1); G.push(part(N, { seg: 14, bone: 2, py: pv[1], pz: pv[2], wf, cf: o.neckC ? (t, p, s) => o.neckC(t, s, b, dk) : (t, p, s) => { const m = clamp((t - .9) / .1, 0, 1); return [0, 1, 2].map(i => lerp(b[i], dk[i], m * (o.muzzle ?? .8))); } }));
  const head = (pts, op = {}) => G.push(part(pts, { bone: 2, py: pv[1], pz: pv[2], w: 1, seg: 8, sub: 3, ...op }));
  // ноги: бедро, колено, скакательный, копыто
  o.legs.forEach((L, i) => mirr(s => { const [x, y, z, r, kn, kz] = L, ph = i === 0 ? (s > 0 ? 0 : .5) : (s > 0 ? .75 : .25), hz = z + (kz || 0), R = o.legR || 1; G.push(part([[x * s * .8, y + r * .5, z, r * .8, r * 1.15], [x * s, y - r * .5, z, r * .92, r * 1.2], [x * s, lerp(y, kn, .6), lerp(z, hz, .6), r * .62 * R, r * .78 * R], [x * s, kn, hz, r * .42 * R, r * .48 * R], [x * s, kn * .55, lerp(hz, z, .5) - (i ? .03 : 0) * o.sh, r * .3 * R, r * .34 * R], [x * s, .1 * o.sh, z, r * .32 * R, r * .36 * R], [x * s, .045 * o.sh, z + .01, r * .4 * R, r * .46 * R], [x * s, 0, z + .015 * o.sh, r * .44 * R, r * .54 * R]], { seg: 9, bone: 1, py: y, pz: z, w: ph, cf: (t, p) => { const h = p[1] / o.sh; return h < .05 ? dk : [0, 1, 2].map(k => lerp(leg[k], b[k], clamp((h - .3) * 4, 0, 1))); } })); }));
  if (o.tail) G.push(part(o.tail, { seg: 6, bone: 3, py: o.tail[0][1], pz: o.tail[0][2], wf: t => t, cf: t => t > .62 && o.tuft !== 0 ? dk : b }));
  if (o.ear) mirr(s => { const [x, y, z, l, w] = o.ear; head([[x * s, y, z, w * .3, w * .14], [(x + l * .55) * s, y + l * (o.earUp ?? .4) * .6, z - l * .12, w * .6, w * .16], [(x + l) * s, y + l * (o.earUp ?? .4), z - l * .2, .006, .006]], { seg: 6, col: b }); });
  const eye = o.eye; if (eye) mirr(s => { const g = new THREE.SphereGeometry(eye[3], 8, 6).translate(eye[0] * s, eye[1], eye[2]); G.push(deco(g, [.006, .005, .004], 2, pv, 1)); });
  o.extra?.(G, head, part, { pv, b, dk }); return mergeGeometries(G.map(g => g.toNonIndexed ? strip0(g) : g)); }
export const deco = (g, c, bone, pv, w) => { const n = g.attributes.position.count; g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(new Array(n).fill(c).flat(), 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(new Array(n).fill([bone, pv[1], pv[2], w]).flat(), 4)); return g; };
export const strip0 = g => { if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } return g; };
const horn = (head, f, c, seg = 7) => mirr(s => head(f.map(([x, y, z, r]) => [x * s, y, z, r, r]), { col: C(c), seg, sub: 4 }));
// ---------- виды
export const SPEC = {
  elephant: () => beast({ sh: 3.1, c: '#8d8176', belly: '#7d7268', dark: '#4b423a', leg: '#84786d', legR: 1.5, muzzle: 0, tuft: 1,
    body: [[0, 2.0, -1.62, .1, .1], [0, 2.05, -1.5, .55, .72], [0, 2.02, -.95, .82, .98], [0, 1.98, -.2, .9, 1.02], [0, 2.1, .55, .84, .98], [0, 2.25, 1.05, .62, .8], [0, 2.35, 1.35, .4, .55]],
    neck: [[0, 2.45, 1.0, .5, .62], [0, 2.62, 1.45, .46, .6], [0, 2.72, 1.85, .44, .56], [0, 2.5, 2.2, .33, .4], [0, 2.25, 2.4, .22, .26]],
    legs: [[.48, 1.45, .85, .36, .82, .04], [.48, 1.5, -1.12, .38, .85, -.05]], tail: [[0, 2.3, -1.62, .06, .06], [0, 1.8, -1.78, .04, .04], [0, 1.15, -1.75, .035, .035], [0, .85, -1.73, .06, .05]], eye: [.4, 2.68, 2.08, .035],
    extra: (G, head, part, { pv }) => { const sk = C('#887c71'); G.push(part([[0, 2.42, 2.28, .24, .24], [0, 1.95, 2.52, .19, .19], [0, 1.4, 2.58, .145, .145], [0, .9, 2.56, .11, .11], [0, .5, 2.62, .085, .085], [0, .33, 2.78, .06, .06]], { seg: 10, bone: 5, py: 2.42, pz: 2.28, wf: t => t, col: sk })); mirr(s => { head([[.17 * s, 2.15, 2.3, .06, .06], [.24 * s, 1.75, 2.52, .055, .055], [.27 * s, 1.52, 2.85, .042, .042], [.24 * s, 1.55, 3.18, .008, .008]], { col: C('#e6dcc2'), seg: 8 }); // бивень, ухо
        const e = new THREE.CircleGeometry(1, 18), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, (.42 + .1 * (x + 1) + .06 * Math.sin(y * 4)) * s, 2.42 + y * .72 - .22 * (x + 1) * .5, 1.72 - (x + 1) * .5 * (.95 + .12 * y)); } e.computeVertexNormals(); const q = e.clone(); { const a = q.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } q.computeVertexNormals(); } for (const u of [e, q]) G.push(deco(u, C('#8f8377'), 4, [0, 2.4, 1.72], s)); }); } }),
  giraffe: () => beast({ sh: 3.0, c: '#c89a5c', belly: '#dcc198', dark: '#2a1d14', leg: '#d9c3a0', legR: .92, muzzle: .35,
    body: [[0, 2.2, -.95, .08, .08], [0, 2.22, -.85, .3, .36], [0, 2.3, -.35, .4, .5], [0, 2.45, .25, .42, .58], [0, 2.62, .65, .34, .52], [0, 2.75, .9, .2, .32]],
    neck: [[0, 2.65, .62, .26, .42], [0, 3.15, .98, .2, .3], [0, 3.9, 1.32, .15, .2], [0, 4.55, 1.55, .13, .16], [0, 4.85, 1.72, .13, .16], [0, 4.78, 1.98, .1, .12], [0, 4.66, 2.24, .07, .075], [0, 4.62, 2.32, .02, .02]],
    legs: [[.22, 2.05, .6, .19, 1.12, .02], [.22, 2.0, -.72, .22, 1.15, -.1]], tail: [[0, 2.35, -.95, .04, .04], [0, 1.9, -1.08, .025, .025], [0, 1.45, -1.06, .02, .02], [0, 1.1, -1.05, .05, .04]], ear: [.1, 4.9, 1.66, .24, .1], earUp: .15, eye: [.115, 4.85, 1.82, .022],
    extra: (G, head) => { horn(head, [[.05, 4.94, 1.66, .025], [.055, 5.1, 1.62, .022], [.055, 5.16, 1.61, .032]], '#3a2618'); head([[0, 3.2, .74, .02, .05], [0, 3.95, 1.12, .02, .06], [0, 4.6, 1.38, .02, .05]], { col: C('#6e3f1f'), wf: t => .5 + t * .5 }); } }),
  zebra: () => beast({ sh: 1.35, c: '#e9e4da', belly: '#ece8df', dark: '#17130f', leg: '#e4ded2', muzzle: 1,
    body: [[0, 1.02, -.78, .05, .05], [0, 1.02, -.7, .22, .26], [0, 1.0, -.35, .29, .32], [0, .97, .05, .3, .33], [0, 1.02, .42, .25, .31], [0, 1.08, .62, .15, .22]],
    neck: [[0, 1.08, .45, .17, .27], [0, 1.34, .72, .12, .2], [0, 1.58, .92, .1, .15], [0, 1.6, 1.08, .1, .13], [0, 1.45, 1.26, .075, .09], [0, 1.33, 1.38, .06, .065], [0, 1.3, 1.42, .02, .02]],
    legs: [[.15, .92, .42, .125, .48, .01], [.15, .94, -.54, .145, .52, -.05]], tail: [[0, 1.16, -.78, .03, .03], [0, .9, -.88, .025, .025], [0, .65, -.87, .045, .04], [0, .48, -.86, .01, .01]], ear: [.05, 1.7, .95, .16, .09], earUp: 1.6, eye: [.092, 1.57, 1.12, .016],
    extra: (G, head) => head([[0, 1.36, .5, .015, .05], [0, 1.62, .72, .02, .07], [0, 1.76, .92, .015, .05]], { col: C('#241d17'), wf: t => .4 + t * .6 }) }),
  gnu: () => beast({ sh: 1.4, c: '#75685c', belly: '#574b41', dark: '#141110', leg: '#5e4a38', muzzle: 1,
    body: [[0, .98, -.8, .05, .05], [0, 1.0, -.7, .19, .24], [0, .98, -.35, .25, .3], [0, 1.0, .05, .28, .35], [0, 1.1, .4, .25, .37], [0, 1.15, .62, .16, .28]],
    neck: [[0, 1.18, .42, .19, .32], [0, 1.24, .74, .14, .23], [0, 1.24, .95, .115, .17], [0, 1.1, 1.16, .095, .12], [0, .92, 1.32, .085, .085], [0, .86, 1.37, .03, .03]],
    legs: [[.15, .9, .42, .12, .46, .01], [.15, .9, -.56, .13, .5, -.06]], tail: [[0, 1.14, -.8, .03, .03], [0, .85, -.92, .03, .03], [0, .5, -.92, .07, .05], [0, .28, -.9, .01, .01]], ear: [.08, 1.3, .92, .2, .08], earUp: -.1, eye: [.1, 1.2, 1.06, .015],
    extra: (G, head) => { horn(head, [[.05, 1.36, .98, .045], [.2, 1.32, 1.0, .04], [.31, 1.4, 1.02, .028], [.27, 1.58, 1.0, .006]], '#1c1814'); head([[0, 1.1, .5, .02, .16], [0, .95, .8, .02, .16], [0, .86, 1.05, .015, .07]], { col: C('#1a1614'), wf: t => .4 + t * .6 }); } }),
  gazelle: () => beast({ sh: .78, c: '#b98247', belly: '#ece4d6', dark: '#1b1410', leg: '#cf9f68', muzzle: .5,
    body: [[0, .6, -.42, .03, .03], [0, .61, -.36, .11, .14], [0, .59, -.12, .14, .16], [0, .6, .12, .14, .17], [0, .63, .28, .1, .14], [0, .66, .36, .06, .09]],
    neck: [[0, .65, .27, .08, .12], [0, .82, .4, .055, .075], [0, .97, .47, .05, .06], [0, .98, .56, .052, .06], [0, .91, .67, .035, .04], [0, .87, .73, .015, .015]],
    legs: [[.08, .54, .24, .06, .28, .01], [.08, .55, -.28, .07, .31, -.04]], tail: [[0, .68, -.42, .02, .02], [0, .55, -.47, .02, .02], [0, .46, -.47, .008, .008]], ear: [.03, 1.02, .47, .11, .055], earUp: 1, eye: [.046, .97, .57, .011],
    extra: (G, head) => horn(head, [[.025, 1.02, .52, .014], [.045, 1.14, .47, .012], [.06, 1.26, .47, .009], [.05, 1.36, .52, .002]], '#241a14', 5) }),
  buffalo: () => beast({ sh: 1.6, c: '#54473c', belly: '#453a31', dark: '#1d1815', leg: '#4a3f36', legR: 1.2, muzzle: 1,
    body: [[0, 1.12, -1.05, .06, .06], [0, 1.14, -.92, .3, .34], [0, 1.1, -.45, .42, .44], [0, 1.1, .1, .46, .49], [0, 1.18, .55, .4, .48], [0, 1.22, .82, .24, .34]],
    neck: [[0, 1.26, .6, .28, .4], [0, 1.28, .98, .22, .29], [0, 1.24, 1.25, .18, .23], [0, 1.05, 1.5, .15, .17], [0, .9, 1.68, .13, .12], [0, .85, 1.74, .04, .04]],
    legs: [[.25, 1.0, .58, .18, .5, .01], [.25, 1.02, -.72, .2, .55, -.05]], tail: [[0, 1.35, -1.05, .035, .035], [0, 1.0, -1.18, .025, .025], [0, .6, -1.16, .05, .04]], ear: [.16, 1.18, 1.18, .28, .13], earUp: -.45, eye: [.165, 1.18, 1.36, .02],
    extra: (G, head) => horn(head, [[.03, 1.46, 1.28, .1], [.25, 1.42, 1.26, .085], [.48, 1.25, 1.22, .06], [.6, 1.4, 1.2, .035], [.5, 1.6, 1.22, .008]], '#7a7062', 9) }),
  eland: () => beast({ sh: 1.6, c: '#b08a5e', belly: '#c7a880', dark: '#2a1f18', leg: '#a8835a', muzzle: .7,
    body: [[0, 1.15, -.95, .05, .05], [0, 1.17, -.84, .24, .3], [0, 1.13, -.4, .33, .38], [0, 1.12, .1, .36, .42], [0, 1.22, .5, .3, .42], [0, 1.28, .75, .18, .28]],
    neck: [[0, 1.3, .55, .2, .34], [0, 1.52, .86, .13, .2], [0, 1.72, 1.02, .11, .14], [0, 1.7, 1.18, .1, .12], [0, 1.55, 1.36, .07, .08], [0, 1.47, 1.46, .025, .025]],
    legs: [[.17, 1.03, .5, .14, .54, .01], [.17, 1.05, -.66, .16, .58, -.06]], tail: [[0, 1.33, -.95, .035, .035], [0, 1.0, -1.05, .025, .025], [0, .62, -1.04, .05, .04]], ear: [.08, 1.76, 1.0, .2, .09], earUp: .2, eye: [.1, 1.69, 1.18, .016],
    extra: (G, head) => horn(head, [[.05, 1.82, 1.06, .035], [.09, 2.05, .95, .028], [.13, 2.3, .82, .005]], '#2a211a') }),
  lion: () => beast({ sh: 1.05, c: '#b98c52', belly: '#cfae7c', dark: '#3a2415', leg: '#bb9058', legR: 1.25, muzzle: .25,
    body: [[0, .74, -.82, .05, .05], [0, .76, -.72, .15, .19], [0, .75, -.3, .18, .21], [0, .76, .15, .2, .25], [0, .8, .45, .17, .25], [0, .82, .6, .1, .16]],
    neck: [[0, .85, .42, .14, .2], [0, .96, .68, .13, .16], [0, 1.02, .85, .14, .15], [0, .98, 1.02, .1, .1], [0, .93, 1.14, .065, .06], [0, .92, 1.18, .02, .02]],
    legs: [[.13, .68, .4, .1, .36, .0], [.13, .7, -.56, .12, .38, -.07]], tail: [[0, .86, -.82, .03, .03], [0, .6, -1.05, .024, .024], [0, .42, -1.3, .02, .02], [0, .5, -1.5, .045, .04]], ear: [.08, 1.12, .82, .07, .07], earUp: 1, eye: [.065, 1.03, 1.03, .012],
    extra: (G, head) => { for (const [y, z, r, k] of [[.92, .58, .27, 0], [.98, .7, .26, .3], [1.03, .84, .215, .5]]) head([[0, y + .03, z - .26, r * .55, r * .6], [0, y + .01, z - .12, r * .95, r * 1.1], [0, y, z, r, r * 1.2], [0, y - .01, z + .1, r * .78, r * .86]], { seg: 22, sub: 5, wf: () => .7 + k * .6, cf: (t, p, s) => { const q = .7 + .5 * noise(Math.atan2(p[1] - y, p[0]) * 7 + k * 9, t * 3); return (k ? C(k > .4 ? '#a87238' : '#87552a') : C('#5a371c')).map(v => v * q); } }); } }),
  moose: () => beast({ sh: 1.95, c: '#4a3628', belly: '#54402f', dark: '#1d1511', leg: '#8d7d6a', legR: .95, muzzle: .5, tuft: 0,
    body: [[0, 1.42, -1.02, .06, .06], [0, 1.45, -.9, .25, .3], [0, 1.4, -.45, .32, .36], [0, 1.42, .1, .35, .42], [0, 1.55, .5, .3, .46], [0, 1.58, .78, .18, .3]],
    neck: [[0, 1.6, .58, .2, .36], [0, 1.78, .92, .15, .24], [0, 1.92, 1.18, .13, .17], [0, 1.82, 1.45, .1, .13], [0, 1.6, 1.74, .1, .11], [0, 1.52, 1.88, .1, .1], [0, 1.5, 1.93, .04, .04]],
    legs: [[.18, 1.28, .52, .14, .68, .01], [.18, 1.3, -.7, .17, .74, -.08]], tail: [[0, 1.6, -1.02, .04, .03], [0, 1.45, -1.1, .02, .02]], ear: [.09, 1.99, 1.14, .24, .1], earUp: .5, eye: [.115, 1.88, 1.36, .016],
    extra: (G, head) => { head([[0, 1.62, 1.12, .03, .05], [0, 1.42, 1.18, .05, .07], [0, 1.24, 1.2, .01, .01]], { col: C('#2a1f17') }); mirr(s => { head([[.05 * s, 2.0, 1.2, .04, .04], [.3 * s, 2.06, 1.16, .035, .035], [.5 * s, 2.14, 1.1, .05, .16], [.72 * s, 2.34, 1.02, .05, .26], [.86 * s, 2.55, .94, .03, .16]], { col: C('#a08a68') }); for (let k = 0; k < 5; k++) head([[(.5 + k * .09) * s, 2.16 + k * .09, 1.2 - k * .1, .022, .022], [(.62 + k * .11) * s, 2.32 + k * .11, 1.26 - k * .12, .004, .004]], { col: C('#c0ab88'), seg: 5 }); }); } }),
  bear: () => beast({ sh: 1.15, c: '#4b3220', belly: '#3c281a', dark: '#17100b', leg: '#38251a', legR: 1.75, muzzle: .3, tuft: 0,
    body: [[0, .82, -.98, .08, .08], [0, .85, -.85, .3, .34], [0, .82, -.4, .38, .4], [0, .84, .1, .4, .42], [0, .95, .48, .34, .42], [0, .95, .72, .22, .28]],
    neck: [[0, .96, .55, .24, .32], [0, 1.02, .85, .2, .24], [0, 1.05, 1.05, .18, .19], [0, .98, 1.25, .12, .12], [0, .92, 1.42, .075, .07], [0, .91, 1.46, .02, .02]],
    legs: [[.24, .72, .46, .15, .36, .0], [.24, .74, -.62, .18, .38, -.03]], tail: [[0, .98, -.98, .06, .05], [0, .9, -1.06, .03, .03]], ear: [.12, 1.18, 1.0, .08, .09], earUp: 1.3, eye: [.09, 1.05, 1.24, .013] }),
  boar: () => beast({ sh: .82, c: '#4a4038', belly: '#3a322b', dark: '#15110e', leg: '#2e2620', legR: .95, muzzle: .7,
    body: [[0, .55, -.62, .04, .04], [0, .56, -.53, .16, .2], [0, .55, -.2, .2, .24], [0, .57, .12, .21, .28], [0, .6, .36, .17, .26]],
    neck: [[0, .6, .25, .16, .25], [0, .6, .5, .135, .19], [0, .54, .7, .1, .12], [0, .46, .88, .055, .06], [0, .43, .96, .05, .05], [0, .43, .98, .02, .02]],
    legs: [[.11, .42, .28, .075, .21, .0], [.11, .43, -.4, .09, .24, -.03]], tail: [[0, .66, -.62, .015, .015], [0, .5, -.7, .012, .012], [0, .36, -.7, .02, .015]], ear: [.07, .74, .48, .12, .06], earUp: 1.3, eye: [.09, .6, .64, .01],
    extra: (G, head) => { horn(head, [[.05, .46, .84, .016], [.085, .5, .87, .012], [.085, .57, .85, .003]], '#e8dfc8', 5); head([[0, .84, .05, .015, .05], [0, .86, .28, .02, .06], [0, .8, .5, .012, .03]], { col: C('#1c1713'), wf: t => t * .6 }); } }),
  cow: () => beast({ sh: 1.4, c: '#8a4a2a', belly: '#e8ded0', dark: '#2a1a14', leg: '#d8cbbb', legR: 1.05, muzzle: .25,
    body: [[0, .98, -.92, .06, .06], [0, 1.02, -.8, .27, .3], [0, .96, -.35, .34, .37], [0, .95, .1, .35, .4], [0, 1.02, .5, .28, .37], [0, 1.08, .72, .17, .26]],
    neck: [[0, 1.12, .5, .18, .3], [0, 1.24, .82, .14, .2], [0, 1.36, 1.02, .125, .15], [0, 1.26, 1.24, .1, .115], [0, 1.1, 1.42, .085, .08], [0, 1.07, 1.47, .03, .03]],
    legs: [[.18, .84, .48, .13, .44, .01], [.18, .86, -.6, .15, .48, -.05]], tail: [[0, 1.2, -.92, .03, .03], [0, .85, -1.0, .02, .02], [0, .5, -.98, .045, .04]], ear: [.1, 1.4, .98, .18, .09], earUp: -.1, eye: [.105, 1.33, 1.14, .016],
    extra: (G, head) => { horn(head, [[.06, 1.48, 1.0, .03], [.16, 1.54, 1.02, .022], [.2, 1.66, 1.06, .004]], '#d8cdb4', 6); head([[0, .6, -.55, .12, .06], [0, .53, -.45, .1, .05]], { col: C('#dda9a0'), wf: () => 0 }); } }),
  dog: () => beast({ sh: .55, c: '#7a6248', belly: '#c4b094', dark: '#1c1511', leg: '#a08664', legR: 1.05, muzzle: .5, tuft: 0,
    body: [[0, .42, -.36, .03, .03], [0, .43, -.3, .09, .11], [0, .42, -.08, .095, .11], [0, .42, .12, .11, .14], [0, .45, .26, .08, .11]],
    neck: [[0, .46, .18, .075, .1], [0, .56, .3, .06, .075], [0, .62, .38, .068, .07], [0, .59, .49, .04, .042], [0, .56, .57, .024, .024], [0, .56, .59, .01, .01]],
    legs: [[.065, .36, .18, .045, .19, .0], [.065, .37, -.27, .055, .21, -.04]], tail: [[0, .5, -.36, .025, .025], [0, .6, -.46, .025, .025], [0, .72, -.44, .01, .01]], ear: [.035, .67, .36, .05, .045], earUp: 1.7, eye: [.042, .63, .45, .008] }),
  horse: () => beast({ sh: 1.6, c: '#5a3a24', belly: '#52341f', dark: '#17100c', leg: '#4a2f1d', muzzle: .5,
    body: [[0, 1.2, -.9, .06, .06], [0, 1.23, -.78, .26, .31], [0, 1.18, -.35, .31, .35], [0, 1.16, .1, .32, .37], [0, 1.22, .5, .26, .36], [0, 1.28, .72, .16, .25]],
    neck: [[0, 1.3, .5, .17, .3], [0, 1.6, .82, .12, .21], [0, 1.86, 1.02, .1, .15], [0, 1.86, 1.2, .105, .135], [0, 1.66, 1.42, .075, .09], [0, 1.52, 1.55, .065, .07], [0, 1.49, 1.59, .02, .02]],
    legs: [[.16, 1.08, .48, .13, .55, .01], [.16, 1.1, -.6, .155, .6, -.05]], tail: [[0, 1.4, -.9, .05, .05], [0, 1.05, -1.04, .07, .06], [0, .6, -1.02, .05, .04]], ear: [.045, 1.98, 1.05, .12, .06], earUp: 1.8, eye: [.095, 1.83, 1.24, .017],
    extra: (G, head) => head([[0, 1.6, .56, .02, .07], [0, 1.85, .8, .025, .08], [0, 2.02, 1.02, .02, .05]], { col: C('#120c09'), wf: t => .4 + t * .6 }) }),
  // гуанако: длинная шея, рыжая шуба, белый живот, серая голова
  guanaco: () => beast({ sh: 1.1, c: '#b0703c', belly: '#f0e6d4', dark: '#4a443f', leg: '#e2d2b8', legR: .95, muzzle: 1, tuft: 0,
    body: [[0, .86, -.6, .05, .05], [0, .88, -.52, .18, .22], [0, .85, -.2, .21, .25], [0, .85, .12, .22, .27], [0, .91, .38, .18, .25], [0, .97, .52, .11, .17]],
    neck: [[0, .96, .38, .13, .2], [0, 1.18, .58, .085, .12], [0, 1.42, .68, .07, .085], [0, 1.6, .74, .07, .08], [0, 1.6, .86, .06, .066], [0, 1.54, .99, .038, .042], [0, 1.52, 1.05, .016, .016]],
    legs: [[.11, .78, .34, .08, .42, .01], [.11, .8, -.38, .1, .45, -.05]], tail: [[0, .98, -.6, .04, .04], [0, .88, -.72, .045, .04], [0, .76, -.74, .015, .015]], ear: [.035, 1.66, .72, .13, .05], earUp: 2, eye: [.056, 1.61, .86, .012] }),
  // мул под вьюком: сумы, ящики и оранжевый тюк
  mule: () => beast({ sh: 1.42, c: '#4a3a2e', belly: '#a08c74', dark: '#17120f', leg: '#3c2f26', muzzle: .2,
    body: [[0, 1.06, -.8, .06, .06], [0, 1.09, -.7, .23, .28], [0, 1.05, -.32, .28, .32], [0, 1.03, .1, .29, .34], [0, 1.09, .45, .23, .32], [0, 1.14, .64, .14, .22]],
    neck: [[0, 1.15, .45, .15, .26], [0, 1.4, .74, .11, .18], [0, 1.62, .92, .095, .135], [0, 1.62, 1.08, .1, .13], [0, 1.44, 1.29, .072, .088], [0, 1.31, 1.42, .064, .07], [0, 1.28, 1.46, .02, .02]],
    legs: [[.145, .96, .43, .115, .48, .01], [.145, .98, -.53, .14, .53, -.05]], tail: [[0, 1.24, -.8, .035, .035], [0, .92, -.92, .03, .03], [0, .55, -.9, .045, .04]], ear: [.045, 1.73, .95, .25, .075], earUp: 2.2, eye: [.09, 1.59, 1.1, .016],
    extra: G => { const o = [0, [0, 0, 0], 0]; for (const [w, h, l, x, y, z, c] of [[.24, .5, .72, .42, 1.12, -.08, '#c8552a'], [.24, .5, .72, -.42, 1.12, -.08, '#2f6f8c'], [.62, .26, .62, 0, 1.5, -.08, '#d8a428'], [.7, .05, .8, 0, 1.38, -.08, '#7a2f24'], [.05, .06, .82, .3, 1.66, -.08, '#ddd6c4'], [.05, .06, .82, -.3, 1.66, -.08, '#ddd6c4']]) G.push(deco(new THREE.BoxGeometry(w, h, l, 2, 2, 2).translate(x, y, z), C(c), ...o)); } }),
  hippo: () => beast({ sh: 1.4, c: '#6b5a55', belly: '#8d6f66', dark: '#2e2522', leg: '#6b5a55', legR: 1.6, muzzle: 0, tuft: 0,
    body: [[0, .92, -1.4, .1, .1], [0, .95, -1.25, .42, .46], [0, .9, -.6, .62, .62], [0, .9, .1, .66, .65], [0, .98, .7, .52, .56], [0, 1.02, 1.0, .36, .4]],
    neck: [[0, 1.02, .75, .4, .44], [0, 1.04, 1.15, .33, .36], [0, 1.05, 1.45, .27, .28], [0, 1.0, 1.72, .25, .21], [0, .97, 1.98, .35, .26], [0, .95, 2.16, .34, .24], [0, .94, 2.24, .2, .14]],
    legs: [[.36, .62, .7, .2, .3, 0], [.36, .62, -.9, .22, .3, -.02]], tail: [[0, 1.0, -1.42, .05, .03], [0, .8, -1.52, .03, .02]], ear: [.18, 1.3, 1.3, .1, .06], earUp: 1.4, eye: [.17, 1.27, 1.5, .03] })
};
// ---------- вылепленные заранее виды (tools/bake.mjs, species.mjs): beasts/<вид>.js
const B64 = {}; export const loadBeasts = l => Promise.all([...new Set(l)].filter(k => BAKED.has(k) && !B64[k]).map(async k => { try { B64[k] = await import(`./beasts/${k}.js?v=70`); SPEC[k] = lite => unpack(B64[k], lite, k === 'kangaroo' ? HOP : LEG); } catch { BAKED.delete(k); } }));
export const BAKED = new Set(['elephant', 'giraffe', 'zebra', 'gnu', 'gazelle', 'buffalo', 'eland', 'lion', 'hippo', 'cow', 'dog', 'horse', 'guanaco', 'mule', 'kangaroo', 'penguin', 'seal', 'moose', 'caribou', 'bear', 'yak', 'tahr']);
const LEG = [0, 0, .5, .75, .25], HOP = [0, .5, .5, 0, 0]; // кенгуру отталкивается обеими ногами сразу
export function unpack({ piv, default: s }, lite, LG = LEG) { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)), D = new DataView(b.buffer); let o = 4; const sc = D.getUint32(0, true) / 1e6; for (let lod = 0; ; lod++) { const n = D.getUint32(o, true), m = D.getUint32(o + 4, true); o += 8; const len = n * 14 + (n * 14 % 2) + m * 2; if (lod < (lite ? 1 : 0)) { o += len; continue; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), aL = new Float32Array(n * 4), ix = new Uint16Array(m); for (let i = 0; i < n * 3; i++) pos[i] = D.getInt16(o + i * 2, true) / 32767 * sc; o += n * 6; for (let i = 0; i < n * 3; i++) nor[i] = D.getInt8(o + i) / 127; o += n * 3; for (let i = 0; i < n * 3; i++) col[i] = (b[o + i] / 255) ** 2; o += n * 3;
    // кости: 1..4 ноги (фаза и вес в одном числе), 5 голова, 6 хвост, 7 хобот, 8+ уши слона
    for (let i = 0; i < n; i++) { const k = b[o + i * 2], w = b[o + i * 2 + 1] / 255, p = piv[k]; aL.set(k === 0 ? [0, 0, 0, 0] : k < 5 ? [1, p[0], p[1], LG[k] + (1 - w) * .2] : k === 5 ? [2, p[0], p[1], w] : k === 6 ? [3, p[0], p[1], w] : k === 7 ? [5, p[0], p[1], w] : [4, p[0], p[1], p[2]], i * 4); } o += n * 2; if (n * 14 % 2) o++;
    for (let i = 0; i < m; i++) ix[i] = D.getUint16(o + i * 2, true); const g = new THREE.BufferGeometry(); for (const [k, a, c] of [['position', pos, 3], ['normal', nor, 3], ['color', col, 3], ['aL', aL, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, c)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g; } }
const pat = { // узоры считаются от положения на теле, поэтому швов между частями нет
  zebra: `float y=vO.y/1.32,z=vO.z/1.32,nk=smoothstep(.2,.36,z+(y-.85)*.35)*smoothstep(.62,.8,y),hd=smoothstep(.565,.63,z+(1.2-y)*.12)*smoothstep(.72,.8,y),hc=smoothstep(-.16,-.36,z)*smoothstep(.93,.7,y),lg=smoothstep(.63,.5,y);
    float wb=.35*sin(vO.y*19.+vO.z*13.)+.25*sin(vO.y*41.-vO.z*29.+vO.x*17.),bd=z*62.+(y-.7)*6.*sign(z-.05)*z;float hq=atan(y-.98,-(z+.02))*17.;float pb=mix(bd,-hq+4.,hc),pn=(y*.72+z*.72)*68.,pl=y*92.+abs(vO.x)*20.,pk=(y*.86-z*.5)*95.+abs(vO.x)*62.;
    float sb=sin(pb+wb),sn=sin(pn+wb),sl=sin(pl+wb),sk=sin(pk+wb);float q=mix(mix(mix(sb,sl,lg),sn,nk),sk,hd);q+=.42*smoothstep(.62,.52,y)*(1.-hd)*(1.-nk)*smoothstep(.45,.56,y)+.25*lg;float st=smoothstep(-.32,.02,q);if(diffuseColor.g>.16)diffuseColor.rgb=mix(vec3(.02,.015,.012),diffuseColor.rgb,st);`,
  giraffe: `vec3 v=vO/2.95;float leg=smoothstep(.66,.5,v.y),nk=smoothstep(1.,1.2,v.y);vec3 q=vec3(v.x,v.y,v.z)*mix(mix(13.,19.,leg),16.,nk);q.y*=mix(1.,.72,nk);vec3 ip=floor(q);float d1=9.,d2=9.;vec3 id=vec3(0.);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++)for(int c=-1;c<=1;c++){vec3 g=ip+vec3(a,b,c);vec3 h=fract(sin(vec3(dot(g,vec3(127.1,311.7,74.7)),dot(g,vec3(269.5,183.3,246.1)),dot(g,vec3(113.5,271.9,124.6))))*43758.5);float d=length(g+.12+h*.76-q);if(d<d1){d2=d1;d1=d;id=h;}else if(d<d2)d2=d;}
    float k=smoothstep(.09,.17,d2-d1)*smoothstep(.27,.44,v.y)*(1.-smoothstep(.5,.545,v.z)*step(1.4,v.y))*(1.-.85*smoothstep(.62,.5,v.y)*smoothstep(.07,.03,abs(v.x)));if(diffuseColor.g>.2&&diffuseColor.r>.3)diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.3,.17,.09),vec3(.48,.3,.16),id.x)*(1.+.35*smoothstep(.5,.1,d1)),k);`,
  elephant: 'float wr=wrk(vO*vec3(10.,22.,13.));diffuseColor.rgb*=.8+.3*wr;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.1,.05),.3*smoothstep(1.5,.1,vO.y));', hippo: 'float wr=wrk(vO*vec3(7.,9.,14.));diffuseColor.rgb*=.86+.2*wr;' };
// шерсть: наклон и густота волоса по направлению, голая кожа со складками у слона и бегемота
const SKIN = { elephant: 1, hippo: 1 }, LEN = { lion: 1.3, guanaco: 1.7, dog: 1.5, mule: 1.1, gnu: 1.1, cow: 1.1, buffalo: 1.2, bear: 2 };
const FURV = `varying vec3 vO,vN0;varying float vB;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float hn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float wrk(vec3 p){p+=1.2*vec3(hn(p*.6),hn(p*.6+9.),hn(p*.6+17.));return smoothstep(0.,.22,abs(hn(p)-.5))*.6+smoothstep(0.,.2,abs(hn(p*2.3+4.)-.5))*.4;}
  float fur(vec3 p){vec3 d=normalize(vec3(p.x*.1,-.8,-.55));float a=dot(p,d);vec3 r=p-d*a;r+=.006*sin(a*40.+p.zxy*30.);return hn(r*FD+d*a*FD*.09)*.65+hn(r*FD*2.1+d*a*FD*.16+7.)*.35;}`;
// sp - узор шкуры; cut - кусок тела: без походки, узор по исходным координатам
export const inject = (s, sp, cut, H) => { if (cut) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aV;attribute float aB;varying vec3 vO;varying float vB;').replace('#include <begin_vertex>', 'vO=aV;vB=aB;vec3 transformed=position;'); } else s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aL,aG;varying vec3 vO;varying float vB;vec3 rX(vec3 p,vec2 c,float a){float C=cos(a),S=sin(a);vec2 q=p.yz-c;return vec3(p.x,c.x+q.x*C-q.y*S,c.y+q.x*S+q.y*C);}
      vec3 pose(vec3 p,float isN){vec2 c=isN>.5?vec2(0.):aL.yz;float g=aG.x*6.2832,m=aG.y;
        if(aL.x<.5){}else if(aL.x<1.5){float ph=floor(aL.w*4.+.001)*.25,wt=1.-(aL.w-ph)*5.;float f=g+ph*6.2832,sw=sin(f)*.46*m*wt,kn=max(0.,cos(f))*.85*m*wt;float low=smoothstep(.56,.44,position.y/aL.y);if(low>0.){vec2 k=isN>.5?vec2(0.):vec2(aL.y*.5,aL.z);p=rX(p,k,(aL.z>0.?1.:.8)*kn*low);}p=rX(p,c,-sw);}
        else if(aL.x<2.5)p=rX(p,c,(aG.z>5.?-.12:aG.z)*aL.w+sin(g*2.)*.05*m*aL.w);
        else if(aL.x<3.5){float a=sin(aG.w*3.1+aG.x*2.)*.35*aL.w;p=isN>.5?p:p+vec3(a*.5,0.,0.);p=rX(p,c,m*.35*aL.w);}
        else if(aL.x<4.5){float a=sin(aG.w*2.+aG.x)*.28+.3;vec2 q=isN>.5?p.xz:p.xz-vec2(.42*aL.w,aL.z);a*=aL.w;float C=cos(a),S=sin(a);q=vec2(q.x*C-q.y*S,q.x*S+q.y*C);p.xz=isN>.5?q:q+vec2(.42*aL.w,aL.z);p=rX(p,isN>.5?vec2(0.):vec2(2.45,1.),aG.z);}
        else if(aL.x>8.5){}
        else if(aL.x>7.5){float f=g+aL.w*6.2832;if(isN<.5)p+=vec3(0.,max(0.,cos(f))*.07*m,sin(f)*.42*m);}
        else if(aL.x>5.5){float f=g+aL.w*6.2832;if(aG.z>5.&&aL.w>.75){float T=aG.z-10.,A=T<.5?-3.5*smoothstep(0.,.5,T):T<.68?mix(-3.5,-1.1,(T-.5)/.18):-1.1*(1.-smoothstep(.68,1.2,T));p=rX(p,isN>.5?vec2(0.):vec2(aL.y*.8,aL.z),-(.18+1.2*smoothstep(.1,.5,T)*(1.-smoothstep(.5,.68,T)))*smoothstep(.84,.76,position.y/aL.y));p=rX(p,c,A);}else{p=rX(p,isN>.5?vec2(0.):vec2(aL.y*.8,aL.z),-(.18+.55*m)*smoothstep(.84,.76,position.y/aL.y));p=rX(p,c,-sin(f)*.55*m);}}
        else{p=rX(p,c,(sin(aG.w*1.3)*.22+.06)*aL.w);p=rX(p,isN>.5?vec2(0.):vec2(2.45,1.),aG.z);}
        if(isN<.5)p.y+=abs(sin(g))*.03*m*aL.y*step(.5,m);return p;}`).replace('#include <begin_vertex>', 'vO=position;vB=aL.x;vec3 transformed=pose(position,0.);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=pose(normal,1.);');
    if (H) { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;varying float vB;float hh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float hn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>', `#include <color_fragment>\n{${H.pat}}`).replace('#include <roughnessmap_fragment>', 'float mq=floor(fract(vB+.02)*10.);float roughnessFactor=mq<.5?.52:mq<1.5?.88:mq<2.5?.34:.95;').replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${H.bump}`); return; }
    if (sp) furry(s, sp); };
function furry(s, sp) { const sk = SKIN[sp], fd = (150 / (LEN[sp] || 1)).toFixed(1); s.vertexShader = s.vertexShader.replace('varying vec3 vO;', 'varying vec3 vO,vN0;').replace(/vO=(\w+);/, 'vO=$1;vN0=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define FD ${fd}\n${FURV}`)
  .replace('#include <color_fragment>', `#include <color_fragment>
    float eyeK=step(dot(vColor,vec3(1.)),.0125),dst=length(vViewPosition),nr=1.-smoothstep(6.,22.,dst);{${pat[sp] || ''}}
    ${sk ? '' : 'float fu=nr>.01?fur(vO):.5;diffuseColor.rgb*=mix(1.,.62+.76*fu,nr*(1.-eyeK));'}`)
  .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(${sk ? sp === 'hippo' ? '.38+.2*hn(vO*9.)' : '.78' : '.78'},.08,eyeK);`)
  .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nif(nr>.01&&eyeK<.5){vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);float hx,hy;{${sk ? `float h0=wrk(vO*vec3(10.,22.,13.)*${sp === 'hippo' ? '1.3' : '1.'});hx=dFdx(h0)*.0045;hy=dFdy(h0)*.0045;` : `hx=dFdx(fu)*.0045;hy=dFdy(fu)*.0045;`}}vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);dt*=faceDirection;normal=normalize(abs(dt)*normal+sign(dt)*(hx*r1+hy*r2)*nr);}`)
  ; }
