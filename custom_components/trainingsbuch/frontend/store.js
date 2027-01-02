// Speicher: hält alles sofort lokal und gleicht im Hintergrund ab.
// In Home Assistant über die Integration, im Test-Artefakt über dessen Datenbank, sonst nur in diesem Browser.
const TABLES = ['plans', 'workouts', 'body', 'custom', 'settings', 'active'];
const S = Object.fromEntries(TABLES.map(t => [t, {}]));
const host = (() => { try { return window.frameElement?.host; } catch { return null; } })();
const store = {
  mode: 'local', pending: {}, onchange() {}, send: null, key: 'trainingsbuch:test', busy: false,

  load() {
    try {
      const o = JSON.parse(localStorage.getItem(this.key) || localStorage.getItem(this.key.replace('trainingsbuch', 'ironlog')) || '{}');
      for (const t of TABLES) Object.assign(S[t], o.data?.[t]);
      this.pending = o.pending || {};
    } catch { /* ohne lokalen Speicher geht es auch */ }
  },
  cache() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.cacheNow(), 150);
  },
  cacheNow() { try { localStorage.setItem(this.key, JSON.stringify({ data: S, pending: this.pending })); } catch { /* voll oder gesperrt */ } },

  put(table, key, value) {
    if (value === null) delete S[table][key]; else S[table][key] = value;
    this.pending[table + '/' + key] = (this.pending[table + '/' + key] || 0) + 1;
    this.cache();
    clearTimeout(this.wait);
    this.wait = setTimeout(() => this.flush(), 400);
  },
  async flush() {
    if (!this.send || this.busy) return;
    this.busy = true;
    try {
      while (Object.keys(this.pending).length) {
        const was = { ...this.pending };
        for (const t of TABLES) {
          const items = {};
          // In Paketen senden, damit auch ein großer Import durchgeht
          for (const p of Object.keys(was).filter(p => p.startsWith(t + '/')).slice(0, 25)) { const k = p.slice(t.length + 1); items[k] = S[t][k] ?? null; }
          if (!Object.keys(items).length) continue;
          await this.send(t, JSON.parse(JSON.stringify(items)));
          for (const k of Object.keys(items)) if (this.pending[t + '/' + k] === was[t + '/' + k]) delete this.pending[t + '/' + k];
        }
      }
      this.failed = false;
    } catch (e) {
      console.warn('Trainingsbuch: Speichern wird wiederholt', e);
      this.failed = true;
      clearTimeout(this.wait);
      this.wait = setTimeout(() => this.flush(), 8000);
    }
    this.busy = false;
    this.cache();
    this.onsync?.();
  },
  // Stand vom Server übernehmen; noch nicht gesendete Änderungen gehen vor
  receive(table, items, full) {
    let changed = false;
    const set = (k, v) => {
      if (this.pending[table + '/' + k]) return;
      if (JSON.stringify(S[table][k] ?? null) === JSON.stringify(v ?? null)) return;
      if (v == null) delete S[table][k]; else S[table][k] = v;
      changed = true;
    };
    for (const [k, v] of Object.entries(items)) set(k, v);
    if (full) for (const k of Object.keys(S[table])) if (!(k in items)) set(k, null);
    return changed;
  },
  receiveAll(data, whole = true) {
    const changed = TABLES.map(t => this.receive(t, data[t] || {}, whole)).some(Boolean);
    this.cache();
    if (changed) this.onchange();
    this.flush();
  },

  async start() {
    if (host?.hass) {
      this.mode = 'ha'; this.key = 'trainingsbuch:' + host.hass.user.id;
      this.load();
      this.send = (table, items) => host.hass.callWS({ type: 'trainingsbuch/write', table, items, now: Date.now() });
      host.hass.connection.subscribeMessage(m => {
        if (m.full) this.receiveAll(m.full);
        else if (this.receive(m.table, m.items)) { this.cache(); this.onchange(); }
      }, { type: 'trainingsbuch/subscribe' }).catch(e => { this.error = e?.message || 'Keine Verbindung zum Trainingsbuch'; this.onchange(); });
      return;
    }
    this.load();
    if (window.claude?.use) this.startArtifact();
  },
  async startArtifact() {
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const id = db && user && await user.id();
      if (!id) return;
      const col = db.collection(`data/users/${id}/log/items`);
      this.send = async (table, items) => {
        for (const [k, v] of Object.entries(items)) {
          const ref = db.doc(`data/users/${id}/log/items/${table}-${k}`);
          if (v === null) await ref.delete(); else await ref.set({ t: table, k, v: JSON.stringify(v) });
        }
      };
      this.mode = 'db';
      col.onSnapshot(snap => {
        if (snap.metadata?.fromCache && !snap.docs.length) return;
        const all = Object.fromEntries(TABLES.map(t => [t, {}]));
        for (const d of snap.docs) { const x = d.data(); try { if (all[x.t]) all[x.t][x.k] = JSON.parse(x.v); } catch { /* unlesbar */ } }
        this.receiveAll(all, !snap.metadata?.fromCache); // ein unvollständiger Stand löscht nichts
      }, e => console.warn('Trainingsbuch: Datenbank', e));
    } catch (e) { console.warn('Trainingsbuch: nur lokal', e); }
  },
};
// Beim Sperren oder Wechseln hält das Handy die Seite an, daher vorher alles wegschicken
addEventListener('pagehide', () => { store.cacheNow(); store.flush(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') store.cacheNow(); store.flush(); });
addEventListener('online', () => store.flush());
