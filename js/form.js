'use strict';
/* ---------- استمارة زيارة الوكيل ---------- */
class FormSpec {
  static CHECKS = [
    'هل يتواجد الوكيل في مكان الوكالة',
    'هل محل الوكالة نظيف',
    'هل توجد مفرغة هواء عاملة',
    'هل الطبالي متوفرة',
    'هل توجد لوحة الدلالة',
    'هل توجد لوحة تعريفية بالمواد المستلمة',
    'هل محل الوكالة نظامي',
    'هل يوجد سجل خاص بتجهيز العوائل المواد الغذائية والطحين',
    'ملاحظة سجل الزيارات وختم الوكالة',
    'هل يتقاضى الوكيل مبالغ الحصة حسب ما مقرر للفرد الواحد (غ و ط)'
  ];
  static INVERTED = 9; // "نعم" هنا هي الإجابة السلبية
  static FOOD = ['الرز', 'السكر', 'معجون الطماطم', 'زيت الطعام', 'حمص', 'فاصوليا', 'عدس'];

  static blank(store, a) {
    const kinds = [...new Set((a.agencies || []).map(x => x.kind))];
    if (!kinds.length) kinds.push('food');
    const nos = k => (a.agencies || []).filter(x => x.kind === k).map(x => x.no).join(' / ');
    return {
      name: a.name, foodNo: nos('food'), flourNo: nos('flour'),
      branch: store.branchOf(a.center), center: `${store.centerName(a.center)} - ${a.center}`,
      kinds, families: '', persons: '', famFood: '', famFlour: '',
      checks: FormSpec.CHECKS.map(() => ({ v: null, note: '' })),
      mills: [{ name: '', received: '', remaining: '', produced: '', supplied: '' }],
      food: FormSpec.FOOD.map(() => ({ q: null, note: '' })),
      other: ''
    };
  }

  /* عدد الإجابات السلبية */
  static problems(f) {
    if (!f) return 0;
    let n = f.checks.filter((c, i) => c.v === (i === FormSpec.INVERTED ? 'yes' : 'no')).length;
    if (f.kinds.includes('food')) n += f.food.filter(x => x.q === 'bad').length;
    return n;
  }
}

