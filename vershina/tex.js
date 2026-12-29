// Картинки трассы: качаются один раз, раскодируются в стороне от главного потока, копии текстур делят одну память.
// ?t=1 не меняется при выпуске новой версии, чтобы браузер не качал картинки заново. Поменяли саму картинку: поднять TV.
import * as THREE from './lib/three.module.js';
import { Q as QL } from './lite.js?v=65';
const TV = 1, IM = new Map(), DONE = new Map();
const once = (n, k) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = 'tex/' + n + '?t=' + TV + (k ? '&r=' + k : ''); });
export const img = n => { let p = IM.get(n); if (!p) IM.set(n, p = once(n).catch(() => new Promise(r => setTimeout(r, 700)).then(() => once(n, 1))).then(i => { DONE.set(n, new THREE.Source(i)); return i; })); return p; };
// текстура сразу; если картинка ещё в пути, появится позже
const flat = n => QL.lite && n.endsWith('_n.jpg'); // на низком качестве карты неровностей не качаем
export const tex = (n, srgb, rx = 1, ry = 1) => { if (flat(n)) { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; } const t = new THREE.Texture(), put = () => { t.source = DONE.get(n); t.needsUpdate = true; }; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = QL.lite ? 1 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (DONE.has(n)) put(); else img(n).then(put, () => {}); return t; };
export const load = (n, srgb) => flat(n) ? Promise.resolve(tex(n)) : img(n).then(() => tex(n, srgb));
