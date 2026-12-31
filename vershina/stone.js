// Камень: гранёные валуны, материал скалы в трёх проекциях и скальная фактура дальних хребтов.
import * as THREE from './lib/three.module.js';
import { fbm, hash } from './terrain.js?v=70';
import { ZH } from './kili_land.js?v=70';
import { Q as QL } from './lite.js?v=70';
// глыба из сколотых плоскостей: рёбра чуть скруглены, нормали считаются от самой формы, поэтому грани чёткие и на грубой сетке
const shape = q => { const pl = [], sy = .82 + hash(q, 41) * .3, sz = .8 + hash(q, 42) * .3; for (let k = 0; k < 13; k++) { const y = 1 - (k + .5) / 13 * 2, a = k * 2.39996 + hash(q * 7, k) * 1.5, c = Math.sqrt(1 - y * y), m = .52 + hash(k + 3, q * 5) ** 1.2 * .46; pl.push([c * Math.cos(a), y + (hash(k, q) - .5) * .35, c * Math.sin(a), m]); }
  for (const p of pl) { const l = Math.hypot(p[0], p[1], p[2]); p[0] /= l; p[1] /= l; p[2] /= l; }
  return (x, y, z) => { const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; let s = 0; for (const [a, b, c, m] of pl) { const d = (x * a + y * b + z * c) / m; if (d > 0) s += d ** 30; } const r = s ** (-1 / 30) * (1 + (fbm(x * 2.2 + q * 9 + z, y * 2.2 + z * 1.4 + 5, 3) - .5) * .16 + (fbm(x * 7 + q + z * 2, y * 7 + z * 5, 2) - .5) * .05) * 1.08; return [x * r, y * r * sy, z * r * sz]; }; };
export function stoneGeo(q, det) { const f = shape(q), g0 = new THREE.IcosahedronGeometry(1, det), p = g0.attributes.position, key = new Map(), pos = [], nor = [], ix = [], e = .035; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 2e3) + ',' + Math.round(y * 2e3) + ',' + Math.round(z * 2e3); let j = key.get(k); if (j === undefined) { key.set(k, j = pos.length / 3); const t = Math.abs(y) < .9 ? [z, 0, -x] : [0, -z, y], tl = Math.hypot(...t), [a, b, c] = t.map(v => v / tl), bx = y * c - z * b, by = z * a - x * c, bz = x * b - y * a, A = f(x + a * e, y + b * e, z + c * e), A0 = f(x - a * e, y - b * e, z - c * e), B = f(x + bx * e, y + by * e, z + bz * e), B0 = f(x - bx * e, y - by * e, z - bz * e), u = A.map((v, i) => v - A0[i]), w = B.map((v, i) => v - B0[i]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const P = f(x, y, z), nl = Math.hypot(...n) * (n[0] * P[0] + n[1] * P[1] + n[2] * P[2] < 0 ? -1 : 1); pos.push(...P); nor.push(...n.map(v => v / nl)); } ix.push(j); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix); return g; }

