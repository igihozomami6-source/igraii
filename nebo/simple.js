// Простое управление: игрок задаёт вверх-вниз, влево-вправо, газ и шасси. Закрылки, скорость, выравнивание и пробег автомат берёт на себя.
import { ils, KMH } from './physics.js?v=14';
const D = Math.PI / 180, cl = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = a => ((a + 540) % 360) - 180;
// c: up, turn, gas от -1 до 1, brake; b: следующий маяк {x,y,z} или null
export function simple(p, mode, rt, c, dt, b) {
  const k = ils(rt.rw, rt.dir, p.pos), I = p.inp, v = p.ias * KMH, S = p._s ||= { gam: 0, r: 0, iv: 0, top: 4, fu: 9, ft: 9, auto: '' }, gs = Math.max(Math.hypot(p.vel.x, p.vel.z), 20), agl = p.agl - 1.47, one = p.eng[0].fail || p.eng[1].fail, app = mode === 'app', land = app && k.s > -600 && Math.abs(k.t) < 60;
  S.auto = ''; S.fu = Math.abs(c.up) > .06 ? 0 : S.fu + dt; S.ft = Math.abs(c.turn) > .06 ? 0 : S.ft + dt;
  // газ: игрок двигает рычаг, автомат держит скорость в безопасных пределах
  const auto = app && !p.contacts && k.dist < 6900; if (auto && c.gas) S.dv = cl((S.dv || 0) + c.gas * dt * 14, -8, 45); else if (S.dv) S.dv *= 1 - dt * .12; if (c.gas && !auto) { p.lever = cl(p.lever + c.gas * dt * .6, 0, 1); if (c.gas > 0) p.rev = 0; }
  if (p.contacts && !p.air || (p.contacts > 1 && app)) { // на земле
    I.ped = 0;
    const go = !app; if (go) { p.flapSel = 1; p.rev = 0; I.brake = c.brake || (p.lever < .05 && c.gas <= 0 ? 1 : 0); } else { S.down = 1; if (c.gas <= 0) p.lever = cl(p.lever - dt * .8, 0, 1); I.brake = Math.max(c.brake, p.lever < .1 ? (v < 150 ? .8 : 0) : 0); p.rev = p.lever < .1 && v > 60 && !one ? 1 : 0; }
    I.yaw = S.ft < .25 ? c.turn * cl(1.1 - v / 260, .25, 1) : cl(-k.t * .06 + wrap(k.hdg - p.hdg) * .12 + p.om.y, -1, 1); I.roll = 0; // подъём носа: одного нажатия хватает, нос идёт вверх ровно и сам не падает, пока игрок не нажмёт вниз
    if (!go || c.up < -.1 || v < 120) S.rot = 0; else if (v > 146 && c.up > .1 || v > 188) S.rot = 1; I.pitch = cl(((S.rot ? 7 * D : 0) - p.thHold) / (8 * D) * 3, -.6, .7); if (Math.abs(I.pitch) < .04) I.pitch = 0; S.gam = S.r = S.iv = S.pf = 0; S.top = 1.5; S.aT = null; return k; }
  const lo = !app ? 172 : p.flap > 30 ? 163 : p.flap > 10 ? 176 : 196, hi = !app ? (p.gear > .02 || p.flap > 2 ? 240 : 300) : k.dist < 3600 ? 196 : k.dist < 6800 || p.gear > .02 ? 228 : 265;
  const flare = land && agl < 8.5 && p.gear > .5 && !(p.lever > .85 && c.up > .3);
  if (auto && !flare) { const vT = (p.flap > 30 ? 170 : k.dist < 4300 ? 188 : 212) + (rt.gust || 0) * 1.5 + (S.dv || 0), e = vT - v; S.ti = cl((S.ti || 0) + e * dt * .004, -.2, .3); const want = cl(.34 + (p.flap > 30 ? .06 : 0) + e * .022 + S.ti, one ? .1 : .02, 1); p.lever += cl(want - p.lever, -dt * .8, dt * .8); } else if (!flare) { if (v < lo && !p.contacts) { p.lever = cl(p.lever + (lo - v) * .02 * dt * 6 + .1 * dt, 0, 1); S.auto = 'gas'; } else if (v > hi) p.lever = cl(p.lever - (v - hi) * .012 * dt * 5, app ? 0 : .35, 1); }
  // закрылки
  if (!app) { if (agl > 60 && v > 192) S.cl = 1; p.flapSel = S.cl ? 0 : 1; } else if (k.dist < 3300 && v < 212) p.flapSel = 2; else if (k.dist < 6800 && v < 242) p.flapSel = Math.max(1, p.flapSel);
  if (app && k.dist < 1300 && k.s < 0 && !p.gearSel) { p.gearSel = 1; S.auto = 'gear'; }
  // вверх и вниз: игрок меняет наклон пути, отпустил, и самолёт плавно выравнивается или идёт к линии маяков.
  // S.gam желаемый наклон пути в градусах, S.r скорость его изменения. Нос ставится сразу на угол этого пути, самолёт идёт за носом
  const path = Math.atan2(p.vel.y, gs) / D; S.top += (cl(one ? (v - 164) * .14 : (v - 156) * .25, one ? .4 : 2, one ? 4.2 : 8) - S.top) * Math.min(1, dt * .9);
  const top = S.top, bot = v > hi + 25 ? -2.5 : -7; let near = false, be = 0, bd = 0, want = 0, rm = 1.6, kr = S.fu === 0 ? 4.5 : 3;
  if (b) { const dx = b.x - p.pos.x, dz = b.z - p.pos.z; bd = Math.hypot(dx, dz); be = wrap(Math.atan2(dx, -dz) / D - Math.atan2(p.vel.x, -p.vel.z) / D); near = Math.abs(be) < 24; if (Math.abs(be) < 40) { want = bd > 60 ? cl(Math.atan2(b.y - p.pos.y, Math.max(bd, 120)) / D, -5, 7) : S.gam; rm = 2.2; } }
  let rT = S.fu === 0 ? c.up * 4.2 * cl((c.up > 0 ? Math.min(top, path + 7) - S.gam : S.gam - Math.max(bot, path - 7)) / 1.5, -1, 1) : S.fu < .3 ? 0 : cl((want - S.gam) * .8, -rm, rm);
  if (app && k.dist < 1700 && Math.abs(k.t) < 110) { rT = cl((-3 + cl(-k.dGs * .16, -2.5, 3) + c.up * 2.5 - S.gam) * 3, -4, 4); kr = 8; }
  let lowest = !app && agl < 40 ? 4 : -99; // у земли после отрыва всегда набор, и над рельефом запас высоты
  if (!land && rt.H) { let cr = 1e9; for (const t of [0, 4, 9]) cr = Math.min(cr, p.pos.y + p.vel.y * t * .5 - rt.H(p.pos.x + p.vel.x * t, p.pos.z + p.vel.z * t)); const need = app ? cl((k.dist - 500) * .035, 12, 70) : 30; if (cr < need) { lowest = Math.max(lowest, (need - cr) * .12); if (app || agl > 40) S.auto = 'low'; } }
  if (lowest > -99) { const f = cl((Math.min(lowest, top) - S.gam) * 1.5, -9, 5); if (f > rT) { rT = f; kr = 5; } }
  S.r += (rT - S.r) * Math.min(1, dt * kr); if (S.fu === 0 && (path - S.gam) * c.up > 0) S.gam += (path - S.gam) * Math.min(1, dt * 3); S.gam = cl(S.gam + S.r * dt, bot - 1, Math.max(top, .4) + .5);
  let vs = Math.tan(S.gam * D) * gs, thT; if (flare) { vs = -Math.max(.55, (agl) * .33); p.lever = cl(p.lever - dt * .22, 0, 1); S.auto = 'flare'; thT = cl(p.pitch + (vs - p.vel.y) * .030, -9 * D, 11 * D); S.gam = S.pf = path; S.r = 0; }
  else { // путь отстаёт от носа примерно на секунду, поэтому ошибка считается от сглаженного S.pf. S.aT: угол атаки, при котором подъёмная сила держит вес на этой скорости с этими закрылками
    const V = Math.max(p.ias, 35), aN = p.alpha + (p.mass * 9.81 / (.6125 * V * V * 34.86 * Math.max(.8, Math.cos(p.bank))) - p.CL) / 5.2; S.aT = S.aT == null ? Math.max(p.pitch, p.thHold) - Math.max(0, path) * D : S.aT + (cl(aN, -6 * D, 10 * D) - S.aT) * Math.min(1, dt * 1.6);
    const fin = app && k.dist < 1700; S.pf = S.pf == null ? path : S.pf + (S.gam - S.pf) * Math.min(1, dt * (fin ? 2 : 1.1)); const er = Math.tan(S.pf * D) * gs - p.vel.y; S.iv = cl(S.iv + er * dt * (fin ? .006 : .004), -.05, .05); thT = cl(Math.asin(cl(vs / Math.max(p.tas, 30), -.3, .3)) + S.aT + S.iv + S.r * (fin ? 0 : .5) * D + er * (fin ? .012 : .007), -9 * D, 13 * D); }
  // влево и вправо: крен до 25°, отпустили и крылья ровно
  let ph = c.turn * (rt.soft ? 20 : 26); if (S.ft > .35) ph = b && near && bd > 60 ? cl(be * .9, -10, 10) : 0; if (app && k.dist < 1700 && Math.abs(k.t) < 110) { const trk = wrap(Math.atan2(p.vel.x, -p.vel.z) / D - k.hdg); S.it = cl((S.it || 0) - k.t * dt * .012, -5, 5); ph = cl((cl(-k.t * .09 + S.it, -14, 14) - trk) * 1.4, -13, 13) + c.turn * 9; } if (agl < 14) ph = cl(ph, -8, 8); if (agl < 5) ph = cl(ph, -2, 2);
  const ry = agl > 14 ? c.turn * .12 + cl(ph - p.bank / D, -20, 20) * .002 : 0; S.ry = (S.ry || 0) + (ry - (S.ry || 0)) * Math.min(1, dt * 4); I.yaw = flare && agl < 5 ? cl(wrap(k.hdg - p.hdg) * .10 - k.t * .03, -1, 1) : S.ry; I.brake = 0; I.ped = c.turn * .5; I.pitch = cl((thT - p.thHold) / (8 * D) * 3, -1, 1); if (Math.abs(I.pitch) < .04) I.pitch = 0; I.roll = cl((ph * D - p.phHold) / (24 * D) * 3, -1, 1); if (Math.abs(I.roll) < .04) I.roll = 0; return k; }
