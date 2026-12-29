// Динамика Л-410 УВП-Э20: шесть степеней свободы, шаг 1/240 с.
// Ограничения скоростей из карты данных EASA/LET (A048): VMO 335, закрылки 18° до 250, 42° до 220, шасси до 250, VMC 135 км/ч.
import * as THREE from './lib/three.module.js';
export const KMH = 3.6, G = 9.81;
export const L410 = { S: 34.86, b: 19.48, c: 1.79, empty: 4180, mtow: 6600, Ix: 33000, Iy: 37000, Iz: 64000, P: 559000, ye: 2.41, vmo: 335, vfe1: 250, vfe2: 220, vlo: 250, vmca: 135 };
const V3 = THREE.Vector3, cl = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, D = Math.PI / 180;
const ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const FL = [0, 18, 42];
export class Plane {
  constructor(env) {
    this.env = env; // {ground(x,z)->{h,mu,rough,pave}, wind(y,out), turb, temp, cloud(y)->0..1}
    this.pos = new V3(); this.vel = new V3(); this.q = new THREE.Quaternion(); this.om = new V3(); this.mass = 6000; this.fuel = 600;
    this.inp = { pitch: 0, roll: 0, yaw: 0, brake: 0 }; this.lever = 0; this.rev = 0; this.trim = 0;
    this.flapSel = 0; this.flap = 0; this.gearSel = 1; this.gear = 1; this.eng = [mkE(), mkE()]; this.ice = 0; this.boots = false; this.bootT = 0;
    this.assist = true; this.thHold = 0; this.phHold = 0; this.surf = { e: 0, a: 0, r: 0 }; this.gust = new V3(); this.gw = [0, 0, 0, 0]; this.dead = null; this.damage = []; this.air = false; this.touch = null; this.touches = []; this.g = 1; this.gF = 1; this.contacts = 0; this.t = 0; this.stallW = 0; this.buffet = 0;
    this.wheels = [{ p: new V3(0, -1.55, -3.25), k: 95000, c: 11000, n: 1 }, { p: new V3(-1.83, -1.55, .42), k: 260000, c: 26000 }, { p: new V3(1.83, -1.55, .42), k: 260000, c: 26000 }]; for (const w of this.wheels) { w.comp = 0; w.on = false; w.spin = 0; w.slip = 0; }
    this.hard = [['nose', new V3(0, -.75, -5.9)], ['belly', new V3(0, -1.02, 0)], ['belly', new V3(0, -1.0, -3)], ['tail', new V3(0, -.35, 5.6)], ['wing', new V3(-9.9, 1.25, 0)], ['wing', new V3(9.9, 1.25, 0)], ['prop', new V3(-2.41, -.35, -2.6)], ['prop', new V3(2.41, -.35, -2.6)], ['top', new V3(0, 1.5, 0)], ['fin', new V3(0, 4.0, 7)]];
    this.f = {}; this._a = new V3(); this._b = new V3(); this._c = new V3(); this._d = new V3(); this.F = new V3(); this.M = new V3(); this.iq = new THREE.Quaternion(); this.fwd = new V3(0, 0, -1); this.up = new V3(0, 1, 0); this.right = new V3(1, 0, 0); this.W = new V3();
  }
  place(x, y, z, hdg, v = 0, pitch = 0) { this.pos.set(x, y, z); this.q.setFromEuler(new THREE.Euler(pitch, -hdg * D, 0, 'YXZ')); this.fwd.set(0, 0, -1).applyQuaternion(this.q); this.vel.copy(this.fwd).multiplyScalar(v); this.om.set(0, 0, 0); this.thHold = pitch; this.phHold = 0; this.air = v > 20; this.ias = this.tas = v; this.agl = 99; this.angles(); }
  angles() { const f = this.fwd.set(0, 0, -1).applyQuaternion(this.q); this.up.set(0, 1, 0).applyQuaternion(this.q); this.right.set(1, 0, 0).applyQuaternion(this.q); this.pitch = Math.asin(cl(f.y, -1, 1)); this.hdg = (Math.atan2(f.x, -f.z) / D + 360) % 360; this.bank = Math.atan2(-this.right.y, this.up.y); }
  step(dt) { const n = Math.max(1, Math.round(dt * 240)), h = dt / n; for (let i = 0; i < n; i++) this.sub(h); }
  sub(h) {
    if (this.dead) return; this.t += h; const e = this.env, A = L410, P = this.pos, V = this.vel, I = this.inp; this.angles();
    // механизация
    const ft = FL[this.flapSel]; this.flap += cl(ft - this.flap, -5 * h, 5 * h); this.gear = cl(this.gear + (this.gearSel ? 1 : -1) * h / 5, 0, 1); const gd = this.gear;
    // ветер и порывы (фильтрованный шум: у земли слабее по вертикали)
    e.wind(P.y, this.W); const gr = e.ground(P.x, P.z), agl = this.agl = P.y - gr.h, tb = e.turb * lerp(.75, 1, cl(agl / 80, 0, 1));
    const rn = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.63, L = 1.1, sq = Math.sqrt(2 * h / L), gw = this.gw; for (let i = 0; i < 3; i++) gw[i] += -gw[i] * h / L + rn() * sq; gw[3] += -gw[3] * h / .5 + rn() * Math.sqrt(4 * h);
    this.gust.set(gw[0] * tb, gw[1] * tb * .75 * cl(agl / 25, .1, 1), gw[2] * tb);
    this.iq.copy(this.q).invert(); const va = this._a.copy(V).sub(this.W).sub(this.gust).applyQuaternion(this.iq); // воздушная скорость в осях самолёта
    const Vt = Math.max(va.length(), .1), rho = 1.225 * Math.exp(-P.y / 9200) * 288 / (273 + e.temp), qd = .5 * rho * Vt * Vt; this.tas = Vt; this.ias = Vt * Math.sqrt(rho / 1.225);
    const al = this.alpha = Math.atan2(-va.y, Math.max(-va.z, .5)), be = this.beta = Math.asin(cl(va.x / Vt, -1, 1)), dyn = cl((Vt - 4) / 12, 0, 1);
    const p = -this.om.z, q = this.om.x, r = -this.om.y, i2v = 1 / (2 * Math.max(Vt, 15)); // крен вправо, тангаж вверх, рыскание вправо
    // двигатели М601Е: турбина раскручивается не сразу
    const revOK = this.contacts > 1; let Tsum = 0, Tdiff = 0;
    for (let i = 0; i < 2; i++) { const E = this.eng[i], cmd = E.fail ? 0 : cl(.06 + .94 * this.lever, .06, 1), tau = cmd > E.ng ? lerp(2.1, .8, cl(E.ng * 1.6, 0, 1)) : .9; E.ng += (cmd - E.ng) * h / tau; const rv = revOK && !E.fail ? this.rev : 0; E.beta += cl(rv - E.beta, -1.6 * h, 1.6 * h); if (E.fail) E.feather = Math.min(1, E.feather + h / 2.5); else E.feather = Math.max(0, E.feather - h / 3);
      const pw = Math.max(0, E.ng - .06) / .94 * A.P * Math.pow(rho / 1.225, .7), den = Math.cbrt(Vt ** 3 + 38 ** 3); let T = .8 * pw / den * (1 - E.beta) - E.beta * (2600 + 34 * Vt) * lerp(.35, 1, cl(E.ng * 1.3, 0, 1)); T -= (1 - E.feather) * cl(.16 - E.ng, 0, .16) / .16 * qd * .16 + E.feather * qd * .02; E.T = T; E.torq = E.fail ? 0 : cl((E.ng - .04) / .96, 0, 1.02) * 100; E.rpm += ((E.fail ? 60 * (1 - E.feather) : lerp(1150, 2080, cl(E.ng * 3 + E.beta, 0, 1))) - E.rpm) * h / .7; E.a += E.rpm / 60 * Math.PI * 2 * h; Tsum += T; Tdiff += T * (i ? -1 : 1); }
    this.fuel = Math.max(0, this.fuel - (this.eng[0].ng + this.eng[1].ng + .2) * .038 * h);
    // обледенение: облако и мороз
    const wet = e.cloud(P.y) * ss(2, -2, e.temp) * ss(-28, -14, e.temp); this.icing = wet > .3; if (this.icing) this.ice = Math.min(1, this.ice + wet * h / 55); if (this.boots) { this.bootT += h; if (this.bootT > 4) { this.bootT = 0; this.ice = Math.max(.03, this.ice * .35); } }
    // подъёмная сила со срывом
    const f1 = cl(this.flap / 18, 0, 1), f2 = cl((this.flap - 18) / 24, 0, 1), cl0 = .35 + .38 * f1 + .67 * f2, aS = (13.4 + .4 * f1 + .4 * f2) * D * (1 - .24 * this.ice), a0 = 5.2; this.aStall = aS;
    const wash = cl(Tsum / (qd * A.S + 2500), -.1, .6), st = ss(aS, aS + 5 * D, al), stn = ss(-12 * D, -17 * D, al); let CL = cl0 + a0 * al; CL = lerp(CL, .9 * Math.sin(2 * al) + .35, st); CL = lerp(CL, -.6, stn); CL *= 1 + .16 * wash; this.CL = CL; const hb = cl((agl + 1.2) / A.b, .05, 2), ge = 33 * hb ** 1.5 / (1 + 33 * hb ** 1.5);
    const CD = .030 + .0374 * ge * CL * CL + .016 * f1 + .055 * f2 + .017 * gd + .03 * this.ice + st * .28 + Math.abs(be) * .12 + (this.contacts > 1 && this.rev > 0 ? .05 : 0), spoil = this.contacts > 1 && this.lever < .06 ? .45 : 1; // интерцепторы на пробеге
    // рули
    this.controls(h, al, be, p, q, r, Vt, dyn);
    const s = this.surf, Lf = qd * A.S * CL * spoil, Df = qd * A.S * CD, CY = -.85 * be - .22 * s.r, Yf = qd * A.S * CY;
    const F = this.F, vd = this._b.copy(va).multiplyScalar(1 / Vt), lx = this._c.set(0, vd.z, -vd.y); // подъёмная перпендикулярно потоку
    lx.set(0, -vd.z, vd.y).normalize(); F.copy(vd).multiplyScalar(-Df).addScaledVector(lx, Lf); F.x += Yf; F.z -= Tsum;
    const drop = st * (gw[3] * .035 + .02 * Math.sign(gw[0] || 1)), tq = qd * A.S; this.stallW = ss(aS - 3.5 * D, aS - 1.5 * D, al) * dyn * (agl > 1 ? 1 : 0); this.buffet = st * dyn;
    const Mr = tq * A.b * (-.10 * be - .50 * p * A.b * i2v + .16 * CL * r * A.b * i2v + .115 * s.a * (1 - .55 * st) + drop + gw[3] * tb * .0011) + Tdiff * .5;
    const Mp = tq * A.c * (.0 - 1.35 * (al - .035) - 30 * q * A.c * i2v * 1.6 + 1.55 * s.e * (1 + .25 * wash) - .55 * st) + Tsum * -.25;
    const Mn = tq * A.b * (.115 * be - .17 * r * A.b * i2v + .105 * s.r * (1 + .3 * wash) - .012 * s.a) + Tdiff * A.ye + (this.eng[0].ng + this.eng[1].ng) * 260 * (1 - dyn * .4);
    const M = this.M.set(Mp, -Mn, -Mr);
    // шасси и касания корпусом
    const wv = this._d; this.contacts = 0; let mu = gr.mu, load = 0;
    for (let i = 0; i < 3; i++) { const w = this.wheels[i]; w.on = false; w.slip = 0; if (gd < .95 || w.broke) { w.comp = 0; continue; } const a = this._a.copy(w.p).applyQuaternion(this.q), gx = e.ground(P.x + a.x, P.z + a.z), c = gx.h - (P.y + a.y); w.g = gx; if (c <= 0) { w.comp = 0; w.spin *= 1 - h * .3; continue; }
      wv.copy(this.om).applyQuaternion(this.q).cross(a).add(V); const vy = wv.y; let N = Math.max(0, w.k * Math.min(c, .45) * (1 + 3 * Math.max(0, c - .22)) - w.c * vy * Math.min(1, c * 14)); if (gx.rough) N *= 1 + (Math.sin(P.x * 1.7 + i) + Math.sin(P.z * 2.3)) * .1 * gx.rough; w.comp = c; w.on = true; w.N = N; this.contacts++; load += N;
      const st0 = w.n ? -I.yaw * lerp(.7, .05, ss(4, 26, Math.hypot(V.x, V.z))) : 0, hx = Math.atan2(this.fwd.x, -this.fwd.z) - st0, fx = Math.sin(hx), fz = -Math.cos(hx), vl = wv.x * fx + wv.z * fz, vs = wv.x * -fz + wv.z * fx; w.steer = st0; w.spin = vl;
      const br = w.n ? 0 : I.brake, roll = .018 + (gx.pave ? 0 : .055) + (gx.snow || 0) * .02, sp = Math.hypot(vl, vs) + .01; let fl = -cl(vl * 2600, -1, 1) * N * roll - cl(vl * 1.6, -1, 1) * br * N * gx.mu * .82, fs = -cl(vs * 5 / Math.max(1, sp * .10), -1, 1) * N * gx.mu * .95; const m = Math.hypot(fl, fs), mx = N * gx.mu; if (m > mx) { fl *= mx / m; fs *= mx / m; w.slip = 1; } if (br > .7 && gx.mu < .3 && vl > 8) w.slip = Math.max(w.slip, .5);
      const f = this._c.set(fx * fl - fz * fs, N, fz * fl + fx * fs); this.f0 = f; F.add(wv.copy(f).applyQuaternion(this.iq)); M.add(wv.copy(w.p).cross(this._b.copy(f).applyQuaternion(this.iq)));
      if (!this.air) continue; this.onTouch(vy, w, gx); if (-vy > 5.2) { w.broke = true; this.damage.push('стойка шасси'); if (-vy > 7) this.kill('Удар о землю: вертикальная скорость ' + (-vy).toFixed(1) + ' м/с'); } }
    for (const [n, hp] of this.hard) { const a = this._a.copy(hp).applyQuaternion(this.q), gx = e.ground(P.x + a.x, P.z + a.z), c = gx.h - (P.y + a.y); if (c <= 0) continue; wv.copy(this.om).applyQuaternion(this.q).cross(a).add(V); const sp = wv.length(); if (-wv.y > 6 || (n === 'wing' && sp > 22) || (n === 'nose' && sp > 40) || n === 'fin' || n === 'top' || !gx.pave && sp > 30) return this.kill(n === 'wing' ? 'Касание земли крылом' : gd < .5 && gx.pave ? 'Посадка без шасси' : 'Столкновение с землёй');
      if (n === 'prop') { const E = this.eng[hp.x > 0 ? 1 : 0]; if (!E.fail) { E.fail = true; this.damage.push('винт'); } } else if (n === 'belly' && !this.bellied) { this.bellied = true; this.damage.push('фюзеляж'); if (this.gear < .5) this.gearUp = true; }
      const N = cl(c * 190000 - wv.y * 26000, 0, 260000), sl = Math.hypot(wv.x, wv.z) + .05, f = this._c.set(-wv.x / sl * N * .42, N, -wv.z / sl * N * .42).applyQuaternion(this.iq); F.add(f); M.add(this._b.copy(hp).cross(f)); this.scrape = 1; }
    if (e.hit) { const o = e.hit(P, 7); if (o) return this.kill(o); }
    // интегрирование
    const m = this.mass; this.g += ((F.y / (m * G)) - this.g) * h * 9; this.ny = F.x / (m * G); this.nz = F.z / (m * G); F.applyQuaternion(this.q); V.addScaledVector(F, h / m); V.y -= G * h; const o = this.om; o.x += h * (M.x - (A.Iz - A.Iy) * 0) / A.Iy; o.y += h * M.y / A.Iz; o.z += h * M.z / A.Ix; if (this.contacts && V.lengthSq() < .03 && I.brake > .3) { V.x *= .9; V.z *= .9; o.multiplyScalar(.97); }
    if (!(o.lengthSq() < 60)) return this.kill('Разрушение в воздухе'); P.addScaledVector(V, h); const dq = this._dq || (this._dq = new THREE.Quaternion()), w2 = o.length(); if (w2 > 1e-6) { dq.setFromAxisAngle(this._a.copy(o).multiplyScalar(1 / w2), w2 * h); this.q.multiply(dq).normalize(); }
    const k = this.ias * KMH; this.over = k > A.vmo * 1.02 || (this.flap > 20 && k > A.vfe2 * 1.03) || (this.flap > 2 && k > A.vfe1 * 1.03) || (gd > .1 && k > A.vlo * 1.03); if (this.over) { this.overT = (this.overT || 0) + h * (k > A.vmo * 1.18 ? 6 : 1); if (this.overT > 14 && !this.overDmg) { this.overDmg = true; if (this.flap > 2 && k > A.vfe2) { this.damage.push('закрылки'); this.flapSel = 0; } else if (k > A.vmo * 1.15) this.kill('Разрушение от превышения скорости'); } } else this.overT = Math.max(0, (this.overT || 0) - h);
    if (this.contacts === 0 && agl > 2.6) this.air = true;
  }
  controls(h, al, be, p, q, r, Vt, dyn) { const I = this.inp, s = this.surf; let e, a, y; const lim = (n, t, k) => { s[n] += cl(t - s[n], -k * h, k * h); };
    const gnd = this.contacts > 0 && !this.air; if (this.assist && Vt > 18) { const kq = cl(60 / Vt, .6, 1.7) ** 2; // помощник держит заданные углы, ручка меняет их
      if (Math.abs(I.pitch) > .03) { this.thHold += I.pitch * 8 * D * h; } if (gnd || this.contacts > 0) this.thHold = cl(this.thHold, this.pitch - (this.contacts > 1 ? .012 : .05), this.pitch + .16); if (gnd && Math.abs(I.pitch) < .03) this.thHold = Math.min(this.thHold, .01); this.thHold = cl(this.thHold, -18 * D, 20 * D); const amax = this.aStall - 2.2 * D; if (al > amax) this.thHold -= (al - amax) * 5 * h + .02 * h;
      this.thHold = cl(this.thHold, this.pitch - 7 * D, this.pitch + 7 * D); this.it = cl((this.it || 0) + (this.thHold - this.pitch) * h * .9, -.35, .35); if (gnd && Vt < 30) this.it *= 1 - h; e = ((this.thHold - this.pitch) * 3.2 - q * .55 + this.it * 1.6) * kq + .9 * Math.max(0, 1 / Math.max(.55, Math.cos(this.bank)) - 1) * kq * .35; if (al > amax) e -= (al - amax) * 7;
      if (Math.abs(I.roll) > .03) this.phHold += I.roll * 24 * D * h; else if (Math.abs(this.phHold) < 3.5 * D) this.phHold *= 1 - h * 1.5; this.phHold = cl(this.phHold, -40 * D, 40 * D); if (this.contacts > 0) this.phHold *= 1 - Math.min(1, h * 6); this.phHold = cl(this.phHold, this.bank - 14 * D, this.bank + 14 * D); a = ((this.phHold - this.bank) * 2.6 - p * .95) * kq; const td = (this.eng[0].T - this.eng[1].T) * L410.ye / (Math.max(400, .5 * 1.225 * Vt * Vt) * L410.S * L410.b);
      y = this.contacts > 0 ? I.yaw * .9 + I.roll * 0 : I.yaw * .8 + be * 1.5 - (r - G * Math.tan(this.bank) / Math.max(Vt, 30)) * .8 - td / .105 * .92 / .36;
    } else { if (Vt > 25 && !this.contacts) this.trim = cl(this.trim + I.pitch * h * .07, -.35, .45); e = I.pitch * (I.pitch > 0 ? 1 : .75) * .9 + this.trim; a = I.roll; y = I.yaw; this.thHold = this.pitch; this.phHold = this.bank; this.it = 0; }
    lim('e', cl(e, -.7, 1) * .46, 1.6); lim('a', cl(a, -1, 1) * .42, 1.9); lim('r', cl(y, -1, 1) * .36, 1.3);
  }
  onTouch(vy, w, gx) { if (this.contacts === 1 && (!this.touch || this.t - this.touch.t > 1.2)) { const k = { t: this.t, vs: -vy, ias: this.ias * KMH, x: this.pos.x, z: this.pos.z, bank: this.bank / D, crab: 0, nose: !!w.n, pave: gx.pave, g: 0 }; this.touches.push(k); this.touch = k; if (this.onTouchdown) this.onTouchdown(k); } if (this.contacts > 1) { this.touch && (this.touch.t = Math.max(this.touch.t, this.t - .6)); if (this.wheels.filter(w => w.on).length > 1) this.air = this.agl > 2.6; } }
  kill(m) { if (this.dead) return; this.dead = m; this.vel.multiplyScalar(0); if (this.onCrash) this.onCrash(m); }
}
const mkE = () => ({ ng: .06, T: 0, beta: 0, feather: 0, fail: false, rpm: 1150, a: 0, torq: 0 });
// Глиссада и курс для стрелок ИЛС, подсказок и проверочного автопилота. dir=1: посадка от порога a к b
export function ils(rw, dir, p) { const [ax, az, bx, bz] = dir > 0 ? [rw.a[0], rw.a[1], rw.b[0], rw.b[1]] : [rw.b[0], rw.b[1], rw.a[0], rw.a[1]], L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, dx = p.x - ax, dz = p.z - az, s = dx * ux + dz * uz, t = -dx * uz + dz * ux, el = dir > 0 ? rw.e[0] : rw.e[1], gs = rw.gs || 3, td = 300; const hW = el + Math.max(0, (td - s)) * Math.tan(gs * D); return { s, t, L, ux, uz, el, hdg: (Math.atan2(ux, -uz) / D + 360) % 360, dGs: p.y - 1.5 - hW, hW, dist: td - s, loc: Math.atan2(t, 2800 + td - s) / D, gsa: Math.atan2(p.y - 1.5 - el, Math.max(60, td - s)) / D - gs, ax, az }; }
