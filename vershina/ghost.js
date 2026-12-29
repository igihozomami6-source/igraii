// Призрак: полупрозрачная машина, которая повторяет ваш лучший заезд на этой трассе. Ни с чем не сталкивается.
// Записи лежат в IndexedDB этого браузера: 't.<трасса>.<машина>' лучший заезд, 'run.<трасса>' начатый подъём.
import * as THREE from './lib/three.module.js';
import { MAP } from './terrain.js?v=66';
import { CFGS } from './physics.js?v=66';
import { VEH } from './vehicles.js?v=66';
const N = 8, STEP = .2, MAX = 40000 * N; // точка записи: время, место, поворот
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// ---------- хранилище; без него (частное окно) призрак живёт до закрытия страницы
const mem = new Map(); let dbp = null;
const db = () => dbp ??= new Promise(ok => { try { const r = indexedDB.open('rasputitsa', 1); r.onupgradeneeded = () => r.result.createObjectStore('ghost'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null); } catch { ok(null); } });
const req = async (mode, f) => { const d = await db(); if (!d) return; return new Promise(ok => { try { const t = d.transaction('ghost', mode), r = f(t.objectStore('ghost')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => ok(); } catch { ok(); } }); };
const get = async k => mem.has(k) ? mem.get(k) : await req('readonly', s => s.get(k)), put = (k, v) => { mem.set(k, v); return req('readwrite', s => s.put(v, k)); }, del = k => { mem.set(k, undefined); return req('readwrite', s => s.delete(k)); };
const good = g => g && Object.hasOwn(VEH, g.veh) && Number.isFinite(g.t) && g.d instanceof Float32Array && g.d.length >= N * 2 && g.d.length % N === 0;

// ---------- вид: вся машина одной сеткой и одним материалом
const VS = 'varying vec3 vN,vP;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vP=m.xyz;gl_Position=projectionMatrix*m;}';
const uA = { value: 1 }, skinM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA }, vertexShader: VS, fragmentShader: 'varying vec3 vN,vP;uniform float uA;void main(){vec3 n=normalize(vN+1e-5),v=normalize(-vP);float d=min(1.,abs(dot(n,v))),f=pow(1.-d,2.),l=.5+.5*n.y;gl_FragColor=vec4(mix(vec3(.0,.13,.4),vec3(.1,.62,1.),f)*(.5+.7*l),(.56+.36*f)*uA);}' });
const depthM = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide }); // сначала глубина, чтобы сквозь кузов не просвечивали внутренности
function merge(root, skip) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), list = []; let nv = 0, ni = 0;
  const add = (g, M) => { const p = g.attributes.position; if (!p || !g.attributes.normal) return; const c = g.index ? g.index.count : p.count; list.push([g, M]); nv += p.count; ni += c; };
  const walk = o => { if (!o.visible || skip?.includes(o)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (o.isMesh && !m.isShaderMaterial && m.blending === THREE.NormalBlending && m.opacity > .1) { const W = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const I = new THREE.Matrix4(); o.getMatrixAt(i, I); add(o.geometry, I.premultiply(W)); } else add(o.geometry, W); } o.children.forEach(walk); };
  walk(root); const P = new Float32Array(nv * 3), Q = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
  for (const [g, M] of list) { const p = g.attributes.position, n = g.attributes.normal, x = g.index, a0 = a; nm.getNormalMatrix(M); for (let i = 0; i < p.count; i++, a++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, a * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(Q, a * 3); } if (x) for (let i = 0; i < x.count; i++) I[b++] = a0 + x.getX(i); else for (let i = 0; i < p.count; i++) I[b++] = a0 + i; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g; }
function makeBody(k) {
  const m = VEH[k].build(VEH[k].col), G = new THREE.Group(), pair = (g, to) => { const a = new THREE.Mesh(g, depthM), b = new THREE.Mesh(g, skinM); a.renderOrder = 6; b.renderOrder = 7; to.add(a, b); };
  pair(merge(m.group, m.wheels), G); const wheels = m.wheels.map(w => { const o = new THREE.Group(); o.rotation.order = 'YXZ'; pair(merge(w), o); G.add(o); return o; }); return { G, wheels, geo: () => G.traverse(o => o.geometry?.dispose()) }; }

