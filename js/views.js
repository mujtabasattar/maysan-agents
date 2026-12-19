'use strict';
/* ---------- الشاشات ---------- */
class View {
  constructor(app, params = []) { this.app = app; this.store = app.store; this.params = params; this.cleanups = []; }
  listen(target, ev, fn) { target.addEventListener(ev, fn); this.cleanups.push(() => target.removeEventListener(ev, fn)); }
  destroy() { this.cleanups.forEach(f => f()); }
  header(title, { back = null, actions = '' } = {}) {
    const el = h('header', { class: 'top' });
    el.innerHTML = `${back ? `<a class="icon-btn" href="${back}" aria-label="رجوع">${Icons.get('back')}</a>` : ''}<h1>${esc(title)}</h1><div class="top-actions">${actions}</div>`;
    return el;
  }
}

/* ===== شاشة البداية ===== */
class Splash {
  constructor(root) { this.root = root; }

  async run() {
    const el = h('div', { class: 'splash' });
    el.innerHTML = `<canvas></canvas><div class="splash-icon"><span class="ring"></span><span class="ring r2"></span><img src="icons/icon-512.png" alt="أيقونة التطبيق"></div>`;
    document.body.append(el);
    let skipped = false;
    el.addEventListener('pointerdown', () => { skipped = true; });
    try { await document.fonts.load('700 40px "Readex Pro"', 'قاعدة'); } catch (e) {}
    const canvas = $('canvas', el), ctx = canvas.getContext('2d');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const W = innerWidth, H = innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    const lines = ['قاعدة بيانات الوكلاء', 'محافظة ميسان'];
    let fs = Math.min(46, W * 0.11);
    const font = s => `700 ${s}px "Readex Pro", Tahoma, sans-serif`;
    ctx.font = font(fs);
    while (ctx.measureText(lines[0]).width > W * 0.86 && fs > 16) { fs -= 2; ctx.font = font(fs); }
    const y1 = H * 0.64, y2 = y1 + fs * 1.55;
    const drawText = (c, alpha = 1) => {
      c.save(); c.globalAlpha = alpha; c.font = font(fs); c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl';
      c.fillStyle = '#EEF8F6'; c.fillText(lines[0], W / 2, y1);
      c.fillStyle = '#F2B84B'; c.fillText(lines[1], W / 2, y2);
      c.restore();
    };

    await sleep(skipped ? 0 : 1300);

    if (!reduceMotion() && !skipped) {
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const oc = off.getContext('2d', { willReadFrequently: true });
      drawText(oc);
      const img = oc.getImageData(0, 0, W, H).data;
      const step = W < 420 ? 3 : 4, pts = [];
      for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
        if (img[(y * W + x) * 4 + 3] > 140) pts.push([x, y, y < (y1 + y2) / 2 ? 0 : 1]);
      }
      const cx = W / 2, cy = H * 0.3;
      const ps = pts.map(([x, y, l]) => {
        const a = Math.random() * Math.PI * 2, r = Math.max(W, H) * (0.3 + Math.random() * 0.6);
        return { x0: cx + Math.cos(a) * r, y0: cy + Math.sin(a) * r, x, y, l, d: Math.random() * 1000, t: 1100 + Math.random() * 900 };
      });
      const t0 = performance.now(), total = 3000;
      await new Promise(done => {
        const frame = now => {
          const el2 = now - t0;
          ctx.clearRect(0, 0, W, H);
          const fade = Math.max(0, Math.min(1, (el2 - 2300) / 600));
          for (const p of ps) {
            const k = Math.max(0, Math.min(1, (el2 - p.d) / p.t));
            const e = 1 - Math.pow(1 - k, 4);
            const x = p.x0 + (p.x - p.x0) * e, y = p.y0 + (p.y - p.y0) * e;
            ctx.globalAlpha = (0.25 + 0.75 * k) * (1 - fade);
            ctx.fillStyle = p.l ? '#F2B84B' : '#EEF8F6';
            ctx.fillRect(x, y, 2.4, 2.4);
          }
          ctx.globalAlpha = 1;
          if (fade > 0) drawText(ctx, fade);
          if (el2 < total && !skipped) requestAnimationFrame(frame); else done();
        };
        requestAnimationFrame(frame);
      });
      ctx.clearRect(0, 0, W, H); drawText(ctx);
    } else {
      drawText(ctx);
    }
    await sleep(skipped ? 100 : 900);
    el.classList.add('out');
    await sleep(500);
    el.remove();
  }
}

