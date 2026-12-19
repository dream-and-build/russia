/* Одеть одного, корзина, КП, логотип, справка */
const personFields = e => `
  <label>Профессия<select name="job">${opts(Object.entries(JOBS).map(([k, j]) => [k, j.n]), e.job)}</select></label>
  <label>Пол<select name="sex">${opts([['м', 'Мужской'], ['ж', 'Женский']], e.sex)}</select></label>
  <label>Рост, см<input name="height" inputmode="numeric" value="${esc(e.height)}" placeholder="176"></label>
  <label>Одежда<input name="size" list="dl-size" value="${esc(e.size)}" placeholder="52-54"></label>
  <label>Обувь<input name="shoe" list="dl-shoe" value="${esc(e.shoe)}" placeholder="43"></label>
  <label>Перчатки<input name="glove" list="dl-glove" value="${esc(e.glove)}" placeholder="10"></label>
  <fieldset><legend>Условия работы</legend>${Object.entries(REQ).filter(([k]) => k !== 'weld').map(([k, r]) => `<label class="ck"><input type="checkbox" name="req" value="${k}" ${(e.req || []).includes(k) ? 'checked' : ''}><span>${r[0]}</span></label>`).join('')}</fieldset>`;
const readPerson = (r, e) => {
  $$('select[name],input[name]:not([type=checkbox])', r).forEach(i => e[i.name] = i.name === 'height' ? +i.value.replace(/\D/g, '') || '' : i.value.trim());
  e.req = $$('input[name=req]:checked', r).map(i => i.value); return e;
};
PAGES.fit = (a, q) => {
  let tr = null; try { tr = JSON.parse(sessionStorage.getItem('mel.try')); } catch { } sessionStorage.removeItem('mel.try');
  const e = tr?.e || { ...DEF, ...Store.get('me', {}) }, j = q.get('job'); if (JOBS[j] && !tr) Object.assign(e, jobPerson(j));
  document.title = 'Оденьте сотрудника';
  view().innerHTML = `<div class="wrap page"><h1>Оденьте сотрудника</h1><p class="lead">Укажите профессию и размеры, потом отметьте галочкой, как одеть. Любую вещь можно поменять стрелками: влево дешевле, вправо дороже.</p><div class="who" id="who">${personFields(e)}</div><div id="dr"></div>
   <div class="dact"><button class="btn big" id="tocart">Комплект в корзину</button><button class="btn big ghost" id="topeople">Добавить в список сотрудников</button></div>
   <p class="note">Подбор ориентировочный. Сверьте комплект с нормами выдачи и оценкой рисков на вашем предприятии. Одежду для работ под напряжением подбирает менеджер.</p></div>`;
  const key = s => e.job + s, mine = { get: s => ownOf({ ...e, own: { [s]: Store.get('own', {})[key(s)] } }, s), set: (s, f) => Store.set('own', { ...Store.get('own', {}), [key(s)]: f }) };
  const who = $('#who'), d = new Dresser($('#dr'), { e, season: tr?.s || 'л', fit: tr?.f, mode: tr ? '' : 'pop', own: mine, focus: tr?.z || 'top', logo: Co.get()?.logo });
  who.onchange = ev => { const job = ev.target.name === 'job'; if (job) { const n = jobPerson(ev.target.value); if (FEM.includes(n.job) !== FEM.includes(e.job)) { Object.assign(e, n); who.innerHTML = personFields(e); } } readPerson(who, e); Store.set('me', { ...e }); d.refresh(job); };
  $('#tocart').onclick = () => { Object.values(d.fit).forEach(it => addCart(it.id, it.z)); saveCart(); if (!mine.get(d.season)) { mine.set(d.season, d.fit); d.draw(); } toast('Комплект добавлен в корзину', ['Открыть корзину', '#/cart']); };
  $('#topeople').onclick = () => { const x = { ...e, id: '', name: '', fit: { [d.season]: d.fit }, m: { [d.season]: { m: d.mode, st: d.stock } }, ...(d.mode === 'own' ? { own: { [d.season]: d.fit } } : {}) }; if (!Co.get()) { sessionStorage.setItem('mel.new', JSON.stringify(x)); location.hash = '#/company'; } else personForm(x); };
};

