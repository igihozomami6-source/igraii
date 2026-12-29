// Игра вдвоём по ссылке: машина друга на той же трассе, столкновения машин, общие колеи и поваленные деревья.
// Каждый считает свою машину сам, машина друга досчитывается вперёд на время задержки, удар делится между обеими по массам.
import * as THREE from './lib/three.module.js';
import { connect } from './net.js?v=65';
import { MAPS, MAP, heightAt, deformAt, surfaceAt, stamp } from './terrain.js?v=65';
import { CFGS } from './physics.js?v=65';
import { VEH } from './vehicles.js?v=65';
import { carU } from './carmodel.js?v=65';
import { dent, undent, createWheels } from './damage.js?v=65';
const HOME = 'https://igihozomami6-source.github.io/avtoviktorina/rasputitsa/', DT = 1 / 240, $ = i => document.getElementById(i);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mad = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const num = (x, m = 1e4) => Number.isFinite(x) ? clamp(x, -m, m) : 0, vec = (a, n, m) => Array.from({ length: n }, (_, i) => num(a?.[i], m)), rd = (x, k = 1000) => Math.round(x * k) / k;
const ses = { get(k) { try { return JSON.parse(sessionStorage.getItem('rasputitsa.' + k)); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem('rasputitsa.' + k, JSON.stringify(v)); } catch { } } };
// ---------- комната живёт в адресе: #igra=<код>.<трасса>
const parse = () => { const m = /^#igra=([a-z0-9]{12})\.(\d{1,2})$/.exec(location.hash); return m && +m[2] >= 3 && MAPS[+m[2]] ? { code: m[1], map: +m[2] } : null; };
export const roomMap = () => parse()?.map;
const put = (code, map) => history.replaceState(null, '', code ? `#igra=${code}.${map}` : location.pathname + location.search);
addEventListener('hashchange', () => location.reload());

// ---------- столкновение двух коробок
const rotOf = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
const toW = (R, l) => [R[0] * l[0] + R[1] * l[1] + R[2] * l[2], R[3] * l[0] + R[4] * l[1] + R[5] * l[2], R[6] * l[0] + R[7] * l[1] + R[8] * l[2]], toL = (R, a) => [R[0] * a[0] + R[3] * a[1] + R[6] * a[2], R[1] * a[0] + R[4] * a[1] + R[7] * a[2], R[2] * a[0] + R[5] * a[1] + R[8] * a[2]];
const sizes = new Map(), size = C => { let s = sizes.get(C); if (!s) { const Y = C.pts.map(p => p[1]).sort((a, b) => a - b), lo = Y.find(y => y > Y[0] + .1) ?? Y[0], hi = Y[Y.length - 1]; s = { h: [C.half[0], (hi - lo) / 2, C.half[2]], y: (hi + lo) / 2 }; sizes.set(C, s); if (sizes.size > 30) sizes.clear(); } return s; };
const boxOf = (C, p, R) => { const s = size(C), o = toW(R, [0, s.y, C.cz]); return { c: [p[0] + o[0], p[1] + o[1], p[2] + o[2]], ax: [[R[0], R[3], R[6]], [R[1], R[4], R[7]], [R[2], R[5], R[8]]], h: s.h }; };
export function touch(A, B) {
  const d = sub(B.c, A.c), stack = Math.abs(d[1]) > .72 * (A.h[1] + B.h[1]); let best = 1e9, n = null;
  const test = (L, k) => { const l = Math.hypot(...L); if (l < 1e-3) return true; L = L.map(x => x / l); let r = 0; for (let i = 0; i < 3; i++) r += A.h[i] * Math.abs(dot(A.ax[i], L)) + B.h[i] * Math.abs(dot(B.ax[i], L)); const s = dot(d, L), o = r - Math.abs(s); if (o <= 0) return false; if (Math.abs(L[1]) > .6 && !stack) return true; if (o * k < best) { best = o * k; n = L.map(x => x * (s < 0 ? -1 : 1)); n.pen = o; } return true; };
  for (const a of A.ax) if (!test(a, 1)) return null; for (const b of B.ax) if (!test(b, 1)) return null; for (const a of A.ax) for (const b of B.ax) if (!test(cross(a, b), 1.08)) return null; if (!n) return null;
  // точка касания: середина углов, вошедших в чужую коробку
  const pt = [0, 0, 0]; let k = 0; const inn = (P, Q) => { for (let i = 0; i < 8; i++) { let v = P.c; for (let a = 0; a < 3; a++) v = mad(v, P.ax[a], P.h[a] * (i >> a & 1 ? 1 : -1)); const e = sub(v, Q.c); if (Q.ax.every((x, a) => Math.abs(dot(e, x)) < Q.h[a] + .02)) { for (let a = 0; a < 3; a++) pt[a] += v[a]; k++; } } }; inn(A, B); inn(B, A);
  let at; if (k) at = pt.map(x => x / k); else { const near = (P, e) => { let v = P.c; for (let a = 0; a < 3; a++) v = mad(v, P.ax[a], clamp(dot(e, P.ax[a]), -P.h[a], P.h[a])); return v; }, a = near(A, d), b = near(B, d.map(x => -x)); at = a.map((x, i) => (x + b[i]) / 2); }
  return { n, pen: n.pen, at, up: Math.abs(n[1]) > .6 };
}

export function createCoop(X) {
  const { store, scene, T, ctx, garage, toast, audio, mission, world, spawn, begin } = X, me = ses.get('id') || (() => { const v = Math.random().toString(36).slice(2, 12); ses.set('id', v); return v; })();
  let room = parse(), net = null, F = null, joined = false, seen = false, busy = false; const LOG = [];
  const chose = () => ses.get('mapAt.' + room.code) || 0, idx = MAPS.indexOf(MAP), link = () => `${/github\.io$|(^|\.)igraii\.ru$|^localhost$|^127\./.test(location.hostname) ? location.origin + location.pathname : HOME}#igra=${room.code}.${idx}`;
  const info = () => { const { veh, car, winter } = ctx(), f = garage.state.fit[veh] || {}; return { map: idx, at: moving ? oldAt : chose(), veh, fit: { paint: f.paint, tyre: f.tyre, rim: f.rim }, L: rd(car?.C.L ?? 0), win: !!winter, name: garage.state.name || '', on: joined && X.started(), bits: lost() }; };
  // отлетевшие детали: список приходит от друга, новые отрываются на глазах, после ремонта всё возвращается
  const lost = () => { const { model } = ctx(); return model && X.bits ? X.bits.ids(model) : []; }, okIds = a => Array.isArray(a) ? a.filter(x => typeof x === 'string' && /^[cdeglmstw]-?\d{0,2}$/.test(x)).slice(0, 60) : [];
  function strip() { const m = F?.model, B = X.bits; if (!m || !B || !F.bits) return; const st = B.st(m); if ([...st].some(x => !F.bits.includes(x) && x !== 'c')) { B.sync(m, F.veh, F.bits); return; } if (!F.live) return; const id = F.bits.find(x => !st.has(x) && !F.skip.has(x)); if (!id) return; let ok = false; try { ok = B.take(m, F.veh, id, m.group.visible && far() < 120, F.v); } catch (e) { console.warn('деталь друга', id, e); } if (!ok) F.skip.add(id); }
  const nm = () => F?.name || 'Друг';

  // ---------- машина друга
  const O3 = new THREE.Vector3(), Q3 = new THREE.Quaternion(), Q4 = new THREE.Quaternion(); const wheels = createWheels(T, scene), label = document.createElement('div'); label.id = 'mate'; label.className = 'h'; label.hidden = true; document.body.append(label);
  // свои грязь, снег и копоть: у машин одной модели общий только рисунок шейдера
  function own(m) { const map = m.own ??= new Map(), U = m.U ??= Object.fromEntries(['uMud', 'uBlood', 'uSnow', 'uWin', 'uChar', 'uLamp'].map(k => [k, { value: k === 'uWin' ? 1 : k === 'uMud' ? .12 : 0 }])), mine = m.mine ??= new Set();
    const cp = o => { if (mine.has(o)) return o; let c = map.get(o); if (c) return c; c = o.clone(); c.userData = { ...o.userData }; /* трещина и дворники остаются общими с исходным материалом этой машины */ const f = o.onBeforeCompile, key = o.customProgramCacheKey(); c.onBeforeCompile = (s, r) => { f.call(c, s, r); for (const k in U) if (s.uniforms[k] === carU[k]) s.uniforms[k] = U[k]; }; c.customProgramCacheKey = () => key; map.set(o, c); mine.add(c); return c; };
    m.group.traverse(o => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(cp) : cp(o.material); }); for (const k in m) if (m[k]?.isMaterial) m[k] = cp(m[k]); }
  const cars = {};
  function dress() { const m = F.model; garage.dress(m, F.veh, F.fit); own(m); for (const c of m.mine) { if (c.name === 'tint') c.opacity = .96; if (c.emissive?.getHex() === 0x5a6a74) c.visible = F.win; } }
  const glowM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv-.5;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*s;c.z+=.25;gl_Position=projectionMatrix*c;}', fragmentShader: 'varying vec2 u;uniform float k;void main(){float r=length(u)*2.,g=pow(max(0.,1.-r),3.);gl_FragColor=vec4(vec3(1.,.84,.6)*g*k,1.);}' });
  const glow = [0, 1].map(() => { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), glowM); g.renderOrder = 8; g.frustumCulled = false; return g; });
  function setInfo(i) {
    if (!F || !i) return; const veh = typeof i.veh === 'string' && Object.hasOwn(VEH, i.veh) ? i.veh : 'suv', id = q => typeof q === 'string' ? q.slice(0, 20) : 'stock', fit = { paint: id(i.fit?.paint), tyre: id(i.fit?.tyre), rim: id(i.fit?.rim) }; F.name = typeof i.name === 'string' ? i.name.replace(/[<>&]/g, '').trim().slice(0, 16) : ''; F.on = !!i.on; F.L = clamp(num(i.L) || CFGS[veh].L, .2, 1.6); F.bits = okIds(i.bits); F.skip.clear();
    F.map = num(i.map) | 0; if (F.map === idx) ask = null; else { F.live = false; if (F.model) F.model.group.visible = false; const a = num(i.at, 1e15), b = chose(); if (a > b || (a === b && net.peer < me)) { offer(F.map, a); if (moving) return; } }
    const key = JSON.stringify([veh, fit, !!i.win]); if (key === F.key) return; F.key = key; F.fit = fit; F.win = !!i.win; F.C = CFGS[veh];
    if (veh !== F.veh || !F.model) { if (F.model) scene.remove(F.model.group); F.veh = veh; F.wh = F.C.wheels.map((w, k) => ({ i: k, x: w[0], z: w[1], off: false, comp: .1, vy: .1, om: 0, ang: 0, surf: { key: 'dirt' } })); F.model = null; }
    if (F.live) build(); }
  function build() { if (!F?.veh || F.model) { if (F?.model) dress(); return; } const m = F.model = cars[F.veh] ??= VEH[F.veh].build(VEH[F.veh].col); dress(); m.group.visible = false; scene.add(m.group); const [x, y, z] = m.view.lamps; glow.forEach((g, i) => { g.position.set(i ? -x : x, y, z + .12); m.group.add(g); }); X.bits?.sync(m, F.veh, F.bits); if (F.dents) { F.dents.forEach(h => dent(m, h, F.C)); m.dented = true; } else if (m.dented) { undent(m); m.dented = false; } }
  const fresh = i => { F = { p: [0, 0, 0], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], pp: [0, 0, 0], pq: [0, 0, 0, 1], e: [0, 0, 0], er: [0, 0, 0], n: 0, live: false, on: false, last: -1e9, hitAt: -1e9, st: 0, rpm: 800, thr: 0, f: 0, i: 0, mi: 0, mt: 0, dmg: 0, dents: null, tick: 0, bits: [], skip: new Set() }; setInfo(i); };
  function gone() { ask = null; if (F?.model) scene.remove(F.model.group); wheels.clear(); F = null; label.hidden = true; }

  // ---------- связь
  const solid = () => F?.live && F.on && joined && !F.away && performance.now() - F.last < 2500;
  function state() { const { car } = ctx(), w = car.wh; return { t: 's', p: car.p.map(x => rd(x)), q: car.q.map(x => rd(x, 1e4)), v: document.hidden ? [0, 0, 0] : car.v.map(x => rd(x, 100)), w: document.hidden ? [0, 0, 0] : car.w.map(x => rd(x, 100)), s: rd(car.steer), c: w.map(x => rd(x.comp, 100)), o: w.map(x => rd(x.om, 10)), r: Math.round(car.rpm), g: rd(car.thr, 100), f: (car.brk > .05 || X.hand() ? 1 : 0) | (car.dir < 0 && car.thr > .05 ? 2 : 0) | (X.lamps() ? 4 : 0) | (car.wh.some(x => x.contact) ? 8 : 0) | (X.fire() === 1 ? 16 : 0) | (X.fire() === 2 ? 32 : 0) | (document.hidden ? 64 : 0), x: w.reduce((s, q, i) => s | (q.off ? 1 << i : 0), 0), d: rd(car.dmg, 100), m: rd(carU.uMud.value, 100), n: rd(carU.uSnow.value, 100), b: rd(carU.uBlood.value, 100), l: rd(carU.uLamp.value, 100), i: X.along(), mi: mission.i, mt: Math.round(mission.t) }; }
  const on = {
    hello: info,
    join(i) { const was = F; if (F) gone(); fresh(i); busy = false; if (!F) return; if (!was || !seen) { if (!ask) toast(`${nm()} на связи${F.on && joined ? '. J: к нему' : ''}`, 5); audio.ding(); } seen = true; for (const f of LOG) net.send(f); draw(); },
    info(i) { setInfo(i); draw(); },
    leave() { toast(`${nm()} отключился. Ссылка работает, можно вернуться`, 6); gone(); draw(); },
    busy() { if (!busy) { busy = true; draw(); } },
    msg(o, age) { if (!F) return; if (o.t === 'map') { offer(num(o.map) | 0, num(o.at, 1e15)); return; } if (F.map !== idx) return; // друг на другой трассе: его машины и ударов здесь нет
      if (o.t === 's') { const t = performance.now(), gen = t - age, away = !!(num(o.f) & 64), p = vec(o.p, 3), q = vec(o.q, 4, 1), v = vec(o.v, 3, 90), w = vec(o.w, 3, 9), l = Math.hypot(...q) || 1; for (let i = 0; i < 4; i++) q[i] = l === 1 && !q.some(Boolean) ? +(i === 3) : q[i] / l; if (gen < F.gen - 5) return; F.gen = gen; F.last = t;
        Object.assign(F, { st: num(o.s, 1), rpm: num(o.r, 9000), thr: num(o.g, 1), f: num(o.f, 255) | 0, i: num(o.i) | 0, mt: num(o.mt, 1e6), away }); if (F.dmg > .02 && o.d < .01) { F.dents = null; if (F.model?.dented) { undent(F.model); F.model.dented = false; } } F.dmg = num(o.d, 1);
        const mi = num(o.mi) | 0; if (F.live && F.on && mi === F.mi + 1 && mission.pts[F.mi]) toast(mi >= mission.pts.length ? `${nm()} уже на вершине!` : `${nm()} прошёл: ${mission.pts[F.mi].name}`); F.mi = mi;
        F.wh.forEach((k, i) => { k.comp = clamp(num(o.c?.[i]), 0, .8); k.om = num(o.o?.[i], 95); const off = !!(num(o.x, 255) >> i & 1); if (off && !k.off && F.model?.group.visible) wheels.fling(F.model, F.body, i, [0, 1, 0]); k.off = off; }); if (F.model) { const U = F.model.U; U.uMud.value = num(o.m, 1); U.uSnow.value = num(o.n, 1); U.uBlood.value = num(o.b, 1); U.uLamp.value = num(o.l, 1); }
        // пакет, отправленный до удара, ещё не знает о нём
        if (F.live && gen < F.hitAt + 50) return;
        const a = age / 1000, tp = p.map((x, i) => x + v[i] * a), e = sub(tp, F.p), snap = !F.live || Math.hypot(...e) > 5; F.v = v; F.w = w; const qt = turn(q, w, a);
        if (snap) { F.p = tp; F.q = qt; F.e = [0, 0, 0]; F.er = [0, 0, 0]; F.pp = [...tp]; F.pq = [...qt]; F.live = true; if (!F.model) build(); } else { F.e = e; const [x, y, z, s] = F.q, [X1, Y1, Z1, W1] = qt, k = (W1 * s + X1 * x + Y1 * y + Z1 * z) < 0 ? -2 : 2; F.er = [k * (-W1 * x + X1 * s - Y1 * z + Z1 * y), k * (-W1 * y + X1 * z + Y1 * s - Z1 * x), k * (-W1 * z - X1 * y + Y1 * x + Z1 * s)]; } }
      else if (o.t === 'hit') { const { car } = ctx(), t = performance.now(); if (!solid() || t - F.hitAt < 400) return; const j = vec(o.j, 3, 40 * car.C.mass), r = vec(o.r, 3, 6), wj = toL(car.rot(), j), cr = cross(r, wj), I = car.C.I; const dv = Math.hypot(...j) / car.C.mass; if (dv > 30) return; for (let i = 0; i < 3; i++) car.v[i] += j[i] / car.C.mass; const dw = toW(car.R, cr.map((x, i) => x / I[i])); for (let i = 0; i < 3; i++) car.w[i] = clamp(car.w[i] + dw[i], -9, 9); F.hitAt = t; F.v = vec(o.v, 3, 90); F.w = vec(o.w, 3, 9); bang(car, num(o.eq, 60), r, wj.map(x => x / (Math.hypot(...wj) || 1))); }
      else if (o.t === 'dent') { const h = { sev: clamp(num(o.sev), 0, 1), at: vec(o.at, 3, 6), dir: vec(o.dir, 3, 1) }; (F.dents ??= []).push(h); if (F.dents.length > 40) F.dents.shift(); if (F.model) { dent(F.model, h, F.C); F.model.dented = true; } if (F.live) { const d = far(); if (d < 60) audio.crash(clamp((.2 + h.sev) * 10 / (10 + d), .05, .7), false); } }
      else if (o.t === 'bits') { F.bits = okIds(o.ids); F.skip.clear(); }
      else if (o.t === 'fence') { const x = num(o.x), z = num(o.z), { car, world } = ctx(), f = car.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8))?.find(c => c.fence && !c.off && Math.hypot(c.fence.x - x, c.fence.z - z) < .3)?.fence; if (!f) return; f.off = f.mate = true; for (const q of f.c) q.off = true; f.dir = vec(o.dir, 2, 1); f.v = num(o.v, 40); car.broke.push(f); if (LOG.length < 80) LOG.push(o); }
      else if (o.t === 'tree') { const x = num(o.x), z = num(o.z), c = ctx().car.grid.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8))?.find(c => c.tree && !c.off && Math.hypot(c.x - x, c.z - z) < .4); if (!c) return; if (!o.crack) c.off = true; else if (c.tree.hits) return; else { c.tree.hits = 1; c.tree.ht = performance.now() / 1000; } ctx().car.felled.push({ c, dir: vec(o.dir, 2, 1), v: num(o.v, 40), y: num(o.y), heavy: !!o.heavy, crack: !!o.crack, mate: true }); if (LOG.length < 80) LOG.push(o); } } };
  const turn = ([x, y, z, w], o, t) => { const [a, b, c] = o.map(k => k * t * .5), q = [x + a * w + b * z - c * y, y + b * w + c * x - a * z, z + c * w + a * y - b * x, w - a * x - b * y - c * z], l = 1 / Math.hypot(...q); return q.map(k => k * l); };
  // друг выбрал другую трассу. Гостя, который ещё не выехал, переносим сразу, но только один раз; дальше переезд только по нажатию
  let ask = null; function offer(map, at) {
    if (moving || map === idx || !(map >= 3) || !MAPS[map]) return; const k = 'auto.' + room.code; if (!X.started() && !joined && !ses.get(k)) { ses.set(k, 1); go(map, at, `${nm()} на другой трассе: ${MAPS[map].n}. Переезжаю`); return; }
    const was = ask; ask = { map, at }; if (was?.map === map) return; const t = performance.now(); if (t - (offer.t ?? -1e9) > 5000) { offer.t = t; toast(`${nm()} зовёт на трассу «${MAPS[map].n}». Согласиться: J или кнопка в меню`, 7); } draw(); }
  const agree = () => go(ask.map, ask.at, `Переезжаю к другу: ${MAPS[ask.map].n}`);
  // пока страница перезагружается, другу уходит прежнее время выбора: иначе он примет старую трассу за новую
  let moving = false, oldAt = 0; function go(map, at, say) { if (moving) return; oldAt = chose(); moving = true; toast(say, 6); $('cost').textContent = say; ses.set('mapAt.' + room.code, at); store.set('map', map); put(room.code, map); setTimeout(() => location.reload(), 1800); }
  async function open() { if (net || !room) return; draw(); try { net = await connect({ code: room.code, me, on }); } catch (e) { console.warn(e); net = null; $('cost').textContent = 'Этот браузер не умеет игру вдвоём. Откройте ссылку в Chrome, Safari или Яндекс Браузере.'; return; } draw(); }
  const ahead = () => { const c = ctx().cam.position, d = [c.x - F.p[0], c.y - F.p[1], c.z - F.p[2]], R = rotOf(F.q); return (d[0] * R[2] + d[1] * R[5] + d[2] * R[8]) / (Math.hypot(...d) || 1); }; // фары слепят, только если смотреть на них спереди
  const far = () => Math.hypot(...sub(F.p, ctx().car.p));

  // ---------- физика: вызывается на каждом шаге расчёта моей машины
  function bang(car, eq, at, dir) { car.impact = Math.max(car.impact, eq / 6); if (eq > car.peak.hit) car.peak.hit = eq; if (eq > 1.2 && !(car.n - (F.kn ?? -99) < 60)) { F.kn = car.n; if (eq <= 5) audio.crash(clamp(eq * .06, .08, .3), false); }
    if (eq > 5 && car.n - car.ht > 40) { car.ht = car.n; let wi = -1, wd = 9; for (const w of car.wh) { const d = Math.hypot(w.x - at[0], w.z - at[2]); if (!w.off && d < wd) { wd = d; wi = w.i; } } car.hurt(((eq - 5) / 13) ** 1.2 * .9, at, [dir[0], 0, dir[2]], eq, wd < 1.05 + car.C.R - .43 ? wi : -1, eq > 11.5 ? 1 : Math.max(0, (eq - 6.5) / 6)); } }
  function step(car) {
    if (!F?.live) return; F.pp = [...F.p]; F.pq = [...F.q]; const late = performance.now() - F.last; if (late > 500) { const k = 1 - 6 * DT; for (let i = 0; i < 3; i++) { F.v[i] *= k; F.w[i] *= k; } if (late > 900) F.v = [0, 0, 0]; } else if (!(F.f & 8)) F.v[1] -= 9.81 * DT;
    const k = Math.min(1, DT * 9); for (let i = 0; i < 3; i++) { const a = F.e[i] * k; F.p[i] += F.v[i] * DT + a; F.e[i] -= a; } F.q = turn(F.q, F.w.map((x, i) => x + F.er[i] * 9), DT); F.er = F.er.map(x => x * (1 - k));
    if (++F.tick % 6 === 0) ruts(car); if (!solid()) return; const reach = Math.hypot(...car.C.half) + Math.hypot(...F.C.half) + .5; if (Math.hypot(F.p[0] - car.p[0], F.p[2] - car.p[2]) > reach) return;
    const A = car.C, B = F.C, Ra = car.rot(), Rb = rotOf(F.q), h = touch(boxOf(A, car.p, Ra), boxOf(B, F.p, Rb)); if (!h) return; let n = h.n; if (!h.up) { const l = Math.hypot(n[0], n[2]) || 1; n = [n[0] / l, 0, n[2] / l]; }
    const ma = A.mass, mb = B.mass, sh = mb / (ma + mb), la = toL(Ra, sub(h.at, car.p)), lb = toL(Rb, sub(h.at, F.p)); if (!h.up) { la[1] = lb[1] = .05; } const ra = toW(Ra, la), rb = toW(Rb, lb);
    const mv = Math.min(h.pen * .3 * sh, .012); for (let i = 0; i < 3; i++) car.p[i] -= n[i] * mv;
    const va = mad(car.v, cross(car.w, ra), 1), vb = mad(F.v, cross(F.w, rb), 1), rel = sub(vb, va), vn = dot(rel, n); if (vn >= 0) return;
    const inv = (R, r, I, d) => { const c = toL(R, cross(r, d)); return c[0] ** 2 / I[0] + c[1] ** 2 / I[1] + c[2] ** 2 / I[2]; }, j = -(1 + (vn < -1 ? .14 : 0)) * vn / (1 / ma + 1 / mb + inv(Ra, ra, A.I, n) + inv(Rb, rb, B.I, n));
    let tn = mad(rel, n, -vn), tl = Math.hypot(...tn), J = n.map(x => x * j); if (tl > .05) { tn = tn.map(x => x / tl); const jt = Math.min(.3 * j, tl / (1 / ma + 1 / mb + inv(Ra, ra, A.I, tn) + inv(Rb, rb, B.I, tn))); J = mad(J, tn, -jt); }
    const kick = (v, w, R, r, m, I, s) => { for (let i = 0; i < 3; i++) v[i] += s * J[i] / m; const c = toL(R, cross(r, J)), dw = toW(R, c.map((x, i) => x / I[i])); for (let i = 0; i < 3; i++) w[i] = clamp(w[i] + s * dw[i], -9, 9); }; kick(car.v, car.w, Ra, ra, ma, A.I, -1); kick(F.v, F.w, Rb, rb, mb, B.I, 1);
    const t = performance.now(); if (vn < -.9 && t - F.hitAt > 300) { F.hitAt = t; const da = toL(Ra, n.map(x => -x)); bang(car, -vn * sh, la, da); if (vn < -1.4) net.send({ t: 'hit', j: J.map(x => rd(x, 10)), r: lb.map(x => rd(x)), v: car.v.map(x => rd(x, 100)), w: car.w.map(x => rd(x, 100)), eq: rd(-vn * ma / (ma + mb), 100) }); sparks(h.at, clamp(-vn * 5, 6, 60)); }
  }
  const rn = Math.random, sparks = (p, n) => { for (let i = 0; i < n; i++) world.emit(p[0], p[1], p[2], (rn() - .5) * 6, 1 + rn() * 4, (rn() - .5) * 6, .008 + rn() * .014, 2.6, 1.25 + rn() * .6, .3, 1, .3 + rn() * .5, 9.8, 0); };
  // друг тоже продавливает колею и поднимает грязь
  function ruts(car) { const C = F.C, R = rotOf(F.q), E = world.emit, near = far() < 90; if (!near) return; for (const w of F.wh) { if (w.off || w.comp <= .01) continue; const o = toW(R, [w.x, C.attachY - F.L + w.comp - C.R, w.z]), x = F.p[0] + o[0], y = F.p[1] + o[1], z = F.p[2] + o[2]; if (Math.abs(heightAt(T, x, z) - y) > .5) continue; const s = surfaceAt(T, x, z, y, w.surf), sp = Math.abs(w.om * C.R), sl = Math.abs(w.om * C.R - (F.v[0] * R[2] + F.v[1] * R[5] + F.v[2] * R[8])), k = s.key;
      if (sp > .3 && k !== 'wood' && k !== 'rock' && k !== 'ice') { const d = clamp(deformAt(T, x, z), 0, .5), lim = Math.min(.47, sl > 1.2 ? s.sink : s.sink * .42); if (d < lim) car.dirty.push(stamp(T, x, z, d + (lim - d) * .25, C.tw, .6, .3)); }
      const pw = Math.min(1.5, sl * .16 + sp * .022) * ({ snow: .85, mud: 1, dirt: .5, forest: .35, gravel: .22, sav: .3, moor: .3, scree: .3, river: .4 }[k] || 0); if (rn() < pw) { const c = k === 'snow' ? [.8, .85, .92] : k === 'scree' || k === 'gravel' ? [.2, .18, .17] : [.16, .1, .06], u = -Math.sign(w.om) * sp * .4 * rn(); E(x, y + .12, z, F.v[0] * .5 + R[2] * u + (rn() - .5), .7 + rn() * (1 + sp * .3), F.v[2] * .5 + R[8] * u + (rn() - .5), .012 + rn() ** 3 * .04, ...c, 1.98, 1); if (rn() < .3) E(x, y + .2, z, F.v[0] * .4, .5, F.v[2] * .4, .28, ...c, .2, 1.3, .2, 1.2); } } }

  // ---------- кадр
  const O = {
    step, get on() { return !!F; }, get mate() { return F; }, get room() { return room; }, get net() { return net; },
    // до отрисовки: поставить машину друга, разослать своё
    frame(a, d) {
      const { car } = ctx(); if (net && F) { net.state(state); for (const h of car.felled) if (!h.mate && !h.told) { h.told = true; const o = { t: 'tree', x: rd(h.c.x), z: rd(h.c.z), dir: h.dir.map(x => rd(x)), v: rd(h.v, 10), y: rd(h.y), heavy: !!h.heavy, crack: !!h.crack }; if (LOG.length < 80) LOG.push(o); net.send(o); } for (const f of car.broke) if (!f.mate) { const o = { t: 'fence', x: rd(f.x), z: rd(f.z), dir: f.dir.map(x => rd(x)), v: rd(f.v || 3, 10) }; if (LOG.length < 80) LOG.push(o); net.send(o); } for (const h of car.hurts) net.send({ t: 'dent', sev: rd(h.sev), at: h.at.map(x => rd(x)), dir: h.dir.map(x => rd(x)) }); }
      if (net && F) { const k = lost().join(); if (k !== O.bits) { O.bits = k; net.send({ t: 'bits', ids: lost() }); } } strip();
      audio.mate?.(solid() ? { veh: F.veh, rpm: F.rpm, thr: F.thr, p: F.p } : null);
      const m = F?.model; if (!m) { label.hidden = true; return; } const g = m.group, vis = F.live && F.on; g.visible = vis; if (!vis) { label.hidden = true; return; }
      g.position.set(...F.pp).lerp(O3.set(...F.p), a); g.quaternion.copy(Q3.set(...F.pq).slerp(Q4.set(...F.q), a)); const C = F.C; F.body = { C, wh: F.wh, v: F.v, rot: () => rotOf(F.q) };
      F.wh.forEach((w, i) => { const s = m.wheels[i]; if (!s) return; w.ang += w.om * d; w.vy += ((w.off ? C.R * .62 : Math.min(w.comp, .7)) - w.vy) * Math.min(1, d * 18); s.position.set(w.x, C.attachY - F.L + w.vy, w.z); s.rotation.y = w.i < 2 ? F.st : 0; s.userData.spin.rotation.x = w.ang * s.userData.side; const q = m.springs[i]; if (q) { const y = s.position.y; q.position.set(w.x * .68, (.02 + y) / 2, w.z); q.scale.y = Math.max(.1, .02 - y); } });
      for (let i = 0; i < m.axles.length; i++) { const l = m.wheels[i * 2], r = m.wheels[i * 2 + 1], x = m.axles[i]; x.position.set(0, (l.position.y + r.position.y) / 2, l.position.z); x.rotation.z = Math.atan2(l.position.y - r.position.y, C.wheels[0][0] * 2); }
      m.update(F.st); wheels.sync(m, F.body); wheels.tick(d); const lit = !!(F.f & 4); m.lampR.emissiveIntensity = F.f & 1 ? 4.5 : .9; m.revL.emissiveIntensity = F.f & 2 ? 3 : 0; m.lampW.emissiveIntensity = lit ? 5 : .1; { const on = X.bits ? X.bits.lamps(m) : [true, true]; glow.forEach((q, i) => { q.visible = lit && on[i]; }); } glowM.uniforms.k.value = .9 * (1 - .8 * m.U.uLamp.value) * X.dark() * clamp((ahead() + .1) * 1.4, 0, 1);
      // пожар и взрыв
      const fire = F.f & 48; m.U.uChar.value = fire & 32 ? 1 : fire ? Math.min(.55, m.U.uChar.value + d * .14) : 0; if (fire & 32 && !F.boom) { F.boom = true; if (far() < 160) audio.boom(); for (let i = 0; i < 90; i++) { const q = rn() * 6.28, u = 2 + rn() * 9; world.emit(...F.p, Math.cos(q) * u, 1 + rn() * 9, Math.sin(q) * u, .4 + rn() * .7, 5 + rn() * 3, 1.3 + rn() * 1.3, .2, .62, .45 + rn() * .65, -1, 3); } } if (!fire) F.boom = false; else for (let i = 0; i < 2; i++) world.emit(F.p[0] + (rn() - .5) * C.half[0], F.p[1] + rn() * .8, F.p[2] + (rn() - .5) * C.half[2], F.v[0] * .8, 1 + rn() * 2, F.v[2] * .8, .2 + rn() * .25, 4, 1.2, .12, .5, .5, -2.4, .5);
      // подпись над машиной
      const dd = far(), cam = ctx().cam; O3.set(F.p[0], F.p[1] + (C.mass > 5000 ? 3.1 : 2.1), F.p[2]).project(cam); const show = O3.z < 1 && Math.abs(O3.x) < 1.05 && Math.abs(O3.y) < 1.05 && dd > 5; label.hidden = !show; if (show) { label.textContent = `${nm()}${F.away ? ', отошёл' : dd > 12 ? ' ' + Math.round(dd) + ' м' : ''}`; label.style.transform = `translate(-50%,-100%) translate(${(O3.x + 1) / 2 * innerWidth}px,${Math.max(70, (1 - O3.y) / 2 * innerHeight)}px)`; label.style.opacity = dd > 300 ? .6 : 1; }
    },
    // точка на карте
    map(g, S, ox, oy, W) { if (!F?.live || !F.on) return; const x = clamp(S(F.p[0]) - ox, 10, W - 10), y = clamp(S(F.p[2]) - oy, 10, W - 10); g.fillStyle = '#49c6ff'; g.strokeStyle = '#000'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); g.stroke(); },
    // строка в плашке задания: кто впереди
    line() { if (!F?.live || !F.on) return ''; const L = T.roads[0].p, n = L.length, e = F.i - X.along(), d = Math.round((MAP.lap ? ((e + n * 1.5) % n) - n / 2 : e) * Math.hypot(L[9][0] - L[8][0], L[9][1] - L[8][1]) / 10) * 10; return F.away ? `${nm()} отошёл` : Math.abs(d) < 20 ? `${nm()} рядом` : `${nm()} ${d > 0 ? 'впереди' : 'позади'} ${Math.abs(d)} м`; },
    // место на дороге, где не окажешься внутри чужой машины
    free(i) { if (!F?.live || !F.on) return i; const L = T.roads[0].p, r = (F.C.half[2] + ctx().car.C.half[2]) + 2.5, ok = k => L[k] && Math.hypot(L[k][0] - F.p[0], L[k][1] - F.p[2]) > r; if (ok(i)) return i; for (let k = 1; k < 60; k++) { if (i - k > 1 && ok(i - k)) return i - k; if (ok(i + k)) return i + k; } return i; },
    // первый выезд: гость встаёт рядом с другом; если стартуют одновременно, один чуть позади другого
    start() { if (joined || !room) { joined = !!room; return; } joined = true; net?.hi(); if (F?.live && F.on) return this.hop(); if (F && me > net.peer && far() < 12) { const L = T.roads[0].p; let k = MAP.start; while (L[k + 1] && Math.hypot(L[k][0] - L[MAP.start][0], L[k][1] - L[MAP.start][1]) < 13) k++; spawn(k); } },
    hop() { if (ask) { agree(); return; } if (!F?.live || !F.on) { toast(room ? 'Друг ещё не выехал' : 'Сначала позовите друга: меню, «Позвать друга»'); return; } const L = T.roads[0].p; let b = 0, d = 1e9; L.forEach((p, i) => { const e = (p[0] - F.p[0]) ** 2 + (p[1] - F.p[2]) ** 2; if (e < d) { d = e; b = i; } }); X.hopped({ i: clamp(F.mi, 0, mission.pts.length - 1), t: F.mt, win: F.win }); spawn(this.free(b)); toast('Вы рядом с другом'); },
    pick(m) { if (!room) return false; const at = Math.max(Date.now(), chose() + 1); net?.send({ t: 'map', map: m, at }); go(m, at, 'Меняю трассу для обоих'); return true; },
    async invite() { if (!/github\.io$|(^|\.)igraii\.ru$|^localhost$|^127\./.test(location.hostname)) { window.open(HOME, '_blank'); return; } if (!room) { const A = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(12)); room = { code: [...r].map(x => A[x % 32]).join(''), map: idx }; ses.set('mapAt.' + room.code, Date.now()); put(room.code, idx); joined = X.started(); open(); }
      draw(); const u = link(); if (X.touch && navigator.share) { try { await navigator.share({ title: 'До вершины 4×4', text: `Поехали вместе: ${MAP.n}`, url: u }); return; } catch (e) { if (e.name === 'AbortError') return; } } let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch { const l = $('colink'); l.focus(); l.select(); try { ok = document.execCommand('copy'); } catch { } } O.copied = ok ? performance.now() : 0; draw(); },
    quit() { net?.close(); net = null; gone(); room = null; joined = seen = busy = false; put(''); draw(); }
  };
  O.k = 0;
  // ---------- меню
  function draw() { const r = !!room, c = performance.now() - (O.copied || -1e9) < 4000; $('cobtn').textContent = !r ? 'Позвать друга' : c ? 'Ссылка скопирована' : X.touch && navigator.share ? 'Отправить ссылку' : 'Скопировать ссылку'; $('colink').hidden = $('coquit').hidden = !r; if (r) { const u = link(); if ($('colink').value !== u) $('colink').value = u; } $('cohop').hidden = !(ask || F?.live && F.on && joined); $('cohop').textContent = ask ? 'Переехать к другу' : 'К другу'; if (moving) return;
    $('cost').textContent = !r ? 'Пришлите ссылку, и вы окажетесь на одной трассе. Машины сталкиваются по-настоящему' : ask ? `${nm()} зовёт на трассу «${MAPS[ask.map].n}»` : F && F.map !== idx ? `${nm()} пока на другой трассе` : F ? `${nm()} на связи: ${VEH[F.veh]?.n || ''}${net.via ? `, ${net.via}, задержка ${Math.round(net.rtt)} мс` : ''}` : busy ? 'По этой ссылке уже играют двое' : !net || !net.online() ? 'Соединяюсь' : seen ? 'Друг отключился. Жду его по той же ссылке' : X.started() || ses.get('mapAt.' + room.code) ? 'Жду друга. Отправьте ему ссылку' : 'Ищу друга. Его игра должна быть открыта'; }
  $('cobtn').addEventListener('click', () => O.invite()); $('coquit').addEventListener('click', () => O.quit()); $('cohop').addEventListener('click', () => { if (ask) { agree(); return; } begin(); O.hop(); }); $('colink').addEventListener('focus', e => e.target.select());
  addEventListener('pagehide', () => net?.send({ t: 'bye' })); document.addEventListener('visibilitychange', () => { if (F && net) { net.state(state); net.hi(); } });
  // раз в секунду, даже если кадры идут редко
  setInterval(() => { if (F && net) { if (document.hidden) net.state(state); const k = JSON.stringify(info()); if (k !== O.sent || O.k++ > 4) { O.sent = k; O.k = 0; net.hi(); } } draw(); }, 1000);
  draw(); if (room) open(); return O;
}
