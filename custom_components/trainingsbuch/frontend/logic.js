// Rechnen ohne Oberfläche
const MUSCLE = { ch: 'Brust', la: 'Latissimus', mb: 'Oberer Rücken', lb: 'Unterer Rücken', tp: 'Trapez', sh: 'Schultern', bi: 'Bizeps', tr: 'Trizeps', fo: 'Unterarme', ab: 'Bauch', qu: 'Quadrizeps', hs: 'Beinbeuger', gl: 'Gesäß', ca: 'Waden', ad: 'Adduktoren', at: 'Abduktoren', ne: 'Nacken' };
const GROUPS = { Brust: ['ch'], Rücken: ['la', 'mb', 'lb', 'tp'], Schultern: ['sh'], Bizeps: ['bi'], Trizeps: ['tr'], Bauch: ['ab'], Beine: ['qu', 'hs', 'ad', 'at'], Gesäß: ['gl'], Waden: ['ca'], Unterarme: ['fo'], Nacken: ['ne'] };
const GEAR = { ma: 'Maschine', ca: 'Kabelzug', bb: 'Langhantel', db: 'Kurzhanteln', ez: 'SZ-Stange', bw: 'Eigengewicht', ke: 'Kettlebell', ba: 'Band', mb: 'Medizinball', eb: 'Gymnastikball', fr: 'Faszienrolle', ot: 'Sonstiges' };
const KIND = { w: 'Gewicht und Wiederholungen', r: 'Wiederholungen', t: 'Zeit', h: 'Gewicht und Zeit', c: 'Zeit und Strecke' };
const FIELDS = { w: [['kg', 'kg'], ['reps', 'Wdh.']], r: [['kg', '+ kg'], ['reps', 'Wdh.']], t: [['sec', 'Sek.']], h: [['kg', 'kg'], ['sec', 'Sek.']], c: [['min', 'Min.'], ['km', 'km']] };
const SETKIND = { n: 'Normal', w: 'Aufwärmen', d: 'Dropsatz', f: 'Bis zum Muskelversagen' };
const DAY = 864e5;
const nf = (x, d = 2) => Number(x).toLocaleString('de-AT', { maximumFractionDigits: d });
const num = s => { const n = parseFloat(String(s).replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.min(n, 99999) : null; };
const pad = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const monday = (d = new Date()) => { d = new Date(d); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
const dt = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d).toLocaleDateString('de-AT', o);
const mmss = s => { s = Math.max(0, Math.round(s)); return s >= 3600 ? `${s / 3600 | 0}:${pad(s % 3600 / 60 | 0)}:${pad(s % 60)}` : `${s / 60 | 0}:${pad(s % 60)}`; };
const range = r => { const [a, b] = String(r || '').split('-').map(Number); return [a || null, b || a || null]; };
const e1rm = s => s.kg && s.reps ? s.kg * (s.reps === 1 ? 1 : 1 + Math.min(s.reps, 12) / 30) : 0;
const work = i => i.sets.filter(s => s.ok && s.k !== 'w');
const volume = w => w.items.reduce((a, i) => a + work(i).reduce((b, s) => b + (s.kg || 0) * (s.reps || 0), 0), 0);
const setCount = w => w.items.reduce((a, i) => a + work(i).length, 0);
const sorted = () => Object.entries(S.workouts).map(([id, w]) => ({ id, ...w })).sort((a, b) => b.start - a.start);
// Trainings von der Uhr: Sportarten nach der Liste von Zepp2Hass
const SPORT = { 1: 'Laufen', 2: 'Laufband', 3: 'Gehen', 4: 'Radfahren', 5: 'Freies Training', 6: 'Schwimmen', 7: 'Freiwasserschwimmen', 8: 'Radfahren drinnen', 9: 'Crosstrainer', 10: 'Bergsteigen', 11: 'Geländelauf', 12: 'Skifahren', 15: 'Wandern', 17: 'Tennis', 18: 'Fußball', 21: 'Seilspringen', 23: 'Rudergerät', 24: 'Fitness drinnen', 40: 'Gehen drinnen', 42: 'Snowboarden', 43: 'Alpinski', 46: 'Langlaufen', 47: 'Mountainbiken', 49: 'HIIT', 50: 'Rumpftraining', 51: 'Ausdauer gemischt', 52: 'Krafttraining', 53: 'Dehnen', 55: 'Beweglichkeit', 57: 'Step-Training', 58: 'Stepper', 59: 'Turnen', 60: 'Yoga', 61: 'Pilates', 70: 'Klettern', 76: 'Tanzen', 77: 'Zumba', 81: 'Squash', 83: 'Golf', 85: 'Basketball', 88: 'Volleyball', 89: 'Tischtennis', 92: 'Badminton', 97: 'Boxen', 103: 'Kampfsport', 108: 'Treppensteigen', 109: 'Fitness', 130: 'Cross-Training', 141: 'Rudern', 143: 'Spinning', 178: 'Schneeschuhwandern', 184: 'Bouldern', 191: 'Fußball', 194: 'Klettern drinnen', 195: 'Skibergsteigen' };
const sport = w => SPORT[w.sport] || 'Training';
const mins = w => Math.max(1, Math.round((w.end - w.start) / 6e4));
// Gehört eine Aufzeichnung zu einem eingetragenen Training, erscheint sie nur dort
const covers = (w, r) => w.day ? ymd(w.start) === ymd(r.start) && [5, 24, 52, 109].includes(r.sport) : Math.min(w.end, r.end) - Math.max(w.start, r.start) > Math.min(w.end - w.start, r.end - r.start) / 2;
const recorded = w => Object.values(S.watch).filter(r => covers(w, r)).sort((a, b) => a.start - b.start);
const watchOnly = () => { const ws = Object.values(S.workouts); return Object.entries(S.watch).filter(([, r]) => !r.hide && !ws.some(w => covers(w, r))).map(([id, r]) => ({ id, ...r })).sort((a, b) => b.start - a.start); };
const setText = (t, s) => t === 'c' ? [s.min && nf(s.min) + ' min', s.km && nf(s.km) + ' km'].filter(Boolean).join(', ')
  : t === 't' ? nf(s.sec || 0) + ' s' : t === 'h' ? `${nf(s.kg || 0)} kg, ${nf(s.sec || 0)} s`
  : s.kg ? `${nf(s.kg)}×${s.reps || 0}` : `${s.reps || 0} Wdh.`;
const lastItem = (ex, before = Infinity) => { for (const w of sorted()) if (w.start < before) { const i = w.items.find(i => i.ex === ex && i.sets.some(s => s.ok)); if (i) return { ...i, at: w.start }; } return null; };

// Vorschlag für die nächste Einheit: Alle Sätze am oberen Ende geschafft, dann etwas mehr Gewicht
function suggest(item, x, prev) {
  if (!prev || x.t !== 'w' || /mit Unterstützung/.test(x.n)) return 0; // dort heißt mehr Gewicht mehr Hilfe
  const hi = range(item.r)[1], sets = work(prev).filter(s => s.k === 'n');
  if (!hi || sets.length < Math.min(item.sets.filter(s => s.k === 'n').length, 2) || !sets.length || !sets.every(s => s.kg && s.reps >= hi)) return 0;
  return x.q === 'db' || x.q === 'ke' ? 2 : 2.5;
}
// Platzhalter eines Satzes: letzter Wert, Vorschlag oder Ziel aus dem Plan
function ghost(item, x, prev, idx) {
  const s = item.sets[idx], same = prev?.sets.filter(p => p.ok && (p.k === 'w') === (s.k === 'w')) || [];
  const n = item.sets.slice(0, idx).filter(p => (p.k === 'w') === (s.k === 'w')).length;
  const p = same[n] || same.at(-1), up = s.k === 'n' ? suggest(item, x, prev) : 0, [lo, hi] = range(item.r), o = {};
  const above = item.sets.slice(0, idx).filter(p => p.k === s.k && p.ok).at(-1);
  for (const [f] of FIELDS[x.t]) {
    let v = p?.[f] ?? null;
    if (f === 'kg') { if (v != null) v += up; if (above?.kg != null) v = above.kg; }
    else if (f === 'reps') { if (up) v = lo; v ??= lo ?? hi; }
    else if (f === 'sec') v ??= lo; else if (f === 'min') v ??= lo && lo / 60;
    if (v != null) o[f] = v;
  }
  return o;
}
// Bestwerte einer Übung über alle Trainings
function records(ex, t, before = Infinity) {
  const r = { kg: 0, e1: 0, reps: 0, sec: 0, km: 0, min: 0, n: 0 };
  for (const w of Object.values(S.workouts)) if (w.start < before) for (const i of w.items) if (i.ex === ex) for (const s of work(i)) {
    r.n++; r.kg = Math.max(r.kg, s.kg || 0); r.e1 = Math.max(r.e1, e1rm(s)); r.reps = Math.max(r.reps, s.reps || 0); r.sec = Math.max(r.sec, s.sec || 0); r.km = Math.max(r.km, s.km || 0); r.min = Math.max(r.min, s.min || 0);
  }
  return r;
}
function newRecords(w, info) {
  const out = [];
  for (const ex of new Set(w.items.map(i => i.ex))) {
    const x = info(ex), old = records(ex, x.t, w.start), sets = w.items.filter(i => i.ex === ex).flatMap(work);
    if (!old.n || !sets.length) continue;
    const top = f => Math.max(...sets.map(f)), kg = top(s => s.kg || 0), e1 = top(e1rm), reps = top(s => s.reps || 0), sec = top(s => s.sec || 0), km = top(s => s.km || 0);
    if (kg > old.kg) out.push([x.n, `${nf(kg)} kg`]);
    else if (x.t === 'w' && e1 > old.e1 + .01) out.push([x.n, `geschätztes Maximum ${nf(e1, 1)} kg`]);
    else if (x.t === 'r' && !kg && reps > old.reps) out.push([x.n, `${reps} Wiederholungen`]);
    else if (x.t === 't' && sec > old.sec) out.push([x.n, `${sec} Sekunden`]);
    else if (x.t === 'c' && km > old.km) out.push([x.n, `${nf(km)} km`]);
  }
  return out;
}
// Scheiben je Seite
const PLATES = [[25, '#f2454f', 62, 13], [20, '#1b62c4', 62, 12], [15, '#f2c81b', 54, 11], [10, '#1f8f4d', 46, 10], [5, '#f4f4f4', 34, 8], [2.5, '#2b2b2b', 27, 7], [1.25, '#a9a9a9', 21, 6]];
function plates(kg, bar) { let rest = (kg - bar) / 2; const out = []; for (const p of PLATES) while (rest >= p[0] - 1e-9 && out.length < 12) { out.push(p); rest -= p[0]; } return { out, rest: Math.max(0, rest) }; }
function weeks(n) {
  const m = monday(), out = [];
  for (let i = n - 1; i >= 0; i--) { const a = new Date(m); a.setDate(a.getDate() - 7 * i); const b = new Date(a); b.setDate(b.getDate() + 7); const ws = Object.values(S.workouts).filter(w => w.start >= +a && w.start < +b); out.push({ a, ws, vol: ws.reduce((s, w) => s + volume(w), 0) }); }
  return out;
}
function streak(goal) { const ws = weeks(104).reverse(); let n = 0; ws.every((w, i) => { const ok = w.ws.length >= goal; if (ok) n++; return ok || i === 0; }); return n; }