export function createGhost({ store, scene, T, mission, ctx, changed }) {
  let on = store.get('ghost', true), B = null, body = null, bodyK = '', own = null, ownK = '', rec = [], whole = false, veh = '', job = 0, cur = 0, ang = 0, lx = null, txt = '', txtAt = -1, near = 1e9, ses = 0;
  const L = T.roads[0].p, n = L.length, lap = !!MAP.lap, i0 = lap ? T.marks[0].i : 0, key = k => `t.${MAP.id}.${k}`, runK = 'run.' + MAP.id;
  // ---------- запись
  const push = t => { const { car } = ctx(); if (rec.length < MAX) rec.push(t, ...car.p, ...car.q); };
  const begin = () => { ses++; rec = []; whole = true; cur = 0; txt = ''; txtAt = -1; };
  // лучший заезд на этой машине, а если его ещё нет, самый быстрый на любой другой
  async function pick() { const me = ++job; veh = ctx().veh; let g = await get(key(veh)); if (!good(g)) { g = null; for (const k of Object.keys(VEH)) { const q = await get(key(k)); if (good(q) && (!g || q.t < g.t)) g = q; } } if (me !== job) return; B = g ? { ...g, prog: along(g.d) } : null; cur = 0; dress(); prep(); changed?.(); }
  // машина-призрак своей марки собирается заранее, пока открыто меню: на финише её остаётся только показать
  const park = (b, k) => { if (own) { scene.remove(own.G); own.geo(); } own = b; ownK = k; b.G.visible = false; scene.add(b.G); };
  function prep() { const k = veh; if (on && k && bodyK !== k && ownK !== k) park(makeBody(k), k); }
  function dress() { if (!on || !B) { if (body) body.G.visible = false; return; } if (bodyK === B.veh) return; const b = body, k = bodyK; bodyK = B.veh; if (ownK === bodyK) { body = own; own = null; ownK = ''; } else body = makeBody(bodyK); if (b) { b.G.visible = false; if (k === veh && !own) { own = b; ownK = k; } else { scene.remove(b.G); b.geo(); } } body.G.visible = false; scene.add(body.G); }
  // где вдоль дороги был призрак в каждой точке записи: по этому считается отставание
  function along(d) { const P = new Float32Array(d.length / N); let b = i0, top = 0; for (let k = 0; k < P.length; k++) { const x = d[k * N + 1], z = d[k * N + 3], D = i => (L[i][0] - x) ** 2 + (L[i][1] - z) ** 2, far = D(b) > 1600; let m = 1e9, bi = b; if (far) for (let i = 0; i < n; i++) { const e = D(i); if (e < m) { m = e; bi = i; } } else for (let j = -60; j <= 60; j++) { let i = b + j; if (lap) i = (i + n) % n; else if (i < 0 || i >= n) continue; const e = D(i); if (e < m) { m = e; bi = i; } } b = bi; top = Math.max(top, rel(b, d[k * N])); P[k] = top; } return P; }
  const rel = (i, t) => { if (!lap) return i; const r = (i - i0 + n) % n; return r > n * .9 && t < 20 ? 0 : r; };
  const find = (f, len) => { let a = 0, b = len; while (a < b) { const m = (a + b) >> 1; if (f(m)) b = m; else a = m + 1; } return a; };
  const running = () => mission.on && (!lap || mission.run);
  const p0 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function pose(t) { const d = B.d, m = d.length / N; if (d[cur * N] > t || (cur + 1 < m && d[(cur + 1) * N] <= t)) cur = Math.max(0, find(i => d[i * N] > t, m) - 1); const k = cur, j = Math.min(m - 1, k + 1), a = k * N, b = j * N, dt = d[b] - d[a], u = dt > 0 ? clamp((t - d[a]) / dt, 0, 1) : 0, len = Math.hypot(d[b + 1] - d[a + 1], d[b + 2] - d[a + 2], d[b + 3] - d[a + 3]);
    const hop = len > 14, at = (o, q) => d[o * N + q], ok = !hop && dt < .5 && k > 0 && j < m - 1, v = [0, 0, 0];
    for (let q = 1; q < 4; q++) { const x = at(k, q), y = at(j, q); if (hop) v[q - 1] = x; else if (!ok) v[q - 1] = x + (y - x) * u; else { let w = at(k - 1, q), z = at(j + 1, q); if (Math.abs(w - x) > 14) w = x; if (Math.abs(z - y) > 14) z = y; v[q - 1] = .5 * (2 * x + (y - w) * u + (2 * w - 5 * x + 4 * y - z) * u * u + (3 * x - w - 3 * y + z) * u * u * u); } } // плавная кривая через точки записи
    p0.set(...v); qa.fromArray(d, a + 4); if (!hop) qa.slerp(qb.fromArray(d, b + 4), u); }
  const O = {
    begin, get on() { return on; }, get best() { return B; }, get rec() { return rec; }, get whole() { return whole; }, get body() { return body; }, pick,
    toggle() { on = !on; store.set('ghost', on); dress(); prep(); return on; },
    // заезд, часть которого не записана (приехали к другу, старое сохранение), призраком не станет
    spoil() { ses++; whole = false; rec = []; },
    // подъём можно продолжить завтра: начало записи ждёт вместе с сохранением
    keep() { if (whole && rec.length) put(runK, new Float32Array(rec)); }, drop() { del(runK); },
    async resume(t) { O.spoil(); const me = ses, d = await get(runK); if (me !== ses || !(d instanceof Float32Array) || !d.length || d.length % N || d[0] > 2) return; const e = find(i => d[i * N] > t, d.length / N) * N; if (e) rec = Array.from(d.subarray(0, e)), whole = true; },
    finish(t) { if (!whole || rec.length < N * 2) return false; push(t); const { veh: k, car } = ctx(), g = { veh: k, t, L: car.C.L, d: new Float32Array(rec) }; whole = false; rec = []; if (!lap) O.drop(); return get(key(k)).then(b => { if (good(b) && b.t <= t) return false; put(key(k), g); job++; veh = ''; return true; }); },
    // ---------- кадр
    frame(d, playing, busy) {
      const { car, veh: k } = ctx(); if (k !== veh) pick(); const t = mission.t, run = running();
      if (playing && run && whole && (!rec.length || t - rec[rec.length - N] >= STEP)) push(t);
      const g = body?.G; if (!g) return; const vis = on && !!B && bodyK === B.veh && run && !busy; if (!vis) { g.visible = false; lx = null; return; }
      pose(t); const C = CFGS[B.veh], far = near = Math.hypot(p0.x - car.p[0], p0.y - car.p[1], p0.z - car.p[2]); g.visible = far < 500; g.position.copy(p0); g.quaternion.copy(qa); uA.value = .12 + .88 * smooth(3, 10, far); depthM.visible = far < 45;
      const sag = Math.min(C.travel, C.mass * 9.81 / C.wheels.length / C.k); if (lx) { const s = p0.distanceTo(lx), R = g.matrix.elements, f = (p0.x - lx.x) * R[8] + (p0.y - lx.y) * R[9] + (p0.z - lx.z) * R[10]; if (s < 5) ang += f / C.R; } (lx ??= new THREE.Vector3()).copy(p0);
      body.wheels.forEach((w, i) => { const c = C.wheels[i]; if (!c) return; w.position.set(c[0], C.attachY - (B.L || C.L) + sag, c[1]); w.rotation.x = ang; });
    },
    // «впереди или позади» по времени в том же месте дороги
    line(busy) { if (!on || !B || busy || !running() || mission.at === undefined) return ''; const t = mission.t; if (Math.abs(t - txtAt) < .35) return txt; txtAt = t; const P = B.prog, r = rel(mission.at, t), k = find(i => P[i] >= r, P.length); if (k >= P.length || t < 3) return txt = ''; const e = t - B.d[k * N], s = Math.abs(e); if (s < (lap ? .3 : 1)) return txt = innerWidth < 420 ? 'Вровень' : 'Вровень с призраком'; const v = lap ? s.toFixed(1).replace('.', ',') + ' с' : s < 60 ? Math.round(s) + ' с' : `${s / 60 | 0} мин ${Math.round(s % 60)} с`; if (innerWidth < 420) return txt = `Призрак: ${e < 0 ? '−' : '+'}${v}`; return txt = e < 0 ? `Вы впереди призрака на ${v}` : `Призрак впереди на ${v}`; },
    map(g, S, ox, oy, W) { if (!body?.G.visible) return; const x = clamp(S(p0.x) - ox, 8, W - 8), y = clamp(S(p0.z) - oy, 8, W - 8); g.fillStyle = '#7ad3ff'; g.strokeStyle = '#06202c'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.stroke(); },
    get dist() { return near; }
  }; O.first = pick(); return O;
}
