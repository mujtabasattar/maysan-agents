'use strict';
/* ---------- مكونات الواجهة ---------- */
class Toast {
  static show(msg, kind = 'ok') {
    const t = h('div', { class: `toast ${kind}`, role: 'status' }, msg);
    $('#toasts').append(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 350); }, 2600);
  }
}

class Modal {
  static stack = [];
  static pushed = false;
  static skipPop = false;

  static open(node, { variant = 'sheet', onClose } = {}) {
    const ov = h('div', { class: 'overlay' });
    const box = h('div', { class: `modal ${variant}`, role: 'dialog', 'aria-modal': 'true' }, node);
    ov.append(box);
    const m = { ov, box, onClose, closing: false, prevFocus: document.activeElement };
    m.close = (viaPop) => Modal.close(m, viaPop);
    ov.addEventListener('pointerdown', e => { if (e.target === ov) m.close(); });
    document.body.append(ov);
    if (!Modal.stack.length && !Modal.pushed) { history.pushState({ modal: 1 }, ''); Modal.pushed = true; }
    Modal.stack.push(m);
    requestAnimationFrame(() => ov.classList.add('show'));
    return m;
  }

  static close(m, viaPop = false) {
    if (m.closing) return;
    m.closing = true;
    Modal.stack = Modal.stack.filter(x => x !== m);
    m.ov.classList.remove('show');
    setTimeout(() => m.ov.remove(), 280);
    if (!Modal.stack.length && Modal.pushed) {
      Modal.pushed = false;
      if (!viaPop) { Modal.skipPop = true; history.back(); }
    }
    try { m.prevFocus && m.prevFocus.focus && m.prevFocus.focus({ preventScroll: true }); } catch (e) {}
    m.onClose && m.onClose();
  }

  static closeAll() { [...Modal.stack].reverse().forEach(m => m.close()); }

  static init() {
    addEventListener('popstate', () => {
      if (Modal.skipPop) { Modal.skipPop = false; return; }
      const top = Modal.stack[Modal.stack.length - 1];
      if (top) {
        top.close(true);
        if (Modal.stack.length) history.pushState({ modal: 1 }, '');
      }
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape') { const top = Modal.stack[Modal.stack.length - 1]; top && top.close(); }
    });
  }
}

class Dialog {
  static confirm({ title, text = '', ok = 'تأكيد', cancel = 'إلغاء', danger = false }) {
    return new Promise(res => {
      let result = false;
      const node = h('div', { class: 'dlg' },
        h('h2', {}, title), text ? h('p', {}, text) : null,
        h('div', { class: 'dlg-actions' },
          h('button', { class: `btn ${danger ? 'danger' : 'primary'}`, onclick: () => { result = true; m.close(); } }, ok),
          h('button', { class: 'btn ghost', onclick: () => m.close() }, cancel)));
      const m = Modal.open(node, { variant: 'dialog', onClose: () => res(result) });
    });
  }
}

/* ---------- البالون ---------- */
class Balloon {
  static STARS = [[-6, 8, 0], [92, 2, .6], [100, 48, 1.1], [-10, 52, .3], [82, 82, .9], [8, -6, 1.4]];

  static html(value, { size = 34, visit = false } = {}) {
    const v = Tier.clamp(value);
    const key = visit ? 'visit' : Tier.of(v).key;
    return `<span class="balloon t-${key}" style="--s:${size}px" data-v="${v}">
      ${visit ? '<i class="prisms"></i>' : ''}<i class="body"></i><i class="knot"></i><i class="str"></i>
      <b>${visit ? Icons.get('check') : v}</b>${Balloon.starsHtml(key)}</span>`;
  }
  static starsHtml(key) {
    if (key !== 'purple') return '';
    return Balloon.STARS.map(([x, y, d]) => `<u class="star" style="--x:${x}%;--y:${y}%;--d:${d}s"></u>`).join('');
  }
  static update(el, value) {
    const v = Tier.clamp(value), t = Tier.of(v);
    el.className = `balloon t-${t.key}`;
    el.dataset.v = v;
    el.querySelector('b').textContent = v;
    el.querySelectorAll('.star').forEach(s => s.remove());
    if (t.key === 'purple') el.insertAdjacentHTML('beforeend', Balloon.starsHtml('purple'));
  }
}