class VisitForm {
  static open(app, a, { form = null, edit = false, onSubmit }) {
    const store = app.store;
    const f = form ? JSON.parse(JSON.stringify(form)) : FormSpec.blank(store, a);
    const root = h('div', { class: 'vform' });

    const seg = (g, i, v, opts) => `<div class="seg" data-g="${g}" data-i="${i}">${opts.map(([val, label, cls]) =>
      `<button type="button" class="seg-b ${cls} ${v === val ? 'on' : ''}" data-v="${val}">${label}</button>`).join('')}</div>`;
    const fld = (key, label, extra = '') => `<label class="field"><span>${label}</span><input data-f="${key}" value="${esc(f[key])}" ${extra}></label>`;

    const checks = FormSpec.CHECKS.map((q, i) => {
      const c = f.checks[i], inv = i === FormSpec.INVERTED;
      return `<div class="chk" data-g="checks" data-i="${i}"><p class="q">${esc(q)}</p>
        ${seg('checks', i, c.v, [['yes', 'نعم', inv ? 'neg' : 'pos'], ['no', 'كلا', inv ? 'pos' : 'neg']])}
        <input class="note" data-g="checks" data-i="${i}" value="${esc(c.note)}" placeholder="ملاحظة (اختياري)"></div>`;
    }).join('');
    const food = FormSpec.FOOD.map((q, i) => {
      const c = f.food[i];
      return `<div class="chk" data-g="food" data-i="${i}"><p class="q">${esc(q)}</p>
        ${seg('food', i, c.q, [['good', 'جيدة', 'pos'], ['bad', 'غير جيدة', 'neg']])}
        <input class="note" data-g="food" data-i="${i}" value="${esc(c.note)}" placeholder="ملاحظة (اختياري)"></div>`;
    }).join('');

    root.innerHTML = `
      <div class="vf-bar"><h2>${edit ? 'تعديل استمارة الزيارة' : 'استمارة زيارة الوكيل'}</h2>
        <button type="button" class="icon-btn" data-a="close" aria-label="إغلاق">${Icons.get('close')}</button></div>
      <section class="vf-sec"><h3>بيانات الوكيل</h3>
        ${fld('name', 'اسم الوكيل')}
        <div class="row2e">${fld('foodNo', 'رقم الغذائية', 'dir="ltr"')}${fld('flourNo', 'رقم الطحين', 'dir="ltr"')}</div>
        <div class="row2e">${fld('branch', 'الفرع التمويني')}${fld('center', 'المركز التمويني')}</div>
        <div class="row2e">${fld('families', 'عدد العوائل الكلي', 'inputmode="numeric" dir="ltr"')}${fld('persons', 'عدد الأفراد', 'inputmode="numeric" dir="ltr"')}</div>
        <div class="row2e">${fld('famFood', 'غذائية', 'inputmode="numeric" dir="ltr"')}${fld('famFlour', 'طحين', 'inputmode="numeric" dir="ltr"')}</div>
        <div class="field"><span>نوع الوكالة في هذه الزيارة</span>
          <div class="ktog"><button type="button" class="ktog-b k-food" data-kind="food">غذائية</button><button type="button" class="ktog-b k-flour" data-kind="flour">طحين</button></div></div>
      </section>
      <section class="vf-sec"><div class="vf-h"><h3>البيانات الخاصة بمحل الوكالة (غ + ط)</h3><button type="button" class="btn ghost sm" data-a="allyes">الكل نعم</button></div>
        <p class="muted vf-hint">البند الأخير: «نعم» تعني أن الوكيل يتقاضى مبالغ، وتُحتسب سلبية.</p>${checks}</section>
      <section class="vf-sec" data-sec="food"><div class="vf-h"><h3>جودة المواد الغذائية</h3><button type="button" class="btn ghost sm" data-a="allgood">الكل جيدة</button></div>${food}</section>
      <section class="vf-sec" data-sec="flour"><h3>الطحين</h3><div class="mills"></div>
        <button type="button" class="btn ghost sm" data-a="addmill">${Icons.get('plus')} إضافة مطحنة</button></section>
      <section class="vf-sec"><h3>ملاحظات أخرى</h3><textarea data-f="other" rows="3" placeholder="أي ملاحظات إضافية">${esc(f.other)}</textarea></section>
      <div class="vf-foot"><button type="button" class="btn primary wide" data-a="save">${edit ? 'حفظ التعديلات' : 'حفظ الاستمارة'}</button></div>`;

    const mills = $('.mills', root);
    const paintMills = () => {
      mills.innerHTML = f.mills.map((m, i) => `<div class="mill" data-i="${i}">
        <div class="mill-h"><strong>مطحنة ${f.mills.length > 1 ? i + 1 : ''}</strong>${f.mills.length > 1 ? `<button type="button" class="icon-btn" data-a="delmill" data-i="${i}" aria-label="حذف المطحنة">${Icons.get('trash')}</button>` : ''}</div>
        <label class="field"><span>اسم المطحنة</span><input data-m="name" data-i="${i}" value="${esc(m.name)}"></label>
        <div class="row2e"><label class="field"><span>الكمية المستلمة</span><input data-m="received" data-i="${i}" value="${esc(m.received)}" inputmode="decimal" dir="ltr"></label>
          <label class="field"><span>المتبقي</span><input data-m="remaining" data-i="${i}" value="${esc(m.remaining)}" inputmode="decimal" dir="ltr"></label></div>
        <div class="row2e"><label class="field"><span>تاريخ الإنتاج</span><input type="date" data-m="produced" data-i="${i}" value="${esc(m.produced)}" dir="ltr"></label>
          <label class="field"><span>تاريخ التجهيز</span><input type="date" data-m="supplied" data-i="${i}" value="${esc(m.supplied)}" dir="ltr"></label></div></div>`).join('');
    };
    const sync = () => {
      $$('.ktog-b', root).forEach(b => b.classList.toggle('on', f.kinds.includes(b.dataset.kind)));
      $('[data-sec=food]', root).hidden = !f.kinds.includes('food');
      $('[data-sec=flour]', root).hidden = !f.kinds.includes('flour');
    };
    paintMills(); sync();

    root.addEventListener('input', e => {
      const t = e.target;
      if (t.dataset.f) f[t.dataset.f] = t.value;
      else if (t.dataset.m) f.mills[+t.dataset.i][t.dataset.m] = t.value;
      else if (t.classList.contains('note')) f[t.dataset.g][+t.dataset.i].note = t.value;
    });
    root.addEventListener('click', e => {
      const sb = e.target.closest('.seg-b');
      if (sb) {
        const seg = sb.parentElement, g = seg.dataset.g, i = +seg.dataset.i;
        f[g][i][g === 'food' ? 'q' : 'v'] = sb.dataset.v;
        $$('.seg-b', seg).forEach(x => x.classList.toggle('on', x === sb));
        const row = seg.closest('.chk'); row.classList.remove('missing'); row.classList.add('answered');
        return;
      }
      const kb = e.target.closest('.ktog-b');
      if (kb) {
        const k = kb.dataset.kind, on = f.kinds.includes(k);
        if (on && f.kinds.length === 1) return Toast.show('اختر نوع وكالة واحداً على الأقل', 'error');
        f.kinds = on ? f.kinds.filter(x => x !== k) : [...f.kinds, k]; sync(); return;
      }
      const act = e.target.closest('[data-a]');
      if (!act) return;
      const a2 = act.dataset.a;
      if (a2 === 'close') m.close();
      else if (a2 === 'allyes') { f.checks.forEach((c, i) => { if (i !== FormSpec.INVERTED) c.v = 'yes'; else if (!c.v) c.v = 'no'; }); refresh('checks'); }
      else if (a2 === 'allgood') { f.food.forEach(c => { c.q = 'good'; }); refresh('food'); }
      else if (a2 === 'addmill') { f.mills.push({ name: '', received: '', remaining: '', produced: '', supplied: '' }); paintMills(); }
      else if (a2 === 'delmill') { f.mills.splice(+act.dataset.i, 1); paintMills(); }
      else if (a2 === 'save') save();
    });
    const refresh = g => {
      $$(`.chk[data-g=${g}]`, root).forEach(row => {
        const c = f[g][+row.dataset.i], v = g === 'food' ? c.q : c.v;
        $$('.seg-b', row).forEach(b => b.classList.toggle('on', b.dataset.v === v));
        row.classList.toggle('answered', !!v); row.classList.remove('missing');
      });
    };
    ['checks', 'food'].forEach(refresh);

    const save = () => {
      if (!f.name.trim()) return Toast.show('اكتب اسم الوكيل', 'error');
      const miss = [];
      $$('.chk[data-g=checks]', root).forEach(r => { if (!f.checks[+r.dataset.i].v) miss.push(r); });
      if (f.kinds.includes('food')) $$('.chk[data-g=food]', root).forEach(r => { if (!f.food[+r.dataset.i].q) miss.push(r); });
      if (miss.length) {
        miss.forEach(r => r.classList.add('missing'));
        miss[0].scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });
        return Toast.show(`أجب عن ${miss.length} بند ناقص`, 'error');
      }
      const out = JSON.parse(JSON.stringify(f));
      out.mills = out.mills.filter(x => Object.values(x).some(v => String(v).trim()));
      if (!out.kinds.includes('flour')) out.mills = [];
      onSubmit && onSubmit(out);
      m.close();
    };
    const m = Modal.open(root, { variant: 'sheet tall' });
  }
}