/* ===== تسجيل الدخول ===== */
class LoginView extends View {
  render() {
    const el = h('section', { class: 'login' });
    el.innerHTML = `
      <div class="login-card">
        <img class="login-logo" src="icons/icon-192.png" alt="" width="84" height="84">
        <h1>تسجيل الدخول</h1>
        <p class="muted">قاعدة بيانات الوكلاء - محافظة ميسان</p>
        <form novalidate>
          <label class="field"><span>اسم المستخدم</span>
            <input name="u" autocomplete="username" autocapitalize="none" spellcheck="false" dir="ltr" required></label>
          <label class="field"><span>كلمة المرور</span>
            <span class="pw"><input name="p" type="password" autocomplete="current-password" dir="ltr" required>
            <button type="button" class="icon-btn eye" aria-label="إظهار كلمة المرور">${Icons.get('eye')}</button></span></label>
          <label class="check"><input type="checkbox" name="r"><span>تذكرني على هذا الجهاز</span></label>
          <p class="err" role="alert" hidden>اسم المستخدم أو كلمة المرور غير صحيحة</p>
          <button class="btn primary wide" type="submit">دخول</button>
        </form>
      </div>`;
    const form = $('form', el), err = $('.err', el), pw = $('[name=p]', el);
    $('.eye', el).addEventListener('click', e => {
      const show = pw.type === 'password'; pw.type = show ? 'text' : 'password';
      e.currentTarget.innerHTML = Icons.get(show ? 'eyeoff' : 'eye');
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const u = form.u.value.trim(), p = form.p.value;
      if (await Auth.check(u, p)) {
        err.hidden = true;
        this.app.login(form.r.checked);
      } else {
        err.hidden = false;
        const card = $('.login-card', el); card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
        pw.select();
      }
    });
    return el;
  }
}

/* ===== الرئيسية ===== */
class HomeView extends View {
  render() {
    const s = this.store, el = h('section', { class: 'home' });
    const last = s.lastTrip;
    const inProg = s.centers.map(c => ({ c, p: s.progress(c.no) })).filter(x => x.p.done > 0);
    el.innerHTML = `
      <header class="hello">
        <img src="icons/icon-192.png" alt="" width="56" height="56">
        <div><h1>مرحباً ${Auth.user === 'sattar' ? 'ستار' : esc(Auth.user)}</h1><p class="muted">${esc(Fmt.today())}</p></div>
        <button class="icon-btn" data-act="logout" aria-label="تسجيل الخروج">${Icons.get('logout')}</button>
      </header>
      <dl class="facts">
        <div><dt>الوكلاء</dt><dd>${s.agents.length}</dd></div>
        <div><dt>المراكز</dt><dd>${s.centers.length}</dd></div>
        <div><dt>المخالفات</dt><dd>${s.violations.length}</dd></div>
      </dl>
      <a class="tile hero-tile" href="#/visits">
        <span class="tile-ic">${Icons.get('route')}</span>
        <span><strong>بدء زيارة ميدانية</strong><small>${inProg.length ? `لديك ${inProg.length} رحلة غير مكتملة` : 'اختر المركز وسجّل زيارات الوكلاء'}</small></span>
      </a>
      <div class="tiles">
        <a class="tile" href="#/agents"><span class="tile-ic">${Icons.get('users')}</span><strong>الوكلاء</strong></a>
        <a class="tile" href="#/add"><span class="tile-ic">${Icons.get('plus')}</span><strong>إضافة وكيل</strong></a>
        <a class="tile" href="#/violations"><span class="tile-ic">${Icons.get('alert')}</span><strong>المخالفات</strong></a>
        <a class="tile" href="#/trips"><span class="tile-ic">${Icons.get('history')}</span><strong>سجل الرحلات</strong></a>
        <a class="tile" href="#/stats"><span class="tile-ic">${Icons.get('chart')}</span><strong>إحصائيات</strong></a>
        <a class="tile" href="#/settings"><span class="tile-ic">${Icons.get('gear')}</span><strong>الإعدادات</strong></a>
      </div>
      ${last ? `<section class="last-trip"><h2>آخر رحلة</h2><div class="lt-body"></div></section>` : ''}
      <button class="btn ghost install" hidden>${Icons.get('download')} تثبيت التطبيق على الجهاز</button>`;
    $('[data-act=logout]', el).addEventListener('click', () => this.app.logout());
    if (last) {
      const t = Tier.of(last.score), b = $('.lt-body', el);
      b.innerHTML = `${Balloon.html(last.score, { size: 44 })}<div><strong>${esc(this.store.centerName(last.center))}</strong>
        <p class="muted">${Fmt.when(last.at)}</p><p>${last.violated ? `${last.violated} مخالفة من ${last.total} وكيل` : `لا مخالفات في ${last.total} وكيل`} - ${t.label}</p></div>`;
    }
    const ib = $('.install', el);
    if (this.app.installEvent) ib.hidden = false;
    ib.addEventListener('click', () => this.app.install());
    return el;
  }
}

/* ===== نموذج الوكيل (عرض/تعديل/إضافة) ===== */
class AgentEditor {
  constructor(store, agent, { mode = 'view', onSave, onCancel, onDelete } = {}) {
    this.store = store; this.agent = agent; this.mode = mode; this.onSave = onSave; this.onCancel = onCancel; this.onDelete = onDelete;
    this.el = this.build();
  }

