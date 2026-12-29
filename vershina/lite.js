// Качество картинки: 0 низкое, 1 среднее, 2 максимальное. Низкое сделано для слабых рабочих компьютеров:
// простой свет без теней, отражений и карт неровностей, картинка рисуется сразу на экран, цвет земли считается один раз.
import * as THREE from './lib/three.module.js';
// обычный Math.hypot на каждый вызов заводит в памяти временный массив: сотни тысяч за секунду, и браузер останавливает игру, чтобы их убрать
Math.hypot = (a = 0, b = 0, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d);
const read = k => { try { return JSON.parse(localStorage.getItem('rasputitsa.' + k)); } catch { return null; } };
const touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(pointer:fine)').matches;
// видеокарты нет или ускорение в браузере выключено: рисует процессор
export const SOFT = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return false; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n); } catch { return false; } })();
const saved = read('q'), was = read('low'); export const NAMES = ['Низкое', 'Среднее', 'Максимальное'];
export const Q = { level: [0, 1, 2].includes(saved) ? saved : SOFT ? 0 : typeof was === 'boolean' ? was ? 1 : 2 : touch ? 1 : 2, touch }; Q.low = Q.level < 2; Q.lite = Q.level === 0;
export const PIX = Q.lite ? SOFT ? 1.5e5 : 6e5 : Q.low ? 1.3e6 : 3.2e6;
if (Q.lite) { const C = THREE.ShaderChunk;
  C.lights_physical_fragment = 'PhysicalMaterial material;material.diffuseColor=diffuseColor.rgb*(1.-.35*metalnessFactor);material.roughness=roughnessFactor;material.specularColor=vec3(.04);material.specularF90=1.;\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat=clearcoat;\n#endif\n';
  C.lights_physical_pars_fragment = `struct PhysicalMaterial{vec3 diffuseColor;float roughness;vec3 specularColor;float specularF90;float clearcoat;};
void RE_Direct_L(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){r.directDiffuse+=saturate(dot(n,l.direction))*l.color*RECIPROCAL_PI*m.diffuseColor;
#ifdef USE_CLEARCOAT
float h=saturate(dot(n,normalize(l.direction+v)));h*=h;h*=h;h*=h;h*=h;h*=h;r.directSpecular+=l.color*h*.12;
#endif
}
void RE_Ind_L(const in vec3 irr,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 cn,const in PhysicalMaterial m,inout ReflectedLight r){r.indirectDiffuse+=irr*1.25*RECIPROCAL_PI*m.diffuseColor;
#ifdef USE_CLEARCOAT
float f=1.-saturate(dot(n,v));r.indirectSpecular+=irr*(.03+.22*f*f*f);
#endif
}
#define RE_Direct RE_Direct_L
#define RE_IndirectDiffuse RE_Ind_L
`;
  { const S = THREE.ShaderLib.physical; S.fragmentShader = S.fragmentShader.replace(/float dotNVcc[\s\S]*?\* material\.clearcoat;/, ''); }
  C.clearcoat_normal_fragment_begin = '#ifdef USE_CLEARCOAT\nvec3 clearcoatNormal=normal;\n#endif'; C.clearcoat_normal_fragment_maps = '';
  // цвет: то же, что в post.js, только без отдельного прохода
  C.tonemapping_fragment = ''; C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping(vec3 v){v=max(v,0.)*toneMappingExposure;v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.432951)+.238081;v=pow(clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.),vec3(1./2.2));return mix(v,v*v*(3.-2.*v),.32);}`);
  THREE.ShaderMaterial.prototype.onBeforeCompile = function (s) { if (this.toneMapped === false) return; const f = s.fragmentShader, i = f.lastIndexOf('}'); s.fragmentShader = f.slice(0, i) + `\n#ifdef TONE_MAPPING\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb)${this.blending === THREE.AdditiveBlending ? '*.7' : ''};\n#endif\n}`; };
}
const TM = '\n#ifdef TONE_MAPPING\ngl_FragColor.rgb=toneMapping(gl_FragColor.rgb);\n#endif\n';
// зовёт world.js после того, как поменяет туман
export const chunks = () => { if (Q.lite && !THREE.ShaderChunk.fog_fragment.includes('TONE_MAPPING')) THREE.ShaderChunk.fog_fragment += TM; };
// лишнее у готовых материалов: карты неровностей и тени
const SLOTS = ['normalMap', 'roughnessMap', 'metalnessMap', 'bumpMap', 'aoMap', 'clearcoatNormalMap', 'clearcoatRoughnessMap']; const done = new WeakSet();
// мелкие, но очень подробные сетки (колёса, груз, балюстрады): близкие точки сливаются, пустые треугольники выпадают
const slim = new WeakMap(); function thin(g, cell) { if (slim.has(g)) return slim.get(g); const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, map = new Map(), id = new Int32Array(p.count), sum = []; let out = g;
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) / cell) + ',' + Math.round(p.getY(i) / cell) + ',' + Math.round(p.getZ(i) / cell); let j = map.get(k); if (j === undefined) { map.set(k, j = sum.length); sum.push([0, 0, 0, 0]); } id[i] = j; const q = sum[j]; q[0] += p.getX(i); q[1] += p.getY(i); q[2] += p.getZ(i); q[3]++; }
  const keep = [], seen = new Set(); for (let i = 0; i < n; i += 3) { const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2, A = id[a], B = id[b], C = id[c]; if (A === B || B === C || A === C) continue; const m = Math.min(A, B, C), k = m === A ? A + ',' + B + ',' + C : m === B ? B + ',' + C + ',' + A : C + ',' + A + ',' + B; if (seen.has(k)) continue; seen.add(k); keep.push(a, b, c); }
  if (keep.length < n * .75) { out = new THREE.BufferGeometry(); for (const [k, t] of Object.entries(g.attributes)) out.setAttribute(k, t); const q = p.clone(); for (let i = 0; i < p.count; i++) { const s = sum[id[i]]; q.setXYZ(i, s[0] / s[3], s[1] / s[3], s[2] / s[3]); } out.setAttribute('position', q); out.setIndex(keep); g.boundingSphere || g.computeBoundingSphere(); out.boundingSphere = g.boundingSphere.clone(); out.userData = g.userData; }
  slim.set(g, out); slim.set(out, out); return out; }
