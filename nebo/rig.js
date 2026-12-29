// Скелет людей и походка. Каждый шаг ставится на своё место заранее, поэтому стопы не скользят,
// а таз, колени, руки и голова подстраиваются под стопы.
import * as THREE from './lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
const cl = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, lerp = (a, b, t) => a + (b - a) * t;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

// имя, родитель, ось сустава в позе «стоя». Лицом к +z, левая сторона при x > 0
const BONES = [['pelvis', -1, [0, .92, 0]], ['chest', 0, [0, 1.04, 0]], ['head', 1, [0, 1.46, 0]],
  ['thighL', 0, [.092, .92, 0]], ['shinL', 3, [.092, .50, 0]], ['footL', 4, [.092, .085, 0]],
  ['thighR', 0, [-.092, .92, 0]], ['shinR', 6, [-.092, .50, 0]], ['footR', 7, [-.092, .085, 0]],
  ['armL', 1, [.178, 1.365, 0]], ['foreL', 9, [.240, 1.108, 0]], ['armR', 1, [-.178, 1.365, 0]], ['foreR', 11, [-.240, 1.108, 0]]];
const THIGH = .42, SHIN = .415, REACH = THIGH + SHIN;

// какая кость тянет точку: part 0 корпус, 1 нога, 2 голова, 6 рука; k: насколько точка принадлежит голове
function weights(part, k, x, y, z) {
  const w = new Float32Array(BONES.length), chest = sm(.97, 1.17, y);
  const leg = (amount, left) => { // бедро, голень, стопа
    const T = left ? 3 : 6, knee = sm(.57, .43, y), foot = part === 1 ? sm(.135, .075, y) : 0;
    w[T] += amount * (1 - knee); w[T + 1] += amount * knee * (1 - foot); w[T + 2] += amount * knee * foot;
  };
  if (part === 1) { const h = sm(1.0, .84, y); w[0] = 1 - h; leg(h, x > 0); }
  else if (part === 2) { w[2] = k; w[1] = 1 - k; }
  else if (part === 6) { const s = sm(.095, .20, Math.abs(x) + Math.max(0, 1.36 - y) * .8), f = sm(1.165, 1.05, y), A = x > 0 ? 9 : 11; w[1] = 1 - s; w[A] = s * (1 - f); w[A + 1] = s * f; }
  else { // полы пальто идут за бёдрами, посередине остаются на месте
    const skirt = .92 * sm(.92, .66, y), l = sm(-.10, .10, x), knee = sm(.56, .40, y) * (.35 + .65 * sm(.10, -.06, z)), a = skirt * (1 - knee), b = skirt * knee;
    w[1] = chest * (1 - skirt); w[0] = (1 - chest) * (1 - skirt); w[3] = a * l; w[6] = a * (1 - l); w[4] = b * l; w[7] = b * (1 - l);
  }
  return w;
}
export function addSkin(g) { // aL.x: часть тела, aL.w: вес головы
  const P = g.attributes.position, L = g.attributes.aL, n = P.count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = weights(Math.floor(L.getX(i) + .01), L.getW(i), P.getX(i), P.getY(i), P.getZ(i)), o = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), s = o.reduce((a, k) => a + w[k], 0) || 1;
    o.forEach((k, j) => { I[i * 4 + j] = k; W[i * 4 + j] = w[k] / s; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); return g;
}