  build() {
    const a = this.agent, s = this.store;
    const el = this.el = h('div', { class: 'editor' });
    const phones = Phone.list(a.phone);
    el.innerHTML = `
      <div class="rating-box">
        <div class="gauge-slot"></div>
        <div class="rating-edit"><div class="inner">
          <label class="field"><span>تعديل التقييم</span>
            <input type="range" name="rating" min="0" max="100" step="1" value="${Tier.clamp(a.rating)}" class="slider"></label>
          <div class="range-legend"><i class="t-red"></i><i class="t-orange"></i><i class="t-green"></i><i class="t-blue"></i><i class="t-purple"></i></div>
        </div></div>
      </div>
      <label class="field"><span>اسم الوكيل</span><input name="name" value="${esc(a.name)}" autocomplete="off" required></label>
      <div class="field"><span>الوكالات</span><div class="ag-list"></div>
        <button type="button" class="btn ghost sm ag-add">${Icons.get('plus')} إضافة وكالة</button></div>
      <label class="field"><span>المركز</span><select name="center">${s.centers.map(c => `<option value="${c.no}" ${c.no === a.center ? 'selected' : ''}>${esc(c.name)} - ${c.no}</option>`).join('')}</select></label>
      <label class="field"><span>العنوان</span><input name="address" value="${esc(a.address)}" autocomplete="off"></label>
      <label class="field"><span>رقم الهاتف</span>
        <span class="phone-line"><input name="phone" value="${esc(a.phone)}" inputmode="tel" dir="ltr" autocomplete="off">
        <span class="calls">${phones.map(n => `<a class="call-btn" href="tel:${Phone.tel(n)}">${Icons.get('phone')} اتصال</a>`).join('')}</span></span></label>
      <div class="field"><span>موقع الوكيل</span><div class="loc-slot"></div></div>
      <label class="field"><span>ملاحظات عن الوكيل</span><textarea name="notes" rows="3" placeholder="${this.mode === 'view' ? '' : 'اكتب ملاحظاتك هنا'}">${esc(a.notes)}</textarea></label>
      <div class="editor-actions"></div>`;
    this.ags = (a.agencies || []).map(x => ({ ...x }));
    $('.ag-add', el).addEventListener('click', () => { this.ags.push({ no: '', kind: 'food' }); this.renderAgs(); const L = $$('.ag-no', el); L[L.length - 1].focus(); });
    this.attach = new Attach({ loc: a.loc || null }, { photoOn: false, locLabel: 'تسجيل موقع الوكيل الحالي' });
    $('.loc-slot', el).append(this.attach.el);
    this.gauge = new Gauge(a.rating);
    $('.gauge-slot', el).append(this.gauge.el);
    this.slider = $('[name=rating]', el);
    this.paintSlider();
    this.slider.addEventListener('input', () => { this.gauge.set(this.slider.value); this.paintSlider(); });
    this.setMode(this.mode);
    return el;
  }

  renderAgs() {
    const list = $('.ag-list', this.el), editing = this.mode !== 'view';
    list.innerHTML = '';
    if (!this.ags.length) list.innerHTML = '<p class="muted ag-empty">لا توجد وكالة مسجلة</p>';
    this.ags.forEach((x, i) => {
      const row = h('div', { class: `ag-row k-${x.kind}` });
      row.innerHTML = `<select class="ag-kind" aria-label="نوع الوكالة"><option value="food">غذائية</option><option value="flour">طحين</option></select>
        <input class="ag-no" dir="ltr" inputmode="numeric" aria-label="رقم الوكالة" placeholder="رقم الوكالة"><button type="button" class="icon-btn ag-del" aria-label="حذف الوكالة">${Icons.get('trash')}</button>`;
      const k = $('.ag-kind', row), n = $('.ag-no', row);
      k.value = x.kind; n.value = x.no; k.disabled = n.disabled = !editing;
      k.addEventListener('change', () => { x.kind = k.value; row.className = `ag-row k-${x.kind}`; });
      n.addEventListener('input', () => { x.no = n.value; });
      $('.ag-del', row).addEventListener('click', () => { this.ags.splice(i, 1); this.renderAgs(); });
      list.append(row);
    });
  }

  paintSlider() {
    const v = Tier.clamp(this.slider.value), t = Tier.of(v);
    this.slider.style.setProperty('--c', t.color);
    this.slider.style.setProperty('--p', v + '%');
  }

  setMode(mode) {
    this.mode = mode;
    const editing = mode !== 'view';
    this.el.classList.toggle('editing', editing);
    this.renderAgs();
    $$('input:not([type=range]):not(.ag-no),textarea,select:not(.ag-kind)', this.el).forEach(f => { f.disabled = !editing; });
    this.slider.disabled = !editing;
    const act = $('.editor-actions', this.el);
    act.innerHTML = '';
    if (editing) {
      act.append(
        h('button', { class: 'btn primary', type: 'button', onclick: () => this.save() }, mode === 'create' ? 'إضافة الوكيل' : 'حفظ التعديلات'),
        this.onCancel ? h('button', { class: 'btn ghost', type: 'button', onclick: () => this.cancel() }, 'إلغاء') : null,
        mode === 'edit' && this.onDelete ? h('button', { class: 'btn danger-soft', type: 'button', onclick: () => this.onDelete() }, 'حذف الوكيل') : null);
    }
    this.attach.setReadonly(!editing);
    $('.calls', this.el).hidden = editing;
  }

