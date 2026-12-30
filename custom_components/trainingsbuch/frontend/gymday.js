// Import aus Gym Day: CSV-Export oder ZIP-Sicherung mit WorkoutSession.json
const GD_COLS = { date: ['date', 'datum'], name: ['workout name', 'workout', 'training', 'trainingsname'], ex: ['exercise', 'exercise name', 'übung'], set: ['set', 'satz'], kg: ['weight', 'gewicht', 'weight (kg)', 'weight kg'], reps: ['reps', 'wiederholungen', 'wdh.', 'wdh'], km: ['distance', 'distanz', 'strecke'], sec: ['duration', 'dauer', 'zeit'], unit: ['measurement unit', 'unit', 'maßeinheit', 'einheit'], note: ['notes', 'note', 'notizen', 'notiz'] };
// Übliche Kurznamen auf den englischen Namen in der Übungsliste (oder den deutschen bei eigenen Einträgen)
const GD_ALIAS = `bankdrücken=Barbell Bench Press - Medium Grip|kniebeuge=Barbell Squat|kniebeugen=Barbell Squat|schulterdrücken=Dumbbell Shoulder Press|latzug=Wide-Grip Lat Pulldown|bizepscurls=Dumbbell Bicep Curl|seitheben=Side Lateral Raise|wadenheben=Standing Calf Raises|bench press=Barbell Bench Press - Medium Grip|barbell bench press=Barbell Bench Press - Medium Grip|incline bench press=Barbell Incline Bench Press - Medium Grip|incline barbell bench press=Barbell Incline Bench Press - Medium Grip|decline bench press=Decline Barbell Bench Press|incline dumbbell bench press=Incline Dumbbell Press|incline dumbbell fly=Incline Dumbbell Flyes|dumbbell fly=Dumbbell Flyes|cable fly=Cable Crossover|cable flye=Cable Crossover|cable crossover=Cable Crossover|pec deck=Butterfly|pec fly=Butterfly|chest fly machine=Butterfly|machine fly=Butterfly|pec deck fly=Butterfly|chest press=Leverage Chest Press|machine chest press=Leverage Chest Press|chest press machine=Leverage Chest Press|incline chest press machine=Leverage Incline Chest Press|squat=Barbell Squat|barbell squat=Barbell Squat|back squat=Barbell Squat|front squat=Front Barbell Squat|barbell front squat=Front Barbell Squat|hack squat=Hack Squat|smith machine squat=Smith Machine Squat|bulgarian split squat=Split Squat with Dumbbells|dumbbell bulgarian split squat=Split Squat with Dumbbells|deadlift=Barbell Deadlift|barbell deadlift=Barbell Deadlift|sumo deadlift=Sumo Deadlift|trap bar deadlift=Trap Bar Deadlift|romanian deadlift=Romanian Deadlift|barbell romanian deadlift=Romanian Deadlift|dumbbell romanian deadlift=Rumänisches Kreuzheben mit Kurzhanteln|stiff leg deadlift=Stiff-Legged Barbell Deadlift|overhead press=Standing Military Press|barbell overhead press=Standing Military Press|military press=Standing Military Press|standing overhead press=Standing Military Press|seated barbell shoulder press=Seated Barbell Military Press|shoulder press=Barbell Shoulder Press|dumbbell shoulder press=Dumbbell Shoulder Press|seated dumbbell shoulder press=Seated Dumbbell Press|seated dumbbell press=Seated Dumbbell Press|machine shoulder press=Machine Shoulder (Military) Press|shoulder press machine=Machine Shoulder (Military) Press|arnold press=Arnold Dumbbell Press|lateral raise=Side Lateral Raise|dumbbell lateral raise=Side Lateral Raise|side lateral raise=Side Lateral Raise|cable lateral raise=Standing Low-Pulley Deltoid Raise|machine lateral raise=Seitheben an der Maschine|lateral raise machine=Seitheben an der Maschine|front raise=Front Two-Dumbbell Raise|dumbbell front raise=Front Two-Dumbbell Raise|rear delt fly=Reverse Flyes|dumbbell rear delt fly=Reverse Flyes|reverse fly=Reverse Flyes|reverse pec deck=Reverse Machine Flyes|rear delt machine=Reverse Machine Flyes|rear delt fly machine=Reverse Machine Flyes|face pull=Face Pull|cable face pull=Face Pull|upright row=Upright Barbell Row|barbell row=Bent Over Barbell Row|bent over row=Bent Over Barbell Row|barbell bent over row=Bent Over Barbell Row|pendlay row=Pendlay Row|dumbbell row=One-Arm Dumbbell Row|one arm dumbbell row=One-Arm Dumbbell Row|single arm dumbbell row=One-Arm Dumbbell Row|seated row=Seated Cable Rows|cable row=Seated Cable Rows|seated cable row=Seated Cable Rows|machine row=Tiefes Rudern an der Maschine|seated machine row=Tiefes Rudern an der Maschine|t bar row=T-Bar Row with Handle|pullup=Pullups|chinup=Chin-Up|assisted pullup=Klimmzugmaschine mit Unterstützung|weighted pullup=Weighted Pull Ups|lat pulldown=Wide-Grip Lat Pulldown|cable lat pulldown=Wide-Grip Lat Pulldown|wide grip lat pulldown=Wide-Grip Lat Pulldown|close grip lat pulldown=Close-Grip Front Lat Pulldown|straight arm pulldown=Straight-Arm Pulldown|dip=Dips - Triceps Version|triceps dip=Dips - Triceps Version|chest dip=Dips - Chest Version|bench dip=Bench Dips|assisted dip=Dip-Maschine mit Unterstützung|pushup=Pushups|bicep curl=Dumbbell Bicep Curl|biceps curl=Dumbbell Bicep Curl|dumbbell curl=Dumbbell Bicep Curl|dumbbell bicep curl=Dumbbell Bicep Curl|barbell curl=Barbell Curl|ez bar curl=EZ-Bar Curl|ez curl=EZ-Bar Curl|hammer curl=Hammer Curls|dumbbell hammer curl=Hammer Curls|incline dumbbell curl=Incline Dumbbell Curl|preacher curl=Preacher Curl|machine bicep curl=Machine Bicep Curl|cable curl=Standing Biceps Cable Curl|cable bicep curl=Standing Biceps Cable Curl|concentration curl=Concentration Curls|triceps pushdown=Triceps Pushdown|tricep pushdown=Triceps Pushdown|cable triceps pushdown=Triceps Pushdown|rope pushdown=Triceps Pushdown - Rope Attachment|rope triceps pushdown=Triceps Pushdown - Rope Attachment|triceps rope pushdown=Triceps Pushdown - Rope Attachment|skull crusher=EZ-Bar Skullcrusher|skullcrusher=EZ-Bar Skullcrusher|lying triceps extension=EZ-Bar Skullcrusher|overhead triceps extension=Standing Dumbbell Triceps Extension|dumbbell triceps extension=Standing Dumbbell Triceps Extension|triceps extension=Machine Triceps Extension|triceps kickback=Tricep Dumbbell Kickback|close grip bench press=Close-Grip Barbell Bench Press|leg press=Leg Press|leg extension=Leg Extensions|leg curl=Seated Leg Curl|seated leg curl=Seated Leg Curl|lying leg curl=Lying Leg Curls|calf raise=Standing Calf Raises|standing calf raise=Standing Calf Raises|seated calf raise=Seated Calf Raise|calf press=Calf Press|hip thrust=Barbell Hip Thrust|barbell hip thrust=Barbell Hip Thrust|glute bridge=Butt Lift (Bridge)|hip abduction=Thigh Abductor|hip abductor=Thigh Abductor|hip adduction=Thigh Adductor|hip adductor=Thigh Adductor|lunge=Dumbbell Lunges|dumbbell lunge=Dumbbell Lunges|barbell lunge=Barbell Lunge|walking lunge=Bodyweight Walking Lunge|good morning=Good Morning|back extension=Hyperextensions (Back Extensions)|hyperextension=Hyperextensions (Back Extensions)|crunch=Crunches|situp=Sit-Up|cable crunch=Cable Crunch|ab crunch machine=Ab Crunch Machine|machine crunch=Ab Crunch Machine|hanging leg raise=Hanging Leg Raise|leg raise=Flat Bench Lying Leg Raise|knee raise=Knee/Hip Raise On Parallel Bars|captain chair=Knee/Hip Raise On Parallel Bars|russian twist=Russian Twist|plank=Plank|side plank=Side Bridge|shrug=Barbell Shrug|barbell shrug=Barbell Shrug|dumbbell shrug=Dumbbell Shrug|farmer walk=Farmer's Walk|running=Running, Treadmill|run=Running, Treadmill|treadmill=Running, Treadmill|walking=Walking, Treadmill|cycling=Bicycling, Stationary|stationary bike=Bicycling, Stationary|exercise bike=Bicycling, Stationary|rowing=Rowing, Stationary|rowing machine=Rowing, Stationary|elliptical=Elliptical Trainer|stair climber=Stairmaster|power clean=Power Clean|clean and jerk=Clean and Jerk|kettlebell swing=Beidarmiger Kettlebell-Swing|wrist curl=Seated Palm-Up Barbell Wrist Curl`;
// Übungsnamen der deutschen Gym-Day-App
const GD_DE = `Kniebeugen mit Langhantel=Kniebeuge mit Langhantel|Bankdrücken mit Langhantel=Bankdrücken mit der Langhantel|Vorgebeugtes Langhantelrudern=Vorgebeugtes Rudern mit Langhantel|Schulterdrücken=Military Press stehend|Kreuzheben mit Langhantel=Kreuzheben|Beincurl sitzend=Beinbeuger sitzend|Beincurls liegend=Beinbeuger liegend|Beinbeuger stehend=Beinbeuger stehend|Bankdrücken mit Kurzhantel=Bankdrücken mit Kurzhanteln|Bizepscurl mit Kurzhantel=Bizepscurls mit Kurzhanteln|Bizepscurl mit Langhantel=Langhantel-Curls|Wadenheben mit Kurzhantel im Stehen=Wadenheben stehend mit Kurzhantel|Ausfallschritte mit Kurzhantel=Ausfallschritte mit Kurzhanteln|Bankdrücken mit Kurzhanteln auf Schrägbank=Schrägbankdrücken mit Kurzhanteln|Latzug mit breitem Griff=Breiter Latzug zur Brust|Latzug mit engem Griff=Enger Latzug zur Brust|Trizeps Kickbacks mit Kurzhantel=Trizeps-Kickbacks mit Kurzhantel|Hammercurls mit Kurzhantel=Hammercurls|Schulterheben mit Kurzhantel=Shrugs mit Kurzhanteln|Schulterheben mit Langhantel=Shrugs mit Langhantel|Schulterheben an der Multipresse=Shrugs hinter dem Rücken (Multipresse)|Trizepsstrecker im Stehen mit Kurzhantel=Trizepsstrecken über Kopf mit Kurzhantel|Trizepsstrecker mit Kurzhantel im Sitzen=Trizepsstrecken über Kopf sitzend|Trizepsstrecker mit Kurzhantel im Liegen=Trizepsstrecken liegend mit Kurzhanteln|Trizepsdrücken mit Langhantel im Liegen=Skull Crusher mit SZ-Stange|Trizepsstrecker über Kopf mit Kabel=Trizepsstrecken über Kopf am Seil|Trizepsdrücken am Kabelzug mit Seil=Trizepsdrücken am Seil|Butterfly=Butterfly-Maschine|Butterfly Reverse=Reverse Butterfly|Brust Dips=Dips für die Brust|Trizeps Dips=Dips für den Trizeps|Trizeps Dips mit Unterstützung=Dip-Maschine mit Unterstützung|Brust Dips mit Unterstützung=Dip-Maschine mit Unterstützung|Trizeps Dip Maschine im Sitzen=Dip-Maschine|Dips mit Bank=Bank-Dips|Kabelrudern im Sitzen=Kabelrudern sitzend|Klimmzüge mit Untergriff=Klimmzüge im Untergriff (Chin-ups)|Klimmzüge mit Unterstützung=Klimmzugmaschine mit Unterstützung|Seitheben mit Kurzhantel=Seitheben mit Kurzhanteln|Seitenhebemaschine=Seitheben an der Maschine|Einarmiges seitliches Heben mit dem Kabel=Seitheben am unteren Kabelzug|Frontheben mit Kurzhantel=Frontheben mit zwei Kurzhanteln|Wechselndes Frontheben mit Kurzhantel=Frontheben mit Kurzhanteln im Wechsel|Wadenhebermaschine im Stehen=Wadenheben stehend (Maschine)|Wadenhebermaschine im Sitzen=Wadenheben sitzend (Maschine)|Wadenheben an der Beinpresse=Wadendrücken an der Beinpresse|Rückenstrecker=Rückenstrecker an der Hyperextension-Bank|Rückenstreckermaschine im Sitzen=Rückenstrecker-Maschine|Beinstrecken=Beinstrecker|Bankdrücken mit Langhantel im engen Griff=Enges Bankdrücken|Fliegende mit Kurzhantel=Fliegende mit Kurzhanteln|Fliegende mit Kurzhanteln auf Schrägbank=Fliegende auf der Schrägbank|Bizepscurl mit Kurzhantel auf der Schrägbank=Schrägbank-Curls|Curl mit EZ Stange=SZ-Curls|Hackenschmidt Kniebeugen am Gerät=Hackenschmidt-Maschine|Rumänisches Kreuzheben mit Langhantel=Rumänisches Kreuzheben|Rumänisches Kreuzheben mit Kurzhantel=Rumänisches Kreuzheben mit Kurzhanteln|Gestrecktes Kreuzheben=Gestrecktes Kreuzheben mit Langhantel|Scottcurl mit Langhantel=Preacher-Curls mit SZ-Stange|Scottcurls Maschine=Preacher-Curl-Maschine|Scottcurls am Kabel=Preacher-Curls am Kabelzug|Bizepscurls an der Maschine=Bizepsmaschine|Bizepscurl am Kabel=Bizepscurls am Kabelzug|Hammercurl am Kabel=Hammercurls am Seil|Bizepscurls mit Kurzhantel im Sitzen=Bizepscurls sitzend|Abwechselnde Bizepscurls mit Kurzhantel=Bizepscurls mit Kurzhanteln im Wechsel|Abwechselnde Hammercurls mit Kurzhantel=Hammercurls im Wechsel|Kabelzug über Kreuz=Cable Crossover (Kabelzug über Kreuz)|Beinheben im Hängen=Beinheben im Hang|Beinheben auf Flachbank=Beinheben auf der Flachbank|T-Bar Rudern=T-Bar-Rudern mit Griff|Brustgestützes T-Bar Rudern=T-Bar-Rudern mit Brustauflage|Rudermaschine im Sitzen=Tiefes Rudern an der Maschine|Face Pull=Face Pulls|Überzüge Langhantel mit gebeugten Armen=Überzüge mit Langhantel, Arme gebeugt|Überzüge Kurzhantel mit gebeugten Armen=Überzüge mit Kurzhantel, Arme gebeugt|Überzüge Kurzhantel mit gestreckten Armen=Überzüge mit Kurzhantel|Laufband=Laufen auf dem Laufband|Laufen=Laufen im Freien|Gehen=Spazierengehen|Ellipsentrainer=Crosstrainer|Ruderergometer=Rudergerät|Fahrrad fahren=Radfahren|Stairmaster=Stairmaster (Stepper)|Sprinten=Sprints|Schwimmen=Kraulschwimmen|Abduktoren am Gerät=Abduktorenmaschine|Adduktoren am Gerät=Adduktorenmaschine|Plank=Plank (Unterarmstütz)|Seitlicher Plank=Seitstütz|Kettlebell-Schwung=Beidarmiger Kettlebell-Swing|Bergsteiger=Mountain Climbers|Arnold Presse=Arnold-Press|Beckenheben (Brücke)=Beckenheben (Glute Bridge)|Schulterpresse im Sitzen=Schulterpresse (Maschine)|Schrägbrustpresse=Schräg-Brustpresse|Negativbrustpresse=Negativ-Brustpresse|Kniebeugen an der Multipresse=Kniebeuge an der Multipresse|Bankdrücken an Multipresse=Bankdrücken an der Multipresse|Schrägbankdrücken auf Multipresse=Schrägbankdrücken an der Multipresse|Bauchmuskelmaschine im Sitzen=Bauchmaschine (Crunch)|Schräge Sit-Ups=Crunch auf der Negativbank|Negative Crunches=Crunch auf der Negativbank|Crunch mit Kabel im Sitzen=Kabel-Crunch sitzend|Sit Ups=Sit-ups|Vorgebeugtes Rudern mit Kettlebell=Beidarmiges Kettlebell-Rudern|Hip Thrust Maschine=Hip-Thrust-Maschine|Bulgarian Split Squat=Bulgarische Kniebeuge mit Kurzhanteln|Kniebeugen mit Körpergewicht=Kniebeuge ohne Gewicht|Liegestütz=Liegestütze|Latzug mit gestreckten Armen am Kabel=Überzüge am Kabelzug im Stehen|Vorgebeugt Seitheben sitzend mit Kurzhanteln=Vorgebeugtes Seitheben sitzend|Schulterdrücken mit Kurzhanteln=Schulterdrücken mit Kurzhanteln|Trizepsmaschine=Trizepsmaschine`;
const GD_MUSCLE = { Quadriceps: 'qu', Hamstrings: 'hs', Glutes: 'gl', Calves: 'ca', Chest: 'ch', Shoulders: 'sh', Triceps: 'tr', Biceps: 'bi', Forearms: 'fo', Abs: 'ab', Obliques: 'ab', Lats: 'la', 'Middle Back': 'mb', 'Upper Back': 'mb', 'Lower Back': 'lb', Traps: 'tp', Adductors: 'ad', Abductors: 'at', Neck: 'ne' };
const gdNorm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/['’]s\b/g, '').replace(/[^a-z0-9]+/g, ' ').trim()
  .replace(/\b(pull|push|chin|sit|step) ups?\b/g, '$1up').replace(/\bpull downs?\b/g, 'pulldown').replace(/\bpush downs?\b/g, 'pushdown').replace(/\bdead ?lifts?\b/g, 'deadlift').replace(/\bdb\b/g, 'dumbbell').replace(/\bbb\b/g, 'barbell').replace(/\bflyes\b|\bflye\b|\bflies\b/g, 'fly')
  .split(' ').map(w => w.length > 3 && /[^s]s$/.test(w) && !/^(triceps|biceps)$/.test(w) ? w.slice(0, -1) : w).join(' ').replace(/\btricep\b/g, 'triceps').replace(/\bbicep\b/g, 'biceps');

function gdCsv(text) {
  text = text.replace(/^\ufeff/, ''); const first = text.split(/\r?\n/, 1)[0], d = [';', '\t', ','].reduce((a, b) => first.split(b).length > first.split(a).length ? b : a);
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c !== '"') f += c; else if (text[i + 1] === '"') { f += c; i++; } else q = false; } else if (c === '"') q = true; else if (c === d) { row.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; } else f += c; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim()));
}
// Datum wie 2026-12-10, 10.12.2026 oder 10/12/2026, mit oder ohne Uhrzeit
function gdDate(s, us) {
  let m = /^(\d{4})-(\d\d?)-(\d\d?)(?:[ T,]+(\d\d?):(\d\d)(?::(\d\d))?.*)?$/.exec(s), y, mo, d;
  if (m) [y, mo, d] = [+m[1], +m[2], +m[3]]; else { m = /^(\d\d?)([./])(\d\d?)[./](\d{4})(?:[ ,]+(\d\d?):(\d\d)(?::(\d\d))?.*)?$/.exec(s); if (!m) return null; [d, mo, y] = us && m[2] === '/' ? [+m[3], +m[1], +m[4]] : [+m[1], +m[3], +m[4]]; m.splice(2, 1); }
  const timed = m[4] != null, t = new Date(y, mo - 1, d, timed ? +m[4] : 12, +m[5] || 0, +m[6] || 0);
  return t.getMonth() === mo - 1 && t.getDate() === d ? { at: +t, timed } : null;
}
const gdNum = s => { s = String(s ?? '').trim().replace(/\s/g, ''); if (!s) return null; if (/,\d*\.|\.\d*,/.test(s)) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '') : s.replace(/,/g, ''); const n = Number(s.replace(',', '.')); return Number.isFinite(n) && n >= 0 && n < 1e5 ? n : NaN; };
const gdSec = s => { s = String(s ?? '').trim(); if (!s.includes(':')) return gdNum(s); const p = s.split(':').map(Number); return p.some(n => !Number.isFinite(n) || n < 0) ? NaN : p.reduce((a, n) => a * 60 + n, 0); };
const gdRound = n => n == null ? null : Math.round(n * 100) / 100;

