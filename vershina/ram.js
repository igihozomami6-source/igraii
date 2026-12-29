// Ram 1500 TRX: 5,93 × 2,24 × 2,05 м, база 3685, шины 325/65 R18 (35 дюймов). По фото настоящей машины.
import { detail } from './detail.js?v=62';
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { makeDriver } from './driver.js?v=62';
import { kit, makeWheel } from './carmodel.js?v=62';
import { tools } from './vehicles.js?v=62';
import { Shell, rp, circ, strip } from './shell.js?v=62';
import { sheet, sweep, honey, letters, coil, screen } from './parts.js?v=62';
const PI = Math.PI, H = PI / 2, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, ga = (x, c, w) => Math.exp(-(((x - c) / w) ** 2)), cl = (x, a, b) => Math.min(b, Math.max(a, x)), P = (s, x, y, z) => [s * x, y, z];

export function buildRam(color = '#a3150f') {
  const K = kit(color, 3, .95), { paint, black, rubber, steel, dark, glass, chrome, leather, plastic, dial, lampW, lampR, lampO, revL, lens, refl, add, box, cyl, both, tube } = K;
  paint.roughness = .33; paint.metalness = .1; paint.side = THREE.DoubleSide; paint.shadowSide = THREE.BackSide;
  leather.color.set('#1d1e20');
  const M = (c, r, m = 0) => K.dirty(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, shadowSide: THREE.BackSide }));
  const clad = M('#26282b', .7), satin = M('#33363a', .44, .3), skid = M('#5b5f63', .5, .45), gloss = K.dirty(new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: .25, clearcoat: 1, clearcoatRoughness: .06 })), red = K.dirty(new THREE.MeshPhysicalMaterial({ color: '#c0140f', roughness: .35, clearcoat: .8 })), liner = M('#141516', .95);
  const t = tools(K, [0, .3, 0]), { mir, line } = t, g = new THREE.Group(), AF = 1.84, AR = -1.845, AY = -.4, put = (m, s, o) => add(m, s.geo(o));
  // ================= кабина с капотом
  const S = new Shell({
    sil: [[2.45, -.2], [2.64, -.12], [2.725, .04], [2.752, .2], [2.742, .34], [2.705, .435], [2.62, .5], [2.45, .54], [2.1, .583], [1.8, .608], [1.52, .628], [1.4, .648], [1.2, .765], [.96, .915], [.74, 1.045], [.56, 1.118], [.34, 1.153], [0, 1.17], [-.4, 1.163], [-.7, 1.145], [-.87, 1.105], [-.945, 1.02], [-.975, .86], [-.992, .64], [-1.005, .3], [-1.01, -.1], [-.995, -.23], [-.9, -.27], [.2, -.27], [1.3, -.27], [2.1, -.24]],
    hw: (z, y) => 1.0 - Math.max(0, y - .6) * .43 - Math.max(0, .62 - y) * Math.max(0, y - .3) * .06 + .014 * ga(y, .43, .1) - .03 * ga(y, .02, .16) * ss(1.3, .9, z) - Math.max(0, -y - .06) ** 2 * .7 + .045 * ga(z, AF, .5) * ss(.45, .1, y) - .05 * ss(1.4, 2.4, z) * ss(.35, .6, y),
    r: (z, y) => .075 + .055 * ss(.7, 1.1, y) + .05 * ss(2.2, 2.6, z) + .03 * ss(1.4, 2.0, z) * ss(.3, .5, y),
    mid: z => [cl(z, -.86, 2.45), z > 1.5 ? .15 : .42],
    warp: p => { const a = Math.min(1.05, Math.abs(p.x)), a2 = a * a; p.z -= a2 * (.27 * ss(1.7, 2.6, p.z) + .24 * ss(1.55, 1.3, p.z) * ss(.05, .5, p.z) * ss(.6, .66, p.y)); p.y -= a2 * (.055 * ss(.95, 1.15, p.y) + .05 * ss(.4, .6, p.y) * ss(1.3, 1.6, p.z));
      const hood = ss(1.42, 1.6, p.z) * ss(2.66, 2.3, p.z) * ss(.4, .5, p.y); p.y += hood * (.032 * ss(.62, .48, a) - .012 * ga(a, .68, .07)); return p; },
    n: 260, flat: 22, arc: 8, rings: 18
  });
  const front = (p, n) => n.z > .1 && p.z > 2, sd = (p, n) => n.x > .35, up = (p, n) => n.y > .3;
  // высота капота по редкой сетке, чтобы посадить на него воздухозаборник
  const HX = [0, .15, .3, .45], HZ = [1.5, 1.7, 1.9, 2.1, 2.3, 2.5], HG = HZ.map(z => HX.map(x => S.at('y', Math.max(.004, x), z, (p, n) => n.y > .2 && p.y < .75)?.p.y ?? .6)), hood = (x, z) => { const u = cl(Math.abs(x) / .15, 0, 2.999), v = cl((z - 1.5) / .2, 0, 4.999), i = u | 0, j = v | 0, f = u - i, h = v - j; return (HG[j][i] * (1 - f) + HG[j][i + 1] * f) * (1 - h) + (HG[j + 1][i] * (1 - f) + HG[j + 1][i + 1] * f) * h; };
  // борт кузова до вырезов: нужен расширителям арок
  const arch = (c, r, r2) => Array.from({ length: 37 }, (_, i) => { const a = .03 + (PI - .06) * i / 36, k = (Math.abs(Math.cos(a)) ** 2.7 + Math.abs(Math.sin(a)) ** 2.7) ** (-1 / 2.7); return [c + Math.cos(a) * r * k, AY + .04 + Math.sin(a) * r2 * k]; });
  const flare = (Sh, c, x0) => { const path = arch(c, .555, .555), X = path.map(([z, y]) => { const q = Sh.at('x', c + (z - c) * 1.19, AY + .04 + (y - AY - .04) * 1.19); return cl(q?.p.x ?? x0, x0 - .05, 1.03); }), bx = u => X[Math.round(u * 36)], end = u => 1 - .55 * (ss(.1, .0, u) + ss(.9, 1, u));
    mir(s => { for (const q of sweep(path, [u => [bx(u) - .03, .118 * end(u)], u => [bx(u) + .012, .108 * end(u)], [1.075, .075], [1.108, .046], [1.114, .012], [1.108, 0], [.96, -.004]], s)) add(clad, q); for (const q of sweep(path, [[.98, .012], [.62, .03]], s)) add(liner, q); }); };
  flare(S, AF, .99);
  const hole = (Sh, c) => Sh.take('x', [...arch(c, .575, .575), [c - .58, -.7], [c + .58, -.7]]); hole(S, AF);
  // стёкла
  const wsQ = (p, n) => p.z > .3 && p.z < 1.6 && p.y > .6 && n.z > .2, ws = S.take('z', rp([[-.02, .655, 0], [.815, .635, .05], [.655, 1.082, .07], [-.02, 1.118, 0]]), wsQ), wg = ws.take('z', rp([[-.02, .69, 0], [.775, .67, .05], [.63, 1.055, .06], [-.02, 1.09, 0]])); put(gloss, ws, { off: .001 }); put(K.glassF, wg, { off: -.003 });
  const W = [[[1.135, .625, .03], [1.09, .7, .05], [.53, 1.03, .09], [.17, 1.058, .02], [.17, .615, .02]], [[.035, .612, .02], [.035, 1.06, .02], [-.64, 1.043, .07], [-.735, .9, .1], [-.765, .632, .05]]];
  put(gloss, S.take('x', [[.17, .6], [.17, 1.075], [.03, 1.075], [.03, .6]], sd), { off: .001 });
  for (const q of W) { const a = S.take('x', rp(q, .03), sd), c = [q.reduce((s, v) => s + v[0], 0) / q.length, q.reduce((s, v) => s + v[1], 0) / q.length], b = a.take('x', rp(q.map(v => { const d = Math.hypot(v[0] - c[0], v[1] - c[1]); return [v[0] - (v[0] - c[0]) / d * .026, v[1] - (v[1] - c[1]) / d * .026, v[2]]; }), .03)); put(rubber, a, { off: .004, skirt: .014 }); put(glass, b, { off: -.005 }); }
  put(gloss, S.take('x', strip([[1.2, .6], [.5, .6], [-.79, .612]], .014), sd), { off: .008, skirt: .012 });
  { const back = (p, n) => n.z < -.2 && p.z < -.7, a = S.take('z', rp([[-.02, .66, 0], [.72, .66, .06], [.62, 1.03, .07], [-.02, 1.05, 0]]), back), b = a.take('z', rp([[-.02, .69, 0], [.685, .69, .05], [.595, 1.0, .06], [-.02, 1.02, 0]])); put(rubber, a, { off: .004, skirt: .014 }); put(rubber, b.take('z', strip([[.24, .6], [.24, 1.1]], .02)), { off: .004 }); put(glass, b, { off: -.005 }); }
  // нос отдельно, чтобы маска не заходила на крылья
  const Nz = S.take('x', [[2.37, -.6], [3, -.6], [3, .9], [2.43, .9], [2.4, .46], [2.375, .2]]);
  // ---------- лицо: чёрная маска, решётка, фары
  const lq = rp([[.635, .4, .02], [.99, .385, .02], [1.0, .245, .03], [.835, .222, .03], [.745, .285, .04], [.66, .292, .02]]), lamp = Nz.take('z', lq, (p, n) => p.z > 2 && n.z > -.1);
  const gp = rp([[-.02, .392, 0], [.545, .392, .03], [.635, .235, .05], [.585, .115, .04], [.44, .115, .04], [.33, .222, .06], [-.02, .222, 0]]), mp = rp([[-.02, .165, 0], [.3, .165, .05], [.39, .075, .02], [-.02, .075, 0]]), grl = Nz.take('z', gp, front), mou = Nz.take('z', mp, front);
  const mask = Nz.take('z', rp([[-.02, .475, 0], [.6, .468, .1], [1.05, .435, .02], [1.05, .205, .02], [.87, .185, .04], [.74, .25, .05], [.7, .2, .05], [.655, .04, .04], [-.02, .02, 0]]), (p, n) => p.z > 2 && n.z > -.1);
  put(dark, Nz.take('x', [[2, -.6], [3, -.6], [3, .035], [2, .035]]), { off: -.03 });
  put(satin, mask, { off: .02, skirt: .05 }); put(dark, grl, { off: -.045 }); put(dark, mou, { off: -.045 });
  const zf = Sh => { const c = new Map(); return (x, y) => { const k = Math.round(x * 25) + ',' + Math.round(y * 25); if (!c.has(k)) { const q = Sh.at('z', Math.max(.004, x), y); c.set(k, q ? q.p.z : 2.74 - .27 * x * x); } return c.get(k); }; }, G2 = (x, y) => 2.745 - .27 * x * x - .3 * Math.max(0, y - .3) ** 2;
  add(gloss, honey(gp, (x, y) => G2(x, y) - .006)); add(gloss, honey(mp, (x, y) => G2(x, y) - .012));
  mir(s => { const e = [[0, .392], [.53, .392], [.632, .24], [.588, .118], [.445, .115], [.34, .218], [0, .222]].map(([x, y]) => P(s, x, y, G2(x, y) + .014)); line(satin, e, .009); const f = [[0, .165], [.29, .165], [.385, .08]].map(([x, y]) => P(s, x, y, G2(x, y) + .012)); line(satin, f, .008); });
  for (const q of letters('RAM', .088, { wide: 1.72, depth: .02, bevel: .004 })) add(satin, q, 0, .312, G2(0, .312) + .004); for (const q of letters('RAM', .094, { wide: 1.72, depth: .006, bevel: 0 })) add(steel, q, 0, .312, G2(0, .312) + .0);
  // фара: чёрный корпус, два кубика линз, светодиодная черта и жёлтый поворотник снаружи
  put(gloss, lamp, { off: -.075 }); put(lens, lamp, { off: .012 }); put(gloss, lamp.take('z', strip([...lq, lq[0]], .014)), { off: .014, skirt: .09 });
  mir(s => { const L = (x, y, d = .03) => { const q = lamp.at('z', x, y) || Nz.at('z', x, y); const p = q ? q.p : { z: 2.75 - .27 * x * x }; return P(s, x, y, p.z - d); };
    for (const [x, y] of [[.745, .335], [.835, .33]]) { const c = L(x, y, .035), r = s * .38; add(chrome, box(.086, .062, .02, .01), ...c, 0, r); add(refl, box(.074, .05, .024, .008), c[0], c[1], c[2] + .002, 0, r); add(lampW, new THREE.SphereGeometry(.021, 18, 12), c[0], c[1], c[2] + .012); for (const k of [-1, 1]) add(steel, box(.004, .056, .034, .001), c[0] + k * s * .05, c[1], c[2] + .004, 0, r); }
    line(lampW, [L(.655, .305, .012), L(.75, .3, .012), L(.835, .24, .014), L(.955, .25, .018)], .0048); line(chrome, [L(.65, .385, .014), L(.8, .383, .014), L(.955, .374, .018)], .004);
    for (let i = 0; i < 4; i++) { const c = L(.9 + i * .022, .345 - i * .002, .03); add(lampO, box(.018, .045, .014, .004), ...c, 0, s * .5); } for (let i = 0; i < 3; i++) { const c = L(.9 + i * .03, .283, .03); add(refl, box(.024, .028, .012, .004), ...c, 0, s * .5); } });
  // ---------- капот: воздухозаборник с тремя огнями, боковые жабры, шов
  { const w = x => .27 - .02 * x, rows = [], N = 22, L = 18, z0 = 2.4, z1 = 1.72; for (let j = 0; j <= L; j++) { const v = j / L, r = []; for (let i = -N / 2; i <= N / 2; i++) { const u = i / (N / 2), wd = .285 - .07 * v, x = u * wd, z = z0 - v * (z0 - z1) - .09 * u * u * (1 - v), h = .058 * ss(1, .72, Math.abs(u)) * (1 - ss(.15, 1, v)) - .006 * ss(.9, 1, Math.abs(u)) - .004 * ss(.95, 1, v); r.push([x, hood(x, z) + h, z]); } rows.push(r); } add(paint, sheet(rows, true));
    const lip = rows[0], face = [lip.map(p => [p[0], p[1] - .004, p[2] - .012]), lip.map(p => [p[0] * .98, hood(p[0], p[2]) - .02, p[2] + .03])]; add(dark, sheet(face, true)); add(gloss, sheet([lip.map(p => [p[0], p[1] + .003, p[2] - .01]), lip.map(p => [p[0], p[1] + .001, p[2] + .012]), lip.map(p => [p[0], p[1] - .01, p[2] + .012])], true));
    for (const x of [-.1, 0, .1]) { add(lampO, box(.05, .011, .012, .004), x, hood(x, 2.39) + .043, 2.401 - x * x * 1.1); add(gloss, box(.062, .022, .012, .004), x, hood(x, 2.39) + .043, 2.396 - x * x * 1.1); } for (let i = 0; i < 9; i++) { const x = -.2 + i * .05; add(gloss, box(.004, .04, .012, .001), x, hood(x, 2.35) + .012, 2.375 - x * x * 1.2); } add(gloss, box(.42, .004, .012, .001), 0, hood(0, 2.36) + .014, 2.374);
    for (const Q of [S, Nz]) put(satin, Q.take('y', rp([[-.02, 2.6, 0], [.22, 2.58, .05], [.3, 2.36, .06], [-.02, 2.38, 0]]), up), { off: .003 });
    const vt = S.take('y', rp([[.36, 1.5, .03], [.5, 1.52, .03], [.47, 2.02, .06], [.4, 2.1, .03]]), up); put(gloss, vt, { off: .004, skirt: .01 }); mir(s => { for (let i = 0; i < 9; i++) { const z = 1.68 + i * .042, x = .43 - (z - 1.7) * .02; add(satin, box(.085 - i * .004, .006, .026, .002), s * x, hood(x, z) + .012, z, -.5); } const y = hood(.43, 1.585); add(red, box(.085, .012, .05, .005), s * .433, y + .012, 1.59); add(label('6.2', K), new THREE.PlaneGeometry(.075, .034).rotateX(-H).rotateY(0), s * .433, y + .0195, 1.59); }); }
  const gap = (Sh, ax, l, w = .009, when = sd, m = dark) => put(m, Sh.take(ax, strip(l, w), when), { off: -.003 });
  for (const Q of [S, Nz]) gap(Q, 'y', [[.905, 2.42], [.93, 2.0], [.925, 1.62], [.86, 1.46]], .01, (p, n) => n.y > .15 && p.y < .66 && p.z > 1.3); gap(Nz, 'z', [[-.01, .492], [.5, .488], [.86, .462]], .01, (p, n) => p.z > 2.2);
  put(gloss, S.take('y', rp([[-.02, 1.36, 0], [.8, 1.2, .02], [.86, 1.36, .04], [.5, 1.5, .05], [-.02, 1.52, 0]]), (p, n) => p.y > .55 && p.y < .69 && p.z > 1.15), { off: -.002 });
  // ---------- двери, пороги, ручки
  gap(S, 'x', [[1.225, .6], [1.262, .42], [1.255, -.02], [1.215, -.2]]); gap(S, 'x', [[.1, .605], [.1, -.215]]); gap(S, 'x', [[-.8, .62], [-.83, .4], [-.835, -.1], [-.8, -.2]]); gap(S, 'x', [[1.215, -.205], [.1, -.215], [-.8, -.205]]); gap(S, 'x', [[1.14, .67], [.52, 1.062], [.1, 1.09], [-.66, 1.075], [-.775, .93], [-.8, .62]], .007);
  put(gloss, S.take('x', [[1.3, -.4], [1.3, -.02], [1.26, .0], [-1.2, .06], [-1.2, -.4]], sd), { off: .004, skirt: .006 });
  const ridge = l => put(paint, S.take('x', strip(l, .016), sd), { off: .005, skirt: .01 }); 
  mir(s => { for (const z of [.33, -.61]) { const q = S.at('x', z, .435), X = s * q.p.x; add(dark, new THREE.SphereGeometry(1, 20, 12).scale(.012, .036, .06), X, .425, z - .02); add(paint, box(.034, .036, .2, .014), X + s * .024, .44, z); add(gloss, box(.03, .032, .05, .01), X + s * .014, .44, z + .122); }
    for (const q of letters('RAM', .05, { wide: 1.7, depth: .005, bevel: .001 })) add(gloss, q, s * ((S.at('x', .9, .165)?.p.x ?? .98) + .005), .165, .97, 0, s * H);
    // узкая жабра за передним крылом
    const v = S.at('x', 1.3, .33) || { p: { x: .985 } }; add(gloss, box(.012, .24, .05, .005), s * (v.p.x + .001), .28, 1.315, 0, 0, s * -.05); for (let i = 0; i < 7; i++) add(satin, box(.012, .008, .046, .002), s * (v.p.x + .007), .19 + i * .03, 1.315);
    // зеркала
    const mx = (S.at('x', 1.08, .55)?.p.x ?? .97); add(gloss, box(.09, .06, .13, .02), s * (mx - .02), .635, 1.09); line(gloss, [P(s, mx - .02, .64, 1.08), P(s, mx + .1, .665, 1.09)], .032); add(satin, box(.27, .2, .15, .06), s * (mx + .2), .74, 1.075, 0, s * .14); add(gloss, box(.275, .05, .152, .02), s * (mx + .2), .668, 1.077, 0, s * .14); add(lampO, box(.12, .02, .01, .004), s * (mx + .245), .682, 1.148, 0, s * .2); add(refl, box(.225, .15, .006, .002), s * (mx + .205), .748, .999, 0, s * .14);
    // ступенька
    add(clad, box(.2, .055, 2.12, .022), s * 1.0, -.335, .06); add(satin, box(.13, .012, .5, .004), s * 1.01, -.303, .62); add(satin, box(.13, .012, .5, .004), s * 1.01, -.303, -.42); for (let i = 0; i < 24; i++) add(rubber, box(.11, .008, .008, .002), s * 1.01, -.295, .84 - i % 12 * .04 - (i > 11 ? 1.04 : 0)); for (const z of [.9, .05, -.8]) tube(black, [s * .55, -.24, z], [s * .98, -.34, z], .022); });
  // ================= грузовая платформа
  const Bd = new Shell({
    sil: [[-1.05, -.2], [-1.04, .1], [-1.04, .5], [-1.05, .665], [-1.09, .69], [-1.6, .7], [-2.3, .71], [-2.82, .72], [-2.89, .715], [-2.925, .68], [-2.93, .6], [-2.925, .3], [-2.92, .06], [-2.9, -.1], [-2.8, -.14], [-2.4, -.2], [-1.7, -.24]],
    hw: (z, y) => 1.0 + .06 * ga(z, AR, .56) * ss(.56, .2, y) + .014 * ga(y, .43, .1) - .02 * ss(.55, .72, y) - Math.max(0, -y - .06) ** 2 * .6 - .02 * ss(-2.5, -2.93, z),
    r: () => .05, mid: z => [cl(z, -2.8, -1.17), .25], warp: p => { const a = Math.abs(p.x); p.z += a * a * .045 * ss(-2.6, -2.9, p.z); return p; }, n: 200, flat: 14, arc: 6, rings: 18 });
  flare(Bd, AR, 1.02); hole(Bd, AR); Bd.take('y', [[-.02, -1.12], [.8, -1.12], [.8, -2.84], [-.02, -2.84]], (p, n) => p.y > .5); const back = (p, n) => n.z < -.3;
  const tl = Bd.take('z', rp([[.8, .6, .02], [1.1, .6, .0], [1.1, .16, .0], [.815, .16, .03], [.835, .38, .05]]), (p, n) => p.z < -2.7 && n.z < .3), tls = Bd.take('x', [[-2.79, .6], [-3, .6], [-3, .16], [-2.83, .16]], sd);
  for (const q of [tl, tls]) { put(gloss, q, { off: -.02 }); put(lens, q, { off: .01, skirt: .03 }); }
  put(clad, Bd.take('x', [[-1.0, .685], [-1.0, .8], [-3.0, .8], [-3.0, .7], [-2, .69]]), { off: .012, skirt: .02 }); put(gloss, Bd.take('x', [[-1.0, -.5], [-1.0, .06], [-1.35, .075], [-1.35, -.5]], sd), { off: .004, skirt: .006 });
  gap(Bd, 'z', [[-.01, .165], [.79, .165], [.79, .72]], .01, back); { const e = circ(-1.24, .4, .085, 30); put(dark, Bd.take('x', strip([...e, e[0]], .008), sd), { off: -.002, sides: [1] }); }
  mir(s => { // внутренние борта, арки, крюки
    add(liner, box(.1, .5, 1.76, .01), s * .85, .44, -1.98); add(liner, box(.2, .26, .95, .05), s * .72, .31, AR); add(liner, box(.02, .56, 1.2, .004), s * .53, .02, AR); add(liner, box(.02, .6, 1.1, .004), s * .58, .06, AF); add(clad, box(.13, .02, 1.78, .006), s * .87, .705, -1.98); for (const z of [-1.2, -1.75, -2.7]) add(steel, new THREE.TorusGeometry(.026, .006, 8, 18, PI).rotateY(H), s * .795, .56, z); for (let i = 0; i < 9; i++) add(liner, box(.05, .012, 1.72, .004), s * (.05 + i * .085), .206, -1.98);
    // фонари: вертикальные светодиодные полосы
    const T = (x, y, d) => { const q = tl.at('z', x, y, back); return P(s, x, y, (q ? q.p.z : -2.9) + d); }; line(lampR, [T(.845, .565, .006), T(.955, .57, .01), T(.965, .4, .01), T(.955, .19, .01), T(.85, .185, .006)], .011); line(lampR, [T(.9, .5, .012), T(.91, .4, .012), T(.895, .27, .012)], .014); add(revL, box(.05, .045, .012, .004), ...T(.895, .22, .008)); for (let i = 0; i < 8; i++) add(lampR, box(.012, .04, .035, .004), s * .985, .22 + i * .046, -2.835);
    for (const q of letters('TRX', .075, { wide: 1.55, depth: .003, bevel: 0, gap: .1, lean: .18 })) add(gloss, q, s * (Bd.at('x', -2.5, .55).p.x + .001), .55, -2.5, 0, s * H); for (const q of letters('TRX', .083, { wide: 1.55, depth: .002, bevel: 0, gap: .08, lean: .18 })) add(red, q, s * (Bd.at('x', -2.5, .55).p.x + .0003), .55, -2.5, 0, s * H); });
  add(liner, box(1.72, .04, 1.8, .01), 0, .18, -1.98); add(liner, box(1.7, .5, .05, .01), 0, .45, -1.11); add(liner, box(1.66, .48, .05, .01), 0, .44, -2.83); add(dark, box(1.7, .5, .05), 0, .2, -1.03);
  // задний борт: крупные буквы, ручка, спойлер
  const zt = y => Bd.at('z', .3, y, back)?.p.z ?? -2.93; for (const q of letters('RAM', .17, { wide: 1.75, depth: .014, bevel: .004 })) add(satin, q, 0, .4, zt(.4) + .008, 0, PI); add(clad, box(1.72, .035, .1, .014), 0, .722, -2.885); add(gloss, box(.24, .05, .02, .01), 0, .61, zt(.6) - .004); add(dark, box(.03, .02, .02, .004), 0, .575, zt(.58) - .004); for (const q of letters('TRX', .05, { wide: 1.6, depth: .004, bevel: .001, lean: .18 })) add(red, q, -.6, .235, zt(.24) + .001, 0, PI);
  // ---------- запаска в кузове на стойке
  const spare = new THREE.Group();
  // ================= бамперы
  const F = new Shell({ sil: [[2.3, -.34], [2.55, -.375], [2.7, -.35], [2.81, -.27], [2.858, -.16], [2.872, -.04], [2.862, .04], [2.82, .08], [2.7, .092], [2.45, .09], [2.3, .08], [2.24, -.1]], hw: (z, y) => 1.075 - Math.max(0, -y - .1) * .34 - .03 * ss(0, .1, y), r: () => .055, mid: z => [cl(z, 2.32, 2.66), -.12], warp: p => { const a = Math.min(1.1, Math.abs(p.x)); p.z -= a * a * .3 * ss(2.25, 2.8, p.z); p.y += .05 * ss(.75, 1.05, a) * ss(-.1, -.36, p.y); return p; }, n: 130, flat: 26, arc: 7, rings: 12 });
  const ff = (p, n) => n.z > .1, inL = F.take('z', rp([[-.02, .035, 0], [.575, .035, .03], [.62, -.035, .03], [.56, -.125, .03], [.4, -.148, .04], [-.02, -.15, 0]]), ff), lp = rp([[.7, .0, .02], [.965, .005, .03], [.955, -.115, .03], [.72, -.115, .03]]), fog = F.take('z', lp, (p, n) => n.z > 0), hk = F.take('z', rp([[.5, -.185, .03], [.72, -.175, .03], [.7, -.29, .03], [.52, -.3, .03]]), ff), sk = F.take('z', rp([[-.02, -.158, 0], [.4, -.158, .04], [.55, -.14, .05], [.77, -.13, .04], [.79, -.24, .05], [.64, -.36, .04], [.5, -.42, 0], [-.02, -.42, 0]]), (p, n) => n.z > -.1);
  put(dark, inL, { off: -.09 }); put(dark, hk, { off: -.05 }); put(dark, fog, { off: -.04 }); put(skid, sk, { off: .014, skirt: .05 });
  const fz = (x, y) => (F.at('z', x, y, ff) || sk.at('z', x, y, ff) || inL.at('z', x, y) || fog.at('z', x, y) || hk.at('z', x, y) || { p: { z: 2.87 - .3 * x * x } }).p.z, Fz = (x, y) => 2.868 - .3 * x * x - .9 * Math.max(0, -y - .1) ** 2;
  add(gloss, honey([[.37, .03], [.57, .03], [.612, -.035], [.552, -.12], [.37, -.14]], (x, y) => Fz(x, y) - .02, { a: .02, b: .0125 }));
  mir(s => { line(satin, [P(s, 0, .037, Fz(0, .03) + .004), P(s, .57, .037, Fz(.57, .03) + .004), P(s, .618, -.035, Fz(.61, -.03) + .004), P(s, .56, -.127, Fz(.56, -.12) + .004)], .008);
    // буксирные крюки, противотуманки, выштамповки защиты
    for (const y of [-.21, -.265]) line(gloss, [P(s, .535, y, 2.7), P(s, .54, y, 2.8), P(s, .6, y, 2.825), P(s, .67, y, 2.785), P(s, .68, y, 2.68)], .013); { const e = rp([[.5, -.185, .03], [.72, -.175, .03], [.7, -.29, .03], [.52, -.3, .03]], .03, 3).map(([x, y]) => P(s, x, y, fz(x, y) + .012)); for (let i = 0; i < e.length; i++) tube(skid, e[i], e[(i + 1) % e.length], .009); }
    { const e = lp.map(([x, y]) => P(s, x, y, (fog.at('z', x, y)?.p.z ?? Fz(x, y)) + .003)); for (let i = 0; i < e.length; i++) tube(satin, e[i], e[(i + 1) % e.length], .008); } const q = fog.at('z', .84, -.055), ry = s * Math.atan2(q.n.x, q.n.z); for (let i = -1; i <= 1; i++) { add(refl, box(.05, .045, .02, .006), s * (.85 + i * .045), -.05, q.p.z - .028 - i * .022, 0, ry); add(lampW, box(.026, .014, .01, .004), s * (.85 + i * .045), -.05, q.p.z - .015 - i * .022, 0, ry); } add(gloss, cyl(.016, .02, 18), s * .752, -.055, fz(.752, -.05) - .02, H);
    add(skid, new THREE.SphereGeometry(1, 24, 12).scale(.085, .045, .016), s * .24, -.225, fz(.24, -.225) + .012, -.35); });
  add(skid, new THREE.SphereGeometry(1, 24, 12).scale(.085, .045, .016), 0, -.225, fz(0, -.225) + .012, -.35); mir(s => { for (const [x, y] of [[.12, -.18], [.36, -.18], [.12, -.3], [.38, -.3]]) add(dark, cyl(.008, .006, 10), s * x, y, fz(x, y) + .017, H); add(lampO, box(.012, .02, .06, .004), s * (F.at('x', 2.42, .02)?.p.x ?? 1.06), .02, 2.42); });
  put(clad, F);
  // лопата под бампером, защита картера
  add(skid, box(.95, .014, .75, .004), 0, -.44, 2.2, -.2); for (let i = -2; i <= 2; i++) add(dark, box(.07, .004, .3, .002), i * .16, -.43, 2.25, -.2);
  { const R = new Shell({ sil: [[-2.72, -.24], [-2.95, -.245], [-3.04, -.21], [-3.07, -.13], [-3.07, -.01], [-3.05, .06], [-2.95, .075], [-2.75, .07], [-2.68, -.05]], hw: (z, y) => 1.045 - Math.max(0, -y - .1) * .2, r: () => .04, mid: z => [cl(z, -2.94, -2.8), -.08], warp: p => { const a = Math.abs(p.x); p.z += a * a * .13 * ss(-2.8, -3.0, p.z); return p; }, n: 90, flat: 20, arc: 6, rings: 8 }), bk = (p, n) => n.z < -.2;
    const nic = R.take('z', rp([[-.02, .03, 0], [.3, .03, .03], [.27, -.17, .04], [-.02, -.17, 0]]), bk); put(dark, nic, { off: -.045 }); put(satin, R.take('y', [[.38, -2.9], [.92, -2.88], [.92, -3.04], [.38, -3.06]], up), { off: .006, skirt: .008 }); put(clad, R);
    t.plate('ГРЯЗЬ 702', 0, -.055, -3.035, .4); mir(s => { add(lampW, box(.03, .01, .01, .003), s * .23, .02, -3.05); add(red, box(.05, .1, .05, .014), s * .4, -.26, -3.04); add(dark, box(.02, .05, .054, .004), s * .4, -.265, -3.04); for (let i = 0; i < 9; i++) add(rubber, box(.03, .006, .1, .002), s * (.43 + i * .055), .082, -2.965);
      // трубы: 5 дюймов, чёрные с полированным краем
      const e = [s * .68, -.3, -2.9]; add(gloss, new THREE.CylinderGeometry(.066, .062, .3, 32, 1, true).rotateX(H), ...e); add(dark, new THREE.CylinderGeometry(.058, .058, .28, 28, 1, true).rotateX(H).scale(-1, 1, 1), ...e); add(chrome, new THREE.TorusGeometry(.062, .006, 10, 36), e[0], e[1], -3.05); add(dark, new THREE.CircleGeometry(.058, 24).rotateY(PI), e[0], e[1], -2.87); tube(steel, [s * .6, -.24, -1.2], [s * .68, -.3, -2.85], .04); });
    add(black, box(.09, .09, .2, .01), 0, -.29, -2.95); add(dark, box(.06, .06, .01, .004), 0, -.29, -3.052); }
  // ================= крыша: габаритные огни, плавник, стоп-сигнал
  { const y = z => S.at('y', .01, z, (p, n) => p.y > .9).p.y; add(gloss, new THREE.SphereGeometry(1, 20, 12).scale(.022, .055, .09), 0, y(-.5) + .006, -.5, .25); add(gloss, box(.42, .03, .05, .012), 0, y(-.8) - .012, -.86, .3); add(lampR, box(.24, .016, .012, .004), 0, y(-.8) - .02, -.888, .3); add(revL, box(.06, .016, .012, .004), .17, y(-.8) - .02, -.888, .3); }
  // ================= рама, мосты, бак
  for (const x of [.46]) both(black, () => box(.09, .17, 5.3, .02), x, -.25, -.1); for (const z of [1.2, .2, -.8, -2.6]) add(black, box(.9, .11, .1, .02), 0, -.26, z); add(dark, box(1.6, .1, 2.2), 0, -.2, .1); add(dark, box(1.0, .5, 1.1), 0, .15, 1.95); add(dark, box(1.5, .2, .1), 0, -.05, 2.36); add(black, box(.42, .3, 1.2, .08), .72, -.2, -.35 - .5); add(steel, box(.5, .16, .9, .05), 0, -.33, .7); tube(steel, [.05, -.33, .2], [.08, -.36, -1.75], .038); add(steel, cyl(.12, .7, 22), -.55, -.26, -.4, H); add(steel, new THREE.SphereGeometry(.15, 20, 14).scale(1, .9, 1.1), .1, -.36, AF); add(dark, box(1.7, .02, 1.9, .005), 0, .05, .2);
  // ================= салон
  for (const z of [.68, -.36]) { both(plastic, () => box(.03, .56, .86, .012), .93, .26, z); both(leather, () => box(.07, .06, .5, .02), .9, .36, z); }
  add(plastic, box(1.66, .2, .46, .08), 0, .49, 1.1); add(plastic, box(1.6, .12, .3, .05), 0, .55, 1.2); add(plastic, box(.46, .09, .2, .04), .45, .6, 1.0); add(black, box(.33, .13, .02, .01), .45, .59, .9); add(screen('dash'), new THREE.PlaneGeometry(.31, .103), .45, .59, .888, 0, PI); add(black, box(.24, .36, .02, .012), 0, .47, .862, .1); add(screen('map'), new THREE.PlaneGeometry(.215, .143), 0, .55, .858, .1, PI); for (let i = 0; i < 6; i++) add(steel, cyl(.009, .012, 14), -.085 + i * .034, .4, .842, H); add(dark, box(1.62, .62, .03), 0, .36, 1.3); add(dark, box(1.62, .03, .36), 0, .6, 1.15); add(plastic, box(.34, .3, 1.0, .05), 0, .16, .5); add(red, box(.05, .05, .05, .012), .06, .335, .62);
  for (const [z, xs] of [[.32, [.45, -.45]], [-.48, [.45, 0, -.45]]]) for (const x of xs) { add(leather, box(.5, .15, .52, .06), x, .22, z); add(leather, box(.49, .6, .15, .06), x, .51, z - .29, -.14); add(leather, box(.27, .15, .09, .04), x, .88, z - .355, -.1); add(red, box(.02, .5, .012, .003), x + .16, .54, z - .205, -.14); add(red, box(.02, .5, .012, .003), x - .16, .54, z - .205, -.14); }
  const sw = t.steerW(g, .45, .53, .72, .185, .42), drv = makeDriver(g, sw, [.45, .3, .39], .93, .185, .2);
  put(paint, S); put(paint, Nz); put(paint, Bd); detail('ram', K, S); t.finish(g);
  // ================= колёса, подвеска
  const mk = makeWheel(K, { sc: .445 / .43, wd: 1.0, txt: '325/65 R18  A/T', rimC: '#2b2d30', style: 'trx' }), wh = t.wheels(g, mk, 4, cyl(.18, .02, 36).rotateZ(H).translate(-.05, 0, 0));
  { const w = mk(); w.rotation.set(0, 0, H - .32); w.position.set(-.1, .43, -1.75); g.add(w); for (const s of [1, -1]) { const r = t.rod(g, .022, black); t.span(r, [s * .3 - .1, .2, -2.15], [s * .12 - .1, .5, -1.72]); } }
  const axles = [0, 1].map(i => { const a = i ? new THREE.Mesh(mergeGeometries([cyl(.055, 1.62, 16).rotateZ(H), new THREE.SphereGeometry(.17, 22, 14).scale(1, 1, .85).translate(.1, 0, 0), cyl(.11, .04, 20).rotateX(H).translate(.1, 0, -.13)].map(q => q.toNonIndexed())), black) : new THREE.Group(); a.castShadow = true; g.add(a); return a; });
  const sg = coil(.075, .0125, 6), springs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(sg, steel); m.castShadow = true; g.add(m); return m; }), bil = new THREE.MeshStandardMaterial({ color: '#c9a227', roughness: .35, metalness: .3 });
  const sh = [0, 1, 2, 3].map(() => [t.rod(g, .037, bil), t.rod(g, .014, chrome), t.rod(g, .03, black)]), arm = [0, 1, 2, 3].map(() => [t.rod(g, .026, black), t.rod(g, .026, black), t.rod(g, .02, steel)]), tie = [t.rod(g, .015, steel), t.rod(g, .015, steel)], bar = t.rod(g, .022, black);
  const update = steer => { sw.rotation.z = -steer * 7; drv(sw.rotation.z);
    for (let i = 0; i < 4; i++) { const w = wh[i].position, q = i % 2 ? -1 : 1, f = i < 2, d = f ? .05 : -.2, lo = [q * .64, w.y - .04, w.z + d], hi = [q * .58, .16, w.z + d * 1.2], md = lo.map((a, k) => a + (hi[k] - a) * .42); t.span(sh[i][0], md, hi); t.span(sh[i][1], lo, md); t.span(sh[i][2], [q * .5, -.08, w.z + d - .09], [q * .5, .14, w.z + d - .09]);
      if (f) { t.span(arm[i][0], [q * .74, w.y - .09, w.z], [q * .32, -.34, w.z + .22]); t.span(arm[i][1], [q * .74, w.y - .09, w.z], [q * .32, -.34, w.z - .24]); t.span(arm[i][2], [q * .74, w.y, w.z], [q * .15, -.36, w.z]); t.span(tie[i], [q * .72, w.y + .02, w.z + .16], [q * .3, -.28, w.z + .2]); }
      else { t.span(arm[i][0], [q * .6, w.y - .05, w.z], [q * .52, -.26, w.z + .75]); t.span(arm[i][1], [q * .42, w.y + .12, w.z], [q * .42, -.18, w.z + .6]); t.span(arm[i][2], [q * .7, w.y + .05, w.z - .1], [q * .4, -.1, w.z - .4]); } }
    t.span(bar, [.6, wh[2].position.y + .06, AR - .2], [-.5, -.2, AR - .2]); };
  return { update, group: g, wheels: wh, axles, springs, paint, lampR, lampW, revL, view: { D: 7.3, H: 2.6, menu: 7.3, ma: .62, my: .42, cab: [0, .92, .5], lamps: [.79, .33, 2.62], tail: [0, .3, -3.75], ex: [-.68, -.3, -3.2], hook: [0, -.06, 2.95], beam: 1.1 } };
}
function label(txt, K, col = '#e9ecec', font = 'italic 900 150px Arial,sans-serif') { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const q = cv.getContext('2d'); q.fillStyle = col; q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, 256, 68); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return K.dirty(new THREE.MeshStandardMaterial({ map: x, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }), .7); }
