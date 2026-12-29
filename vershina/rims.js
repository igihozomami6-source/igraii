// Диски из гаража. Каждый рисует обод радиусом 0.226 (x наружу), makeWheel сам подгоняет его под шину.
import * as THREE from './lib/three.module.js';
const H = Math.PI / 2, V2 = l => l.map(a => new THREE.Vector2(...a));
const barrel = o => { o.T(o.rim, o.lathe([[.21, -.112], [.226, -.105], [.224, .1], [.226, .114], [.218, .12], [.208, .112], [.203, .09], [.2, -.1]]), 0, 0, 0); o.T(o.disc, o.cyl(.15, .02, 40), -.03, 0, 0, 0, 0, H); };
// спица по контуру, выгнутая наружу
const spoke = (P, { depth = .022, x0 = .035, bow = .014, tip = .03 } = {}) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(V2(P)), { depth, bevelEnabled: true, bevelSize: .004, bevelThickness: .006, bevelSegments: 2, steps: 1 }).rotateY(H), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, p.getY(i) / .21)); p.setX(i, p.getX(i) + x0 + Math.sin(t * Math.PI) * bow + t * tip); } g.computeVertexNormals(); return g; };
const hub = (o, n, r = .052) => { o.T(o.rim, o.cyl(r + .012, .05, 32), .045, 0, 0, 0, 0, H); o.T(o.shine, o.cyl(.026, .012, 28), .078, 0, 0, 0, 0, H); o.spin(o.holes, o.cyl(.008, .01, 10).rotateZ(H).translate(.071, r - .008, 0), 0, n, .5); };
export const RIMS = {
  // шесть раздвоенных спиц
  six(o) { barrel(o); for (const s of [1, -1]) o.spin(o.rim, spoke([[s * .004, .04], [s * .026, .04], [s * .052, .206], [s * .03, .206]]), 0, 6); hub(o, 6); },
  // частая сетка, как на раллийных машинах
  mesh(o) { barrel(o); for (const s of [1, -1]) o.spin(o.rim, spoke([[s * -.008, .045], [s * .006, .045], [s * .05, .206], [s * .036, .206]], { depth: .016, bow: .018 }), 0, 12); hub(o, 5); o.spin(o.shine, o.cyl(.0055, .012, 6).rotateZ(H).translate(.118, .213, 0), 0, 24); },
  // тарелка с лопатками
  turbo(o) { barrel(o); o.T(o.rim, o.lathe([[.206, .085], [.196, .092], [.17, .078], [.09, .066], [.06, .07], [0, .07]]), 0, 0, 0); o.spin(o.holes, o.box(.008, .062, .017, .003).rotateX(.5).translate(.076, .15, 0), 0, 16); o.spin(o.rim, o.box(.02, .09, .007, .003).rotateX(.5).translate(.082, .148, .014), 0, 16); hub(o, 6); },
  // Ram TRX: светлое кольцо с болтами, шесть раздвоенных спиц со шлифованной гранью
  trx(o) { barrel(o); o.T(o.shine, o.lathe([[.23, .1], [.231, .12], [.222, .129], [.2, .127], [.194, .118], [.194, .1]]), 0, 0, 0); o.spin(o.holes, o.cyl(.0062, .01, 8).rotateZ(H).translate(.1295, .2125, 0), 0, 12); o.spin(o.holes, o.box(.006, .014, .034, .002).translate(.1262, .2215, 0), 0, 12, .5);
    for (const s of [1, -1]) { o.spin(o.rim, spoke([[s * -.004, .045], [s * .034, .045], [s * .03, .11], [s * .082, .206], [s * .044, .206], [s * 0, .13]], { depth: .028, x0: .03 }), 0, 6); o.spin(o.shine, spoke([[s * .004, .07], [s * .026, .07], [s * .022, .112], [s * .075, .204], [s * .052, .204], [s * .004, .124]], { depth: .006, x0: .058, bow: .015 }), 0, 6); } o.spin(o.shine, o.box(.012, .008, .034, .002).translate(.085, .135, 0), 0, 6); o.T(o.rim, o.cyl(.066, .06, 32), .045, 0, 0, 0, 0, H); o.T(o.holes, o.cyl(.036, .012, 24), .078, 0, 0, 0, 0, H); o.spin(o.shine, o.cyl(.007, .014, 6).rotateZ(H).translate(.077, .052, 0), 0, 6, .5); },
  // Wrangler Rubicon: чёрный диск, шлифованные кромки спиц
  rubi(o) { barrel(o); o.T(o.rim, o.lathe([[.23, .1], [.231, .116], [.222, .122], [.206, .12], [.2, .09]]), 0, 0, 0); for (const s of [1, -1]) { o.spin(o.rim, spoke([[s * 0, .04], [s * .036, .05], [s * .03, .12], [s * .07, .206], [s * .035, .206], [s * 0, .15]], { depth: .026, x0: .03 }), 0, 6); o.spin(o.shine, spoke([[s * .031, .07], [s * .036, .07], [s * .033, .12], [s * .07, .205], [s * .06, .205], [s * .026, .124]], { depth: .006, x0: .058, bow: .015 }), 0, 6); } o.T(o.rim, o.cyl(.064, .055, 32), .045, 0, 0, 0, 0, H); o.T(o.holes, o.cyl(.03, .01, 24), .075, 0, 0, 0, 0, H); o.spin(o.shine, o.cyl(.0075, .014, 6).rotateZ(H).translate(.075, .048, 0), 0, 5, .5); }
};
