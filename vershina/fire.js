// Пожар и взрыв после долгого падения с переворотами. Машина горит, взрывается, потом её меняют на целую у дороги.
import * as THREE from './lib/three.module.js';
import { heightAt } from './terrain.js?v=55';
const rn = Math.random, V = THREE.Vector3, N = 34;
export function makeFire(T, scene, emit) {
  // обломки взрыва
  const G = new THREE.BoxGeometry(1, 1, 1, 2, 1, 2), P = G.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * (.8 + .4 * Math.abs(Math.sin(i * 7.3))), P.getY(i) + .3 * Math.sin(P.getX(i) * 5 + P.getZ(i) * 3), P.getZ(i) * (.8 + .4 * Math.abs(Math.sin(i * 3.1)))); G.computeVertexNormals();
  const M = new THREE.InstancedMesh(G, new THREE.MeshStandardMaterial({ color: '#1b1a1a', roughness: .8, metalness: .4 }), N), L = [], O = new THREE.Object3D(); M.frustumCulled = false; M.castShadow = true; M.visible = false; scene.add(M);
  const up = new V(0, 1, 0), v = new V(), s = { st: 0, t: 0, turn: 0, y0: null, calm: 0, rest: 0, char: 0 };
  const flame = (x, y, z, vx, vz, k) => emit(x, y, z, vx + (rn() - .5) * .9, 1 + rn() * 1.8, vz + (rn() - .5) * .9, (.16 + rn() * .2) * k, 3.4 + rn() * 1.6, .85 + rn() * .75, .12, .5, .35 + rn() * .4, -2.4, .5), smoke = (x, y, z, vx, vz, k, a = .3) => emit(x, y, z, vx + (rn() - .5), 1.8 + rn() * 1.4, vz + (rn() - .5), .35 * k, .03, .028, .027, a, 2.2 + rn() * 1.6, -.6, 1.5);
  return Object.assign(s, {
    stop() { s.st = 0; s.t = s.turn = s.calm = s.rest = s.char = 0; s.y0 = null; up.set(0, 1, 0); L.length = 0; M.visible = false; },
    // обороты считаются по пути, который проходит верх машины; ровная езда сбрасывает счёт; загорается, если перевернулась больше пяти раз
    watch(d, car) { const R = car.rot(); v.set(R[1], R[4], R[7]); const a = Math.acos(Math.max(-1, Math.min(1, v.dot(up)))); up.copy(v); if (a < 1) s.turn += a; s.y0 = Math.max(s.y0 ?? car.p[1], car.p[1]); if (R[4] > .8) { if ((s.calm += d) > 1.2) { s.turn = 0; s.y0 = car.p[1]; } } else s.calm = 0; return s.turn > Math.PI * 10 && s.y0 - car.p[1] > 6; },
    light() { s.st = 1; s.t = 0; s.rest = 0; },
    // 1: горит, 2: взорвалась; ответ 'boom' и 'end' по одному разу
    tick(d, car, m) {
      if (!s.st) return null; s.t += d; const g = m.group, C = car.C, H = C.half, hot = Math.min(1, s.t / 1.6), q = (x, y, z) => v.set(x, y, z).applyQuaternion(g.quaternion).add(g.position); let ev = null;
      if (s.st === 1) { s.char = Math.min(.55, s.t * .14); s.rest = Math.hypot(...car.v) < 2 ? s.rest + d : 0; if ((s.t > 2.6 && s.rest > .7) || s.t > 7) { s.st = 2; s.t = 0; s.char = 1; ev = 'boom'; q(0, .3, C.cz); for (let i = 0; i < 90; i++) { const a = rn() * 6.28, u = 2 + rn() * 9; emit(v.x + Math.cos(a) * rn(), v.y + rn(), v.z + Math.sin(a) * rn(), Math.cos(a) * u, 1 + rn() * 9, Math.sin(a) * u, .4 + rn() * .7, 5 + rn() * 3, 1.3 + rn() * 1.3, .2, .62, .45 + rn() * .65, -1, 3); } for (let i = 0; i < 46; i++) smoke(v.x + (rn() - .5) * 2, v.y + rn() * 2, v.z + (rn() - .5) * 2, (rn() - .5) * 7, (rn() - .5) * 7, 2.6, .42); for (let i = 0; i < 160; i++) { const a = rn() * 6.28, u = 4 + rn() * 14; emit(v.x, v.y, v.z, Math.cos(a) * u, 3 + rn() * 12, Math.sin(a) * u, .012 + rn() * .02, 4, 1.8, .4, 1, .8 + rn() * 1.3, 9.8, 0); }
          L.length = 0; const z = Math.sqrt(C.mass / 1850); for (let i = 0; i < N; i++) { const a = rn() * 6.28, u = 2 + rn() * 9; L.push({ p: v.clone().add(new V((rn() - .5) * H[0], rn() * .5, (rn() - .5) * H[2])), v: new V(Math.cos(a) * u, 4 + rn() * 9, Math.sin(a) * u), r: new V(rn() * 6, rn() * 6, rn() * 6), w: new V((rn() - .5) * 18, (rn() - .5) * 18, (rn() - .5) * 18), s: new V((.08 + rn() ** 2 * .5) * z, .02 + rn() * .04, (.08 + rn() * .3) * z), f: i % 4 === 0 }); } M.visible = true; } }
      else if (s.t > 4.6) return 'end';
      const n = (s.st === 1 ? 130 : 60) * hot * d; for (let k = n; k > 0; k--) if (rn() < k) { q((rn() - .5) * H[0] * 1.7, H[1] * (.2 + rn() * .9), C.cz + (rn() - .5) * H[2] * (s.st === 1 ? .7 + hot : 1.7)); flame(v.x, v.y, v.z, car.v[0] * .85, car.v[2] * .85, s.st === 1 ? .7 + hot * .6 : 1.35); } if (rn() < 16 * hot * d) { q((rn() - .5) * H[0], H[1] + .5, C.cz + (rn() - .5) * H[2]); smoke(v.x, v.y, v.z, car.v[0] * .4, car.v[2] * .4, 1.5); }
      if (L.length) { L.forEach((o, i) => { o.v.y -= 9.81 * d; o.p.addScaledVector(o.v, d); const h = heightAt(T, o.p.x, o.p.z) + .03; if (o.p.y < h) { o.p.y = h; o.v.y = o.v.y < -2 ? -o.v.y * .3 : 0; o.v.x *= .72; o.v.z *= .72; o.w.multiplyScalar(.6); if (o.v.length() < .4) { o.r.x *= .8; o.r.z *= .8; } } o.r.addScaledVector(o.w, d); O.position.copy(o.p); O.rotation.set(o.r.x, o.r.y, o.r.z); O.scale.copy(o.s); O.updateMatrix(); M.setMatrixAt(i, O.matrix); if (o.f && s.t < 2.2 && rn() < 26 * d) flame(o.p.x, o.p.y, o.p.z, o.v.x * .3, o.v.z * .3, .45); }); M.instanceMatrix.needsUpdate = true; }
      return ev; } });
}