  cancel() {
    const a = this.agent;
    ['name', 'center', 'address', 'phone', 'notes'].forEach(k => { $(`[name=${k}]`, this.el).value = a[k] || ''; });
    this.ags = (a.agencies || []).map(x => ({ ...x })); this.renderAgs();
    this.attach.loc = a.loc || null;
    this.slider.value = Tier.clamp(a.rating); this.paintSlider(); this.gauge.set(a.rating);
    this.onCancel && this.onCancel();
  }

  read() {
    const g = n => $(`[name=${n}]`, this.el).value.trim();
    return { name: g('name'), agencies: this.ags.filter(x => x.no.trim()).map(x => ({ no: x.no.trim(), kind: x.kind })), center: g('center'), address: g('address'), phone: g('phone'), notes: g('notes'), rating: Tier.clamp(this.slider.value), loc: this.attach.loc };
  }

  save() {
    const d = this.read(), nameEl = $('[name=name]', this.el);
    if (!d.name) { nameEl.classList.add('invalid'); nameEl.focus(); Toast.show('اكتب اسم الوكيل أولاً', 'error'); return; }
    nameEl.classList.remove('invalid');
    this.onSave && this.onSave(d);
  }
}

/* نافذة تفاصيل الوكيل */
class AgentModal {
  static open(app, id, { edit = false } = {}) {
    const store = app.store, a = store.agent(id);
    if (!a) return;
    const wrap = h('div', { class: 'agent-modal' });
    const bar = h('div', { class: 'modal-bar' });
    const title = h('h2', {}, a.name);
    const pen = h('button', { class: 'icon-btn pen', 'aria-label': 'تعديل المعلومات', 'aria-pressed': 'false', html: Icons.get('pencil') });
    const prn = h('button', { class: 'icon-btn', 'aria-label': 'طباعة تقرير الوكيل', html: Icons.get('printer') });
    const close = h('button', { class: 'icon-btn', 'aria-label': 'إغلاق', html: Icons.get('close') });
    bar.append(title, prn, pen, close);
    prn.addEventListener('click', async () => {
      const o = await Printer.ask({ single: true, forms: true });
      const ag = store.agent(id);
      if (o) Printer.dispatch(o, { title: 'تقرير الوكيل', subtitle: ag.name, rows: store.agentReport(ag), violDates: true, blank: FormSpec.blank(store, ag) });
    });
    const editor = new AgentEditor(store, a, {
      mode: 'view',
      onCancel: () => toggle(false),
      onDelete: async () => {
        const n = store.violations.filter(v => v.agentId === id).length;
        const ok = await Dialog.confirm({ title: 'حذف الوكيل؟', text: `سيُحذف "${a.name}"${n ? ` مع ${n} مخالفة مسجلة عليه` : ''}. لا يمكن التراجع.`, ok: 'حذف', danger: true });
        if (ok) { store.deleteAgent(id); Modal.closeAll(); Toast.show('تم حذف الوكيل'); }
      },
      onSave: d => {
        store.updateAgent(id, d);
        title.textContent = d.name;
        editor.agent = store.agent(id);
        toggle(false);
        editor.gauge.animateTo(d.rating, 900);
        Toast.show('تم حفظ التعديلات');
      }
    });
    const toggle = on => {
      editor.setMode(on ? 'edit' : 'view');
      pen.classList.toggle('on', on); pen.setAttribute('aria-pressed', on);
      if (on) setTimeout(() => $('[name=name]', editor.el).focus({ preventScroll: true }), 250);
    };
    pen.addEventListener('click', () => toggle(!editor.el.classList.contains('editing')));
    wrap.append(bar, editor.el);
    const m = Modal.open(wrap, { variant: 'sheet' });
    close.addEventListener('click', () => m.close());
    if (edit) toggle(true);
    setTimeout(() => editor.gauge.animateTo(a.rating, 1600), 380);
  }
}

/* ===== قائمة الوكلاء ===== */
class AgentsView extends View {
  static PAGE = 30;