/* ---------- طباعة استمارة الوزارة ---------- */
class FormPrint {
  static fmtDate(iso) { return iso ? iso.replaceAll('-', '/') : ''; }

  static page(it) {
    const f = it.form, e = esc, d = it.at ? new Date(it.at) : null;
    const dateLine = d ? `${d.getDate()} / ${d.getMonth() + 1} / ${d.getFullYear()}` : '&nbsp;&nbsp;&nbsp;&nbsp;/&nbsp;&nbsp;&nbsp;&nbsp;/ 202';
    const mark = (cond) => cond ? '<span class="tick">√</span>' : '';
    const checks = FormSpec.CHECKS.map((q, i) => `<tr><td class="q">${e(q)}</td><td class="yn">${mark(f.checks[i].v === 'yes')}</td><td class="yn">${mark(f.checks[i].v === 'no')}</td><td class="nt">${e(f.checks[i].note)}</td></tr>`).join('');
    const showFood = f.kinds.includes('food'), showFlour = f.kinds.includes('flour');
    const mills = (f.mills.length ? f.mills : [{}]).map(m => `<tr><td>${e(m.name || '')}</td><td>${e(m.received || '')}</td><td>${e(m.remaining || '')}</td><td>${e(FormPrint.fmtDate(m.produced))}</td><td>${e(FormPrint.fmtDate(m.supplied))}</td></tr>`).join('');
    const food = FormSpec.FOOD.map((n, i) => { const c = f.food[i]; return `<tr><td class="q">${e(n)}</td><td class="ql ${c.q === 'bad' ? 'bad' : ''}">${c.q === 'good' ? 'جيدة' : c.q === 'bad' ? 'غير جيدة' : ''}</td><td class="nt">${e(c.note)}</td></tr>`; }).join('');
    const viol = (it.viols || []).length ? 'المخالفات المسجلة: ' + it.viols.map(v => v.type).join(' ؛ ') : '';
    const other = [f.other, viol].filter(Boolean).join('\n');
    return `<section class="page">
      <header class="hd">
        <div class="hr"><b>وزارة التجارة</b><br>دائرة الرقابة التجارية والمالية<br>شعبة رقابة الوكلاء<br>قسم رقابة الفروع / فرع رقابة ميسان<br><span class="dl" dir="ltr">${dateLine}</span></div>
        <div class="hc"><b dir="ltr">ISO9001:2015</b><br>نظام إدارة الجودة</div>
        <div class="hl"><img src="${new URL('icons/ministry-logo.png', document.baseURI).href}" alt=""></div>
      </header>
      <div class="rule"></div>
      <h1><span>م/</span> <u>استمارة زيارة الوكلاء</u></h1>
      <table class="info"><tr><td class="w6"><b>اسم الوكيل :</b> ${e(f.name)}</td><td class="w3"><b>رقم الغذائية :</b> <span dir="ltr">${e(f.foodNo)}</span></td><td class="w3"><b>رقم الطحين :</b> <span dir="ltr">${e(f.flourNo)}</span></td></tr></table>
      <table class="info"><tr><td class="w6"><b>الفرع التمويني :</b> ${e(f.branch)}</td><td class="w6"><b>المركز التمويني :</b> ${e(f.center)}</td></tr></table>
      <table class="info"><tr><td class="w3"><b>عدد العوائل الكلي :</b> ${e(f.families)}</td><td class="w3"><b>عدد الأفراد :</b> ${e(f.persons)}</td><td class="w3"><b>غذائية :</b> ${e(f.famFood)}</td><td class="w3"><b>طحين :</b> ${e(f.famFlour)}</td></tr></table>
      <table class="grid chk"><thead><tr><th>البيانات الخاصة بمحل الوكالة ( غ + ط )</th><th class="yn">نعم</th><th class="yn">كلا</th><th class="nt">الملاحظات</th></tr></thead><tbody>${checks}</tbody></table>
      ${showFlour ? `<table class="grid mills"><thead><tr><th>اسم المطحنة</th><th>الكمية المستلمة</th><th>المتبقي</th><th>تاريخ الإنتاج</th><th>تاريخ التجهيز</th></tr></thead><tbody>${mills}</tbody></table>` : ''}
      ${showFood ? `<table class="grid food"><thead><tr><th>المادة</th><th>الجودة</th><th>الملاحظات</th></tr></thead><tbody>${food}</tbody></table>` : ''}
      <div class="other"><b>ملاحظات أخرى ....</b><div class="lines">${e(other)}</div></div>
      <div class="sig"><div>توقيع وختم الوكيل</div><div>عضو</div><div>عضو</div><div>رئيس اللجنة</div></div>
    </section>`;
  }

