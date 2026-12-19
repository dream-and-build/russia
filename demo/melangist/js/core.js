/* Общая логика: хранение, остатки, размеры, поиск, подбор комплекта */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rub = n => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, '\u00a0') + '\u00a0₽';
const plural = (n, a, b, c) => { const x = n % 100, y = n % 10; return x > 10 && x < 20 ? c : y === 1 ? a : y > 1 && y < 5 ? b : c; };
const pl = (n, a, b, c) => `${n.toLocaleString('ru-RU')}\u00a0${plural(n, a, b, c)}`;
const today = () => new Date().toLocaleDateString('ru-RU');

const Store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('mel.' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('mel.' + k, JSON.stringify(v)); } catch { toast('В браузере закончилось место: данные не сохранились'); } },
  del(k) { localStorage.removeItem('mel.' + k); }
};

const ITEMS = DB.items, BY = new Map(ITEMS.map(p => [p.id, p]));
const CATS = DB.cats, TOP = ['spetsodezhda', 'obuv', 'zashchita_ruk', 'sredstva_zashchity'];
const catName = c => CATS[c] || CATS[c?.split('/')[0]] || 'Каталог';

/* ---------- остатки и цены: то, что загрузил владелец, важнее исходных ---------- */
let OV = Store.get('owner', { stock: {}, price: {}, sales: {}, stockDate: '', salesDate: '' });
const price = p => OV.price[p.id] ?? p.p;
const qty = (p, z) => OV.stock[z[3]] ?? z[2];
const offers = p => p.z.length ? p.z : [['', '', p.partial ? 0 : 20, 'x' + p.id]];
const total = p => offers(p).reduce((a, z) => a + qty(p, z), 0);
const photo = (p, i = 0) => p.i[i] ? 'img/p/' + p.i[i] : '';
const pic = (p, i = 0, c = '') => photo(p, i) ? `<img src="${photo(p, i)}" alt="${esc(p.n)}" loading="lazy" class="${c}">` : `<span class="nopic ${c}">${ZICON[p.t] || ''}<small>Фото появится позже</small></span>`;

/* Популярность. Пока владелец не загрузил продажи, порядок пробный */
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };
const demoPop = new Map();
{
  const z = {};
  for (const p of ITEMS) (z[p.t] ||= []).push(p.p);
  for (const k in z) z[k].sort((a, b) => a - b);
  for (const p of ITEMS) {
    const a = z[p.t], q = a.indexOf(p.p) / a.length;           // ближе к нижней середине цены – чаще берут
    const st = Math.min(1, offers(p).filter(o => o[2] > 0).length / 6);
    demoPop.set(p.id, (1 - Math.abs(q - .38)) * 60 + st * 30 + hash(p.id) * 12);
  }
}
const realSales = () => Object.keys(OV.sales).length > 0;
let popJob = '';                                          // пока нет настоящих продаж, у каждой профессии свой пробный порядок
const pop = p => realSales() ? (OV.sales[p.id] || 0) : demoPop.get(p.id) + (popJob ? hash(popJob + p.id) * 55 - (/^rasprod/.test(p.c) ? 90 : 0) : 0) + (Store.get('sold', {})[p.id] || 0) * 2;

