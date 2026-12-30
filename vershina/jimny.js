// Suzuki Jimny (JB74), три двери: 3645 с запаской × 1645 × 1720 мм, база 2250, шины 195/80 R15. По фотографиям настоящей машины.
import { detail } from './detail.js?v=69';
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { makeDriver } from './driver.js?v=69';
import { kit, makeWheel } from './carmodel.js?v=69';
import { tools } from './vehicles.js?v=69';
import { Shell, rp, circ, strip } from './shell.js?v=69';
import { sheet, sweep, smooth, honey, coil, screen } from './parts.js?v=69';
const PI = Math.PI, H = PI / 2, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, cl = (x, a, b) => Math.min(b, Math.max(a, x)), P = (s, x, y, z) => [s * x, y, z];

export function buildJimny(color = '#c0d30e') {
  const K = kit(color, 3, 1.1), { paint, black, rubber, steel, dark, glass, chrome, leather, plastic, dial, lampW, lampR, lampO, revL, lens, refl, add, box, cyl, both, tube } = K;
  paint.roughness = .34; paint.metalness = .03; paint.side = THREE.DoubleSide; paint.shadowSide = THREE.BackSide; dark.side = THREE.DoubleSide; leather.color.set('#1d1f21');
  const M = (c, r, m = 0) => K.dirty(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, shadowSide: THREE.BackSide }));
  const clad = M('#2a2c2f', .72), clad2 = M('#1e2022', .6), satin = M('#3a3d40', .48, .3), liner = M('#121314', .95), gloss = K.dirty(new THREE.MeshPhysicalMaterial({ color: '#0b0c0e', roughness: .24, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide, shadowSide: THREE.BackSide })), silver = K.dirty(new THREE.MeshStandardMaterial({ color: '#d9dddf', roughness: .3, metalness: .45 })), trim = new THREE.MeshStandardMaterial({ color: '#34373a', roughness: .92, side: THREE.BackSide }), cloth = new THREE.MeshStandardMaterial({ color: '#33373b', roughness: .95 }); cloth.name = 'cabin';
  const t = tools(K, [0, .3, 0]), { mir, line } = t, g = new THREE.Group(), AF = 1.125, AR = -1.125, put = (m, s, o) => add(m, s.geo(o));
  // ================= кузов: коробка с почти отвесными стенками
  const S = new Shell({
    sil: [[1.45, -.16], [1.56, -.13], [1.636, -.05], [1.648, .06], [1.652, .2], [1.649, .33], [1.632, .398], [1.582, .428], [1.44, .452], [1.1, .496], [.86, .527], [.75, .539], [.69, .545], [.645, .566], [.605, .628], [.525, .755], [.44, .892], [.4, .945], [.35, .982], [.27, 1.01], [.12, 1.036], [-.12, 1.055], [-.5, 1.065], [-1., 1.066], [-1.36, 1.058], [-1.49, 1.038], [-1.532, 1.002], [-1.548, .92], [-1.578, .67], [-1.6, .44], [-1.61, .2], [-1.612, .05], [-1.6, -.05], [-1.5, -.12], [-1.15, -.22], [-.5, -.245], [.5, -.245], [1.1, -.22]],
    hw: (z, y) => { const low = .735 - .022 * ss(1.15, 1.65, z) - Math.max(0, -.08 - y) * .12 - .03 * ss(.4, .54, y) * ss(.66, .8, z), up = .7 - (y - .52) * .1; return low + (up - low) * ss(.42, .505, y) * ss(.8, .6, z); },
    r: (z, y) => .03 + .02 * ss(1.4, 1.55, z) + .018 * ss(.94, 1.01, y) - .008 * ss(-1.45, -1.55, z), mid: z => [cl(z, -1.44, 1.47), .14 + .3 * ss(1.05, .35, z)],
    warp: p => { const a = Math.abs(p.x), a2 = a * a; p.y -= a2 * (.03 * ss(.76, .95, p.z) * ss(.37, .44, p.y) + .03 * ss(1.0, 1.04, p.y)); p.y += .011 * ss(.515, .485, a) * ss(.8, .92, p.z) * ss(1.58, 1.46, p.z) * ss(.4, .44, p.y); p.z -= a2 * (.09 * ss(1.48, 1.63, p.z) + .06 * ss(.74, .67, p.z) * ss(.33, .39, p.z) * ss(.55, .59, p.y)); p.z += a2 * .02 * ss(-1.45, -1.55, p.z); return p; },
    n: 320, flat: 22, arc: 7, rings: 30 });
  const front = (p, n) => n.z > .2 && p.z > 1.36, sd = (p, n) => n.x > .4, up = (p, n) => n.y > .3, back = (p, n) => n.z < -.3, X = (z, y, d = .73) => S.at('x', z, y)?.p.x ?? d;
  const gap = (Sh, ax, l, w = .007, when = sd, m = dark) => put(m, Sh.take(ax, strip(l, w), when), { off: -.004, skirt: -.0045 });
  // точки кузова, снятые до вырезов
  const xH = X(-.42, .325), xM = X(.74, .235), xD = [X(.4, .3), X(.0, .3)], gy = z => S.at('x', z, .94)?.p.x ?? .645;
  // ================= арки: гранёные чёрные расширители
  const secF = [[.7, .02], [.8, .02], [.8225, .008], [.8225, -.052], [.814, -.064], [.7, -.03]];
  const fp = smooth([[1.505, -.07], [1.335, .165, .08], [.935, .165, .08], [.715, -.27]], .025), rpth = smooth([[-.7, -.27], [-.95, .165, .08], [-1.385, .165, .08], [-1.52, -.075]], .025);
  { const hole = (pt) => [...pt.map(([z, y]) => [z, y]), [pt.at(-1)[0], -.75], [pt[0][0], -.75]]; S.take('x', hole(fp), (p, n) => p.x > .3); S.take('x', hole(rpth), (p, n) => p.x > .3); }
  // sweep кладёт сечение наружу от арки: вынос d растёт от кромки к кузову
  const secO = [[.70, .114], [.772, .114], [.806, .104], [.8225, .086], [.8225, .008], [.814, -.004], [.72, -.006], [.6, .0]];
  mir(s => { for (const pt of [fp, rpth]) sweep(pt, secO, s).forEach((q, i) => add(i === 6 ? liner : clad, q));
    for (const [pt, A] of [[fp, AF], [rpth, AR]]) { const L = pt.map(([z, y]) => [z, y]); add(liner, sheet(L.map(([z, y]) => [P(s, .74, y + .004, z), P(s, .44, y + .03, z)]), true, s < 0)); add(liner, box(.02, .5, .84, .004), s * .45, -.03, A); }
    // порог между арками
    add(clad, box(.09, .075, 1.18, .02), s * .742, -.245, .01); add(clad2, box(.05, .014, 1.12, .004), s * .755, -.205, .01); });
  // ================= чёрная крыша с водосточным желобом
  const top = S.take('x', [[.6, .952], [.6, 1.3], [-2, 1.3], [-2, .97], [.34, .97], [.37, .952]]);
  for (const x of [.2, .42]) put(gloss, top.take('y', strip([[x, .16], [x, -1.36]], .05), up), { off: .006, skirt: .008 });
  { const c = smooth([[0, .402], [.632, .377, .05], [.653, -1.522, .035], [0, -1.538]], .025), n = c.length, y = z => .969 - .012 * ss(.25, .39, z), N = c.map((_, i) => { if (!i) return [0, 1]; if (i === n - 1) return [0, -1]; const a = c[i - 1], b = c[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    mir(s => add(gloss, sheet([[-.012, -.012], [.012, -.012], [.017, -.005], [.016, .011], [.009, .013], [.007, .003], [-.014, .006]].map(([d, h]) => c.map(([x, z], i) => P(s, Math.max(0, x + N[i][0] * d), y(z) + h, z + N[i][1] * d))), true))); }
  // антенна
  add(black, cyl(.02, .02, 18, .03), -.43, 1.056, -1.27); tube(black, [-.43, 1.06, -1.27], [-.43, 1.27, -1.37], .0055); add(black, new THREE.SphereGeometry(.007, 10, 8), -.43, 1.27, -1.37);
  // ================= стёкла
  const frame = (Sh, ax, q, when, m1, w, o = .003) => { const a = Sh.take(ax, rp(q, .035), when), c = [q.reduce((s, v) => s + v[0], 0) / q.length, q.reduce((s, v) => s + v[1], 0) / q.length], sg = Math.sign, b = a.take(ax, rp(q.map(v => [v[0] - sg(v[0] - c[0]) * w * (v[3] ?? 1), v[1] - sg(v[1] - c[1]) * w, v[2]]), .03)); put(m1, a, { off: o, skirt: .016 }); return b; };
  { const a = S.take('z', rp([[-.02, .55, 0], [.664, .55, .035], [.612, .935, .045], [-.02, .942, 0]]), (p, n) => p.z > .33 && p.z < .72 && p.y > .54 && n.z > .2), b = a.take('z', rp([[-.02, .576, 0], [.638, .576, .035], [.59, .913, .04], [-.02, .92, 0]])); put(gloss, a, { off: .003, skirt: .01 }); put(K.glassF, b, { off: -.004 }); }
  // боковые: у переднего нижняя кромка со ступенькой под зеркалом
  const W1 = [[.505, .448, .02], [.262, .904, .04], [-.49, .91, .035], [-.49, .494, .035], [.045, .494, .03], [.155, .448, .03]], W2 = [[-.7, .51, .04], [-.7, .908, .04], [-1.335, .905, .05], [-1.35, .51, .05]];
  { const a = S.take('x', rp(W1, .03), sd), b = a.take('x', rp([[.466, .469, .02], [.246, .883, .035], [-.469, .889, .03], [-.469, .515, .03], [.052, .515, .025], [.162, .469, .025]], .03)); put(rubber, a, { off: .003, skirt: .014 }); put(glass, b, { off: -.005 }); }
  put(glass, frame(S, 'x', W2, sd, rubber, .022), { off: -.005 });
  // заднее стекло в широкой чёрной окантовке
  put(glass, frame(S, 'z', [[-.02, .505, 0, 0], [.578, .505, .05], [.56, .905, .07], [-.02, .912, 0, 0]], back, gloss, .038), { off: -.004 });
  // ================= швы: капот, двери, крылья
  gap(S, 'x', [[1.645, .375], [1.4, .382], [.775, .398]]); gap(S, 'x', [[.775, .398], [.75, .45], [.705, .507]]); gap(S, 'x', [[.6, .42], [.6, -.12], [.592, -.16], [.56, -.185]]); gap(S, 'x', [[.6, .42], [.555, .55], [.325, .94]]); gap(S, 'x', [[.328, .94], [-.59, .946]]); gap(S, 'x', [[-.595, .95], [-.595, -.12], [-.585, -.16], [-.555, -.185]]); gap(S, 'x', [[.56, -.185], [-.555, -.185]]); gap(S, 'y', [[-.02, .735], [.665, .715]], .008, up); gap(S, 'z', [[-.02, .39], [.74, .375]], .008, front);
  // выштамповки: полка под окнами и ступенька внизу двери
  put(paint, S.take('x', [[.64, .02], [-.66, .02], [-.66, -.4], [.64, -.4]], sd), { off: .009, skirt: .014 }); gap(S, 'x', [[.64, .026], [-.66, .026]], .003);
  // ================= решётка: чёрная вставка, пять прорезей, круглые фары
  const PN = [[-.02, .36, 0], [.683, .351, .05], [.694, .275, .02], [.672, .151, .045], [-.02, .137, 0]], panel = S.take('z', rp(PN), front), gz = (x, y) => (panel.at('z', Math.max(.004, x), y))?.p.z ?? 1.638;
  const LX = .535, LY = .253, slot = i => { const w = .0475, c = i * .137; return [[c + w, .327, .012], [c - w, .327, .012], [c - w, .179, .012], [c + w, .179, .012]].map(v => i ? v : [Math.max(-.02, v[0]), v[1], v[0] < 0 ? 0 : v[2]]); };
  const G0 = [0, 1, 2].map(i => gz(i * .137, .253));
  for (const i of [0, 1, 2]) { const q = rp(slot(i)), h = panel.take('z', q); put(dark, h, { off: -.075, skirt: -.055 });
    const c = i * .137, w = .0475, y0 = .179, y1 = .327, e = smooth([[c, y1], [c + w, y1, .016], [c + w, y0, .016], [c - w, y0, .016], [c - w, y1, .016], [c, y1]], .01), rg = d => e.map(([x, y]) => [x + (c - x) / w * d, y + ((y0 + y1) / 2 - y) / ((y1 - y0) / 2) * d]);
    for (const s of i ? [1, -1] : [1]) add(satin, sheet([[-.006, -.02], [-.005, -.008], [-.001, -.003], [.004, -.006], [.006, -.045]].map(([d, z]) => rg(d).map(([x, y]) => P(s, x, y, G0[i] + z))), true));
    for (const s of i ? [1, -1] : [1]) for (let k = 0; k < 4; k++) add(clad2, box(.092, .006, .02, .002), s * c, .205 + k * .032, G0[i] - .055); }
  const lampHole = panel.take('z', rp(circ(LX, LY, .1035, 40), 0)); put(liner, lampHole, { off: -.09, skirt: -.074 });
  const sigH = panel.take('z', rp(circ(.652, .297, .027, 24), 0)); put(liner, sigH, { off: -.03, skirt: -.014 });
  put(clad2, panel, { off: -.016, skirt: -.02 });
  { const pt = rp(PN.map(v => v)).filter(p => p[0] > 0); const e = smooth([[0, .36], [.683, .351, .05], [.694, .275, .02], [.672, .151, .045], [0, .137]], .02); mir(s => add(gloss, sheet([[0, .003], [.004, .004], [.009, .001], [.011, -.014]].map(([d, z]) => e.map(([x, y]) => { const u = Math.hypot(x - .33, (y - .249) * 3) || 1; return P(s, Math.max(0, x - (x > .6 ? d : 0)), y - Math.sign(y - .249) * d, (S.at('z', Math.min(.69, x + .004), y + Math.sign(y - .249) * .012, front)?.p.z ?? gz(Math.min(x, .66), .253)) + z - .004); })), true))); }
  mir(s => { const z = gz(LX, LY) - .012, yaw = s * .1;
    add(gloss, new THREE.TorusGeometry(.099, .0085, 14, 60), s * LX, LY, z + .008, 0, yaw); add(gloss, new THREE.CylinderGeometry(.099, .09, .07, 48, 1, true).rotateX(H), s * LX, LY, z - .028); add(gloss, new THREE.CircleGeometry(.096, 48), s * LX, LY, z - .06);
    // линза прожектора, светящееся кольцо, стекло
    add(refl, new THREE.LatheGeometry([[.05, 0], [.137, .012], [.078, .032], [.09, .056]].map(q => new THREE.Vector2(...q)), 48).rotateX(H), s * LX, LY, z - .054); add(chrome, new THREE.TorusGeometry(.047, .005, 10, 44), s * LX, LY, z - .022); add(gloss, cyl(.047, .034, 36).rotateX(H), s * LX, LY, z - .042); add(lampW, new THREE.SphereGeometry(.039, 28, 14, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .55), s * LX, LY, z - .028); add(lampW, new THREE.TorusGeometry(.085, .0042, 8, 56), s * LX, LY, z - .004); add(gloss, box(.17, .008, .012, .003), s * LX, LY - .052, z - .02); add(lens, new THREE.SphereGeometry(.097, 40, 12, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .3), s * LX, LY, z + .002, 0, yaw);
    const q = gz(.652, .297) - .014; add(gloss, new THREE.TorusGeometry(.0265, .0035, 10, 32), s * .652, .297, q + .006, 0, s * .14); add(lampO, new THREE.SphereGeometry(.0245, 24, 10, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .5), s * .652, .297, q, 0, s * .14); });
  // ================= капот: форсунки, упоры; зеркала, ручки, повторители
  const hy = (x, z) => S.at('y', Math.max(.004, x), z, (p, n) => n.y > .2 && p.y < .6)?.p.y ?? .49;
  put(clad2, S.take('y', [[-.02, .725], [.66, .705], [.66, .62], [-.02, .63]], (p, n) => p.y < .58 && p.y > .48 && n.y > .1), { off: .003 }); for (let i = 0; i < 14; i++) both(dark, () => box(.026, .004, .032, .001), .03 + i * .044, hy(.3, .69) + .004, .69);
  mir(s => { add(black, box(.034, .013, .024, .005), s * .27, hy(.27, .81) + .005, .81); add(steel, cyl(.0035, .008, 8), s * .27, hy(.27, .81) + .013, .817);
    add(black, box(.02, .045, .12, .01), s * (X(.46, .41, .71) + .002), .465, .46, 0, 0, s * -.05); line(black, [P(s, .7, .47, .455), P(s, .785, .493, .46)], .019); add(gloss, box(.178, .168, .085, .032), s * .872, .573, .46, 0, s * .12); add(clad2, box(.162, .15, .02, .02), s * .872, .573, .416, 0, s * .12); add(refl, box(.142, .128, .006, .002), s * .871, .573, .4045, 0, s * .12); add(clad2, box(.1, .03, .07, .012), s * .84, .487, .462, 0, s * .12);
    // ручка двери: крашеная скоба над выемкой, замок
    add(dark, box(.006, .05, .125, .018), s * (xH - .001), .337, -.42); line(paint, [P(s, xH - .002, .343, -.35), P(s, xH + .03, .345, -.375), P(s, xH + .03, .345, -.47), P(s, xH - .002, .343, -.495)], .0115); add(paint, box(.014, .03, .1, .006), s * (xH + .031), .345, -.422); add(steel, cyl(.009, .006, 16).rotateZ(H), s * (xH + .002), .337, -.525);
    add(black, new THREE.SphereGeometry(.021, 20, 10).scale(.3, .8, 1), s * xM, .235, .74); add(lampO, new THREE.SphereGeometry(.016, 18, 10).scale(.45, .75, 1), s * (xM + .002), .235, .74);
    // передний брызговик, болты расширителей
    for (const [pt, k] of [[fp, [.14, .5, .86]], [rpth, [.14, .5, .86]]]) for (const f of k) { const [z, y] = pt[Math.round((pt.length - 1) * f)]; add(dark, cyl(.006, .004, 8).rotateZ(H), s * .8232, y + .035, z); } });
  // ================= корма: распашная дверь, петли справа, запаска, эмблемы
  { const bz = (x, y) => S.at('z', Math.abs(x), y, back)?.p.z ?? -1.62; gap(S, 'z', [[.682, .02], [.682, .4], [.654, .52], [.625, .955]], .008, back); gap(S, 'z', [[-.01, .02], [.682, .02]], .009, back); gap(S, 'z', [[-.01, .955], [.625, .955]], .008, back); put(paint, S.take('z', strip([[-.02, .44], [.676, .44]], .012), back), { off: .004, skirt: .008 });
    for (const y of [.565, .15]) { const z = bz(.63, y); add(black, box(.115, .092, .024, .01), -.628, y, z - .01); add(black, cyl(.0155, .1, 18), -.683, y, z - .02); for (const k of [-.026, .026]) add(dark, cyl(.007, .008, 6).rotateX(H), -.61, y + k, z - .024); }
    { const z = bz(.5, .33); add(dark, box(.124, .05, .008, .01), .51, .324, z - .002); add(paint, box(.128, .026, .018, .008), .51, .342, z - .01); add(steel, cyl(.009, .006, 16).rotateX(H), .425, .325, z - .008); }
    { const z = bz(0, .934); add(dark, box(.166, .036, .012, .012), 0, .934, z - .002); add(lampR, box(.146, .022, .014, .008), 0, .934, z - .007); add(dark, cyl(.007, .008, 12).rotateX(H), .12, .934, z - .004); }
    add(black, box(.06, .05, .045, .014), -.02, .525, bz(0, .525) - .02); tube(black, [-.02, .527, bz(0, .527) - .035], [.4, .562, bz(.4, .567) - .016], .0075); add(rubber, box(.4, .014, .012, .003), .24, .575, bz(.2, .567) - .012, 0, 0, .085);
    // кронштейн запаски
    add(black, box(.3, .3, .05, .02), 0, .33, -1.63); add(black, cyl(.075, .07, 28).rotateX(H), 0, .33, -1.67); }
  // ================= бамперы: толстый чёрный пластик со скошенными углами
  const bump = (z0, z1, y0, y1, hw, k, r = .035) => { const f = Math.sign(z1 - z0); return new Shell({ sil: [[z0, y0], [(z0 + z1) / 2, y0 - .004], [z1 - f * .045, y0 + .01], [z1 - f * .008, y0 + .06], [z1, (y0 + y1) / 2], [z1 - f * .004, y1 - .05], [z1 - f * .022, y1 - .012], [z1 - f * .05, y1], [(z0 + z1) / 2, y1 + .001], [z0, y1 - .002], [z0 - f * .008, (y0 + y1) / 2]], hw: () => hw, r: () => r, mid: z => [cl(z, Math.min(z0, z1) + .06, Math.max(z0, z1) - .06), (y0 + y1) / 2], warp: p => { const a = Math.abs(p.x); p.z -= f * k * ss(.5, hw + .02, a) * ss(z0, z1, p.z); p.y += .07 * ss(.5, hw, a) * ss((y0 + y1) / 2, y0, p.y); return p; }, n: 110, flat: 30, arc: 6, rings: 10 }); };
  { const F = bump(1.47, 1.765, -.32, .05, .829, .1, .04), ff = (p, n) => n.z > .2, fz = (x, y) => F.at('z', x, y, ff)?.p.z ?? 1.78, zf = fz(.6, -.1), zc = fz(.05, -.1);
    const mid = F.take('z', rp([[-.02, -.085, 0], [.3, -.085, .025], [.33, -.27, .03], [-.02, -.275, 0]]), ff), pock = F.take('z', rp([[.44, -.045, .03], [.735, -.04, .04], [.72, -.17, .04], [.47, -.19, .03]]), ff);
    put(dark, mid, { off: -.15, skirt: -.14 }); put(clad2, pock, { off: -.02, skirt: -.02 }); put(satin, F.take('x', [[1.4, -.4], [1.9, -.4], [1.9, -.292], [1.4, -.292]]), { off: .002 }); put(clad, F);
    mir(s => { // круглые противотуманки
      add(gloss, new THREE.TorusGeometry(.05, .008, 10, 40), s * .6, -.108, zf - .012, 0, s * .16); add(refl, new THREE.LatheGeometry([[.008, 0], [.028, .008], [.046, .03]].map(q => new THREE.Vector2(...q)), 32).rotateX(H), s * .6, -.108, zf - .036); add(lampW, new THREE.SphereGeometry(.015, 14, 8), s * .6, -.108, zf - .024); add(lens, new THREE.SphereGeometry(.047, 28, 8, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .25), s * .6, -.108, zf - .01);
      add(dark, cyl(.012, .004, 16).rotateX(H), s * .4, -.015, fz(.4, -.015) + .001); });
    t.plate('4×4', 0, -.026, zc + .008, .36, false); add(black, box(.38, .1, .012, .006), 0, -.026, zc); }
  { const R = bump(-1.44, -1.705, -.237, .010, .829, .07, .035), rb = (p, n) => n.z < -.2, rz = (x, y) => R.at('z', Math.abs(x), y, rb)?.p.z ?? -1.7;
    const zp = rz(.05, -.122), Lp = R.take('z', rp([[.39, -.055, .012], [.712, -.055, .02], [.7, -.104, .02], [.672, -.150, .02], [.395, -.155, .012]]), rb), cen = R.take('z', rp([[-.02, -.042, 0], [.335, -.042, .02], [.335, -.217, .02], [-.02, -.217, 0]]), rb);
    put(liner, Lp, { off: -.03, skirt: -.03 }); put(clad2, cen, { off: -.018, skirt: -.018 });
    // фонари: красный, поворотник, задний ход справа, противотуманный слева
    const L2 = Lp.take('z', [[.558, 0], [.9, 0], [.9, -.5], [.558, -.5]]), Lm = Lp.take('z', [[.472, 0], [.558, 0], [.558, -.5], [.472, -.5]]); put(lampR, L2, { off: -.012, skirt: .012 }); put(refl, Lm, { off: -.016 }); add(lampR, Lp.geo({ off: -.012, skirt: .012, sides: [1] })); add(refl, Lp.geo({ off: -.016, sides: [-1] }));
    mir(s => { const z = rz(.515, -.104) + .02; add(lampO, new THREE.SphereGeometry(.021, 18, 10).scale(1, 1, .5), s * .515, -.104, z - .004); for (const x of [.47, .56]) add(gloss, box(.004, .09, .014, .001), s * x, -.104, rz(x, -.104) + .009); for (const y of [-.078, -.104, -.130]) { const q = x => rz(x, y) + .0115; tube(liner, P(s, .572, y, q(.572)), P(s, .69 - (y < -.112 ? .02 : 0), y, q(.68)), .0013); } }); add(revL, new THREE.SphereGeometry(.024, 18, 10).scale(1, 1, .5), -.43, -.104, rz(.43, -.104) + .014);
    mir(s => { const e = [[.39, -.055], [.712, -.055], [.7, -.104], [.672, -.150], [.395, -.155]].map(([x, y]) => P(s, x, y, rz(x, y) + .001)); for (let i = 0; i < 5; i++) tube(clad2, e[i], e[(i + 1) % 5], .0045); });
    put(clad, R); t.plate('4×4', 0, -.127, zp + .008, .37); add(black, box(.39, .1, .01, .004), 0, -.127, zp + .015); add(black, box(.2, .02, .03, .006), 0, -.062, zp - .0); both(lampW, () => box(.03, .006, .01, .002), .05, -.073, zp - .006);
    mir(s => { line(paint, [P(s, .4, -.202, -1.52), P(s, .4, -.272, -1.58), P(s, .4, -.282, -1.63), P(s, .4, -.242, -1.65)], .011); }); }
  // ================= рама, днище, выхлоп
  both(black, () => box(.065, .11, 3.05, .012), .38, -.315, -.02); for (const z of [1.45, .55, -.5, -1.45]) add(black, box(.76, .075, .08, .012), 0, -.315, z); add(dark, box(1.36, .06, 1.15), 0, -.27, .02); add(dark, box(.82, .42, .8), 0, .06, 1.08); add(dark, box(1.3, .4, .06), 0, .02, 1.45); add(dark, box(.84, .04, 1.1), 0, -.2, -1.05); add(satin, box(.5, .015, .5, .005), 0, -.37, 1.3, .1); tube(steel, [-.25, -.34, .35], [-.5, -.36, -.6], .023); tube(steel, [-.5, -.36, -.6], [-.5, -.2, -1.1], .023); tube(steel, [-.5, -.2, -1.1], [-.52, -.38, -1.66], .023); add(steel, cyl(.075, .36, 24).rotateX(H).scale(1.3, .8, 1), -.3, -.33, -.25); add(steel, new THREE.CylinderGeometry(.027, .027, .09, 20, 1, true).rotateX(H), -.52, -.382, -1.69);
  // ================= салон по фотографии: прямая полка, приборы в квадратах, экран на панели
  { add(plastic, box(1.26, .1, .22, .03), 0, .4, .47); add(plastic, box(1.2, .09, .2, .02), 0, .398, .565); add(plastic, box(1.28, .13, .16, .02), 0, .31, .44); add(satin, box(.62, .018, .02, .005), -.31, .345, .357); add(black, box(.58, .06, .02, .008), -.32, .305, .357);
    add(plastic, box(.37, .1, .12, .015), .34, .452, .41); for (const s of [1, -1]) { add(gloss, box(.115, .092, .014, .006), .34 + s * .072, .45, .347); add(satin, box(.125, .102, .01, .008), .34 + s * .072, .45, .352); } add(screen('dash', '#ff5a22'), new THREE.PlaneGeometry(.255, .082), .34, .45, .338, 0, PI);
    add(gloss, box(.215, .135, .03, .008), 0, .5, .385, -.08); add(screen('map', '#ff5a22'), new THREE.PlaneGeometry(.175, .108), 0, .5, .3675, -.08, PI);
    for (const s of [1, -1]) { add(gloss, box(.082, .055, .016, .006), s * .064, .395, .352); for (let i = 0; i < 4; i++) add(satin, box(.072, .004, .012, .001), s * .064, .377 + i * .012, .345); add(satin, new THREE.TorusGeometry(.043, .008, 10, 30), s * .575, .43, .362); for (const a of [0, H]) add(black, box(.074, .007, .012, .002).rotateZ(a), s * .575, .43, .362); } add(lampR, box(.018, .022, .008, .003), 0, .4, .342);
    add(plastic, box(.25, .2, .12, .02), 0, .27, .4); for (const x of [-.075, 0, .075]) { add(satin, new THREE.TorusGeometry(.027, .005, 8, 28), x, .315, .334); add(black, cyl(.022, .024, 24).rotateX(H), x, .315, .328); add(chrome, box(.004, .018, .004, .001), x, .322, .314); } for (let i = 0; i < 5; i++) add(gloss, box(.03, .022, .012, .004), -.072 + i * .036, .245, .336);
    add(plastic, box(.21, .16, .8, .03), 0, .0, -.05); add(cloth, new THREE.CylinderGeometry(.022, .065, .1, 4).rotateY(PI / 4), 0, .125, .2); tube(chrome, [0, .16, .2], [0, .25, .185], .007); add(black, new THREE.SphereGeometry(.026, 20, 14).scale(1, 1.15, 1), 0, .265, .183); add(cloth, new THREE.CylinderGeometry(.018, .045, .07, 4).rotateY(PI / 4), -.03, .11, .03); tube(chrome, [-.03, .13, .03], [-.03, .19, .02], .006); add(black, new THREE.SphereGeometry(.02, 16, 12), -.03, .2, .018); tube(black, [.06, .1, -.16], [.06, .19, .02], .013); add(lampR, box(.012, .02, .008, .002), .06, .13, -.2);
    line(satin, [P(-1, .16, .36, .335), P(-1, .18, .375, .32), P(-1, .5, .375, .32), P(-1, .52, .36, .335)], .009);
    add(dark, box(1.36, .03, 2.24, .005), 0, -.08, -.4); add(dark, box(1.4, .8, .03, .005), 0, .13, .69); add(plastic, box(1.3, .09, .2, .02), 0, .472, .585); both(plastic, () => box(.022, .62, .1, .01), .69, .14, .655);
    mir(s => { add(plastic, box(.022, .55, 1.08, .01), s * .678, .17, .05); add(satin, box(.03, .03, .42, .01), s * .655, .28, .02); add(cloth, box(.045, .05, .36, .015), s * .652, .21, -.05); add(gloss, box(.012, .06, .1, .01), s * .662, .33, .3); add(plastic, box(.022, .55, .95, .01), s * .678, .17, -1.05); });
    for (const x of [.34, -.34]) { add(leather, box(.45, .13, .46, .05), x, .07, -.05); add(cloth, box(.3, .012, .38, .004), x, .137, -.04); add(leather, box(.44, .54, .12, .05), x, .34, -.32, -.17); add(cloth, box(.29, .42, .012, .004), x, .345, -.256, -.17); add(leather, box(.24, .15, .08, .03), x, .68, -.39, -.1); for (const k of [.05, -.05]) tube(chrome, [x + k, .57, -.37], [x + k, .64, -.385], .006); }
    add(leather, box(1.1, .12, .42, .05), 0, .08, -.86); for (const x of [.28, -.28]) { add(leather, box(.52, .46, .11, .04), x, .3, -1.08, -.15); add(leather, box(.22, .12, .07, .03), x, .58, -1.12); }
    add(black, box(.2, .055, .03, .014), 0, .86, .36); add(refl, box(.185, .042, .004, .001), 0, .86, .342); tube(black, [0, .88, .37], [0, .92, .41], .006); for (const s of [1, -1]) add(cloth, box(.4, .012, .14, .004), s * .3, .935, .31, -.2); }
  const sw = t.steerW(g, .34, .42, .27, .172, .36); const drv = makeDriver(g, sw, [.34, .14, -.05], .85, .172, .18);
  put(paint, S); put(gloss, top); { const T = new Shell({ tris: S.t.filter(q => q.every(v => v.n.y < .9)) }).take('x', [[-1.8, .36], [.55, .36], [.575, .575], [.64, .575], [.36, 1.1], [-1.8, 1.1]]).t; trim.name = 'trim'; add(trim, new Shell({ tris: T.concat(top.t) }).geo({ off: -.022 })); } detail('jimny', K, S); t.finish(g);
  // ================= колёса, неразрезные мосты на трёх рычагах, пружины
  const mk = makeWheel(K, { sc: .347 / .43, wd: .78, txt: '195/80 R15  96S', rimC: '#565a5e', style: 'jim', tread: 'ht' }), wh = t.wheels(g, mk, 4, cyl(.13, .018, 34).rotateZ(H).translate(-.03, 0, 0));
  { const w = mk(); w.rotation.y = H; const G = new THREE.Group(); G.add(w); // запаска в жёстком чехле с ручкой
    const cv = new THREE.Mesh(mergeGeometries([new THREE.LatheGeometry([[0, .03], [.1, .029], [.185, .02], [.212, .008], [.221, -.012], [.221, -.03]].map(q => new THREE.Vector2(...q)), 64).rotateX(-H).translate(0, 0, -.098), new THREE.TorusGeometry(.219, .006, 10, 64).translate(0, 0, -.108)].map(q => { q = q.toNonIndexed(); return q; })), gloss), hd = new THREE.Mesh(mergeGeometries([new THREE.CapsuleGeometry(.011, .33, 6, 14).rotateZ(H).scale(1, 1, .8).translate(0, -.02, -.121), cyl(.016, .016, 20).rotateX(H).translate(0, -.02, -.13)].map(q => q.index ? q.toNonIndexed() : q)), clad2);
    for (const m of [cv, hd]) { m.castShadow = m.receiveShadow = true; G.add(m); } G.position.set(0, .345, -1.752); G.userData.opt = null; g.add(G); G.userData.opt = { spare: 1 }; }
  const axles = [0, 1].map(i => { const a = new THREE.Mesh(mergeGeometries([cyl(.036, 1.2, 16).rotateZ(H), new THREE.SphereGeometry(.112, 22, 14).scale(1, 1, .9).translate(-.14, 0, 0), cyl(.088, .045, 20).rotateX(H).translate(-.14, 0, i ? -.085 : .085)].map(q => q.toNonIndexed())), black); a.castShadow = true; g.add(a); return a; });
  const sg = coil(.058, .0095, 7), springs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(sg, steel); m.castShadow = true; g.add(m); return m; });
  const sh = [0, 1, 2, 3].map(() => [t.rod(g, .025, black), t.rod(g, .01, chrome)]), arm = [0, 1, 2, 3].map(() => t.rod(g, .022, black)), pan = [0, 1].map(() => t.rod(g, .015, black)), tie = t.rod(g, .014, steel), shaft = [0, 1].map(() => t.rod(g, .025, steel));
  const update = steer => { sw.rotation.z = -steer * 7; drv(sw.rotation.z);
    for (let i = 0; i < 4; i++) { const w = wh[i].position, q = i % 2 ? -1 : 1, f = i < 2 ? 1 : -1, lo = [q * .5, w.y - .03, w.z - f * .11], hi = [q * .42, .06, w.z - f * .15], md = lo.map((a, k) => a + (hi[k] - a) * .45); t.span(sh[i][0], md, hi); t.span(sh[i][1], lo, md); t.span(arm[i], [q * .44, w.y - .06, w.z], [q * .38, -.33, w.z - f * .58]); }
    for (let i = 0; i < 2; i++) { const a = wh[i * 2].position, b = wh[i * 2 + 1].position, m = (a.y + b.y) / 2, f = i ? -1 : 1; t.span(pan[i], [.46, a.y + .06, a.z + f * .11], [-.36, -.2, a.z + f * .11]); t.span(shaft[i], [-.14, m, a.z - f * .09], [-.1, -.29, f * .25]); } t.span(tie, [.56, wh[0].position.y - .02, AF + .14], [-.56, wh[1].position.y - .02, AF + .14]); };
  return { update, group: g, wheels: wh, axles, springs, paint, lampR, lampW, revL, view: { D: 5.0, H: 2.0, menu: 4.7, ma: .62, my: .34, cab: [0, .72, .05], lamps: [LX, LY, 1.62], tail: [0, -.12, -2.5], ex: [-.52, -.38, -1.76], hook: [0, -.2, 1.8], beam: .9 } };
}
