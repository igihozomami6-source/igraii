// Помощник: считает строки рельефа в отдельном потоке, чтобы трасса открывалась быстрее
import { setMap } from './terrain.js?v=66';
import { buildKili } from './kili_land.js?v=66';
Math.hypot = (a = 0, b = 0, c = 0, d = 0) => Math.sqrt(a * a + b * b + c * c + d * d); // как в lite.js, чтобы числа совпадали до бита
let slice = null; onmessage = e => { if (!slice) { setMap(e.data); postMessage('up'); slice = buildKili(true); postMessage('ready'); return; } const q = slice(...e.data); postMessage(q, [q.H.buffer, q.W.buffer]); };