/* ---------- размеры ---------- */
const LET = { XS: [42, 42], S: [44, 46], M: [48, 50], L: [52, 54], XL: [56, 58], XXL: [60, 62], '2XL': [60, 62], XXXL: [64, 66], '3XL': [64, 66], '4XL': [68, 70], '5XL': [72, 74] };
const GL = { S: 7, M: 8, L: 9, XL: 10, XXL: 11, '2XL': 11 };
const rng = (s, map) => {
  s = String(s || '').toUpperCase().replace(/М/g, 'M').replace(/Х/g, 'X').replace(/С/g, 'S').replace(',', '.').trim();
const l = s.match(/^(\d?X{0,4}[SML])(?![A-Z])/), m = l && map && map[l[1]]; if (m != null && m) return Array.isArray(m) ? m : [m, m];
  const n = (s.match(/\d+(\.\d)?/g) || []).map(Number); return n.length ? [n[0], n[1] ?? n[0]] : null;
};
/* подбирает нужный размер товара под человека: {z, fit:0 точно / 1 рядом, qty} или null */
function sizeFor(p, e) {
  const all = offers(p), isShoe = p.t === 'feet', glove = p.t === 'hands', cloth = ['top', 'legs', 'under', 'over', 'extra'].includes(p.t);
  const want = isShoe ? rng(e.shoe) : glove ? rng(e.glove, GL) : cloth ? rng(e.size, LET) : null;
  let best = null;
  for (const z of all) {
    const q = qty(p, z); let d = 0;
    if (want && z[0]) {
      const r = rng(z[0], glove ? GL : cloth ? LET : null);
      if (r) { const gap = r[0] > want[1] ? r[0] - want[1] : want[0] > r[1] ? want[0] - r[1] : 0; if (gap > (glove ? 1 : 0)) continue; d += gap; }
    }
    if (cloth && z[1] && e.height) {
      const h = rng(z[1]); if (h) { const m = (h[0] + h[1]) / 2, g = Math.abs(m - e.height); if (g > 12) continue; d += g / 20; }
    }
    const s = d + (q > 0 ? 0 : 5);
    if (!best || s < best.s) best = { z, s, qty: q, near: d >= .5 };
  }
  return best;
}
const sizeLabel = z => [/^\d{4,}$/.test(z[0]) ? 'код ' + z[0] : z[0], z[1] && 'рост ' + z[1]].filter(Boolean).join(', ') || 'без размера';
const noSize = z => !z[1] && (!z[0] || /^\d{4,}$/.test(z[0]));