// o: color, gain (яркость фактуры), sat (насыщенность), add, moss, tint: два крайних оттенка, contact: низ камня уходит в грунт, snow
export function stoneMat(tR, tRN, o) { const low = o.low, m = new THREE.MeshStandardMaterial({ color: o.color, roughness: .9 }); m.onBeforeCompile = s => { s.uniforms.tR = { value: tR }; s.uniforms.tRN = { value: tRN };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRP,vRN,vRQ;varying vec2 vRI;').replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 rp=vec4(position,1.);vec3 ro=vec3(0.);float rs=2.;
    #ifdef USE_INSTANCING
    rp=instanceMatrix*rp;vRN=mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));ro=instanceMatrix[3].xyz;rs=length(instanceMatrix[0].xyz);
    #else
    vRN=normal;
    #endif
    vRP=rp.xyz;vRI=vec2(fract(sin(dot(ro.xz,vec2(12.9898,78.233)))*43758.5453),position.y);vRQ=(rp.xyz-ro)*clamp(.62/rs,.30,1.7)+vRI.x*7.;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vRP,vRN,vRQ;varying vec2 vRI;uniform sampler2D tR,tRN;vec3 rn,bw;vec3 tri(sampler2D t,vec3 p){return texture2D(t,p.zy).rgb*bw.x+texture2D(t,p.xz).rgb*bw.y+texture2D(t,p.xy).rgb*bw.z;}
    vec3 trn(vec3 p){vec3 a=texture2D(tRN,p.zy).xyz*2.-1.,b=texture2D(tRN,p.xz).xyz*2.-1.,c=texture2D(tRN,p.xy).xyz*2.-1.;return vec3(0.,a.y,a.x)*bw.x+vec3(b.x,0.,b.y)*bw.y+vec3(c.x,c.y,0.)*bw.z;}`)
    .replace('#include <map_fragment>', `rn=normalize(vRN);${QL.lite ? 'vec3 ab=abs(rn);bw=ab.x>ab.y&&ab.x>ab.z?vec3(1,0,0):ab.y>ab.z?vec3(0,1,0):vec3(0,0,1);' : 'bw=pow(abs(rn),vec3(6.));bw/=bw.x+bw.y+bw.z;'}float rd=length(vRP-cameraPosition),rf=1.-smoothstep(45.,150.,rd);
      vec3 r2=${QL.lite ? 'vec3(.082)' : 'tri(tR,vRQ.zxy*.23+.37)'},rc=mix(vec3(.082),tri(tR,vRQ),.2+.58*rf)*mix(vec3(1.),clamp(r2/.082,0.,2.4),.55);float lm=dot(rc,vec3(.333));
      ${o.moss ? `float ms=smoothstep(.62,.95,rn.y*.75+(.085-r2.g)*3.4+vRI.x*.28)*${o.mossK || '1.'};rc=mix(rc,vec3(.05,.066,.02)*(.45+lm*7.),ms*${o.moss.toFixed(2)});` : ''}
      diffuseColor.rgb*=mix(vec3(dot(rc,vec3(.333))),rc,${(o.sat ?? 1).toFixed(2)})*${o.gain.toFixed(2)}+${(o.add || 0).toFixed(3)};
      ${o.tint ? `diffuseColor.rgb*=mix(vec3(${o.tint[0]}),vec3(${o.tint[1]}),smoothstep(.1,.9,vRI.x));` : ''}
      float ct=${o.contact ? 'smoothstep(.12,.52,vRI.y+(lm-.08)*1.6)' : '1.'};diffuseColor.rgb*=mix(${o.dust || 'vec3(.55,.50,.46)'},vec3(1.),ct);
      ${o.snow ? `float sw=smoothstep(${o.snow - 18}.,${o.snow + 18}.,vRP.y)*smoothstep(.50,.66,rn.y+(lm-.08)*2.2+(r2.g-.08)*1.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),sw);` : 'float sw=0.;'}`)
    .replace('#include <normal_fragment_maps>', QL.lite ? 'normal=normalize((viewMatrix*vec4(rn,0.)).xyz);' : `{vec3 q=trn(vRQ)*rf*.8${low ? '' : '+trn(vRQ.zxy*.23+.37).yzx*.8'};normal=normalize((viewMatrix*vec4(normalize(rn+(q-rn*dot(q,rn))*(1.-.75*sw)),0.)).xyz);}`)
    .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=' + (o.bounce || 1).toFixed(2) + '*mix(.42,1.,ct)*clamp(.45+lm*7.,.4,1.1);reflectedLight.indirectSpecular*=ct*.6;'); };
  m.customProgramCacheKey = () => 'stone' + JSON.stringify(o); return m; }

// дальние хребты из грубой сетки: скальная фактура сбоку, чёткая кромка снега. Цвет вершин остаётся палитрой горы
export function farStone(m, tR, tRN, { snow = 1, k = 1 } = {}) { const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { old?.call(m, s, r); s.uniforms.tR = { value: tR }; s.uniforms.tRN = { value: tRN };
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSP,vSN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSP=position;vSN=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vSP,vSN;uniform sampler2D tR,tRN;vec3 sW;vec3 sT(sampler2D t,float f){vec3 p=vSP*f;return texture2D(t,p.zy).rgb*sW.x+texture2D(t,p.xz).rgb*sW.y+texture2D(t,p.xy).rgb*sW.z;}`)
    .replace('#include <color_fragment>', `vec3 sN=normalize(vSN);sW=pow(abs(sN),vec3(4.));sW/=sW.x+sW.y+sW.z;float sl=dot(sT(tR,${(.0052 * k).toFixed(5)}),vec3(.333))/.082,sm2=dot(sT(tR,${(.021 * k).toFixed(5)}),vec3(.333))/.082,sr=clamp(sl*.55+sm2*.45,.25,2.2);
      vec3 vc=vColor.rgb;float sw=${snow ? 'smoothstep(.16,.62,vc.b)' : '0.'};vec3 rk0=mix(vc,vec3(.17,.145,.135),smoothstep(0.,.35,sw));float s2=smoothstep(.44,.56,sw+(sr-1.)*.42*(1.-abs(sw*2.-1.))+(sN.y-.75)*.9*(1.-abs(sw*2.-1.)));
      diffuseColor.rgb*=mix(rk0*mix(1.,sr,.9),vec3(.74,.81,.90)*(.94+.06*sr),s2);`)
    .replace('#include <normal_fragment_maps>', `{vec3 a=texture2D(tRN,vSP.zy*${(.0052 * k).toFixed(5)}).xyz*2.-1.,c=texture2D(tRN,vSP.xy*${(.0052 * k).toFixed(5)}).xyz*2.-1.,b=texture2D(tRN,vSP.xz*${(.0052 * k).toFixed(5)}).xyz*2.-1.;vec3 q=vec3(0.,a.y,a.x)*sW.x+vec3(b.x,0.,b.y)*sW.y+vec3(c.x,c.y,0.)*sW.z;normal=normalize((viewMatrix*vec4(normalize(sN*sign(sN.y+1e-4)+q*(1.15-.8*s2)),0.)).xyz);}`); };
  m.customProgramCacheKey = () => 'fars' + snow + k; return m; }