  render() {
    const s = this.store, el = h('section', { class: 'agents' });
    el.append(this.header('الوكلاء', { actions: `<a class="icon-btn" href="#/add" aria-label="إضافة وكيل">${Icons.get('plus')}</a>` }));
    el.insertAdjacentHTML('beforeend', `
      <div class="filters">
        <label class="search">${Icons.get('search')}<input type="search" placeholder="ابحث بالاسم أو الهاتف أو رقم الوكالة" aria-label="بحث"></label>
        <div class="sel2">
          <label class="select"><select class="center-sel" aria-label="المركز"><option value="">كل المراكز</option>${s.centers.map(c => `<option value="${c.no}">${esc(c.name)} - ${c.no}</option>`).join('')}</select></label>
          <label class="select"><select class="sort-sel" aria-label="الترتيب"><option value="">الترتيب الأصلي</option><option value="hi">الأعلى تقييماً</option><option value="lo">الأقل تقييماً</option><option value="name">حسب الاسم</option></select></label>
        </div>
        <div class="chips" role="group" aria-label="فلترة بالتقييم">
          <button type="button" class="chip on" data-t="">الكل</button>
          <button type="button" class="chip" data-t="red"><i class="dot t-red"></i>0-30</button>
          <button type="button" class="chip" data-t="orange"><i class="dot t-orange"></i>31-40</button>
          <button type="button" class="chip" data-t="green"><i class="dot t-green"></i>41-70</button>
          <button type="button" class="chip" data-t="blue"><i class="dot t-blue"></i>71-90</button>
          <button type="button" class="chip" data-t="purple"><i class="dot t-purple"></i>91-100</button>
        </div>
      </div>
      <p class="count muted" aria-live="polite"></p>
      <div class="list"></div>
      <div class="sentinel"></div>`);
    this.list = $('.list', el); this.count = $('.count', el); this.q = $('input', el); this.sel = $('.center-sel', el); this.sortSel = $('.sort-sel', el); this.tier = '';
    const pref = this.app.pref; if (pref.center) this.sel.value = pref.center; if (pref.tier) this.tier = pref.tier; this.app.pref = {};
    $$('.chip', el).forEach(c => c.classList.toggle('on', c.dataset.t === this.tier));
    $('.chips', el).addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; this.tier = c.dataset.t; $$('.chip', el).forEach(x => x.classList.toggle('on', x === c)); this.apply(); });
    this.sortSel.addEventListener('change', () => this.apply());
    this.norm = new Map();
    s.agents.forEach(a => this.norm.set(a.id, AgentsView.hay(a)));
    let t;
    this.q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => this.apply(), 140); });
    this.sel.addEventListener('change', () => this.apply());
    this.io = new IntersectionObserver(es => { if (es[0].isIntersecting) this.more(); }, { rootMargin: '600px' });
    this.io.observe($('.sentinel', el));
    this.cleanups.push(() => this.io.disconnect());
    this.listen(s, 'change', () => this.refreshChanged());
    this.apply();
    return el;
  }

  static hay(a) { return Fmt.norm([a.name, a.address, a.phone, a.center, ...(a.agencies || []).map(x => x.no)].join(' ')); }

  apply() {
    const q = Fmt.norm(this.q.value).split(' ').filter(Boolean), c = this.sel.value;
    this.rows = this.store.agents.filter(a => (!c || a.center === c) && (!this.tier || Tier.of(a.rating).key === this.tier) && q.every(w => this.norm.get(a.id)?.includes(w) ?? Fmt.norm(a.name).includes(w)));
    const so = this.sortSel.value;
    if (so === 'hi') this.rows.sort((a, b) => b.rating - a.rating);
    else if (so === 'lo') this.rows.sort((a, b) => a.rating - b.rating);
    else if (so === 'name') this.rows.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    this.list.innerHTML = ''; this.shown = 0; this.open = null;
    this.count.textContent = `${this.rows.length} وكيل`;
    if (!this.rows.length) this.list.innerHTML = `<div class="empty"><p>لا توجد نتائج مطابقة.</p><p class="muted">جرّب كلمة أقصر أو اختر كل المراكز.</p></div>`;
    this.more();
  }

  more() {
    if (!this.rows || this.shown >= this.rows.length) return;
    const frag = document.createDocumentFragment();
    this.rows.slice(this.shown, this.shown + AgentsView.PAGE).forEach(a => frag.append(this.row(a)));
    this.shown += AgentsView.PAGE;
    this.list.append(frag);
  }

  refreshChanged() {
    $$('.agent', this.list).forEach(r => {
      const a = this.store.agent(+r.dataset.id); if (!a) { r.remove(); return; }
      this.norm.set(a.id, AgentsView.hay(a));
      $('.kchips', r).innerHTML = Kind.chips(a);
      $('h3', r).textContent = a.name;
      Balloon.update($('.balloon', r), a.rating);
      $('.addr', r).textContent = a.address || 'لا يوجد عنوان';
      this.fillPhone(r, a);
    });
  }

  fillPhone(r, a) {
    const ps = Phone.list(a.phone), box = $('.phone-box', r);
    box.innerHTML = ps.length
      ? ps.map(n => `<div class="phone-item"><button type="button" class="phone-btn" dir="ltr">${esc(n)}</button><a class="call-pill" href="tel:${Phone.tel(n)}">${Icons.get('phone')} اتصال</a></div>`).join('')
      : `<span class="muted">لا يوجد رقم هاتف</span>`;
  }

  row(a) {
    const el = h('article', { class: 'agent', 'data-id': a.id });
    el.innerHTML = `
      <div class="agent-head" role="button" tabindex="0" aria-expanded="false">
        ${Balloon.html(a.rating, { size: 34 })}
        <h3></h3>
        <button type="button" class="icon-btn pencil" aria-label="تعديل بيانات الوكيل">${Icons.get('pencil')}</button>
        <span class="chev">${Icons.get('chev')}</span>
      </div>
      <div class="agent-body"><div class="inner">
        <p class="addr"></p><div class="kchips"></div><div class="phone-box"></div>
        <p class="hint muted">اضغط مرة أخرى على البطاقة لعرض كل التفاصيل</p>
      </div></div>`;
    $('h3', el).textContent = a.name;
    $('.addr', el).textContent = a.address || 'لا يوجد عنوان';
    $('.kchips', el).innerHTML = Kind.chips(a);
    this.fillPhone(el, a);
    const head = $('.agent-head', el);
    const toggle = on => { el.classList.toggle('open', on); head.setAttribute('aria-expanded', on); };
    const act = () => {
      if (!el.classList.contains('open')) {
        if (this.open && this.open !== el) { this.open.classList.remove('open'); $('.agent-head', this.open).setAttribute('aria-expanded', false); }
        toggle(true); this.open = el;
      } else AgentModal.open(this.app, a.id);
    };
    head.addEventListener('click', e => { if (!e.target.closest('.pencil')) act(); });
    head.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === head) { e.preventDefault(); act(); } });
    $('.chev', el).addEventListener('click', e => { if (el.classList.contains('open')) { e.stopPropagation(); toggle(false); } });
    $('.pencil', el).addEventListener('click', e => { e.stopPropagation(); AgentModal.open(this.app, a.id, { edit: true }); });
    $('.agent-body', el).addEventListener('click', e => {
      const pb = e.target.closest('.phone-btn');
      if (pb) { pb.closest('.phone-item').classList.toggle('call-open'); return; }
      if (!e.target.closest('a')) AgentModal.open(this.app, a.id);
    });
    return el;
  }
}

