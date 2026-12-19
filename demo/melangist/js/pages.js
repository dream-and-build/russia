/* Страницы магазина: главная, каталог, товар */
const PAGES = {}, view = () => $('#view');
const PHONE = '+7 (391) 249-90-61', TEL = 'tel:+73912499061';
const DEF = { id: 'guest', name: '', job: 'builder', sex: 'м', height: 176, size: '52-54', shoe: '43', glove: '10', req: [] };
const FEM = ['med', 'clean', 'cook'];
const opts = (a, v) => a.map(x => { const [k, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(t)}</option>`; }).join('');

const uniq = l => { const s = new Set(); return l.filter(p => { if (!p.v || p.v.length < 2) return true; const k = [...p.v].sort().join(); if (s.has(k)) return false; s.add(k); return true; }); };
const swatches = (p, big) => {
  const v = (p.v || []).map(id => BY.get(id)).filter(Boolean); if (v.length < 2) return '';
  return `<div class="sw${big ? ' lg' : ''}">${big ? '<span>Цвет</span>' : ''}${v.map(x => `<a href="#/p/${x.id}" style="--c:${x.f.c};--d:${x.f.c2 || x.f.c}" class="${x === p ? 'on' : ''}" title="${esc(x.n)}" aria-label="${esc(x.n)}"></a>`).join('')}</div>`;
};
const card = p => {
  const t = total(p), sale = p.o > price(p);
  return `<article class="card"><a class="im" href="#/p/${p.id}">${pic(p)}${p.i[1] ? pic(p, 1, 'alt') : ''}${sale ? `<span class="off">−${Math.round(100 - price(p) / p.o * 100)}%</span>` : ''}</a>
    <button class="fav ${FAV.includes(p.id) ? 'on' : ''}" data-fav="${p.id}" aria-label="В избранное">${I('<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>')}</button>
    <div class="price">${rub(price(p))}${sale ? `<s>${rub(p.o)}</s>` : ''}</div><a class="nm" href="#/p/${p.id}">${esc(p.n)}</a>${swatches(p)}
    <div class="ft"><span class="st ${t > 0 ? 'ok' : 'wait'}">${t > 0 ? 'В наличии' : 'Под заказ'}</span><a class="btn sm ghost" href="#/p/${p.id}">Выбрать</a></div></article>`;
};
const jobPerson = j => ({ ...DEF, job: j, ...(FEM.includes(j) ? { sex: 'ж', size: '48-50', height: 170, shoe: '38', glove: '8' } : {}) });
const crumbs = a => `<nav class="crumbs" aria-label="Путь">${a.map(([t, h], i) => h && i < a.length - 1 ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join('')}</nav>`;

/* ---------- главная ---------- */
PAGES[''] = () => {
  const jobs = ['builder', 'welder', 'mech', 'miner', 'road', 'wood', 'driver', 'med'];
  const cnt = c => ITEMS.filter(p => p.c.startsWith(c)).length, pics = ITEMS.filter(p => p.i.length);
  const cover = { spetsodezhda: p => p.t === 'top' && p.g.includes('work') && p.f.suit, obuv: p => p.t === 'feet' && p.f.t === 'boot', zashchita_ruk: p => p.t === 'hands', sredstva_zashchity: p => p.t === 'head' };
  const stock = uniq(pics.filter(p => p.t && total(p) > 3).sort((a, b) => pop(b) - pop(a))), mix = [];
  for (const z of ['top', 'feet', 'hands', 'eyes', 'legs', 'head', 'ears', 'breath', 'hat']) mix.push(...stock.filter(p => p.t === z).slice(0, 1));
  for (const p of stock) if (mix.length < 10 && !mix.includes(p)) mix.push(p);
  const rows = [['Сотрудник', 'Должность', 'Одежда', 'Обувь'], ['Егоров А.', 'Сварщик', '52-54', '43'], ['Лаптева И.', 'Кладовщик', '48-50', '38'], ['Юсупов Р.', 'Монтажник', '56-58', '44'], ['Котов Д.', 'Механик', '50', '42']];
  const names = { 4: 'РУСАЛ', 5: 'Росатом', 3: 'Роснефть', 2: 'РЖД', 12: 'Газпром', 11: 'Лукойл', 1: 'КраМЗ', 6: 'Востсибуголь', 7: 'Русгазбурение', 17: 'Титан-2' };
  const jf = (j, s, m) => { const e = jobPerson(j), f = dress(e, s, m); return { e, f, sum: fitSum(f) }; };
  view().innerHTML = `
  <section class="hero"><div class="htext"><h1>Оденем всех сотрудников по одному списку</h1>
    <p>Загрузите таблицу с людьми и размерами. Сайт подберёт каждому комплект на лето и зиму, покажет цену и соберёт расчёт для закупки.</p>
    <div class="row"><a class="btn big" href="#/company/import">Загрузить список</a><a class="btn big ghost" href="#/fit">Одеть одного человека</a></div>
    <dl class="facts"><div><dt>${ITEMS.length}</dt><dd>товаров с ценами</dd></div><div><dt>100</dt><dd>рабочих мест в своём цехе</dd></div><div><dt>от 5 дней</dt><dd>пошив на заказ</dd></div></dl></div>
    <div class="hstage" id="hero"></div></section>

  <section class="band"><div class="wrap"><h2>Закупка на весь штат без переписки по размерам</h2>
    <div class="flowg">
      <a href="#/company/import" class="fl"><div class="fv"><div class="sheet" aria-hidden="true">${rows.map((r, i) => `<div class="${i ? '' : 'h'}">${r.map(c => `<span>${c}</span>`).join('')}</div>`).join('')}</div></div><h3>Список из Excel или Word</h3><p>Колонки сайт узнаёт сам, а пропуски подсвечивает.</p></a>
      <a href="#/company" class="fl"><div class="fv trio">${['welder', 'store', 'builder'].map(j => { const x = jf(j, 'л', 'pop'); return Fig.draw(look(x.e, x.f)); }).join('')}</div><h3>Каждый одет по профессии</h3><p>Галочкой: самый бюджетный, самый лучший, выбор клиентов или только то, что есть на складе.</p></a>
      <a href="#/company/order" class="fl"><div class="fv"><div class="kpm" aria-hidden="true"><b>Расчёт на 24 человека</b>${[['Костюмы', 92], ['Ботинки', 66], ['Перчатки', 30], ['Каски', 18]].map(t => `<div><span>${t[0]}</span><i style="width:${t[1]}%"></i></div>`).join('')}</div></div><h3>Сводный заказ и КП</h3><p>Размеры сложены по позициям. Можно скачать в Excel или распечатать.</p></a>
    </div></div></section>

  <section class="band jobsb"><div class="wrap"><div class="hd"><h2>Комплект по профессии</h2><a href="#/fit">Все профессии</a></div>
    <div class="jobs">${jobs.map(j => { const x = jf(j, 'л', 'pop'), c = jf(j, 'л', 'cheap'), w = jf(j, 'з', 'cheap'); return `<a href="#/fit?job=${j}" class="job">${Fig.draw(look(x.e, x.f))}<b>${JOBS[j].n}</b><span>летом от ${rub(c.sum)}</span>${JOBS[j].indoor ? '' : `<span>зимой от ${rub(w.sum)}</span>`}</a>`; }).join('')}</div></div></section>

  <section class="band"><div class="wrap"><div class="hd"><h2>Каталог</h2><a href="#/catalog">Все товары</a></div>
    <div class="cats">${TOP.map(c => { const p = pics.find(cover[c]) || pics.find(p => p.c.startsWith(c)); return `<a href="#/catalog/${c}" class="cat"><div>${p ? pic(p) : ''}</div><b>${catName(c)}</b><span>${pl(cnt(c), 'товар', 'товара', 'товаров')}</span></a>`; }).join('')}</div>
    <div class="hd"><h2>Есть на складе</h2><a href="#/catalog?stock=1">Всё, что в наличии</a></div><div class="cards">${mix.slice(0, 10).map(card).join('')}</div></div></section>

  <section class="band logob"><div class="wrap two"><div><h2>Ваш логотип на куртке, каске и перчатках</h2><p>Загрузите знак компании и сразу посмотрите, как он ляжет на одежду. Картинку можно скачать и показать руководителю.</p><a class="btn big dark" href="#/logo">Примерить логотип</a></div><div class="lgd">${Fig.draw({ ...look(DEF, dress(DEF, 'л', 'pop')), logo: 'img/brand/mark.svg' })}</div></div></section>

  <section class="band"><div class="wrap two"><img class="rnd" src="img/brand/ceh.webp" alt="Швейный цех «Меланжист» в Красноярске" width="920" height="640"><div><h2>Шьём сами в Красноярске</h2><p>Свой цех на 100 рабочих мест. Отшиваем партии по вашим пожеланиям за 5–30 рабочих дней и наносим символику на одежду, головные уборы, перчатки и обувь.</p><a class="btn big ghost" href="#/about">О производстве</a></div></div></section>

  <section class="band cl"><div class="wrap"><h2>Наши клиенты</h2><div class="logos">${[4, 5, 3, 2, 12, 11, 1, 6, 7, 17].map(n => `<img src="img/brand/c${n}.webp" alt="${names[n]}" loading="lazy" width="300" height="135">`).join('')}</div></div></section>`;
  new Dresser($('#hero'), { e: { ...DEF }, compact: true, mode: 'pop' });
};

/* ---------- каталог ---------- */
const FS = { z: 'Что нужно', size: 'Размер', b: 'Бренд', col: 'Цвет', sex: 'Для кого', tag: 'Защита' };
const COLORS = [['Чёрный', /ч[её]рн/], ['Синий', /син|васил|голуб/], ['Серый', /сер/], ['Жёлтый', /ж[её]лт|салат|лимон/], ['Оранжевый', /оранж/], ['Красный', /красн|бордо|коралл/], ['Зелёный', /зел|хаки|олив|кмф|камуф/], ['Белый', /бел/], ['Бежевый, коричневый', /беж|корич/]];
const TAGS = { weld: 'Сварка', heat: 'Жар и искры', signal: 'Сигнальная', rain: 'От дождя', toe: 'Защитный подносок', chem: 'Химия, масла', cut: 'Порезы', vibro: 'Вибрация', electro: 'Электричество', as: 'Антистатика', wet: 'Не промокает' };
const colOf = p => { const t = ((p.s.find(x => x[0] === 'Цвет')?.[1] || '') + ' ' + p.n).toLowerCase(); return COLORS.filter(c => c[1].test(t)).map(c => c[0]); };
const facet = {
  z: p => [p.t ? ZONES[p.t] : 'Прочее'], size: p => [...new Set(offers(p).filter(z => z[0] && qty(p, z) > 0).map(z => z[0]))], b: p => p.b ? [p.b] : [],
  col: colOf, sex: p => [p.x === 'м' ? 'Мужчины' : p.x === 'ж' ? 'Женщины' : 'Всем'], tag: p => p.g.filter(t => TAGS[t]).map(t => TAGS[t])
};
let CF = {};
PAGES.catalog = (a, q) => {
  const cat = a.join('/'), query = q.get('q') || '', key = cat + '|' + query + '|' + (q.get('stock') || '');
  if (CF.key !== key) CF = { key, on: {}, stock: !!q.get('stock'), season: '', sort: query ? '' : 'pop', n: 24, min: '', max: '' };
  const base = query ? search(query) : ITEMS.filter(p => !cat || p.c.startsWith(cat));
  const subs = cat ? Object.keys(CATS).filter(c => c.startsWith(cat.split('/')[0] + '/') && ITEMS.some(p => p.c === c)) : TOP.concat(ITEMS.some(p => p.c.startsWith('rasprodazha_1')) ? ['rasprodazha_1'] : []);
  const pass = (p, skip) => (!CF.stock || total(p) > 0) && (!CF.season || p.e === CF.season) && (!CF.min || price(p) >= +CF.min) && (!CF.max || price(p) <= +CF.max) && Object.entries(CF.on).every(([k, s]) => k === skip || !s.length || facet[k](p).some(v => s.includes(v)));
  const t = query ? `Поиск: ${query}` : cat ? catName(cat) : 'Каталог';
  document.title = t;
  view().innerHTML = `<div class="wrap page">${crumbs([['Главная', '#/'], ['Каталог', '#/catalog'], ...a.map((_, i) => [catName(a.slice(0, i + 1).join('/')), '#/catalog/' + a.slice(0, i + 1).join('/')]), ...(query ? [['Поиск']] : [])])}
    <h1>${esc(t)}</h1>${query ? '' : `<div class="subs">${subs.map(c => `<a href="#/catalog/${c}" class="${c === cat ? 'on' : ''}">${esc(catName(c))}</a>`).join('')}</div>`}
    <div class="cg"><aside class="flt" id="flt"></aside><div><div class="tools"><span id="cnt"></span><button class="btn ghost sm fb" id="fbtn">Фильтры</button><label>Сначала <select id="sort">${opts([...(query ? [['', 'подходящие']] : []), ['pop', 'популярные'], ['cheap', 'дешёвые'], ['dear', 'дорогие'], ['stock', 'с большим остатком']], CF.sort)}</select></label></div><div class="chips" id="chips"></div><div class="cards" id="list"></div><div class="more" id="more"></div></div></div></div>`;
  const flt = $('#flt'), SO = { pop: (a, b) => (total(b) > 0) - (total(a) > 0) || pop(b) - pop(a), cheap: (a, b) => price(a) - price(b), dear: (a, b) => price(b) - price(a), stock: (a, b) => total(b) - total(a) };
  const draw = () => {
    let l = base.filter(p => pass(p)); if (SO[CF.sort]) l.sort(SO[CF.sort]); l = uniq(l);
    $('#cnt').textContent = pl(l.length, 'товар', 'товара', 'товаров');
    $('#list').innerHTML = l.slice(0, CF.n).map(card).join('') || `<div class="empty"><h2>Ничего не нашлось</h2><p>${query ? 'Попробуйте другое слово, например «перчатки» или «костюм сварщика».' : 'Уберите часть фильтров.'} Или позвоните: <a href="${TEL}">${PHONE}</a></p></div>`;
    $('#more').innerHTML = l.length > CF.n ? `<button class="btn ghost big">Показать ещё ${Math.min(24, l.length - CF.n)}</button>` : '';
    const ch = Object.entries(CF.on).flatMap(([k, s]) => s.map(v => [k, v])); if (CF.stock) ch.push(['stock', 'В наличии']); if (CF.season) ch.push(['season', CF.season === 'з' ? 'Зима' : 'Лето']);
    $('#chips').innerHTML = ch.map(([k, v]) => `<button data-k="${k}" data-v="${esc(v)}">${esc(v)} ×</button>`).join('') + (ch.length ? '<button class="rs" data-k="all">Сбросить всё</button>' : '');
    const first = !flt.innerHTML, open = new Set($$('details[open]', flt).map(d => d.dataset.k));
    flt.innerHTML = `<button class="mx" data-close aria-label="Закрыть фильтры">×</button><label class="tgl"><input type="checkbox" id="fs" ${CF.stock ? 'checked' : ''}><i></i>Только в наличии</label>
      <div class="seg">${[['', 'Всё'], ['л', 'Лето'], ['з', 'Зима']].map(([k, n]) => `<button data-s="${k}" class="${CF.season === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="pr2"><label>Цена от<input id="fmin" inputmode="numeric" value="${esc(CF.min)}"></label><label>до<input id="fmax" inputmode="numeric" value="${esc(CF.max)}"></label></div>` +
      Object.keys(FS).map(k => {
        const c = new Map(); base.filter(p => pass(p, k)).forEach(p => facet[k](p).forEach(v => c.set(v, (c.get(v) || 0) + 1)));
        const s = CF.on[k] || [], v = [...c].sort((a, b) => k === 'size' ? a[0].localeCompare(b[0], 'ru', { numeric: true }) : b[1] - a[1]).slice(0, 48); if (v.length < 2 && !s.length) return '';
        return `<details data-k="${k}" ${open.has(k) || s.length || first && ['size', 'z', 'tag'].includes(k) ? 'open' : ''}><summary>${FS[k]}</summary><div class="${k === 'size' ? 'szf' : 'chk'}">${v.map(([n, m]) => `<label class="${s.includes(n) ? 'on' : ''}"><input type="checkbox" data-k="${k}" value="${esc(n)}" ${s.includes(n) ? 'checked' : ''}><span>${esc(n)}</span>${k === 'size' ? '' : `<em>${m}</em>`}</label>`).join('')}</div></details>`;
      }).join('') + `<button class="btn big fshow" data-close>Показать ${pl(l.length, 'товар', 'товара', 'товаров')}</button>`;
  };
  draw();
  flt.onchange = e => {
    const i = e.target; if (i.id === 'fs') CF.stock = i.checked; else if (i.id === 'fmin') CF.min = i.value.replace(/\D/g, ''); else if (i.id === 'fmax') CF.max = i.value.replace(/\D/g, '');
    else if (i.dataset.k) { const s = CF.on[i.dataset.k] ||= []; i.checked ? s.push(i.value) : s.splice(s.indexOf(i.value), 1); } CF.n = 24; draw();
  };
  flt.onclick = e => { const b = e.target.closest('[data-s]'); if (b) { CF.season = b.dataset.s; CF.n = 24; draw(); } if (e.target.closest('[data-close]')) flt.classList.remove('open'); };
  $('#fbtn').onclick = () => flt.classList.add('open'); $('#sort').onchange = e => { CF.sort = e.target.value; draw(); };
  $('#more').onclick = e => { if (e.target.closest('button')) { CF.n += 24; draw(); } };
  $('#chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; const { k, v } = b.dataset; if (k === 'all') { CF.on = {}; CF.stock = false; CF.season = ''; } else if (k === 'stock') CF.stock = false; else if (k === 'season') CF.season = ''; else CF.on[k] = CF.on[k].filter(x => x !== v); draw(); };
};

/* ---------- товар ---------- */
const cell = (p, z) => {
  const q = qty(p, z), w = (p.w[z[3]] || []).map(x => `${x[0]}: ${x[1]} шт.`).join(', ');
  return `<div class="qc" ${w ? `title="${esc(w)}"` : ''}><button type="button" data-n="-1" aria-label="Меньше">−</button><input inputmode="numeric" data-z="${esc(z[3])}" placeholder="0" aria-label="Количество, ${esc(sizeLabel(z))}"><button type="button" data-n="1" aria-label="Больше">+</button></div><span class="st ${q > 0 ? 'ok' : 'wait'}">${q > 0 ? (String(z[3]).startsWith('x') ? 'в наличии' : q + ' шт.') : 'под заказ'}</span>`;
};
PAGES.p = ([id]) => {
  const p = BY.get(id); if (!p) return PAGES.none();
  const zs = offers(p), has = zs.some(z => z[0]), need = {}, byS = [...new Set(zs.map(z => z[0]))], hs = [...new Set(zs.map(z => z[1]))].filter(Boolean).sort();
  const good = { legs: 'top', top: 'feet', feet: 'hands', hands: 'eyes', eyes: 'breath', head: 'ears', ears: 'head', breath: 'eyes', hat: 'hands', under: 'top', over: 'top', extra: 'head' }[p.t];
  const also = uniq(ITEMS.filter(x => x !== p && !(p.v || []).includes(x.id) && x.i.length && total(x) > 0 && (x.t === good || x.c === p.c) && (!x.x || !p.x || x.x === p.x) && (x.e === p.e || !x.e || !p.e))).sort((a, b) => (b.t === good) - (a.t === good) || pop(b) - pop(a)).slice(0, 4);
  document.title = p.n;
  view().innerHTML = `<div class="wrap page">${crumbs([['Главная', '#/'], [catName(p.c.split('/')[0]), '#/catalog/' + p.c.split('/')[0]], [catName(p.c), '#/catalog/' + p.c], [p.n]])}
   <div class="prod"><div class="gal"><div class="bigp" id="big">${pic(p)}</div>${p.i.length > 1 ? `<div class="th">${p.i.map((_, i) => `<button data-i="${i}" class="${i ? '' : 'on'}" aria-label="Фото ${i + 1}">${pic(p, i)}</button>`).join('')}</div>` : ''}</div>
   <div class="buy"><h1>${esc(p.n)}</h1>${p.a ? `<p class="art">Артикул ${esc(p.a)}</p>` : ''}<div class="price big">${rub(price(p))}${p.o > price(p) ? `<s>${rub(p.o)}</s>` : ''}</div>${swatches(p, 1)}
     <div class="szh"><b>${has ? 'Сколько каких размеров нужно' : 'Количество'}</b>${['top', 'legs', 'under', 'over'].includes(p.t) ? '<button class="lnk" id="szhelp">Подобрать мой размер</button>' : ''}</div>
     <div class="scroll mxw">${hs.length ? `<table class="mx2"><thead><tr><th>Размер</th>${hs.map(h => `<th>рост ${esc(h)}</th>`).join('')}</tr></thead><tbody>${byS.map(s => `<tr><th>${esc(s)}</th>${hs.map(h => { const z = zs.find(z => z[0] === s && z[1] === h); return `<td>${z ? cell(p, z) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>` : `<div class="lst">${zs.map(z => `<div><b>${esc(z[0] || 'Штук')}</b>${cell(p, z)}</div>`).join('')}</div>`}</div>
     <div class="buyb"><div id="bsum"></div><button class="btn big" id="add">В корзину</button>${p.t ? '<button class="btn big ghost" id="fit1">Примерить в комплекте</button>' : ''}</div>
     <ul class="why"><li>Нет размера на складе – привезём в течение 10 рабочих дней</li><li>Не подошёл размер – обменяем в течение 14 дней</li><li>Сертификат приложим к заказу</li></ul></div></div>
   <div class="two pd"><div><h2>Описание</h2>${p.d ? p.d.split('\n').map(x => `<p>${esc(x.replace(/^[-–•]\s*/, ''))}</p>`).join('') : '<p>Описание уточняется. Менеджер пришлёт все данные по запросу.</p>'}</div>
     <div><h2>Характеристики</h2><dl class="spec">${p.s.map(x => `<div><dt>${esc(x[0])}</dt><dd>${esc(x[1])}${x[2] ? `<small>${esc(x[2])}</small>` : ''}</dd></div>`).join('') || `<div><dt>Раздел</dt><dd>${esc(catName(p.c))}</dd></div>`}</dl>${p.pp.length ? `<h3>Защита и уход</h3><ul class="prot">${[...new Set(p.pp)].map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></div>
   ${also.length ? `<h2>Подойдёт к этому</h2><div class="cards">${also.map(card).join('')}</div>` : ''}</div>`;
  const box = $('.mxw'), inp = z => $(`input[data-z="${CSS.escape(String(z))}"]`, box);
  const calc = () => { const n = Object.values(need).reduce((a, b) => a + b, 0); $('#bsum').innerHTML = n ? `<b>${rub(n * price(p))}</b><span>${pl(n, 'штука', 'штуки', 'штук')}</span>` : `<span>Укажите количество${has ? ' по размерам' : ''}</span>`; $('#add').disabled = !n; };
  const put = (z, n) => { const i = inp(z); i.value = n || ''; i.closest('.qc').classList.toggle('on', n > 0); n ? need[z] = n : delete need[z]; calc(); };
  if (!has) put(zs[0][3], 1); calc();
  box.onclick = e => { const b = e.target.closest('[data-n]'); if (!b) return; const z = $('input', b.parentNode).dataset.z; put(z, Math.max(0, (need[z] || 0) + +b.dataset.n)); };
  box.oninput = e => { const z = e.target.dataset.z, n = Math.min(9999, parseInt(e.target.value) || 0); n ? need[z] = n : delete need[z]; e.target.closest('.qc').classList.toggle('on', n > 0); calc(); };
  $('#add').onclick = () => { Object.entries(need).forEach(([z, n]) => addCart(p.id, z, n)); saveCart(); toast('Добавлено в корзину', ['Открыть корзину', '#/cart']); };
  if ($('#fit1')) $('#fit1').onclick = () => {
    const e = jobPerson(p.g.includes('weld') ? 'welder' : p.g.includes('med') ? 'med' : p.g.includes('signal') ? 'road' : 'builder'), s = p.e || 'л'; if (p.x) e.sex = p.x;
    const f = dress(e, s, 'pop'), r = sizeFor(p, e) || { z: zs[0] }; f[p.t] = { id: p.id, z: r.z[3] };
    if (SUIT(p)) delete f.legs; else if (p.t === 'top' && !f.legs) { const l = choices(e, s, 'legs').sort(SORT.pop)[0]; if (l) f.legs = pack(l); }
    if (p.t === 'legs' && f.top && SUIT(BY.get(f.top.id))) { const t = choices(e, s, 'top').filter(x => !SUIT(x.p)).sort(SORT.pop)[0]; if (t) f.top = pack(t); else delete f.top; }
    sessionStorage.setItem('mel.try', JSON.stringify({ e, f, s, z: p.t })); location.hash = '#/fit';
  };
  $$('.th button').forEach(b => b.onclick = () => { $('#big').innerHTML = pic(p, +b.dataset.i); $$('.th button').forEach(x => x.classList.toggle('on', x === b)); });
  if ($('#szhelp')) $('#szhelp').onclick = () => sizeHelp(s => { const r = sizeFor(p, s); toast(r ? `Ваш размер: ${sizeLabel(r.z)}${r.qty > 0 ? ', есть в наличии' : ', под заказ'}` : 'Такого размера в этой модели нет'); if (r && !need[r.z[3]]) put(r.z[3], 1); });
};
const HR = [[158, 164], [170, 176], [182, 188], [194, 200]];
function sizeHelp(cb) {
  modal(`<h2>Подобрать размер</h2><p>Нужны две цифры. Обхват груди измеряют лентой по самым выступающим точкам.</p><form class="f2"><label>Рост, см<input name="h" inputmode="numeric" required value="176"></label><label>Обхват груди, см<input name="c" inputmode="numeric" required placeholder="104"></label><output></output><button class="btn big">${cb ? 'Выбрать этот размер' : 'Понятно'}</button></form>`, m => {
    const f = $('form', m), calc = () => { const c = +f.c.value; return c < 76 || c > 152 ? null : { size: String(Math.round(c / 4) * 2), height: +f.h.value || 176 }; };
    f.oninput = () => { const r = calc(); $('output', f).textContent = r ? `Размер ${r.size}, рост ${[...HR].sort((a, b) => Math.abs((a[0] + a[1]) / 2 - r.height) - Math.abs((b[0] + b[1]) / 2 - r.height))[0].join('-')}` : ''; };
    f.onsubmit = e => { e.preventDefault(); const r = calc(); if (!r) return void ($('output', f).textContent = 'Проверьте обхват груди: обычно от 76 до 152 см'); closeModal(); cb?.(r); };
  });
}
PAGES.fav = () => { const l = FAV.map(i => BY.get(i)).filter(Boolean); view().innerHTML = `<div class="wrap page"><h1>Избранное</h1>${l.length ? `<div class="cards">${l.map(card).join('')}</div>` : '<div class="empty"><h2>Здесь появятся отмеченные товары</h2><p>Нажмите на сердечко в каталоге.</p><a class="btn big" href="#/catalog">Открыть каталог</a></div>'}</div>`; };
PAGES.none = () => { view().innerHTML = '<div class="wrap page"><div class="empty"><h1>Такой страницы нет</h1><p>Возможно, ссылка устарела.</p><a class="btn big" href="#/">На главную</a></div></div>'; };
