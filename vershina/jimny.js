// Suzuki Jimny (JB74), три двери: 3645 с запаской × 1645 × 1720 мм, база 2250, шины 195/80 R15. По фотографиям настоящей машины.
import { detail } from './detail.js?v=62';
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { makeDriver } from './driver.js?v=62';
import { kit, makeWheel } from './carmodel.js?v=62';
import { tools } from './vehicles.js?v=62';
import { Shell, rp, circ, strip } from './shell.js?v=62';
import { sheet, sweep, smooth, honey, coil, screen } from './parts.js?v=62';
const PI = Math.PI, H = PI / 2, ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, cl = (x, a, b) => Math.min(b, Math.max(a, x)), P = (s, x, y, z) => [s * x, y, z];
const text = (K, txt, w, h, col, font, edge) => { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w); const q = cv.getContext('2d'); q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; const m = q.measureText(txt).width; q.translate(512, cv.height * .54); q.scale(960 / m, 1); if (edge) { q.strokeStyle = edge; q.lineWidth = 16; q.strokeText(txt, 0, 0); } q.fillStyle = col; q.fillText(txt, 0, 0); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; return K.dirty(new THREE.MeshStandardMaterial({ map: x, transparent: true, roughness: .3, metalness: .25, polygonOffset: true, polygonOffsetFactor: -2 }), .7); };
// знак «S»: две половины симметричны относительно центра
const SG = [[0, 1], [.9, .4], [.53, .16], [0, .5], [-.25, .34], [.9, -.42], [0, -1], [-.9, -.4], [-.53, -.16], [0, -.5], [.25, -.34], [-.9, .42]];
const badge = (r, d = .008) => new THREE.ExtrudeGeometry(new THREE.Shape(SG.map(([x, y]) => new THREE.Vector2(x * r, y * r))), { depth: d, bevelEnabled: true, bevelSize: r * .035, bevelThickness: .002, bevelSegments: 2 });