/* ===== إضافة وكيل ===== */
class AddAgentView extends View {
  render() {
    const el = h('section', { class: 'add' });
    el.append(this.header('إضافة وكيل', { back: '#/home' }));
    const blank = { name: '', agencies: [{ no: '', kind: 'food' }], center: this.store.centers[0].no, address: '', phone: '', notes: '', rating: 50 };
    const ed = new AgentEditor(this.store, blank, {
      mode: 'create',
      onSave: d => {
        const a = this.store.addAgent(d);
        Toast.show('تمت إضافة الوكيل');
        this.app.go('#/agents');
        setTimeout(() => AgentModal.open(this.app, a.id), 350);
      }
    });
    el.append(ed.el);
    setTimeout(() => ed.gauge.animateTo(50, 1000), 250);
    return el;
  }
}

/* ===== الزيارات: اختيار المركز ===== */
class VisitsPickView extends View {
  render() {
    const s = this.store, el = h('section', { class: 'visits-pick' });
    el.append(this.header('زيارة جديدة', { back: '#/home' }));
    const prog = s.centers.map(c => ({ c, p: s.progress(c.no) })).filter(x => x.p.done > 0);
    el.insertAdjacentHTML('beforeend', `
      <div class="pick-card">
        <label class="field big"><span>اختر المركز</span>
          <span class="select"><select name="c"><option value="">- اختر مركز التموين -</option>
          ${s.centers.map(c => `<option value="${c.no}">${esc(c.name)} - ${c.no} (${s.agentsOf(c.no).length} وكيل)</option>`).join('')}</select></span></label>
        <button class="btn primary wide" disabled>التالي</button>
      </div>
      ${prog.length ? `<h2 class="sub">رحلات غير مكتملة</h2><div class="resume">${prog.map(x => `<a class="resume-item" href="#/visits/${x.c.no}"><span>${esc(x.c.name)}</span><small>${x.p.done} من ${x.p.total}</small></a>`).join('')}</div>` : ''}`);
    const sel = $('select', el), btn = $('.btn', el);
    sel.addEventListener('change', () => { btn.disabled = !sel.value; });
    btn.addEventListener('click', () => sel.value && this.app.go(`#/visits/${sel.value}`));
    return el;
  }
}

/* ===== الزيارات: قائمة الوكلاء ===== */
class VisitsRunView extends View {
  render() {
    const s = this.store, center = this.params[0];
    if (!s.centers.some(c => c.no === center)) { setTimeout(() => this.app.go('#/visits'), 0); return h('div'); }
    this.center = center;
    const el = h('section', { class: 'visits-run' });
    el.append(this.header(s.centerName(center), { back: '#/visits', actions: `<button class="icon-btn" data-act="print" aria-label="طباعة تقرير الزيارات">${Icons.get('printer')}</button>` }));
    $('[data-act=print]', el).addEventListener('click', async () => {
      const rows = s.visitedRows(center);
      if (!rows.length) return Toast.show('لا توجد زيارات لطباعتها بعد', 'error');
      const o = await Printer.ask({ forms: true });
      if (o) Printer.dispatch(o, { title: 'تقرير زيارة وكلاء التموين', subtitle: `مركز تموين ${s.centerName(center)} - ${center}`, rows });
    });
    el.insertAdjacentHTML('beforeend', `
      <div class="progress"><div class="bar"><i></i></div><span class="ptxt"></span></div>
      <div class="list"></div>
      <div class="finish-wrap" hidden><button class="btn finish wide">تمت الزيارة</button></div>`);
    this.list = $('.list', el);
    s.agentsOf(center).forEach(a => this.list.append(this.row(a)));
    this.el = el;
    this.sync();
    return el;
  }

