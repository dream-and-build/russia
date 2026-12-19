/* «Одевалка»: человек в центре, по бокам зоны тела, вещи листаются влево и вправо */
class Dresser {
  constructor(el, o) {
    Object.assign(this, { el, season: 'л', mode: 'pop', stock: false, compact: false, logo: '', focus: 'top' }, o);
    this.mem = {}; this.fit = o.fit || dress(this.e, this.season, this.mode || 'pop', { stock: this.stock });
    el.classList.add('dresser'); if (this.compact) el.classList.add('mini');
    el.onclick = ev => this.click(ev); el.onkeydown = ev => this.key(ev); this.swipe(); this.draw();
  }
  zones() { const z = zonesFor(this.e, this.season); for (const k of Object.keys(this.fit)) if (!z.need.includes(k) && !z.opt.includes(k)) z.opt.push(k); return z; }
  list(z) { return choices(this.e, this.season, z, { stock: this.stock }).sort(SORT.cheap); }
  /* надевает то, что отмечено галочками */
  wear() {
    const own = this.mode === 'own' && this.own?.get(this.season);
    if (this.mode === 'own' && !own) this.mode = 'pop';
    this.fit = own || dress(this.e, this.season, this.mode || 'pop', { stock: this.stock });
  }
  /* изменились данные человека: те же галочки, новые размеры */
  refresh(newJob) {
    this.mem = {}; if (newJob && !this.mode && !this.stock) this.mode = 'pop';
    if (!this.mode && !this.stock) this.fit = refitTo(this.fit, this.e); else this.wear(); this.changed();
  }
  tick(k) {
    const n = flipTick(this.mode, this.stock, k); this.mode = n.m; this.stock = n.st;
    if (n.m || n.st) this.wear(); this.changed();
  }
  /* человек поменял вещь сам: галочки снимаются, набор становится своим вариантом */
  manual() {
    const s = this.season, old = this.mode !== 'own' && this.own?.get(s); this.mode = 'own'; this.stock = false; this.own?.set(s, this.fit); this.changed();
    if (old && !sameFit(old, this.fit)) toast('Это теперь ваш свой вариант', ['Вернуть прежний', () => { this.own.set(s, old); if (this.season === s && this.mode === 'own') { this.fit = old; this.changed(); } else delete this.mem[s]; }]);
  }
  changed() { this.draw(); this.onchange?.(this.fit); }
  step(z, d) {
    const l = this.list(z); if (!l.length) return;
    const i = l.findIndex(x => x.p.id === this.fit[z]?.id), n = i < 0 ? 0 : (i + d + l.length) % l.length;
    this.put(z, l[n]);
  }
  put(z, x) {
    const had = this.fit.top && BY.get(this.fit.top.id);
    this.fit = { ...this.fit, [z]: pack(x) }; this.focus = z; this.dir = z;
    if (z === 'top') {
      if (SUIT(x.p)) delete this.fit.legs;
      else if (!this.fit.legs && (!had || SUIT(had)) && x.p.f.t !== 'robe' && x.p.f.t !== 'apron') { const l = choices(this.e, this.season, 'legs', { stock: this.stock }).sort(SORT[this.mode] || SORT.pop); if (l[0]) this.fit.legs = pack(l[0]); }
    }
    this.manual();
  }
  click(ev) {
    const b = ev.target.closest('[data-do]');
    if (b) {
      const z = b.dataset.zone, a = b.dataset.do;
      if (a === 'prev') this.step(z, -1); if (a === 'next') this.step(z, 1);
      if (a === 'add') { const l = this.list(z).sort(SORT.pop); if (l.length) this.put(z, l[0]); else toast('Для этих условий в каталоге нет подходящей вещи'); }
      if (a === 'del') { delete this.fit[z]; this.fit = { ...this.fit }; this.manual(); }
      if (a === 'mode') { const k = b.dataset.mode; this.tick(k); $(`[data-mode="${k}"]`, this.el)?.focus({ preventScroll: true }); }
      if (a === 'season' && b.dataset.season !== this.season) {
        this.mem[this.season] = { fit: this.fit, mode: this.mode, stock: this.stock }; this.season = b.dataset.season; this.onseason?.(this.season);
        const was = this.mem[this.season] || this.saved?.(this.season); if (was) Object.assign(this, was); else { if (!this.mode && !this.stock) this.mode = 'pop'; this.wear(); }
        this.changed();
      }
      if (a === 'all') this.picker(z);
      return;
    }
    const g = ev.target.closest('.fig [data-z]');
    if (g) { const m = { head: 'eyes', hat: 'head', torso: 'top', body: 'top' }, z = m[g.dataset.z] || g.dataset.z; this.focus = this.fit[z] ? z : 'top'; this.draw(); $(`[data-slot="${this.focus}"]`, this.el)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
  }
  key(ev) { const s = ev.target.closest('[data-slot]'); if (!s || !/^Arrow(Left|Right)$/.test(ev.key)) return; ev.preventDefault(); const z = s.dataset.slot; this.step(z, ev.key === 'ArrowLeft' ? -1 : 1); $(`[data-slot="${z}"]`, this.el)?.focus(); }
  swipe() {
    let x, y, z;
    this.el.addEventListener('touchstart', e => { const s = e.target.closest('[data-slot],[data-z]'); z = s && (s.dataset.slot || ({ hat: 'head', head: 'eyes', torso: 'top', body: 'top' })[s.dataset.z] || s.dataset.z); x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    this.el.addEventListener('touchend', e => { if (!z) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) this.step(z, dx < 0 ? 1 : -1); }, { passive: true });
  }
  slot(z, need) {
    const it = this.fit[z], o = it && offer(it), top = this.fit.top && BY.get(this.fit.top.id);
    if (z === 'legs' && top && SUIT(top)) return `<div class="slot inc" data-slot="legs"><span class="zi">${ZICON.legs}</span><span><b>${ZONES.legs}</b><small>${top.f.full ? 'Комбинезон закрывает всё тело' : top.f.suit === 'bib' ? 'Полукомбинезон входит в костюм' : 'Входят в костюм'}</small></span></div>`;
    if (!o) return need && !this.list(z).length
      ? `<div class="slot inc"><span class="zi">${ZICON[z]}</span><span><b>${ZONES[z]}</b><small>${this.stock ? 'Нет в наличии в нужном размере' : 'Подберёт менеджер'}</small></span></div>`
      : `<button class="slot add" data-slot="${z}" data-do="add" data-zone="${z}"><span class="zi">${ZICON[z]}</span><span><b>${ZONES[z]}</b><small>Добавить</small></span><i>+</i></button>`;
    const l = this.list(z), i = l.findIndex(x => x.p.id === it.id), q = qty(o.p, o.z);
    return `<div class="slot on${this.focus === z ? ' hot' : ''}${this.dir === z ? ' flip' : ''}" data-slot="${z}" tabindex="0" aria-label="${ZONES[z]}: ${esc(o.p.n)}">
      <button class="ar" data-do="prev" data-zone="${z}" aria-label="${ZONES[z]}: дешевле">‹</button>
      <a class="ph" href="#/p/${o.p.id}" title="Открыть товар">${pic(o.p)}</a>
      <div class="tx"><span class="zn">${ZONES[z]}<em>${i + 1 || 1} из ${l.length || 1}</em></span><b>${esc(o.p.n)}</b>
        <span class="pr"><strong>${rub(price(o.p))}</strong>${stockTag(q, o.z)}</span></div>
      <button class="ar" data-do="next" data-zone="${z}" aria-label="${ZONES[z]}: дороже">›</button>
      <button class="all" data-do="all" data-zone="${z}">Все варианты</button>
      <button class="x" data-do="del" data-zone="${z}" aria-label="Снять: ${ZONES[z]}">×</button></div>`;
  }
  picker(z) {
    const l = this.list(z);
    modal(`<h2>${ZONES[z]}: ${pl(l.length, 'вариант', 'варианта', 'вариантов')}</h2><div class="picks">${l.map(x => `<button class="pick${x.p.id === this.fit[z]?.id ? ' on' : ''}" data-id="${x.p.id}">${pic(x.p)}<b>${esc(x.p.n)}</b><strong>${rub(price(x.p))}</strong>${stockTag(x.s.qty, x.s.z)}</button>`).join('')}</div>`, m => {
      m.onclick = e => { const b = e.target.closest('.pick'); if (b) { this.put(z, l.find(x => x.p.id === b.dataset.id)); closeModal(); } };
    }, 'wide');
  }
  draw() {
    const { need, opt } = this.zones(), on = z => need.includes(z) || opt.includes(z), sum = fitSum(this.fit), n = Object.keys(this.fit).length;
    const col = a => a.filter(on).map(z => this.slot(z, need.includes(z))).join('');
    const late = Object.values(this.fit).filter(it => { const o = offer(it); return qty(o.p, o.z) < 1; }).length;
    const st = this.stock, style = STYLES.includes(this.mode) ? this.mode : 'pop', wh = dress(this.e, this.season, style, { stock: true }), no = lost(this.e, this.season, wh), own = this.own?.get(this.season);
    const cost = f => Object.keys(f).length ? rub(fitSum(f)) : 'нет';
    const modes = `<div class="modes${this.own ? ' five' : ''}" role="group" aria-label="Одеть автоматически">${tick('now', st, cost(wh), no.length ? 'нет: ' + no.map(z => ZONES[z].toLowerCase()).join(', ') : '')}${STYLES.map(k => tick(k, this.mode === k, cost(dress(this.e, this.season, k, { stock: st })), '')).join('')}${this.own ? tick('own', this.mode === 'own', own ? cost(own) : '–', own ? '' : 'появится, когда поменяете вещь', !own) : ''}</div>`;
    const seas = `<div class="seg" role="group" aria-label="Сезон">${[['л', 'Лето'], ['з', 'Зима']].map(([k, t]) => `<button data-do="season" data-season="${k}" class="${this.season === k ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const fig = Fig.draw(look(this.e, this.fit, this.logo), this.season === 'з' ? 'cold' : '');
    const y = this.el.querySelector('.slots')?.scrollTop;
    this.el.innerHTML = this.compact
      ? `<div class="stage">${fig}<div class="hz">${['head', 'top', 'hands', 'feet'].map(z => `<div class="hzr ${z}"><button data-do="prev" data-zone="${z}" aria-label="${ZONES[z]}: дешевле">‹</button><button data-do="next" data-zone="${z}" aria-label="${ZONES[z]}: дороже">›</button></div>`).join('')}</div></div>
         <div class="minibar">${seas}<div class="sum"><small>${esc(JOBS[this.e.job].n)}, ${pl(n, 'вещь', 'вещи', 'вещей')}</small><b>${rub(sum)}</b></div></div>${modes}`
      : `<div class="dtop">${seas}${modes}</div>
         <div class="dgrid"><div class="col l">${col(LEFT)}</div><div class="stage">${fig}<div class="tag"><small>${pl(n, 'вещь', 'вещи', 'вещей')} на сотрудника</small><b>${rub(sum)}</b><span class="${late ? 'wait' : 'ok'}">${late ? `${pl(late, 'вещь', 'вещи', 'вещей')} под заказ, до 10 рабочих дней` : 'Всё есть на складе'}</span></div></div><div class="col r">${col(RIGHT)}</div></div>`;
    this.dir = null;
  }
}
const stockTag = (q, z) => { const n = noSize(z) ? '' : sizeLabel(z); return q > 0 ? `<span class="st ok">${n ? esc(n) + (String(z[3]).startsWith('x') ? ', в наличии' : `: ${q} шт.`) : String(z[3]).startsWith('x') ? 'В наличии' : `В наличии ${q} шт.`}</span>` : `<span class="st wait">${n ? esc(n) + ': под заказ' : 'Под заказ'}</span>`; };

function modal(html, init, cls = '') {
  closeModal(); const d = document.createElement('dialog'); d.className = 'modal ' + cls; d.innerHTML = `<button class="mx" aria-label="Закрыть">×</button><div class="mb">${html}</div>`;
  document.body.append(d); d.showModal(); $('.mx', d).onclick = closeModal; d.addEventListener('click', e => { if (e.target === d) closeModal(); }); d.addEventListener('close', () => d.remove()); init?.($('.mb', d)); return d;
}
const closeModal = () => $$('dialog.modal').forEach(d => { d.close(); d.remove(); });