export function buildJimny(color = '#c0d30e') {
  const K = kit(color, 3, 1.1), { paint, black, rubber, steel, dark, glass, chrome, leather, plastic, dial, lampW, lampR, lampO, revL, lens, refl, add, box, cyl, both, tube } = K;
  paint.roughness = .34; paint.metalness = .03; paint.side = THREE.DoubleSide; paint.shadowSide = THREE.BackSide; dark.side = THREE.DoubleSide; leather.color.set('#1d1f21');
  const M = (c, r, m = 0) => K.dirty(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide, shadowSide: THREE.BackSide }));
  const clad = M('#2a2c2f', .72), clad2 = M('#1e2022', .6), satin = M('#3a3d40', .48, .3), liner = M('#121314', .95), gloss = K.dirty(new THREE.MeshPhysicalMaterial({ color: '#0b0c0e', roughness: .24, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide, shadowSide: THREE.BackSide })), silver = K.dirty(new THREE.MeshStandardMaterial({ color: '#d9dddf', roughness: .3, metalness: .45 })), trim = new THREE.MeshStandardMaterial({ color: '#34373a', roughness: .92, side: THREE.BackSide }), cloth = new THREE.MeshStandardMaterial({ color: '#33373b', roughness: .95 }); cloth.name = 'cabin';
  const t = tools(K, [0, .3, 0]), { mir, line } = t, g = new THREE.Group(), AF = 1.125, AR = -1.125, put = (m, s, o) => add(m, s.geo(o));
  // ================= кузов: коробка с почти отвесными стенками
  const S = new Shell({
    sil: [[1.45, -.2], [1.6, -.17], [1.652, -.09], [1.668, .06], [1.672, .19], [1.668, .29], [1.65, .345], [1.6, .374], [1.45, .39], [1.1, .409], [.8, .425], [.68, .434], [.622, .455], [.575, .57], [.51, .74], [.45, .895], [.42, .965], [.375, 1.008], [.3, 1.028], [.1, 1.038], [-.5, 1.044], [-1.1, 1.039], [-1.42, 1.028], [-1.545, 1.012], [-1.592, .972], [-1.602, .88], [-1.612, .62], [-1.62, .36], [-1.622, .1], [-1.62, -.08], [-1.6, -.16], [-1.5, -.2], [-1.15, -.28], [-.5, -.3], [.5, -.3], [1.1, -.28]],
    hw: (z, y) => { const low = .735 - .022 * ss(1.15, 1.67, z) - Math.max(0, -.12 - y) * .12, up = .7 - (y - .44) * .098; return low + (up - low) * ss(.345, .425, y) * ss(.86, .62, z); },
    r: (z, y) => .03 + .02 * ss(1.45, 1.6, z) + .018 * ss(.93, 1.0, y) - .008 * ss(-1.5, -1.6, z), mid: z => [cl(z, -1.48, 1.52), .1 + .3 * ss(1.05, .35, z)],
    warp: p => { const a = Math.abs(p.x), a2 = a * a; p.y -= a2 * (.03 * ss(.72, .9, p.z) * ss(.3, .37, p.y) + .03 * ss(1.0, 1.03, p.y)); p.y += .011 * ss(.515, .485, a) * ss(.78, .9, p.z) * ss(1.6, 1.48, p.z) * ss(.33, .37, p.y); p.z -= a2 * (.09 * ss(1.5, 1.65, p.z) + .06 * ss(.7, .62, p.z) * ss(.35, .4, p.z) * ss(.45, .5, p.y)); p.z += a2 * .02 * ss(-1.5, -1.6, p.z); return p; },
    n: 320, flat: 22, arc: 7, rings: 30 });
  const front = (p, n) => n.z > .2 && p.z > 1.4, sd = (p, n) => n.x > .4, up = (p, n) => n.y > .3, back = (p, n) => n.z < -.3, X = (z, y, d = .73) => S.at('x', z, y)?.p.x ?? d;
  const gap = (Sh, ax, l, w = .007, when = sd, m = dark) => put(m, Sh.take(ax, strip(l, w), when), { off: -.004, skirt: -.0045 });
  // точки кузова, снятые до вырезов
  const xH = X(-.36, .27), xM = X(.6, .22), xD = [X(.4, .3), X(.0, .3)], gy = z => S.at('x', z, .96)?.p.x ?? .645;
  // ================= арки: гранёные чёрные расширители
  const secF = [[.7, .02], [.8, .02], [.8225, .008], [.8225, -.052], [.814, -.064], [.7, -.03]];
  const fp = smooth([[1.575, -.06], [1.455, .16, .06], [.905, .16, .07], [.665, -.355]], .025), rpth = smooth([[-.665, -.355], [-.875, .16, .07], [-1.365, .16, .07], [-1.478, -.125]], .025);
  { const hole = (pt) => [...pt.map(([z, y]) => [z, y]), [pt.at(-1)[0], -.75], [pt[0][0], -.75]]; S.take('x', hole(fp), (p, n) => p.x > .3); S.take('x', hole(rpth), (p, n) => p.x > .3); }
  // sweep кладёт сечение наружу от арки: вынос d растёт от кромки к кузову
  const secO = [[.70, .098], [.772, .098], [.806, .088], [.8225, .07], [.8225, .008], [.814, -.004], [.72, -.006], [.6, .0]];
  mir(s => { for (const pt of [fp, rpth]) sweep(pt, secO, s).forEach((q, i) => add(i === 6 ? liner : clad, q));
    for (const [pt, A] of [[fp, AF], [rpth, AR]]) { const L = pt.map(([z, y]) => [z, y]); add(liner, sheet(L.map(([z, y]) => [P(s, .74, y + .004, z), P(s, .44, y + .03, z)]), true, s < 0)); add(liner, box(.02, .5, .84, .004), s * .45, -.03, A); }
    // порог между арками
    add(clad, box(.09, .075, 1.18, .02), s * .742, -.318, .05); add(clad2, box(.05, .014, 1.12, .004), s * .755, -.278, .05); });
  // ================= чёрная крыша с водосточным желобом
  const top = S.take('x', [[.6, .954], [.6, 1.3], [-2, 1.3], [-2, .976], [.36, .976], [.385, .954]]);
  for (const x of [.2, .42]) put(gloss, top.take('y', strip([[x, .24], [x, -1.4]], .05), up), { off: .006, skirt: .008 });
  { const c = smooth([[0, .414], [.618, .389, .05], [.649, -1.578, .035], [0, -1.594]], .025), n = c.length, y = z => z > .2 ? .966 + (.2 - Math.max(.2, z)) * -.0 : z < -1.4 ? .972 : .974, N = c.map((_, i) => { if (!i) return [0, 1]; if (i === n - 1) return [0, -1]; const a = c[i - 1], b = c[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    mir(s => add(gloss, sheet([[-.012, -.012], [.012, -.012], [.017, -.005], [.016, .011], [.009, .013], [.007, .003], [-.014, .006]].map(([d, h]) => c.map(([x, z], i) => P(s, Math.max(0, x + N[i][0] * d), y(z) + h, z + N[i][1] * d))), true))); }
  // антенна
  add(black, cyl(.02, .02, 18, .03), -.43, 1.036, -1.32); tube(black, [-.43, 1.04, -1.32], [-.43, 1.27, -1.42], .0055); add(black, new THREE.SphereGeometry(.007, 10, 8), -.43, 1.27, -1.42);
  // ================= стёкла
  const frame = (Sh, ax, q, when, m1, w, o = .003) => { const a = Sh.take(ax, rp(q, .035), when), c = [q.reduce((s, v) => s + v[0], 0) / q.length, q.reduce((s, v) => s + v[1], 0) / q.length], sg = Math.sign, b = a.take(ax, rp(q.map(v => [v[0] - sg(v[0] - c[0]) * w * (v[3] ?? 1), v[1] - sg(v[1] - c[1]) * w, v[2]]), .03)); put(m1, a, { off: o, skirt: .016 }); return b; };
  { const a = S.take('z', rp([[-.02, .468, 0], [.655, .468, .035], [.603, .948, .05], [-.02, .955, 0]]), (p, n) => p.z > .38 && p.z < .72 && p.y > .45 && n.z > .2), b = a.take('z', rp([[-.02, .505, 0], [.625, .505, .035], [.577, .915, .045], [-.02, .922, 0]])); put(gloss, a, { off: .003, skirt: .01 }); put(K.glassF, b, { off: -.004 }); }
  // боковые: у переднего нижняя кромка со ступенькой под зеркалом
  const W1 = [[.468, .425, .02], [.268, .905, .035], [-.43, .91, .03], [-.43, .462, .03], [.27, .462, .02], [.315, .425, .02]], W2 = [[-.605, .462, .035], [-.605, .91, .035], [-1.3, .905, .045], [-1.3, .462, .045]];
  { const a = S.take('x', rp(W1, .03), sd), b = a.take('x', rp([[.432, .446, .02], [.252, .884, .03], [-.41, .889, .025], [-.41, .482, .025], [.277, .482, .02], [.322, .446, .02]], .03)); put(rubber, a, { off: .003, skirt: .014 }); put(glass, b, { off: -.005 }); }
  put(glass, frame(S, 'x', W2, sd, rubber, .022), { off: -.005 });
  // заднее стекло в широкой чёрной окантовке
  put(glass, frame(S, 'z', [[-.02, .455, 0, 0], [.578, .455, .05], [.556, .905, .07], [-.02, .912, 0, 0]], back, gloss, .038), { off: -.004 });
  // ================= швы: капот, двери, крылья
  gap(S, 'x', [[1.66, .312], [1.45, .327], [.72, .352]]); gap(S, 'x', [[.72, .352], [.703, .395]]); gap(S, 'x', [[.51, .425], [.51, -.12], [.49, -.27]]); gap(S, 'x', [[.5, .42], [.292, .935]]); gap(S, 'x', [[.295, .935], [-.485, .942]]); gap(S, 'x', [[-.49, .945], [-.49, -.27]]); gap(S, 'y', [[-.02, .716], [.66, .7]], .008, up); gap(S, 'z', [[-.02, .325], [.74, .312]], .008, front);
  // выштамповки: полка под окнами и ступенька внизу двери
  put(paint, S.take('x', strip([[1.5, .283], [.62, .318], [-1.56, .325]], .011), sd), { off: .005, skirt: .009 });
  put(paint, S.take('x', [[.655, -.085], [-.62, -.085], [-.62, -.4], [.655, -.4]], sd), { off: .009, skirt: .014 }); gap(S, 'x', [[.655, -.079], [-.62, -.079]], .003);
  // ================= решётка: чёрная вставка, пять прорезей, круглые фары
  const PN = [[-.02, .285, 0], [.683, .276, .05], [.694, .2, .02], [.672, .076, .045], [-.02, .062, 0]], panel = S.take('z', rp(PN), front), gz = (x, y) => (panel.at('z', Math.max(.004, x), y))?.p.z ?? 1.66;
  const LX = .535, LY = .178, slot = i => { const w = .0475, c = i * .137; return [[c + w, .252, .012], [c - w, .252, .012], [c - w, .104, .012], [c + w, .104, .012]].map(v => i ? v : [Math.max(-.02, v[0]), v[1], v[0] < 0 ? 0 : v[2]]); };
  const G0 = [0, 1, 2].map(i => gz(i * .137, .178));
  for (const i of [0, 1, 2]) { const q = rp(slot(i)), h = panel.take('z', q); put(dark, h, { off: -.075, skirt: -.055 });
    const c = i * .137, w = .0475, y0 = .104, y1 = .252, e = smooth([[c, y1], [c + w, y1, .016], [c + w, y0, .016], [c - w, y0, .016], [c - w, y1, .016], [c, y1]], .01), rg = d => e.map(([x, y]) => [x + (c - x) / w * d, y + ((y0 + y1) / 2 - y) / ((y1 - y0) / 2) * d]);
    for (const s of i ? [1, -1] : [1]) add(satin, sheet([[-.006, -.02], [-.005, -.008], [-.001, -.003], [.004, -.006], [.006, -.045]].map(([d, z]) => rg(d).map(([x, y]) => P(s, x, y, G0[i] + z))), true));
    for (const s of i ? [1, -1] : [1]) for (let k = 0; k < 4; k++) add(clad2, box(.092, .006, .02, .002), s * c, .13 + k * .032, G0[i] - .055); }
  const lampHole = panel.take('z', rp(circ(LX, LY, .1035, 40), 0)); put(liner, lampHole, { off: -.09, skirt: -.074 });
  const sigH = panel.take('z', rp(circ(.652, .222, .027, 24), 0)); put(liner, sigH, { off: -.03, skirt: -.014 });
  put(clad2, panel, { off: -.016, skirt: -.02 });
  { const pt = rp(PN.map(v => v)).filter(p => p[0] > 0); const e = smooth([[0, .285], [.683, .276, .05], [.694, .2, .02], [.672, .076, .045], [0, .062]], .02); mir(s => add(gloss, sheet([[0, .003], [.004, .004], [.009, .001], [.011, -.014]].map(([d, z]) => e.map(([x, y]) => { const u = Math.hypot(x - .33, (y - .174) * 3) || 1; return P(s, Math.max(0, x - (x > .6 ? d : 0)), y - Math.sign(y - .174) * d, (S.at('z', Math.min(.69, x + .004), y + Math.sign(y - .174) * .012, front)?.p.z ?? gz(Math.min(x, .66), .178)) + z - .004); })), true))); }
  mir(s => { const z = gz(LX, LY) - .012, yaw = s * .1;
    add(gloss, new THREE.TorusGeometry(.099, .0085, 14, 60), s * LX, LY, z + .008, 0, yaw); add(gloss, new THREE.CylinderGeometry(.099, .09, .07, 48, 1, true).rotateX(H), s * LX, LY, z - .028); add(gloss, new THREE.CircleGeometry(.096, 48), s * LX, LY, z - .06);
    // линза прожектора, светящееся кольцо, стекло
    add(refl, new THREE.LatheGeometry([[.05, 0], [.062, .012], [.078, .032], [.09, .056]].map(q => new THREE.Vector2(...q)), 48).rotateX(H), s * LX, LY, z - .054); add(chrome, new THREE.TorusGeometry(.047, .005, 10, 44), s * LX, LY, z - .022); add(gloss, cyl(.047, .034, 36).rotateX(H), s * LX, LY, z - .042); add(lampW, new THREE.SphereGeometry(.039, 28, 14, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .55), s * LX, LY, z - .028); add(lampW, new THREE.TorusGeometry(.085, .0042, 8, 56), s * LX, LY, z - .004); add(gloss, box(.17, .008, .012, .003), s * LX, LY - .052, z - .02); add(lens, new THREE.SphereGeometry(.097, 40, 12, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .3), s * LX, LY, z + .002, 0, yaw);
    const q = gz(.652, .222) - .014; add(gloss, new THREE.TorusGeometry(.0265, .0035, 10, 32), s * .652, .222, q + .006, 0, s * .14); add(lampO, new THREE.SphereGeometry(.0245, 24, 10, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .5), s * .652, .222, q, 0, s * .14); });
  add(silver, badge(.054, .007), 0, .178, G0[0] + .0);  for (const y of [.225, .131]) add(satin, box(.02, .06, .014, .003), 0, y, G0[0] - .008);
  // ================= капот: форсунки, упоры; зеркала, ручки, повторители
  const hy = (x, z) => S.at('y', Math.max(.004, x), z, (p, n) => n.y > .2 && p.y < .6)?.p.y ?? .41;
  put(clad2, S.take('y', [[-.02, .705], [.66, .69], [.66, .59], [-.02, .6]], (p, n) => p.y < .505 && p.y > .4 && n.y > .1), { off: .003 }); for (let i = 0; i < 14; i++) both(dark, () => box(.026, .004, .032, .001), .03 + i * .044, hy(.3, .665) + .005, .662);
  mir(s => { add(black, box(.034, .013, .024, .005), s * .27, hy(.27, .78) + .005, .78); add(steel, cyl(.0035, .008, 8), s * .27, hy(.27, .78) + .013, .787);
    add(black, box(.02, .045, .12, .01), s * (X(.425, .41, .71) + .002), .44, .43, 0, 0, s * -.05); line(black, [P(s, .7, .445, .425), P(s, .785, .468, .43)], .019); add(gloss, box(.178, .168, .085, .032), s * .872, .548, .43, 0, s * .12); add(clad2, box(.162, .15, .02, .02), s * .872, .548, .386, 0, s * .12); add(refl, box(.142, .128, .006, .002), s * .871, .548, .3745, 0, s * .12); add(clad2, box(.1, .03, .07, .012), s * .84, .462, .432, 0, s * .12);
    // ручка двери: крашеная скоба над выемкой, замок
    add(dark, box(.006, .05, .125, .018), s * (xH - .001), .262, -.36); line(paint, [P(s, xH - .002, .268, -.29), P(s, xH + .03, .27, -.315), P(s, xH + .03, .27, -.41), P(s, xH - .002, .268, -.435)], .0115); add(paint, box(.014, .03, .1, .006), s * (xH + .031), .27, -.362); add(steel, cyl(.009, .006, 16).rotateZ(H), s * (xH + .002), .262, -.46);
    add(black, new THREE.SphereGeometry(.021, 20, 10).scale(.3, .8, 1), s * xM, .235, .585); add(lampO, new THREE.SphereGeometry(.016, 18, 10).scale(.45, .75, 1), s * (xM + .002), .235, .585);
    // передний брызговик, болты расширителей
    for (const [pt, k] of [[fp, [.14, .5, .86]], [rpth, [.14, .5, .86]]]) for (const f of k) { const [z, y] = pt[Math.round((pt.length - 1) * f)]; add(dark, cyl(.006, .004, 8).rotateZ(H), s * .8232, y + .035, z); } });
  // ================= корма: распашная дверь, петли справа, запаска, эмблемы
  { const bz = (x, y) => S.at('z', Math.abs(x), y, back)?.p.z ?? -1.62; gap(S, 'z', [[.682, -.115], [.682, .3], [.654, .45], [.622, .962]], .008, back); gap(S, 'z', [[-.01, -.117], [.682, -.117]], .009, back); gap(S, 'z', [[-.01, .962], [.622, .962]], .008, back); put(paint, S.take('z', strip([[-.02, .33], [.676, .33]], .012), back), { off: .004, skirt: .008 });
    for (const y of [.53, .045]) { const z = bz(.63, y); add(black, box(.115, .092, .024, .01), -.628, y, z - .01); add(black, cyl(.0155, .1, 18), -.683, y, z - .02); for (const k of [-.026, .026]) add(dark, cyl(.007, .008, 6).rotateX(H), -.61, y + k, z - .024); }
    { const z = bz(.5, .22); add(dark, box(.124, .05, .008, .01), .51, .234, z - .002); add(paint, box(.128, .026, .018, .008), .51, .252, z - .01); add(steel, cyl(.009, .006, 16).rotateX(H), .425, .235, z - .008); }
    add(text(K, 'SUZUKI', .19, .03, '#e4e7e8', '900 150px "Arial Black",Arial,sans-serif', '#55595b'), new THREE.PlaneGeometry(.19, .03).rotateY(PI), .52, .0, bz(.52, 0) - .007); add(text(K, 'Jimny', .165, .044, '#e4e7e8', 'italic 900 250px "Arial Black",Arial,sans-serif', '#55595b'), new THREE.PlaneGeometry(.165, .044).rotateY(PI), -.47, .012, bz(.47, 0) - .007); add(text(K, 'ALLGRIP', .13, .019, '#e4e7e8', '800 130px Arial,sans-serif', '#55595b'), new THREE.PlaneGeometry(.13, .019).rotateY(PI), -.47, -.034, bz(.47, -.03) - .007);
    { const z = bz(0, .935); add(dark, box(.166, .036, .012, .012), 0, .936, z - .002); add(lampR, box(.146, .022, .014, .008), 0, .936, z - .007); add(dark, cyl(.007, .008, 12).rotateX(H), .12, .936, z - .004); }
    add(black, box(.06, .05, .045, .014), -.02, .478, bz(0, .478) - .02); tube(black, [-.02, .48, bz(0, .48) - .035], [.4, .515, bz(.4, .52) - .016], .0075); add(rubber, box(.4, .014, .012, .003), .24, .528, bz(.2, .52) - .012, 0, 0, .085);
    // кронштейн запаски
    add(black, box(.3, .3, .05, .02), 0, .21, -1.64); add(black, cyl(.075, .07, 28).rotateX(H), 0, .21, -1.67); }
  // ================= бамперы: толстый чёрный пластик со скошенными углами
  const bump = (z0, z1, y0, y1, hw, k, r = .035) => { const f = Math.sign(z1 - z0); return new Shell({ sil: [[z0, y0], [(z0 + z1) / 2, y0 - .004], [z1 - f * .045, y0 + .01], [z1 - f * .008, y0 + .06], [z1, (y0 + y1) / 2], [z1 - f * .004, y1 - .05], [z1 - f * .022, y1 - .012], [z1 - f * .05, y1], [(z0 + z1) / 2, y1 + .001], [z0, y1 - .002], [z0 - f * .008, (y0 + y1) / 2]], hw: () => hw, r: () => r, mid: z => [cl(z, Math.min(z0, z1) + .06, Math.max(z0, z1) - .06), (y0 + y1) / 2], warp: p => { const a = Math.abs(p.x); p.z -= f * k * ss(.5, hw + .02, a) * ss(z0, z1, p.z); p.y += .07 * ss(.5, hw, a) * ss((y0 + y1) / 2, y0, p.y); return p; }, n: 110, flat: 30, arc: 6, rings: 10 }); };
  { const F = bump(1.53, 1.79, -.33, .035, .829, .1, .04), ff = (p, n) => n.z > .2, fz = (x, y) => F.at('z', x, y, ff)?.p.z ?? 1.78, zf = fz(.6, -.1), zc = fz(.05, -.1);
    const mid = F.take('z', rp([[-.02, -.085, 0], [.3, -.085, .025], [.33, -.27, .03], [-.02, -.275, 0]]), ff), pock = F.take('z', rp([[.44, -.045, .03], [.735, -.04, .04], [.72, -.17, .04], [.47, -.19, .03]]), ff);
    put(dark, mid, { off: -.15, skirt: -.14 }); put(clad2, pock, { off: -.02, skirt: -.02 }); put(satin, F.take('x', [[1.4, -.4], [1.9, -.4], [1.9, -.292], [1.4, -.292]]), { off: .002 }); put(clad, F);
    mir(s => { // круглые противотуманки
      add(gloss, new THREE.TorusGeometry(.05, .008, 10, 40), s * .6, -.108, zf - .012, 0, s * .16); add(refl, new THREE.LatheGeometry([[.008, 0], [.028, .008], [.046, .03]].map(q => new THREE.Vector2(...q)), 32).rotateX(H), s * .6, -.108, zf - .036); add(lampW, new THREE.SphereGeometry(.015, 14, 8), s * .6, -.108, zf - .024); add(lens, new THREE.SphereGeometry(.047, 28, 8, 0, 6.3, 0, H).rotateX(H).scale(1, 1, .25), s * .6, -.108, zf - .01);
      add(dark, cyl(.012, .004, 16).rotateX(H), s * .4, -.015, fz(.4, -.015) + .001); });
    t.plate('ДЖИМНИ', 0, -.026, zc + .008, .36, false); add(black, box(.38, .1, .012, .006), 0, -.026, zc); }
  { const R = bump(-1.44, -1.705, -.365, -.118, .829, .07, .035), rb = (p, n) => n.z < -.2, rz = (x, y) => R.at('z', Math.abs(x), y, rb)?.p.z ?? -1.7;
    const zp = rz(.05, -.25), Lp = R.take('z', rp([[.39, -.183, .012], [.712, -.183, .02], [.7, -.232, .02], [.672, -.278, .02], [.395, -.283, .012]]), rb), cen = R.take('z', rp([[-.02, -.17, 0], [.335, -.17, .02], [.335, -.345, .02], [-.02, -.345, 0]]), rb);
    put(liner, Lp, { off: -.03, skirt: -.03 }); put(clad2, cen, { off: -.018, skirt: -.018 });
    // фонари: красный, поворотник, задний ход справа, противотуманный слева
    const L2 = Lp.take('z', [[.558, 0], [.9, 0], [.9, -.5], [.558, -.5]]), Lm = Lp.take('z', [[.472, 0], [.558, 0], [.558, -.5], [.472, -.5]]); put(lampR, L2, { off: -.012, skirt: .012 }); put(refl, Lm, { off: -.016 }); add(lampR, Lp.geo({ off: -.012, skirt: .012, sides: [1] })); add(refl, Lp.geo({ off: -.016, sides: [-1] }));
    mir(s => { const z = rz(.515, -.232) + .02; add(lampO, new THREE.SphereGeometry(.021, 18, 10).scale(1, 1, .5), s * .515, -.232, z - .004); for (const x of [.47, .56]) add(gloss, box(.004, .09, .014, .001), s * x, -.232, rz(x, -.232) + .009); for (const y of [-.206, -.232, -.258]) { const q = x => rz(x, y) + .0115; tube(liner, P(s, .572, y, q(.572)), P(s, .69 - (y < -.24 ? .02 : 0), y, q(.68)), .0013); } }); add(revL, new THREE.SphereGeometry(.024, 18, 10).scale(1, 1, .5), -.43, -.232, rz(.43, -.232) + .014);
    mir(s => { const e = [[.39, -.183], [.712, -.183], [.7, -.232], [.672, -.278], [.395, -.283]].map(([x, y]) => P(s, x, y, rz(x, y) + .001)); for (let i = 0; i < 5; i++) tube(clad2, e[i], e[(i + 1) % 5], .0045); });
    put(clad, R); t.plate('ДЖИМНИ', 0, -.255, zp + .008, .37); add(black, box(.39, .1, .01, .004), 0, -.255, zp + .015); add(black, box(.2, .02, .03, .006), 0, -.19, zp - .0); both(lampW, () => box(.03, .006, .01, .002), .05, -.201, zp - .006);
    mir(s => { line(paint, [P(s, .4, -.33, -1.52), P(s, .4, -.4, -1.58), P(s, .4, -.41, -1.63), P(s, .4, -.37, -1.65)], .011); }); }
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
    add(dark, box(1.36, .03, 2.24, .005), 0, -.08, -.4); add(dark, box(1.4, .52, .03, .005), 0, .15, .66); both(plastic, () => box(.022, .5, .22, .01), .69, .14, .55);
    mir(s => { add(plastic, box(.022, .55, .92, .01), s * .678, .13, .0); add(satin, box(.03, .03, .42, .01), s * .655, .24, .02); add(cloth, box(.045, .05, .36, .015), s * .652, .17, -.05); add(gloss, box(.012, .06, .1, .01), s * .662, .29, .3); add(plastic, box(.022, .55, .95, .01), s * .678, .13, -1.05); });
    for (const x of [.34, -.34]) { add(leather, box(.45, .13, .46, .05), x, .07, -.05); add(cloth, box(.3, .012, .38, .004), x, .137, -.04); add(leather, box(.44, .54, .12, .05), x, .34, -.32, -.17); add(cloth, box(.29, .42, .012, .004), x, .345, -.256, -.17); add(leather, box(.24, .15, .08, .03), x, .68, -.39, -.1); for (const k of [.05, -.05]) tube(chrome, [x + k, .57, -.37], [x + k, .64, -.385], .006); }
    add(leather, box(1.1, .12, .42, .05), 0, .08, -.86); for (const x of [.28, -.28]) { add(leather, box(.52, .46, .11, .04), x, .3, -1.08, -.15); add(leather, box(.22, .12, .07, .03), x, .58, -1.12); }
    add(black, box(.2, .055, .03, .014), 0, .86, .36); add(refl, box(.185, .042, .004, .001), 0, .86, .342); tube(black, [0, .88, .37], [0, .92, .41], .006); for (const s of [1, -1]) add(cloth, box(.4, .012, .14, .004), s * .3, .935, .31, -.2); }
  const sw = t.steerW(g, .34, .42, .27, .172, .36), sB = new THREE.Mesh(mergeGeometries([badge(.022, .004).rotateY(PI).toNonIndexed()]), chrome); sB.position.z = -.018; sw.add(sB); const drv = makeDriver(g, sw, [.34, .14, -.05], .85, .172, .18);
  put(paint, S); put(gloss, top); { const T = new Shell({ tris: S.t.filter(q => q.every(v => v.n.y < .9)) }).take('x', [[-1.8, .3], [.48, .3], [.5, .54], [.605, .54], [.38, 1.1], [-1.8, 1.1]]).t; trim.name = 'trim'; add(trim, new Shell({ tris: T.concat(top.t) }).geo({ off: -.022 })); } detail('jimny', K, S); t.finish(g);
  // ================= колёса, неразрезные мосты на трёх рычагах, пружины
  const mk = makeWheel(K, { sc: .347 / .43, wd: .78, txt: '195/80 R15  96S', rimC: '#565a5e', style: 'jim', tread: 'ht' }), wh = t.wheels(g, mk, 4, cyl(.13, .018, 34).rotateZ(H).translate(-.03, 0, 0));
  { const w = mk(); w.rotation.y = H; const G = new THREE.Group(); G.add(w); // запаска в жёстком чехле с ручкой
    const cv = new THREE.Mesh(mergeGeometries([new THREE.LatheGeometry([[0, .03], [.1, .029], [.185, .02], [.212, .008], [.221, -.012], [.221, -.03]].map(q => new THREE.Vector2(...q)), 64).rotateX(-H).translate(0, 0, -.098), new THREE.TorusGeometry(.219, .006, 10, 64).translate(0, 0, -.108)].map(q => { q = q.toNonIndexed(); return q; })), gloss), hd = new THREE.Mesh(mergeGeometries([new THREE.CapsuleGeometry(.011, .33, 6, 14).rotateZ(H).scale(1, 1, .8).translate(0, -.02, -.121), cyl(.016, .016, 20).rotateX(H).translate(0, -.02, -.13)].map(q => q.index ? q.toNonIndexed() : q)), clad2);
    for (const m of [cv, hd]) { m.castShadow = m.receiveShadow = true; G.add(m); } G.position.set(0, .21, -1.752); G.userData.opt = null; g.add(G); G.userData.opt = { spare: 1 }; }
  const axles = [0, 1].map(i => { const a = new THREE.Mesh(mergeGeometries([cyl(.036, 1.2, 16).rotateZ(H), new THREE.SphereGeometry(.112, 22, 14).scale(1, 1, .9).translate(-.14, 0, 0), cyl(.088, .045, 20).rotateX(H).translate(-.14, 0, i ? -.085 : .085)].map(q => q.toNonIndexed())), black); a.castShadow = true; g.add(a); return a; });
  const sg = coil(.058, .0095, 7), springs = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(sg, steel); m.castShadow = true; g.add(m); return m; });
  const sh = [0, 1, 2, 3].map(() => [t.rod(g, .025, black), t.rod(g, .01, chrome)]), arm = [0, 1, 2, 3].map(() => t.rod(g, .022, black)), pan = [0, 1].map(() => t.rod(g, .015, black)), tie = t.rod(g, .014, steel), shaft = [0, 1].map(() => t.rod(g, .025, steel));
  const update = steer => { sw.rotation.z = -steer * 7; drv(sw.rotation.z);
    for (let i = 0; i < 4; i++) { const w = wh[i].position, q = i % 2 ? -1 : 1, f = i < 2 ? 1 : -1, lo = [q * .5, w.y - .03, w.z - f * .11], hi = [q * .42, .06, w.z - f * .15], md = lo.map((a, k) => a + (hi[k] - a) * .45); t.span(sh[i][0], md, hi); t.span(sh[i][1], lo, md); t.span(arm[i], [q * .44, w.y - .06, w.z], [q * .38, -.33, w.z - f * .58]); }
    for (let i = 0; i < 2; i++) { const a = wh[i * 2].position, b = wh[i * 2 + 1].position, m = (a.y + b.y) / 2, f = i ? -1 : 1; t.span(pan[i], [.46, a.y + .06, a.z + f * .11], [-.36, -.2, a.z + f * .11]); t.span(shaft[i], [-.14, m, a.z - f * .09], [-.1, -.29, f * .25]); } t.span(tie, [.56, wh[0].position.y - .02, AF + .14], [-.56, wh[1].position.y - .02, AF + .14]); };
  return { update, group: g, wheels: wh, axles, springs, paint, lampR, lampW, revL, view: { D: 5.0, H: 2.0, menu: 4.7, ma: .62, my: .34, cab: [0, .72, .05], lamps: [LX, LY, 1.64], tail: [0, -.25, -2.5], ex: [-.52, -.38, -1.76], hook: [0, -.2, 1.8], beam: .9 } };
}
