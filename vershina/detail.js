// Мелочи, по которым машина выглядит настоящей: днище с мотором и приводами, болты, петли, датчики, наклейки, крепёж, снаряжение. Зовётся из каждой модели перед сборкой.
import * as THREE from './lib/three.module.js';
const H = Math.PI / 2, V = THREE.Vector3;
export function detail(kind, K, S = null) {
  const { add, box, cyl, tube, black, steel, dark, rubber, chrome, plastic, strap, orange, paint, lampO, lampR, refl, glass, dirty } = K;
  const mir = f => { f(1); f(-1); }, X = (z, y, d) => S?.at('x', z, y)?.p.x ?? d, Yt = (x, z, d) => S?.at('y', Math.abs(x), z, (p, n) => n.y > .3)?.p.y ?? d;
  const bolt = (x, y, z, ax = 'x', r = .008, m = steel) => { const g = cyl(r, r * .9, 6); if (ax === 'x') g.rotateZ(H); else if (ax === 'z') g.rotateX(H); add(m, g, x, y, z); const w = cyl(r * 1.5, r * .3, 14); if (ax === 'x') w.rotateZ(H); else if (ax === 'z') w.rotateX(H); add(m, w, x - (ax === 'x' ? Math.sign(x) * r * .4 : 0), y - (ax === 'y' ? r * .4 : 0), z - (ax === 'z' ? Math.sign(z) * r * .4 : 0)); };
  const line = (m, P, r) => { for (let i = 0; i < P.length - 1; i++) { tube(m, P[i], P[i + 1], r); add(m, new THREE.SphereGeometry(r, 8, 6), ...P[i + 1]); } };
  const hose = (m, P, r, n = 26) => add(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(a => new V(...a))), n, r, 7));
  const alu = dirty(new THREE.MeshStandardMaterial({ color: '#8b9095', roughness: .5, metalness: .55 }), .9), rust = dirty(new THREE.MeshStandardMaterial({ color: '#5d463a', roughness: .8, metalness: .35 })), red = dirty(new THREE.MeshStandardMaterial({ color: '#b01c16', roughness: .4 }));
  const tex = (w, h, f, tr = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return dirty(new THREE.MeshStandardMaterial({ map: t, transparent: tr, roughness: .5, polygonOffset: true, polygonOffsetFactor: -3 }), .7); };
  // ---------- днище: мотор с ребристым поддоном, коробка, раздатка, поперечины, бак, трубки
  const under = ({ y, zf, zr, w, eng = true, tank = [.42, -.9] }) => { const L = zf - zr;
    if (eng) { add(alu, box(.36, .2, .5, .03), .04, y + .02, zf - .1); for (let i = 0; i < 9; i++) add(alu, box(.37, .012, .014, .003), .04, y - .085, zf - .3 + i * .05); for (let i = 0; i < 12; i++) bolt(.04 + (i % 2 ? .17 : -.17), y - .07, zf - .32 + (i >> 1) * .09, 'y', .007); add(steel, cyl(.011, .02, 6), .04, y - .1, zf - .2); add(orange, cyl(.045, .11, 22).rotateX(H), -.2, y + .01, zf + .06); }
    add(alu, new THREE.CylinderGeometry(.1, .17, .42, 20).rotateX(-H), .04, y + .05, zf - .56); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; add(alu, box(.012, .02, .4, .003), .04 + Math.cos(a) * .135, y + .05 + Math.sin(a) * .135, zf - .56); }
    add(alu, box(.38, .17, .24, .05), -.02, y + .03, zf - .88); add(alu, cyl(.09, .1, 20).rotateX(H), .12, y + .02, zf - .98); for (let i = 0; i < 6; i++) bolt(-.02 + Math.cos(i) * .13, y + .03 + Math.sin(i) * .06, zf - 1.005, 'z', .006);
    for (const z of [zf - .62, zf - 1.12, zr + .35]) { add(black, box(w * 1.6, .045, .07, .01), 0, y - .05, z); mir(s => { bolt(s * w * .72, y - .077, z, 'y', .01); add(rust, box(.03, .07, .09, .006), s * w * .78, y - .02, z); }); }
    add(plastic, box(tank[0], .18, .62, .05), .34, y, tank[1]); for (const z of [-.18, .18]) add(steel, box(tank[0] + .015, .012, .035, .003), .34, y - .093, tank[1] + z);
    for (let i = 0; i < 3; i++) hose(i ? steel : strap, [[w * .62 + i * .016, y + .05, zf], [w * .64 + i * .016, y + .03, zf - L * .3], [w * .6 + i * .016, y + .035, zf - L * .7], [w * .5 + i * .02, y + .05, zr]], .0055, 30);
    add(rust, cyl(.075, .34, 22).rotateX(H).scale(1.3, .8, 1), -.32, y - .02, zf - .78); add(rust, new THREE.TorusGeometry(.036, .012, 8, 18), -.32, y - .02, zf - .58); add(rust, new THREE.TorusGeometry(.036, .012, 8, 18), -.32, y - .02, zf - .98); };
  // брызговик с надписью
  const flap = (x, y, z) => { add(rubber, box(.24, .34, .012, .005), x, y + .03, z + .009); add(tex(256, 256, (g, w) => { g.fillStyle = '#d8dbd8'; g.font = '900 64px Arial'; g.textAlign = 'center'; g.fillText('ГРЯЗЬ', w / 2, 110); g.font = '700 38px Arial'; g.fillText('ДЕРЖИ ДИСТАНЦИЮ', w / 2, 170, 230); g.strokeStyle = '#d8dbd8'; g.lineWidth = 7; g.strokeRect(14, 40, 228, 160); }), new THREE.PlaneGeometry(.2, .2).rotateY(Math.PI), x, y, z); };
  const shackle = (x, y, z, m = red) => { add(m, new THREE.TorusGeometry(.03, .0095, 10, 22, Math.PI * 1.45).rotateZ(-Math.PI * .225 + Math.PI), x, y - .035, z, 0, H); add(steel, cyl(.009, .085, 12).rotateZ(H), x, y, z); add(m, box(.012, .026, .03, .004), x + .046, y, z); };
  const ext = (x, y, z, ry = 0) => { add(red, cyl(.045, .26, 24), x, y, z); add(red, new THREE.SphereGeometry(.045, 20, 8, 0, 6.3, 0, H).scale(1, .6, 1), x, y + .13, z); add(black, cyl(.014, .04, 12), x, y + .17, z); add(steel, box(.018, .012, .09, .003), x, y + .2, z + .02, .25); hose(black, [[x, y + .165, z], [x + .05, y + .15, z], [x + .055, y, z], [x + .05, y - .08, z]], .007); for (const q of [-.07, .07]) { add(steel, new THREE.TorusGeometry(.047, .004, 6, 26), x, y + q, z, H); } add(tex(128, 128, (g, w) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, w); g.fillStyle = '#b01c16'; g.font = '900 30px Arial'; g.textAlign = 'center'; g.fillText('ОГОНЬ', w / 2, 44); g.fillStyle = '#222'; for (let i = 0; i < 5; i++) g.fillRect(16, 60 + i * 12, 96 - i * 9, 5); }, false), new THREE.PlaneGeometry(.055, .07), x, y, z + .0465); };
  if (kind === 'suv') {
    under({ y: -.36, zf: 1.35, zr: -1.75, w: .55 });
    // выштамповки дверей и крыльев, водосток, рамки окон
    mir(s => { for (const [z, l] of [[.18, .8], [-.65, .6]]) { for (const y of [.13, .2]) add(paint, box(.014, .02, l * .82, .008), s * .822, y, z); add(dark, box(.01, .055, .15, .014), s * .8215, .236, z - .34 * (l / .8)); }
      add(paint, box(.016, .05, .54, .008), s * .82, .3, 1.34); add(black, box(.016, .11, .2, .012), s * .823, .2, .82); for (let i = 0; i < 5; i++) add(dark, box(.02, .011, .17, .003), s * .826, .163 + i * .018, .82, 0, 0, s * .4);
      line(black, [[s * .77, 1.035, .2], [s * .78, 1.04, -.7], [s * .77, 1.035, -1.8]], .011); for (let i = 0; i < 9; i++) bolt(s * .735, 1.112, .12 - i * .235, 'y', .007);
      // замки капота, омыватели, боковые огни и катафоты
      add(rubber, box(.03, .12, .045, .008), s * .72, .385, 1.72, 0, 0, s * .2); add(steel, box(.05, .015, .05, .004), s * .7, .447, 1.72); bolt(s * .748, .34, 1.72); add(black, box(.05, .018, .03, .006), s * .28, .456, .8); add(steel, cyl(.004, .012, 8), s * .28, .468, .81);
      add(orange, box(.008, .035, .075, .004), s * .824, -.02, 1.86); add(lampR, box(.008, .035, .075, .004), s * .826, .02, -1.86); add(black, box(.02, .012, .3, .004), s * .83, -.235, -.05);
      // брызговики, буксирные скобы, подножка с насечкой
      flap(s * .76, -.44, -1.868); for (let i = 0; i < 16; i++) add(steel, box(.05, .006, .012, .002), s * .86, -.306, .58 - i * .075);
      for (let i = 0; i < 6; i++) bolt(s * .77, -.14 + (i % 2) * .06, 1.98 + .02 * (i >> 1), 'x', .007); });
    for (const x of [-.52, -.26, 0, .26, .52]) add(paint, box(.022, .02, .8, .009), x, .449, 1.3, .042); 
    // лопата и трос на борту багажника, огнетушитель, розетка прицепа, камера
    const ry = 1.21; tube(K.wood, [-.71, ry + .09, .1], [-.71, ry + .09, -.36], .013); add(steel, box(.16, .012, .22, .005), -.7, ry + .085, .2, 0, 0, .15); hose(strap, Array.from({ length: 26 }, (_, i) => [.2 + Math.cos(i * .75) * (.1 + (i % 3) * .008), ry + .035 + i * .0022, .02 + Math.sin(i * .75) * .1]), .008, 110);
    ext(-.52, .32, -1.66); add(black, cyl(.032, .05, 18).rotateX(H), .28, -.2, -2.1); add(black, box(.07, .07, .012, .01), .28, -.165, -2.12); add(black, box(.07, .03, .05, .01), .02, .55, -1.94); add(refl, cyl(.009, .006, 14).rotateX(H), .02, .548, -1.967);
  } else if (kind === 'truck') {
    // ресиверы, шланги, болты бампера, петли капота, катафоты вдоль борта, лесенка
    under({ y: -.42, zf: 2.3, zr: -2.6, w: .6, tank: [.5, -1.3] });
    mir(s => { for (let i = 0; i < 9; i++) { add(lampO, box(.008, .05, .09, .004), s * 1.232, .5, -.75 - i * .4); }
      for (let i = 0; i < 7; i++) bolt(s * (.12 + i * .16), .15, 3.545, 'z', .013); for (const y of [.9, .62]) { add(black, box(.05, .07, .12, .012), s * (X(1.88, y, 1.0) + .012), y, 1.88); bolt(s * (X(1.88, y, 1.0) + .04), y, 1.86, 'x', .01); bolt(s * (X(1.88, y, 1.0) + .04), y, 1.9, 'x', .01); }
      for (const y of [.95, .15]) { const x = X(1.5, y, 1.0) + .012; add(K.paint, cyl(.022, .13, 16), s * x, y, 1.5); add(steel, cyl(.01, .15, 10), s * x, y, 1.5); }
      add(steel, box(.02, .025, .16, .008), s * (X(.42, .84, 1.02) + .035), .84, .42); for (let i = 0; i < 6; i++) { const a = .35 + i * .22; bolt(s * 1.222, -.32 + Math.sin(a) * .92, 2.1 + Math.cos(a) * .92, 'x', .011); }
      for (let i = 0; i < 6; i++) { add(steel, new THREE.TorusGeometry(.03, .008, 8, 18), s * 1.225, .32, -.7 - i * .62, 0, 0); } });
    for (const z of [-.55, -.85]) { add(alu, cyl(.11, .62, 26).rotateX(0).rotateZ(H), -.3, -.18, z - .3); for (const x of [-.55, -.05]) add(steel, box(.02, .235, .235, .02), x, -.18, z - .3); }
    for (let i = 0; i < 4; i++) hose(i % 2 ? red : black, Array.from({ length: 30 }, (_, k) => [-.35 + i * .1 + Math.cos(k * .9) * .022, .75 - k * .012, -.32 + Math.sin(k * .9) * .022]), .007, 120);
    for (let i = 0; i < 4; i++) add(steel, box(.5, .018, .05, .005), 0, .55 - i * .12, 3.36 + .0); for (let i = 0; i < 10; i++) add(steel, box(.12, .012, .012, .003), -.55 + i * .122, .222, 3.42);
  } else if (kind === 'sobol') {
    under({ y: -.36, zf: 1.5, zr: -2.4, w: .52, tank: [.4, -.9] });
    mir(s => { for (const z of [1.42, .37]) for (const y of [.5, .12]) { const x = X(z - .06, y, .97) + .006; add(paint, cyl(.013, .075, 14), s * x, y, z - .01); add(steel, cyl(.006, .09, 8), s * x, y, z - .01); }
      for (let i = 0; i < 6; i++) { const z = -.75 - i * .4; add(lampO, box(.007, .035, .07, .003), s * .996, .37, z); } add(black, box(.018, .035, 1.7, .012), s * (X(.4, .2, .97) + .008), .2, .45);
      for (let i = 0; i < 5; i++) bolt(s * (X(.5, -.24, .95) + .016), -.24, .95 - i * .25, 'x', .008); add(steel, box(.02, .02, .14, .006), s * (X(.5, .52, .97) + .02), .54, .5); add(dark, box(.004, .05, .16, .012), s * (X(.5, .52, .97) + .004), .54, .5); });
    // шноркель справа, ящик, лопата на борту
    const sx = -(X(1.3, .56, .95) + .05); add(black, box(.05, .16, .22, .03), sx + .03, .5, 1.42); hose(black, [[sx, .52, 1.42], [sx, .6, 1.32], [sx + .02, .8, 1.14], [sx + .06, 1.1, 1.06], [sx + .1, 1.36, 1.0]], .036, 30); add(black, box(.1, .13, .12, .035), sx + .1, 1.44, 1.02); for (let i = 0; i < 4; i++) add(dark, box(.08, .008, .01, .002), sx + .1, 1.41 + i * .02, 1.083);
    tube(K.wood, [1.0, .5, -.9], [1.0, .5, -1.7], .014); add(steel, box(.012, .17, .24, .01), 1.0, .5, -1.83); for (const z of [-1.0, -1.6]) add(strap, box(.035, .05, .03, .005), 1.0, .5, z); add(alu, box(.36, .24, .7, .02), -.72, -.32, -1.05); for (let i = 0; i < 5; i++) add(alu, box(.012, .012, .66, .003), -.905, -.4 + i * .04, -1.05); add(chrome, box(.012, .05, .07, .006), -.91, -.27, -1.05);
  } else if (kind === 'sedan') {
    under({ y: -.34, zf: .9, zr: -1.6, w: .5, eng: false, tank: [.4, .95] });
    // плоский оппозитник сзади, полосы, номера, стяжки капота, парктроники
    add(alu, box(.7, .16, .5, .04), 0, -.26, -1.75); for (const s of [1, -1]) for (let i = 0; i < 6; i++) add(alu, box(.02, .15, .46, .004), s * (.26 + i * .028), -.26, -1.75);
    mir(s => { const x = X(.12, .1, .88); for (const z of [-.52, .7]) bolt(s * (X(z, -.24, .87) + .012), -.24, z, 'x', .008);
      flap(s * .7, -.42, -1.78); });
    // болты багажника, антенна
    add(black, box(.02, .06, .012, .004), 0, Yt(0, -.95, .6) + .03, -1.0); 
  } else if (kind === 'buggy') {
    // усиления узлов, болты, огнетушитель, фляга, провода, номер
    const gus = (x, y, z, r = .05) => { add(steel, box(.006, r, r, .002), x, y, z, H / 2); bolt(x + Math.sign(x) * .008, y, z, 'x', .007); };
    mir(s => { for (const [x, y, z] of [[.57, .27, .72], [.515, 1.0, .08], [.505, 1.03, -.55], [.59, .3, -.7], [.55, -.17, .68], [.56, -.17, -.62]]) gus(s * x, y, z); for (let i = 0; i < 6; i++) { bolt(s * (.686), -.07, .52 - i * .2, 'x', .008); bolt(s * .69, .3, .52 - i * .2, 'x', .007); }
      for (const y of [-.03, .2]) { add(steel, cyl(.014, .07, 14), s * .69, y, .66); add(black, box(.02, .05, .08, .005), s * .685, y, .62); } shackle(s * .16, .0, 2.0); add(black, box(.05, .02, .12, .006), s * .52, .28, -.62); for (let i = 0; i < 3; i++) add(steel, new THREE.TorusGeometry(.035, .004, 6, 18), s * .5, 1.06, -.1 - i * .15); });
    ext(.42, .08, -.72); hose(red, [[-.2, .3, -.95], [-.3, .1, -.7], [-.2, -.1, -.3], [-.1, -.1, .3]], .008); hose(black, [[.15, .34, -.95], [.3, .2, -.75], [.36, -.1, -.4], [.2, -.1, .4]], .01); for (let i = 0; i < 5; i++) add(steel, new THREE.TorusGeometry(.04, .003, 6, 16), -.34, .14, -1.12 - i * .035, 0, H);
    add(alu, cyl(.055, .3, 22), -.45, .12, -.78); for (const y of [.02, .22]) add(black, new THREE.TorusGeometry(.057, .005, 6, 24), -.45, y, -.78, H); for (let i = 0; i < 14; i++) add(dark, cyl(.014, .02, 14), (i % 7 - 3) * .075, -.2, .3 - (i > 6 ? .5 : 0));
  } else if (kind === 'ram') {
    under({ y: -.33, zf: 1.9, zr: -2.5, w: .55, tank: [.42, -.9] });
    mir(s => { for (let i = 0; i < 8; i++) for (const zc of [1.78, -1.82]) { const a = .3 + i * .36, x = X(zc, .3, 1.0); bolt(s * (x + .035), -.34 + Math.sin(a) * .6, zc + Math.cos(a) * .6, 'x', .008, dark); }
      for (const x of [.3, .62]) add(black, cyl(.012, .012, 16).rotateX(H), s * x, -.12, -3.0); shackle(s * .6, -.24, 2.86); add(dark, cyl(.012, .006, 16).rotateZ(H), s * (X(.22, .43, .97) + .006), .44, .2);
      flap(s * .86, -.42, -2.44); for (const z of [-1.0, -1.7, -2.4]) { add(steel, box(.02, .05, .03, .006), s * .8, .56, z); add(steel, new THREE.TorusGeometry(.022, .006, 8, 16), s * .78, .53, z, 0, H); } });
    const y = Yt(0, -.35, 1.1); add(K.paint, new THREE.ConeGeometry(.045, .09, 20).scale(.5, 1, 1.6), 0, y + .035, -.38, -.35); add(refl, cyl(.009, .006, 14).rotateX(H), 0, .3, -2.995);
  } else if (kind === 'jimny') {
    under({ y: -.33, zf: 1.12, zr: -1.35, w: .44, tank: [.36, -.62] });
    mir(s => { flap(s * .7, -.42, -1.53); for (const z of [.44, -.42]) bolt(s * (X(z, -.2, .73) + .012), -.23, z, 'x', .006); for (const z of [.3, -.3]) bolt(s * .79, -.318, z, 'x', .007, dark); });
    ext(.45, .16, -1.4);
  } else if (kind === 'jeep') {
    under({ y: -.33, zf: 1.4, zr: -1.7, w: .5, tank: [.42, -.95] });
    mir(s => { for (const z of [.1, -.6, -1.4]) bolt(s * (X(z, 1.05, .6) + .0), 1.05, z, 'x', .007, dark);
      add(black, box(.045, .012, .34, .004), s * .82, -.262, .32); add(black, box(.045, .012, .34, .004), s * .82, -.262, -.42); for (let i = 0; i < 16; i++) add(dark, box(.04, .006, .008, .001), s * .82, -.253, .46 - (i % 8) * .04 - (i > 7 ? .74 : 0));
      flap(s * .76, -.42, -1.98); add(steel, new THREE.TorusGeometry(.022, .006, 8, 18), s * .3, .455, 1.6, H); });
    const hy = Yt(0, 1.62, .42); add(steel, box(.12, .012, .02, .004), 0, hy + .022, 1.7); for (const x of [-.055, .055]) bolt(x, hy + .012, 1.7, 'y', .008); add(tex(256, 64, g => { g.fillStyle = '#c9cdce'; g.font = 'italic 900 46px Arial'; g.textAlign = 'center'; g.fillText('TRAIL 4×4', 128, 48); }), new THREE.PlaneGeometry(.2, .05).rotateY(Math.PI), .45, .28, -2.19);
    ext(.52, .28, -1.55);
  }
}
