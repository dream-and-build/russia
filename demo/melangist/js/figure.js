/* Рисованный сотрудник: каждая вещь – отдельный слой, цвет берётся с фотографии товара */
const Fig = (() => {
  const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const x = hx(a), y = hx(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
  const dk = (c, k = .22) => mix(c, '#0b0f14', k), lt = (c, k = .22) => mix(c, '#ffffff', k);
  const lum = c => { const [r, g, b] = hx(c); return (r * 3 + g * 6 + b) / 2550; };
  const both = s => s + `<g transform="matrix(-1 0 0 1 360 0)">${s}</g>`;
  const REF = '#dfe4e3';
  let uid = 0;

  const TORSO = 'M146 150C126 156 108 162 100 182L106 384Q180 400 254 384L260 182C252 162 234 156 214 150Q180 170 146 150Z';
  const ARM = 'M108 168C84 178 76 214 70 262L54 376Q70 392 94 386L108 296L122 214Z';
  const LEG = 'M108 352L102 692Q130 704 166 694L178 452L180 440V352Z';

  function body(o) {
    const s = '#e3b38d', sh = '#cf9a74', under = '#c9ced1';
    return both(`<path d="M106 178C88 186 80 216 74 262L60 374Q58 398 62 418Q68 434 80 432Q92 428 92 404L104 296L120 214Z" fill="${s}"/>
      <path d="M118 372L112 690Q114 728 100 738L158 738Q160 720 160 690L178 452V372Z" fill="${under}"/>`) +
      `<path d="M148 152C128 158 114 164 108 182L114 384Q180 396 246 384L252 182C246 164 232 158 212 152Q180 172 148 152Z" fill="${under}"/>
      <path d="M180 160Q214 168 252 182L246 384Q212 392 180 392Z" fill="#b5bbbf"/>
      <path d="M162 120V152Q180 172 198 152V120Z" fill="${sh}"/>`;
  }
  function head(o) {
    const s = '#e9bb96', sh = '#d7a17b', hair = o.sex === 'ж' ? '#5b3826' : '#3a2c24';
    return `${o.sex === 'ж' ? `<path d="M138 92Q132 40 180 40Q228 40 222 92Q228 130 218 146L202 146L158 146L142 146Q132 130 138 92Z" fill="${hair}"/>` : ''}
      <ellipse cx="140" cy="100" rx="8" ry="12" fill="${sh}"/><ellipse cx="220" cy="100" rx="8" ry="12" fill="${sh}"/>
      <path d="M142 86Q142 48 180 48Q218 48 218 86Q220 126 200 142Q180 154 160 142Q140 126 142 86Z" fill="${s}"/>
      <path d="M180 48Q218 48 218 86Q220 126 200 142Q190 149 180 150Q204 128 200 92Q198 62 180 48Z" fill="${sh}" opacity=".55"/>
      <path d="${o.sex === 'ж' ? 'M141 92Q138 44 180 44Q222 44 219 92Q214 70 188 64Q156 66 141 92Z' : 'M141 88Q136 42 180 42Q224 42 219 88Q214 68 200 66Q172 70 152 64Q143 72 141 88Z'}" fill="${hair}"/>
      <path d="M156 87q8-5 16 0M188 87q8-5 16 0" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="164" cy="98" r="3.4" fill="#22262a"/><circle cx="196" cy="98" r="3.4" fill="#22262a"/>
      <path d="M180 100q5 12-2 15" stroke="${sh}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M168 128q12 8 24 0" stroke="#9c5b45" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  }
  function legs(g) {
    const c = g.c, d = dk(c), w = g.warm, bib = g.t === 'bib';
    return `<g ${w ? `stroke="${c}" stroke-width="9" stroke-linejoin="round"` : ''}>${`<path d="${LEG}" fill="${c}"/><g transform="matrix(-1 0 0 1 360 0)"><path d="${LEG}" fill="${c}"/></g>`}</g>
      <path d="M152 380Q168 520 154 696L166 694L178 452V372Z" fill="${d}" opacity=".6"/>
      <path d="M182 452L194 694Q230 704 258 692L252 352L226 356Q240 540 226 690Q212 560 182 452Z" fill="${d}" opacity=".75"/>
      ${both(`<path d="M116 505Q138 512 164 504L162 566Q138 574 113 566Z" fill="${g.c2 || d}" opacity=".9"/><path d="M110 420l22 6v46l-24-4z" fill="${d}" opacity=".55"/>
      ${g.refl ? `<path d="M106 600Q134 608 168 600V616Q134 624 105 616Z" fill="${REF}"/>` : ''}`)}
      ${bib ? `<path d="M128 388L136 236Q180 248 224 236L232 388Z" fill="${c}"/><path d="M180 243Q204 243 224 236L232 388H180Z" fill="${d}" opacity=".5"/>${both(`<path d="M138 240L148 152L160 156L152 244Z" fill="${dk(c, .35)}"/>`)}<rect x="158" y="262" width="44" height="38" rx="4" fill="${d}"/>` : ''}`;
  }
  function top(g, o) {
    const c = g.c, d = dk(c), e = g.c2 || d, w = g.warm, id = 'f' + (++uid);
    const seam = lum(c) < .25 ? lt(c, .28) : dk(c, .35);
    if (g.t === 'tee') return both(`<path d="M108 168C90 176 84 204 80 240Q98 250 114 246L122 214Z" fill="${c}"/>`) + `<path d="${TORSO}" fill="${c}"/><path d="M180 164Q214 162 260 182L254 384Q214 394 180 395Z" fill="${d}" opacity=".5"/><path d="M154 152Q180 182 206 152" stroke="${dk(c, .35)}" stroke-width="6" fill="none"/>${logo(o, 206, 214)}`;
    const long = g.t === 'robe', H = long ? 'M146 150C126 156 108 162 100 182L104 384L92 540Q180 558 268 540L256 384L260 182C252 162 234 156 214 150Q180 170 146 150Z' : TORSO;
    const arms = g.t === 'vest' || g.t === 'apron' ? '' : both(`<path d="${ARM}" fill="${c}"/><path d="M96 200Q84 300 78 388L94 386L108 296L122 214Z" fill="${d}" opacity=".7"/>
      <path d="M57 356Q74 370 98 362L94 386Q70 392 54 376Z" fill="${e}"/>${g.refl ? `<path d="M74 246Q94 254 116 248L113 266Q92 270 71 263Z" fill="${REF}"/>` : ''}`);
    const yoke = g.t === 'apron' ? '' : `<path d="M146 150C126 156 108 162 100 182L102 222Q180 240 258 222L260 182C252 162 234 156 214 150Q180 170 146 150Z" fill="${e}"/>`;
    const shape = g.t === 'apron' ? `<path d="M140 206Q180 216 220 206L232 300L246 520Q180 536 114 520L128 300Z" fill="${c}"/><path d="M180 211Q204 211 220 206L232 300L246 520Q214 530 180 530Z" fill="${d}" opacity=".45"/>${both(`<path d="M142 208L158 150L166 154L152 210Z" fill="${d}"/>`)}` : `<path d="${H}" fill="${c}"/>`;
    const bot = long ? 546 : 394;
    return `<defs><clipPath id="${id}"><path d="${H}"/></clipPath></defs>
      <g ${w ? `stroke="${c}" stroke-width="13" stroke-linejoin="round"` : ''}>${arms}${shape}</g>
      ${g.t === 'apron' ? '' : `<g clip-path="url(#${id})">${yoke}<path d="M180 140H280V560H180Z" fill="${d}" opacity=".42"/>
        ${w ? `<path d="M96 268Q180 284 264 268M96 322Q180 338 264 322" stroke="${dk(c, .4)}" stroke-width="3" fill="none" opacity=".7"/>` : ''}
        ${g.refl ? `<path d="M96 296Q180 312 264 296V316Q180 332 96 316Z" fill="${REF}"/>${g.t === 'vest' || g.sig ? `<path d="M128 150L132 300H148L144 150ZM232 150L228 300H212L216 150Z" fill="${REF}"/>` : ''}` : ''}</g>
        <path d="M180 160V${bot}" stroke="${seam}" stroke-width="3.5" ${long ? 'stroke-dasharray="3 22" stroke-linecap="round"' : ''}/>
        ${both(`<path d="M122 ${g.t === 'vest' ? 340 : 240}h38v${g.t === 'vest' ? 34 : 40}q-19 6-38 0z" fill="${dk(e, .12)}" opacity=".85"/><path d="M120 ${g.t === 'vest' ? 336 : 236}h42v10h-42z" fill="${dk(e, .3)}"/>`)}
        ${w ? `<path d="M140 158Q138 132 154 134Q180 168 206 134Q222 132 220 158Q200 186 180 188Q160 186 140 158Z" fill="${g.fur ? '#8d7a66' : dk(e, .25)}"/>` : `<path d="M146 152Q146 140 158 140L180 172L202 140Q214 140 214 152L190 186L180 174L170 186Z" fill="${dk(e, .2)}"/>`}`}
      ${logo(o, 221, g.t === 'apron' ? 260 : 207)}`;
  }
  const logo = (o, x, y) => o.logo ? `<image href="${o.logo}" x="${x - 19}" y="${y - 12}" width="38" height="24" preserveAspectRatio="xMidYMid meet"/>` : '';
  function hands(g) {
    const c = g.c, d = dk(c), cuff = g.c2 || d;
    const mitt = g.t === 'mitt', long = g.t === 'krag';
    return both(`<path d="M58 382Q48 404 52 424Q58 448 76 448Q94 446 97 418Q108 420 110 406Q110 396 100 390L96 380Z" fill="${c}"/>
      <path d="M80 384Q84 420 72 448Q94 448 97 418Q108 420 110 406Q110 396 100 390L96 380Z" fill="${d}" opacity=".6"/>
      ${mitt ? '' : `<path d="M62 446V422M72 448V422M82 446V420" stroke="${dk(c, .4)}" stroke-width="2.2"/>`}
      ${long ? `<path d="M52 322Q76 336 110 326L100 392Q76 400 55 388Z" fill="${cuff}"/><path d="M84 334L110 326L100 392L82 396Z" fill="${dk(cuff)}" opacity=".6"/>` : `<path d="M56 368Q74 382 99 376L98 394Q74 400 54 388Z" fill="${cuff}"/>`}`);
  }
  function feet(g) {
    const c = g.c, d = dk(c), sole = lum(c) < .3 ? '#5d6266' : '#2b2f33';
    const y = g.t === 'high' || g.t === 'valenok' ? 560 : g.t === 'shoe' || g.t === 'clog' ? 702 : 664;
    return both(`<path d="M${y < 600 ? 98 : 104} ${y}Q134 ${y + 10} ${y < 600 ? 170 : 167} ${y}L167 738H82Q80 722 103 708Z" fill="${c}"/>
      <path d="M146 ${y + 6}Q158 ${y + 6} ${y < 600 ? 170 : 167} ${y}L167 738H144Z" fill="${d}" opacity=".65"/>
      <path d="M78 732H168V744Q168 748 162 748H84Q76 748 76 740Z" fill="${g.t === 'valenok' ? d : sole}"/>
      ${g.t === 'boot' ? `<path d="M112 682h26M110 694h26M106 706h26" stroke="${lum(c) < .3 ? '#a9adb0' : '#2b2f33'}" stroke-width="3" stroke-linecap="round"/><path d="M102 ${y}Q134 ${y + 12} 169 ${y}V${y + 12}Q134 ${y + 22} 102 ${y + 12}Z" fill="${g.fur ? '#b9a78f' : d}"/>` : ''}
      ${g.t === 'high' && g.fur ? `<path d="M96 556Q134 568 172 556V572Q134 584 96 572Z" fill="#b9a78f"/>` : ''}`);
  }
  function hat(g) {
    const c = g.c, d = dk(c), l = lt(c, .35);
    if (g.t === 'helmet') return `<path d="M134 80Q132 22 180 22Q228 22 226 80Z" fill="${c}"/><path d="M180 22Q228 22 226 80H190Q208 46 180 22Z" fill="${d}" opacity=".55"/>
      <path d="M170 23Q180 18 190 23L192 78H168Z" fill="${l}" opacity=".55"/><path d="M124 80Q180 64 236 80Q244 92 230 92Q180 78 130 92Q116 92 124 80Z" fill="${c}"/><path d="M124 86Q180 70 236 86Q240 92 230 92Q180 78 130 92Q120 92 124 86Z" fill="${d}"/>${g.lamp ? '<rect x="164" y="44" width="32" height="24" rx="6" fill="#2b2f33"/><circle cx="180" cy="56" r="8" fill="#fff6c8"/>' : ''}`;
    if (g.t === 'ushanka') return `<path d="M136 76Q134 30 180 30Q226 30 224 76Z" fill="${c}"/><path d="M128 58Q180 44 232 58L232 88Q180 72 128 88Z" fill="${dk(c, .3)}"/>${both(`<path d="M128 84Q122 126 138 144Q150 142 148 118L146 84Z" fill="${dk(c, .3)}"/>`)}`;
    if (g.t === 'bala') return `<path fill-rule="evenodd" d="M136 92Q132 34 180 34Q228 34 224 92Q226 132 214 160H146Q134 132 136 92ZM152 86Q180 76 208 86Q212 112 200 116Q180 122 160 116Q148 112 152 86Z" fill="${c}"/><path d="M180 34Q228 34 224 92Q226 132 214 160H192Q216 120 206 84Q200 50 180 34Z" fill="${d}" opacity=".6"/>`;
    if (g.t === 'chef') return `<path d="M140 78V56Q120 40 138 22Q156 8 180 16Q204 8 222 22Q240 40 220 56V78Q180 68 140 78Z" fill="${c}"/><path d="M140 62Q180 52 220 62V78Q180 68 140 78Z" fill="${d}" opacity=".35"/>`;
    return `<path d="M136 84Q132 32 180 32Q228 32 224 84Q180 70 136 84Z" fill="${c}"/><path d="M180 32Q228 32 224 84Q210 78 196 76Q208 50 180 32Z" fill="${d}" opacity=".6"/>${g.t === 'cap' ? `<path d="M130 82Q180 66 230 82Q232 94 222 94Q180 80 138 94Q128 94 130 82Z" fill="${d}"/>` : `<path d="M134 68Q180 54 226 68V88Q180 74 134 88Z" fill="${d}"/>`}`;
  }
  function eyes(g) {
    if (g.t === 'weld') return `<path d="M134 62Q180 48 226 62L230 118Q222 158 180 166Q138 158 130 118Z" fill="${lum(g.c) > .8 ? '#2d3338' : g.c}"/><path d="M180 54Q206 54 226 62L230 118Q222 158 180 166Q206 116 180 54Z" fill="#000" opacity=".22"/><rect x="150" y="84" width="60" height="30" rx="5" fill="#10161b"/><rect x="154" y="88" width="52" height="22" rx="3" fill="#2f6b4a"/><path d="M158 106l14-16h8l-14 16z" fill="#8fd0ab" opacity=".5"/>`;
    const tint = g.c;
    if (g.t === 'full') return `<path d="M136 92h8M216 92h8" stroke="#22282d" stroke-width="8"/><path d="M144 84Q180 76 216 84Q222 98 212 112Q196 116 186 108H174Q164 116 148 112Q138 98 144 84Z" fill="${tint}" fill-opacity=".42" stroke="#22282d" stroke-width="5"/><path d="M154 106l10-18h7l-10 18z" fill="#fff" opacity=".7"/>`;
    return `<path d="M140 92h12M208 92h12M174 94h12" stroke="#22282d" stroke-width="4"/><path d="M148 88H176V100Q174 110 162 110Q150 110 148 100ZM184 88H212V100Q210 110 198 110Q186 110 184 100Z" fill="${tint}" fill-opacity=".45" stroke="#22282d" stroke-width="3.4"/><path d="M154 104l7-13h5l-7 13z" fill="#fff" opacity=".8"/>`;
  }
  const ears = (g, hatOn) => g.t === 'muff' ? `${hatOn ? '' : '<path d="M136 92Q136 34 180 34Q224 34 224 92" stroke="#2b2f33" stroke-width="7" fill="none"/>'}${both(`<rect x="122" y="80" width="22" height="42" rx="10" fill="${g.c}"/><rect x="138" y="84" width="8" height="34" rx="4" fill="#2b2f33"/>`)}` :
    both(`<circle cx="139" cy="102" r="6" fill="${g.c}"/>`) + (g.cord ? `<path d="M139 104Q146 176 180 178Q214 176 221 104" stroke="${g.c}" stroke-width="2.4" fill="none"/>` : '');
  function breath(g) {
    if (g.t === 'mask') return `<path d="M138 74Q180 60 222 74Q228 130 180 156Q132 130 138 74Z" fill="#9fc6d4" fill-opacity=".45" stroke="#2b2f33" stroke-width="7"/><circle cx="180" cy="140" r="14" fill="#2b2f33"/>${both('<circle cx="148" cy="142" r="13" fill="#4b5257"/>')}`;
    if (g.t === 'half') return `<path d="M142 104L156 116M218 104L204 116" stroke="#3a4046" stroke-width="4"/><path d="M158 112Q180 98 202 112Q208 140 180 150Q152 140 158 112Z" fill="${lum(g.c) > .85 ? '#8b949a' : g.c}"/>${both('<circle cx="150" cy="134" r="14" fill="#3a4046"/><circle cx="150" cy="134" r="8" fill="#e05a2b"/>')}`;
    return `<path d="M142 102L156 114M218 102L204 114" stroke="#d8c25a" stroke-width="3"/><path d="M154 112Q180 96 206 112Q210 138 180 150Q150 138 154 112Z" fill="${g.c}" stroke="#b9c0c3" stroke-width="1.5"/><path d="M180 104Q194 104 206 112Q210 138 180 150Z" fill="#8c979c" opacity=".25"/>${g.valve ? '<rect x="172" y="122" width="16" height="13" rx="4" fill="#3d6f9e"/>' : ''}`;
  }
  const harness = () => `<path d="M128 156L176 300L178 384M232 156L184 300L182 384M110 358Q180 376 250 358" stroke="#e2451c" stroke-width="10" fill="none"/><circle cx="180" cy="292" r="9" fill="#cfd5d7" stroke="#6f777c" stroke-width="3"/><rect x="168" y="360" width="24" height="16" rx="3" fill="#cfd5d7"/>`;

  function draw(o = {}, cls = '') {
    const p = o.parts || {}, weld = p.eyes?.t === 'weld';
    return `<svg class="fig ${cls}" viewBox="36 8 288 748" role="img" aria-label="Одетый сотрудник">
      <ellipse cx="180" cy="744" rx="118" ry="10" fill="#000" opacity=".16"/>
      <g data-z="body">${body(o)}</g>
      <g data-z="legs">${p.legs && !(p.feet && /high|valenok/.test(p.feet.t)) ? (p.feet ? `<g>${feet(p.feet)}</g>` : '') + legs(p.legs) : (p.legs ? legs(p.legs) : '') + (p.feet ? `<g>${feet(p.feet)}</g>` : '')}</g>
      <g data-z="head">${head(o)}${p.ears && p.ears.t !== 'muff' ? ears(p.ears) : ''}${p.eyes && !weld ? eyes(p.eyes) : ''}${p.breath ? breath(p.breath) : ''}</g>
      <g data-z="torso">${p.top ? top(p.top, o) : ''}${p.over ? top(p.over, {}) : ''}${p.extra ? harness() : ''}</g>
      <g data-z="hands">${p.hands ? hands(p.hands) : ''}</g>
      <g data-z="hat">${weld ? eyes(p.eyes) : ''}${p.hat && !(p.head && p.hat.t !== 'bala') ? hat(p.hat) : ''}${p.head ? hat(p.head) : ''}${p.ears?.t === 'muff' ? ears(p.ears, p.head || p.hat) : ''}</g>
    </svg>`;
  }
  return { draw, mix, dk, lt, lum };
})();