/* ---------- зоны тела и профессии ---------- */
const ZONES = {
  head: 'Каска', hat: 'Шапка', eyes: 'Глаза и лицо', ears: 'Слух', breath: 'Дыхание',
  under: 'Под одежду', top: 'Куртка или костюм', legs: 'Брюки', over: 'Жилет', hands: 'Руки', feet: 'Обувь', extra: 'Для высоты'
};
const LEFT = ['head', 'hat', 'eyes', 'ears', 'breath', 'extra'], RIGHT = ['top', 'legs', 'under', 'over', 'hands', 'feet'];
const I = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ZICON = {
  head: I('<path d="M4 16a8 8 0 0 1 16 0M2.5 16h19v2.5h-19zM10 8.4V13M14 8.4V13"/>'), hat: I('<path d="M5 14a7 7 0 0 1 14 0M4 14h16v4H4z"/>'),
  eyes: I('<path d="M3 10h18M4 10v3a3.500 3.500 0 0 0 7 0v-1h2v1a3.500 3.500 0 0 0 7 0v-3"/>'), ears: I('<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="2"/><rect x="17" y="13" width="4" height="7" rx="2"/>'),
  breath: I('<path d="M6 9c4-3 8-3 12 0 1 6-2 9-6 10-4-1-7-4-6-10zM2 8l4 2M22 8l-4 2"/>'), top: I('<path d="M8 3 3 6v7h3v8h12v-8h3V6l-5-3-4 4zM12 7v14"/>'),
  legs: I('<path d="M6 3h12l1 18h-5l-2-11-2 11H5z"/>'), under: I('<path d="M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3c-1 3-7 3-8 0z"/>'), over: I('<path d="M8 3 6 8v13h12V8l-2-5-4 5zM6 14h12"/>'),
  hands: I('<path d="M7 21v-5l-3-4 2-1 2 2V5h2v6-8h2v8-7h2v7-5h2v9l-1 6z"/>'), feet: I('<path d="M7 3h6v9l7 4v4H6z M6 17h14"/>'), extra: I('<path d="M8 3l4 8 4-8M12 11v10M6 15h12"/>')
};
/* need – зоны, opt – по желанию; r – правила отбора по меткам товара */
const JOBS = {
  worker: { n: 'Разнорабочий', re: /рабоч|подсоб|грузч|такелаж|дворник|комплект/, need: ['head', 'top', 'legs', 'hands', 'feet'], opt: ['under', 'eyes', 'ears', 'breath', 'over'] },
  builder: { n: 'Строитель, монтажник', re: /монтаж|строит|бетон|каменщ|арматур|отделоч|кровел|маляр|плотник|высот/, need: ['head', 'top', 'legs', 'hands', 'feet', 'eyes'], opt: ['ears', 'breath', 'under', 'over', 'extra'], toe: 1 },
  welder: { n: 'Сварщик', re: /сварщ|сварк|газорез|резчик/, need: ['eyes', 'top', 'legs', 'hands', 'feet', 'breath'], opt: ['head', 'ears', 'under'], weld: 1 },
  mech: { n: 'Слесарь, механик', re: /слесар|механик|токар|фрезер|станоч|наладч|автослес|ремонт/, need: ['top', 'legs', 'hands', 'feet', 'eyes'], opt: ['head', 'ears', 'under', 'breath'], toe: 1 },
  electro: { n: 'Электрик', re: /электр|энергет|кипиа/, need: ['head', 'top', 'legs', 'hands', 'feet', 'eyes'], opt: ['under', 'ears', 'extra'] },
  miner: { n: 'Шахтёр, горняк', re: /шахт|горн|проходч|взрыв|забой|бурил/, need: ['head', 'top', 'legs', 'hands', 'feet', 'ears', 'breath'], opt: ['eyes', 'under'], toe: 1, mine: 1 },
  wood: { n: 'Лесоруб, вальщик', re: /лесор|вальщ|лесн|пил/, need: ['head', 'top', 'legs', 'hands', 'feet', 'ears', 'eyes'], opt: ['under', 'breath'], wood: 1 },
  road: { n: 'Дорожник', re: /дорож|асфальт|путеец|пути|путей|регулир/, need: ['head', 'top', 'legs', 'hands', 'feet'], opt: ['over', 'ears', 'eyes', 'breath', 'under'], signal: 1 },
  driver: { n: 'Водитель, машинист', re: /водит|машинист|тракторист|экскаватор|крановщ|погрузч|оператор/, need: ['top', 'legs', 'hands', 'feet'], opt: ['over', 'under', 'head', 'ears'] },
  store: { n: 'Кладовщик', re: /кладов|склад|упаков|сортиров/, need: ['top', 'legs', 'hands', 'feet'], opt: ['over', 'under', 'head'] },
  itr: { n: 'Инженер, мастер', re: /инженер|мастер|прораб|итр|начальн|директор|технолог|руковод|геодез/, need: ['head', 'top', 'legs', 'feet'], opt: ['under', 'over', 'eyes', 'hands', 'ears'] },
  guard: { n: 'Охранник', re: /охран|сторож|вахт/, need: ['top', 'legs', 'feet'], opt: ['under', 'hands', 'hat'], guard: 1 },
  med: { n: 'Медработник', re: /мед|врач|санитар|лаборант|фельдш/, need: ['top', 'legs', 'feet', 'hands'], opt: ['hat', 'breath', 'eyes'], med: 1, indoor: 1 },
  cook: { n: 'Повар', re: /повар|кухон|пекар|кондит/, need: ['top', 'legs', 'feet', 'hands'], opt: ['hat'], med: 1, chef: 1, indoor: 1 },
  clean: { n: 'Уборщик, сервис', re: /убор|клин|горнич|продав|техничк/, need: ['top', 'hands', 'feet'], opt: ['under', 'breath'], service: 1, indoor: 1 }
};
const jobOf = s => { s = String(s || '').toLowerCase(); const o = ['welder', 'electro', 'miner', 'wood', 'road', 'cook', 'med', 'guard', 'clean', 'driver', 'itr', 'store', 'mech', 'builder', 'worker']; if (JOBS[s]) return s; return o.find(k => JOBS[k].re.test(s)) || 'worker'; };

/* требования из свободного текста заявки */
const REQ = {
  height: ['Работа на высоте', /высот/], noise: ['Шум', /шум|слух/], dust: ['Пыль', /пыл|дыхан|респир/], wet: ['Сырость, дождь', /дожд|сыр|вод[ауы]|влаг|мокр/],
  chem: ['Кислоты, масла', /кислот|щ[её]лоч|хим|масл|нефт|кщс/], signal: ['Сигнальная одежда', /сигнал|светоотр|соп(?![а-яё])/], weld: ['Сварка', /сварк/], cut: ['Порезы', /порез|стекл|остр/], vibro: ['Вибрация', /вибр/], toe: ['Защитный подносок', /поднос|удар/]
};
const reqOf = s => { s = String(s || '').toLowerCase(); return Object.keys(REQ).filter(k => REQ[k][1].test(s)); };