  row(a) {
    const r = h('article', { class: 'vrow', 'data-id': a.id });
    r.innerHTML = `<span class="bal"></span><div class="vmain"><h3></h3><div class="kchips sm">${Kind.chips(a)}</div><p class="muted"></p></div><div class="vact"></div>`;
    $('h3', r).textContent = a.name;
    $('p', r).textContent = a.address || '';
    this.paint(r, a);
    return r;
  }

  paint(r, a) {
    const v = this.store.visit(a.id), bal = $('.bal', r), act = $('.vact', r);
    r.classList.toggle('done', !!v);
    if (v) {
      bal.innerHTML = Balloon.html(100, { size: 38, visit: true });
      const bad = this.store.hasViolation(a.id);
      act.innerHTML = `<span class="done-tag ${bad ? 'bad' : ''}">${bad ? 'تمت - مخالفة' : 'تمت الزيارة'}</span><button class="icon-btn frm" aria-label="استمارة الزيارة">${Icons.get('sheet')}</button><button class="icon-btn undo" aria-label="تراجع عن الزيارة">${Icons.get('undo')}</button>`;
      $('.frm', act).addEventListener('click', () => VisitForm.open(this.app, a, { form: v.form, edit: true, onSubmit: f => this.store.updateVisitForm(a.id, f) }));
      $('.undo', act).addEventListener('click', async () => {
        const ok = await Dialog.confirm({ title: 'التراجع عن الزيارة؟', text: bad ? 'ستُحذف أيضاً المخالفة المسجلة في هذه الزيارة.' : 'سيعود الوكيل إلى قائمة غير المزارين.', ok: 'تراجع', danger: true });
        if (ok) { this.store.undoVisit(a.id); this.paint(r, a); this.sync(); }
      });
    } else {
      bal.innerHTML = Balloon.html(a.rating, { size: 34 });
      act.innerHTML = `<button class="btn visit">تمت الزيارة</button>`;
      $('.visit', act).addEventListener('click', () => VisitForm.open(this.app, a, { onSubmit: f => this.ask(a, r, f) }));
    }
  }

  ask(a, r, form) {
    const n = FormSpec.problems(form);
    const node = h('div', { class: 'dlg' },
      h('h2', {}, 'هل توجد مخالفات؟'), h('p', {}, a.name),
      n ? h('p', { class: 'muted' }, `في الاستمارة ${n} إجابة سلبية.`) : null,
      h('div', { class: 'dlg-actions' },
        h('button', { class: 'btn primary', onclick: () => { this.finish(a, r, [], form); m.close(); } }, 'لا'),
        h('button', { class: 'btn danger-soft', onclick: () => { this.violation(a, r, form); m.close(); } }, 'نعم')));
    const m = Modal.open(node, { variant: 'dialog' });
  }

  violation(a, r, form) {
    const ta = h('textarea', { rows: 4, placeholder: 'اكتب نوع المخالفة', 'aria-label': 'نوع المخالفة' });
    const send = h('button', { class: 'btn primary', disabled: true }, 'إرسال');
    ta.addEventListener('input', () => { send.disabled = !ta.value.trim(); });
    const att = new Attach();
    const node = h('div', { class: 'dlg' }, h('h2', {}, 'نوع المخالفة'), h('p', {}, a.name),
      h('label', { class: 'field' }, ta), att.el,
      h('div', { class: 'dlg-actions' }, send, h('button', { class: 'btn ghost', onclick: () => m.close() }, 'إلغاء')));
    send.addEventListener('click', () => {
      const v = this.store.addViolation(a.id, ta.value.trim(), { photo: att.photo, loc: att.loc });
      this.finish(a, r, [v.id], form);
      m.close();
    });
    const m = Modal.open(node, { variant: 'dialog' });
    setTimeout(() => ta.focus(), 300);
  }

  finish(a, r, violIds, form) {
    this.store.markVisit(a.id, violIds, form);
    this.paint(r, a);
    this.sync();
    setTimeout(() => Burst.fire($('.balloon', r)), 120);
  }

  sync() {
    const { total, done } = this.store.progress(this.center);
    $('.bar i', this.el).style.width = total ? `${done / total * 100}%` : '0%';
    $('.ptxt', this.el).textContent = `${done} من ${total}`;
    const fw = $('.finish-wrap', this.el), all = total > 0 && done === total;
    if (all && fw.hidden) { fw.hidden = false; requestAnimationFrame(() => fw.classList.add('in')); }
    if (!all) { fw.classList.remove('in'); fw.hidden = true; }
    if (!this.bound) {
      this.bound = true;
      $('.finish', this.el).addEventListener('click', () => {
        const trip = this.store.finishTrip(this.center);
        this.app.go('#/home');
        setTimeout(() => TripResult.open(this.app, trip), 450);
      });
    }
  }
}

