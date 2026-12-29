// Помощник: считает строки рельефа в отдельном потоке, чтобы трасса открывалась быстрее
import { setMap } from './terrain.js?v=63';
import { buildKili } from './kili_land.js?v=63';
let slice = null; onmessage = e => { if (!slice) { setMap(e.data); postMessage('up'); slice = buildKili(true); postMessage('ready'); return; } const q = slice(...e.data); postMessage(q, [q.H.buffer, q.W.buffer]); };