/* ---------- корзина и КП ---------- */
const line = c => { const p = BY.get(c.id), z = offers(p).find(z => String(z[3]) === String(c.z)) || offers(p)[0]; return { p, z, q: qty(p, z) }; };
PAGES.cart = () => {
  const v = document.createElement('div'); v.className = 'wrap page'; view().replaceChildren(v); document.title = 'Корзина';
  CART = CART.filter(c => BY.has(c.id));
  const draw = () => {
    if (!CART.length) return void (v.innerHTML = `<h1>Корзина</h1><div class="empty"><h2>Пока пусто</h2><p>Соберите комплект по профессии или выберите товары в каталоге.</p><div class="row"><a class="btn big" href="#/fit">Одеть сотрудника</a><a class="btn big ghost" href="#/catalog">Открыть каталог</a></div></div>`);
    const co = Co.get(), old = $('#of') && { n: $('#of').n.value, t: $('#of').t.value, d: $('#of').d.value, c: $('#of').c.value };
    v.innerHTML = `<h1>Корзина</h1><div class="cartg"><div class="clist">${CART.map((c, i) => {
      const { p, z, q } = line(c); return `<div class="ci"><a class="cim" href="#/p/${p.id}">${pic(p)}</a><div class="cit"><a href="#/p/${p.id}"><b>${esc(p.n)}</b></a><span>${esc(sizeLabel(z))}</span>${c.who.length ? `<small>Для: ${esc(c.who.slice(0, 4).join(', '))}${c.who.length > 4 ? ` и ещё ${c.who.length - 4}` : ''}</small>` : ''}<span class="st ${q >= c.n ? 'ok' : 'wait'}">${q >= c.n ? 'Всё в наличии' : q > 0 ? `${q} шт. сразу, ${c.n - q} шт. до 10 рабочих дней` : 'Под заказ, до 10 рабочих дней'}</span></div><div class="qc on"><button data-i="${i}" data-n="-1" aria-label="Меньше">−</button><input data-i="${i}" inputmode="numeric" value="${c.n}" aria-label="Количество"><button data-i="${i}" data-n="1" aria-label="Больше">+</button></div><strong>${rub(price(p) * c.n)}</strong><button class="x" data-i="${i}" data-n="0" aria-label="Удалить">×</button></div>`;
    }).join('')}<button class="lnk" id="clr">Очистить корзину</button></div>
      <aside class="osum"><div class="total">${rub(cartSum())}</div><p>${pl(CART.reduce((a, c) => a + c.n, 0), 'вещь', 'вещи', 'вещей')}, ${pl(CART.length, 'позиция', 'позиции', 'позиций')}</p><div class="row"><a class="btn ghost" href="#/kp">Расчёт для печати</a><button class="btn ghost" id="xl">Скачать в Excel</button></div><form id="of"><h3>Оформить заявку</h3><label>Компания или имя<input name="n" required value="${esc(old?.n ?? co?.name ?? '')}"></label><label>Телефон<input name="t" type="tel" required value="${esc(old?.t ?? co?.phone ?? '')}" placeholder="+7"></label><label>Как получить<select name="d">${opts([...CITY.map(c => 'Самовывоз: ' + c[0]), 'Доставка транспортной компанией'], old?.d)}</select></label><label>Комментарий<textarea name="c" rows="2">${esc(old?.c || '')}</textarea></label><button class="btn big">Отправить заявку</button></form></aside></div>`;
  };
  draw();
  const keep = () => { CART = CART.filter(c => c.n > 0); saveCart(); draw(); };
  v.onclick = e => {
    const b = e.target.closest('button[data-i]'); if (b) { const c = CART[b.dataset.i]; c.n = b.dataset.n === '0' ? 0 : c.n + +b.dataset.n; keep(); }
    if (e.target.id === 'clr') { CART = []; keep(); toast('Корзина очищена'); } if (e.target.id === 'xl') orderXlsx(CART, 'Заказ');
  };
  v.onchange = e => { if (e.target.matches('.ci input')) { CART[e.target.dataset.i].n = Math.max(0, parseInt(e.target.value) || 0); keep(); } };
  v.onsubmit = e => { e.preventDefault(); const f = e.target; if (f.t.value.replace(/\D/g, '').length < 10) return toast('Проверьте номер телефона'); placeOrder({ who: f.n.value, phone: f.t.value, way: f.d.value, note: f.c.value }); };
};
/* заказанный комплект становится своим вариантом человека, если своего у него ещё нет */
function rememberOrdered(items) {
  const c = Co.get(); if (!c) return;
  for (const e of c.people) for (const s of ['л', 'з']) { const l = Object.values(e.fit?.[s] || {}); if (l.length && !e.own?.[s] && l.every(it => items.some(x => x.id === it.id && String(x.z) === String(it.z) && x.who.includes(e.name)))) e.own = { ...e.own, [s]: e.fit[s] }; }
  Co.set(c);
}
function placeOrder(x) {
  const o = Store.get('orders', []), id = 'М-' + (1001 + o.length); o.unshift({ id, date: today(), sum: cartSum(), items: CART, state: 'Новая', ...x }); Store.set('orders', o);
  const s = Store.get('sold', {}); CART.forEach(c => s[c.id] = (s[c.id] || 0) + c.n); Store.set('sold', s); rememberOrdered(CART); CART = []; saveCart();
  view().innerHTML = `<div class="wrap page"><div class="empty"><h1>Заявка ${id} записана</h1><p>Это макет сайта, поэтому менеджеру она не ушла. Её видно в панели владельца. На рабочем сайте заявка сразу попадёт к менеджеру.</p><div class="row"><a class="btn big" href="#/owner/orders">Открыть панель владельца</a><a class="btn big ghost" href="#/">На главную</a></div></div></div>`; scrollTo(0, 0);
}
const orderRows = l => [['№', 'Артикул', 'Наименование', 'Размер', 'Рост', 'Количество', 'Цена, ₽', 'Сумма, ₽', 'Наличие'], ...l.map((c, i) => { const { p, z, q } = line(c); return [i + 1, p.a, p.n, z[0], z[1], c.n, price(p), price(p) * c.n, q >= c.n ? 'В наличии' : q > 0 ? `${q} в наличии, ${c.n - q} под заказ` : 'Под заказ']; }), ['', '', 'Итого', '', '', l.reduce((a, c) => a + c.n, 0), '', l.reduce((a, c) => a + price(BY.get(c.id)) * c.n, 0), '']];
const orderXlsx = (l, n) => IO.save(IO.write(orderRows(l), [5, 18, 62, 12, 12, 12, 12, 14, 30]), `${n} ${today()}.xlsx`);
PAGES.kp = () => {
  const l = CART.filter(c => BY.has(c.id)), co = Co.get() || {}; if (!l.length) return void (location.hash = '#/cart'); document.title = 'Расчёт ' + today();
  view().innerHTML = `<div class="wrap page kp"><div class="noprint row"><button class="btn" id="pr">Распечатать или сохранить в PDF</button><button class="btn ghost" id="xl">Скачать в Excel</button><a class="lnk" href="#/cart">Вернуться в корзину</a></div>
   <article class="doc"><header><img src="img/brand/logo.svg" alt="Melangist" width="200" height="60"><div>Красноярск, ул. Спандаряна, 12, стр. 3<br>${PHONE}<br>info@melangist.ru</div></header><h1>Предварительный расчёт</h1><p>${co.name ? `Для компании <b>${esc(co.name)}</b>${co.inn ? `, ИНН ${esc(co.inn)}` : ''}. ` : ''}Дата: ${today()}. Цены и наличие подтверждает менеджер.</p>
   <div class="scroll"><table class="tb"><thead><tr><th>№</th><th></th><th>Наименование</th><th>Размер</th><th class="r">Кол-во</th><th class="r">Цена</th><th class="r">Сумма</th></tr></thead><tbody>${l.map((c, i) => { const { p, z } = line(c); return `<tr><td>${i + 1}</td><td class="ti">${pic(p)}</td><td>${esc(p.n)}${p.a ? `<small>Артикул ${esc(p.a)}</small>` : ''}</td><td>${esc(sizeLabel(z))}</td><td class="r">${c.n}</td><td class="r">${rub(price(p))}</td><td class="r">${rub(price(p) * c.n)}</td></tr>`; }).join('')}</tbody><tfoot><tr><td colspan="4">Итого</td><td class="r">${l.reduce((a, c) => a + c.n, 0)}</td><td></td><td class="r">${rub(cartSum())}</td></tr></tfoot></table></div></article></div>`;
  $('#xl').onclick = () => orderXlsx(l, 'Расчёт'); $('#pr').onclick = () => print();
};

