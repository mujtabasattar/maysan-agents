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
    if (d && Array.isArray(d.agents)) return d;
    return {
      centers: SEED.centers,
      agents: SEED.agents.map(a => ({ ...a, rating: 50, notes: '' })),
      visits: {}, tripStart: {}, violations: [], trips: [], seq: { viol: 1, trip: 1 }
    };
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
    const a = { id, agency: '', center: '', name: '', address: '', phone: '', notes: '', rating: 50, ...d };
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
    this.db = d; this.emit(); return true;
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
  markVisit(agentId, violIds = []) {
    const a = this.agent(agentId);
    if (!this.db.tripStart[a.center]) this.db.tripStart[a.center] = Date.now();
    this.db.visits[agentId] = { at: Date.now(), violIds };
    this.emit();
  }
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
    const trip = { id: this.db.seq.trip++, center: String(center), at: Date.now(), startedAt: start, total: list.length, violated: bad, score };
    this.db.trips.push(trip);
    list.forEach(a => delete this.db.visits[a.id]);
    delete this.db.tripStart[center];
    this.emit();
    return trip;
  }
  get lastTrip() { return this.db.trips[this.db.trips.length - 1]; }
}
