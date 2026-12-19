/* Чтение и запись таблиц прямо в браузере: xlsx, docx, ods, csv. Файлы никуда не отправляются. */
const IO = (() => {
  const td = new TextDecoder('utf-8'), te = new TextEncoder();

  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf);
    let e = -1;
    for (let i = u.length - 22; i >= 0 && i > u.length - 70000; i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('bad-zip');
    const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = {};
    for (let i = 0; i < n; i++) {
      const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true),
        xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
      const name = td.decode(u.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/');
      out[name] = async () => {
        const s = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true), d = u.slice(s, s + cs);
        if (m === 0) return td.decode(d);
        const r = new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        return td.decode(await new Response(r).arrayBuffer());
      };
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  const all = (n, t) => [...n.getElementsByTagNameNS('*', t)];
  const colNo = r => { let n = 0; for (const c of r.replace(/\d/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

  async function xlsx(buf) {
    const z = await unzip(buf), ss = z['xl/sharedStrings.xml']
      ? all(xml(await z['xl/sharedStrings.xml']()), 'si').map(s => all(s, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const names = Object.keys(z).filter(k => /^xl\/worksheets\/[^/]+\.xml$/.test(k)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    const sheets = [];
    for (const k of names) {
      const rows = [];
      for (const r of all(xml(await z[k]()), 'row')) {
        const row = []; let next = 0;
        for (const c of all(r, 'c')) {
          const ref = c.getAttribute('r'), i = ref ? colNo(ref) : next, t = c.getAttribute('t'), val = all(c, 'v')[0];
          next = i + 1;
          row[i] = t === 's' ? ss[+val?.textContent] ?? '' : t === 'inlineStr' ? all(c, 't').map(x => x.textContent).join('') : val?.textContent ?? '';
        }
        rows.push(Array.from(row, x => String(x ?? '').trim()));
      }
      sheets.push(rows);
    }
    return sheets.sort((a, b) => b.length - a.length)[0] || [];
  }
  async function docx(buf) {
    const z = await unzip(buf); if (!z['word/document.xml']) throw new Error('bad-doc');
    const d = xml(await z['word/document.xml']());
    const para = p => all(p, 'r').map(r => [...r.childNodes].map(n => n.localName === 't' ? n.textContent : n.localName === 'tab' ? '\t' : n.localName === 'br' ? ' ' : '').join('')).join('');
    const t = all(d, 'tbl').map(tb => all(tb, 'tr').map(tr => all(tr, 'tc').map(c => all(c, 'p').map(para).join(' ').trim())));
    if (t.length) { const best = t.sort((a, b) => b.length - a.length)[0]; if (best.length > 1) return best; }
    return text(all(d, 'p').map(para).join('\n'));
  }
  async function ods(buf) {
    const z = await unzip(buf), d = xml(await z['content.xml']()), tb = all(d, 'table')[0];
    return all(tb, 'table-row').map(r => [...r.children].flatMap(c => Array(Math.min(+(c.getAttributeNS('urn:oasis:names:tc:opendocument:xmlns:table:1.0', 'number-columns-repeated') || 1), 40)).fill(all(c, 'p').map(p => p.textContent).join(' ').trim()))).filter(r => r.some(Boolean));
  }
  function text(s) {
    const lines = s.replace(/\r/g, '').replace(/^\ufeff/, '').split('\n').filter(l => l.trim());
    const cnt = c => lines.slice(0, 12).reduce((a, l) => a + l.split(c).length - 1, 0);
    const sep = ['\t', ';', '|', ','].map(c => [c, cnt(c)]).sort((a, b) => (b[1] > 0) - (a[1] > 0) || (cnt('\t') ? (a[0] === '\t' ? -1 : 1) : b[1] - a[1]))[0];
    return lines.map(l => {
      if (!sep[1]) return [l.trim()];
      const out = []; let cur = '', q = false;
      for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep[0] && !q) { out.push(cur.trim()); cur = ''; } else cur += ch; }
      out.push(cur.trim()); return out;
    });
  }
  async function read(file) {
    const buf = await file.arrayBuffer(), u = new Uint8Array(buf), n = file.name.toLowerCase();
    if (u[0] === 0x50 && u[1] === 0x4b) {
      const z = Object.keys(await unzip(buf));
      if (z.includes('word/document.xml')) return docx(buf);
      if (z.includes('content.xml')) return ods(buf);
      return xlsx(buf);
    }
    if (u[0] === 0xd0 && u[1] === 0xcf) throw new Error('old');
    if (u[0] === 0x25 && u[1] === 0x50 || /\.(pdf|jpe?g|png|heic)$/.test(n)) throw new Error('pdf');
    let s = td.decode(buf);
    if (s.includes('\ufffd')) s = new TextDecoder('windows-1251').decode(buf);
    return text(s);
  }
  const why = e => ({
    old: 'Это старый формат Excel или Word (.xls, .doc). Откройте файл и сохраните его как .xlsx или .docx – тогда всё прочитается.',
    pdf: 'PDF и фотографии пока не читаются. Подойдёт Excel, Word или CSV. Ещё можно скопировать строки и вставить их в поле ниже.'
  })[e.message] || 'Не получилось прочитать файл. Подойдёт Excel (.xlsx), Word (.docx), CSV или просто скопированные строки.';

  /* ---- запись xlsx ---- */
  const T = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
  function zip(files) {
    const parts = [], cen = []; let off = 0;
    for (const [name, str] of files) {
      const n = te.encode(name), d = te.encode(str), c = crc(d), h = new DataView(new ArrayBuffer(30)), k = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 33, true); h.setUint32(14, c, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
      k.setUint32(0, 0x02014b50, true); k.setUint16(4, 20, true); k.setUint16(6, 20, true); k.setUint16(8, 0x800, true); k.setUint16(14, 33, true); k.setUint32(16, c, true); k.setUint32(20, d.length, true); k.setUint32(24, d.length, true); k.setUint16(28, n.length, true); k.setUint32(42, off, true);
      parts.push(h.buffer, n, d); cen.push(k.buffer, n); off += 30 + n.length + d.length;
    }
    const cs = cen.reduce((a, b) => a + (b.byteLength ?? b.length), 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e.buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const ex = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '');
  const L = i => { let s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = (i - 1) / 26 | 0; } return s; };
  function write(rows, widths = [], head = 0) {
    const N = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const sheet = `${X}<worksheet ${N}>${widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : ''}<sheetData>${rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => c === '' || c == null ? '' : typeof c === 'number' ? `<c r="${L(x)}${y + 1}" s="${y === head ? 1 : 0}"><v>${c}</v></c>` : `<c r="${L(x)}${y + 1}" t="inlineStr" s="${y === head ? 1 : 0}"><is><t xml:space="preserve">${ex(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
    return zip([
      ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
      ['_rels/.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${X}<workbook ${N} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Лист1" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${X}<styleSheet ${N}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
      ['xl/worksheets/sheet1.xml', sheet]
    ]);
  }
  function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  return { read, text, why, write, save };
})();