/* ---------- логотип ---------- */
function dropZone(el, cb) {
  ['dragover', 'dragenter'].forEach(t => el.addEventListener(t, e => { e.preventDefault(); el.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => el.addEventListener(t, e => { e.preventDefault(); el.classList.remove('over'); }));
  el.addEventListener('drop', e => cb(e.dataTransfer.files[0]));
}
PAGES.logo = () => {
  const G = window.GARMENTS || []; let g = G[0], img = null, raw = null, white = true, drag = 0; const box = { x: g.l[0], y: g.l[1], w: .14 };
  document.title = 'Примерка логотипа';
  view().innerHTML = `<div class="wrap page"><h1>Примерка логотипа</h1><p class="lead">Загрузите знак, перетащите его на нужное место и сохраните картинку.</p><div class="lg"><div class="lst2" id="gl">${G.map((x, i) => `<button data-i="${i}" class="${i ? '' : 'on'}"><img src="${x.src}" alt="${esc(x.n)}"></button>`).join('')}</div>
   <div class="cv"><canvas id="cv" width="900" height="900" aria-label="Одежда с логотипом"></canvas></div>
   <div class="lc"><label class="drop" id="dz"><input type="file" accept="image/*"><b>Выбрать файл с логотипом</b><span>PNG, JPG или SVG</span></label><label>Или напишите название<input id="tx" maxlength="22" value="СЕВЕР"></label><label>Размер знака<input type="range" id="sz" min="4" max="45" value="14"></label><label class="ck"><input type="checkbox" id="bg" checked><span>Убрать белый фон</span></label><button class="btn big" id="dl">Скачать картинку</button><button class="btn big ghost" id="co">Поставить в кабинет компании</button><p class="note">Способ и стоимость нанесения рассчитает менеджер: они зависят от ткани, размера знака и тиража.</p></div></div></div>`;
  const cv = $('#cv'), cx = cv.getContext('2d'), base = new Image();
  const draw = () => {
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, 900, 900);
    if (base.width) { const k = Math.min(900 / base.width, 900 / base.height), w = base.width * k, h = base.height * k; cx.drawImage(base, (900 - w) / 2, (900 - h) / 2, w, h); }
    if (img) { const w = box.w * 900, h = w * img.height / img.width; cx.globalAlpha = .94; cx.drawImage(img, box.x * 900 - w / 2, box.y * 900 - h / 2, w, h); cx.globalAlpha = 1; }
  };
  base.onload = draw; base.src = g.src;
  const clear = im => {
    const c = document.createElement('canvas'), W = im.naturalWidth || im.width || 600, H = im.naturalHeight || im.height || 300, k = Math.min(1, 700 / Math.max(W, H)); c.width = Math.max(1, W * k); c.height = Math.max(1, H * k);
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data, W1 = c.width, H1 = c.height, solid = [0, W1 - 1, (H1 - 1) * W1, H1 * W1 - 1].some(i => a[i * 4 + 3] > 240 && Math.min(a[i * 4], a[i * 4 + 1], a[i * 4 + 2]) > 235);
    if (white && solid) { for (let i = 0; i < a.length; i += 4) { const m = Math.min(a[i], a[i + 1], a[i + 2]); if (m > 235) a[i + 3] = Math.min(a[i + 3], (255 - m) * 12); } x.putImageData(d, 0, 0); }
    return c;
  };
  const text = t => { const c = document.createElement('canvas'), x = c.getContext('2d'), f = '800 120px SofiaX,sans-serif'; x.font = f; c.width = x.measureText(t).width + 20; c.height = 130; x.font = f; x.fillStyle = Fig.lum(g.c) < .55 ? '#ffffff' : '#16181a'; x.textBaseline = 'middle'; x.fillText(t, 10, 70); img = c; raw = null; draw(); };
  const load = f => { if (!f) return; if (!/^image\//.test(f.type)) return toast('Нужна картинка: PNG, JPG или SVG'); const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { raw = im; img = clear(im); draw(); }; im.onerror = () => toast('Картинка не открылась'); im.src = r.result; }; r.readAsDataURL(f); };
  const dz = $('#dz'), tx = $('#tx'); $('input', dz).onchange = e => load(e.target.files[0]); dropZone(dz, load);
  tx.oninput = () => tx.value.trim() && text(tx.value.trim()); $('#sz').oninput = e => { box.w = e.target.value / 100; draw(); }; $('#bg').onchange = e => { white = e.target.checked; if (raw) { img = clear(raw); draw(); } };
  $('#gl').onclick = e => { const b = e.target.closest('button'); if (!b) return; g = G[b.dataset.i]; $$('#gl button').forEach(x => x.classList.toggle('on', x === b)); [box.x, box.y] = g.l; base.src = g.src; if (!raw && tx.value.trim()) text(tx.value.trim()); };
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.onpointerdown = e => { drag = 1; cv.setPointerCapture(e.pointerId); [box.x, box.y] = at(e); draw(); }; cv.onpointermove = e => { if (drag) { [box.x, box.y] = at(e); draw(); } }; cv.onpointerup = cv.onpointercancel = () => drag = 0;
  $('#dl').onclick = () => cv.toBlob(b => IO.save(b, 'Логотип на одежде.png'));
  $('#co').onclick = () => { const c = Co.get(); const s = document.createElement('canvas'), k = Math.min(1, 240 / img.width); s.width = img.width * k; s.height = Math.max(1, img.height * k); s.getContext('2d').drawImage(img, 0, 0, s.width, s.height); const u = s.toDataURL('image/png'); if (!c) { sessionStorage.setItem('mel.logo', u); return void (location.hash = '#/company'); } c.logo = u; Co.set(c); toast('Логотип появился на всех сотрудниках', ['В кабинет', '#/company']); };
  text('СЕВЕР'); document.fonts?.load('800 120px SofiaX', 'СЕВЕР').then(() => { if (!raw && $('#tx')) text(tx.value.trim() || 'СЕВЕР'); });
};

/* ---------- о компании и справка ---------- */
PAGES.about = () => {
  document.title = 'О производстве';
  view().innerHTML = `<div class="wrap page"><div class="two"><div><h1>Шьём и поставляем спецодежду больше 10 лет</h1><p class="lead">ГК «Меланжист» производит одежду в собственном цехе и поставляет обувь, перчатки и средства защиты по всей России. Продукция сертифицирована, на изделия есть заключения Минпромторга.</p></div><img class="rnd" src="img/brand/ceh.webp" alt="Швейный цех" width="920" height="640"></div>
  <div class="facts3"><div><b>100</b><span>рабочих мест в цехе</span></div><div><b>5–30</b><span>рабочих дней на пошив партии</span></div><div><b>6</b><span>городов, где можно забрать заказ</span></div></div>
  <h2>Что делаем для предприятий</h2><div class="cols3"><div><h3>Корпоративный пошив</h3><p>Шьём по вашим пожеланиям, партиями и на одного человека.</p></div><div><h3>Нанесение символики</h3><p>На одежду, головные уборы, перчатки и обувь. Вид знака можно <a href="#/logo">примерить на сайте</a>.</p></div><div><h3>Снабжение по списку</h3><p>Принимаем таблицу сотрудников и собираем комплекты по размерам. <a href="#/company">Открыть кабинет</a></p></div></div>
  <h2>Работа в компании</h2><p>Резюме можно отправить на hr@melangist.ru или позвонить: 8-950-421-61-01.</p></div>`;
};
const CITY = [['Красноярск', 'ул. Спандаряна, 12, стр. 3'], ['Иркутск', 'ул. Трактовая, 31'], ['Братск', 'ул. Коммунальная, 16г'], ['Усть-Илимск', 'пр-кт Мира, 44а'], ['Кемерово', 'ул. 1-я Стахановская, 38, литер А'], ['Санкт-Петербург', 'ул. Степана Разина, 8АБ']];
const INFO = {
  delivery: ['Доставка и оплата', () => `<p>Доставляем по всей России транспортными компаниями. Срок зависит от города, его назовёт менеджер. Минимальная сумма заказа 500 ₽.</p><h2>Забрать самому</h2><p>Перед приездом согласуйте время с менеджером.</p><div class="cols3">${CITY.map(c => `<div><h3>${c[0]}</h3><p>${c[1]}</p></div>`).join('')}</div><h2>Оплата</h2><p>Наличный и безналичный расчёт. Работаем по предоплате 30–70%, для постоянных клиентов возможна отсрочка платежа.</p>`],
  contacts: ['Контакты', () => `<div class="two top"><div><h2>Красноярск</h2><p>ул. Спандаряна, 12, стр. 3</p><p class="xl"><a href="${TEL}">${PHONE}</a></p><p><a href="mailto:info@melangist.ru">info@melangist.ru</a></p><p>Понедельник – пятница: 8:30–18:00<br>Суббота: 10:00–16:00<br>Воскресенье: выходной</p></div><div><h2>Другие города</h2>${CITY.slice(1).map(c => `<p><b>${c[0]}</b><br>${c[1]}</p>`).join('')}</div></div><h2>Реквизиты</h2><p>ООО ГК «Меланжист»<br>ИНН 2465174363, ОГРН 1172468068970<br>660020, Красноярск, ул. Спандаряна, дом 12, строение 2, помещение 11</p>`],
  returns: ['Обмен и возврат', () => `<h2>Не подошёл размер</h2><p>Обменяем в течение 14 дней с покупки. Вещь должна быть новой, с ярлыками и упаковкой.</p><h2>Нашли брак</h2><p>Сообщите в течение 7 дней после получения. Заменим товар или вернём деньги.</p>`],
  faq: ['Вопросы и ответы', () => [['Можно ли загрузить список сотрудников?', 'Да. Подойдёт Excel, Word, CSV или просто скопированные строки. Нужны должность и размеры, остальное можно дополнить в кабинете.'], ['Что делать, если размера нет на складе?', 'Привезём в течение 10 рабочих дней. В кабинете можно одеть людей только из того, что есть.'], ['Можно посмотреть вещи вживую?', 'Да, в выставочном зале в офисе на Спандаряна. Менеджер подберёт снаряжение и расскажет об уходе.'], ['Шьёте под заказ?', 'Да, за 5–30 рабочих дней.'], ['Есть сертификаты?', 'Да, прикладываем на весь ассортимент.'], ['Вы сами производите или закупаете?', 'И то и другое: шьём в своём цехе и поставляем продукцию других марок.']].map(x => `<details class="qa"><summary>${x[0]}</summary><p>${x[1]}</p></details>`).join('')],
  sizes: ['Размеры', () => `<p>Размер одежды равен половине обхвата груди. Обхват 104 см – это 52 размер.</p><button class="btn" onclick="sizeHelp()">Подобрать размер по меркам</button><h2>Одежда</h2><div class="scroll"><table class="tb"><thead><tr><th>Размер</th><th>Обхват груди, см</th><th>Буквенный</th></tr></thead><tbody>${[['44-46', '88–92', 'S'], ['48-50', '96–100', 'M'], ['52-54', '104–108', 'L'], ['56-58', '112–116', 'XL'], ['60-62', '120–124', '2XL'], ['64-66', '128–132', '3XL']].map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="note">Буквенные размеры у разных марок отличаются, перед заказом партии сверьте их с менеджером.</p><h2>Рост</h2><p>158–164, 170–176, 182–188 и 194–200 см.</p>`],
  marks: ['Обозначения защиты', () => `<p>Эти буквы стоят на этикетке спецодежды и показывают, от чего она защищает.</p><dl class="spec">${[['З', 'общие производственные загрязнения'], ['Ми', 'истирание'], ['Тн', 'пониженная температура воздуха'], ['Тр', 'искры, брызги расплавленного металла, окалина'], ['То', 'открытое пламя'], ['Ти', 'тепловое излучение'], ['Вн', 'водонепроницаемая ткань'], ['Ву', 'водоупорная ткань'], ['К20, К50, К80', 'кислоты разной концентрации'], ['Щ20, Щ50', 'щёлочи разной концентрации'], ['Нм', 'нефтяные масла и тяжёлые фракции'], ['Нл', 'лёгкие фракции нефти'], ['Со', 'сигнальная одежда']].map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>`]
};
PAGES.info = ([k]) => { const x = INFO[k] || INFO.contacts; document.title = x[0]; view().innerHTML = `<div class="wrap page info"><nav class="subs">${Object.entries(INFO).map(([i, v]) => `<a href="#/info/${i}" class="${v === x ? 'on' : ''}">${v[0]}</a>`).join('')}</nav><h1>${x[0]}</h1>${x[1]()}</div>`; };
