// Связь двух игроков без своего сервера. Находят друг друга через открытые MQTT-серверы (сообщения зашифрованы ключом из ссылки),
// потом соединяются напрямую по WebRTC. Если прямого пути нет, езда идёт через те же серверы, реже и с большей задержкой.
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const STUN = ['stun:stun.cloudflare.com:3478', 'stun:stun.sipnet.ru:3478', 'stun:stun.l.google.com:19302', 'stun:stun.nextcloud.com:443'];
const te = new TextEncoder(), td = new TextDecoder(), now = () => performance.now(), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
const pack = (h, head, body = new Uint8Array(0)) => { let n = head.length + body.length; const l = []; do { let b = n & 127; n >>= 7; if (n) b |= 128; l.push(b); } while (n); const o = new Uint8Array(1 + l.length + head.length + body.length); o[0] = h; o.set(l, 1); o.set(head, 1 + l.length); o.set(body, 1 + l.length + head.length); return o; };
// MQTT 3.1.1, только то, что нужно: войти, подписаться, послать без подтверждения
class Broker {
  constructor(url, room, me, got) { Object.assign(this, { url, room, me, got, ok: false, wait: 1500, dead: false }); this.open(); }
  open() {
    if (this.dead) return; let s; try { s = this.s = new WebSocket(this.url, 'mqtt'); } catch { return this.again(); } s.binaryType = 'arraybuffer'; let buf = new Uint8Array(0);
    const late = setTimeout(() => { if (!this.ok) s.close(); }, 12000);
    s.onopen = () => s.send(pack(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('rt' + this.me + Math.random().toString(36).slice(2, 8))]));
    s.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b;
      for (;;) { if (buf.length < 2) return; let n = 0, m = 1, i = 1, c; do { if (i >= buf.length) return; c = buf[i++]; n += (c & 127) * m; m *= 128; } while (c & 128 && i < 5); if (n > 70000) { s.close(); return; } if (buf.length < i + n) return; const h = buf[0], p = buf.subarray(i, i + n); buf = buf.slice(i + n);
        if (h >> 4 === 2) { if (p[1]) { s.close(); return; } this.ok = true; this.wait = 1500; clearTimeout(late); s.send(pack(0x82, [0, 1, ...str(this.room + '/+'), 0])); this.ping = setInterval(() => this.raw(new Uint8Array([0xc0, 0])), 20000); }
        else if (h >> 4 === 3) { const l = p[0] << 8 | p[1], from = td.decode(p.subarray(2, 2 + l)).slice(this.room.length + 1); if (from !== this.me) this.got(this, from, p.slice(2 + l + (h & 6 ? 2 : 0))); } } };
    s.onerror = () => { }; s.onclose = () => { clearTimeout(late); clearInterval(this.ping); this.ok = false; this.again(); };
  }
  again() { if (this.dead) return; setTimeout(() => this.open(), this.wait); this.wait = Math.min(30000, this.wait * 1.8); }
  raw(b) { if (this.s?.readyState === 1) this.s.send(b); }
  pub(b) { if (this.ok && this.s.bufferedAmount < 20000) this.raw(pack(0x30, str(this.room + '/' + this.me), b)); }
  close() { this.dead = true; this.s?.close(); }
}
// on: join(), leave(), busy(), msg(объект, возраст в мс), hello() -> что рассказать о себе
export async function connect({ code, me, on }) {
  const dig = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(s))), key = await crypto.subtle.importKey('raw', await dig('rasputitsa-key/' + code), 'AES-GCM', false, ['encrypt', 'decrypt']);
  const room = 'rasputitsa/' + [...(await dig('rasputitsa-room/' + code)).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
  const seal = async o => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(o)))), b = new Uint8Array(12 + c.length); b.set(iv); b.set(c, 12); return b; };
  const open = async b => JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))));
  const ses = Math.random().toString(36).slice(2, 10), N = { peer: null, rtt: 0, via: '', closed: false }; let seq = 0, heard = 0, pc = null, dcU = null, dcR = null, att = null, tries = 0, tTry = -1e9, lastS = 0, relayN = 0; const seen = new Set(), chan = new Map();
  // у каждого пути своя задержка: считаем её по эху и отсюда узнаём возраст пакета
  const C = c => chan.get(c) || chan.set(c, { off: 1e12, rtt: 0, a: 0, at: 0 }).get(c), stampOf = c => { const q = C(c); return { a: Math.round(now()), e: q.at ? [q.a, Math.round(now() - q.at)] : 0 }; };
  const age = (c, o) => { const q = C(c), t = now(), d = t - o.a; if (q.at && t - q.at > 4000) q.off = 1e12; q.off = Math.min(q.off + .15, d); q.a = o.a; q.at = t; if (o.e) { const r = t - o.e[0] - o.e[1]; if (r >= 0 && r < 5000) q.rtt = q.rtt ? q.rtt + (r - q.rtt) * (r < q.rtt ? .3 : .06) : r; } return clamp(d - q.off + q.rtt / 2, 0, 600); };
  const p2p = () => dcU?.readyState === 'open' && dcR?.readyState === 'open';
  const brokers = (globalThis.__brokers || BROKERS).map(u => new Broker(u, room, me, async (b, from, raw) => { let o; try { o = await open(raw); } catch { return; } if (!o || typeof o !== 'object' || N.closed) return; take(o, b, from); }));
  const cast = async (o, only) => { o.n = ses + '.' + ++seq; for (const b of only ? [only] : brokers) if (b.ok) b.pub(await seal({ ...o, ...stampOf(b) })); };
  function take(o, c, from) {
    if (o.t === 'hi') { if (o.p && o.p !== me && from !== N.peer) { if (!N.peer) on.busy?.(); return; } if (N.peer && from !== N.peer) return; }
    else if (from !== N.peer) return;
    let again = false; if (o.t === 'hi' && N.ses !== o.ses) { again = true; if (N.ses) drop(); N.ses = o.ses; tries = 0; tTry = -1e9; }
    const g = age(c, o); heard = now(); if (o.n) { if (seen.has(o.n)) return; seen.add(o.n); if (seen.size > 600) for (const k of seen) { seen.delete(k); if (seen.size < 300) break; } }
    if (o.t === 'hi') { N.peer = from; if (again) { hi(); on.join(o.me); } else on.info?.(o.me); return; }
    if (o.t === 'bye') { lose(); return; }
    if (o.t === 'sdp') { sdp(o); return; } on.msg(o, g);
  }
  const hi = () => cast({ t: 'hi', ses, p: N.peer, me: on.hello() });
  function drop() { const p = pc; pc = dcU = dcR = att = null; chan.delete('dc'); try { p?.close(); } catch { } }
  function lose() { drop(); if (!N.peer) return; N.peer = N.ses = null; on.leave(); }
  const wire = d => { d.onmessage = e => { let o; try { o = JSON.parse(e.data); } catch { return; } if (o && N.peer) take(o, 'dc', N.peer); }; };
  function peer() { drop(); const p = pc = new RTCPeerConnection({ iceServers: [{ urls: STUN }] }); p.onconnectionstatechange = () => { if (p === pc && (p.connectionState === 'failed' || p.connectionState === 'closed')) drop(); }; return p; }
  const gathered = p => new Promise(r => { if (p.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2200); p.addEventListener('icegatheringstatechange', () => { if (p.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  // звонит тот, у кого номер меньше
  async function call() { tTry = now(); tries++; try { const p = peer(), q = att = Math.random().toString(36).slice(2, 9); dcU = p.createDataChannel('u', { ordered: false, maxRetransmits: 0 }); dcR = p.createDataChannel('r'); wire(dcU); wire(dcR); await p.setLocalDescription(await p.createOffer()); await gathered(p); if (p === pc) cast({ t: 'sdp', k: 'offer', q, d: p.localDescription.sdp }); } catch (e) { console.warn('прямое соединение', e); drop(); } }
  async function sdp(o) { try { if (o.k === 'offer') { const p = peer(); att = o.q; p.ondatachannel = e => { if (p !== pc) return; if (e.channel.label === 'u') dcU = e.channel; else dcR = e.channel; wire(e.channel); }; await p.setRemoteDescription({ type: 'offer', sdp: o.d }); await p.setLocalDescription(await p.createAnswer()); await gathered(p); if (p === pc) cast({ t: 'sdp', k: 'answer', q: o.q, d: p.localDescription.sdp }); } else if (pc && o.q === att && pc.signalingState === 'have-local-offer') await pc.setRemoteDescription({ type: 'answer', sdp: o.d }); } catch (e) { console.warn('прямое соединение', e); drop(); } }
  let tHi = 0; const timer = setInterval(() => { const t = now(); if (N.peer && t - heard > 9000) lose(); if (t - tHi > (!N.peer ? 1400 : p2p() ? 9000 : 2500)) { tHi = t; hi(); } if (p2p()) { tries = 0; const m = JSON.stringify({ t: 'hb', ...stampOf('dc') }); if (t - lastS > 900) dcR.send(m); } else if (N.peer && me < N.peer && globalThis.RTCPeerConnection && !globalThis.__relay && t - tTry > (tries < 4 ? 11000 : 45000)) call(); }, 500);
  // самый быстрый из серверов, на которых мы недавно слышали друга
  const best = () => { let b = null, r = 1e9; for (const q of brokers) { const c = chan.get(q); if (q.ok && c?.at && now() - c.at < 8000 && c.rtt < r) { r = c.rtt; b = q; } } return b || brokers.find(q => q.ok); };
  Object.assign(N, {
    // положение машины: часто и без повторов
    state(o) { if (!N.peer) return; const t = now(); if (p2p()) { if (t - lastS < 30 || dcU.bufferedAmount > 8000) return; lastS = t; N.via = 'прямая связь'; N.rtt = C('dc').rtt; dcU.send(JSON.stringify({ ...o(), ...stampOf('dc') })); } else { if (t - lastS < 95) return; lastS = t; const b = N.b = relayN++ % 20 && N.b?.ok ? N.b : best(); if (!b) return; N.via = 'через сервер'; N.rtt = C(b).rtt; cast(o(), b); } },
    // события, которые нельзя потерять
    send(o) { if (!N.peer) return; if (p2p()) dcR.send(JSON.stringify({ ...o, ...stampOf('dc') })); else cast({ ...o }); },
    online: () => brokers.some(b => b.ok), p2p, hi,
    async close() { N.closed = true; clearInterval(timer); await cast({ t: 'bye' }); if (p2p()) dcR.send(JSON.stringify({ t: 'bye', ...stampOf('dc') })); setTimeout(() => { drop(); brokers.forEach(b => b.close()); }, 250); } });
  return N;
}