/* ---------- انفجار المناشير الخضراء ---------- */
class Burst {
  static fire(anchor, rgb = '70,235,150') {
    if (reduceMotion() || !anchor) return;
    const r = anchor.getBoundingClientRect();
    const box = h('div', { class: 'burst', style: `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px` });
    const n = 16;
    for (let i = 0; i < n; i++) {
      const ang = (360 / n) * i + (Math.random() * 14 - 7);
      const len = 26 + Math.random() * 30, dist = 46 + Math.random() * 40;
      box.append(h('i', { style: `--a:${ang}deg;--l:${len}px;--d:${dist}px;--c:${rgb};animation-delay:${Math.random() * 80}ms` }));
    }
    box.append(h('em', { style: `--c:${rgb}` }));
    document.body.append(box);
    setTimeout(() => box.remove(), 1200);
  }
}

/* ---------- العداد نصف الدائري ---------- */
class Gauge {
  static CX = 120; static CY = 118; static R = 90;
  static LEN = Math.PI * 90;

  constructor(value = 0, { label = true } = {}) {
    const { CX, CY, R } = Gauge;
    const pt = (v, r) => { const a = Math.PI * (1 - v / 100); return [CX + r * Math.cos(a), CY - r * Math.sin(a)]; };
    const ticks = [30, 40, 70, 90].map(v => {
      const [x1, y1] = pt(v, R - 12), [x2, y2] = pt(v, R + 12);
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="g-tick"/>`;
    }).join('');
    this.el = h('div', { class: 'gauge' });
    this.el.innerHTML = `<svg viewBox="0 0 240 156" role="img" aria-label="التقييم">
      <path class="g-track" d="M${CX - R} ${CY} A${R} ${R} 0 0 1 ${CX + R} ${CY}"/>
      <path class="g-glow" d="M${CX - R} ${CY} A${R} ${R} 0 0 1 ${CX + R} ${CY}"/>
      <path class="g-val" d="M${CX - R} ${CY} A${R} ${R} 0 0 1 ${CX + R} ${CY}"/>
      ${ticks}
      <g class="g-needle"><line x1="${CX - 56}" y1="${CY}" x2="${CX - 76}" y2="${CY}"/><circle cx="${CX - 56}" cy="${CY}" r="3.5"/></g>
      <text x="${CX}" y="${CY - 22}" class="g-num" text-anchor="middle">0</text>
      ${label ? `<text x="${CX}" y="${CY + 22}" class="g-lbl" text-anchor="middle"></text>` : ''}
    </svg>`;
    this.val = this.el.querySelector('.g-val');
    this.glow = this.el.querySelector('.g-glow');
    this.needle = this.el.querySelector('.g-needle');
    this.num = this.el.querySelector('.g-num');
    this.lbl = this.el.querySelector('.g-lbl');
    this.cur = 0; this.target = Tier.clamp(value);
    this.draw(0);
  }

  draw(v) {
    const t = Tier.of(Math.round(v)), len = Gauge.LEN;
    const dash = `${(len * v / 100).toFixed(2)} ${len + 2}`;
    this.val.style.strokeDasharray = dash;
    this.glow.style.strokeDasharray = dash;
    this.needle.style.transform = `rotate(${(180 * v / 100).toFixed(2)}deg)`;
    this.el.style.setProperty('--c', t.color);
    this.el.dataset.tier = t.key;
    this.num.textContent = Math.round(v);
    if (this.lbl) this.lbl.textContent = t.label;
    this.cur = v;
  }

  set(v) { cancelAnimationFrame(this.raf); this.draw(Tier.clamp(v)); }

  animateTo(v, ms = 1500) {
    v = Tier.clamp(v);
    cancelAnimationFrame(this.raf);
    if (reduceMotion()) return this.draw(v);
    const from = this.cur, t0 = performance.now();
    const ease = x => 1 - Math.pow(1 - x, 3);
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      this.draw(from + (v - from) * ease(k));
      if (k < 1) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }
}
