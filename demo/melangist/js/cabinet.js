/* Кабинет закупщика: компания, сотрудники, загрузка списка, сводный заказ */
const Co = { get: () => Store.get('co', null), set: c => Store.set('co', c) };
const uid = () => Math.random().toString(36).slice(2, 9);

/* ---------- разбор таблицы ---------- */
const COLS = {
  name: ['ФИО', /ф\.?\s?и\.?\s?о|сотрудник|работник|фамил|^имя|отчеств/], pos: ['Должность', /должн|професс|специальн/], dept: ['Участок', /цех|участ|подраздел|отдел|бригад|объект/],
  sex: ['Пол', /^пол(?![а-яё])|(^|\s)пол\s*\(/], height: ['Рост', /рост/], shoe: ['Размер обуви', /обув|ботин|сапог/], glove: ['Перчатки', /перчат|рукавиц|размер рук/], head: ['Головной убор', /голов|каск|шапк/],
  size: ['Размер одежды', /одежд|костюм|размер|куртк/], n: ['Сколько человек', /кол-?\s?во|количеств|числен|чел\.?$/], req: ['Требования', /треб|примеч|услов|коммент|особ/]
};
const guess = h => { h = String(h).toLowerCase().trim(); if (/рост/.test(h) && /размер|одежд/.test(h) && !/обув|голов/.test(h)) return 'size'; return h ? Object.keys(COLS).find(k => COLS[k][1].test(h)) || '' : ''; };
function detect(rows) {
  rows = rows.filter(r => r.some(Boolean)); const w = Math.max(0, ...rows.map(r => r.length)); rows = rows.map(r => Array.from({ length: w }, (_, i) => String(r[i] ?? '').trim()));
  let hi = -1, best = 1;
  rows.slice(0, 15).forEach((r, i) => { const n = new Set(r.map(guess).filter(Boolean)).size; if (n > best) { best = n; hi = i; } });
  let map = hi >= 0 ? rows[hi].map(guess) : Array(w).fill(''), body = rows.slice(hi + 1);
  const seen = new Set(); map = map.map(k => { if (!k || k === 'name') return k; if (seen.has(k)) return ''; seen.add(k); return k; });
  const part = (i, re) => { const v = body.map(r => r[i]).filter(Boolean); return v.length ? v.filter(x => re.test(x)).length / v.length : 0; };
  if (!map.filter(Boolean).length) for (let i = 0; i < w; i++) {      // без заголовков: смотрим на содержимое
    const put = k => { if (!map.includes(k)) map[i] = k; };
    if (part(i, /^[А-ЯЁ][а-яё-]+\s+[А-ЯЁ]/) > .6) put('name'); else if (part(i, /^1[4-9]\d$|^20\d$/) > .6) put('height'); else if (part(i, /^(3[4-9]|4[0-8])$/) > .7 && map.includes('size')) put('shoe');
    else if (part(i, /^(4[0-9]|5\d|6\d|7\d)(\s*[-–/]\s*\d\d)?$|^\d?X{0,3}[SMLХСМЛ]$/i) > .6) put('size'); else if (part(i, /^(3[4-9]|4[0-8])$/) > .6) put('shoe'); else if (part(i, /^(м|ж|муж|жен)/i) > .7) put('sex');
    else if (part(i, /[а-яё]{4,}/i) > .6) put(body.some(r => Object.values(JOBS).some(j => j.re.test(r[i].toLowerCase()))) ? 'pos' : map.includes('name') ? 'req' : 'name');
  }
  return { head: hi >= 0 ? rows[hi] : null, map, body };
}
function toPeople({ map, body }) {
  const out = []; let dept = '';
  for (const r of body) {
    const g = k => map.map((m, i) => m === k ? r[i] : '').filter(Boolean).join(' ').trim();
    const full = r.filter(Boolean); if (full.length === 1 && map.length > 2) { if (!/итого|всего/i.test(full[0])) dept = full[0]; continue; }
    const name = g('name'), pos = g('pos'); if (!name && !pos || /^(итого|всего)/i.test(full[0]) || !/[а-яёa-z]/i.test(name + pos)) continue;
    let size = g('size').replace(/[–—]/g, '-').replace(/\s+/g, ' '), height = +(g('height').match(/\d{3}/)?.[0] || 0) || '';
    const hr = g('height').match(/(\d{3})\s*[-–]\s*(\d{3})/); if (hr) height = Math.round((+hr[1] + +hr[2]) / 2);
    const hf = size.match(/^(1[4-9]\d|20\d)(?:\s*-\s*(\d{3}))?\s*[/,; -]\s*(\d{2,3}.*)$/); if (hf && +hf[1] >= 146) { height ||= hf[2] ? Math.round((+hf[1] + +hf[2]) / 2) : +hf[1]; size = hf[3]; }
    const sh = size.match(/^(.*?)\s*[/,; ]\s*(1\d\d|20\d)\s*(?:-\s*(\d{3}))?$/); if (sh) { size = sh[1]; height ||= sh[3] ? Math.round((+sh[2] + +sh[3]) / 2) : +sh[2]; }
    size = size.replace(/\s*-\s*/, '-').replace(/(\d)\s*\/\s*(\d)/, '$1-$2').replace(/\s*(р-?р|размер)\.?\s*/i, '').replace(/\d{2,3}/g, x => +x >= 80 && +x <= 150 ? Math.round(x / 2) : x);   // обхват груди 104-108 = размер 52-54
    const req = g('req'), sx = g('sex').toLowerCase(), job = jobOf(pos || req);
    const sex = /^ж/.test(sx) ? 'ж' : /^м/.test(sx) ? 'м' : /(вна|чна|кызы)(\s|$)/i.test(name) || /[а-яё]+(ова|ева|ина|ая)\s/i.test(name + ' ') && !/ич(\s|$)/.test(name) ? 'ж' : 'м';
    const n = Math.min(500, parseInt(g('n')) || 1);
    for (let i = 0; i < n; i++) out.push({ id: uid(), name: name ? (n > 1 ? `${name} ${i + 1}` : name) : `${pos} ${n > 1 ? i + 1 : ''}`.trim(), pos: pos || JOBS[job].n, dept: g('dept') || dept, job, sex, height, size, shoe: g('shoe').replace(',', '.').replace(/[^\d.-]/g, ''), glove: g('glove'), note: req, req: reqOf(req + ' ' + pos), fit: {} });
  }
  return out;
}
const lack = e => [!e.size && 'размер одежды', !e.height && 'рост', !e.shoe && 'размер обуви'].filter(Boolean);
const SAMPLE = `ФИО\tДолжность\tПол\tРост\tРазмер одежды\tОбувь\tПерчатки\tТребования
Егоров Алексей Петрович\tЭлектросварщик\tм\t178\t52-54\t43\t10\tсварка, улица
Юсупов Ринат Маратович\tМонтажник\tм\t184\t56-58\t44\t11\tработа на высоте
Лаптева Ирина Сергеевна\tКладовщик\tж\t166\t48-50\t38\t8\t
Котов Денис Игоревич\tСлесарь-ремонтник\tм\t172\t48-50\t42\t9\tшум, масла
Громов Павел Андреевич\tВодитель погрузчика\tм\t180\t52-54\t43\t10\tсигнальная одежда
Мельник Олег Викторович\tГорнорабочий\tм\t176\t56-58\t44\t10\tшум, пыль
Савельев Иван Романович\tМастер участка\tм\t186\t52-54\t45\t10\t
Орлова Татьяна Павловна\tУборщик помещений\tж\t162\t52-54\t39\t8\t`;

/* ---------- вход ---------- */
function signup(then) {
  document.title = 'Кабинет компании';
  view().innerHTML = `<div class="wrap page sign"><div><h1>Кабинет закупщика</h1><p class="lead">Достаточно названия и телефона. Дальше можно загружать список людей.</p>
    <form id="sf" class="f2"><label>Название компании<input name="name" required placeholder="ООО «Север»" autocomplete="organization"></label><label>Телефон<input name="phone" type="tel" required placeholder="+7" autocomplete="tel"></label><label>ИНН, если нужен расчёт на компанию<input name="inn" inputmode="numeric" maxlength="12"></label><button class="btn big">Войти в кабинет</button></form>
    <button class="lnk" id="demo">Посмотреть на примере с восемью сотрудниками</button><p class="note">В макете пароль не нужен: данные хранятся только в этом браузере. На рабочем сайте вход подтвердит код из СМС.</p></div>
    <div class="sfig">${['builder', 'welder', 'road'].map(j => { const e = jobPerson(j); return Fig.draw(look(e, dress(e, 'л', 'pop'))); }).join('')}</div></div>`;
  const go = c => { c.logo ||= sessionStorage.getItem('mel.logo') || ''; sessionStorage.removeItem('mel.logo'); Co.set(c); drawHeader(); then(); scrollTo(0, 0); };
  $('#sf').onsubmit = e => { e.preventDefault(); const f = e.target; if (f.phone.value.replace(/\D/g, '').length < 10) return toast('Проверьте номер телефона'); go({ name: f.name.value.trim(), phone: f.phone.value, inn: f.inn.value, people: [] }); };
  $('#demo').onclick = () => { const p = toPeople(detect(IO.text(SAMPLE))); p.forEach(firstFit); go({ name: 'ООО «Пример»', phone: '+7 (391) 555-01-23', inn: '', people: p, demo: 1 }); };
}
const tabs = cur => { const c = Co.get(); return `<div class="chd"><div><h1>${esc(c.name)}</h1><p>${pl(c.people.length, 'сотрудник', 'сотрудника', 'сотрудников')}</p></div><div class="row">${c.logo ? `<img src="${c.logo}" alt="Логотип" class="cologo">` : ''}<button class="lnk" data-co="edit">Данные компании</button></div></div><nav class="subs">${[['', 'Сотрудники'], ['import', 'Загрузить список'], ['order', 'Сводный заказ'], ['history', 'Мои заявки']].map(([k, t]) => `<a href="#/company${k ? '/' + k : ''}" class="${k === cur ? 'on' : ''}">${t}</a>`).join('')}</nav>`; };

PAGES.company = ([tab = '', id]) => {
  if (!Co.get()) return signup(() => { const n = sessionStorage.getItem('mel.new'); route(); if (n) { sessionStorage.removeItem('mel.new'); personForm(JSON.parse(n)); } });
  document.title = 'Кабинет компании';
  ({ import: importPage, order: orderPage, history: historyPage, person: () => personPage(id) }[tab] || peoplePage)();
  const ed = $('[data-co=edit]'); if (ed) ed.onclick = companyForm;
};
function companyForm() {
  const c = Co.get();
  modal(`<h2>Данные компании</h2><form class="f2"><label>Название<input name="name" required value="${esc(c.name)}"></label><label>Телефон<input name="phone" value="${esc(c.phone)}"></label><label>ИНН<input name="inn" value="${esc(c.inn)}"></label><a class="lnk" href="#/logo">Загрузить логотип</a><button class="btn big">Сохранить</button><button type="button" class="lnk red" id="out">Удалить кабинет и всех сотрудников из этого браузера</button></form>`, m => {
    $('form', m).onsubmit = e => { e.preventDefault(); ['name', 'phone', 'inn'].forEach(k => c[k] = e.target[k].value.trim()); Co.set(c); closeModal(); drawHeader(); route(); };
    $('.lnk', m).onclick = closeModal;
    $('#out', m).onclick = e => { const b = e.target; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Нажмите ещё раз, чтобы удалить безвозвратно'; return; } Store.del('co'); closeModal(); drawHeader(); location.hash = '#/company'; route(); };
  });
}

/* ---------- сотрудники ---------- */
const firstFit = e => ['л', 'з'].forEach(s => setFit(e, s, dress(e, s, 'pop'), 'pop'));
let PS = { season: new Date().getMonth() > 8 || new Date().getMonth() < 3 ? 'з' : 'л', job: '', q: '', n: 30 };
/* одевает группу; «из наличия» учитывает, что одну вещь нельзя отдать двоим */
function dressMany(list, season, mode, stock) {
  const real = OV.stock, res = [];
  if (stock) OV.stock = { ...real };
  for (const e of list) {
    const f = dress(e, season, mode || 'pop', { stock }); res.push([e, f]);
    if (stock) for (const it of Object.values(f)) { const o = offer(it); OV.stock[o.z[3]] = qty(o.p, o.z) - 1; }
  }
  OV.stock = real; return res;
}
function peoplePage() {
  const c = Co.get(), v = document.createElement('div'); v.className = 'wrap page'; view().replaceChildren(v);
  const S = () => PS.season;
  const sel = () => c.people.filter(e => (!PS.job || e.job === PS.job) && (!PS.q || norm(e.name + ' ' + e.pos + ' ' + (e.dept || '')).includes(norm(PS.q))));
  /* галочка стоит, если так одеты все выбранные; «Свой вариант» – если он надет у всех, у кого есть */
  const ticks = l => {
    const at = l.map(e => e.m?.[S()] || {}), m = at[0]?.m, mine = l.filter(e => ownOf(e, S()));
    return { m: STYLES.includes(m) && at.every(x => x.m === m) ? m : '', st: !!l.length && at.every(x => x.st), own: !!mine.length && mine.every(e => e.m?.[S()]?.m === 'own') };
  };
  const row = e => {
    const f = e.fit?.[S()], md = e.m?.[S()] || {}, how = [md.st && MODES.now[0], md.m && MODES[md.m][0]].filter(Boolean).join(', '), n = Object.keys(f || {}).length, l = lack(e), ok = n && fitReady(f);
    return `<article class="pc" data-id="${e.id}"><a class="pf" href="#/company/person/${e.id}" aria-label="Одеть: ${esc(e.name)}">${Fig.draw(look(e, f, c.logo))}</a><div class="pi"><a href="#/company/person/${e.id}"><b>${esc(e.name)}</b></a><span>${esc(e.pos)}${e.dept ? ', ' + esc(e.dept) : ''}</span><small>${[e.size && 'одежда ' + e.size, e.height && 'рост ' + e.height, e.shoe && 'обувь ' + e.shoe].filter(Boolean).map(esc).join(', ')}</small>${l.length ? `<button class="warn" data-a="edit">Укажите ${l.join(', ')}</button>` : ''}
      <div class="pp2">${n ? `<strong>${rub(fitSum(f))}</strong><span class="st ${ok ? 'ok' : 'wait'}">${ok ? 'Всё в наличии' : 'Часть под заказ'}</span>${how ? `<span class="how${md.m === 'own' ? ' own' : ''}">${how}</span>` : ''}` : '<span class="st wait">Ещё не одет</span>'}</div>
      <div class="pa"><a class="btn sm" href="#/company/person/${e.id}">${n ? 'Переодеть' : 'Одеть'}</a><button class="lnk" data-a="edit">Изменить</button></div></div></article>`;
  };
  const draw = () => {
    const l = sel(), dressed = l.filter(e => Object.keys(e.fit?.[S()] || {}).length), sum = dressed.reduce((a, e) => a + fitSum(e.fit[S()]), 0), jobs = [...new Set(c.people.map(e => e.job))];
    if (!c.people.length) return void (v.innerHTML = tabs('') + `<div class="empty"><h2>Добавьте людей</h2><p>Загрузите таблицу из Excel или Word либо внесите сотрудников по одному.</p><div class="row"><a class="btn big" href="#/company/import">Загрузить список</a><button class="btn big ghost" data-a="new">Добавить одного</button></div></div>`);
    const t = ticks(l), all = r => rub(r.reduce((a, x) => a + fitSum(x[1]), 0)), part = k => { const n = l.filter(e => e.m?.[S()]?.m === k).length; return n && n < l.length ? `Сейчас у ${n} из ${l.length}` : MODES[k][1]; };
    const wh = dressMany(l, S(), t.m, true), no = wh.reduce((a, [p, f]) => a + lost(p, S(), f).length, 0), mine = l.map(e => [e, ownOf(e, S())]).filter(x => x[1]);
    const boxes = tick('now', t.st, all(wh), no ? `${pl(no, 'вещи', 'вещей', 'вещей')} нет на складе` : MODES.now[1]) + STYLES.map(k => tick(k, t.m === k, all(dressMany(l, S(), k, t.st)), part(k))).join('')
      + tick('own', t.own, mine.length ? all(mine) : '–', mine.length ? (mine.length < l.length ? `Есть у ${mine.length} из ${l.length}` : MODES.own[1]) : 'Появится, когда поменяете вещь у сотрудника', !mine.length);
    v.innerHTML = tabs('') + `<section class="bulk"><div class="bl"><div class="seg" role="group" aria-label="Сезон">${[['л', 'Лето'], ['з', 'Зима']].map(([k, t]) => `<button data-season="${k}" class="${S() === k ? 'on' : ''}">${t}</button>`).join('')}</div><label class="inl">Кого одеваем<select id="pj">${opts([['', `Всех, ${c.people.length}`], ...jobs.map(j => [j, `${JOBS[j].n}, ${c.people.filter(e => e.job === j).length}`])], PS.job)}</select></label></div>
        <h2>Одеть ${l.length === c.people.length ? 'всех' : pl(l.length, 'человека', 'человек', 'человек')} одной галочкой</h2><div class="modes big five" role="group" aria-label="Одеть автоматически">${boxes}</div><p class="note">«Из наличия» можно отметить вместе с другой галочкой. Отдельные вещи меняются на странице сотрудника, и набор сохраняется как его свой вариант.</p></section>
      <div class="ptools"><input type="search" id="pq" placeholder="Найти по имени, должности, участку" value="${esc(PS.q)}" aria-label="Поиск сотрудника"><button class="btn ghost" data-a="new">Добавить сотрудника</button><button class="btn ghost" data-a="xls">Скачать список</button></div>
      <div class="people">${l.slice(0, PS.n).map(row).join('') || '<p>Никого не нашлось.</p>'}</div>${l.length > PS.n ? `<div class="more"><button class="btn ghost big" data-a="more">Показать ещё</button></div>` : ''}
      <div class="sticky"><div><small>Одеты ${dressed.length} из ${l.length}, ${S() === 'л' ? 'лето' : 'зима'}</small><b>${rub(sum)}</b></div><a class="btn big" href="#/company/order">Сводный заказ</a></div>`;
  };
  draw();
  const save = () => { Co.set(c); const y = scrollY; draw(); scrollTo(0, y); };
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.closest('[data-id]')?.dataset.id;
    if (b.dataset.co === 'edit') return companyForm();
    if (b.dataset.season) { PS.season = b.dataset.season; draw(); }
    if (b.dataset.mode) {
      const k = b.dataset.mode, l = sel(), t = ticks(l); let n = 0, name = MODES.own[0];
      if (k === 'own' && !t.own) for (const p of l) { const f = ownOf(p, S()); if (f) { setFit(p, S(), f, 'own'); n++; } }
      else {
        const x = flipTick(t.own && k === 'own' ? 'own' : t.m, t.st, k); name = [x.st && MODES.now[0], x.m && MODES[x.m][0]].filter(Boolean).join(', ');
        if (x.m || x.st) for (const [p, f] of dressMany(l, S(), x.m, x.st)) { setFit(p, S(), f, x.m, x.st); n++; }
        else for (const p of l) p.m = { ...p.m, [S()]: { m: '', st: false } };
      }
      save(); $(`.bulk [data-mode="${k}"]`)?.focus({ preventScroll: true });
      if (n) toast(`${name}: ${plural(n, 'одет', 'одеты', 'одеты')} ${pl(n, 'человек', 'человека', 'человек')}`, ['Сводный заказ', '#/company/order']);
    }
    if (b.dataset.a === 'new') personForm({ id: '', name: '', pos: '', job: 'worker', sex: 'м', height: '', size: '', shoe: '', glove: '', req: [], fit: {} });
    if (b.dataset.a === 'edit') personForm(c.people.find(x => x.id === id));
    if (b.dataset.a === 'more') { PS.n += 30; draw(); }
    if (b.dataset.a === 'xls') IO.save(IO.write([['ФИО', 'Должность', 'Участок', 'Пол', 'Рост', 'Размер одежды', 'Обувь', 'Перчатки', 'Требования', 'Лето, ₽', 'Зима, ₽'], ...c.people.map(x => [x.name, x.pos, x.dept || '', x.sex, x.height, x.size, x.shoe, x.glove, x.note || (x.req || []).map(r => REQ[r][0]).join(', '), fitSum(x.fit?.['л']), fitSum(x.fit?.['з'])])], [34, 26, 18, 6, 8, 14, 8, 10, 34, 12, 12]), `Сотрудники ${today()}.xlsx`);
  };
  v.onchange = e => { if (e.target.id === 'pj') { PS.job = e.target.value; PS.n = 30; draw(); } };
  v.oninput = e => { if (e.target.id === 'pq') { PS.q = e.target.value; const at = e.target.selectionStart; draw(); const i = $('#pq'); i?.focus(); i?.setSelectionRange(at, at); } };
}
function personForm(e) {
  const c = Co.get(), isNew = !e.id;
  modal(`<h2>${isNew ? 'Новый сотрудник' : 'Данные сотрудника'}</h2><form class="f2 pform"><label class="w">ФИО<input name="name" required value="${esc(e.name)}"></label><label class="w">Должность, как у вас принято<input name="pos" value="${esc(e.pos || '')}" placeholder="Можно не заполнять"></label>${personFields(e)}<button class="btn big">${isNew ? 'Добавить и одеть' : 'Сохранить'}</button>${isNew ? '' : '<button type="button" class="lnk red" id="rm">Удалить сотрудника</button>'}</form>`, m => {
    const f = $('form', m); $('input[name=pos]', f).onchange = ev => { if (ev.target.value && isNew) $('select[name=job]', f).value = jobOf(ev.target.value); };
    $('input[name=height]', f).required = $('input[name=size]', f).required = $('input[name=shoe]', f).required = true;
    f.onsubmit = ev => {
      ev.preventDefault(); const old = e.size + e.height + e.shoe + e.glove + e.job + e.sex + (e.req || []).join(), n = readPerson(f, { ...e }); n.pos ||= JOBS[n.job].n;
      const changed = old !== n.size + n.height + n.shoe + n.glove + n.job + n.sex + n.req.join();
      if (isNew) { n.id = uid(); n.fit ||= {}; for (const s of ['л', 'з']) n.fit[s] ? refit(n, s) : setFit(n, s, dress(n, s, 'pop'), 'pop'); c.people.unshift(n); }
      else { if (n.job !== e.job) firstFit(n); else if (changed) for (const s of ['л', 'з']) if (n.fit?.[s]) refit(n, s); c.people = c.people.map(x => x.id === n.id ? n : x); }
      Co.set(c); closeModal(); if (isNew) location.hash = '#/company/person/' + n.id; else { route(); if (changed) toast('Комплект обновлён под новые данные'); }
    };
    if (!isNew) $('#rm', m).onclick = ev => { const b = ev.target; if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Нажмите ещё раз, чтобы удалить'; return; } c.people = c.people.filter(x => x.id !== e.id); Co.set(c); closeModal(); location.hash = '#/company'; route(); };
  });
}
function personPage(id) {
  const c = Co.get(), e = c.people.find(x => x.id === id); if (!e) return void (location.hash = '#/company');
  const i = c.people.indexOf(e), nx = c.people[(i + 1) % c.people.length], same = c.people.filter(x => x.job === e.job && x !== e); document.title = e.name;
  view().innerHTML = `<div class="wrap page"><div class="phd"><a class="lnk" href="#/company">Все сотрудники</a>${c.people.length > 1 ? `<a class="lnk" href="#/company/person/${nx.id}">Следующий: ${esc(nx.name)}</a>` : ''}</div><h1>${esc(e.name)}</h1><p class="lead">${esc(e.pos)}. ${[e.size && 'Одежда ' + e.size, e.height && 'рост ' + e.height, e.shoe && 'обувь ' + e.shoe, ...(e.req || []).map(r => REQ[r][0].toLowerCase())].filter(Boolean).map(esc).join(', ')}. <button class="lnk" id="ed">Изменить</button></p>${lack(e).length ? `<p class="warnb">Не указано: ${lack(e).join(', ')}. Подбор пока приблизительный.</p>` : ''}<div id="dr"></div>
    <div class="dact"><button class="btn big" id="cart1">Комплект в корзину</button>${same.length ? `<button class="btn big ghost" id="same">Одеть так же: ${esc(JOBS[e.job].n)}, ещё ${same.length}</button>` : ''}<span class="saved" id="sv">Изменения сохраняются сами</span></div><p class="note">Подбор ориентировочный. Сверьте комплект с нормами выдачи и оценкой рисков на вашем предприятии.</p></div>`;
  e.fit ||= {};
  const keep = () => { setFit(e, d.season, d.fit, d.mode, d.stock); Co.set(c); };
  const was = s => Object.keys(e.fit[s] || {}).length ? { fit: e.m?.[s]?.m === 'own' && ownOf(e, s) || e.fit[s], mode: e.m?.[s]?.m || '', stock: !!e.m?.[s]?.st } : null;
  const d = new Dresser($('#dr'), { e, season: PS.season, logo: c.logo, ...(was(PS.season) || { mode: 'pop' }), saved: was, own: { get: s => ownOf(e, s), set: (s, f) => { e.own = { ...e.own, [s]: f }; } }, onseason: s => PS.season = s, onchange: () => keep() });
  keep();
  $('#ed').onclick = () => personForm(e);
  $('#cart1').onclick = () => { Object.values(d.fit).forEach(it => addCart(it.id, it.z, 1, e.name)); saveCart(); toast('Комплект добавлен в корзину', ['Открыть корзину', '#/cart']); };
  if ($('#same')) $('#same').onclick = () => {
    let miss = 0; for (const x of same) { const f = {}; for (const [z, it] of Object.entries(d.fit)) { const p = BY.get(it.id), s = sizeFor(p, x); if (s) f[z] = { id: p.id, z: s.z[3] }; else miss++; } setFit(x, d.season, f, d.mode, d.stock); }
    Co.set(c); toast(`Одели ещё ${pl(same.length, 'человека', 'человек', 'человек')}${miss ? `. Не нашлось размера: ${pl(miss, 'вещь', 'вещи', 'вещей')}` : ''}`, ['К списку', '#/company']);
  };
}

/* ---------- загрузка списка ---------- */
function importPage() {
  const v = document.createElement('div'); v.className = 'wrap page'; view().replaceChildren(v); let D = null;
  const start = () => {
    v.innerHTML = tabs('import') + `<div class="two top imp"><div><label class="drop xl" id="dz"><input type="file" accept=".xlsx,.docx,.csv,.txt,.tsv,.ods,.xls,.doc"><b>Выберите файл или перетащите сюда</b><span>Excel (.xlsx), Word (.docx), OpenDocument (.ods), CSV</span></label><p class="note">Файл читается прямо в браузере и никуда не отправляется.</p><h3>Или вставьте строки из таблицы</h3><textarea id="ta" rows="6" placeholder="Иванов Иван&#9;Сварщик&#9;52-54&#9;178&#9;43"></textarea><button class="btn" id="tg">Разобрать текст</button></div>
      <div><h2>Что должно быть в таблице</h2><p>Должность, размер одежды, рост и размер обуви. Порядок колонок любой. Можно добавить требования: «высота», «шум», «пыль», «сигнальная одежда».</p><p>Если вместо фамилий у вас количество, например «Монтажник, 52-54, 12 чел.», это тоже подойдёт.</p><div class="row"><button class="btn ghost" id="tpl">Скачать образец таблицы</button><button class="btn ghost" id="smp">Показать на примере</button></div></div></div>`;
    const take = r => { D = detect(r); if (!D.body.length) return toast('В файле не нашлось строк с людьми'); map(); };
    const file = async f => { if (!f) return; try { take(await IO.read(f)); } catch (e) { modal(`<h2>Файл не прочитался</h2><p>${esc(IO.why(e))}</p><button class="btn" onclick="closeModal()">Понятно</button>`); } };
    $('#dz input').onchange = e => file(e.target.files[0]); dropZone($('#dz'), file);
    $('#tg').onclick = () => $('#ta').value.trim() ? take(IO.text($('#ta').value)) : toast('Сначала вставьте строки');
    $('#smp').onclick = () => take(IO.text(SAMPLE)); $('#tpl').onclick = () => IO.save(IO.write(IO.text(SAMPLE), [34, 24, 6, 8, 16, 8, 10, 34]), 'Образец списка сотрудников.xlsx');
  };
  const map = () => {
    const P = toPeople(D), bad = P.filter(e => lack(e).length);
    v.innerHTML = tabs('import') + `<h2>${P.length ? `Нашли ${pl(P.length, 'человека', 'человека', 'человек')}` : 'Люди пока не распознаны'}</h2><p>Проверьте, правильно ли названы колонки. Если что-то не так, выберите другое значение.</p>
      <div class="scroll"><table class="tb mapt"><thead><tr>${D.map.map((k, i) => `<th><select data-i="${i}" class="${k ? '' : 'no'}" aria-label="Что в колонке ${i + 1}">${opts([['', 'Не использовать'], ...Object.entries(COLS).map(([k, c]) => [k, c[0]])], k)}</select>${D.head ? `<small>${esc(D.head[i])}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${D.body.slice(0, 6).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${D.body.length > 6 ? `<p class="note">Показаны первые 6 строк из ${D.body.length}.</p>` : ''}
      ${P.length ? `<h2>Как сайт понял должности</h2><div class="jm">${[...new Set(P.map(e => e.pos))].slice(0, 40).map(p => `<label><span>${esc(p)}</span><select data-pos="${esc(p)}">${opts(Object.entries(JOBS).map(([k, j]) => [k, j.n]), D.jobs?.[p] || jobOf(p))}</select></label>`).join('')}</div>` : ''}
      ${bad.length ? `<p class="warnb">${pl(bad.length, 'человеку', 'людям', 'людям')} не хватает размеров: ${esc(bad.slice(0, 5).map(e => e.name).join(', '))}${bad.length > 5 ? ' и другим' : ''}. Их можно добавить сейчас и дополнить потом.</p>` : ''}
      <div class="row"><button class="btn big" id="go" ${P.length ? '' : 'disabled'}>Добавить и одеть всех</button><button class="btn big ghost" id="bk">Другой файл</button></div>`;
    $('.mapt').onchange = e => { const i = +e.target.dataset.i, k = e.target.value; if (k && k !== 'name') D.map = D.map.map(x => x === k ? '' : x); D.map[i] = k; map(); };
    if ($('.jm')) $('.jm').onchange = e => { (D.jobs ||= {})[e.target.dataset.pos] = e.target.value; };
    $('#bk').onclick = start;
    $('#go').onclick = () => {
      const c = Co.get(), add = toPeople(D); add.forEach(e => { if (D.jobs?.[e.pos]) e.job = D.jobs[e.pos]; firstFit(e); });
      const key = e => norm(e.name + e.pos), old = new Map(c.people.map(e => [key(e), e])); let upd = 0;
      for (const e of add) { const o = old.get(key(e)); if (o && !/\d$/.test(e.name)) { const same = o.job === e.job && o.fit, { fit, m, ...data } = e; Object.assign(o, data, { id: o.id }); if (same) ['л', 'з'].forEach(s => o.fit[s] && refit(o, s)); else Object.assign(o, { fit, m }); upd++; } else c.people.push(e); }
      Co.set(c); location.hash = '#/company'; toast(`Добавлено: ${add.length - upd}${upd ? `, обновлено: ${upd}` : ''}. Всем подобран комплект`);
    };
  };
  start(); v.addEventListener('click', e => { if (e.target.dataset.co === 'edit') companyForm(); });
}

/* ---------- сводный заказ ---------- */
let OS = { s: '', job: '' };
function orderPage() {
  const c = Co.get(), v = document.createElement('div'); v.className = 'wrap page'; view().replaceChildren(v); OS.s ||= PS.season;
  const draw = () => {
    const ss = OS.s === 'all' ? ['л', 'з'] : [OS.s], A = new Map(); let men = 0, sum = 0; const by = {};
    for (const e of c.people) { if (OS.job && e.job !== OS.job) continue; let one = 0; const once = new Set(); for (const s of ss) for (const [z, it] of Object.entries(e.fit?.[s] || {})) { const k = it.id + '|' + it.z; if (once.has(k)) continue; once.add(k); const x = A.get(k) || { id: it.id, z: it.z, n: 0, who: [], zone: z }; x.n++; x.who.push(e.name); A.set(k, x); one += price(BY.get(it.id)); } if (one) { men++; sum += one; (by[e.job] ||= [0, 0]); by[e.job][0]++; by[e.job][1] += one; } }
    const L = [...A.values()].sort((a, b) => Object.keys(ZONES).indexOf(a.zone) - Object.keys(ZONES).indexOf(b.zone) || a.id.localeCompare(b.id)), short = L.filter(x => line(x).q < x.n);
    v.list = L; let zone = '';
    v.innerHTML = tabs('order') + (c.people.length ? `<div class="bl"><div class="seg">${[['л', 'Лето'], ['з', 'Зима'], ['all', 'Весь год']].map(([k, t]) => `<button data-s="${k}" class="${OS.s === k ? 'on' : ''}">${t}</button>`).join('')}</div><label class="inl">Кому<select id="oj">${opts([['', 'Всем'], ...[...new Set(c.people.map(e => e.job))].map(j => [j, JOBS[j].n])], OS.job)}</select></label></div>
      <div class="facts3"><div><b>${rub(sum)}</b><span>на ${pl(men, 'человека', 'человека', 'человек')}</span></div><div><b>${men ? rub(sum / men) : '–'}</b><span>в среднем на одного</span></div><div><b>${L.length - short.length} из ${L.length}</b><span>позиций есть на складе полностью</span></div></div>
      ${Object.keys(by).length > 1 ? `<div class="bars">${Object.entries(by).sort((a, b) => b[1][1] - a[1][1]).map(([j, [n, s]]) => `<div><span>${JOBS[j].n}, ${n}</span><i><em style="width:${s / Math.max(...Object.values(by).map(x => x[1])) * 100}%"></em></i><b>${rub(s)}</b></div>`).join('')}</div>` : ''}
      <div class="row"><button class="btn big" id="tc">Всё в корзину</button><button class="btn big ghost" id="xl">Скачать в Excel</button><button class="btn big ghost" id="xp">Ведомость по людям</button></div>
      <div class="scroll"><table class="tb"><thead><tr><th></th><th>Товар</th><th>Размер</th><th class="r">Кол-во</th><th class="r">Сумма</th><th>Наличие</th></tr></thead><tbody>${L.map(x => { const { p, z, q } = line(x), h = x.zone !== zone ? `<tr class="gr"><td colspan="6">${ZONES[zone = x.zone]}</td></tr>` : ''; return h + `<tr><td class="ti">${pic(p)}</td><td><a href="#/p/${p.id}">${esc(p.n)}</a><small>${esc(x.who.slice(0, 3).join(', '))}${x.who.length > 3 ? ` и ещё ${x.who.length - 3}` : ''}</small></td><td>${esc(sizeLabel(z))}</td><td class="r">${x.n}</td><td class="r">${rub(price(p) * x.n)}</td><td><span class="st ${q >= x.n ? 'ok' : 'wait'}">${q >= x.n ? 'Есть' : q > 0 ? `Не хватает ${x.n - q}` : 'Под заказ'}</span></td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty"><h2>Сначала добавьте сотрудников</h2><a class="btn big" href="#/company/import">Загрузить список</a></div>');
  };
  draw();
  v.onclick = e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.co) return companyForm(); if (b.dataset.s) { OS.s = b.dataset.s; draw(); }
    if (b.id === 'tc') { v.list.forEach(x => { const h = CART.find(k => k.id === x.id && String(k.z) === String(x.z)); if (h) { h.n += x.n; h.who = [...new Set([...h.who, ...x.who])]; } else CART.push({ id: x.id, z: x.z, n: x.n, who: x.who }); }); saveCart(); location.hash = '#/cart'; }
    if (b.id === 'xl') orderXlsx(v.list, 'Сводный заказ');
    if (b.id === 'xp') { const ss = OS.s === 'all' ? ['л', 'з'] : [OS.s], R = [['ФИО', 'Должность', 'Сезон', 'Что выдать', 'Наименование', 'Размер', 'Цена, ₽', 'Дата выдачи', 'Подпись']]; for (const p of c.people) if (!OS.job || p.job === OS.job) for (const s of ss) for (const [z, it] of Object.entries(p.fit?.[s] || {})) { const o = offer(it); R.push([p.name, p.pos, s === 'л' ? 'Лето' : 'Зима', ZONES[z], o.p.n, sizeLabel(o.z), price(o.p), '', '']); } IO.save(IO.write(R, [32, 24, 8, 20, 60, 22, 12, 14, 14]), `Ведомость выдачи ${today()}.xlsx`); }
  };
  v.onchange = e => { if (e.target.id === 'oj') { OS.job = e.target.value; draw(); } };
}
function historyPage() {
  const o = Store.get('orders', []);
  view().innerHTML = `<div class="wrap page">${tabs('history')}${o.length ? o.map((x, i) => `<div class="ord"><div><b>${x.id}</b><span>${x.date}, ${esc(x.way)}</span></div><span class="st">${esc(x.state)}</span><strong>${rub(x.sum)}</strong><button class="btn ghost" data-r="${i}">Повторить заказ</button></div>`).join('') : '<div class="empty"><h2>Заявок пока нет</h2><p>После первой заявки её можно будет повторить одной кнопкой.</p></div>'}</div>`;
  $$('[data-r]').forEach(b => b.onclick = () => { o[b.dataset.r].items.forEach(c => { addCart(c.id, c.z, c.n); }); saveCart(); location.hash = '#/cart'; });
}
