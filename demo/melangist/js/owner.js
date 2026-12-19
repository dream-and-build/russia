/* Панель владельца: остатки и цены, продажи, заявки. И запуск сайта */
const saveOV = () => { Store.set('owner', OV); };
const oTabs = cur => `<div class="chd"><div><h1>Панель владельца</h1><p>Остатки, цены и то, что чаще покупают</p></div></div><nav class="subs">${[['', 'Остатки и цены'], ['sales', 'Что покупают'], ['orders', 'Заявки']].map(([k, t]) => `<a href="#/owner${k ? '/' + k : ''}" class="${k === cur ? 'on' : ''}">${t}</a>`).join('')}</nav>`;
const readTable = async (f, cb) => { if (!f) return; try { cb(await IO.read(f), f.name); } catch (e) { modal(`<h2>Файл не прочитался</h2><p>${esc(IO.why(e))}</p><button class="btn" onclick="closeModal()">Понятно</button>`); } };
const num = s => { const n = parseFloat(String(s ?? '').replace(/[\s\u00a0₽]/g, '').replace(',', '.')); return isFinite(n) ? n : null; };
const heads = (rows, defs) => { for (let i = 0; i < Math.min(15, rows.length); i++) { const m = {}; rows[i].forEach((h, x) => { const k = Object.keys(defs).find(k => !(k in m) && defs[k].test(String(h).toLowerCase())); if (k) m[k] = x; }); if (Object.keys(m).length >= 2) return { i, m }; } return null; };
const artKey = s => String(s || '').toLowerCase().replace(/[\s.]/g, '');
function findItem(r, m) {
  const a = artKey(r[m.art]), n = norm(r[m.name] ?? '');
  if (a) { const l = ITEMS.filter(p => artKey(p.a) === a); if (l.length === 1) return l[0]; if (l.length && n) return l.find(p => norm(p.n) === n) || l[0]; if (l.length) return l[0]; }
  return n ? ITEMS.find(p => norm(p.n) === n) : null;
}
function applyStock(rows) {
  const h = heads(rows, { code: /^код/, art: /артик/, name: /наимен|товар|номенкл/, size: /размер/, height: /рост/, qty: /остат|налич|кол-?\s?во|количеств|свобод/, price: /цена|стоим/ });
  if (!h || !('qty' in h.m) && !('price' in h.m)) throw new Error('В таблице нужна колонка «Остаток» или «Цена», а ещё «Код», «Артикул» или «Наименование».');
  const m = h.m, z = new Map(); ITEMS.forEach(p => offers(p).forEach(o => z.set(String(o[3]), [p, o]))); let q = 0; const miss = [], cp = new Set();
  for (const r of rows.slice(h.i + 1)) {
    if (!r.some(Boolean)) continue; let p, o; const by = m.code != null && z.get(String(r[m.code]).trim());
    if (by) [p, o] = by; else {
      p = findItem(r, m); if (!p) { miss.push(r[m.name] || r[m.art] || r.join(' ')); continue; }
      const s = norm(r[m.size] ?? ''), t = norm(r[m.height] ?? ''); o = offers(p).find(x => (!s || norm(x[0]) === s) && (!t || norm(x[1]) === t)); if (!o && m.qty != null && m.size != null) { miss.push(`${p.n}, размер ${r[m.size]}`); continue; } o ||= offers(p)[0];
    }
    const n = m.qty != null ? num(r[m.qty]) : null, d = m.price != null ? num(r[m.price]) : null;
    if (n != null && n >= 0) { OV.stock[o[3]] = Math.floor(n); q++; } if (d > 0 && d !== p.p) { OV.price[p.id] = d; cp.add(p.id); } else if (d === p.p) delete OV.price[p.id];
  }
  return { q, c: cp.size, miss };
}
PAGES.owner = ([tab = '']) => {
  document.title = 'Панель владельца'; const v = document.createElement('div'); v.className = 'wrap page'; view().replaceChildren(v);
  if (tab === 'sales') return ownerSales(v); if (tab === 'orders') return ownerOrders(v);
  let q = '';
  const draw = () => {
    const all = ITEMS.flatMap(p => offers(p).map(z => [p, z])), sum = all.reduce((a, [p, z]) => a + qty(p, z), 0), zero = ITEMS.filter(p => total(p) < 1).length;
    v.innerHTML = oTabs('') + `<div class="two top"><div><label class="drop xl" id="dz"><input type="file" accept=".xlsx,.csv,.txt,.ods"><b>Загрузить остатки и цены</b><span>Excel из 1С или другой программы, CSV</span></label><p class="note">Нужны колонки «Артикул» или «Код», «Размер», «Рост», «Остаток». Колонка «Цена» обновит цены.</p><div class="row"><button class="btn ghost" id="dl">Скачать текущие остатки</button>${OV.stockDate ? '<button class="lnk red" id="rs">Вернуть исходные остатки</button>' : ''}</div></div>
      <div class="facts3 col1"><div><b>${sum.toLocaleString('ru-RU')}</b><span>вещей на складе</span></div><div><b>${zero}</b><span>${plural(zero, 'товар закончился', 'товара закончились', 'товаров закончились')}</span></div><div><b>${OV.stockDate || DB.date}</b><span>${OV.stockDate ? 'последняя загрузка' : 'остатки взяты с прежнего сайта'}</span></div></div></div>
      <div class="ptools"><input type="search" id="oq" placeholder="Найти товар и поправить вручную" value="${esc(q)}" aria-label="Найти товар"></div><div id="ol"></div>`;
    list(); const up = f => readTable(f, (rows, n) => { try { const r = applyStock(rows); OV.stockDate = today(); saveOV(); draw(); modal(`<h2>Загрузили «${esc(n)}»</h2><p>Обновлено остатков: ${r.q}, цен: ${r.c}.${r.miss.length ? ` Не узнали строк: ${r.miss.length}.` : ''}</p>${r.miss.length ? `<ul>${r.miss.slice(0, 12).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}<p>«Одевалка» уже работает с новыми данными.</p><button class="btn" onclick="closeModal()">Хорошо</button>`); } catch (e) { modal(`<h2>Не хватает колонок</h2><p>${esc(e.message)}</p><button class="btn" onclick="closeModal()">Понятно</button>`); } });
    $('#dz input').onchange = e => up(e.target.files[0]); dropZone($('#dz'), up);
    $('#dl').onclick = () => IO.save(IO.write([['Код', 'Артикул', 'Наименование', 'Размер', 'Рост', 'Остаток', 'Цена'], ...all.map(([p, z]) => [String(z[3]), p.a, p.n, z[0], z[1], qty(p, z), price(p)])], [10, 18, 60, 12, 12, 10, 12]), `Остатки ${today()}.xlsx`);
    if ($('#rs')) $('#rs').onclick = () => { OV = { ...OV, stock: {}, price: {}, stockDate: '' }; saveOV(); draw(); toast('Вернули исходные остатки и цены'); };
    $('#oq').oninput = e => { q = e.target.value; list(); };
  };
  const list = () => {
    const l = q.trim() ? search(q).slice(0, 12) : [...ITEMS].filter(p => p.t).sort((a, b) => total(a) - total(b)).slice(0, 8);
    $('#ol').innerHTML = `<h2>${q.trim() ? 'Найдено' : 'Заканчиваются'}</h2>` + (l.map(p => `<details class="qa own"><summary>${pic(p)}<span><b>${esc(p.n)}</b><small>${rub(price(p))}, на складе ${total(p)} шт.</small></span></summary><div class="oed"><label>Цена, ₽<input data-p="${p.id}" inputmode="decimal" value="${price(p)}"></label>${offers(p).map(z => `<label>${esc(sizeLabel(z))}<input data-z="${esc(z[3])}" inputmode="numeric" value="${qty(p, z)}"></label>`).join('')}</div></details>`).join('') || '<p>Такого товара нет.</p>');
    $('#ol').onchange = e => { const i = e.target, n = num(i.value); if (n == null || n < 0) return toast('Нужно число'); if (i.dataset.p) OV.price[i.dataset.p] = n; else OV.stock[i.dataset.z] = Math.floor(n); OV.stockDate = today(); saveOV(); toast('Сохранено'); };
  };
  draw();
};
function ownerSales(v) {
  const draw = () => {
    const real = realSales(), z = ['top', 'legs', 'feet', 'hands', 'head', 'eyes'];
    v.innerHTML = oTabs('sales') + `<div class="two top"><div><label class="drop xl" id="dz"><input type="file" accept=".xlsx,.csv,.txt,.ods"><b>Загрузить продажи</b><span>Таблица: артикул или наименование и количество</span></label><p class="note">По этим цифрам сайт собирает комплект «Выбор клиентов» и порядок в каталоге.</p>${real ? '<button class="lnk red" id="rs">Удалить загруженные продажи</button>' : ''}</div><div><h2>${real ? `Продажи загружены ${OV.salesDate}` : 'Сейчас порядок пробный'}</h2><p>${real ? 'Популярность считается по вашим данным.' : 'Прежний сайт не показывает продажи, поэтому популярность рассчитана условно: по цене и остаткам. Загрузите выгрузку, и она станет настоящей.'}</p></div></div>
      ${z.map(k => { const l = ITEMS.filter(p => p.t === k).sort((a, b) => pop(b) - pop(a)).slice(0, 5); return `<h3>${ZONES[k]}</h3><div class="toplist">${l.map(p => `<a href="#/p/${p.id}">${pic(p)}<span>${esc(p.n)}${real ? `<small>${pl(OV.sales[p.id] || 0, 'штука', 'штуки', 'штук')}</small>` : ''}</span></a>`).join('')}</div>`; }).join('')}`;
    const up = f => readTable(f, rows => {
      const h = heads(rows, { art: /артик|^код/, name: /наимен|товар|номенкл/, qty: /кол-?\s?во|количеств|продан|шт/ }); if (!h || !('qty' in h.m)) return modal('<h2>Не хватает колонок</h2><p>Нужны «Артикул» или «Наименование» и «Количество».</p><button class="btn" onclick="closeModal()">Понятно</button>');
      const s = {}; let miss = 0; for (const r of rows.slice(h.i + 1)) { const p = findItem(r, h.m), n = num(r[h.m.qty]); if (p && n > 0) s[p.id] = (s[p.id] || 0) + n; else if (r.some(Boolean)) miss++; }
      if (!Object.keys(s).length) return toast('Ни одна строка не совпала с каталогом'); OV.sales = s; OV.salesDate = today(); saveOV(); draw(); toast(`Продажи загружены: ${pl(Object.keys(s).length, 'товар', 'товара', 'товаров')}${miss ? `, не узнали строк: ${miss}` : ''}`);
    });
    $('#dz input').onchange = e => up(e.target.files[0]); dropZone($('#dz'), up); if ($('#rs')) $('#rs').onclick = () => { OV.sales = {}; saveOV(); draw(); };
  };
  draw();
}
function ownerOrders(v) {
  const o = Store.get('orders', []), ST = ['Новая', 'Проверяем наличие', 'Счёт выставлен', 'Собираем', 'Выдана'];
  v.innerHTML = oTabs('orders') + (o.length ? o.map((x, i) => `<details class="qa ordd"><summary><span><b>${x.id}, ${esc(x.who)}</b><small>${x.date}, ${esc(x.phone)}, ${esc(x.way)}</small></span><strong>${rub(x.sum)}</strong></summary><div class="row"><label class="inl">Состояние<select data-i="${i}">${opts(ST, x.state)}</select></label><button class="btn ghost" data-x="${i}">Скачать в Excel</button></div>${x.note ? `<p>${esc(x.note)}</p>` : ''}<div class="scroll"><table class="tb"><tbody>${x.items.filter(c => BY.has(c.id)).map(c => { const { p, z } = line(c); return `<tr><td class="ti">${pic(p)}</td><td>${esc(p.n)}</td><td>${esc(sizeLabel(z))}</td><td class="r">${c.n} шт.</td></tr>`; }).join('')}</tbody></table></div></details>`).join('') : '<div class="empty"><h2>Заявок пока нет</h2><p>Оформите пробную из корзины, и она появится здесь.</p></div>');
  v.onchange = e => { if (e.target.dataset.i) { o[e.target.dataset.i].state = e.target.value; Store.set('orders', o); toast('Состояние сохранено'); } };
  v.onclick = e => { if (e.target.dataset.x) orderXlsx(o[e.target.dataset.x].items, 'Заявка ' + o[e.target.dataset.x].id); };
}

/* ---------- шапка и переходы ---------- */
function drawHeader() { const c = Co.get(); $('#cab span').textContent = c ? c.name : 'Компаниям'; }
function route() {
  closeModal(); if ($('#toast button')) $('#toast').classList.remove('on'); const [path, qs] = location.hash.replace(/^#\/?/, '').split('?'), seg = path.split('/').filter(Boolean).map(decodeURIComponent);
  document.title = 'Меланжист: спецодежда, обувь и средства защиты'; view().onclick = view().onchange = view().onsubmit = null;
  (PAGES[seg[0] || ''] || PAGES.none)(seg.slice(1), new URLSearchParams(qs || ''));
  document.body.classList.remove('menu'); $('#sug').hidden = true; drawBadges();
  $$('#nav a').forEach(a => a.classList.toggle('on', location.hash.startsWith(a.getAttribute('href')) && a.getAttribute('href') !== '#/'));
}
addEventListener('hashchange', () => { route(); scrollTo(0, 0); });
document.addEventListener('click', e => {
  const f = e.target.closest('[data-fav]'); if (f) { e.preventDefault(); const id = f.dataset.fav; FAV = FAV.includes(id) ? FAV.filter(x => x !== id) : [...FAV, id]; Store.set('fav', FAV); f.classList.toggle('on'); drawBadges(); }
  if (e.target.closest('#burger')) document.body.classList.toggle('menu'); if (!e.target.closest('#sf0')) $('#sug').hidden = true;
});
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.classList.add('broken'); }, true);
{
  const i = $('#q'), s = $('#sug');
  i.oninput = i.onfocus = () => { const q = i.value.trim(); if (q.length < 2) return void (s.hidden = true); const l = uniq(search(q)); s.innerHTML = l.slice(0, 6).map(p => `<a href="#/p/${p.id}">${pic(p)}<span>${esc(p.n)}</span><b>${rub(price(p))}</b></a>`).join('') + (l.length ? `<a class="al" href="#/catalog?q=${encodeURIComponent(q)}">Показать всё: ${l.length}</a>` : '<p>Ничего не нашлось</p>'); s.hidden = false; };
  $('#sf0').onsubmit = e => { e.preventDefault(); const q = i.value.trim(); if (q) { location.hash = '#/catalog?q=' + encodeURIComponent(q); s.hidden = true; i.blur(); } };
  drawHeader(); route();
}