// маршрут: ломаная со скруглёнными углами и список следов
export class Walk {
  // treads: ступени [x, z, y] по ходу; ground(x, z): высота опоры; yaw0, yaw1: куда смотрит в начале и в конце; spin: шагов на разворот на месте
  constructor(pts, { treads = [], ground = () => 0, step = .58, cad = 1.85, slow = .52, yaw0 = null, yaw1 = null, spin = 0, round = .7 } = {}) {
    const S = [], put = (x, z) => { const l = S[S.length - 1], d = l ? Math.hypot(x - l[0], z - l[1]) : 0; if (!l || d > 1e-4) S.push([x, z, l ? l[2] + d : 0]); };
    pts.forEach((p, i) => {
      const a = pts[i - 1], b = pts[i + 1]; if (!a || !b) return put(p[0], p[1]);
      const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), r = Math.min(round, la * .48, lb * .48), A = [p[0] + (a[0] - p[0]) / la * r, p[1] + (a[1] - p[1]) / la * r], B = [p[0] + (b[0] - p[0]) / lb * r, p[1] + (b[1] - p[1]) / lb * r];
      for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; put(u * u * A[0] + 2 * u * t * p[0] + t * t * B[0], u * u * A[1] + 2 * u * t * p[1] + t * t * B[1]); }
    });
    this.S = S; const len = this.len = S[S.length - 1][2], F = this.F = [], T = this.T = [];
    const near = (x, z) => { let bd = 1e9, d = 0; for (let i = 0; i <= 600; i++) { const q = this.at(len * i / 600), e = Math.hypot(q[0] - x, q[1] - z); if (e < bd) { bd = e; d = len * i / 600; } } return d; };
    const add = (d, y, yaw, dt) => { const q = this.at(d); F.push({ d, x: q[0], z: q[1], y: y ?? ground(q[0], q[1]), yaw: yaw ?? q[2] }); T.push(T.length ? T[T.length - 1] + dt : 0); };
    const anchors = treads.map(([x, z, y]) => [near(x, z), y]).sort((a, b) => a[0] - b[0]); let d = 0; const dt = 1 / cad, first = this.at(0)[2];
    add(0, null, yaw0, dt); add(0, null, yaw0, dt);
    if (spin) { const y0 = yaw0 ?? first, e = Math.atan2(Math.sin(first - y0), Math.cos(first - y0)); for (let k = 1; k <= spin; k++) add(0, null, y0 + e * k / (spin + .5), dt * 1.05); }
    const flat = to => { const n = Math.max(1, Math.round((to - d) / step)), s = (to - d) / n; for (let k = 1; k < n; k++) add(d + s * k, null, null, dt); };
    for (const [a, y] of anchors) { if (a - d > step * 1.3) flat(a); add(a, y, null, slow); d = a; }
    flat(len); add(len, null, yaw1, dt); add(len, null, yaw1, dt * .9);
    for (let i = 1; i < F.length; i++) { const e = F[i].yaw - F[i - 1].yaw; F[i].yaw = F[i - 1].yaw + Math.atan2(Math.sin(e), Math.cos(e)); }
    this.dur = T[T.length - 1] + dt * .1; this.step = step;
  }
  at(d) { const S = this.S; d = cl(d, 0, S[S.length - 1][2]); let a = 0, b = S.length - 1; while (b - a > 1) { const m = (a + b) >> 1; S[m][2] <= d ? a = m : b = m; } const p = S[a], q = S[b], t = (d - p[2]) / (q[2] - p[2] || 1); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), Math.atan2(q[0] - p[0], q[1] - p[1])]; }
  // время -> номер шага
  phase(t) { const T = this.T, n = T.length - 1; t += T[1] * .5; if (t <= T[1] * .5) return .5; if (t >= T[n]) return n - .5; let i = 0; while (i < n - 1 && T[i + 1] <= t) i++; return Math.min(n - .5, i + (t - T[i]) / (T[i + 1] - T[i])); }
  timeOf(p) { const T = this.T, i = cl(Math.floor(p), 0, T.length - 2); return Math.max(0, T[i] + (T[i + 1] - T[i]) * (p - i) - T[1] * .5); }
  // номер шага, при котором тело прошло d метров
  phaseOf(d) { let a = .5, b = this.F.length - 1.5; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; this.mix(m, f => f.d) < d ? a = m : b = m; } return (a + b) / 2; }
  // плавная величина между следами
  mix(p, f) { const F = this.F, n = F.length - 1, i = cl(Math.floor(p), 0, n - 1), t = p - i, v = k => f(F[cl(k, 0, n)]), a = v(i - 1), b = v(i), c = v(i + 1), e = v(i + 2), tan = (l, r) => l * r <= 0 ? 0 : 2 * l * r / (l + r), m0 = tan(b - a, c - b), m1 = tan(c - b, e - c), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c + (t3 - t2) * m1; }
  // положение тела: точка, высота, поворот, доля полного шага
  body(p) { const d = this.mix(p, f => f.d), q = this.at(d), e = .04, v = (this.mix(Math.min(p + e, this.F.length - 1), f => f.d) - this.mix(Math.max(p - e, 0), f => f.d)) / (2 * e); return { x: q[0], z: q[1], y: this.mix(p, f => f.y), yaw: this.mix(p, f => f.yaw), m: cl(v / .56, 0, 1.1) }; }
}

