'use strict';
/* ---------- التخزين المحلي ---------- */
class Store extends EventTarget {
  static KEY = 'maysan.db.v1';

  constructor() {
    super();
    this.db = this.load();
    this.save();
  }

  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(Store.KEY)); } catch (e) { d = null; }
    if (d && Array.isArray(d.agents)) return Store.migrate(d);
    return Store.fresh();
  }

  static fresh() {
    return {
      ver: 2, centers: SEED.centers,
      agents: SEED.agents.map(a => ({ ...a, rating: 50, notes: '', loc: null })),
      visits: {}, tripStart: {}, violations: [], trips: [], seq: { viol: 1, trip: 1 }
    };
  }

  /* ترحيل النسخ القديمة (وكالة واحدة لكل سطر) إلى البنية الجديدة (وكالات متعددة) */
  static migrate(old) {
    if (old.ver === 2) return old;
    const db = Store.fresh();
    db.tripStart = old.tripStart || {}; db.trips = old.trips || []; db.seq = old.seq || db.seq;
    const byKey = new Map(db.agents.map(a => [a.center + '|' + Fmt.key(a.name), a]));
    const map = new Map();
    let next = db.agents.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    for (const o of old.agents) {
      const k = o.center + '|' + Fmt.key(o.name);
      let t = byKey.get(k);
      if (!t) {
        t = { id: next++, center: o.center, name: o.name, address: o.address || '', phone: o.phone || '', agencies: o.agency ? [{ no: o.agency, kind: 'food' }] : [], rating: 50, notes: '', loc: null };
        db.agents.push(t); byKey.set(k, t);
      }
      if (o.rating !== undefined && o.rating !== 50) t.rating = o.rating;
      if (o.notes) t.notes = t.notes && t.notes !== o.notes ? t.notes + ' - ' + o.notes : o.notes;
      if (o.loc) t.loc = o.loc;
      map.set(o.id, t.id);
    }
    for (const [id, v] of Object.entries(old.visits || {})) { const n = map.get(+id); if (n) db.visits[n] = v; }
    db.violations = (old.violations || []).filter(v => map.has(v.agentId)).map(v => ({ ...v, agentId: map.get(v.agentId) }));
    return db;
  }

  save() {
    try { localStorage.setItem(Store.KEY, JSON.stringify(this.db)); }
    catch (e) { Toast.show('تعذر حفظ البيانات، مساحة التخزين ممتلئة', 'error'); }
  }

  emit() { this.save(); this.dispatchEvent(new Event('change')); }

  /* المراكز */
  get centers() { return this.db.centers; }
  centerName(no) { const c = this.db.centers.find(c => c.no === String(no)); return c ? c.name : `مركز ${no}`; }

  /* الوكلاء */
  get agents() { return this.db.agents; }
  agent(id) { return this.db.agents.find(a => a.id === id); }
  agentsOf(center) { return this.db.agents.filter(a => a.center === String(center)); }
  addAgent(d) {
    const id = this.db.agents.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    const a = { id, agencies: [], center: '', name: '', address: '', phone: '', notes: '', rating: 50, loc: null, ...d };
    this.db.agents.push(a); this.emit(); return a;
  }
  updateAgent(id, patch) { Object.assign(this.agent(id), patch); this.emit(); }
  deleteAgent(id) {
    this.db.agents = this.db.agents.filter(a => a.id !== id);
    this.db.violations = this.db.violations.filter(v => v.agentId !== id);
    delete this.db.visits[id];
    this.emit();
  }
  exportData() { return { app: 'maysan-agents', version: 1, exportedAt: new Date().toISOString(), data: this.db }; }
  importData(obj) {
    const d = obj && obj.app === 'maysan-agents' ? obj.data : null;
    if (!d || !Array.isArray(d.agents) || !Array.isArray(d.centers) || !Array.isArray(d.violations) || !Array.isArray(d.trips) || !d.visits || !d.seq) return false;
    this.db = Store.migrate(d); this.emit(); return true;
  }

  /* المخالفات */
  get violations() { return this.db.violations; }
  violation(id) { return this.db.violations.find(v => v.id === id); }
  addViolation(agentId, type, extra = {}) {
    const v = { id: this.db.seq.viol++, agentId, type, at: Date.now(), photo: extra.photo || null, loc: extra.loc || null };
    this.db.violations.push(v); this.emit(); return v;
  }
  updateViolation(id, patch) { Object.assign(this.violation(id), patch); this.emit(); }
  removeViolation(id) {
    this.db.violations = this.db.violations.filter(v => v.id !== id);
    this.emit();
  }

  /* الزيارات */
  visit(agentId) { return this.db.visits[agentId]; }
  markVisit(agentId, violIds = [], form = null) {
    const a = this.agent(agentId);
    if (!this.db.tripStart[a.center]) this.db.tripStart[a.center] = Date.now();
    this.db.visits[agentId] = { at: Date.now(), violIds, form };
    this.rememberBranch(a.center, form);
    this.emit();
  }
  updateVisitForm(agentId, form) {
    const v = this.db.visits[agentId]; if (!v) return;
    v.form = form; this.rememberBranch(this.agent(agentId).center, form); this.emit();
  }
  rememberBranch(center, form) {
    if (form && form.branch && form.branch.trim()) { this.db.branches = this.db.branches || {}; this.db.branches[center] = form.branch.trim(); }
  }
  branchOf(center) { return (this.db.branches || {})[center] || ''; }
  undoVisit(agentId) {
    const v = this.db.visits[agentId];
    if (v) v.violIds.forEach(id => { this.db.violations = this.db.violations.filter(x => x.id !== id); });
    delete this.db.visits[agentId];
    const a = this.agent(agentId);
    if (!this.agentsOf(a.center).some(x => this.db.visits[x.id])) delete this.db.tripStart[a.center];
    this.emit();
  }
  hasViolation(agentId) {
    const v = this.db.visits[agentId];
    return !!v && v.violIds.some(id => this.violation(id));
  }
  progress(center) {
    const list = this.agentsOf(center);
    return { total: list.length, done: list.filter(a => this.db.visits[a.id]).length };
  }
  finishTrip(center) {
    const list = this.agentsOf(center);
    const bad = list.filter(a => this.hasViolation(a.id)).length;
    const score = list.length ? Math.round((list.length - bad) / list.length * 100) : 0;
    const start = this.db.tripStart[center] || Date.now();
    const rows = list.map(a => this.visitRow(a));
    const trip = { id: this.db.seq.trip++, center: String(center), at: Date.now(), startedAt: start, total: list.length, violated: bad, score, rows };
    this.db.trips.push(trip);
    list.forEach(a => delete this.db.visits[a.id]);
    delete this.db.tripStart[center];
    this.emit();
    return trip;
  }
  /* سطر تقرير لوكيل: تاريخ الزيارة الحالية ومخالفاتها */
  visitRow(a) {
    const v = this.db.visits[a.id];
    return { agentId: a.id, name: a.name, notes: a.notes || '', at: v ? v.at : null, form: v ? (v.form || null) : null,
      viols: v ? v.violIds.map(id => this.violation(id)).filter(Boolean).map(x => ({ type: x.type, at: x.at })) : [] };
  }
  visitedRows(center) { return this.agentsOf(center).filter(a => this.db.visits[a.id]).map(a => this.visitRow(a)); }
  lastVisitAt(agentId) {
    const v = this.db.visits[agentId];
    if (v) return v.at;
    for (let i = this.db.trips.length - 1; i >= 0; i--) {
      const r = (this.db.trips[i].rows || []).find(x => x.agentId === agentId && x.at);
      if (r) return r.at;
    }
    return null;
  }
  /* آخر زيارة للوكيل: الحالية أو من سجل الرحلات (مع الاستمارة) */
  lastRow(agentId) {
    const a = this.agent(agentId);
    if (a && this.db.visits[agentId]) return this.visitRow(a);
    for (let i = this.db.trips.length - 1; i >= 0; i--) {
      const r = (this.db.trips[i].rows || []).find(x => x.agentId === agentId && x.at);
      if (r) return r;
    }
    return null;
  }
  agentReport(a) {
    const lr = this.lastRow(a.id);
    return [{ name: a.name, notes: a.notes || '', at: this.lastVisitAt(a.id), form: lr ? lr.form : null,
      viols: this.db.violations.filter(x => x.agentId === a.id).sort((x, y) => y.at - x.at).map(x => ({ type: x.type, at: x.at })) }];
  }
  get lastTrip() { return this.db.trips[this.db.trips.length - 1]; }
}