// ---------- подробность каждого камня по его расстоянию. Раньше вся клетка (100 м и больше) рисовалась подробно, даже камни за спиной.
// LODS: подробная сетка -> [[сетка, дальность в радиусах камня], ...]
export const LODS = new Map();
const PAL = 85; // дальше камень не отбрасывает видимую тень: ни от солнца, ни от фар
export function rockPool(stat, scene, low) {
  const pools = new Map(), src = [], sp = new THREE.Sphere(), qk = QL.lite ? .17 : low ? .6 : 1;
  for (let i = stat.length - 1; i >= 0; i--) { const m = stat[i]; if (!m.userData.pool || !LODS.has(m.geometry)) continue; stat.splice(i, 1); scene.remove(m);
    const key = m.geometry.uuid + m.material.uuid + !!m.instanceColor; let p = pools.get(key); if (!p) pools.set(key, p = { geo: m.geometry, mat: m.material, col: !!m.instanceColor, cap: 0 }); p.cap += m.count;
    const A = m.instanceMatrix.array, n = m.count, B = new Float32Array(n * 4); for (let k = 0; k < n; k++) { const o = k * 16, r = Math.sqrt(Math.max(A[o] ** 2 + A[o + 1] ** 2 + A[o + 2] ** 2, A[o + 4] ** 2 + A[o + 5] ** 2 + A[o + 6] ** 2, A[o + 8] ** 2 + A[o + 9] ** 2 + A[o + 10] ** 2)); B.set([A[o + 12], A[o + 13], A[o + 14], r], k * 4); }
    m.computeBoundingSphere(); src.push({ p, A, B, n, C: m.instanceColor?.array, s: m.boundingSphere, far: m.userData.far || 0 }); }
  for (const p of pools.values()) { const L = [[p.geo, 0], ...LODS.get(p.geo)]; p.L = L.map(([g, k], l) => { const m = new THREE.InstancedMesh(g, p.mat, p.cap); if (p.col) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(p.cap * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage); } m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; const o = { m, k: k * qk, n: 0, ns: 0 }; let c = 0; m.onBeforeShadow = () => { c = m.count; m.count = o.ns; }; m.onAfterShadow = () => { m.count = c; }; scene.add(m); return o; }); }
  const all = [...pools.values()];
  // убрать валуны из круга: и с картинки, и из столкновений
  const clear = (x, z, w, cols) => { for (const c of src) { if (Math.hypot(c.s.center.x - x, c.s.center.z - z) > c.s.radius + w) continue; for (let k = 0; k < c.n; k++) { const b = k * 4, r = c.B[b + 3]; if (!r || Math.hypot(c.B[b] - x, c.B[b + 2] - z) > w + r * .8) continue; const q = cols.find(o => o.rock && !o.off && Math.abs(o.x - c.B[b]) < .01 && Math.abs(o.z - c.B[b + 2]) < .01); if (!q || q.h < .4) continue; q.off = true; c.A.fill(0, k * 16, k * 16 + 16); c.B[b + 3] = 0; } } };
  // два прохода: сначала камни, от которых бывает тень, потом остальные видимые
  const tick = (cam, fr) => { const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z; for (const p of all) for (const o of p.L) o.n = 0;
    for (let ps = 0; ps < 2; ps++) { for (const c of src) { const d0 = Math.hypot(c.s.center.x - cx, c.s.center.z - cz) - c.s.radius; if (d0 > (low ? (c.far * .6 || 150) * (QL.lite ? .7 : 1) : c.far || 270)) continue; const near = d0 < PAL; if (!ps && !near) continue; const vis = fr.intersectsSphere(c.s); if (ps && !vis) continue;
        const { A, B, C, p } = c; for (let k = 0; k < c.n; k++) { const b = k * 4, r = B[b + 3]; if (!r) continue; const dx = B[b] - cx, dy = B[b + 1] - cy, dz = B[b + 2] - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - r; if ((d < PAL) === !!ps) continue; sp.center.set(B[b], B[b + 1], B[b + 2]); sp.radius = r * 1.5; if ((ps || d > 42 + r * 2) && !fr.intersectsSphere(sp)) continue;
          let l = p.L.length - 1; while (l && d < p.L[l].k * r) l--; const o = p.L[l], M = o.m.instanceMatrix.array, u = o.n * 16, v = k * 16; for (let q = 0; q < 16; q++) M[u + q] = A[v + q]; if (C) { const K = o.m.instanceColor.array, e = o.n * 3, f = k * 3; K[e] = C[f]; K[e + 1] = C[f + 1]; K[e + 2] = C[f + 2]; } o.n++; } }
      if (!ps) for (const p of all) for (const o of p.L) o.ns = o.n; }
    for (const p of all) for (const { m, n } of p.L) { m.count = n; m.visible = n > 0; if (!n) continue; const a = m.instanceMatrix; a.clearUpdateRanges(); a.addUpdateRange(0, n * 16); a.needsUpdate = true; if (p.col) { const c = m.instanceColor; c.clearUpdateRanges(); c.addUpdateRange(0, n * 3); c.needsUpdate = true; } } };
  return { tick, clear };
}