/* какие зоны нужны человеку в этом сезоне */
function zonesFor(e, season) {
  const j = JOBS[e.job] || JOBS.worker, r = e.req || [], need = new Set(j.need), opt = new Set(j.opt);
  if (season === 'з' && !j.indoor) { need.add('hat'); opt.add('under'); }
  if (r.includes('height')) need.add('extra');
  if (r.includes('noise')) need.add('ears');
  if (r.includes('dust')) need.add('breath');
  if (r.includes('signal') && !j.signal) need.add('over');
  if (r.includes('cut') || r.includes('chem') || r.includes('vibro')) need.add('hands');
  need.forEach(z => opt.delete(z));
  return { need: [...need], opt: [...opt] };
}
const SPECIAL = ['weld', 'heat', 'med', 'chef', 'service', 'apron', 'hunt', 'guard', 'camo', 'rain', 'mine', 'wood', 'dispos'];
const SUIT = p => p.t === 'top' && (p.f.suit || p.f.full);

/* подходящие товары для зоны: сначала по строгим правилам, если пусто – мягче */
function choices(e, season, zone, o = {}) {
  const j = JOBS[e.job] || JOBS.worker, r = e.req || [], has = (p, t) => p.g.includes(t), winter = season === 'з' && !j.indoor;
  const weld = j.weld || r.includes('weld');
  const base = ITEMS.filter(p => p.t === zone && price(p) > 0);
  const warm = p => !!p.f.warm;
  const rules = [], mySex = p => !p.x || !e.sex || p.x === e.sex;
  if (zone === 'top' || zone === 'legs') {
    rules.push(p => winter ? warm(p) : !warm(p));
    if (weld) rules.unshift(p => has(p, 'weld'));
    else if (j.chef) rules.unshift(p => has(p, 'chef') || p.f.t === 'apron' || e.sex === 'ж' && has(p, 'med') && p.f.suit);
    else if (j.med) rules.unshift(p => has(p, 'med'));
    else if (j.service) rules.unshift(p => has(p, 'service') || has(p, 'med') && p.f.t === 'robe');
    else if (j.guard) rules.unshift(p => has(p, 'guard') || has(p, 'camo'));
    else if (j.mine) rules.unshift(p => has(p, 'mine') || has(p, 'work'));
    else if (j.wood) rules.unshift(p => has(p, 'wood') || has(p, 'hunt') || has(p, 'work'));
    else if (j.signal) rules.unshift(p => has(p, 'work') && (zone === 'legs' || has(p, 'signal')));
    else rules.unshift(p => has(p, 'work'));
    if (j.signal && zone === 'legs') rules.push(p => p.f.refl || has(p, 'signal'));
    rules.splice(1, 0, mySex);                                        // женской модели может не быть: тогда берём мужскую по размеру
    if (r.includes('wet')) rules.push(p => has(p, 'rain') || /влагозащ|водоотт|мембран/i.test(p.pp.join() + JSON.stringify(p.s)));
  } else if (zone === 'feet') {
    rules.push(mySex);
    if (j.med || j.indoor) rules.push(p => has(p, 'med') || p.f.t === 'shoe');
    else {
      rules.push(p => !has(p, 'med') && p.f.t !== 'clog', p => winter ? warm(p) : !warm(p));
      if (j.toe || j.wood || j.signal || weld) rules.push(p => !/сандал/i.test(p.n));
      if (weld) rules.push(p => has(p, 'weld') || has(p, 'toe'));
      if (j.toe || r.includes('toe')) rules.push(p => has(p, 'toe'));
      if (r.includes('wet') || r.includes('chem')) rules.push(p => has(p, 'wet'));
      else rules.push(p => !has(p, 'wet') && !has(p, 'hunt'));
    }
  } else if (zone === 'hands') {
    if (weld) rules.push(p => has(p, 'weld') || has(p, 'heat'));
    else if (j.med) rules.push(p => has(p, 'med'));
    else if (j.service) rules.push(p => has(p, 'house') || has(p, 'chem') || has(p, 'med'));
    else {
      rules.push(p => !has(p, 'med') && !has(p, 'weld') && !has(p, 'house'));
      if (e.job === 'electro') rules.push(p => has(p, 'electro') || has(p, 'mech'));
      if (r.includes('cut')) rules.push(p => has(p, 'cut')); else if (r.includes('vibro')) rules.push(p => has(p, 'vibro')); else if (r.includes('chem')) rules.push(p => has(p, 'chem')); else rules.push(p => has(p, 'mech') || warm(p));
    }
    rules.push(p => winter ? warm(p) : !warm(p));
  } else if (zone === 'eyes') rules.push(p => weld ? has(p, 'weld') && p.f.t === 'weld' : !has(p, 'weld'));
  else if (zone === 'head') { if (j.mine) rules.push(p => p.f.lamp); else rules.push(p => !p.f.lamp); }
  else if (zone === 'hat') { rules.push(p => j.med ? p.f.t === 'med' : p.f.t !== 'med'); if (winter && zonesFor(e, season).need.includes('head')) rules.push(p => p.f.t === 'bala' || /под каск/i.test(p.n)); }
  else if (zone === 'under') rules.push(mySex, p => winter ? p.f.t === 'under' : p.f.t === 'tee');
  const run = rs => { let list = base; for (const f of rs) { const n = list.filter(f); if (n.length) list = n; } return list.map(p => ({ p, s: sizeFor(p, e) })).filter(x => x.s); };
  let out = run(rules); if (!out.length) out = run(rules.filter(f => f !== mySex));
  if (o.stock) out = out.filter(x => x.s.qty > 0);
  return out;
}
const SORT = {
  cheap: (a, b) => price(a.p) - price(b.p), best: (a, b) => price(b.p) - price(a.p), pop: (a, b) => pop(b.p) - pop(a.p)
};
const MODES = {
  now: ['Из наличия', 'Можно забрать со склада'], cheap: ['Самый бюджетный', 'Самое недорогое, что подходит'],
  best: ['Самый лучший', 'Старшие модели в каждой позиции'], pop: ['Выбор клиентов', 'То, что берут чаще всего'],
  own: ['Свой вариант', 'Собрали или заказывали раньше']
};
const STYLES = ['cheap', 'best', 'pop'];
/* Галочка. «Из наличия» сочетается с остальными, прочие заменяют друг друга */
const tick = (k, on, sum, small, off) => `<button role="checkbox" aria-checked="${!!on}" data-do="mode" data-mode="${k}" class="${on ? 'on' : ''}" ${off ? 'disabled' : ''}><i class="cb" aria-hidden="true"></i><span>${MODES[k][0]}</span><b>${sum}</b><small>${small}</small></button>`;
/* новое состояние галочек после нажатия на k */
const flipTick = (m, st, k) => k === 'now' ? (st ? { m: STYLES.includes(m) ? m : '', st: false } : { m: STYLES.includes(m) ? m : '', st: true }) : k === 'own' ? { m: m === 'own' ? '' : 'own', st: false } : { m: m === k ? '' : k, st };
/* Свой вариант хранит товары и размеры. Если размеры человека изменились, вещи остаются те же, а размер берётся новый */
const refitTo = (fit, e) => { const f = {}; for (const [z, it] of Object.entries(fit || {})) { const p = BY.get(it.id), s = p && sizeFor(p, e); if (s) f[z] = { id: p.id, z: s.z[3] }; } return f; };
const sameFit = (a, b) => { const k = f => Object.entries(f || {}).map(([z, it]) => z + it.id).sort().join(); return k(a) === k(b); };
const ownOf = (e, s) => { const f = refitTo(e.own?.[s], e); return Object.keys(f).length ? f : null; };
function setFit(e, s, fit, m = '', st = false) {
  e.fit = { ...e.fit, [s]: fit }; e.m = { ...e.m, [s]: { m, st } };
  if (m === 'own') e.own = { ...e.own, [s]: fit };
}
/* подбирает заново теми же галочками, например когда изменили размер */
function refit(e, s) {
  const { m = '', st = false } = e.m?.[s] || {};
  if (m === 'own' || !m && !st) setFit(e, s, refitTo(e.fit?.[s], e), m, st); else setFit(e, s, dress(e, s, m || 'pop', { stock: st }), m, st);
}
/* собирает комплект: {top:{id,z},...} */
function dress(e, season, mode, o = {}) {
  popJob = e.job || '';
  const stock = mode === 'now' || o.stock, cmp = SORT[mode === 'now' ? 'pop' : mode], fit = {}, { need } = zonesFor(e, season);
  for (const z of need) {
    if (z === 'legs') continue;
    let c = choices(e, season, z, { stock }).sort(cmp); if (!c.length) continue;
    if (z === 'top') { const full = c.filter(x => x.p.f.t !== 'apron'); if (full.length) c = full; }
    if (mode !== 'now' && !stock) { const ok = c.filter(x => x.s.qty > 0); if (ok.length && mode === 'pop') c = ok; }
    if (z === 'top' && need.includes('legs')) {                       // костюм или куртка + брюки: считаем вместе
      const legs = choices(e, season, 'legs', { stock }).sort(cmp), l = legs[0];
      const sets = c.map(x => SUIT(x.p) || x.p.f.t === 'robe' ? { x, sum: price(x.p), rate: pop(x.p) } : l ? { x, l, sum: price(x.p) + price(l.p), rate: (pop(x.p) + pop(l.p)) / 2 } : null).filter(Boolean);
      if (!sets.length) { fit.top = pack(c[0]); continue; }
      sets.sort((a, b) => mode === 'cheap' ? a.sum - b.sum : mode === 'best' ? b.sum - a.sum : b.rate - a.rate);
      fit.top = pack(sets[0].x); if (sets[0].l) fit.legs = pack(sets[0].l);
    } else fit[z] = pack(c[0]);
  }
  popJob = '';
  return fit;
}
/* чего не нашлось на складе под размеры человека */
const lost = (e, season, f) => zonesFor(e, season).need.filter(z => !f[z] && !(z === 'legs' && f.top && (SUIT(BY.get(f.top.id)) || BY.get(f.top.id)?.f.t === 'robe')) && choices(e, season, z).length);
const pack = x => ({ id: x.p.id, z: x.s.z[3] });
const offer = it => { const p = BY.get(it.id); return p && { p, z: offers(p).find(z => String(z[3]) === String(it.z)) || offers(p)[0] }; };
const fitSum = f => Object.values(f || {}).reduce((a, it) => a + (BY.get(it.id) ? price(BY.get(it.id)) : 0), 0);
const fitReady = f => Object.values(f || {}).every(it => { const o = offer(it); return o && qty(o.p, o.z) > 0; });

