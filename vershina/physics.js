// Физика внедорожника: твёрдое тело с 6 степенями свободы, 4 независимых колеса,
// раздатка и блокировки, скольжение шин, продавливание грунта, вода, лебёдка, столкновения.
import { HALF, WATER, BRIDGE, heightAt, deformAt, surfaceAt, stamp, inRiver, onBridge, brookAt } from './terrain.js?v=68';
const G = 9.81, DT = 1 / 240;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
// Машины: размеры, масса, подвеска, мотор. Колёса: x + влево, z + вперёд, сначала передняя ось
const box = (hx, b, zf, zr, c, zc) => [[hx * .7, b, zf * .8], [-hx * .7, b, zf * .8], [hx * .7, b, 0], [-hx * .7, b, 0], [hx * .7, b, zr * .8], [-hx * .7, b, zr * .8], [hx * .95, b * .45, zf], [-hx * .95, b * .45, zf], [hx * .95, b * .45, zr], [-hx * .95, b * .45, zr], ...c.flatMap(([x, y, z]) => [[x, y, z], [-x, y, z]])];
export const CFGS = {
  suv: {
    mass: 1850, R: .43, tw: .17, half: [.88, .5, 2.08], cz: 0, wheels: [[.78, 1.28], [-.78, 1.28], [.78, -1.24], [-.78, -1.24]],
    attachY: .06, L: .52, travel: .4, k: 41000, cb: 3600, cr: 4700, arb: 5200, I: [2100, 2350, 720], ride: .78, over: .75, clr: .5,
    gears: [4.1, 2.35, 1.5, 1.05, .82], rev: 4.2, final: 4.3, low: 2.5, idle: 800, redline: 4700, peak: [255, 2500, 3300], Iw: 2.2, Ie: .0011, brk: [2100, 1500], hand: 3600, kl: [32, 90, 2600], maxS: .62, wb: .31, drag: .95,
    wade: [.38, 1.3], hook: [0, -.12, 2.1],
    pts: [  [.6, -.33, 1.5], [-.6, -.33, 1.5], [.6, -.33, 0], [-.6, -.33, 0], [.6, -.33, -1.5], [-.6, -.33, -1.5], [0, -.5, 1.28], [0, -.5, -1.24], [.84, -.14, 2.05], [-.84, -.14, 2.05], [.84, -.14, -2.05], [-.84, -.14, -2.05], [.8, .45, 1.95], [-.8, .45, 1.95], [.66, 1.08, .25], [-.66, 1.08, .25], [.66, 1.08, -1.95], [-.66, 1.08, -1.95], [.86, .4, 0], [-.86, .4, 0] ]
  },
  // «Урал NEXT» 6x6: база 3525 + 1400, 8,6 т, шины 425/85 R21, рядная шестёрка 6,65 л
  truck: {
    mass: 8650, R: .628, tw: .24, half: [1.2, .8, 3.82], cz: -.32, wheels: [[1.0, 2.35], [-1.0, 2.35], [1.0, -1.175], [-1.0, -1.175], [1.0, -2.575], [-1.0, -2.575]],
    attachY: .02, L: .62, travel: .42, k: 98000, cb: 10500, cr: 13900, arb: 29000, I: [40000, 43000, 8200], ride: 1.09, over: 1.05, clr: .74,
    gears: [5.4, 3.2, 2.0, 1.35, 1], rev: 5.6, final: 7.1, low: 2.15, idle: 600, redline: 2700, peak: [800, 1450, 1950], Iw: 26, Ie: .0045, brk: [8800, 7200], hand: 16000, kl: [145, 420, 13500], maxS: .64, wb: .19, drag: 3.6,
    wade: [.3, 2.1], hook: [0, -.1, 3.5],
    pts: box(1.18, -.36, 3.45, -4.0, [[1.15, .5, 3.2], [1.0, 1.8, 1.2], [1.0, 1.8, .1], [1.15, 1.95, -.5], [1.15, 1.95, -4.05], [1.2, .5, -2.2]]).concat([[0, -.58, 2.35], [0, -.58, -1.175], [0, -.58, -2.575]])
  },
  // Porsche 911 Dakar: база 2450, колея 1617/1572, 1605 кг, полный привод; мотор мощный, просвет меньше всех
  sedan: {
    mass: 1690, R: .362, tw: .2, half: [.9, .42, 2.24], cz: -.05, wheels: [[.79, 1.21], [-.79, 1.21], [.775, -1.24], [-.775, -1.24]],
    attachY: .06, L: .48, travel: .36, k: 41500, cb: 3700, cr: 4700, arb: 9500, I: [2150, 2400, 640], ride: .68, over: .65, clr: .46,
    gears: [4.0, 2.5, 1.7, 1.25, .95], rev: 3.9, final: 4.2, low: 2.0, idle: 850, redline: 7000, peak: [400, 4000, 4600], Iw: 1.6, Ie: .0008, brk: [2500, 1700], hand: 3300, kl: [36, 95, 2400], maxS: .62, wb: .32, drag: .5,
    wade: [.3, 1.05], hook: [0, -.1, 2.25], tc: 1.2,
    pts: box(.86, -.25, 2.0, -2.1, [[.72, .1, 1.95], [.8, .1, -2.05], [.48, .7, .1], [.48, .68, -.8], [.88, .2, 0]]).concat([[0, -.3, 1.21], [0, -.3, -1.24]])
  },
  // «Соболь» 4x4 с двойной кабиной, бортом и тентом: на рессорах, тяговитый дизель, кренится сильнее внедорожника
  sobol: {
    mass: 2450, R: .4, tw: .165, half: [.97, .8, 2.65], cz: -.1, wheels: [[.84, 1.45], [-.84, 1.45], [.84, -1.31], [-.84, -1.31]],
    attachY: .06, L: .5, travel: .36, k: 55000, cb: 4700, cr: 6100, arb: 7600, I: [4900, 5100, 1500], ride: .73, over: .68, clr: .48,
    gears: [4.2, 2.35, 1.45, 1, .8], rev: 4.0, final: 4.9, low: 2.1, idle: 750, redline: 3900, peak: [300, 2000, 2700], Iw: 2.4, Ie: .0014, brk: [2600, 1900], hand: 4600, kl: [40, 110, 3400], maxS: .6, wb: .29, drag: 1.3,
    wade: [.34, 1.5], hook: [0, -.05, 2.45],
    pts: box(.95, -.29, 2.35, -2.84, [[.9, .4, 2.0], [.84, 1.5, .7], [.95, 1.9, -.55], [.95, 1.9, -1.7], [.95, 1.9, -2.92], [.97, .34, -2.92], [.95, .4, -.4]]).concat([[0, -.46, 1.45], [0, -.46, -1.31]])
  },
  // Jeep Wrangler Rubicon: база 3008, колея 1598, неразрезные мосты, понижайка 4:1, турбомотор 2.0 (272 л.с., 400 Нм)
  jeep: {
    mass: 2050, R: .415, tw: .175, half: [.92, .55, 2.28], cz: -.02, wheels: [[.8, 1.5], [-.8, 1.5], [.8, -1.508], [-.8, -1.508]],
    attachY: .06, L: .54, travel: .43, k: 41900, cb: 3700, cr: 4900, arb: 4600, I: [3050, 3350, 1000], ride: .775, over: .75, clr: .5,
    gears: [4.4, 2.6, 1.65, 1.15, .85], rev: 4.3, final: 4.1, low: 4, idle: 750, redline: 5500, peak: [400, 2950, 6200], Iw: 2.2, Ie: .0010, brk: [2500, 1750], hand: 3900, kl: [34, 95, 3000], maxS: .62, wb: .3, drag: 1.1,
    wade: [.36, 1.4], hook: [0, -.15, 2.38],
    pts: box(.8, -.28, 1.95, -2.1, [[.9, .15, 1.95], [.66, 1.05, .4], [.68, 1.04, -2.05], [.9, .15, -1.9], [.79, .45, -.2]]).concat([[0, -.5, 1.5], [0, -.5, -1.508], [.8, -.2, 2.25], [-.8, -.2, 2.25]])
  },
  // Suzuki Jimny JB74, три двери: база 2250, колея 1395/1405, рама, неразрезные мосты, 1.5 (102 л.с., 130 Нм), понижайка 2:1
  jimny: {
    mass: 1210, R: .347, tw: .15, half: [.8, .5, 1.72], cz: .02, wheels: [[.698, 1.125], [-.698, 1.125], [.7, -1.125], [-.7, -1.125]],
    attachY: .06, L: .477, travel: .38, k: 28500, cb: 2350, cr: 3100, arb: 2700, I: [1150, 1270, 420], ride: .66, over: .66, clr: .44,
    gears: [4.425, 2.6, 1.7, 1.19, .92], rev: 4.3, final: 5.4, low: 2.05, idle: 800, redline: 6300, peak: [134, 4000, 5200], Iw: 1.3, Ie: .0005, brk: [1550, 1050], hand: 2300, kl: [24, 66, 1900], maxS: .64, wb: .42, drag: .85,
    wade: [.3, 1.15], hook: [0, -.2, 1.8],
    pts: box(.72, -.31, 1.45, -1.45, [[.8, .02, 1.6], [.8, -.12, -1.6], [.6, .98, .35], [.62, .98, -1.55], [.73, .36, 0]]).concat([[0, -.43, 1.125], [0, -.43, -1.125], [0, .2, -1.84]])
  },
  // Ram 1500 TRX: база 3685, колея 1892, 3 т, компрессорный V8 6.2 (702 л.с., 881 Нм), шины 35 дюймов
  ram: {
    mass: 3000, R: .445, tw: .2, half: [1.08, .6, 2.95], cz: -.1, wheels: [[.946, 1.84], [-.946, 1.84], [.941, -1.845], [-.941, -1.845]],
    attachY: .06, L: .59, travel: .47, k: 56600, cb: 5300, cr: 7300, arb: 8200, I: [7300, 7900, 2000], ride: .845, over: .8, clr: .53,
    gears: [4.1, 2.45, 1.6, 1.15, .84], rev: 3.9, final: 3.9, low: 2.64, idle: 750, redline: 6200, peak: [882, 4600, 4430], Iw: 3, Ie: .0014, brk: [3700, 2600], hand: 5400, kl: [48, 135, 4200], maxS: .6, wb: .26, drag: 1.25,
    wade: [.4, 1.45], hook: [0, -.07, 2.92], tc: 1.3,
    pts: box(1.0, -.27, 2.6, -2.8, [[.95, .45, 2.35], [.72, 1.1, .4], [.72, 1.1, -.75], [.98, .7, -2.85], [.98, .5, 0]]).concat([[0, -.42, 2.2], [0, -.58, -1.845]])
  },
  // багги: трубчатая рама, мотор сзади, ход подвески полметра
  buggy: {
    mass: 940, R: .4, tw: .2, half: [.9, .5, 1.9], cz: -.08, wheels: [[.92, 1.42], [-.92, 1.42], [.92, -1.38], [-.92, -1.38]],
    attachY: .12, L: .7, travel: .5, k: 12600, cb: 1350, cr: 1950, arb: 2300, I: [980, 1150, 380], ride: .77, over: .78, clr: .52,
    gears: [3.7, 2.3, 1.55, 1.12, .86], rev: 3.8, final: 6.4, low: 2.1, idle: 1300, redline: 8300, peak: [118, 5600, 6200], Iw: 1.2, Ie: .0004, brk: [1350, 900], hand: 1900, kl: [30, 80, 1500], maxS: .62, wb: .3, drag: .7,
    wade: [.36, 1.2], hook: [0, -.08, 1.95], tc: 1.1,
    pts: box(.66, -.23, 1.75, -1.65, [[.36, .02, 1.98], [.5, 1.1, .05], [.5, 1.1, -.58], [.46, .4, -1.7], [.7, .36, 0]]).concat([[0, -.23, 1.2], [0, -.23, -1.2]])
  }
};
const torqueAt = (C, r) => r > C.redline ? 0 : C.peak[0] * (1 - ((r - C.peak[1]) / C.peak[2]) ** 2 * .75);
export class Car {
  constructor(T, colliders, C = CFGS.suv) {
    this.C = C; this.ms = C.mass / 1850; this.sN = C.mass / C.wheels.length / 462.5; this.broke = []; this.felled = [];
    this.T = T; this.p = [0, 0, 0]; this.q = [0, 0, 0, 1]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    this.pp = [0, 0, 0]; this.pq = [0, 0, 0, 1];
    this.wh = C.wheels.map((a, i) => ({ i, x: a[0], z: a[1], om: 0, ang: 0, comp: 0, pc: .1, N: 0, slip: 0, sx: 0, sy: 0, steer: 0, contact: false, surf: { key: 'dirt', mu: .6, sink: 0 }, cp: [0, 0, 0], depth: 0, water: 0, mu: 0, grip: 0, N0: C.mass * G / C.wheels.length, fy: 0, hp: 1, off: false }));
    this.gear = 1; this.rpm = 800; this.shift = 0; this.lowRange = false; this.lock = false; this.steer = 0; this.thr = 0; this.brk = 0; this.acc = 0; this.n = 0;
    this.winter = false; this.winch = null; this.speed = 0; this.dirty = []; this.water = 0; this.impact = 0; this.dir = 1; this.flood = 0; this.stalled = 0; this.scrape = 0; this.tm = 0;
    this.dmg = 0; this.hurts = []; this.ht = this.fh = -999; this.peak = { hit: 0, drop: 0, body: 0 }; this.grid = new Map(); for (const c of colliders) this.addCollider(c); this.R = new Float64Array(9);
  }
  addCollider(c) { const r = c.r + 5; for (let i = Math.floor((c.x - r) / 8); i <= Math.floor((c.x + r) / 8); i++) for (let j = Math.floor((c.z - r) / 8); j <= Math.floor((c.z + r) / 8); j++) { const k = i * 1000 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(c); } }
  // поломки: sev 0..1 портит кузов и мотор, wheel - номер колеса, которому досталось, wd - сколько здоровья оно теряет (1 и больше: оторвало)
  hurt(sev, at, dir, v, wheel = -1, wd = 0) {
    // удар спереди иногда отрывает не переднее колесо, а заднее: ломает мост
    if (wd >= .8 && wheel >= 0 && wheel < 2 && Math.random() < .35) wheel = this.wh.length - 2 + wheel;
    const w = this.wh[wheel]; let off = false;
    if (w && !w.off && wd > 0) { w.hp -= wd; if (w.hp <= 0) { w.hp = .05; if (this.wh.filter(q => q.off).length < (this.wh.length > 4 ? 2 : 1)) { off = true; w.hp = 0; w.off = true; w.om = w.N = 0; w.contact = false; sev += .12; } } }
    this.dmg = clamp(this.dmg + sev, 0, 1); this.hurts.push({ sev, at, dir, v, wheel, off });
  }
  // погнутая рулевая тяга уводит в сторону
  bent() { let b = 0; for (const w of this.wh) if (w.i < 2 && !w.off) b += (1 - w.hp) * .09 * Math.sign(w.x); return b; }
  lost() { return this.wh.reduce((s, w) => s + (w.off ? 1 : 0), 0); }
  repair() { this.dmg = 0; for (const w of this.wh) { w.off = false; w.hp = 1; w.pc = .1; } }
  near() { return this.grid.get(Math.floor(this.p[0] / 8) * 1000 + Math.floor(this.p[2] / 8)) || []; }
  reset(x, z, yaw) {
    let h = -1e9; for (const [a, b] of [[0, 0], [1, 1.4], [-1, 1.4], [1, -1.4], [-1, -1.4]]) h = Math.max(h, heightAt(this.T, x + a, z + b));
    this.p = [x, h + this.C.ride + .07, z]; this.q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.wh.forEach(w => { w.om = 0; w.pc = .1; }); this.winch = null; this.gear = 1; this.flood = 0; this.stalled = 0; this.pp = [...this.p]; this.pq = [...this.q]; this.acc = 0; this.steer = 0;
  }
  rot() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); return R; }
  toW(l) { const R = this.R; return [R[0] * l[0] + R[1] * l[1] + R[2] * l[2], R[3] * l[0] + R[4] * l[1] + R[5] * l[2], R[6] * l[0] + R[7] * l[1] + R[8] * l[2]]; }
  toL(a) { const R = this.R; return [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]]; }
  force(r, f) { this.F[0] += f[0]; this.F[1] += f[1]; this.F[2] += f[2]; this.M[0] += r[1] * f[2] - r[2] * f[1]; this.M[1] += r[2] * f[0] - r[0] * f[2]; this.M[2] += r[0] * f[1] - r[1] * f[0]; }
  velAt(r) { const w = this.w, v = this.v; return [v[0] + w[1] * r[2] - w[2] * r[1], v[1] + w[2] * r[0] - w[0] * r[2], v[2] + w[0] * r[1] - w[1] * r[0]]; }
  groundY(x, z, y, near) { let h = heightAt(this.T, x, z, y); for (const c of near) if (c.rock) { const d = (x - c.x) ** 2 + (z - c.z) ** 2; if (d < c.r * c.r) h = Math.max(h, c.y + c.h * Math.sqrt(1 - d / (c.r * c.r))); } return h; }
  // мягкий верхний слой проминается под колесом ещё до того, как останется колея
  softY(x, z, y, near, soft) { const h = this.groundY(x, z, y, near); return soft ? h - Math.max(0, soft - deformAt(this.T, x, z)) * .8 : h; }
  update(dt, inp) {
    this.acc = Math.min(this.acc + dt, .13); this.dirty.length = 0; this.T.slide?.(this.p[0], this.p[2], this.dirty); this.impact *= .85;
    while (this.acc >= DT) { this.pp = [...this.p]; this.pq = [...this.q]; this.step(inp); this.acc -= DT; }
    return this.acc / DT;
  }
  step(inp) {
    const C = this.C, nw = C.wheels.length, rs = C.redline / 4700, sN = this.sN, ms = this.ms, R = this.rot(), T = this.T, v = this.v, near = this.near(); this.n++;
    const up = [R[1], R[4], R[7]], fw = [R[2], R[5], R[8]], vf = v[0] * fw[0] + v[1] * fw[1] + v[2] * fw[2]; this.speed = vf;
    this.F = [0, -C.mass * G, 0]; this.M = [0, 0, 0];
    // --- педали и коробка
    let gas = inp.gas, brk = 0;                       // gas: -1..1
    if (gas > 0 && vf < -.8) { brk = gas; gas = 0; } else if (gas < 0 && vf > .8) { brk = -gas; gas = 0; }
    if (gas !== 0) this.dir = gas > 0 ? 1 : -1;
    if (this.stalled > 0) { this.stalled -= DT; gas = 0; }
    this.thr += clamp(Math.abs(gas) - this.thr, -DT * 5, DT * (C.th || 2.6)); this.brk += clamp(brk - this.brk, -DT * 9, DT * 5);
    const maxS = C.maxS / (1 + Math.max(0, Math.abs(vf) - 4) * .085);
    // в заносе колёса сами доворачивают в сторону движения, как от стабилизирующего момента на настоящем руле
    const vs = v[0] * R[0] + v[1] * R[3] + v[2] * R[6], slide = vf > 5 ? Math.atan2(vs, vf) : 0, tgt = clamp(inp.steer * maxS + clamp(slide, -.5, .5) * .55 * clamp((vf - 5) / 5, 0, 1) * (slide * inp.steer < 0 ? 1 - Math.abs(inp.steer) : 1) + this.bent(), -C.maxS, C.maxS); this.steer += clamp(tgt - this.steer, -DT * (C.sr || 1.7), DT * (C.sr || 1.7));
    const tr = this.lowRange ? C.low : 1, na = nw - this.lost(), omAvg = this.wh.reduce((a, w) => a + w.om, 0) / Math.max(1, na);
    const g = this.dir < 0 ? C.rev : C.gears[this.gear - 1], ratio = g * C.final * tr;
    const er = Math.abs(omAvg) * ratio * 9.549, slipRpm = C.idle + this.thr * 1500 * rs / (this.gear > 1 ? 1.6 : 1), tgtR = Math.max(er, slipRpm);
    this.rpm += (tgtR - this.rpm) * Math.min(1, DT * 14); if (this.stalled > 0) this.rpm *= .97;
    if (this.shift > 0) this.shift -= DT; else if (this.dir > 0) {
      const vr = Math.abs(vf) / C.R * C.final * tr * 9.549, coast = this.thr < .05, u = (2300 + this.thr * 1600) * rs, up_ = coast ? C.redline * (this.lowRange ? 1.02 : .72) : u, dn = coast && this.lowRange ? C.redline * .8 : u * .72; // под сброс газа держим передачу: тормозит мотор
      if (this.gear < 5 && vr * g > up_) { this.gear++; this.shift = .28; } else if (this.gear > 1 && vr * C.gears[this.gear - 2] < dn) { this.gear--; this.shift = .2; }
    } else this.gear = 1;
    let Te = (this.shift > 0 ? .25 : 1) * this.thr * torqueAt(C, this.rpm) * ratio * .86 * this.dir;
    if (this.thr < .05 && Math.abs(omAvg) > .5) Te -= Math.sign(omAvg) * C.peak[0] * (this.lowRange ? .3 : .15) * ratio * clamp(er / 2200 / rs, 0, 1.3);
    // противобуксовочная система: не даёт колёсам закопать машину
    if (C.tc && !this.lock && this.thr > .05) { let m = 0; for (const w of this.wh) m += Math.max(0, w.sx * this.dir) / nw; Te *= clamp(1 - (m - C.tc) / 2.5, .2, 1); }
    // разбитый мотор тянет слабее, на трёх колёсах машина ползёт
    Te *= 1 - .55 * clamp((this.dmg - .35) / .65, 0, 1); if (na < nw) Te *= clamp((6.2 - Math.abs(vf)) / 2.5, 0, 1);
    this.torque = Te; this.slide = slide;
    // --- подвеска
    const wh = this.wh;
    for (const w of wh) {
      const st = w.i < 2 ? Math.atan(Math.tan(this.steer) / (1 - Math.tan(this.steer) * w.x * C.wb)) : 0; w.steer = st;
      const a = this.toW([w.x, C.attachY, w.z]), cs = Math.cos(st), sn = Math.sin(st);
      let f = [fw[0] * cs + R[0] * sn, fw[1] * cs + R[3] * sn, fw[2] * cs + R[6] * sn];
      const cx = this.p[0] + a[0] - up[0] * C.L, cy = this.p[1] + a[1] - up[1] * C.L, cz = this.p[2] + a[2] - up[2] * C.L;
      const sf = w.surf, soft = sf.sink > .03 && cy - C.R < 90 ? sf.sink * .42 : 0; let pen = -9, bo = 0; const hy = cy + C.travel;
      for (let k = -3; k <= 3; k++) { const o = k * .27 * C.R, gx = cx + f[0] * o, gz = cz + f[2] * o, h = this.softY(gx, gz, hy, near, soft) + Math.sqrt(C.R * C.R - o * o) - (cy + f[1] * o); if (h > pen) { pen = h; bo = o; } }
      const comp = clamp(pen / Math.max(.35, up[1]), 0, C.travel + .12), cv = (comp - w.pc) / DT; w.pc = comp; w.comp = comp; w.contact = comp > 0 && up[1] > .1; if (comp > C.travel - .02 && cv > 1.3) this.impact = Math.max(this.impact, Math.min(.8, cv * .16)); /* пробой подвески */ w.f = f; w.bo = bo; if (w.off) { w.contact = false; w.comp = w.pc = 0; }
      if (w.contact && comp > C.travel - .03) { const vd = -(v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) - (this.w[1] * a[2] - this.w[2] * a[1]) * up[0] - (this.w[2] * a[0] - this.w[0] * a[2]) * up[1] - (this.w[0] * a[1] - this.w[1] * a[0]) * up[2]; if (vd > this.peak.drop) this.peak.drop = vd; if (vd > 6 && !(this.n - w.ht < 60)) { w.ht = this.n; this.hurt((vd - 6) * .03, [w.x, C.attachY - C.L, w.z], [0, 1, 0], vd, w.i, (vd - 6) / 4); } }
      let N = 0; if (w.contact) { N = C.k * comp + clamp(cv, -4, 4) * (cv > 0 ? C.cb : C.cr); if (comp > C.travel - .06) N += (comp - C.travel + .06) * 260000 * sN; N = clamp(N, 0, 52000 * sN); }
      w.N = N; const wc = [cx + up[0] * comp, cy + up[1] * comp, cz + up[2] * comp]; w.c = wc; w.r = [wc[0] - this.p[0] + f[0] * bo, wc[1] - this.p[1] - C.R + .02, wc[2] - this.p[2] + f[2] * bo];
    }
    for (let i = 0; i < nw; i += 2) { const d = (wh[i].comp - wh[i + 1].comp) * C.arb; if (wh[i].contact) wh[i].N = Math.max(0, wh[i].N + d); if (wh[i + 1].contact) wh[i + 1].N = Math.max(0, wh[i + 1].N - d); }
    // --- шины
    const kl = C.kl[this.lock ? 2 : this.lowRange ? 1 : 0]; let any = 0;
    for (const w of wh) {
      const x = this.p[0] + w.r[0], z = this.p[2] + w.r[2], y = w.c[1] - C.R; w.cp = [x, y, z]; if (w.off) { w.slip = w.sx = w.sy = w.grip = w.depth = w.om = w.water = 0; continue; }
      const wy = inRiver(x, z, 17) && y < WATER ? WATER : T.logs ? brookAt(T, x, z) : -1e9, inW = clamp((wy - y) / (2 * C.R), 0, 1); w.water = inW; w.wy = wy;
      let Tb = this.brk * C.brk[w.i < 2 ? 0 : 1] + (inp.hand && w.i > 1 ? C.hand : 0), K = 0, vx = 0, Fx = 0, Fy = 0;
      const I = C.Iw + C.Ie * ratio * ratio * (this.thr > .05 ? 1 : .4); let Tq = Te / Math.max(1, na) + kl * omAvg;
      if (w.contact && w.N > 0) {
        any++; const s = surfaceAt(T, x, z, y, w.surf), e = .16, so = s.sink > .03 ? s.sink * .42 : 0;
        const nx = this.softY(x - e, z, y + .5, near, so) - this.softY(x + e, z, y + .5, near, so), nz = this.softY(x, z - e, y + .5, near, so) - this.softY(x, z + e, y + .5, near, so), nl = 1 / Math.hypot(nx, nz, 2 * e), n = [clamp(nx * nl, -.75, .75), 2 * e * nl, clamp(nz * nl, -.75, .75)];
        const dn = w.f[0] * n[0] + w.f[1] * n[1] + w.f[2] * n[2]; let f = [w.f[0] - n[0] * dn, w.f[1] - n[1] * dn, w.f[2] - n[2] * dn]; const fl = 1 / Math.hypot(...f); f = f.map(a => a * fl);
        const l = [n[1] * f[2] - n[2] * f[1], n[2] * f[0] - n[0] * f[2], n[0] * f[1] - n[1] * f[0]], vc = this.velAt(w.r);
        vx = vc[0] * f[0] + vc[1] * f[1] + vc[2] * f[2]; const vy = vc[0] * l[0] + vc[1] * l[1] + vc[2] * l[2];
        const dep = clamp(deformAt(T, x, z), 0, .5); w.depth = dep; const tk = s.key === 'snow' ? this.winter ? 1.36 : .7 : s.key === 'ice' ? this.winter ? 2.1 : .72 : this.winter ? .95 : 1, mu = (this.tyre?.[s.key] ?? this.tyre?._ ?? 1) * s.mu * tk * (1 - .25 * inW) * (this.wob && s.key === 'wood' ? 1 - .55 * this.wob : 1) * clamp(1.1 - .1 * w.N / w.N0, .72, 1.08), d0 = 1.1 + s.slipK * .07;
        const solve = om => { const sx = om * C.R - vx, d = Math.max(Math.abs(vx), Math.abs(om * C.R), d0), m = Math.hypot(sx, vy) / d, q = m * s.slipK * .55;
          let c = q < 1 ? q * (2 - q) : 1 - (s.slipK > 6 ? .2 : .04) * Math.min(1, (q - 1) * .28); if (s.key === 'mud') { const a = Math.abs(sx); c = c * (1.12 - .42 * clamp((a - 2.2) / 7, 0, 1)); }
          const Fm = mu * w.N * c; w.slip = m; return m > 1e-5 ? Fm / (m * d) : mu * w.N * 1.1 * s.slipK / d; };
        K = solve(w.om); let o = w.om;
        for (let it = 0; it < 2; it++) { const br = Tb * Math.sign(w.om || vx); o = (I * w.om / DT + Tq - br + K * C.R * vx) / (I / DT + K * C.R * C.R + kl); if (Tb > 0 && Math.sign(o) !== Math.sign(w.om || vx)) o = 0; K = (K + solve(o)) / 2; }
        w.om = o; Fx = K * (o * C.R - vx); { const fy = -K * vy; w.fy += (fy - w.fy) * Math.min(1, (Math.abs(vx) + 2.5) * DT / .14); Fy = Math.abs(fy) < Math.abs(w.fy) || fy * w.fy < 0 ? fy : w.fy + (fy - w.fy) * .4; } // боковая сила нарастает, пока шина скручивается
        const roll = (s.roll + (this.tyre?._roll || 0) + (s.soft > .3 ? dep * .17 * s.soft : 0)) * w.N * clamp(vx * 3, -1, 1); w.sx = o * C.R - vx; w.sy = vy; w.mu = mu; w.grip = clamp(Math.hypot(Fx, Fy) / (mu * w.N + 1), 0, 1);
        const fs = w.N / Math.max(.5, n[0] * up[0] + n[1] * up[1] + n[2] * up[2]);
        this.force(w.r, [n[0] * fs + f[0] * (Fx - roll) + l[0] * Fy, n[1] * fs + f[1] * (Fx - roll) + l[1] * Fy, n[2] * fs + f[2] * (Fx - roll) + l[2] * Fy]);
        // колея: проезд прижимает, буксование роет
        if (this.n % 6 === w.i && s.key !== 'wood' && s.key !== 'rock' && s.key !== 'ice' && !onBridge(x, z)) {
          const sp = Math.abs(w.sx), pass = s.sink * .42, dig = s.sink, lim = Math.min(.47, sp > 1.2 ? dig : pass), rate = (Math.abs(vx) * .9 + Math.max(0, sp - 1) * .09 * s.soft + .05) * w.N / 4600 / sN;
          const nd = dep < lim ? dep + (lim - dep) * Math.min(1, rate * 6 * DT * 6) : dep; this.dirty.push(stamp(T, x, z, nd, C.tw, .55 + .45 * Math.min(1, sp / 3), .3));
        }
      } else { w.slip = 0; w.sx = 0; w.sy = 0; w.grip = 0; w.depth = 0; w.om = (I * w.om / DT + Tq) / (I / DT + kl); if (Tb > 0) w.om *= .9; w.om *= .9995; }
      w.om = clamp(w.om, -95, 95); w.ang += w.om * DT;
      if (inW > 0) { const vc = this.velAt(w.r), sp = Math.hypot(vc[0], vc[1], vc[2] - .7); this.force(w.r, [-vc[0] * sp * 95 * inW * C.R / .43, -vc[1] * sp * 60 * inW, -(vc[2] - .7) * sp * 95 * inW * C.R / .43]); }
    }
    // --- брёвна не закреплены: на скорости они раскатываются и машину уводит вбок
    if (T.logs) { const on = wh.reduce((s, w) => s + (w.contact && w.surf.key === 'wood' ? 1 : 0), 0); if (on > 1) { if (!this.lgt) this.lgs = Math.sin(this.n * 1.7) < 0 ? -1 : 1; this.lgt = 60; const s = this.wob = clamp((Math.abs(vf) - 6.4) / 4.5, 0, 1.3); if (s > 0) { const f = C.mass * 6.5 * s * this.lgs; this.F[0] += R[0] * f; this.F[2] += R[6] * f; this.M[1] += f * .35; } } else if (this.lgt) { this.lgt--; if (!this.lgt) this.wob = 0; } }
    // --- кузов и вода
    const d = inRiver(this.p[0], this.p[2], 18) ? clamp((WATER - (this.p[1] - C.wade[0])) / C.wade[1], 0, 1) : 0; this.water = d;
    if (d > 0) { const sp = Math.hypot(v[0], v[1], v[2] - .8); this.force([0, .1, 0], [-v[0] * (260 + 620 * sp) * d * C.half[0] * 1.14, C.mass * G * .78 * d - v[1] * 5200 * d * ms, -(v[2] - .8) * (260 + 620 * sp) * d * C.half[0] * 1.14]); for (let i = 0; i < 3; i++) this.M[i] -= this.w[i] * 2600 * d * ms;
      if (d > .68) { this.flood += DT; if (this.flood > 1.6 && this.stalled <= 0) { this.stalled = 3; } } else this.flood = 0; }
    let sc = 0;
    for (const l of na < nw ? [...C.pts, ...wh.filter(w => w.off).map(w => [w.x, C.attachY - C.L + C.R * .28, w.z, 1])] : C.pts) {
      const r = this.toW(l), x = this.p[0] + r[0], y = this.p[1] + r[1], z = this.p[2] + r[2], h = this.groundY(x, z, y + .6, near), pen = h - y; if (pen <= 0) continue;
      const vc = this.velAt(r), sm = surfaceAt(T, x, z, y, this._s || (this._s = {})), soft = sm.key === 'mud'; const N = clamp((soft ? 42000 : 95000) * ms * pen - vc[1] * (soft ? 5200 : 7000) * ms, 0, 70000 * ms), vt = Math.hypot(vc[0], vc[2]) + .05, fr = Math.min((l[3] ? .3 : soft ? .32 : .5) * N, vt * 5200 * ms) / vt;
      this.force(r, [-vc[0] * fr, N, -vc[2] * fr]); sc += N * vt; if (vc[1] < -1.6) this.impact = Math.max(this.impact, -vc[1] / 5); if (-vc[1] > this.peak.body) this.peak.body = -vc[1]; if (vc[1] < -4 && this.n - this.ht > 60) { this.ht = this.n; this.hurt((-vc[1] - 4) * .06, l, [0, 1, 0], -vc[1]); }
    }
    this.scrape = this.scrape * .97 + Math.min(1, sc / 30000 / ms) * .03;
    // --- лебёдка
    if (this.winch) { const r = this.toW(C.hook), a = this.winch, dx = a.x - this.p[0] - r[0], dy = a.y - this.p[1] - r[1], dz = a.z - this.p[2] - r[2], L = Math.hypot(dx, dy, dz);
      if (inp.reel) a.len = Math.max(1.6, Math.min(a.len, L + .4) - .75 * DT); const vc = this.velAt(r), vr = (vc[0] * dx + vc[1] * dy + vc[2] * dz) / L; const f = L > a.len ? clamp((L - a.len) * 60000 * ms - vr * 5000 * ms, 0, 24000 * ms) : 0; a.f = f; this.force(r, [dx / L * f, dy / L * f, dz / L * f]); if (L < 2.2 || L > 34) this.winch = null; }
    // --- интегрирование
    const sp = Math.hypot(...v), im = DT / C.mass; for (let i = 0; i < 3; i++) this.F[i] -= v[i] * sp * C.drag;
    v[0] += this.F[0] * im; v[1] += this.F[1] * im; v[2] += this.F[2] * im;
    if (any > 2 && (this.brk > .5 || inp.hand || (inp.gas === 0 && Math.abs(vf) < .25)) && sp < .3 && !d) { const k = 1 - 9 * DT; v[0] *= k; v[2] *= k; }
    const m = this.toL(this.M), wl = this.toL(this.w), I = C.I;
    const al = [(m[0] - (I[2] - I[1]) * wl[1] * wl[2]) / I[0], (m[1] - (I[0] - I[2]) * wl[2] * wl[0]) / I[1], (m[2] - (I[1] - I[0]) * wl[0] * wl[1]) / I[2]];
    for (let i = 0; i < 3; i++) wl[i] = clamp((wl[i] + al[i] * DT) * (1 - .12 * DT), -9, 9); this.w = this.toW(wl);
    // --- стволы, столбы и крупные валуны
    for (const c of near) {
      if (c.off || (c.rock && c.h < C.over)) continue; if (c.y1 !== undefined && (this.p[1] < c.y0 || this.p[1] > c.y1)) continue; if (c.rock && this.p[1] - C.clr > c.y + c.h) continue;
      const rr = c.rock ? c.r * .72 : c.r, l = this.toL([c.x - this.p[0], 0, c.z - this.p[2]]); l[2] -= C.cz; const hx = C.half[0], hz = C.half[2]; if (Math.abs(l[0]) > hx + rr || Math.abs(l[2]) > hz + rr) continue;
      const qx = clamp(l[0], -hx, hx), qz = clamp(l[2], -hz, hz); let dx = qx - l[0], dz = qz - l[2], dd = Math.hypot(dx, dz), pen;
      if (dd > 1e-4) { if (dd > rr) continue; pen = rr - dd; dx /= dd; dz /= dd; } else { const ax = hx - Math.abs(l[0]), az = hz - Math.abs(l[2]); if (ax < az) { dx = -Math.sign(l[0]) || 1; dz = 0; pen = ax + rr; } else { dx = 0; dz = -Math.sign(l[2]) || 1; pen = az + rr; } }
      let n = this.toW([dx, 0, dz]); n[1] = 0; const nl = Math.hypot(n[0], n[2]) || 1; n = [n[0] / nl, 0, n[2] / nl]; const r = this.toW([qx, .05, qz + C.cz]), vc = this.velAt(r), vn = vc[0] * n[0] + vc[2] * n[2];
      // ограда: от удара или долгого нажима разваливается, машине достаётся немного
      if (c.fence) { const f = c.fence, need = (f.min || 1.4) / Math.sqrt(Math.max(1, ms * .6)); if (this.thr > .5 && f.min < 3) f.push += DT; if (vn < -need || f.push > .5) { f.off = true; for (const q of f.c) q.off = true; const hv = Math.hypot(v[0], v[2]); f.dir = hv > .5 ? [v[0] / hv, v[2] / hv] : [-n[0], -n[2]]; f.v = Math.max(hv, 1.5); this.broke.push(f); const k = 1 - Math.min(.22, (f.kg || 60) * 1.6 / C.mass); v[0] *= k; v[2] *= k; this.impact = Math.max(this.impact, .5);
        if (vn < -2.5 && !(this.n - this.fh < 110)) { this.fh = this.n; this.hurt(Math.min(.04, .008 + (-vn - 2.5) * .0026 * (f.hard || 1)) / Math.sqrt(Math.max(1, ms)), [qx, .05, qz + C.cz], [dx, 0, dz], -vn); } continue; } }
      // дерево: тяжёлая машина валит с первого удара или просто толкая, лёгкая сперва надламывает
      if (c.small) { if (-vn > 1 || this.thr > .3 && -vn > .15) { c.off = true; this.felled.push({ c, dir: [-n[0], -n[2]], v: -vn, y: this.p[1] - .1 }); const k = 1 - Math.min(.1, 70 * c.r / .15 / C.mass); v[0] *= k; v[2] *= k; this.impact = Math.max(this.impact, .22); } continue; } // тонкое деревце не держит никого
      if (c.tree && c.r < 1.2) { const t = c.tree, heavy = C.mass > 5000, now = performance.now() / 1000; if (heavy && this.thr > .5) t.push = (t.push || 0) + DT;
        if (-vn > (heavy ? 1.6 : 3) || t.push > .7) { const fell = heavy || c.r < .17 || (t.hits && now - t.ht > .6);
          if (fell) { c.off = true; const dv = Math.min(-vn * .55, 15000 * (c.r / .3) ** 2 / C.mass); this.felled.push({ c, dir: [-n[0], -n[2]], v: -vn, y: this.p[1] - .1, heavy }); v[0] += n[0] * dv; v[2] += n[2] * dv; if (-vn > 5 && this.n - this.ht > 40) { this.ht = this.n; this.hurt(Math.min(.3, (-vn - 5) * .035 * Math.min(1, c.r / .3)) * (heavy ? .25 : 1), [qx, .05, qz + C.cz], [dx, 0, dz], -vn); } this.impact = Math.max(this.impact, clamp(-vn / 7, .35, 1)); continue; }
          if (!t.hits) { t.hits = 1; t.ht = now; this.felled.push({ c, dir: [-n[0], -n[2]], v: -vn, y: this.p[1] - .1, crack: true }); } } }
      this.p[0] += n[0] * pen * .35; this.p[2] += n[2] * pen * .35; if (vn > 0) continue;
      const imp = (nn, vv, e) => { const rl = this.toL(r), nn2 = this.toL(nn), cr = [rl[1] * nn2[2] - rl[2] * nn2[1], rl[2] * nn2[0] - rl[0] * nn2[2], rl[0] * nn2[1] - rl[1] * nn2[0]]; const j = -(1 + e) * vv / (1 / C.mass + cr[0] ** 2 / I[0] + cr[1] ** 2 / I[1] + cr[2] ** 2 / I[2]); return [j, cr]; };
      const ap = (nn, j, cr) => { for (let i = 0; i < 3; i++) v[i] += nn[i] * j / C.mass; const dw = this.toW([cr[0] * j / I[0], cr[1] * j / I[1], cr[2] * j / I[2]]); for (let i = 0; i < 3; i++) this.w[i] += dw[i]; };
      const [j, cr] = imp(n, vn, .12); ap(n, j, cr); if (-vn > .8) { this.impact = Math.max(this.impact, -vn / 6); this.hit = c; }
      if (-vn > this.peak.hit) this.peak.hit = -vn;
      if (-vn > 5 && this.n - this.ht > 40) { this.ht = this.n; const x = -vn; let wi = -1, wd = 9; for (const w of wh) { const d = Math.hypot(w.x - qx, w.z - qz - C.cz); if (!w.off && d < wd) { wd = d; wi = w.i; } } this.hurt(((x - 5) / 13) ** 1.2 * .9 / Math.sqrt(Math.max(1, ms)), [qx, .05, qz + C.cz], [dx, 0, dz], x, wd < 1.05 + C.R - .43 ? wi : -1, x > 10.5 ? 1 : Math.max(0, (x - 6.5) / 6)); }
      const t = [-n[2], 0, n[0]], vt = vc[0] * t[0] + vc[2] * t[2], [jt, ct] = imp(t, vt, 0); ap(t, clamp(jt, -.35 * j, .35 * j), ct);
    }
    this.mate?.(this); // машина друга: coop.js
    for (let i = 0; i < 3; i++) this.p[i] += v[i] * DT;
    const lim = HALF - 14; for (const i of [0, 2]) if (Math.abs(this.p[i]) > lim) { this.p[i] = Math.sign(this.p[i]) * lim; v[i] *= -.1; }
    const [x, y, z, w] = this.q, [a, b, c] = this.w.map(k => k * DT * .5); let q = [x + a * w + b * z - c * y, y + b * w + c * x - a * z, z + c * w + a * y - b * x, w - a * x - b * y - c * z]; const nq = 1 / Math.hypot(...q); this.q = q.map(k => k * nq);
    if (!isFinite(this.p[0] + this.p[1] + this.q[0])) { this.reset(this.safe?.[0] || 0, this.safe?.[1] || 0, 0); }
  }
}
