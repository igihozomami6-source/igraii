// Мелкие детали самолёта: заклёпки и стыки листов, шасси, выхлоп, антенны, лючки, следы работы.
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/addons/utils/BufferGeometryUtils.js';
import { paint } from './world.js?v=15';
import { hook } from './sky.js?v=15';
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t, cl = (x, a, b) => Math.min(b, Math.max(a, x));
const merge = a => mergeGeometries(a.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; }));
const B = (w, h, d, x, y, z, c, rx = 0, ry = 0, rz = 0) => paint(new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)), c);
const X = (r, l, x, y, z, c, n = 20, r2 = r) => paint(new THREE.CylinderGeometry(r, r2, l, n).rotateZ(Math.PI / 2).translate(x, y, z), c);
// труба между двумя точками
const rod = (a, b, r, c, n = 12, r2 = r) => { const d = V(...b).sub(V(...a)), l = d.length(); return paint(new THREE.CylinderGeometry(r2, r, l, n).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.divideScalar(l))).translate(...a), c); };
const hose = (p, r, c, n = 16) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q))), n, r, 6), c);

// ---------- обшивка: стыки, ряды заклёпок и грязь считаются прямо в шейдере, поэтому вблизи остаются чёткими, а издали плавно гаснут
const FN = `
uniform sampler2D uNoise;varying vec3 vPl;varying vec3 vPn;float gH;float gD;
void seam(float d,float s){float w=fwidth(d)+1e-6;float k=clamp(1.-(abs(d)-.0011)/w,0.,1.)*min(1.,.0032/w+.10);gD=max(gD,k*s);gH-=k*s*.0016*step(w,.006);}
void row(float a,float d,float p){float w=max(fwidth(a),fwidth(d))+1e-6;if(w>.02||abs(d)>.02)return;vec2 q=vec2((fract(a/p)-.5)*p,d);float r=length(q);float v=1.-smoothstep(.0036,.0036+w*1.2,r);float f=1.-smoothstep(.006,.02,w);gH+=(1.-smoothstep(.0,.0046,r))*.0009*f;gD=max(gD,(smoothstep(.0024,.0040,r)*(1.-smoothstep(.0040,.0054+w,r))*.42+v*.10)*f);}
void joint(float a,float d,float p){seam(d,.85);row(a,d-.016,p);row(a,d+.016,p);}
float cell(float x,float s){return (fract(x/s+.5)-.5)*s;}
`, BODY = `
{gH=0.;gD=0.;vec3 p=vPl,n=normalize(vPn);float ax=abs(p.x);float g1=texture2D(uNoise,p.zy*vec2(.23,.9)+p.x*.11).r,g2=texture2D(uNoise,p.zx*2.1+p.y).g;
#ifdef DET_FUS
{float s=abs(n.y);float a=s>.72?p.x:p.y;{float d=cell(p.z+.44,1.44);joint(a,d,.036);float e=cell(p.z+.20,.48);row(a,e,.048);}
if(s<.80&&p.z>-5.2&&p.z<6.){joint(p.z,p.y+.42,.036);joint(p.z,p.y-.80,.036);row(p.z,p.y+.13,.048);}else if(s>=.80){joint(p.z,ax-.34,.036);row(p.z,p.x,.048);}
float low=smoothstep(-.35,-1.02,p.y);float mud=smoothstep(.46,.74,g1+low*.22)*low;gD=max(gD,mud*.20);gD=max(gD,low*smoothstep(.4,3.4,p.z)*.12*(.5+g2));
float st=texture2D(uNoise,vec2(p.z*3.1,p.y*.12)).g;gD=max(gD,smoothstep(.62,.90,st)*smoothstep(.35,.65,g1)*.05*smoothstep(.9,.2,p.y)*step(s,.8));
float so=smoothstep(.55,2.4,p.z)*smoothstep(5.5,2.8,p.z)*exp(-pow((p.y-.72)/.30,2.));gD=max(gD,so*.13*(.55+g1));}
float kp=smoothstep(.020,.036,dot(diffuseColor.rgb,vec3(.333)));gD*=kp;gH*=kp;
#else
if(ax>1.15&&p.y>1.0&&p.z>-1.2&&p.z<1.65&&(p.y>1.10||abs(ax-2.41)>.45)){float k=clamp((ax-2.9)/6.9,0.,1.);float f=(p.z+1.02-.22*k)/mix(2.5,1.28,k);if(abs(n.y)>.55&&ax<9.62){float r=cell(ax-1.35,.46);row(p.z,r,.040);joint(p.z,cell(ax-2.95,1.84),.034);joint(ax,(f-.16)*2.,.034);row(ax,(f-.34)*2.,.040);joint(ax,(f-.52)*2.,.034);row(ax,(f-.70)*2.,.034);}
gD=max(gD,smoothstep(.60,.80,g1)*.10);if(n.y<0.)gD=max(gD,exp(-pow((ax-2.41)/.42,2.))*smoothstep(-.6,.8,p.z)*.34*(.4+g1));if(n.y>0.&&ax<2.&&f<.6)gD=max(gD,.05+.08*g2);}
else if(abs(ax-2.41)<.62&&p.y<1.45&&p.z<2.3&&p.z>-2.7){float a=abs(n.y)>.72?p.x:p.y;joint(a,p.z+1.42,.030);joint(a,p.z+.70,.030);joint(a,p.z-.35,.034);row(a,p.z+2.06,.028);row(a,p.z-1.0,.034);if(p.y>.55&&p.z>-2.05){joint(p.z,p.y-.79,.030);if(n.y>.8)joint(p.z,ax-2.41,.030);}
float so=smoothstep(-1.75,-1.2,p.z)*smoothstep(1.5,-.6,p.z)*exp(-pow((p.y-.86-.05*(p.z+1.6))/.12,2.))*step(abs(n.y),.93);gD=max(gD,so*(.50+.38*g1));gD=max(gD,smoothstep(.62,.30,p.y)*.16*g1);}
else if(ax<.16&&p.y>1.35&&p.z>4.){float f=(p.z-4.55-(p.y-.8)*.6)/mix(2.55,1.35,(p.y-.8)/3.05);joint(p.z,cell(p.y-.3,.92),.036);row(p.z,cell(p.y,.46),.044);joint(p.y,(f-.17)*2.,.036);row(p.y,(f-.58)*2.,.036);}
else if(p.y>1.6&&p.z>5.&&ax>.2){row(p.z,cell(ax-.1,.38),.040);joint(p.z,ax-1.75,.034);joint(ax,p.z-5.62-.05*ax,.034);}
else if(ax<1.9&&abs(p.y)<.16&&abs(p.z)<.6){row(p.z,cell(p.x,.30),.036);}
else if(p.y<-.3&&ax>.55&&ax<1.6){joint(p.y,p.z+.86,.034);joint(p.y,p.z-1.12,.034);row(p.z,p.y+.74,.040);float low=smoothstep(-.55,-1.05,p.y);gD=max(gD,low*(.12+.25*g1)*smoothstep(-1.,.8,p.z));}
#endif
}`;
export function skinDetail(m, fus) {
  const h = m.userData.hook, key = (m.userData.key || '') + (fus ? 'detF' : 'detW');
  return hook(m, key, s => {
    if (h) h(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPl;varying vec3 vPn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl=position;vPn=normal;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', (fus ? '#define DET_FUS\n' : '') + FN + 'void main() {')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + BODY + '\ndiffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.16,.15,.14),gD);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=min(1.,roughnessFactor+gD*.35);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 gr=sign(dt)*(dFdx(gH)*r1+dFdy(gH)*r2);normal=normalize(abs(dt)*normal-gr*.8);}');
  });
}

// ---------- колёса и стойки
// покрышка с канавками, обод с окнами, тормоз; ось вдоль x
export function wheel(r, w, low) {
  const h = w / 2, ri = r * .56, P = [[ri, -h * .80], [ri + r * .05, -h * .92], [r * .78, -h], [r * .90, -h * .93], [r * .965, -h * .78]]; const gr = low ? [] : [-.52, -.18, .18, .52]; for (const g of gr) P.push([r * .995, h * (g - .075)], [r * .965, h * (g - .06)], [r * .965, h * (g + .06)], [r * .995, h * (g + .075)]); if (low) P.push([r, 0]); P.push([r * .965, h * .78], [r * .90, h * .93], [r * .78, h], [ri + r * .05, h * .92], [ri, h * .80]);
  const n = low ? 24 : 48, ty = paint(new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), n).rotateZ(-Math.PI / 2), '#17181b'), o = [ty];
  const rim = s => paint(new THREE.LatheGeometry([[r * .12, .62], [r * .20, .62], [r * .24, .40], [r * .42, .34], [r * .50, .52], [r * .56, .80], [r * .60, .84], [r * .60, .76]].map(([a, b]) => new THREE.Vector2(a, b * h * s)), n).rotateZ(-Math.PI / 2), '#b9bfc3'); o.push(rim(1), rim(-1), X(r * .13, w * .78, 0, 0, 0, '#5d646a', 14), X(r * .555, w * .30, 0, 0, 0, '#2a2d30', 20));
  if (!low) for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; o.push(X(r * .060, .006, s * h * .375, Math.cos(a) * r * .335, Math.sin(a) * r * .335, '#17191b', 12), X(r * .022, .012, s * h * .46, Math.cos(a + .39) * r * .45, Math.sin(a + .39) * r * .45, '#80878c', 6)); } o.push(X(r * .09, .012, s * h * .66, 0, 0, '#c9cfd2', 16), rod([s * h * .55, r * .47, 0], [s * h * .92, r * .50, 0], r * .014, '#d8b13a', 6), B(.004, r * .16, r * .05, s * h * .955, 0, r * .66, '#c8302a')); }
  return merge(o);
}
// основная стойка в осях узла: рычаг, амортизатор, тормоз, шланги, створка на стойке; s сторона
// Основная стойка и её обтекатель. Размеры сняты со справочной модели Л-410 и фото RA-67062:
// колесо уходит внутрь, к оси самолёта, и ложится плашмя в круглую нишу; створка откидывается наружу.
export const MG = { hx: 1.4725, hy: -.6175, wx: 1.83, wy: -1.19, z: .42, sx: .90, r: .41, x0: 1.12, x1: 1.66, z0: -.20, z1: .84 };
const LOW = [[.2, -1.03], [.45, -1.05], [.7, -1.055], [1.0, -1.045], [1.25, -1.0], [1.48, -.925], [1.59, -.875], [1.65, -.845], [1.69, -.80], [1.70, -.75]], TOP = [[1.695, -.70], [1.66, -.62], [1.60, -.565], [1.49, -.52], [1.25, -.50], [1.01, -.48], [.9, -.40]];
export const podLow = x => { let i = 0; while (i < LOW.length - 2 && LOW[i + 1][0] < x) i++; const a = LOW[i], b = LOW[i + 1]; return a[1] + (b[1] - a[1]) * cl((x - a[0]) / (b[0] - a[0]), 0, 1); };
export function pod(s) {
  const R = [[-.66, .70, .02], [-.65, .90, .30], [-.61, .955, .58], [-.52, .98, .82], [-.40, .995, .95], [-.28, 1, 1], [.30, 1, 1], [.92, 1, 1], [1.12, .985, .80], [1.30, .965, .52], [1.45, .93, .26], [1.56, .88, .05]], C = [...LOW, ...TOP]; if (s < 0) C.reverse(); const Q = []; for (let i = 0; i < R.length - 1; i++) { const m = i === 5 || i === 6 ? 2 : 5, a = R[Math.max(0, i - 1)], b = R[i], c = R[i + 1], d = R[Math.min(R.length - 1, i + 2)]; for (let k = 0; k < m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t, h = c[0] - b[0]; Q.push(b.map((v, j) => { if (!j) return b[0] + h * t; const ml = b[j] === 1 ? 0 : (c[j] - a[j]) / (c[0] - a[0] || 1) * h, mr = c[j] === 1 ? 0 : (d[j] - b[j]) / (d[0] - b[0]) * h; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * ml + (3 * t2 - 2 * t3) * c[j] + (t3 - t2) * mr; })); } } Q.push(R[R.length - 1]);
  const P = [], ix = [], n = C.length; for (const [z, w, t] of Q) for (const [x, y] of C) P.push(s * x * w, -.75 + (y + .75) * t, z); for (let i = 0; i < Q.length - 1; i++) for (let k = 0; k < n - 1; k++) { const q = i * n + k; ix.push(q, q + 1, q + n, q + 1, q + n + 1, q + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.toNonIndexed();
}
// лоскут по обшивке: x от a(z) до b(z), высота y(x, z), o отступ наружу; (ox, oy) начало координат
export function patch(a, b, z0, z1, y, o, c, ox = 0, oy = 0, m = 44, n = 8) { const P = [], ix = []; for (let i = 0; i <= m; i++) { const z = z0 + (z1 - z0) * i / m, A = a(z), D = b(z); for (let j = 0; j <= n; j++) { const x = A + (D - A) * j / n; P.push(x - ox, y(x, z) - o - oy, z); } } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return paint(g, c); }
const mirror = (g, s) => { if (s > 0) return g; g.scale(-1, 1, 1); for (const k in g.attributes) { const v = g.attributes[k].array; for (let i = 0; i < v.length; i += 9) for (let j = 0; j < 3; j++) { const a = v[i + j]; v[i + j] = v[i + 3 + j]; v[i + 3 + j] = a; } } return g; };
const well = z => { const d = z - MG.z; return Math.abs(d) < MG.r ? Math.sqrt(MG.r ** 2 - d * d) : 0; };
export function mainWell(s) { const y = x => podLow(x); return mirror(patch(z => well(z) ? Math.min(MG.sx - well(z), MG.x0 - .012) : MG.x0 - .012, () => MG.x1 + .004, MG.z0 - .012, MG.z1 + .012, y, .004, '#0b0c0e', 0, 0, 88, 12), s); }
// створка с вырезом под колесо, начало координат на петле
export function mainDoor(s, low) { const y = x => podLow(x), a = z => Math.max(MG.x0, well(z) ? MG.sx + well(z) + .004 : 0), hy = podLow(MG.x1), g = [mirror(patch(a, () => MG.x1, MG.z0, MG.z1, y, .010, '#c3c8cb', MG.x1, hy), s)]; if (!low) for (const z of [-.16, .02, .82]) g.push(rod([s * (a(z) + .02 - MG.x1), podLow(a(z)) - hy + .012, z], [s * -.03, .006, z], .010, '#8f969b', 6)); return merge(g); }
export function mainGear(s, low) {
  const { hx, hy, wx, wy, z } = MG, q = p => [(p[0] - hx) * s, p[1] - hy, p[2] - z], R = (a, b, ...o) => rod(q(a), q(b), ...o), X1 = (r, l, x, c, n) => X(r, l, (x - hx) * s, wy - hy, 0, c, n), G = '#b4babe', K = '#6c747a';
  const o = [R([1.52, -.63, -.18], [1.52, -.63, .80], .045, K), R([1.52, -.64, -.12], [1.585, -1.17, .36], .058, G, 18, .046), R([1.52, -.62, .70], [1.555, -.90, .56], .046, '#9aa1a6', 16), X1(.062, .13, 1.60, K, 18), X1(.034, .30, 1.72, '#8d9499', 12)], ch = [R([1.55, -.86, .58], [1.585, -1.13, .455], .028, '#eef2f4', 16)];
  if (!low) o.push(X1(.170, .024, 1.665, '#6a5a4e', 28), X1(.170, .024, 1.695, '#4e5357', 28), R([1.585, -1.17, .36], [1.585, -1.15, .47], .034, G, 12), R([1.56, -.92, .16], [1.56, -.80, .56], .016, '#caa53a', 8), hose([[1.50, -.66, -.10], [1.53, -.80, .02], [1.60, -1.02, .20], [1.63, -1.10, .32]].map(q), .010, '#1a1c1e'), hose([[1.50, -.66, -.02], [1.54, -.84, .12], [1.62, -1.04, .26], [1.64, -1.12, .36]].map(q), .007, '#2f3336'));
  return { dark: merge(o), chrome: merge(ch) };
}
// передняя стойка: цилиндр, шток, вилка, шлиц-шарнир, подкос, створки с рёбрами
export const NW = [-4.40, -3.22]; const belly = SEC => (x, z) => { const [, lo, hi, w, e] = SEC(z), h = (hi - lo) / 2; return (lo + hi) / 2 - h * (1 - Math.abs(x / w) ** e) ** (1 / e); };
export function noseDoor(s, low, SEC) { const y = belly(SEC), hy = y(.25, -3.8), g = [mirror(patch(() => .003, () => .25, NW[0], NW[1], y, .010, '#c3c8cb', .25, hy, 20, 4), s)]; if (!low) for (const z of [-4.2, -3.8, -3.4]) g.push(rod([s * -.23, y(.02, z) - hy + .012, z], [s * -.02, .008, z], .009, '#8f969b', 6)); return { g: merge(g), y: hy }; }
export function noseGear(low) {
  const G = '#b4babe', K = '#6c747a', o = [rod([0, .05, 0], [0, -.20, 0], .056, G, 18), rod([0, -.17, 0], [0, -.20, 0], .066, K, 18), rod([-.16, .02, 0], [.16, .02, 0], .032, K), B(.30, .050, .075, 0, -.305, 0, G), ...[-1, 1].flatMap(s => [rod([s * .135, -.30, 0], [s * .135, -.475, 0], .024, G, 12), X(.036, .035, s * .142, -.475, 0, K, 14)]), X(.018, .30, 0, -.475, 0, '#8d9499', 10), rod([0, .03, .42], [0, -.17, .05], .022, G)], ch = [rod([0, -.19, 0], [0, -.30, 0], .036, '#eef2f4', 18)];
  if (!low) o.push(rod([-.05, -.16, -.055], [0, -.225, -.17], .012, K, 8), rod([.05, -.16, -.055], [0, -.225, -.17], .012, K, 8), rod([-.05, -.31, -.055], [0, -.235, -.17], .012, K, 8), rod([.05, -.31, -.055], [0, -.235, -.17], .012, K, 8), X(.016, .05, 0, -.23, -.172, '#caa53a', 10), rod([-.13, -.06, .06], [.13, -.06, .06], .024, '#8d9499', 12), rod([-.17, -.06, .06], [-.13, -.06, .06], .012, '#eef2f4', 8), rod([.17, -.06, .06], [.13, -.06, .06], .012, '#eef2f4', 8), hose([[.04, .05, .05], [.075, -.08, .06], [.07, -.22, .07], [.14, -.33, .04], [.155, -.46, .02]], .007, '#1a1c1e'), B(.10, .055, .05, 0, -.10, -.085, '#2c3236'), paint(new THREE.TorusGeometry(.03, .007, 8, 16).translate(0, -.34, -.055), '#c8302a'));
  return { dark: merge(o), chrome: merge(ch) };
}

// ---------- неподвижные мелочи: h даёт полуширину борта HX(z,y), wing(x) сечение крыла
export function fittings({ HX, WS, SEC, low, wy }) {
  const o = [], dk = [], red = [], ch = [], white = '#e6eaec', top = z => SEC(z)[2], bot = z => SEC(z)[1];
  // выхлопные патрубки: изогнутая труба с открытым срезом, цвета побежалости
  for (const s of [-1, 1]) for (const q of [-1, 1]) { const nx = s * 2.41, C = new THREE.CatmullRomCurve3([V(nx + q * .30, .80, -2.02), V(nx + q * .44, .835, -1.93), V(nx + q * .545, .875, -1.79), V(nx + q * .60, .905, -1.60)]), n = low ? 8 : 18, m = low ? 12 : 22, tube = (r, col) => { const g = new THREE.TubeGeometry(C, n, 1, m), p = g.attributes.position, N = g.attributes.normal, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i <= n; i++) { const t = i / n, R = r * (1 + .10 * t), a = C.getPointAt(t); for (let j = 0; j <= m; j++) { const e = i * (m + 1) + j; p.setXYZ(e, a.x + N.getX(e) * R, a.y + N.getY(e) * R * 1.18, a.z + N.getZ(e) * R); k.set(col(t)); c.set([k.r, k.g, k.b], e * 3); } } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; const burn = t => new THREE.Color('#8d8780').lerp(new THREE.Color('#7a5a3c'), cl(t * 2, 0, 1)).lerp(new THREE.Color('#4a4a5c'), cl(t * 2 - 1, 0, 1)).lerp(new THREE.Color('#1c1a19'), cl(t * 6 - 5, 0, 1)); ch.push(tube(.095, burn)); const inn = tube(.086, t => t > .8 ? '#1a1614' : '#050505'), ix = inn.index.array; for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } dk.push(inn); const e = C.getPointAt(1), t = C.getTangentAt(1), Q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), t); ch.push(paint(new THREE.TorusGeometry(.1005, .0055, 6, m).scale(1, 1.17, 1).applyQuaternion(Q).translate(e.x, e.y, e.z), '#3a3532')); const f = C.getPointAt(.12), tf = C.getTangentAt(.12); ch.push(paint(new THREE.TorusGeometry(.104, .010, 6, m).scale(1, 1.16, 1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), tf)).translate(f.x, f.y, f.z), '#9da3a7')); }
  // антенны: стреловидные лезвия, шайба спутниковой навигации, проволочная антенна к килю
  const blade = (x, y, z, h, c, dn = 1, col = white) => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(c, 0); sh.lineTo(c * 1.18, h); sh.lineTo(c * .68, h); sh.closePath(); const g = new THREE.ExtrudeGeometry(sh, { depth: .010, bevelSize: .007, bevelThickness: .007, bevelSegments: 2 }); g.translate(-c / 2, 0, -.005).rotateY(-Math.PI / 2); if (dn < 0) g.rotateZ(Math.PI); o.push(paint(g.translate(x, y, z), col), B(.055, .008, c * 1.25, x, y + dn * .003, z, '#c9ced1')); };
  blade(0, top(2.62) - .01, 2.62, .27, .17); blade(0, top(3.55) - .01, 3.55, .19, .13); blade(0, bot(-1.9) + .012, -1.9, .20, .16, -1); blade(-.22, bot(3.2) + .03, 3.2, .16, .12, -1); blade(.0, bot(-3.0) + .012, -2.95, .12, .10, -1);
  o.push(paint(new THREE.CylinderGeometry(.055, .070, .022, 20).translate(.22, top(3.05) - .035, 3.05), '#f1f3f4'));
  if (!low) { const a = [0, 1.36, .15], b = [0, 3.86, 6.25]; dk.push(hose([a, [0, 2.48, 3.1], b], .0035, '#1b1d20', 24)); dk.push(rod([0, 1.30, .15], [0, 1.44, .15], .012, '#e6eaec', 8), rod([0, 2.45, 3.02], [0, 2.51, 3.18], .010, '#d9dcd8', 8)); }
  // приёмники воздушного давления, статика, сливные трубки, подъёмные узлы
  for (const s of [-1, 1]) { const y0 = -.12, x0 = HX(-3.35, y0); dk.push(rod([s * x0, y0, -3.33], [s * (x0 + .075), y0, -3.36], .013, '#b9c0c4', 8), rod([s * (x0 + .075), y0, -3.34], [s * (x0 + .075), y0, -3.62], .011, '#d2d8db', 10, .008)); for (const [z, y] of [[-4.75, -.02], [-4.75, -.10]]) dk.push(X(.018, .006, s * (HX(z, y) + .001), y, z, '#c9cfd2', 14), X(.005, .009, s * (HX(z, y) + .001), y, z, '#16181a', 8)); dk.push(X(.034, .008, s * (HX(4.6, -.10) + .001), -.10, 4.6, '#9aa1a6', 16)); }
  for (const [x, z] of [[.18, -1.2], [-.2, .2], [.1, 1.9]]) dk.push(rod([x, bot(z) + .02, z], [x * 1.05, bot(z) - .055, z + .035], .012, '#aeb5b9', 8, .010));
  // крыло: заправочные горловины, обтекатели навески закрылков, разрядники, стопорные узлы
  const up = (x, f) => { const w = WS(x); return [w.y + .087 * w.c * (w.t / .17) * (1 - ((f - .3) / .7) ** 2 * .9) - Math.sin(w.i) * (f - .3) * w.c, w.z + f * w.c]; }, dn = (x, f) => { const w = WS(x); return [w.y - .054 * w.c * (w.t / .17) * (1 - ((f - .3) / .7) ** 2 * .9) - Math.sin(w.i) * (f - .3) * w.c, w.z + f * w.c]; };
  for (const s of [-1, 1]) {
    for (const x of [3.6, 5.4]) { const [y, z] = up(s * x, .30); ch.push(paint(new THREE.CylinderGeometry(.062, .066, .010, 22).translate(s * x, y + .001, z), '#b9bfc3'), B(.075, .006, .014, s * x, y + .008, z, '#7b8288')); red.push(paint(new THREE.TorusGeometry(.082, .006, 5, 26).rotateX(Math.PI / 2).translate(s * x, y + .002, z), '#b3271b')); }
    for (const x of [1.55, 2.95, 4.35, 5.85]) { const [y, z] = dn(s * x, .74), P = [[-.42, .010], [-.30, .034], [-.05, .046], [.20, .036], [.42, .012]].map(([a, r]) => new THREE.Vector2(r, a)); o.push(paint(new THREE.LatheGeometry(P, low ? 8 : 14).rotateX(Math.PI / 2).scale(.8, 1.5, 1).translate(s * x, y - .015, z + .06), white)); }
    for (const x of [6.3, 7.1, 7.9, 8.7, 9.3]) { const w = WS(s * x); dk.push(rod([s * x, w.y - .05, w.z + w.c * .985], [s * x, w.y - .062, w.z + w.c + .12], .0035, '#26292c', 5)); } for (const x of [1.4, 2.2, 3.0]) dk.push(rod([s * x, 1.72 + x * .1228 - .01, 7.0 - x * .10], [s * x, 1.72 + x * .1228 - .02, 7.13 - x * .10], .0035, '#26292c', 5));
    { const [y, z] = dn(s * 7.2, .30); dk.push(paint(new THREE.TorusGeometry(.028, .007, 6, 14).rotateY(Math.PI / 2).translate(s * 7.2, y - .02, z), '#8d9499')); }
    // мотогондола: замки капота, сетка воздухозаборника, сливы, маслорадиатор
    const nx = s * 2.41; for (const q of [-1, 1]) for (const z of [-1.95, -1.65, -1.2, -.9, -.5, -.1]) ch.push(B(.010, .022, .055, nx + q * (z < -1.9 ? .385 : z < -.4 ? .425 : .425), .765, z, '#a7aeb2')); if (!low) { for (let i = -5; i <= 5; i++) dk.push(rod([nx + i * .038, .37 - Math.sqrt(Math.max(0, 1 - (i * .038 / .222) ** 2)) * .096, -2.41], [nx + i * .038, .37 + Math.sqrt(Math.max(0, 1 - (i * .038 / .222) ** 2)) * .096, -2.41], .0028, '#8a9196', 4)); for (const y of [-.05, 0, .05]) dk.push(rod([nx - Math.sqrt(1 - (y / .1) ** 2) * .22, .37 + y, -2.412], [nx + Math.sqrt(1 - (y / .1) ** 2) * .22, .37 + y, -2.412], .0028, '#8a9196', 4)); }
    dk.push(rod([nx + .05, .23, -1.1], [nx + .05, .15, -1.05], .011, '#aeb5b9', 8), rod([nx - .07, .25, -.95], [nx - .07, .17, -.90], .008, '#aeb5b9', 8)); ch.push(paint(new THREE.CylinderGeometry(.04, .044, .012, 18).rotateZ(-s * .9).translate(nx + s * .335, 1.045, -1.05), '#a7aeb2'));
  }
  // ниша передней стойки
  dk.push(patch(() => -.262, () => .262, NW[0] - .012, NW[1] + .012, belly(SEC), .004, '#0b0c0e'));
  // стёкла проблесковых маяков и огней
  red.push(paint(new THREE.CapsuleGeometry(.045, .05, 6, 16).translate(0, 4.02, 6.62), '#d0281c'), paint(new THREE.CapsuleGeometry(.050, .03, 6, 16).translate(0, bot(.6) - .02, .6), '#d0281c')); dk.push(paint(new THREE.CylinderGeometry(.055, .062, .03, 16).translate(0, 3.965, 6.62), '#30353a'), paint(new THREE.CylinderGeometry(.062, .056, .02, 16).translate(0, bot(.6) + .004, .6), '#30353a'));
  return { paint: merge(o), dark: merge(dk), red: merge(red), metal: merge(ch) };
}
// комель лопасти, тёмная накладка обогрева, задняя шайба кока; ось вдоль z
export function hub(low) { const o = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, q = g => g.rotateZ(a); o.push(q(paint(new THREE.CylinderGeometry(.040, .056, .13, low ? 10 : 18).translate(0, .225, -.02), '#9aa1a6')), q(paint(new THREE.TorusGeometry(.053, .010, 6, 16).rotateX(Math.PI / 2).translate(0, .185, -.02), '#5a6167'))); } o.push(paint(new THREE.CylinderGeometry(.205, .205, .018, 32).rotateX(Math.PI / 2).translate(0, 0, .125), '#8d9499')); if (!low) for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; o.push(paint(new THREE.SphereGeometry(.0055, 6, 5).translate(Math.cos(a) * .2005, Math.sin(a) * .2005, .085), '#6d757a')); } return merge(o); }