/* ===== تقييم الرحلة ===== */
class TripResult {
  static open(app, trip) {
    const s = app.store, t = Tier.of(trip.score);
    const clean = trip.total - trip.violated;
    const node = h('div', { class: 'trip' });
    node.innerHTML = `
      <h2>تقييم الرحلة</h2><p class="muted">${esc(s.centerName(trip.center))}</p>
      <div class="gslot"></div>
      <p class="verdict">${trip.violated ? `سُجلت مخالفات عند ${trip.violated} من ${trip.total} وكيل.` : 'أنهيت الرحلة دون أي مخالفة.'}</p>
      <dl class="tstats">
        <div><dt>الوكلاء</dt><dd>${trip.total}</dd></div>
        <div><dt>بلا مخالفات</dt><dd>${clean}</dd></div>
        <div><dt>مخالفون</dt><dd>${trip.violated}</dd></div>
        <div><dt>المدة</dt><dd>${esc(Fmt.duration(trip.at - trip.startedAt))}</dd></div>
      </dl>
      <div class="dlg-actions">${trip.rows ? `<button class="btn primary wide" data-a="print">${Icons.get('printer')} طباعة التقرير</button>` : ''}<button class="btn ${trip.rows ? 'ghost' : 'primary'} wide" data-a="done">تم</button></div>`;
    const g = new Gauge(0); $('.gslot', node).append(g.el);
    const m = Modal.open(node, { variant: 'sheet' });
    $('[data-a=done]', node).addEventListener('click', () => m.close());
    const pb = $('[data-a=print]', node);
    pb && pb.addEventListener('click', async () => {
      const o = await Printer.ask({ forms: true });
      if (o) Printer.dispatch(o, { title: 'تقرير زيارة وكلاء التموين', subtitle: `مركز تموين ${s.centerName(trip.center)} - ${trip.center}`, rows: trip.rows });
    });
    setTimeout(() => g.animateTo(trip.score, 1800), 380);
  }
}

/* ===== المخالفات ===== */
class ViolationsView extends View {
  render() {
    const el = h('section', { class: 'viols' });
    el.append(this.header('المخالفات'));
    this.list = h('div', { class: 'list' });
    el.append(this.list);
    this.listen(this.store, 'change', () => this.paint());
    this.paint();
    return el;
  }

  paint() {
    const s = this.store;
    const items = [...s.violations].sort((a, b) => b.at - a.at);
    this.list.innerHTML = '';
    if (!items.length) {
      this.list.innerHTML = `<div class="empty"><p>لا توجد مخالفات مسجلة.</p><p class="muted">تظهر هنا المخالفات التي تسجلها أثناء الزيارات.</p></div>`;
      return;
    }
    items.forEach(v => {
      const a = s.agent(v.agentId); if (!a) return;
      const r = h('button', { class: 'vio', type: 'button' });
      r.innerHTML = `<span class="vio-mark">${Icons.get('alert')}</span><span class="vio-main"><strong></strong><small></small><em></em></span><time>${esc(Fmt.when(v.at))}${v.photo ? `<br>${Icons.get('camera')}` : ''}</time>`;
      $('strong', r).textContent = a.name;
      $('small', r).textContent = s.centerName(a.center);
      $('em', r).textContent = v.type;
      r.addEventListener('click', () => this.edit(v, a));
      this.list.append(r);
    });
  }

  edit(v, a) {
    const ta = h('textarea', { rows: 4, 'aria-label': 'نوع المخالفة' }); ta.value = v.type;
    const att = new Attach({ photo: v.photo, loc: v.loc });
    const save = h('button', { class: 'btn primary' }, 'حفظ التعديل');
    const del = h('button', { class: 'btn danger-soft' }, 'إزالة المخالفة');
    const node = h('div', { class: 'dlg viol-edit' },
      h('h2', {}, a.name), h('p', { class: 'muted' }, `${this.store.centerName(a.center)} - ${Fmt.when(v.at)}`),
      h('label', { class: 'field' }, h('span', {}, 'نوع المخالفة'), ta), att.el,
      h('div', { class: 'dlg-actions' }, save, del, h('button', { class: 'btn ghost', onclick: () => m.close() }, 'إغلاق')));
    save.addEventListener('click', () => {
      const t = ta.value.trim(); if (!t) { Toast.show('اكتب نوع المخالفة', 'error'); return; }
      this.store.updateViolation(v.id, { type: t, photo: att.photo, loc: att.loc }); Toast.show('تم حفظ التعديل'); m.close();
    });
    del.addEventListener('click', async () => {
      const ok = await Dialog.confirm({ title: 'إزالة المخالفة؟', text: 'ستُحذف هذه المخالفة من السجل.', ok: 'إزالة', danger: true });
      if (ok) { this.store.removeViolation(v.id); Toast.show('تمت إزالة المخالفة'); Modal.closeAll(); }
    });
    const m = Modal.open(node, { variant: 'dialog' });
  }
}
