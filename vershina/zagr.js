// Загрузка в процентах. Число и полоса идут даже тогда, когда браузер занят расчётами: движение отдано видеокарте заранее.
// Проценты считаются по времени: сколько длился каждый шаг в прошлый раз на этом же компьютере, а в первый раз по средним замерам.
(() => {
  const me = document.currentScript.dataset, key = me.key, def = me.ms.split(',').map(Number), $ = i => document.getElementById(i), bar = $(me.bar), box = bar.parentElement;
  const get = k => { try { return JSON.parse(localStorage.getItem(key + '.' + k)); } catch { return null; } }, id = [get('q') ?? get('low') ?? '-', get('map') ?? get('mi') ?? '-'].join('.');
  const old = (get('zt') || {})[id], T = def.map((v, i) => Math.min(9e4, Math.max(60, old?.[i] || v))), sum = T.reduce((a, b) => a + b, 0), end = []; T.reduce((a, b, i) => end[i] = a + b / sum * 100, 0); end[T.length - 1] = 99;
  const num = Object.assign(document.createElement('div'), { id: 'zp' }), roll = document.createElement('span'), win = document.createElement('b'); for (let i = 0; i <= 100; i++) roll.append(Object.assign(document.createElement('em'), { textContent: i + '%' })); win.append(roll); num.append(win); num.setAttribute('role', 'progressbar'); num.setAttribute('aria-label', 'Загрузка'); num.setAttribute('aria-valuemax', 100);
  document.head.append(Object.assign(document.createElement('style'), { textContent: `#zp{font:700 clamp(52px,9vw,96px)/1 Oswald,"Arial Narrow",Arial,sans-serif;font-variant-numeric:tabular-nums;color:var(--a,#ffb43a)}#zp b{display:block;height:1em;overflow:hidden;font-weight:inherit}#zp span{display:block;will-change:transform}#zp em{display:block;height:1em;line-height:1;font-style:normal}#${me.bar}{width:100%!important;transform-origin:0 0;transform:scaleX(.01);transition:none!important;will-change:transform}` }));
  box.before(num);
  let st = -1, p = 0, t0 = 0, plan = null, a1, a2, dead = false; const spent = [], now = () => performance.now();
  // сколько процентов видно в эту минуту
  const seen = () => { if (!plan) return p; const t = now() - t0; let v = plan[0][1]; for (const [at, n] of plan) { if (at > t) break; v = n; } return v; };
  const go = (to, ms, soft) => { p = seen(); const from = p; plan = [[0, from]]; const n = Math.max(0, Math.floor(to) - from), k = Math.max(1, Math.floor(n * .85)); /* к концу шага медленнее: если расчёт затянулся, число всё равно идёт */
    for (let i = 1; i <= n; i++) plan.push([i <= k || !soft ? ms * i / Math.max(1, soft ? k : n) : ms * (1 + ((i - k) / Math.max(1, n - k)) ** 1.6 * 2.5), from + i]);
    const len = Math.max(1, plan.at(-1)[0]), F = f => plan.map(([at, v]) => ({ offset: Math.min(1, at / len), transform: f(v), easing: 'steps(1,end)' })), L = plan.map(([at, v]) => ({ offset: Math.min(1, at / len), transform: `scaleX(${Math.max(.01, v / 100)})` })); if (plan.length < 2) { F.one = 1; }
    const O = { duration: len, fill: 'forwards' }, R = F(v => `translateY(${-v}em)`); if (R.length < 2) { R.push({ ...R[0], offset: 1 }); L.push({ ...L[0], offset: 1 }); }
    const b1 = roll.animate(R, O), b2 = bar.animate(L, O); a1?.cancel(); a2?.cancel(); a1 = b1; a2 = b2; t0 = now(); num.setAttribute('aria-valuenow', from); };
  let last = 0; const mark = () => { const t = now(); if (st >= 0) spent[st] = t - last; last = t; };
  window.Zagr = {
    get now() { return seen(); },
    // начался следующий шаг
    next() { if (dead) return; mark(); const was = st < 0 ? 0 : end[st]; if (++st >= T.length) return; if (seen() < was - 1) { p = seen(); plan = null; p = Math.max(p, Math.floor(was) - 1); } go(end[st], T[st], true); },
    // настоящая доля текущего шага: если дело идёт быстрее, чем в прошлый раз, догоняем
    part(f) { if (dead || st < 0) return; const s = st ? end[st - 1] : 0, v = Math.floor(s + (end[st] - s) * f); if (v <= seen()) return; plan = null; p = v; go(end[st], T[st] * (1 - f), true); },
    done() { if (dead) return; mark(); plan = null; p = 100; go(100, 1); dead = true; if (spent.length === T.length) { try { const all = get('zt') || {}; all[id] = spent.map((v, i) => Math.round(old?.[i] ? (old[i] + v) / 2 : v)); localStorage.setItem(key + '.zt', JSON.stringify(all)); } catch { /* память браузера закрыта */ } } },
    fail() { dead = true; num.hidden = true; num.style.display = 'none'; box.style.visibility = 'hidden'; }, back() { num.style.display = 'none'; }
  };
  Zagr.next();
})();