function lean(o) { const g = o.geometry; if (!g || Array.isArray(o.material) || g.isInstancedBufferGeometry || g.morphAttributes?.position || slim.has(g) && slim.get(g) === g) return; const n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (n < (o.isInstancedMesh ? 300 : 2500) || o.userData.lod || o.userData.pool) return; for (const a of Object.values(g.attributes)) if (a.isInstancedBufferAttribute || a.isInterleavedBufferAttribute) return; g.boundingSphere || g.computeBoundingSphere(); const r = g.boundingSphere.radius; if (r > .7) return; o.geometry = thin(g, r * (o.isInstancedMesh ? .16 : .085)); }
export function strip(root) { if (!Q.lite) return; root.traverse(o => { if (o.isMesh) lean(o); o.castShadow = o.receiveShadow = false; for (const m of Array.isArray(o.material) ? o.material : o.material ? [o.material] : []) { if (done.has(m)) continue; done.add(m); for (const k of SLOTS) if (m[k]) { m[k] = null; m.needsUpdate = true; } if (m.anisotropy) m.anisotropy = 0; if (m.sheen) m.sheen = 0; if (m.iridescence) m.iridescence = 0; if (m.transmission) m.transmission = 0; } }); }
// тень под машиной: мягкое пятно по земле
export function blob(T, heightAt) { const n = 6, g = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2), c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 8, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.62)'); gr.addColorStop(.6, 'rgba(0,0,0,.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })), base = g.attributes.position.array.slice(), p = g.attributes.position; m.frustumCulled = false; m.renderOrder = 2;
  m.follow = (car, yaw) => { const s = Math.sin(yaw), k = Math.cos(yaw), W = car.C.half[0] * 2 + .9, L = car.C.half[2] * 2 + .9, cz = car.C.cz || 0; let top = 0; for (let i = 0; i < p.count; i++) { const a = base[i * 3] * W, b = base[i * 3 + 2] * L + cz, X = car.p[0] + a * k + b * s, Z = car.p[2] - a * s + b * k, y = heightAt(T, X, Z); top = Math.max(top, y); p.setXYZ(i, X, y + .03, Z); } p.needsUpdate = true; m.material.opacity = Math.max(0, 1 - Math.max(0, car.p[1] - top - 1.2) * .5); }; return m; }
// цвет всей земли снимаем сверху настоящим шейдером один раз; в прозрачности лежит номер фактуры
export function bake(renderer, meshes, mat, half, px) { const rt = new THREE.WebGLRenderTarget(px, px, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: true }), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-half, half, half, -half, 1, 20000); rt.texture.anisotropy = SOFT ? 1 : 4; cam.position.set(0, 9000, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); const back = meshes.map(m => [m.parent, m.material]); for (const m of meshes) { m.material = mat; m.visible = true; sc.add(m); } const old = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(old); meshes.forEach((m, i) => { m.material = back[i][1]; back[i][0].add(m); }); mat.dispose(); return rt.texture; }