  static css() {
    const u = f => new URL(f, document.baseURI).href;
    return `@font-face{font-family:"Readex Pro";src:url(${u('fonts/readex-arabic.woff2')}) format("woff2");font-weight:100 700;unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F}
      @font-face{font-family:"Readex Pro";src:url(${u('fonts/readex-latin.woff2')}) format("woff2");font-weight:100 700;unicode-range:U+0000-00FF,U+2000-206F,U+2212,U+221A}
      @page{size:A4;margin:10mm 11mm}
      *{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      body{margin:0;font:400 9.6pt/1.5 "Readex Pro",Arial,Tahoma,sans-serif;color:#000}
      .page{page-break-after:always;padding-bottom:2mm}.page:last-child{page-break-after:auto}
      .hd{display:grid;grid-template-columns:1fr auto 1fr;align-items:start;gap:8px;font-size:10pt;line-height:1.55}
      .hc{text-align:center;padding-top:4px}.hc b{font-size:11pt}.hl{text-align:left}.hl img{width:24mm;height:auto;display:inline-block}
      .rule{height:5px;border-top:3px solid #000;border-bottom:1px solid #000;margin:5px 0 8px}
      h1{margin:6px 0 9px;font:700 13pt/1.4 "Readex Pro",Arial,sans-serif;text-align:center}
      table{width:100%;border-collapse:collapse}
      td,th{border:1px solid #000;padding:3px 7px;vertical-align:middle}
      table.info{margin:0}.info+.info,.info+.grid{margin-top:-1px}
      .info td{height:8mm}.w6{width:50%}.w3{width:25%}.info .w6:first-child:nth-last-child(3){width:50%}
      table.grid{margin-top:10px}
      th{background:#d9d9d9;font-weight:600;font-size:9.5pt;text-align:center}
      .chk th:first-child,.q{text-align:right}
      .chk td{height:7.2mm;font-size:9.4pt}.yn{width:11mm;text-align:center}.nt{width:34%;font-size:9pt}
      .tick{font:700 12pt/1 Arial,sans-serif}
      .mills td{height:8mm;text-align:center}
      .food{width:70%}.food td{height:6.8mm}.ql{width:22%;text-align:center;font-weight:600}.ql.bad{color:#b00020}
      .other{margin-top:10px;border:1px solid #000;padding:5px 9px;min-height:28mm}
      .lines{margin-top:4px;white-space:pre-wrap;min-height:19mm;line-height:7mm;background:repeating-linear-gradient(to bottom,transparent 0,transparent 6.4mm,#555 6.4mm,#555 6.7mm);background-size:100% 7mm}
      .sig{display:flex;justify-content:space-between;margin-top:14mm;font-weight:600;font-size:10pt}
      .sig div{min-width:30mm}`;
  }

  static html(items) {
    return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>استمارة زيارة الوكلاء</title><style>${FormPrint.css()}</style></head><body>${items.map(FormPrint.page).join('')}</body></html>`;
  }
}