const DUTY = .62, HEEL = V(0, -.085, -.050), BALL = V(0, -.085, .105);
// стопа: k номер шага этой ноги, s доля переноса; высота, наклон носка вверх
function footAt(w, p, side) {
  const F = w.F, n = F.length - 1; let k = Math.round((p - side) / 2) * 2 + side; if (p > k + DUTY && k + 2 <= n) k += 0; if (p < k - DUTY) k -= 2; k = cl(k, side, n - ((n - side) & 1));
  const a = F[k], b = F[Math.min(k + 2, n - ((n - side) & 1))], s = cl((p - k - DUTY) / (2 - 2 * DUTY), 0, 1), u = p - k, span = cl(Math.hypot(b.x - a.x, b.z - a.z) / 1.1 + Math.abs(b.yaw - a.yaw) * .12, 0, 1), was = F[Math.max(side, k - 2)], prev = cl(Math.hypot(a.x - was.x, a.z - was.z) / 1.1, 0, 1), stair = Math.abs(b.y - a.y) > .05;
  let pitch; if (s > 0) pitch = lerp(-.78, .30, sm(0, .85, s)) * (s < .55 ? span : span * (stair ? .3 : 1)); else pitch = u < 0 ? .30 * prev * (Math.abs(a.y - was.y) > .05 ? .3 : 1) * sm(-.44, -DUTY, u) : -.78 * span * sm(.16, DUTY, u) ** 1.25;
  const e = s * s * (3 - 2 * s), up = b.y > a.y ? sm(0, .55, s) : sm(.45, 1, s);
  return { x: lerp(a.x, b.x, e), z: lerp(a.z, b.z, e), y: lerp(a.y, b.y, up) + Math.sin(Math.PI * s) ** 1.5 * (.025 * span + (stair ? .05 : 0)), yaw: lerp(a.yaw, b.yaw, e), pitch };
}

