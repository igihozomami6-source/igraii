// Лебёдка на переднем бампере: барабан с тросом, мотор, редуктор, клюз с роликами, крюк. Трос выходит из клюза, барабан крутится при намотке.
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './lib/addons/geometries/RoundedBoxGeometry.js';
import { dirtyM } from './carmodel.js?v=65';
const H = Math.PI / 2, V = THREE.Vector3;
// место барабана, масштаб, вынос клюза вниз и вперёд, площадка
const AT = {
  suv: { p: [0, .035, 2.05], k: 1, f: [-.16, .115] },
  truck: { p: [0, .3, 3.44], k: 1.22, f: [-.015, .125], solo: 1 },
  sedan: { p: [0, -.225, 2.3], k: .74, f: [-.02, .13], tray: [.62, .5] },
  sobol: { p: [0, -.24, 2.45], k: .95, f: [-.125, .13], bar: 1.5 },
  jeep: { p: [0, -.02, 2.262], k: .86, f: [-.16, .118] },
  jimny: { p: [0, -.178, 1.672], k: .66, f: [-.01, .125] },
  ram: { p: [0, -.062, 2.8], k: .74, f: [-.01, .125] },
  buggy: { p: [0, -.075, 1.93], k: .84, f: [-.02, .125] } };
let M; const mats = () => M ??= { black: dirtyM(new THREE.MeshStandardMaterial({ color: '#1a1b1d', roughness: .5, metalness: .35 }), .7), gray: dirtyM(new THREE.MeshStandardMaterial({ color: '#50545a', roughness: .42, metalness: .75 }), .6), steel: new THREE.MeshStandardMaterial({ color: '#c3c8cc', roughness: .28, metalness: .95 }), rope: new THREE.MeshStandardMaterial({ color: '#b9bdbf', roughness: .42, metalness: .8 }), red: new THREE.MeshStandardMaterial({ color: '#c4180f', roughness: .42, metalness: .15 }) };
const box = (x, y, z, r = .008) => new RoundedBoxGeometry(x, y, z, 2, Math.min(r, x / 2.1, y / 2.1, z / 2.1)), cyl = (r, l, s = 28, r2 = r) => new THREE.CylinderGeometry(r, r2, l, s).rotateZ(H);
const hookG = () => { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0, .035], [.026, 0, .06], [.03, 0, .09], [.004, 0, .112], [-.026, 0, .098], [-.03, 0, .074]].map(a => new V(...a))); return [new THREE.TubeGeometry(c, 22, .0105, 8), new THREE.TorusGeometry(.017, .008, 8, 18).rotateX(H).translate(0, 0, -.012), new THREE.ConeGeometry(.0105, .02, 8).translate(-.03, .0, 0).rotateX(-.0).translate(0, 0, .064)]; };
export function makeWinch(model, kind) {
  const o = AT[kind], m = mats(), g = new THREE.Group(), D = new THREE.Group(), B = new Map(), k = o.k; let on = false, last = 0;
  const add = (mt, geo, x = 0, y = 0, z = 0) => { geo = geo.index ? geo.toNonIndexed() : geo; geo.translate(x, y, z); (B.get(mt) || B.set(mt, []).get(mt)).push(geo); };
  const flush = to => { for (const [mt, l] of B) { const e = new THREE.Mesh(mergeGeometries(l), mt); e.castShadow = e.receiveShadow = true; to.add(e); } B.clear(); };
  const tube = (mt, P, r) => add(mt, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(a => new V(...a))), 20, r, 7));
  // барабан: щёки и намотка в два слоя
  add(m.gray, cyl(.034, .24)); for (const s of [1, -1]) add(m.gray, cyl(.079, .007, 36), s * .121); for (let i = 0; i < 21; i++) add(m.rope, new THREE.TorusGeometry(.043, .0062, 7, 26).rotateY(H + .05), -.112 + i * .0112); for (let i = 0; i < 15; i++) add(m.rope, new THREE.TorusGeometry(.0535, .0062, 7, 26).rotateY(H - .05), -.107 + i * .0112);
  for (let i = 0; i < 6; i++) for (const s of [1, -1]) add(m.steel, cyl(.005, .004, 6), s * .126, Math.sin(i * 1.047) * .066, Math.cos(i * 1.047) * .066); flush(D);
  // стойки, мотор с рёбрами, планетарный редуктор с рычагом, стяжки
  for (const s of [1, -1]) { add(m.black, box(.036, .175, .165, .02), s * .15); add(m.black, box(.05, .03, .2, .006), s * .15, -.088); for (const z of [-.078, .078]) add(m.steel, new THREE.CylinderGeometry(.011, .011, .014, 6), s * .164, -.068, z); }
  add(m.black, cyl(.066, .15), .243); add(m.gray, cyl(.05, .03, 28), .328); add(m.black, cyl(.03, .02), .348); for (let i = 0; i < 5; i++) add(m.gray, cyl(.0695, .006), .19 + i * .026); for (const a of [0, 2.1, 4.2]) add(m.steel, new THREE.CylinderGeometry(.006, .006, .018, 6), .268 + a * .006, .072, -.02 + a * .01);
  add(m.gray, cyl(.074, .06, 32), -.198); add(m.black, cyl(.068, .075, 32), -.262); add(m.gray, cyl(.05, .02, 28), -.308); for (let i = 0; i < 8; i++) add(m.steel, cyl(.006, .008, 6), -.302, Math.sin(i * .785) * .057, Math.cos(i * .785) * .057); add(m.red, cyl(.019, .026, 18), -.33); add(m.red, box(.012, .052, .016, .005), -.336, .018);
  for (const [y, z] of [[.07, -.055], [.07, .05], [-.06, -.066]]) add(m.steel, cyl(.0075, .3, 10), 0, y, z);
  // блок реле, разъём пульта, провода
  if (!o.solo || 1) { add(m.black, box(.2, .055, .085, .014), .02, .118, -.045); add(m.gray, box(.15, .004, .05, .002), .02, .147, -.045); for (const x of [-.055, .095]) add(m.steel, new THREE.CylinderGeometry(.006, .006, .008, 6), x, .148, -.045); add(m.black, cyl(.014, .02, 14), -.09, .118, -.03); tube(m.red, [[.11, .12, -.05], [.17, .135, -.05], [.22, .11, -.03], [.232, .07, -.02]], .0065); tube(m.black, [[.11, .108, -.035], [.18, .12, -.02], [.245, .1, -.01], [.258, .07, .0]], .0065); }
  // клюз: рамка, четыре ролика
  const [fy, fz] = o.f; add(m.black, box(.31, .02, fz + .09, .004), 0, -.1, fz / 2 - .02); add(m.black, box(.31, .024, .012, .004), 0, fy + .052, fz + .004); add(m.black, box(.31, .024, .012, .004), 0, fy - .052, fz + .004); if (fy < -.05) add(m.black, box(.31, Math.abs(fy) - .03, .012, .004), 0, (fy - .02) / 2 - .03, fz - .004);
  for (const s of [1, -1]) { add(m.black, box(.03, .13, .05, .006), s * .146, fy, fz + .02); add(m.steel, new THREE.CylinderGeometry(.0125, .0125, .1, 16), s * .112, fy, fz + .034); add(m.steel, cyl(.0125, .25, 16), 0, fy + s * .032, fz + .02); for (const y of [.045, -.045]) add(m.steel, new THREE.CylinderGeometry(.01, .01, .008, 6).rotateX(H), s * .146, fy + y, fz + .048); }
  // установка на бампер: площадка с косынками или силовая балка с дугой
  if (o.tray) { const [w, l] = o.tray; add(m.black, box(w, .016, l, .004), 0, -.112, .1 - l / 2 + .06); for (const s of [1, -1]) { add(m.black, box(.016, .06, l * .8, .004), s * (w / 2 - .01), -.09, -.12); add(m.red, new THREE.TorusGeometry(.036, .012, 8, 20).rotateY(H), s * .27, -.115, .165); } }
  if (o.bar) { const w = o.bar / k; add(m.black, box(w, .13, .1, .02), 0, -.175, .0); for (const s of [1, -1]) { add(m.black, box(.26, .126, .096, .02).rotateY(s * .5), s * (w / 2 + .07), -.174, -.052); add(m.black, box(.07, .07, .5, .01), s * .5, -.19, -.26); add(m.gray, new THREE.TorusGeometry(.034, .011, 8, 20).rotateY(H), s * .34, -.2, .07); add(m.red, new THREE.TorusGeometry(.04, .012, 8, 20, 5).rotateY(H), s * .34, -.255, .085); } const P = [[-.47, -.12, .0], [-.46, .06, .03], [-.4, .15, .035], [0, .16, .035], [.4, .15, .035], [.46, .06, .03], [.47, -.12, 0]]; tube(m.black, P, .021); }
  flush(g); g.add(D); const hk = new THREE.Mesh(mergeGeometries(hookG().map(q => q.toNonIndexed())), m.red); hk.position.set(0, fy, fz + .06); hk.rotation.x = 1.0; hk.castShadow = true; const st = new THREE.Mesh(new THREE.CylinderGeometry(.0062, .0062, .06, 8).rotateX(H), m.rope); st.position.set(0, fy, fz + .03); g.add(hk, st);
  g.position.set(...o.p); g.scale.setScalar(k); const hold = new THREE.Group(); hold.add(g); model.group.add(hold); model.view.hook = [0, o.p[1] + fy * k, o.p[2] + (fz + .045) * k]; // hold сдвигают вмятины, ремонт ставит его в ноль
  // крюк на дальнем конце
  const far = hk.clone(); far.scale.setScalar(1.7); far.rotation.set(0, 0, 0); far.visible = false;
  return { far, g: hold, at: model.view.hook, tick(w) { const a = !!w; if (a !== on) { on = a; hk.visible = st.visible = !a; last = a ? w.len : 0; } if (!a) return; const len = Math.min(w.len, 40); if (last > 40) last = len; D.rotation.x += Math.max(-.5, Math.min(.5, (last - len) / (.055 * k))); last = len; } };
}