/* данные для рисунка */
function look(e, fit, logo) {
  const parts = {};
  for (const [z, it] of Object.entries(fit || {})) {
    const p = BY.get(it.id); if (!p) continue;
    if (z === 'top' && !p.f.full) { parts.top = p.f; if (p.f.suit) parts.legs = { ...p.f, t: p.f.suit, c2: undefined }; }
    else if (z === 'top') { parts.top = p.f; parts.legs = { t: 'pants', c: p.f.c }; }
    else if (z === 'extra') parts.extra = 1;
    else if (z === 'under') { if (!fit.top && p.f.t === 'tee') parts.top = p.f; }
    else parts[z] = p.f;
  }
  return { sex: e?.sex, parts, logo };
}

/* ---------- поиск с опечатками ---------- */
const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]+/g, ' ').trim();
const SYN = { роба: 'костюм', ботинок: 'ботинки', берцы: 'берцем', крага: 'краги', варежки: 'рукавицы', шлем: 'каска', бушлат: 'куртка утепленная', ватник: 'куртка утепленная', респератор: 'респиратор', беруш: 'беруши', спецовка: 'костюм', бахилы: 'бахилы', комбез: 'комбинезон', штаны: 'брюки', кросовки: 'полуботинки', сапог: 'сапоги' };
const stem = w => w.length > 5 ? w.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ых|их|ый|ий|ой|ая|яя|ое|ее|ые|ие|ов|ев|ам|ям|ах|ях|ом|ем|ы|и|а|я|о|е|у|ю|ь)$/, '') : w.replace(/[ыиаяоеуюь]$/, '');
const lev = (a, b) => { if (Math.abs(a.length - b.length) > 2) return 9; let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
let IDX;
function search(q) {
  IDX ||= ITEMS.map(p => ({ p, n: norm(p.n).split(' ').map(stem), t: norm([p.n, p.a, catName(p.c), p.b, p.pp.join(' '), p.s.map(x => x[1]).join(' '), p.z.map(x => x[0] + ' ' + x[3]).join(' ')].join(' ')) }));
  const key = { 'q': 'й', 'w': 'ц', 'e': 'у', 'r': 'к', 't': 'е', 'y': 'н', 'u': 'г', 'i': 'ш', 'o': 'щ', 'p': 'з', '[': 'х', ']': 'ъ', 'a': 'ф', 's': 'ы', 'd': 'в', 'f': 'а', 'g': 'п', 'h': 'р', 'j': 'о', 'k': 'л', 'l': 'д', ';': 'ж', "'": 'э', 'z': 'я', 'x': 'ч', 'c': 'с', 'v': 'м', 'b': 'и', 'n': 'т', 'm': 'ь', ',': 'б', '.': 'ю' };
  const ak = q.toLowerCase().replace(/[^a-zа-я0-9]/g, ''), byArt = /\d/.test(q) && ak.length > 2 ? ITEMS.filter(p => String(p.a).toLowerCase().replace(/[^a-zа-я0-9]/g, '').startsWith(ak) || p.z.some(z => String(z[3]) === q.trim())) : [];
  if (byArt.length) return byArt;
  const run = (s, miss = 0) => {
    const ws = norm(s).split(' ').flatMap(w => (SYN[w] || w).split(' ')).filter(Boolean).map(stem); if (!ws.length) return [];
    return IDX.map(x => {
      let sc = 0, bad = 0;
      for (const w of ws) {
        if (x.n.some(y => y === w)) sc += 10; else if (x.n.some(y => y.startsWith(w))) sc += 8; else if (x.t.includes(w)) sc += 4;
        else if (w.length > 3 && x.n.some(y => lev(y, w) <= (w.length > 6 ? 2 : 1))) sc += 3; else if (++bad > miss) return null;
      }
      return { p: x.p, sc: sc - bad };
    }).filter(Boolean).sort((a, b) => b.sc - a.sc || (total(b.p) > 0) - (total(a.p) > 0) || pop(b.p) - pop(a.p)).map(x => x.p);
  };
  const a = run(q); if (a.length) return a;
  const b = norm(q).split(' ').length > 1 && /[а-я]/i.test(q) ? run(q, 1) : []; if (b.length) return b;
  return /[a-z]/i.test(q) ? run(q.toLowerCase().replace(/[a-z[\];',.]/g, c => key[c] || c)) : [];
}

/* ---------- корзина ---------- */
let CART = Store.get('cart', []);
const saveCart = () => { Store.set('cart', CART); drawBadges(); };
function addCart(id, z, n = 1, who = '') {
  const x = CART.find(c => c.id === id && String(c.z) === String(z));
  if (x) { x.n += n; if (who && !x.who.includes(who)) x.who.push(who); } else CART.push({ id, z, n, who: who ? [who] : [] });
}
const cartSum = () => CART.reduce((a, c) => a + (BY.get(c.id) ? price(BY.get(c.id)) : 0) * c.n, 0);
let FAV = Store.get('fav', []);
function drawBadges() {
  const n = CART.reduce((a, c) => a + c.n, 0);
  $$('[data-badge=cart]').forEach(b => { b.textContent = n > 999 ? '999+' : n || ''; b.hidden = !n; });
  $$('[data-badge=fav]').forEach(b => { b.textContent = FAV.length || ''; b.hidden = !FAV.length; });
}
let tt;
function toast(s, act) {
  const t = $('#toast'), fn = typeof act?.[1] === 'function'; t.innerHTML = `<span>${esc(s)}</span>${act ? fn ? `<button>${esc(act[0])}</button>` : `<a href="${act[1]}">${esc(act[0])}</a>` : ''}`; t.classList.add('on');
  if (fn) $('button', t).onclick = () => { t.classList.remove('on'); act[1](); };
  clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200);
}