export class Rig {
  constructor(g, mat, extra = {}) {
    this.b = BONES.map(([name, , p]) => { const o = new THREE.Bone(); o.name = name; o.rest = V(...p); return o; });
    BONES.forEach(([, par], i) => { const o = this.b[i]; o.position.copy(o.rest); if (par >= 0) { o.position.sub(this.b[par].rest); this.b[par].add(o); } });
    this.b[2].position.y -= .020; // голова чуть ниже: шея обычной длины
    const mesh = this.mesh = new THREE.SkinnedMesh(g, mat); mesh.add(this.b[0]); mesh.bind(new THREE.Skeleton(this.b, this.b.map(o => M4().makeTranslation(-o.rest.x, -o.rest.y, -o.rest.z))), M4()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
    this.W = this.b.map(() => Q()); this.P = this.b.map(() => V()); this.arm = [0, 0, 0, 0]; this.head = 0; this.look = 0; this.lean = 0; this.duck = 0; this.crouch = 0; this.swing = 1;
  }
  // поворот кости i в осях фигуры
  put(i, q) { const par = BONES[i][1], o = this.b[i]; this.W[i].copy(q); if (par < 0) { o.quaternion.copy(q); this.P[i].copy(o.position); return; } o.quaternion.copy(this.W[par]).invert().multiply(q); this.P[i].copy(o.position).applyQuaternion(this.W[par]).add(this.P[par]); }
  // перенос точки из позы «стоя» вместе с костью
  move(i, v) { return v.clone().sub(this.b[i].rest).applyQuaternion(this.W[i]).add(this.P[i]); }
  leg(T, f) { // f: стопа в осях фигуры {x,y,z,yaw,pitch}
    const hip = this.P[T].copy(this.b[T].position).applyQuaternion(this.W[0]).add(this.P[0]), qf = Q().setFromAxisAngle(Y, f.yaw).multiply(Q().setFromAxisAngle(X, -f.pitch)), pv = f.pitch < 0 ? BALL : HEEL, base = pv.clone().applyAxisAngle(Y, f.yaw), ank = V(f.x, f.y + .085, f.z).add(base).sub(pv.clone().applyQuaternion(qf));
    const v = ank.clone().sub(hip), l = cl(v.length(), .42, REACH * .9985); this.miss = Math.max(this.miss || 0, v.length() - l); const up = v.normalize().negate(), fw = V(Math.sin(f.yaw), 0, Math.cos(f.yaw)), xa = V().crossVectors(up, fw).normalize(), za = V().crossVectors(xa, up), R = Q().setFromRotationMatrix(M4().makeBasis(xa, up, za));
    const a = Math.acos(cl((THIGH * THIGH + l * l - SHIN * SHIN) / (2 * THIGH * l), -1, 1)), b = Math.acos(cl((SHIN * SHIN + l * l - THIGH * THIGH) / (2 * SHIN * l), -1, 1));
    this.put(T, R.clone().multiply(Q().setFromAxisAngle(X, -a))); this.put(T + 1, R.multiply(Q().setFromAxisAngle(X, b))); this.put(T + 2, qf);
  }
  // стопы в осях фигуры, p фаза шага, m размах; t время для дыхания
  pose(feet, p, m, t) {
    const s = Math.sin(Math.PI * p), c = Math.cos(Math.PI * p), br = Math.sin(t * 1.5) * .006, e = (x, y, z) => Q().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), pel = this.b[0];
    pel.position.set(c * .020 * m, 0, .010 * m); let y = .92 - .003 - .012 * m - this.crouch; const qp = e(.03 * m + this.duck * .12, .075 * s * m, .040 * c * m);
    for (let i = 0; i < 2; i++) { const f = feet[i], h = V(i ? -.092 : .092, 0, 0).applyQuaternion(qp), pv = f.pitch < 0 ? BALL : HEEL, r = pv.clone().applyAxisAngle(X, -f.pitch), dy = pv.y - r.y, dz = pv.z - r.z, ax = f.x + Math.sin(f.yaw) * dz - pel.position.x - h.x, az = f.z + Math.cos(f.yaw) * dz - pel.position.z - h.z, top = f.y + .085 + dy + Math.sqrt(Math.max(.05, (REACH * .996) ** 2 - ax * ax - az * az)) - h.y; const k = .012, q = cl(.5 + .5 * (top - y) / k, 0, 1); y = lerp(top, y, q) - k * q * (1 - q); }
    pel.position.y = y; this.miss = 0; this.put(0, qp); this.leg(3, feet[0]); this.leg(6, feet[1]);
    const qc = e(.035 * m + this.lean + this.duck * .62 + br, -.06 * s * m, -.012 * c * m); this.put(1, qc); this.put(2, e(this.head - this.duck * .15, this.look, 0));
    const [a, b, a2, b2] = this.arm, w = m * this.swing, sh = (A, x, el, out) => { this.put(A, qc.clone().multiply(e(-x, 0, out))); this.put(A + 1, this.W[A].clone().multiply(Q().setFromAxisAngle(X, -el))); };
    sh(9, a || .04 + .36 * s * w, a ? b : .16 + (.16 + .14 * s) * w, 0); sh(11, a2 || a || .04 - .36 * s * w, a2 ? b2 : a ? b : .16 + (.16 - .14 * s) * w, 0);
  }
  // шаг по маршруту; g: группа фигуры, k: её масштаб
  walk(g, w, p, t, half = .066) {
    const B = w.body(p), k = g.scale.x, c = Math.cos(B.yaw), s = Math.sin(B.yaw); g.position.set(B.x, B.y, B.z); g.rotation.y = B.yaw;
    const feet = [0, 1].map(i => { const f = footAt(w, p, i), q = i ? -half : half, dx = f.x + Math.cos(f.yaw) * q * k - B.x, dz = f.z - Math.sin(f.yaw) * q * k - B.z; return { x: (dx * c - dz * s) / k, z: (dx * s + dz * c) / k, y: (f.y - B.y) / k, yaw: f.yaw - B.yaw, pitch: f.pitch }; });
    this.feet = feet; this.pose(feet, p, B.m, t); return B;
  }
  stand(t, half = .078) { const f = i => ({ x: i ? -half : half, y: 0, z: 0, yaw: i ? -.12 : .12, pitch: 0 }); this.pose([f(0), f(1)], 0, 0, t); }
}
