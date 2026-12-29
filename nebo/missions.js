// Погода и рейсы. wd: откуда дует ветер (градусы), ws и gust в м/с, vis в метрах, ksc: коэффициент сцепления.
const day = { sun: [38, 0], sunC: [3.3, 3.05, 2.7], zen: [.085, .21, .52], hor: [.52, .66, .82], glow: [.5, .45, .32], amb: [.62, .72, .88], night: 0, exp: 1.25, env: 1 };
const gold = { sun: [9, 0], sunC: [3.4, 2.15, 1.15], zen: [.10, .19, .42], hor: [.78, .62, .50], glow: [1.5, .75, .28], amb: [.50, .52, .62], night: .04, exp: 1.5, env: 1.15 };
const grey = { sun: [24, 0], sunC: [.75, .77, .8], zen: [.34, .39, .46], hor: [.52, .57, .63], glow: [.06, .06, .06], amb: [.62, .68, .76], night: .05, exp: 1.38, env: 1.1 };
const dusk = { sun: [-1.5, 0], sunC: [.55, .42, .45], zen: [.045, .075, .19], hor: [.34, .30, .37], glow: [.85, .36, .22], amb: [.22, .27, .42], night: .55, exp: 1.6, env: 1 };
const night = { sun: [32, 0], sunC: [.26, .33, .48], zen: [.013, .022, .052], hor: [.045, .064, .105], glow: [0, 0, 0], amb: [.085, .115, .19], night: 1, exp: 1.75, env: 1.15, moon: 1 };
export const LIGHT = { day, gold, grey, dusk, night };
export const WX = {
  clear: { name: 'Ясно', cl: [1500, 1900, .22, .005], vis: 45000, temp: 14, ws: 3, gust: .5, turb: .25, mu: .75 },
  summer: { name: 'Кучевые облака, лёгкая болтанка', cl: [900, 1350, .33, .008], vis: 38000, temp: 16, ws: 6, gust: 2, turb: .9, mu: .75 },
  frost: { name: 'Мороз, ясно', cl: [1700, 1900, .18, .003], vis: 40000, temp: -24, ws: 3, gust: 0, turb: .15, mu: .42, snow: 1, rwSnow: .22, ice: 1 },
  fog: { name: 'Низкая облачность, дождь и туман', cl: [150, 620, 1, .012], vis: 3200, temp: 4, ws: 5, gust: 2, turb: .6, mu: .5, wet: 1, rain: .7 },
  snowfall: { name: 'Снегопад, облачность 220 м', cl: [240, 700, 1, .012], vis: 4200, temp: -7, ws: 6, gust: 2, turb: .6, mu: .35, snow: 1, rwSnow: .5, ice: 1, precip: .75 },
  storm: { name: 'Метель, сильный боковой ветер', cl: [330, 850, 1, .012], vis: 3600, temp: -13, ws: 13, gust: 5, turb: 1.7, mu: .3, snow: 1, rwSnow: .55, ice: 1, precip: 1, drift: 1 } };
// wx и свет отдельно для вылета и прибытия; wd считается от курса полосы: cw доля боковой составляющей
export const MISSIONS = [
  { id: 'pax', from: 'vas', to: 'nnm', fd: 1, td: 1, kind: 'pax', n: 17, title: 'Семнадцать домой', sub: 'Пассажиры', dist: 670, m: 6350, a: { wx: 'summer', l: 'day', sa: 160, cw: 25 }, b: { wx: 'summer', l: 'gold', sa: 250, cw: -30 }, off: 22,
    brief: 'Вахта летит из Васьково домой в Нарьян-Мар. Лето, кучевые облака, немного болтает. Хороший рейс, чтобы почувствовать самолёт.' },
  { id: 'child', from: 'nnm', to: 'vas', fd: -1, td: -1, kind: 'med', n: 3, title: 'Срочный санрейс', sub: 'Больной ребёнок', dist: 670, m: 5500, a: { wx: 'snowfall', l: 'dusk', sa: 215, cw: 20 }, b: { wx: 'snowfall', l: 'night', sa: 200, cw: -35 }, off: -20,
    brief: 'На борту ребёнок, мама и врач. В Васьково ждёт реанимация. Ведите мягко: крен до 25°, без рывков, касание помягче. Идёт снег, в облаках обледенение.' },
  { id: 'cargo', from: 'vas', to: 'nz', fd: 1, td: 1, kind: 'cargo', n: 1450, title: 'Груз на Новую Землю', sub: 'Груз 1450 кг', dist: 940, m: 6600, a: { wx: 'frost', l: 'gold', sa: 190, cw: 10 }, b: { wx: 'storm', l: 'dusk', sa: 185, cw: 68 }, off: 18,
    brief: 'Почта, лекарства и запчасти для Рогачёво. На Новой Земле метель и сильный боковой ветер. Самолёт полный, полоса скользкая.' },
  { id: 'mmk', from: 'vas', to: 'mmk', fd: -1, td: 1, kind: 'pax', n: 15, title: 'Мурманск в тумане', sub: 'Пассажиры', dist: 590, m: 6250, a: { wx: 'summer', l: 'grey', sa: 140, cw: 20 }, b: { wx: 'fog', l: 'grey', sa: 170, cw: 25 }, off: -18,
    brief: 'В Мурмашах облака на 150 метрах, дождь и туман, вокруг сопки. Полосу увидите в последний момент: держите стрелки ИЛС в центре.' },
  { id: 'nzmed', from: 'nz', to: 'vas', fd: -1, td: 1, kind: 'med', n: 3, title: 'Ночь над Арктикой', sub: 'Больной ребёнок', dist: 940, m: 5700, top: 540, a: { wx: 'storm', l: 'night', sa: 160, cw: -45, cl: [170, 400, 1, .012] }, b: { wx: 'frost', l: 'night', sa: 160, cw: 15 }, off: 20, aur: 1,
    brief: 'Полярная ночь, метель на вылете, на борту ребёнок. Набирайте высоту и включите противообледенительную систему. Над облаками ждёт сияние.' },
  { id: 'nnmcargo', from: 'mmk', to: 'nnm', fd: 1, td: -1, kind: 'cargo', n: 1300, title: 'Морозная почта', sub: 'Груз 1300 кг', dist: 860, m: 6500, a: { wx: 'frost', l: 'dusk', sa: 150, cw: 20 }, b: { wx: 'frost', l: 'gold', sa: 205, cw: -25 }, off: -22,
    brief: 'Мороз, видимость до горизонта. Почта и оборудование из Мурманска. Полоса прикатана снегом, тормозите заранее.' } ];
export const KIND = { pax: 'Пассажиры', med: 'Больной ребёнок', cargo: 'Груз' };
export function weather(key, light, sa, cw, rwHdg) { const w = { ...WX[key] }, l = LIGHT[light], c = Math.min(75, Math.abs(cw)) * Math.sign(cw || 1); w.key = key; w.l = l; w.light = light; w.night = l.night; w.wd = (rwHdg + c + 360) % 360; w.sa = sa; w.cw = c; if (w.snow == null) w.snow = 0; return w; }