function gdFromCsv(text) {
  const rows = gdCsv(text), head = (rows.shift() || []).map(h => h.trim().toLowerCase()), at = {};
  for (const [k, names] of Object.entries(GD_COLS)) at[k] = head.findIndex(h => names.includes(h));
  if (at.date < 0 || at.ex < 0) throw new Error('In der Datei fehlen die Spalten für Datum und Übung.');
  const get = (r, k) => at[k] < 0 ? '' : (r[at[k]] ?? '').trim(), us = rows.some(r => { const m = /^(\d\d?)\/(\d\d?)\//.exec(get(r, 'date')); return m && +m[2] > 12; });
  const map = new Map(); let bad = 0;
  for (const r of rows) {
    const d = gdDate(get(r, 'date'), us), ex = get(r, 'ex'), unit = get(r, 'unit').toLowerCase(); let kg = gdNum(get(r, 'kg')), km = gdNum(get(r, 'km')); const reps = gdNum(get(r, 'reps')), sec = gdSec(get(r, 'sec'));
    if (!d || !ex || [kg, km, reps, sec].some(Number.isNaN)) { bad++; continue; }
    if (unit === 'km' || unit === 'mi') { km = kg ?? km; if (unit === 'mi' && km != null) km *= 1.609344; kg = null; } else if (/^lbs?$/.test(unit) && kg != null) kg *= .45359237;
    const name = get(r, 'name') || 'Training', k = d.at + '|' + name; if (!map.has(k)) map.set(k, { name, start: d.at, end: null, timed: d.timed, sets: [] });
    map.get(k).sets.push({ ex, kg: gdRound(kg), reps, km: gdRound(km), sec, k: 'n', note: get(r, 'note') });
  }
  return { list: [...map.values()], bad, open: 0 };
}
function gdFromBackup(o, more = {}) {
  if (!Array.isArray(o)) throw new Error('Die Trainings in dieser Sicherung sind nicht lesbar.');
  const list = [], meta = {}; let bad = 0, open = 0; const n = v => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e5 ? v : null;
  for (const s of o) {
    const w = { name: String(s?.name || '').trim() || 'Training', start: s?.startDate, end: s?.endDate, note: String(s?.notes || '').trim(), timed: true, sets: [] };
    for (const e of Array.isArray(s?.workoutSessionExercises) ? s.workoutSessionExercises : []) for (const x of Array.isArray(e?.workoutSessionSets) ? e.workoutSessionSets : []) {
      const ex = String(e.exercise?.name || '').trim(); if (!ex || !(w.start > 0)) { bad++; continue; } if (x.isComplete === false) { open++; continue; }
      meta[ex] ??= gdMeta(e.exercise);
      const u = String(x.measurementUnit || '').toLowerCase(), v = n(x.weight), dist = u === 'km' || u === 'mi';
      w.sets.push({ ex, kg: dist ? null : gdRound(v != null && /^lbs?$/.test(u) ? v * .45359237 : v), reps: n(x.reps), km: dist ? gdRound((n(x.distance) ?? v ?? 0) * (u === 'mi' ? 1.609344 : 1)) || null : null, sec: x.duration > 0 ? Math.round(x.duration / 1000) : null, rest: n(x.restTime), k: x.warmUp ? 'w' : x.dropSet ? 'd' : x.untilFailure ? 'f' : 'n', note: '' });
    }
    if (w.sets.length) list.push(w);
  }
  // Eigene Pläne; die mitgelieferten Vorlagen von Gym Day bleiben draußen
  const arr = x => Array.isArray(x) ? x : [], pref = arr(more.UserPreferences)[0] || {}, cur = arr(pref.currentSchedules)[0]?.id;
  const plans = arr(more.Schedule).filter(p => p?.custom && arr(p.workouts).length).map(p => ({ id: 'gd' + String(p.id).replace(/[^\w-]/g, ''), cur: p.id === cur, name: String(p.name || 'Plan').slice(0, 80), days: arr(p.workouts).sort((a, b) => a.position - b.position).map(d => ({ name: String(d.name || 'Tag').slice(0, 60), items: arr(d.exerciseList).sort((a, b) => a.position - b.position).filter(e => e.exercise?.name).map(e => { const ex = e.exercise.name.trim(), ss = arr(e.workoutExerciseSets), one = ss.find(s => !s.warmUp) || {}, lo = n(one.minReps), hi = n(one.maxReps); meta[ex] ??= gdMeta(e.exercise); return { ex, n: Math.max(1, ss.filter(s => !s.warmUp).length), r: lo && hi && lo !== hi ? `${lo}-${hi}` : String(lo || hi || ''), rest: n(one.restTime) ?? 60 }; }) })) }));
  const notes = {}; for (const x of arr(more.ExerciseNotes)) { const t = String(x?.notes || '').trim(), e = x?.exercise?.name?.trim(); if (t && e && t !== e) notes[e] = t.slice(0, 1000); }
  return { list, bad, open, meta, plans, notes, goal: n(pref.weeklyGoal), rest: n(pref.defaultRestTime) };
}
const gdMeta = x => { const m = (Array.isArray(x.primaryMuscleGroups) ? x.primaryMuscleGroups : []).map(g => g.name); const eq = String(x.equipment || ''); return { own: !!x.custom, img: typeof x.standardResolutionUrl === 'string' ? x.standardResolutionUrl : '', s: [...new Set((Array.isArray(x.secondaryMuscleGroups) ? x.secondaryMuscleGroups : []).map(g => GD_MUSCLE[g?.name]).filter(Boolean))], q: /cable/i.test(eq) ? 'ca' : /machine/i.test(eq) ? 'ma' : /dumbbell/i.test(eq) ? 'db' : /kettlebell/i.test(eq) ? 'ke' : /barbell/i.test(eq) ? 'bb' : /band/i.test(eq) ? 'ba' : '', m: [...new Set(m.map(g => GD_MUSCLE[g]).filter(Boolean))], t: m.includes('Cardio') || x.category === 'distance_and_time' ? 'c' : { time: 't', weight_and_time: 'h', reps: 'r' }[x.category] || 'w' }; };
// Eine Datei aus einem ZIP holen, ohne Zusatzbibliothek
async function gdUnzip(buf, want) {
  const v = new DataView(buf), dec = new TextDecoder(); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Das ZIP ist beschädigt.');
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) {
    const nl = v.getUint16(p + 28, true), name = dec.decode(new Uint8Array(buf, p + 46, nl)), size = v.getUint32(p + 20, true), off = v.getUint32(p + 42, true), how = v.getUint16(p + 10, true);
    if (want(name)) {
      const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), blob = new Blob([new Uint8Array(buf, start, size)]);
      if (how !== 0 && how !== 8) throw new Error('Dieses ZIP kann ich nicht öffnen.');
      return { name, text: await new Response(how ? blob.stream().pipeThrough(new DecompressionStream('deflate-raw')) : blob).text() };
    }
    p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return null;
}
async function gdRead(file) {
  if (file.size > 60e6) throw new Error('Die Datei ist zu groß.');
  const buf = await file.arrayBuffer(), zip = buf.byteLength > 22 && new DataView(buf).getUint32(0, true) === 0x04034b50;
  let name = file.name, text;
  if (zip) {
    const main = await gdUnzip(buf, n => /(^|\/)WorkoutSession\.json$/i.test(n));
    if (main) { const more = {}; for (const f of ['Schedule', 'UserPreferences', 'ExerciseNotes']) try { more[f] = JSON.parse((await gdUnzip(buf, n => n.split('/').pop() === f + '.json'))?.text || '[]'); } catch { /* ohne diese Angaben weiter */ } return gdFromBackup(JSON.parse(main.text), more); } const f = await gdUnzip(buf, n => /\.csv$/i.test(n)); if (!f) throw new Error('In diesem ZIP sind keine Gym-Day-Trainings.'); ({ name, text } = f); }
  else text = new TextDecoder().decode(buf);
  const t = text.trimStart();
  return /^\ufeff?[[{]/.test(t) ? gdFromBackup(JSON.parse(t.replace(/^\ufeff/, ''))) : gdFromCsv(text);
}

let gdIndex;
function gdMatch(name, sets, meta) {
  const known = S.settings.gymday?.v === 2 && S.settings.gymday.map[name]; if (known && (BY[known] || S.custom[known] && !S.custom[known].del)) return { id: known, sure: true };
  if (!gdIndex) { gdIndex = { by: {}, all: [] }; const at = {}; for (const x of EX) { at[x.o] = at[x.n] = x.id; for (const n of [x.o, x.n]) if (n) { const k = gdNorm(n); gdIndex.by[k] ??= x.id; gdIndex.all.push([new Set(k.split(' ')), x]); } } gdIndex.alias = {}; for (const p of [...GD_ALIAS.split('|'), ...GD_DE.split('|')]) { const [a, b] = p.split('='); gdIndex.alias[gdNorm(a)] = at[b]; } }
  const k = gdNorm(name), own = Object.keys(S.custom).find(i => !S.custom[i].del && gdNorm(S.custom[i].n) === k); if (own) return { id: own, sure: true };
  // Selbst angelegte Übungen behalten Namen und Muskel
  if (meta?.own) return { id: null, sure: true };
  const hit = gdIndex.alias[k] || gdIndex.by[k]; if (hit) return { id: hit, sure: true };
  const a = new Set(k.split(' ')), run = meta ? meta.t === 'c' : sets.some(s => s.km); let best = 0, x = null;
  for (const [b, e] of gdIndex.all) { if (run !== (e.t === 'c') && run) continue; let n = 0; for (const w of a) if (b.has(w)) n++; const s = n / (a.size + b.size - n) + (e.p != null ? .04 : 0); if (s > best) { best = s; x = e; } }
  return best >= .5 ? { id: x.id, sure: false } : { id: null, sure: false };
}
const gdKind = sets => sets.some(s => s.km) ? 'c' : sets.every(s => !s.reps) && sets.some(s => s.sec) ? 't' : sets.some(s => s.kg) ? 'w' : 'r';

async function openGymDay(file) {
  const r = await gdRead(file); if (!r.list.length) throw new Error('In der Datei sind keine Trainings.');
  const seen = {}, by = {}; let old = 0; const all = r.list, allPlans = r.plans || []; r.list.sort((a, b) => a.start - b.start);
  // Gleiche Kennung aus CSV und Sicherung: Tag, Name und laufende Nummer
  r.list = r.list.filter(w => { const k = ymd(w.start) + '|' + w.name, n = seen[k] = (seen[k] || 0) + 1; let h = 5381n; for (const c of k + '|' + n) h = (h * 33n ^ BigInt(c.codePointAt(0))) & 0xffffffffffffn; w.id = `gd${ymd(w.start).replace(/-/g, '')}-${h.toString(36)}`; if (S.workouts[w.id]?.v >= 2 || S.workouts[w.id] && !r.meta) { old++; return false; } return true; });
  r.plans = S.settings.gymday?.v === 2 ? [] : (r.plans || []).filter(p => !S.plans[p.id]); // nur beim ersten Mal, sonst kämen gelöschte Pläne zurück
  // Ohne Angaben zu den Übungen (CSV) geht nur das Zuordnen
  if (!r.meta && !r.list.length) return toast('Das ist schon alles im Trainingsbuch.');
  for (const w of all) for (const s of w.sets) (by[s.ex] ??= []).push(s);
  for (const p of allPlans) for (const d of p.days) for (const i of d.items) by[i.ex] ??= [];
  const map = Object.entries(by).map(([name, sets]) => ({ name, sets, meta: r.meta?.[name], ...gdMatch(name, sets, r.meta?.[name]) })).sort((a, b) => a.sure - b.sure || b.sets.length - a.sets.length);
  ui.gd = { ...r, old, map, fresh: r.list, all, own: !!r.meta };
  if (ui.gd.own) ui.gd.list = all;
  sheet('Aus Gym Day übernehmen', () => {
    const g = ui.gd;
    const row = (m, i) => { const x = m.id && info(m.id), odd = x && 'thc'.includes(x.t) && m.sets.some(s => s.reps && !s.sec && !s.km); return `<li><button class="row" data-a="gdmap" data-k="${i}">${x ? thumb(x) : `<span class="th">${ic('plus')}</span>`}<span><small>${esc(m.name)}${m.sets.length ? `, ${m.sets.length} ${m.sets.length === 1 ? 'Satz' : 'Sätze'}` : ', nur im Plan'}</small><strong>${x ? esc(x.n) : m.meta?.own ? 'Bleibt deine eigene Übung' : 'Als eigene Übung anlegen'}</strong>${odd ? `<small>Wiederholungen werden als ${x.t === 'c' ? 'Minuten' : 'Sekunden'} übernommen</small>` : ''}</span></button></li>`; };
    const open = g.map.map((m, i) => [m, i]), ask = open.filter(([m]) => !m.sure), ok = open.filter(([m]) => m.sure && m.id), mine = open.filter(([m]) => m.sure && !m.id), cur = g.plans.find(p => p.cur);
    const modes = g.meta ? `<div class="two" style="margin-bottom:16px"><button class="btn${g.own ? ' on' : ''}" data-a="gdmode" data-v="1">Meine Übungen</button><button class="btn${g.own ? '' : ' on'}" data-a="gdmode" data-v="">Zuordnen</button></div>` : '';
    const pics = g.map.filter(m => m.meta?.img).length, ownList = () => `<h2>Übungen</h2><p>Jede Übung wird mit ihrem Namen aus Gym Day eine eigene Übung.${host?.hass ? ` Für ${pics} davon lädt Home Assistant danach das Foto von Gym Day.` : ' Die Fotos lädt nur die Version in Home Assistant.'}</p><ul class="list" style="margin-top:10px">${[...g.map].sort((a, b) => b.sets.length - a.sets.length).map(m => { const x = info(gdOwn(m.name) || ''); return `<li class="row">${x.own ? thumb(x) : `<span class="th">${ic('plus')}</span>`}<span><strong>${esc(m.name)}</strong><small>${m.sets.length ? `${m.sets.length} ${m.sets.length === 1 ? 'Satz' : 'Sätze'}` : 'Nur im Plan'}${m.meta?.img ? '' : ' · ohne Foto in Gym Day'}${x.own ? ' · schon angelegt' : ''}</small></span></li>`; }).join('')}</ul>`;
    return `${modes}<div class="kpi"><div><b>${g.list.length}</b><small>Trainings</small></div><div><b>${nf(g.list.reduce((n, w) => n + w.sets.length, 0))}</b><small>Sätze</small></div><div><b>${g.map.length}</b><small>Übungen</small></div></div><p style="margin-top:14px">${g.list.length ? `Vom ${dt(g.list[0].start)} bis ${dt(g.list.at(-1).start)}.` : ''}${g.old ? g.own ? ` Schon vorhanden: ${g.old}. Diese Trainings werden aus der Datei neu geschrieben, damit sie deine Übungen verwenden.` : ` Schon vorhanden und übersprungen: ${g.old}.` : ''}${g.open ? ` Geplante, aber nicht abgehakte Sätze bleiben weg: ${nf(g.open)}.` : ''}${g.bad ? ` Nicht lesbare Zeilen, bleiben weg: ${g.bad}.` : ''}</p>${Object.keys(S.workouts).some(k => k.startsWith('demo')) ? '<p class="info" style="margin-top:12px">Die Beispieldaten sind noch geladen. Entferne sie in den Einstellungen, sonst mischen sie sich mit deinen echten Trainings.</p>' : ''}${g.plans.length ? `<h2>Pläne</h2><ul class="list">${g.plans.map(p => `<li class="row"><span><strong>${esc(p.name)}</strong><small>${p.days.length} Trainingstage${p.cur ? ', wird dein aktiver Plan' : ''}</small></span></li>`).join('')}</ul>${cur ? `<p style="margin-top:8px"><small>Dazu kommen dein Wochenziel${g.goal ? ` (${g.goal} Trainings)` : ''} und deine Standardpause${g.rest ? ` (${g.rest} s)` : ''}.</small></p>` : ''}` : ''}${g.own ? ownList() : ''}${!g.own && ask.length ? `<h2>Bitte prüfen</h2><p>Tippe auf eine Übung, um eine andere zu wählen.</p><ul class="list" style="margin-top:10px">${ask.map(a => row(...a)).join('')}</ul>` : ''}${!g.own && mine.length ? `<h2>Deine eigenen Übungen</h2><p>Sie behalten Namen und Muskelgruppe. Tippe darauf, wenn du lieber eine Übung mit Bild aus dem Trainingsbuch nimmst.</p><ul class="list" style="margin-top:10px">${mine.map(a => row(...a)).join('')}</ul>` : ''}${!g.own && ok.length ? `<h2>Erkannt</h2><ul class="list">${ok.map(a => row(...a)).join('')}</ul>` : ''}`;
  }, () => !ui.gd.list.length && !ui.gd.plans.length ? '<button class="big" disabled>Schon alles übernommen</button>' : `<button class="big" data-a="gdgo">${ui.gd.list.length ? `${ui.gd.list.length} ${ui.gd.list.length === 1 ? 'Training' : 'Trainings'}` : 'Pläne'} übernehmen</button>`);
}
function gdSet(s, t) {
  const o = { k: s.k, ok: true }, put = (f, v) => { if (v) o[f] = v; };
  if (t === 'c') { put('min', gdRound(s.sec != null ? s.sec / 60 : s.km ? null : s.reps)); put('km', s.km); } else if (t === 't' || t === 'h') { put('sec', s.sec ?? s.reps); put('kg', s.kg); } else { put('kg', s.kg); put('reps', s.reps); }
  return o;
}
const gdOwn = name => { const k = gdNorm(name); return Object.keys(S.custom).find(i => !S.custom[i].del && gdNorm(S.custom[i].n) === k); };
// Übungsbilder über Home Assistant holen, verkleinern und zur Übung speichern
async function gdPhotos(jobs) {
  let done = 0, bad = 0, why = '';
  const next = async () => {
    for (let j; (j = jobs.shift());) {
      try {
        const r = await host.hass.fetchWithAuth('/api/trainingsbuch/gymday_photo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: j.url }) });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || 'Fehler ' + r.status);
        const small = await shrink(await gdFrame(await r.blob()), 900); if (S.custom[j.id]?.img) continue; const img = await storePic(small); store.put('custom', j.id, { ...S.custom[j.id], img }); done++;
      } catch (e) { console.warn('Trainingsbuch: Foto', e); bad++; why = e.message; }
      toast(`Fotos werden geladen: ${done} fertig, ${jobs.length} offen`);
    }
  };
  await Promise.all([next(), next(), next()]);
  if (!typing()) redraw();
  toast(bad ? `${done} Fotos übernommen, ${bad} nicht: ${why}` : `${done} Fotos übernommen`);
}
// Bei bewegten Bildern zeigt die Mitte die Übung besser als der Anfang
async function gdFrame(blob) {
  if (blob.type === 'image/gif' && window.ImageDecoder) try { const d = new ImageDecoder({ data: await blob.arrayBuffer(), type: blob.type }); await d.tracks.ready; await d.completed; const n = d.tracks.selectedTrack.frameCount; const { image } = await d.decode({ frameIndex: n >> 1 }); const b = await createImageBitmap(image); image.close(); d.close(); return b; } catch { /* dann das erste Bild */ }
  return createImageBitmap(blob, { imageOrientation: 'from-image' });
}
function gdImport() {
  const g = ui.gd, ids = {}, map = { ...S.settings.gymday?.map }, notes = { ...S.settings.notes };
  const was = { ...map }, jobs = [], exists = new Set(Object.keys(S.plans));
  for (const m of g.map) { const lib = BY[m.id]; let id = g.own ? gdOwn(m.name) : m.id; if (!id) { id = uid('c'); const t = m.meta?.t || gdKind(m.sets), q = m.meta?.q || (t === 'c' || /maschine|gerät|latzug|presse/i.test(m.name) ? 'ma' : /kabel/i.test(m.name) ? 'ca' : t === 'r' ? 'bw' : 'ot'); store.put('custom', id, { n: m.name.slice(0, 80), m: m.meta?.m?.length ? m.meta.m : /wade/i.test(m.name) ? ['ca'] : [], q, t, ...(m.meta?.s.length && { s: m.meta.s }), ...(lib?.g && { g: lib.g }) }); }
    if (g.own && host?.hass && m.meta?.img && S.custom[id] && !S.custom[id].img && mayEdit(info(id))) jobs.push({ id, url: m.meta.img });
    if (g.own && was[m.name] && was[m.name] !== id && notes[was[m.name]]) notes[id] ??= notes[was[m.name]];
    ids[m.name] = map[m.name] = id; if (g.notes?.[m.name]) notes[id] ??= g.notes[m.name]; }
  store.put('settings', 'gymday', { map, v: 2 }); store.put('settings', 'notes', notes);
  for (const w of g.list) {
    const items = [];
    for (const s of w.sets) { const ex = ids[s.ex]; let i = items.find(i => i.ex === ex); if (!i) items.push(i = { ex, r: '', rest: s.rest ?? cfg().rest, sets: [] }); i.sets.push(gdSet(s, info(ex).t)); if (s.note && !(i.note || '').includes(s.note)) i.note = ((i.note ? i.note + '\n' : '') + s.note).slice(0, 1000); }
    const o = { name: w.name.slice(0, 80), start: w.start, end: w.end > w.start ? w.end : w.start, items, src: 'gymday', ...(w.note && { note: w.note.slice(0, 2000) }), ...(g.meta && { v: 2 }), ...(!w.timed && { day: true }) }; o.vol = Math.round(volume(o)); store.put('workouts', w.id, o);
  }
  // Früher zugeordnete Übungen auch in Plänen und seither gemachten Trainings umstellen
  if (g.own) {
    const to = {}; for (const m of g.map) if (was[m.name] && was[m.name] !== ids[m.name]) to[was[m.name]] ??= ids[m.name];
    const same = (a, b) => a === b || 'wr'.includes(a) && 'wr'.includes(b), swapEx = i => to[i.ex] && same(info(to[i.ex]).t, info(i.ex).t) ? { ...i, ex: to[i.ex] } : i, done = new Set(g.list.map(w => w.id));
    if (Object.keys(to).length) {
      for (const [k, p] of Object.entries(S.plans)) if (k.startsWith('gd')) store.put('plans', k, { ...p, days: p.days.map(d => ({ ...d, items: d.items.map(swapEx) })) });
      for (const [k, w] of Object.entries(S.workouts)) if (!done.has(k) && String(w.plan || '').startsWith('gd')) store.put('workouts', k, { ...w, items: w.items.map(swapEx) });
      if (act()) store.put('active', 'main', { ...act(), items: act().items.map(swapEx) });
    }
  }
  for (const p of g.plans) if (!exists.has(p.id)) store.put('plans', p.id, { name: p.name, at: Date.now() - (p.cur ? 0 : 1000), days: p.days.map(d => ({ name: d.name, items: d.items.map(i => ({ ...i, ex: ids[i.ex] })) })) });
  const cur = g.plans.find(p => p.cur);
  if (cur) { const last = g.list.at(-1), at = last ? cur.days.findIndex(d => d.name === last.name) : -1; setCfg({ plan: cur.id, pos: (at + 1) % cur.days.length, ...(g.goal && { goal: Math.min(14, Math.max(1, g.goal)) }), ...(g.rest && { rest: g.rest }) }); }
  if (!g.list.length) { ui.gd = null; closeAll(); ui.mine = true; go('plans'); return toast('Pläne übernommen'); }
  const n = g.list.length; ui.month = ymd(g.list.at(-1).start).slice(0, 7); ui.gd = null; closeAll(); go('hist'); if (jobs.length) gdPhotos(jobs).catch(fail); else toast(`${n} ${n === 1 ? 'Training' : 'Trainings'} übernommen`);
}
