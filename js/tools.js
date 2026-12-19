'use strict';
/* ---------- أدوات مساعدة: الدخول، الملفات، الموقع، الصور، إكسل ---------- */
Object.assign(Icons.p, {
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  pin: '<path d="M12 21s6.500-5.800 6.500-11a6.500 6.500 0 0 0-13 0c0 5.200 6.500 11 6.500 11Z"/><circle cx="12" cy="10" r="2.300"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.500M12 18.500V21M3 12h2.500M18.500 12H21M5.600 5.600l1.800 1.800M16.600 16.600l1.800 1.800M5.600 18.400l1.800-1.800M16.600 7.400l1.800-1.800"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-8"/>',
  history: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  upload: '<path d="M12 15V4M7.500 8 12 3.500 16.500 8M5 20h14"/>',
  sheet: '<rect x="4" y="3.500" width="16" height="17" rx="2"/><path d="M4 9h16M4 14.500h16M10 9v11.500"/>',
  key: '<circle cx="8" cy="15" r="3.500"/><path d="m10.500 12.500 8-8M15 8l2.500 2.500"/>'
});

class Auth {
  static DEF = { user: 'sattar', pass: 'Sattar19691977sn' };
  static KEY = 'maysan.cred';
  static get saved() { try { return JSON.parse(localStorage.getItem(Auth.KEY)); } catch (e) { return null; } }
  static get user() { const s = Auth.saved; return s ? s.user : Auth.DEF.user; }
  static async hash(s) {
    if (self.crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('maysan|' + s));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
    return 'p:' + btoa(unescape(encodeURIComponent(s)));
  }
  static async check(u, p) {
    const s = Auth.saved, user = u.trim().toLowerCase();
    if (s) return user === s.user && (await Auth.hash(p)) === s.hash;
    return user === Auth.DEF.user && p === Auth.DEF.pass;
  }
  static async set(user, pass) {
    localStorage.setItem(Auth.KEY, JSON.stringify({ user: user.trim().toLowerCase(), hash: await Auth.hash(pass) }));
  }
}

class Files {
  static stamp() { return new Date().toISOString().slice(0, 10); }
  static download(name, blob) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name, hidden: true });
    document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  static pick(accept) {
    return new Promise(res => {
      const i = h('input', { type: 'file', accept, hidden: true });
      i.addEventListener('change', () => { res(i.files[0] || null); i.remove(); });
      i.addEventListener('cancel', () => { res(null); i.remove(); });
      document.body.append(i); i.click();
    });
  }
}

class Geo {
  static get() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('unsupported'));
      navigator.geolocation.getCurrentPosition(
        p => res({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }),
        e => rej(e), { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    });
  }
  static url(l) { return `https://www.google.com/maps?q=${l.lat},${l.lng}`; }
}

class Photo {
  static async pick() {
    const f = await Files.pick('image/*');
    return f ? Photo.compress(f) : null;
  }
  static async compress(file, max = 900, q = 0.7) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', q);
    } finally { URL.revokeObjectURL(url); }
  }
}

/* إرفاق صورة وموقع */
class Attach {
  constructor({ photo = null, loc = null } = {}, { photoOn = true, locLabel = 'تحديد موقعي' } = {}) {
    this.photo = photo; this.loc = loc; this.photoOn = photoOn; this.locLabel = locLabel; this.ro = false;
    this.el = h('div', { class: 'attach' });
    this.render();
  }
  setReadonly(b) { this.ro = b; this.render(); }
  render() {
    const hasLink = !!this.loc, ro = this.ro;
    this.el.innerHTML = `
      ${ro ? '' : `<div class="att-btns">
        ${this.photoOn ? `<button type="button" class="btn ghost sm" data-a="photo">${Icons.get('camera')} ${this.photo ? 'تغيير الصورة' : 'إرفاق صورة'}</button>` : ''}
        <button type="button" class="btn ghost sm" data-a="loc">${Icons.get('pin')} ${this.loc ? 'تحديث الموقع' : this.locLabel}</button></div>`}
      ${this.photo ? `<div class="att-photo"><img alt="الصورة المرفقة" src="${this.photo}">${ro ? '' : `<button type="button" class="icon-btn" data-a="rm" aria-label="إزالة الصورة">${Icons.get('trash')}</button>`}</div>` : ''}
      ${hasLink ? `<a class="att-loc" target="_blank" rel="noopener" href="${Geo.url(this.loc)}">${Icons.get('pin')} <span dir="ltr">${this.loc.lat}, ${this.loc.lng}</span> - فتح في الخرائط</a>` : (ro ? '<p class="muted">لم يُسجَّل موقع</p>' : '')}`;
    const on = (a, fn) => { const b = $(`[data-a=${a}]`, this.el); b && b.addEventListener('click', fn); };
    on('photo', async () => {
      try { const p = await Photo.pick(); if (p) { this.photo = p; this.render(); } }
      catch (e) { Toast.show('تعذر قراءة الصورة', 'error'); }
    });
    on('rm', () => { this.photo = null; this.render(); });
    on('loc', async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'جاري تحديد الموقع...';
      try { this.loc = await Geo.get(); Toast.show('تم تحديد الموقع'); }
      catch (err) { Toast.show('تعذر تحديد الموقع. فعّل خدمة الموقع وأذن للتطبيق', 'error'); }
      this.render();
    });
  }
}

/* ---------- ملف إكسل (xlsx) بدون مكتبات ---------- */
class Xlsx {
  static T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  static crc(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = Xlsx.T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  static col(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  static x(s) { return String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  static sheetXml(rows, widths = []) {
    const cols = widths.length ? `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>` : '';
    const body = rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => {
      const ref = Xlsx.col(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : '';
      if (typeof v === 'number') return `<c r="${ref}"${st}><v>${v}</v></c>`;
      return `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${Xlsx.x(v)}</t></is></c>`;
    }).join('')}</row>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView rightToLeft="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${cols}<sheetData>${body}</sheetData></worksheet>`;
  }

  static build(sheets) {
    const enc = new TextEncoder(), files = [];
    const add = (name, text) => files.push({ name, data: enc.encode(text) });
    add('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
    add('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
    add('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${Xlsx.x(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
    add('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`);
    add('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCE6FF"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
    sheets.forEach((s, i) => add(`xl/worksheets/sheet${i + 1}.xml`, Xlsx.sheetXml(s.rows, s.widths)));
    return Xlsx.zip(files);
  }

  static zip(files) {
    const enc = new TextEncoder(), chunks = [], central = [];
    let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), crc = Xlsx.crc(f.data), n = f.data.length;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true); lh.setUint32(14, crc, true); lh.setUint32(18, n, true); lh.setUint32(22, n, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), name, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true); ch.setUint32(16, crc, true); ch.setUint32(20, n, true); ch.setUint32(24, n, true);
      ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + n;
    }
    const cdSize = central.reduce((a, c) => a + c.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
    return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
}
