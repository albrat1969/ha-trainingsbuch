const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clone = o => JSON.parse(JSON.stringify(o));
let EX = [], BY = {}, TPL = [], GUIDE = {}, EN = null, tab = 'home', live = false, stack = [], wake = null, audio = null, dark, narrow;
const ui = { q: '', g: '', gear: '', fav: false, max: 60, place: '', mine: true, month: null, span: 12, pick: null };

const ICON = {
  home: '<path d="M2 12h3M19 12h3M5 7v10M8 5v14M16 5v14M19 7v10M8 12h8"/>', plans: '<path d="M5 4h14v17H5zM9 2h6v4H9zM8 11h8M8 15h8"/>', ex: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/>',
  hist: '<path d="M4 5h16v16H4zM4 10h16M8 2v5M16 2v5"/>', stat: '<path d="M4 21V11h4v10M10 21V4h4v17M16 21v-7h4v7"/>', gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><path d="M13 4h4v6h-4zM7 14h4v6H7z"/>',
  x: '<path d="m5 5 14 14M19 5 5 19"/>', back: '<path d="M15 4 7 12l8 8"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', ok: '<path d="m4 12 6 6L20 6"/>', star: '<path d="m12 3 2.8 6 6.2.7-4.600 4.300 1.300 6.500L12 17.300 6.300 20.500l1.300-6.500L3 9.700 9.200 9z"/>', plus: '<path d="M12 4v16M4 12h16"/>', menu: '<path d="M3 6h18M3 12h18M3 18h18"/>', down: '<path d="m5 9 7 7 7-7"/>', trash: '<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15"/>',
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const cfg = () => ({ rest: 90, goal: 3, sound: true, bar: 20, pos: 0, fav: {}, notify: '', ...S.settings.main });
const setCfg = o => store.put('settings', 'main', { ...cfg(), ...o });
const info = id => BY[id] || S.custom[id] && { id, own: true, l: 1, s: [], g: '', ...S.custom[id] } || { id, n: 'Gelöschte Übung', q: 'ot', m: [], s: [], t: 'w', g: '' };
const all = () => [...Object.keys(S.custom).filter(k => !S.custom[k].del).map(info), ...EX];
// Eigene Übungen sind für alle da, ändern darf sie nur der Ersteller oder ein Administrator
const mayEdit = x => x.own && !x.del && (!host?.hass || !x.by || x.by === host.hass.user.id || host.hass.user.is_admin);
const noteOf = id => S.settings.notes?.[id] ?? S.custom[id]?.note ?? '';
const act = () => S.active.main;
const plan = () => S.plans[cfg().plan];
const nextDay = () => { const p = plan(); return p?.days.length ? cfg().pos % p.days.length : 0; };

// Fotos eigener Übungen: Kennung in Home Assistant, sonst im Eintrag selbst
const PHOTO = /^(?:[0-9a-f]{32}|data:image\/jpeg;base64,[A-Za-z0-9+/=]+)$/;
const photo = x => typeof x.img === 'string' && PHOTO.test(x.img) ? x.img.startsWith('data:') ? x.img : '/api/trainingsbuch/image/' + x.img : '';
const thumb = x => { if (photo(x)) return `<img class="th ph" src="${photo(x)}" alt="" loading="lazy">`; if (x.i == null) return `<span class="th">${ic('home')}</span>`; const k = x.i % 100; return `<span class="th" style="background:#fff url(img/s${x.i / 100 | 0}.webp) ${-(k % 10) * 72}px ${-(k / 10 | 0) * 48}px/720px 480px"></span>`; };
const sub = x => esc([x.m.map(m => MUSCLE[m]).join(', '), GEAR[x.q]].filter(Boolean).join(' · '));
const goal = (i, x = info(i.ex)) => { const n = i.n ?? i.sets?.filter(s => s.k !== 'w').length, r = i.r; return `${n} ${n === 1 ? 'Satz' : 'Sätze'}${r ? ` à ${x.t === 'c' ? nf(r / 60) + ' min' : 'th'.includes(x.t) ? r + ' s' : r + ' Wdh.'}` : ''}`; };

function barbell(kg, label) {
  const { out } = plates(kg, cfg().bar);
  let a = 126, b = 274, s = '';
  for (const [w, c, h, t] of out) { const y = 40 - h, edge = c === '#f2454f' || c === '#2b2b2b' ? ' stroke="#fff" stroke-width="1.2"' : ' stroke="#0004" stroke-width="1"'; s += `<rect x="${a - t}" y="${y}" width="${t}" height="${h * 2}" rx="2" fill="${c}"${edge}/><rect x="${b}" y="${y}" width="${t}" height="${h * 2}" rx="2" fill="${c}"${edge}/>`; a -= t + 1; b += t + 1; }
  return `<svg class="bar" viewBox="0 -26 400 ${label ? 152 : 132}" role="img" aria-label="${esc(label || nf(kg) + ' kg')}"><rect x="20" y="35" width="106" height="10" fill="#c9c9c9"/><rect x="274" y="35" width="106" height="10" fill="#c9c9c9"/><rect x="126" y="37.500" width="148" height="5" fill="#e9e9e9"/><path d="M150 40h28M222 40h28" stroke="#8b8b8b" stroke-width="5" stroke-dasharray="1.500 1.500"/><rect x="126" y="31" width="5" height="18" fill="#9a9a9a"/><rect x="269" y="31" width="5" height="18" fill="#9a9a9a"/>${s}${label ? `<text x="200" y="121" text-anchor="middle">${esc(label)}</text>` : ''}</svg>`;
}

// ---------- Rahmen ----------
const TABS = [['home', 'Training'], ['plans', 'Pläne'], ['ex', 'Übungen'], ['hist', 'Verlauf'], ['stat', 'Statistik']];
function paint() {
  dark = host?.hass?.themes?.darkMode; narrow = host?.narrow;
  if (host?.hass) document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (live && !act()) live = false;
  const menu = narrow || host?.hass?.dockedSidebar === 'always_hidden' ? `<button data-a="menu" aria-label="Menü">${ic('menu')}</button>` : '';
  $('#top').innerHTML = live ? `<button data-a="leave" aria-label="Training minimieren">${ic('down')}</button><b id="clock"></b><button class="fin" data-a="finish">${act().edit ? 'Speichern' : 'Beenden'}</button>`
    : `${menu}<b>${tab === 'home' ? 'Trainingsbuch' : TABS.find(t => t[0] === tab)[1]}</b><button data-a="settings" aria-label="Einstellungen">${ic('gear')}</button>`;
  $('#nav').hidden = live;
  $('#nav').innerHTML = TABS.map(([k, n]) => `<button data-a="tab" data-v="${k}"${k === tab ? ' aria-current="page"' : ''}>${ic(k)}${n}</button>`).join('');
  $('#mini').hidden = live || !act();
  $('#main').innerHTML = store.error ? `<p class="empty">${esc(store.error)}. Bitte Home Assistant neu starten oder die Seite neu laden.</p>` : live ? viewLive() : { home: viewHome, plans: viewPlans, ex: viewEx, hist: viewHist, stat: viewStat }[tab]();
  tick();
}
function go(t) { tab = t; live = false; paint(); $('#main').scrollTop = 0; }
let toastTimer;
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => e.hidden = true, 3200); }

// Blätter liegen übereinander, „zurück“ zeigt das vorige
function sheet(title, body, foot) { stack.push({ title, body, foot, top: 0 }); drawSheet(true); }
function drawSheet(fresh) {
  const d = $('#sheet'), s = stack.at(-1);
  if (!s) { if (d.open) d.close(); return; }
  const old = $('.sb', d); if (!fresh && old) s.top = old.scrollTop; else if (fresh && old && stack.at(-2)) stack.at(-2).top = old.scrollTop;
  const val = f => typeof f === 'function' ? f() : f;
  const foot = val(s.foot);
  d.innerHTML = `<div class="sh"><button data-a="back" aria-label="${stack.length > 1 ? 'Zurück' : 'Schließen'}">${ic(stack.length > 1 ? 'back' : 'x')}</button><b>${esc(val(s.title))}</b>${val(s.tool) || ''}</div><div class="sb">${val(s.body)}</div>${foot ? `<div class="sx">${foot}</div>` : ''}`;
  if (!d.open) d.showModal();
  $('.sb', d).scrollTop = s.top;
}
function back() { stack.pop(); drawSheetBack(); }
function drawSheetBack() { const s = stack.at(-1); if (!s) return drawSheet(); const t = s.top; $('#sheet').innerHTML = ''; drawSheet(); $('#sheet .sb').scrollTop = s.top = t; }
function closeAll() { stack = []; ui.pick = null; drawSheet(); }
function redraw() { paint(); if (stack.length) drawSheet(); }
function ask(text, yes, no = 'Abbrechen') {
  return new Promise(done => {
    const d = $('#ask'); let r = false;
    d.innerHTML = `<h3>${esc(text)}</h3><div class="two"><button class="btn" data-x="0">${esc(no)}</button><button class="btn go" data-x="1">${esc(yes)}</button></div>`;
    d.onclick = e => { const b = e.target.closest('[data-x]'); if (b) { r = b.dataset.x === '1'; d.close(); } };
    d.onclose = () => done(r);
    d.showModal();
  });
}

// ---------- Smartwatch ----------
const hm = m => `${m / 60 | 0}:${pad(Math.round(m % 60))}`;
const WATCH = [['hr', 'Puls'], ['steps', 'Schritte', v => nf(v, 0)], ['sleep', 'Stunden Schlaf', hm], ['rest_hr', 'Ruhepuls'], ['kcal', 'kcal'], ['battery', '% Akku'], ['stress', 'Stress'], ['recovery', 'Std. Erholung'], ['load', 'Trainingslast']];
const vRow = r => `<li><button class="row" data-a="watched" data-id="${esc(r.id)}"><span><strong>${sport(r)}</strong><small>${dt(r.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${mins(r)} min · von der Uhr</small></span></button></li>`;
function watchBox() {
  if (!host?.hass) return '';
  const head = t => `<div class="hd"><h2>Deine Uhr</h2>${t ? `<small>${t}</small>` : ''}</div>`, m = store.watch;
  if (!cfg().watch) return ui.watches?.length ? `${head()}<button class="btn" style="width:100%" data-a="settings">Smartwatch auswählen</button>` : '';
  if (!m) return head();
  if (m.missing) return `${head()}<p>Die gewählte Uhr gibt es in Home Assistant nicht mehr. Wähl sie in den Einstellungen neu aus.</p>`;
  const v = m.values || {}, on = WATCH.filter(([k]) => v[k]), last = watchOnly()[0], at = m.at && new Date(m.at);
  return `${head(at && `Stand ${ymd(at) === ymd() ? '' : dt(at, { day: 'numeric', month: 'short' }) + ', '}${at.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })}`)}${on.length ? `<div class="kpi">${on.map(([k, t, f]) => `<div><b>${(f || (x => nf(x, 0)))(v[k])}</b><small>${t}</small></div>`).join('')}</div>` : '<p>Seit dem letzten Start von Home Assistant hat die Uhr noch nichts gesendet.</p>'}${last ? `<ul class="list" style="margin-top:14px">${vRow(last)}</ul>` : ''}`;
}
function openWatched(id) {
  sheet(() => S.watch[id] ? sport(S.watch[id]) : '', () => { const r = S.watch[id]; if (!r) return ''; return `<p>${dt(r.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}, ${new Date(r.start).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })} Uhr</p><div class="kpi" style="margin-top:14px"><div><b>${mmss((r.end - r.start) / 1000)}</b><small>Dauer</small></div></div><p style="margin-top:14px"><small>Von der Uhr übertragen. Zählt nicht zum Wochenziel, weil keine Sätze eingetragen sind.</small></p><button class="btn bad" style="margin-top:20px" data-a="hidewatched" data-id="${esc(id)}">Ausblenden</button>`; });
}
const loadWatches = () => host.hass.callWS({ type: 'trainingsbuch/watches' }).then(w => { ui.watches = w; });

// ---------- Startseite ----------
function dayList(items) { return `<ul class="list">${items.map(i => { const x = info(i.ex); return `<li><button class="row" data-a="ex" data-id="${esc(i.ex)}">${thumb(x)}<span><strong>${esc(x.n)}</strong><small>${esc(goal(i, x))}${i.ss ? ' · Supersatz ' + esc(i.ss) : ''}</small></span></button></li>`; }).join('')}</ul>`; }
function viewHome() {
  const p = plan(), d = nextDay(), day = p?.days[d], c = cfg(), m = monday();
  const ws = weeks(1)[0].ws, n = streak(c.goal), days = new Set(ws.map(w => ymd(w.start)));
  let kg = 100, label = '';
  if (day) for (const i of day.items) { const x = info(i.ex), l = x.q === 'bb' && x.t === 'w' && lastItem(i.ex); if (l) { const s = work(l).reduce((a, b) => (b.kg || 0) > (a.kg || 0) ? b : a, {}); if (s.kg > c.bar) { kg = s.kg; label = `Letztes Mal ${x.n}: ${nf(kg)} kg`; break; } } }
  const hero = day ? `<small>${p.days.length > 1 ? `${esc(p.name)}, Tag ${d + 1} von ${p.days.length}` : p.name === day.name ? 'Dein aktiver Plan' : esc(p.name)}</small><h1>${esc(day.name)}</h1>${barbell(kg)}${label ? `<small class="cap">${esc(label)}</small>` : ''}<button class="big" data-a="choose">Training starten</button>`
    : `<h1>Such dir einen Plan aus</h1><p>Danach siehst du hier, was als Nächstes dran ist.</p>${barbell(100)}<button class="big" data-a="templates">${TPL.length} Pläne ansehen</button>`;
  return `<section class="hero"><div class="in">${hero}</div></section><div class="in">
  <div class="hd" style="margin-top:0"><h2>Diese Woche</h2><small>${ws.length} von ${c.goal}${n > 1 ? ` · ${n} Wochen in Folge` : ''}</small></div>
  <div class="week">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((t, i) => { const x = new Date(m); x.setDate(x.getDate() + i); return `<div class="${days.has(ymd(x)) ? 'on' : ''}${ymd(x) === ymd() ? ' now' : ''}"><small>${t}</small>${x.getDate()}</div>`; }).join('')}</div>
  <div class="two" style="margin-top:16px"><button class="btn" data-a="empty">Freies Training</button><button class="btn" data-a="${day ? 'late' : 'newplan'}">${day ? 'Training nachtragen' : 'Eigener Plan'}</button></div>
  <div id="watch">${watchBox()}</div>
  ${day ? `<h2>Das ist dran</h2>${dayList(day.items)}` : ''}
  ${!Object.keys(S.workouts).length && store.mode !== 'ha' ? `<h2>Nur ausprobieren?</h2><p>Beispieldaten füllen Verlauf und Statistik mit zwölf erfundenen Trainingswochen. Du kannst sie in den Einstellungen wieder entfernen.</p><button class="btn" style="margin-top:10px" data-a="demo">Beispieldaten laden</button>` : ''}
  ${Object.keys(S.workouts).some(k => k.startsWith('demo')) ? '<p style="margin-top:20px"><small>Verlauf enthält Beispieldaten.</small></p>' : ''}</div>`;
}

// ---------- Pläne ----------
function viewPlans() {
  const mine = Object.entries(S.plans).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const head = `<div class="two"><button class="btn${ui.mine ? ' on' : ''}" data-a="mine" data-v="1">Meine Pläne</button><button class="btn${ui.mine ? '' : ' on'}" data-a="mine" data-v="">Vorlagen</button></div>`;
  if (ui.mine) return `<div class="in">${head}${mine.length ? `<ul class="list" style="margin-top:14px">${mine.map(([id, p]) => `<li><button class="row" data-a="plan" data-id="${esc(id)}"><span><strong>${esc(p.name)}</strong><small>${p.days.length} ${p.days.length === 1 ? 'Trainingstag' : 'Trainingstage'}${cfg().plan === id ? ' · aktiv' : ''}</small></span></button></li>`).join('')}</ul>` : '<p class="empty">Noch kein eigener Plan. Übernimm eine Vorlage oder stell dir selbst einen zusammen.</p>'}<button class="big" data-a="newplan">${ic('plus')}Neuer Plan</button></div>`;
  const list = TPL.filter(t => !ui.place || (ui.place === 'Schwerpunkt' ? /Schwerpunkt/.test(t.name) : [t.level, t.place].includes(ui.place) || t.place === 'Beides' && ui.place !== 'Schwerpunkt' && ['Studio', 'Zuhause'].includes(ui.place)));
  return `<div class="in">${head}<div class="chips">${['', 'Studio', 'Zuhause', 'Einsteiger', 'Mittel', 'Fortgeschritten', 'Schwerpunkt'].map(v => `<button class="chip${ui.place === v ? ' on' : ''}" data-a="place" data-v="${v}">${v || 'Alle'}</button>`).join('')}</div>
  <ul class="list">${list.map(t => `<li><button class="row" data-a="tpl" data-id="${t.id}"><span><strong>${esc(t.name)}</strong><small>${t.level} · ${t.place === 'Beides' ? 'Studio oder zuhause' : t.place} · ${t.week}× pro Woche</small></span></button></li>`).join('')}</ul></div>`;
}
const planDays = (p, id) => p.days.map((d, i) => `<div class="day"><div class="hd"><h3>${esc(d.name)}</h3>${id ? `<button class="link" data-a="editday" data-id="${esc(id)}" data-d="${i}">Bearbeiten</button>` : ''}</div>${d.items.length ? dayList(d.items) : '<small>Noch keine Übungen</small>'}${id && d.items.length ? `<button class="btn" style="margin-top:10px" data-a="startplan" data-id="${esc(id)}" data-d="${i}">Diesen Tag starten</button>` : ''}</div>`).join('');
function openTpl(id) { const t = TPL.find(t => t.id === id); sheet(t.name, `<p>${esc(t.note)}</p><div class="tags"><span>${t.level}</span><span>${t.place === 'Beides' ? 'Studio oder zuhause' : t.place}</span><span>${t.week}× pro Woche</span></div>${planDays(t)}`, `<button class="big" data-a="take" data-id="${id}">Plan übernehmen</button>`); }
function openPlan(id) {
  sheet(() => S.plans[id]?.name || '', () => { const p = S.plans[id]; if (!p) return ''; const on = cfg().plan === id; return `<div class="two"><button class="btn${on ? ' on' : ''}" data-a="useplan" data-id="${esc(id)}">${on ? 'Aktiver Plan' : 'Als aktiv setzen'}</button><button class="btn" data-a="renameplan" data-id="${esc(id)}">Umbenennen</button></div><h2>Trainingstage</h2>${planDays(p, id)}<button class="btn" data-a="addday" data-id="${esc(id)}">${ic('plus')}Trainingstag</button><div class="two" style="margin-top:28px">${p.days.length > 1 ? `<button class="btn" data-a="split" data-id="${esc(id)}">In Einzelpläne teilen</button>` : ''}<button class="btn" data-a="copyplan" data-id="${esc(id)}">Kopieren</button><button class="btn bad" data-a="delplan" data-id="${esc(id)}">Löschen</button></div>`; });
}
const savePlan = (id, f, quiet) => { const p = clone(S.plans[id]); f(p); p.at = Date.now(); store.put('plans', id, p); if (quiet) paint(); else redraw(); };
function openDay(id, d) {
  sheet(() => S.plans[id].days[d]?.name || '', () => { const day = S.plans[id].days[d]; if (!day) return ''; const at = `data-id="${esc(id)}" data-d="${d}"`;
    return `<label>Name<input id="dayname" ${at} data-c="dayname" value="${esc(day.name)}" maxlength="60"></label><h2>Übungen</h2><ul class="list">${day.items.map((i, k) => { const x = info(i.ex); return `<li class="li"><button class="row" data-a="edititem" ${at} data-k="${k}">${thumb(x)}<span><strong>${esc(x.n)}</strong><small>${esc(goal(i, x))} · ${i.rest} s Pause${i.ss ? ' · Supersatz ' + esc(i.ss) : ''}</small></span></button></li>`; }).join('')}</ul><button class="big" data-a="additems" ${at}>${ic('plus')}Übungen hinzufügen</button><div class="two" style="margin-top:28px"><button class="btn" data-a="moveday" ${at}${d ? '' : ' disabled'}>Tag nach vorn</button><button class="btn" data-a="movesheet" ${at}>In anderen Plan</button><button class="btn bad" data-a="delday" ${at}>Tag löschen</button></div>`; });
}
function openItem(id, d, k) {
  const get = () => S.plans[id]?.days[d]?.items[k];
  sheet(() => info(get()?.ex).n, () => { const i = get(); if (!i) return ''; const x = info(i.ex), at = `data-id="${esc(id)}" data-d="${d}" data-k="${k}"`, c = x.t === 'c';
    return `<div class="two"><label>Sätze<input id="i-n" data-c="item" ${at} data-f="n" inputmode="numeric" value="${i.n}"></label><label>${c ? 'Minuten' : 'th'.includes(x.t) ? 'Sekunden' : 'Wiederholungen'}<input id="i-r" data-c="item" ${at} data-f="r" value="${esc(c && i.r ? nf(i.r / 60) : i.r || '')}" placeholder="${'wr'.includes(x.t) ? '8-12' : ''}"></label><label>Pause in Sekunden<input id="i-rest" data-c="item" ${at} data-f="rest" inputmode="numeric" value="${i.rest}"></label><label>Supersatz<select id="i-ss" data-c="item" ${at} data-f="ss">${['', 'A', 'B', 'C', 'D'].map(v => `<option value="${v}"${(i.ss || '') === v ? ' selected' : ''}>${v || 'Keiner'}</option>`).join('')}</select></label></div><p style="margin-top:10px"><small>Übungen mit demselben Buchstaben machst du abwechselnd.</small></p><div class="two" style="margin-top:20px"><button class="btn" data-a="itemup" ${at}${k ? '' : ' disabled'}>Nach oben</button><button class="btn" data-a="itemdown" ${at}${k < S.plans[id].days[d].items.length - 1 ? '' : ' disabled'}>Nach unten</button><button class="btn" data-a="swapitem" ${at}>Übung tauschen</button><button class="btn bad" data-a="delitem" ${at}>Entfernen</button></div>`; });
}

// Einen Tag in einen anderen oder neuen Plan verschieben; ein leer gewordener Plan verschwindet
function moveDay(id, d, target) {
  const src = clone(S.plans[id]), [day] = src.days.splice(d, 1), isNew = !target, c = cfg(), a = act();
  // Kennung mit gd: Ein späterer Gym-Day-Import stellt auch diese Pläne auf eigene Übungen um
  const to = target || (id.startsWith('gd') ? 'gd' : '') + uid('p'), dst = isNew ? { name: day.name, days: [] } : clone(S.plans[to]);
  dst.days.push(day); dst.at = Date.now(); store.put('plans', to, dst);
  if (src.days.length) { src.at = Date.now(); store.put('plans', id, src); } else store.put('plans', id, null);
  if (c.plan === id) { if (!src.days.length) setCfg({ plan: to, pos: dst.days.length - 1 }); else { const pos = c.pos % (src.days.length + 1); setCfg({ pos: (pos > d ? pos - 1 : pos) % src.days.length }); } }
  if (a?.plan === id && !a.edit) { if (a.day === d) { a.plan = to; a.day = dst.days.length - 1; } else if (a.day > d) a.day--; save(); }
  return to;
}
function openMove(id, d) {
  const day = S.plans[id].days[d], others = Object.entries(S.plans).filter(([k]) => k !== id), at = `data-id="${esc(id)}" data-d="${d}"`;
  sheet('Tag verschieben', `<p>„${esc(day.name)}“ kommt in den gewählten Plan und verschwindet aus „${esc(S.plans[id].name)}“.</p>${S.plans[id].days.length > 1 ? `<button class="big" data-a="movenew" ${at}>${ic('plus')}Eigener neuer Plan</button>` : ''}${others.length ? `<h2>In vorhandenen Plan</h2><ul class="list">${others.map(([k, p]) => `<li><button class="row" data-a="moveto" ${at} data-v="${esc(k)}"><span><strong>${esc(p.name)}</strong><small>${p.days.length} ${p.days.length === 1 ? 'Trainingstag' : 'Trainingstage'}</small></span></button></li>`).join('')}</ul>` : ''}`);
}

// ---------- Übungen ----------
const norm = s => s.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function found() {
  const q = norm(ui.q).split(/\s+/).filter(Boolean), fav = cfg().fav, g = GROUPS[ui.g];
  return all().filter(x => (!g || x.m.some(m => g.includes(m))) && (!ui.gear || (ui.gear === 'studio' ? 'ma ca'.includes(x.q) : x.q === ui.gear)) && (!ui.fav || fav[x.id]) && (!q.length || q.every(w => (x.k ??= norm([x.n, x.o, x.m.map(m => MUSCLE[m]), GEAR[x.q]].join(' '))).includes(w))))
    .sort((a, b) => !!fav[b.id] - !!fav[a.id] || !!b.own - !!a.own || (a.p ?? 999) - (b.p ?? 999) || a.n.localeCompare(b.n, 'de'));
}
function exList() {
  const f = found(), pick = ui.pick;
  return `<p style="margin:8px 0"><small>${f.length.toLocaleString('de-AT')} ${f.length === 1 ? 'Übung' : 'Übungen'}</small></p><ul class="list">${f.slice(0, ui.max).map(x => { const on = pick?.sel.includes(x.id); return `<li class="li"><button class="row" data-a="${pick ? 'pick' : 'ex'}" data-id="${esc(x.id)}"${pick ? ` aria-pressed="${on}"` : ''}>${thumb(x)}<span><strong>${esc(x.n)}</strong><small>${sub(x)}</small></span>${on ? `<span class="btn on" style="flex:none">${ic('ok')}</span>` : ''}</button>${pick ? `<button data-a="ex" data-id="${esc(x.id)}" aria-label="Details">${ic('more')}</button>` : ''}</li>`; }).join('')}</ul>${f.length > ui.max ? '<button class="big" data-a="more">Mehr anzeigen</button>' : ''}${f.length ? '' : '<p class="empty">Nichts gefunden. Du kannst die Übung selbst anlegen.</p>'}`;
}
const exFilter = () => `<input class="find" id="q" type="search" data-c="q" placeholder="Übung, Muskel oder Gerät suchen" aria-label="Suchen" value="${esc(ui.q)}"><div class="chips"><button class="chip${ui.fav ? ' on' : ''}" data-a="fav">Favoriten</button>${Object.keys(GROUPS).map(g => `<button class="chip${ui.g === g ? ' on' : ''}" data-a="group" data-v="${g}">${g}</button>`).join('')}</div><div class="chips" style="padding-top:0"><button class="chip${ui.gear === 'studio' ? ' on' : ''}" data-a="gear" data-v="studio">Studiogeräte</button>${Object.entries(GEAR).map(([k, n]) => `<button class="chip${ui.gear === k ? ' on' : ''}" data-a="gear" data-v="${k}">${n}</button>`).join('')}</div>`;
const viewEx = () => `<div class="in">${exFilter()}<div id="exlist">${exList()}</div><button class="btn" style="margin-top:16px" data-a="newex">${ic('plus')}Eigene Übung anlegen</button></div>`;
function relist() { const e = stack.length ? $('#sheet #exlist') : $('#main #exlist'); if (e) e.innerHTML = exList(); }
// Übungen wählen: single beim Tauschen, sonst mehrere
function pick(done, single) {
  Object.assign(ui, { q: '', g: '', gear: '', fav: false, max: 60, pick: { sel: [], done, single } });
  sheet(single ? 'Übung tauschen' : 'Übungen wählen', () => `${exFilter()}<div id="exlist">${exList()}</div><button class="btn" style="margin-top:16px" data-a="newex">${ic('plus')}Eigene Übung anlegen</button>`, () => single ? '' : `<button class="big" data-a="picked"${ui.pick?.sel.length ? '' : ' disabled'}>${ui.pick?.sel.length || 'Keine'} ${ui.pick?.sel.length === 1 ? 'Übung' : 'Übungen'} hinzufügen</button>`);
  stack.at(-1).pick = true;
}
function lineChart(pts, unit) {
  if (pts.length < 2) return '<small>Ab zwei Einträgen siehst du hier den Verlauf.</small>';
  const ys = pts.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys), sp = b - a || 1, x0 = pts[0][0], xs = pts.at(-1)[0] - x0 || 1, X = t => 44 + (t - x0) / xs * 300, Y = v => 126 - (v - a) / sp * 104;
  return `<svg class="ln" viewBox="0 0 360 156" role="img" aria-label="Von ${nf(ys[0], 1)} auf ${nf(ys.at(-1), 1)} ${unit}"><line x1="44" x2="350" y1="22" y2="22"/><line x1="44" x2="350" y1="126" y2="126"/><text x="0" y="27">${nf(b, 1)}</text><text x="0" y="131">${b === a ? '' : nf(a, 1)}</text><path d="M${pts.map(p => X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('L')}"/><circle cx="${X(pts.at(-1)[0])}" cy="${Y(ys.at(-1))}" r="5"/><text x="44" y="150">${dt(x0)}</text><text x="350" y="150" text-anchor="end">${dt(pts.at(-1)[0])}</text></svg>`;
}
function openEx(id) {
  const x = info(id);
  sheet(x.n, () => {
    const g = GUIDE[x.g], hist = sorted().filter(w => w.items.some(i => i.ex === id && work(i).length)), r = records(id, x.t), fav = cfg().fav[id];
    const val = i => { const ss = work(i); return x.t === 'w' ? Math.max(...ss.map(e1rm)) : x.t === 'c' ? Math.max(...ss.map(s => s.km || s.min || 0)) : Math.max(...ss.map(s => s.reps || s.sec || 0)); };
    const pts = hist.slice(0, 60).reverse().map(w => [w.start, val(w.items.find(i => i.ex === id && work(i).length))]).filter(p => p[1]);
    const unit = { w: 'kg', c: 'km', r: 'Wiederholungen' }[x.t] || 'Sekunden', best = [r.kg && [nf(r.kg) + ' kg', 'Höchstes Gewicht'], r.e1 && x.t === 'w' && [nf(r.e1, 1) + ' kg', 'Geschätztes Maximum'], r.reps && [r.reps, 'Meiste Wiederholungen'], r.sec && [mmss(r.sec), 'Längste Zeit'], r.km && [nf(r.km) + ' km', 'Weiteste Strecke']].filter(Boolean).slice(0, 3);
    return `${photo(x) ? `<img class="pic ph" src="${photo(x)}" alt="${esc(x.n)}">` : ''}${x.i != null ? `<div class="pic go" role="img" aria-label="Start- und Endposition" style="background-image:url(img/b${x.i / 20 | 0}.webp);background-position-y:${(x.i % 20) / 19 * 100}%"></div>` : ''}
    <div class="tags">${x.m.map(m => `<span class="m">${MUSCLE[m]}</span>`).join('')}${x.s.map(m => `<span>${MUSCLE[m]}</span>`).join('')}<span>${GEAR[x.q]}</span></div>
    <div class="two"><button class="btn${fav ? ' on' : ''}" data-a="star" data-id="${esc(id)}">${ic('star')}Favorit</button>${mayEdit(x) ? `<button class="btn" data-a="editex" data-id="${esc(id)}">Bearbeiten</button>` : act() && !act().edit && !ui.pick ? `<button class="btn" data-a="addlive" data-id="${esc(id)}">Zum Training</button>` : ''}</div>
    ${hist.length ? `<h2>Deine Werte</h2><div class="kpi">${best.map(([v, t]) => `<div><b>${v}</b><small>${t}</small></div>`).join('')}</div><h3 style="margin:18px 0 6px">${x.t === 'w' ? 'Geschätztes Maximum' : 'Bester Satz'} in ${unit}</h3>${lineChart(pts, unit)}<h2>Letzte Einheiten</h2><ul class="list">${hist.slice(0, 10).map(w => `<li><button class="row" data-a="workout" data-id="${esc(w.id)}"><span><strong>${dt(w.start)}</strong><small>${w.items.filter(i => i.ex === id).flatMap(work).map(s => esc(setText(x.t, s))).join(' · ')}</small></span></button></li>`).join('')}</ul>` : ''}
    <label>Notiz, zum Beispiel Sitzhöhe<textarea id="xnote" data-c="xnote" data-id="${esc(id)}" maxlength="1000" style="min-height:52px">${esc(noteOf(id))}</textarea></label>${g ? `<h2>So geht’s</h2><dl class="g"><dt>Ausgangsposition</dt><dd>${esc(g[0])}</dd><dt>Ausführung</dt><dd>${esc(g[1])}</dd><dt>Darauf achten</dt><dd>${esc(g[2])}</dd></dl>` : ''}
    ${x.o ? `<details data-en="${esc(id)}"><summary>Genaue Schritte (Englisch): ${esc(x.o)}</summary><ol lang="en"></ol></details>` : ''}`;
  });
}
function openCustom(id) {
  ui.pic = undefined;
  const x = id ? info(id) : { n: ui.q, q: 'ma', m: ['ch'], t: 'w' }, opt = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${k}"${k === v ? ' selected' : ''}>${n}</option>`).join('');
  sheet(id ? 'Übung bearbeiten' : 'Eigene Übung', `<form id="cform" data-id="${esc(id || '')}"><div class="pf" id="pf">${photo(x) ? `<img src="${photo(x)}" alt="Foto der Übung">` : '<span>Noch kein Bild</span>'}</div><div class="two"><button type="button" class="btn" data-a="camera">Kamera</button><button type="button" class="btn" data-a="gallery">Galerie</button></div><button type="button" class="link" id="nopic" data-a="nopic"${photo(x) ? '' : ' hidden'}>Bild entfernen</button><input id="picfile" type="file" accept="image/*" data-c="pic" hidden><input id="picsnap" type="file" accept="image/*" capture="environment" data-c="pic" hidden><label>Name<input id="c-n" name="n" required maxlength="80" value="${esc(x.n)}"></label><label>Hauptmuskel<select id="c-m" name="m">${opt(MUSCLE, x.m[0])}</select></label><label>Gerät<select id="c-q" name="q">${opt(GEAR, x.q)}</select></label><label>Was wird eingetragen?<select id="c-t" name="t">${opt(KIND, x.t)}</select></label><button class="big">Speichern</button></form>${id || !host?.hass ? '' : '<p style="margin-top:10px"><small>Alle Benutzer können diese Übung verwenden.</small></p>'}${id ? `<button class="btn bad" style="margin-top:14px" data-a="delex" data-id="${esc(id)}">Übung löschen</button>` : ''}`);
}

// Foto verkleinern; unverändert bleibt ui.pic undefined, null heißt entfernen
async function shrink(src, max) {
  const w = src.videoWidth || src.width, h = src.videoHeight || src.height, f = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * f)); c.height = Math.max(1, Math.round(h * f));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Das Bild konnte nicht gelesen werden.')), 'image/jpeg', .8));
}
async function usePic(src) {
  if (!$('#cform')) return;
  ui.pic = await shrink(src, host?.hass ? 900 : 480);
  const i = new Image(); i.alt = 'Foto der Übung'; i.src = await dataUrl(ui.pic); $('#pf').replaceChildren(i); $('#nopic').hidden = false;
}
const dataUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
async function storePic(blob) {
  if (!host?.hass) return dataUrl(blob);
  const r = await host.hass.fetchWithAuth('/api/trainingsbuch/image', { method: 'POST', body: blob });
  if (!r.ok) throw new Error('Das Bild konnte nicht gespeichert werden.');
  return (await r.json()).id;
}
async function camera() {
  // Im Browser fehlt die Kamera ohne https oder ohne Freigabe; dann übernimmt die Auswahl des Handys
  if (!host?.hass || ui.nocam || !navigator.mediaDevices?.getUserMedia) return $('#picsnap').click();
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } }); } catch { ui.nocam = true; return toast('Die Kamera ist hier nicht freigegeben. Tippe nochmal auf Kamera oder nimm die Galerie.'); }
  const d = $('#cam'); d.innerHTML = '<video autoplay playsinline muted></video><div><button data-x="0">Abbrechen</button><button class="snap" data-x="1" aria-label="Foto aufnehmen"></button></div>';
  const v = $('video', d); v.srcObject = stream;
  d.onclose = () => { stream.getTracks().forEach(t => t.stop()); d.innerHTML = ''; };
  d.onclick = async e => { const x = e.target.closest('[data-x]')?.dataset.x; if (!x) return; if (x === '1') { if (!v.videoWidth) return; try { await usePic(v); } catch (err) { fail(err); } } d.close(); };
  d.showModal();
}

// ---------- Laufendes Training ----------
const newItem = i => ({ ex: i.ex, r: i.r || '', rest: i.rest ?? cfg().rest, ...(i.ss && { ss: i.ss }), sets: Array.from({ length: Math.min(+i.n || 3, 30) }, () => ({ k: 'n' })) });
async function begin(name, items, from = {}) {
  if (act() && !await ask('Es läuft schon ein Training. Verwerfen und neu beginnen?', 'Verwerfen')) { live = true; closeAll(); return paint(); }
  store.put('active', 'main', { name, start: Date.now(), items: items.map(newItem), ...from });
  live = true; closeAll(); paint(); $('#main').scrollTop = 0; keepAwake();
}
const save = () => { store.put('active', 'main', act()); };
function viewLive() {
  const a = act();
  return `<div class="in">${a.edit ? `<p class="info">Du bearbeitest das Training vom ${dt(a.start)}.</p>` : ''}${a.items.map((i, k) => {
    const x = info(i.ex), F = FIELDS[x.t], prev = lastItem(i.ex, a.start), up = suggest(i, x, prev); let n = 0;
    return `<section class="ex${i.ss ? ' ss' : ''}"><div class="exh"><button data-a="ex" data-id="${esc(i.ex)}" aria-label="Übung ansehen" style="padding:0">${thumb(x)}</button><button class="nm" data-a="ex" data-id="${esc(i.ex)}">${esc(x.n)}<small>${i.r ? 'Ziel ' + esc(goal(i, x)) : sub(x)}${i.ss ? ' · Supersatz ' + esc(i.ss) : ''}</small></button><button data-a="itemmenu" data-k="${k}" aria-label="Optionen">${ic('more')}</button></div>
    ${noteOf(i.ex) ? `<p class="note">${esc(noteOf(i.ex))}</p>` : ''}${i.note ? `<p class="note">${esc(i.note)}</p>` : ''}${up ? `<p class="up">Letztes Mal alles geschafft, versuch ${nf(up)} kg mehr.</p>` : ''}
    <div class="sets"><div class="set${F.length < 2 ? ' one' : ''}"><small>Satz</small><small>Zuletzt</small>${F.map(f => `<small>${f[1]}</small>`).join('')}<small></small></div>${i.sets.map((s, j) => { const g = ghost(i, x, prev, j), old = prev?.sets.filter(p => p.ok && (p.k === 'w') === (s.k === 'w'))[i.sets.slice(0, j).filter(p => (p.k === 'w') === (s.k === 'w')).length]; if (s.k !== 'w') n++;
      return `<div class="set${F.length < 2 ? ' one' : ''}${s.ok ? ' done' : ''}"><button class="no" data-a="setmenu" data-k="${k}" data-j="${j}" aria-label="Satz ${j + 1}: ${SETKIND[s.k]}">${s.k === 'n' ? n : { w: 'A', d: 'D', f: 'V' }[s.k]}</button><small>${old ? esc(setText(x.t, old)) : '–'}</small>${F.map(([f, t]) => `<input id="s-${k}-${j}-${f}" data-c="set" data-k="${k}" data-j="${j}" data-f="${f}" inputmode="decimal" autocomplete="off" aria-label="${t}, Satz ${j + 1}" value="${s[f] == null ? '' : nf(s[f]).replace(/\./g, '')}" placeholder="${g[f] == null ? '' : nf(g[f]).replace(/\./g, '')}">`).join('')}<button class="ok" data-a="check" data-k="${k}" data-j="${j}" aria-pressed="${!!s.ok}" aria-label="Satz ${j + 1} erledigt">${ic('ok')}</button></div>`; }).join('')}</div>
    <div class="sf"><button class="btn" data-a="addset" data-k="${k}">${ic('plus')}Satz</button>${x.q === 'bb' ? `<button class="btn" data-a="plates" data-k="${k}">Scheiben</button>` : ''}</div></section>`;
  }).join('') || '<p class="empty">Füge deine erste Übung hinzu.</p>'}<button class="big" data-a="addex">${ic('plus')}Übung hinzufügen</button><label>Notiz zum Training<textarea id="wnote" data-c="wnote" maxlength="2000">${esc(a.note || '')}</textarea></label><button class="btn bad" style="margin-top:20px" data-a="discard">${a.edit ? 'Änderungen verwerfen' : 'Training verwerfen'}</button></div>`;
}
function liveMenu(k) {
  const i = act().items[k];
  sheet(info(i.ex).n, () => { const i = act()?.items[k]; if (!i) return ''; return `<label>Notiz<textarea id="inote" data-c="inote" data-k="${k}" maxlength="1000">${esc(i.note || '')}</textarea></label><div class="two"><label>Pause in Sekunden<input id="irest" data-c="irest" data-k="${k}" inputmode="numeric" value="${i.rest}"></label><label>Supersatz<select id="iss" data-c="iss" data-k="${k}">${['', 'A', 'B', 'C', 'D'].map(v => `<option value="${v}"${(i.ss || '') === v ? ' selected' : ''}>${v || 'Keiner'}</option>`).join('')}</select></label></div><div class="two" style="margin-top:20px"><button class="btn" data-a="lup" data-k="${k}"${k ? '' : ' disabled'}>Nach oben</button><button class="btn" data-a="ldown" data-k="${k}"${k < act().items.length - 1 ? '' : ' disabled'}>Nach unten</button>${'wh'.includes(info(i.ex).t) ? `<button class="btn" data-a="warm" data-k="${k}">Aufwärmsätze dazu</button>` : ''}<button class="btn" data-a="lswap" data-k="${k}">Übung tauschen</button><button class="btn bad" data-a="ldel" data-k="${k}">Entfernen</button></div>`; });
}
function setMenu(k, j) {
  sheet(`Satz ${j + 1}`, `<ul class="list">${Object.entries(SETKIND).map(([v, n]) => `<li><button class="row" data-a="setkind" data-k="${k}" data-j="${j}" data-v="${v}"><span><strong>${n}</strong></span>${act().items[k].sets[j].k === v ? ic('ok') : ''}</button></li>`).join('')}</ul><button class="btn bad" style="margin-top:16px" data-a="delset" data-k="${k}" data-j="${j}">${ic('trash')}Satz löschen</button>`);
}
function openPlates(k) {
  const i = act()?.items[k], x = i && info(i.ex), prev = i && lastItem(i.ex, act().start), j = i ? Math.max(0, i.sets.findIndex(s => !s.ok)) : 0;
  ui.kg = i?.sets[j]?.kg ?? (i && ghost(i, x, prev, j).kg) ?? 60;
  sheet('Scheibenrechner', () => `<div class="two"><label>Gesamtgewicht in kg<input id="pkg" data-c="pkg" inputmode="decimal" value="${nf(ui.kg)}"></label><label>Stange in kg<input id="pbar" data-c="pbar" inputmode="decimal" value="${nf(cfg().bar)}"></label></div><div id="pout" style="margin-top:20px">${plateOut()}</div>`);
}
function plateOut() { const p = plates(ui.kg, cfg().bar), c = {}; p.out.forEach(([w]) => c[w] = (c[w] || 0) + 1); return `<div class="hero" style="padding:14px 8px 4px">${barbell(ui.kg, nf(ui.kg) + ' kg')}</div><h2>Pro Seite</h2>${p.out.length ? `<ul class="list">${Object.entries(c).sort((a, b) => b[0] - a[0]).map(([w, n]) => `<li class="row"><span><strong>${n} × ${nf(w)} kg</strong></span></li>`).join('')}</ul>` : '<p>Nur die Stange.</p>'}${p.rest > .01 ? `<p style="margin-top:10px">${nf(p.rest * 2)} kg gehen sich mit üblichen Scheiben nicht aus.</p>` : ''}`; }
function startRest(sec) { const a = act(); if (a.edit) return; if (sec > 0) a.rest = { end: Date.now() + sec * 1000, sec }; else delete a.rest; }
async function keepAwake() { try { if (live && act() && !act().edit && document.visibilityState === 'visible') wake = await navigator.wakeLock?.request('screen'); } catch { /* nicht überall erlaubt */ } }
function beep() {
  if (!cfg().sound) return;
  try { navigator.vibrate?.([200, 100, 200]); [0, .22, .44].forEach((t, n) => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = n < 2 ? 880 : 1320; g.gain.value = .25; o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .14); }); } catch { /* ohne Ton */ }
}
let rung = 0;
function tick() {
  const a = act(), box = $('#rest');
  if (!a) { box.hidden = true; return; }
  const el = mmss((Date.now() - a.start) / 1000);
  if (live) { const c = $('#clock'); if (c) c.textContent = a.edit ? a.name : el; } else $('#mini').textContent = a.edit ? `Bearbeitung fortsetzen: ${a.name}` : `Training läuft: ${a.name}, ${el}`;
  const left = a.rest ? (a.rest.end - Date.now()) / 1000 : null;
  if (left === null || left < -20) { box.hidden = true; return; }
  if (box.hidden || !box.innerHTML) box.innerHTML = '<i></i><div><button data-a="restadd" data-v="-15">−15 s</button><b role="timer"></b><button data-a="restadd" data-v="15">+15 s</button><button data-a="skip">Weiter</button></div>';
  box.hidden = false; box.classList.toggle('over', left <= 0);
  $('b', box).textContent = left > 0 ? mmss(Math.ceil(left)) : 'Nächster Satz!';
  $('i', box).style.width = Math.max(0, Math.min(100, left / a.rest.sec * 100)) + '%';
  if (left <= 0 && left > -4 && rung !== a.rest.end) { rung = a.rest.end; beep(); }
}
async function finish() {
  const a = clone(act()); delete a.rest;
  const open = a.items.reduce((n, i) => n + i.sets.filter(s => !s.ok).length, 0);
  a.items = a.items.map(i => ({ ...i, sets: i.sets.filter(s => s.ok) })).filter(i => i.sets.length);
  if (!a.items.length) { if (await ask('Es ist kein Satz abgehakt. Training verwerfen?', 'Verwerfen', 'Weitertrainieren')) { store.put('active', 'main', null); go('home'); } return; }
  if (open && !a.edit && !await ask(`${open} ${open === 1 ? 'Satz ist' : 'Sätze sind'} noch offen. Trotzdem beenden?`, 'Beenden', 'Weitertrainieren')) return;
  const id = a.edit || uid('w'), edit = a.edit; delete a.edit;
  if (!edit) a.end = Date.now();
  const pr = edit ? [] : newRecords(a, info);
  a.pr = edit ? S.workouts[id]?.pr || 0 : pr.length; a.vol = Math.round(volume(a));
  store.put('workouts', id, a); store.put('active', 'main', null);
  if (!edit && a.plan && a.plan === cfg().plan && plan()) setCfg({ pos: (a.day + 1) % plan().days.length });
  wake?.release?.().catch(() => {}); go(edit ? 'hist' : 'home');
  if (!edit) sheet('Geschafft!', `<h1 style="margin-bottom:16px">${esc(a.name)}</h1><div class="kpi"><div><b>${mmss((a.end - a.start) / 1000)}</b><small>Dauer</small></div><div><b>${setCount(a)}</b><small>Sätze</small></div><div><b>${nf(a.vol, 0)}</b><small>kg bewegt</small></div></div>${pr.length ? `<h2>${pr.length === 1 ? 'Neuer Rekord' : pr.length + ' neue Rekorde'}</h2><ul class="list">${pr.map(([n, v]) => `<li class="row"><span><strong>${esc(n)}</strong><small>${esc(v)}</small></span></li>`).join('')}</ul>` : ''}`, '<button class="big" data-a="back">Fertig</button>');
}

// ---------- Verlauf ----------
const wRow = w => `<li><button class="row" data-a="workout" data-id="${esc(w.id)}"><span><strong>${esc(w.name)}</strong><small>${dt(w.start, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}${w.end > w.start ? ` · ${Math.round((w.end - w.start) / 6e4)} min` : ''} · ${setCount(w)} ${setCount(w) === 1 ? "Satz" : "Sätze"}${w.vol ? ` · ${nf(w.vol, 0)} kg` : ''}${w.pr ? ` · ${w.pr} ${w.pr === 1 ? 'Rekord' : 'Rekorde'}` : ''}</small></span></button></li>`;
function viewHist() {
  const m = ui.month || (ui.month = ymd().slice(0, 7)), [y, mo] = m.split('-').map(Number), first = new Date(y, mo - 1, 1), n = new Date(y, mo, 0).getDate(), by = {};
  const list = sorted().filter(w => ymd(w.start).startsWith(m)); for (const w of list) (by[ymd(w.start)] ??= []).push(w.id);
  const seen = watchOnly().filter(r => ymd(r.start).startsWith(m)), byw = {}; for (const r of seen) byw[ymd(r.start)] ??= r.id;
  return `<div class="in"><div class="hd" style="margin-top:0"><button data-a="month" data-v="-1" aria-label="Voriger Monat">${ic('back')}</button><h2>${first.toLocaleDateString('de-AT', { month: 'long', year: 'numeric' })}</h2><button data-a="month" data-v="1" aria-label="Nächster Monat"><svg class="ic" viewBox="0 0 24 24"><path d="m9 4 8 8-8 8"/></svg></button></div>
  <div class="cal">${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => `<small>${d}</small>`).join('')}${'<i></i>'.repeat((first.getDay() + 6) % 7)}${Array.from({ length: n }, (_, i) => { const d = `${m}-${pad(i + 1)}`, now = d === ymd() ? ' now' : ''; return by[d] ? `<button class="on${now}" data-a="workout" data-id="${esc(by[d][0])}" aria-label="Training am ${i + 1}.">${i + 1}</button>` : byw[d] ? `<button class="seen${now}" data-a="watched" data-id="${esc(byw[d])}" aria-label="Aufzeichnung der Uhr am ${i + 1}.">${i + 1}</button>` : `<span class="${now}">${i + 1}</span>`; }).join('')}</div>
  <h2>${list.length} ${list.length === 1 ? 'Training' : 'Trainings'}</h2>${list.length ? `<ul class="list">${list.map(wRow).join('')}</ul>` : '<p class="empty" style="padding-inline:0">In diesem Monat ist nichts eingetragen.</p>'}${seen.length ? `<h2>Nur auf der Uhr</h2><ul class="list">${seen.map(vRow).join('')}</ul>` : ''}<button class="btn" style="margin-top:16px" data-a="late">${ic('plus')}Training nachtragen</button></div>`;
}
function openWorkout(id) {
  sheet(() => S.workouts[id]?.name || '', () => { const w = S.workouts[id]; if (!w) return ''; return `<p>${dt(w.start, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}${w.day ? '' : `, ${new Date(w.start).toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' })} Uhr`}</p><div class="kpi" style="margin-top:14px"><div><b>${w.end > w.start ? mmss((w.end - w.start) / 1000) : '–'}</b><small>Dauer</small></div><div><b>${setCount(w)}</b><small>Sätze</small></div><div><b>${nf(volume(w), 0)}</b><small>kg bewegt</small></div></div>${recorded(w).map(r => `<p style="margin-top:12px">Auf der Uhr: ${sport(r)}, ${mins(r)} min</p>`).join('')}${w.note ? `<p class="note">${esc(w.note)}</p>` : ''}<h2>Übungen</h2><ul class="list">${w.items.map(i => { const x = info(i.ex); return `<li><button class="row" data-a="ex" data-id="${esc(i.ex)}">${thumb(x)}<span><strong>${esc(x.n)}</strong><small>${i.sets.map(s => (s.k === 'n' ? '' : { w: 'A ', d: 'D ', f: 'V ' }[s.k]) + esc(setText(x.t, s))).join(' · ')}</small>${i.note ? `<small>${esc(i.note)}</small>` : ''}</span></button></li>`; }).join('')}</ul><div class="two" style="margin-top:20px"><button class="btn" data-a="again" data-id="${esc(id)}">Nochmal trainieren</button><button class="btn" data-a="editw" data-id="${esc(id)}">Bearbeiten</button><button class="btn" data-a="toplan" data-id="${esc(id)}">Als Plan speichern</button><button class="btn bad" data-a="delw" data-id="${esc(id)}">Löschen</button></div>`; });
}

// ---------- Statistik ----------
const BODY = { kg: ['Gewicht', 'kg'], fat: ['Körperfett', '%'], chest: ['Brust', 'cm'], waist: ['Taille', 'cm'], hip: ['Hüfte', 'cm'], arm: ['Oberarm', 'cm'], thigh: ['Oberschenkel', 'cm'], calf: ['Wade', 'cm'] };
function viewStat() {
  const n = ui.span, wk = weeks(n), ws = wk.flatMap(w => w.ws), step = n > 13 ? 4 : 1, bins = [];
  for (let i = 0; i < wk.length; i += step) bins.push({ a: wk[i].a, vol: wk.slice(i, i + step).reduce((s, w) => s + w.vol, 0) });
  const max = Math.max(...bins.map(b => b.vol), 1), mus = {};
  for (const w of ws) for (const i of w.items) { const c = work(i).length, x = info(i.ex); for (const g in GROUPS) if (x.m.some(m => GROUPS[g].includes(m))) mus[g] = (mus[g] || 0) + c; }
  const mm = Object.entries(mus).sort((a, b) => b[1] - a[1]), top = mm[0]?.[1] || 1, min = ws.reduce((s, w) => s + (w.end - w.start) / 6e4, 0);
  const cnt = {}; for (const w of Object.values(S.workouts)) for (const i of w.items) if (info(i.ex).t === 'w') cnt[i.ex] = (cnt[i.ex] || 0) + 1;
  const rec = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id]) => [info(id), records(id, 'w')]).filter(r => r[1].kg);
  const body = Object.values(S.body).sort((a, b) => a.date < b.date ? 1 : -1), wt = body.filter(b => b.kg);
  return `<div class="in"><div class="two" style="grid-template-columns:repeat(3,minmax(0,1fr))">${[[4, '4 Wochen'], [12, '12 Wochen'], [52, '1 Jahr']].map(([v, t]) => `<button class="btn${n === v ? ' on' : ''}" data-a="span" data-v="${v}">${t}</button>`).join('')}</div>
  <div class="kpi" style="margin-top:18px"><div><b>${ws.length}</b><small>Trainings</small></div><div><b>${nf(min / 60, 1)}</b><small>Stunden</small></div><div><b>${nf(ws.reduce((s, w) => s + volume(w), 0) / 1000, 1)}</b><small>Tonnen bewegt</small></div></div>
  ${ws.length ? `<h2>Bewegtes Gewicht pro ${step > 1 ? 'vier Wochen' : 'Woche'} in Tonnen</h2><div class="cols">${bins.map(b => `<div>${b.vol ? nf(b.vol / 1000, 1) : ''}<i style="height:${b.vol / max * 82}%"></i></div>`).join('')}</div><div class="cx">${bins.map((b, i) => `<small>${i % (bins.length > 8 ? 2 : 1) ? '' : `${b.a.getDate()}.${b.a.getMonth() + 1}.`}</small>`).join('')}</div>
  <h2>Sätze pro Muskelgruppe</h2>${mm.map(([g, c]) => `<div class="hb"><span>${g}</span><i style="width:${c / top * 100}%"></i><b>${c}</b></div>`).join('')}` : '<p class="empty" style="padding-inline:0">Nach dem ersten Training siehst du hier, wie viel du bewegt hast.</p>'}
  ${rec.length ? `<h2>Bestwerte</h2><ul class="list">${rec.map(([x, r]) => `<li><button class="row" data-a="ex" data-id="${esc(x.id)}">${thumb(x)}<span><strong>${esc(x.n)}</strong><small>${nf(r.kg)} kg · geschätztes Maximum ${nf(r.e1, 1)} kg</small></span></button></li>`).join('')}</ul>` : ''}
  <div class="hd"><h2>Körper</h2><button class="btn" data-a="body">${ic('plus')}Messen</button></div>${wt.length ? `<div class="kpi"><div><b>${nf(wt[0].kg, 1)}</b><small>kg am ${dt(wt[0].date + 'T12:00')}</small></div></div>${lineChart(wt.slice().reverse().map(b => [+new Date(b.date + 'T12:00'), b.kg]), 'kg')}` : '<p>Trag Gewicht, Körperfett und Umfänge ein, dann siehst du den Verlauf.</p>'}
  ${body.length ? `<ul class="list" style="margin-top:14px">${body.slice(0, 12).map(b => `<li><button class="row" data-a="body" data-id="${esc(b.date)}"><span><strong>${dt(b.date + 'T12:00')}</strong><small>${Object.entries(BODY).filter(([k]) => b[k]).map(([k, [t, u]]) => `${t} ${nf(b[k], 1)} ${u}`).join(' · ')}</small></span></button></li>`).join('')}</ul>` : ''}</div>`;
}
function openBody(id) { const b = S.body[id] || { date: ymd() }; sheet('Körpermaße', `<form id="bform" data-id="${esc(id || '')}"><label>Datum<input id="b-date" type="date" name="date" required max="${ymd()}" value="${esc(b.date)}"></label><div class="two">${Object.entries(BODY).map(([k, [t, u]]) => `<label>${t} in ${u}<input id="b-${k}" name="${k}" inputmode="decimal" value="${b[k] ? nf(b[k]) : ''}"></label>`).join('')}</div><button class="big">Speichern</button></form>${id ? `<button class="btn bad" style="margin-top:14px" data-a="delbody" data-id="${esc(id)}">Eintrag löschen</button>` : ''}`); }

// ---------- Einstellungen, Sicherung ----------
function settings() {
  if (host?.hass) Promise.all([host.hass.callWS({ type: 'trainingsbuch/phones' }), loadWatches()]).then(([p]) => { ui.phones = p; if (stack.at(-1)?.id === 'settings' && !typing()) drawSheet(); }).catch(fail);
  sheet('Einstellungen', () => { const c = cfg(), ph = ui.phones || [], demo = Object.keys(S.workouts).some(k => k.startsWith('demo'));
    return `<div class="two"><label>Trainings pro Woche<input id="o-goal" data-c="cfg" data-f="goal" inputmode="numeric" value="${c.goal}"></label><label>Pause in Sekunden<input id="o-rest" data-c="cfg" data-f="rest" inputmode="numeric" value="${c.rest}"></label><label>Gewicht der Stange in kg<input id="o-bar" data-c="cfg" data-f="bar" inputmode="decimal" value="${nf(c.bar)}"></label></div><label class="sw">Ton und Vibration am Pausenende<input id="o-sound" type="checkbox" data-c="cfg" data-f="sound"${c.sound ? ' checked' : ''}></label>
    ${host?.hass ? `<label>Handy am Pausenende benachrichtigen<select id="o-notify" data-c="cfg" data-f="notify"><option value="">Nicht benachrichtigen</option>${ph.map(p => `<option value="${esc(p.service)}"${c.notify === p.service ? ' selected' : ''}>${esc(p.name)}${p.own ? '' : ' (anderer Benutzer)'}</option>`).join('')}</select></label><p><small>So merkst du das Pausenende auch bei ausgeschaltetem Bildschirm. Zur Auswahl stehen Handys, auf denen du in der Home-Assistant-App angemeldet bist.</small></p><label class="sw">Sensoren in Home Assistant anlegen<input id="o-sensors" type="checkbox" data-c="cfg" data-f="sensors"${c.sensors ? ' checked' : ''}></label><p><small>Zum Beispiel „Letztes Training“ und „Training läuft“, etwa für Automationen. Achtung: Sensoren können alle Benutzer von Home Assistant sehen. Dein Trainingsbuch selbst siehst nur du.</small></p>` : '<p><small>In Home Assistant kommt hier die Benachrichtigung am Handy dazu, damit du das Pausenende auch bei ausgeschaltetem Bildschirm merkst.</small></p>'}
    ${host?.hass ? `<h2>Smartwatch</h2>${ui.watches?.length || c.watch ? `<label>Uhr für Startseite und Verlauf<select id="o-watch" data-c="cfg" data-f="watch"><option value="">Keine</option>${(ui.watches || []).map(w => `<option value="${esc(w.id)}"${c.watch === w.id ? ' selected' : ''}>${esc(w.name)}${w.workouts ? '' : ' (Health Connect, ohne Trainings)'}</option>`).join('')}${c.watch && !ui.watches?.some(w => w.id === c.watch) ? '<option value="' + esc(c.watch) + '" selected>Nicht gefunden</option>' : ''}</select></label>` : ''}<p><small>Amazfit-Uhren kommen über die Integration Zepp2Hass herein, samt aufgezeichneten Trainings. Ohne sie gehen auch die Health-Connect-Sensoren der Home-Assistant-App, dann nur mit Werten wie Puls und Schritten.</small></p>` : ''}
    <h2>Daten</h2><p>${store.mode !== 'local' && Object.keys(store.pending).length ? 'Einige Änderungen sind noch nicht übertragen. ' : ''}${{ ha: 'Alles liegt in deinem Home Assistant.', db: 'Alles liegt privat in diesem Test-Artefakt.', local: 'Alles liegt nur in diesem Browser.' }[store.mode]}</p><div class="two" style="margin-top:12px"><button class="btn" data-a="export" data-v="json">Sicherung</button><button class="btn" data-a="export" data-v="csv">CSV-Tabelle</button><button class="btn" data-a="import">Sicherung einlesen</button><button class="btn" data-a="gymday">Aus Gym Day holen</button>${demo ? '<button class="btn bad" data-a="undemo">Beispieldaten entfernen</button>' : store.mode === 'ha' ? '' : '<button class="btn" data-a="demo">Beispieldaten laden</button>'}</div><input id="file" type="file" accept=".json,application/json" data-c="file" hidden>
    <h2>Quellen</h2><p><small>${EX.length.toLocaleString('de-AT')} Übungen. Bilder und englische Schritte aus free-exercise-db (gemeinfrei). Schrift Saira (SIL Open Font License).</small></p>`; });
  stack.at(-1).id = 'settings';
}
function csv() {
  const q = s => { s = String(s ?? ''); if (/^[=+@-]/.test(s)) s = "'" + s; return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }, rows = [['Datum', 'Training', 'Übung', 'Satz', 'Art', 'kg', 'Wiederholungen', 'Sekunden', 'Minuten', 'km']];
  for (const w of sorted().reverse()) for (const i of w.items) i.sets.forEach((s, j) => rows.push([ymd(w.start), w.name, info(i.ex).n, j + 1, SETKIND[s.k], ...['kg', 'reps', 'sec', 'min', 'km'].map(f => s[f] == null ? '' : nf(s[f]).replace(/\./g, ''))]));
  return '\ufeff' + rows.map(r => r.map(q).join(';')).join('\r\n');
}
async function exportData(kind) {
  // Fotos in die Sicherung einbetten, damit sie auch anderswo vollständig ist
  const custom = clone(S.custom); if (kind === 'json' && host?.hass) for (const x of Object.values(custom)) if (photo(x) && !x.img.startsWith('data:')) try { const r = await fetch(photo(x)); if (r.ok) x.img = await dataUrl(await r.blob()); } catch { /* dann ohne Foto */ }
  const name = `trainingsbuch-${ymd()}.${kind}`, text = kind === 'csv' ? csv() : JSON.stringify({ app: 'trainingsbuch', version: 1, data: Object.fromEntries(TABLES.filter(t => t !== 'active').map(t => [t, t === 'custom' ? custom : S[t]])) });
  if (host?.hass) {
    const r = await host.hass.fetchWithAuth('/api/trainingsbuch/temp/' + name, { method: 'POST', body: text }); if (!r.ok) throw new Error('Export fehlgeschlagen');
    const { path } = await host.hass.callWS({ type: 'auth/sign_path', path: (await r.json()).path, expires: 600 });
    const a = document.createElement('a'); a.href = path; a.download = name; document.body.append(a); a.click(); a.remove(); return toast('Download gestartet');
  }
  const d = await window.claude?.use?.('downloads').catch(() => null); if (!d) return toast('Herunterladen geht hier nicht.');
  await d.save({ filename: name, data: text });
}
async function importData(file) {
  let o; try { o = JSON.parse(await file.text()); } catch { /* unten gemeldet */ }
  if (!['trainingsbuch', 'ironlog'].includes(o?.app) || typeof o.data !== 'object') return toast('Das ist keine Sicherung aus dem Trainingsbuch.');
  const okW = w => w && Array.isArray(w.items) && Number.isFinite(w.start) && w.items.every(i => i && Array.isArray(i.sets)), okP = p => p && Array.isArray(p.days) && p.days.every(d => d && Array.isArray(d.items)); let n = 0;
  if (!await ask('Sicherung einlesen? Gleiche Einträge werden überschrieben, andere bleiben.', 'Einlesen')) return;
  for (const t of TABLES) if (t !== 'active') for (const [k, v] of Object.entries(o.data[t] || {})) if (/^[\w.:~@+-]{1,120}$/.test(k) && v && typeof v === 'object' && (t !== 'workouts' || okW(v)) && (t !== 'plans' || okP(v)) && (t !== 'custom' || Array.isArray(v.m) && FIELDS[v.t] && !S.custom[k])) { if (t === 'custom' && host?.hass && photo(v).startsWith('data:')) try { v.img = await storePic(new Blob([Uint8Array.from(atob(v.img.split(',')[1]), c => c.charCodeAt(0))])); } catch { delete v.img; } store.put(t, k, v); n++; }
  redraw(); toast(`${n} Einträge eingelesen`);
}
function demo() {
  const t = TPL.find(t => /3 Tage/.test(t.name)), id = 'demoplan', base = { bb: 60, db: 18, ma: 50, ca: 25, ez: 25, bw: 0 }, m = monday();
  if (!plan()) { store.put('plans', id, { name: t.name, at: Date.now(), days: clone(t.days) }); setCfg({ plan: id, pos: 0 }); }
  for (let w = 0; w < 12; w++) for (let d = 0; d < 3; d++) {
    const s = new Date(m); s.setDate(s.getDate() - 7 * (12 - w) + d * 2); s.setHours(18, 10 + d * 7); if ((w * 3 + d) % 11 === 7) continue;
    const items = t.days[d].items.map((i, k) => { const x = info(i.ex), [lo, hi] = range(i.r), kg = Math.round((base[x.q] ?? 20) * (1 - k * .06) * (1 + w * .025) / 2.5) * 2.5; return { ex: i.ex, r: i.r, rest: i.rest, sets: Array.from({ length: i.n }, (_, j) => ({ k: 'n', ok: true, reps: Math.max(lo, hi - (j + w) % 3), ...(kg && x.t === 'w' && { kg }) })) }; });
    const o = { name: t.days[d].name, start: +s, end: +s + (52 + (w + d) % 4 * 5) * 6e4, items }; o.vol = Math.round(volume(o)); store.put('workouts', `demo${w}-${d}`, o);
  }
  for (let w = 0; w < 12; w++) { const s = new Date(m); s.setDate(s.getDate() - 7 * (12 - w)); store.put('body', 'demo' + ymd(s), { date: ymd(s), kg: Math.round((86 - w * .28 + (w % 3) * .2) * 10) / 10 }); }
}

// ---------- Aktionen ----------
const swap = (a, i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
const N = d => ({ k: +d.k, j: +d.j, d: +d.d });
const startDay = (id, d) => { const p = S.plans[id]; return begin(p.days[d].name, p.days[d].items, { plan: id, day: d }); };
const A = {
  tab: d => go(d.v), menu: () => host.toggleMenu(), settings, back, resume: () => { live = true; paint(); keepAwake(); }, leave: () => { live = false; paint(); },
  start: d => startDay(cfg().plan, +d.d), startplan: d => startDay(d.id, +d.d), empty: () => begin('Freies Training', []), templates: () => { ui.mine = false; go('plans'); },
  // Auswahl vor dem Start: das Nächste zuerst, danach alle Tage aus allen Plänen
  choose: () => {
    const c = cfg().plan, d = nextDay(), all = Object.values(S.plans).reduce((n, p) => n + p.days.length, 0); if (all === 1) return startDay(c, d);
    const last = {}; for (const w of sorted()) last[w.name] ??= w.start;
    const row = (k, i, main) => { const x = S.plans[k].days[i]; return `<li><button class="row${main ? ' next' : ''}" data-a="startplan" data-id="${esc(k)}" data-d="${i}"><span><strong>${esc(x.name)}</strong><small>${main && S.plans[k].name !== x.name ? esc(S.plans[k].name) + ' · ' : ''}${x.items.length} ${x.items.length === 1 ? 'Übung' : 'Übungen'}${last[x.name] ? ` · zuletzt ${dt(last[x.name], { day: 'numeric', month: 'short' })}` : ''}</small></span></button></li>`; };
    const list = Object.entries(S.plans).filter(([, p]) => p.days.length).sort((a, b) => (b[0] === c) - (a[0] === c) || a[1].name.localeCompare(b[1].name, 'de'));
    const single = list.filter(([, p]) => p.days.length === 1 && p.days[0].name === p.name), more = list.filter(e => !single.includes(e));
    sheet('Was trainierst du?', `${plan() ? `<h2>Als Nächstes dran</h2><ul class="list">${row(c, d, true)}</ul>` : ''}${single.some(([k]) => k !== c) ? `<h2>Deine Pläne</h2><ul class="list">${single.filter(([k]) => k !== c).map(([k]) => row(k, 0)).join('')}</ul>` : ''}${more.map(([k, p]) => `<h2>${esc(p.name)}</h2><ul class="list">${p.days.map((x, i) => row(k, i)).join('')}</ul>`).join('')}<button class="btn" style="width:100%;margin-top:24px" data-a="empty">Freies Training ohne Plan</button>`);
  },
  mine: d => { ui.mine = !!d.v; paint(); }, place: d => { ui.place = d.v; paint(); }, tpl: d => openTpl(d.id), plan: d => openPlan(d.id),
  take: d => { const t = TPL.find(t => t.id === d.id), id = uid('p'); store.put('plans', id, { name: t.name, at: Date.now(), days: clone(t.days) }); setCfg({ plan: id, pos: 0, ...(t.week > 1 && { goal: t.week }) }); closeAll(); ui.mine = true; go('home'); toast('Plan übernommen und aktiv'); },
  newplan: () => { const id = uid('p'); store.put('plans', id, { name: 'Mein Plan', at: Date.now(), days: [{ name: 'Tag 1', items: [] }] }); if (!plan()) setCfg({ plan: id, pos: 0 }); ui.mine = true; go('plans'); openPlan(id); openDay(id, 0); },
  useplan: d => { setCfg({ plan: d.id, pos: 0 }); redraw(); }, addday: d => { savePlan(d.id, p => p.days.push({ name: `Tag ${p.days.length + 1}`, items: [] })); openDay(d.id, S.plans[d.id].days.length - 1); },
  renameplan: d => sheet('Plan umbenennen', `<form id="pform" data-id="${esc(d.id)}"><label>Name<input id="p-n" name="n" required maxlength="80" value="${esc(S.plans[d.id].name)}"></label><button class="big">Speichern</button></form>`),
  copyplan: d => { const id = uid('p'); store.put('plans', id, { ...clone(S.plans[d.id]), name: S.plans[d.id].name + ' (Kopie)', at: Date.now() }); closeAll(); paint(); toast('Kopie angelegt'); },
  delplan: async d => { if (!await ask('Diesen Plan löschen? Deine Trainings bleiben erhalten.', 'Löschen')) return; store.put('plans', d.id, null); closeAll(); paint(); },
  editday: d => openDay(d.id, +d.d), delday: async d => { if (!await ask('Diesen Trainingstag löschen?', 'Löschen')) return; stack.pop(); savePlan(d.id, p => p.days.splice(+d.d, 1)); drawSheetBack(); }, moveday: d => { savePlan(d.id, p => swap(p.days, +d.d, d.d - 1)); back(); },
  movesheet: d => openMove(d.id, +d.d),
  movenew: d => { const name = S.plans[d.id].days[+d.d].name; moveDay(d.id, +d.d); closeAll(); ui.mine = true; go('plans'); toast(`„${name}“ ist jetzt ein eigener Plan`); },
  moveto: d => { const p = S.plans[d.id].days[+d.d].name, t = S.plans[d.v].name; moveDay(d.id, +d.d, d.v); closeAll(); ui.mine = true; go('plans'); toast(`„${p}“ liegt jetzt in „${t}“`); },
  split: async d => { const p = S.plans[d.id], n = p.days.length; if (!await ask(`„${p.name}“ in ${n} eigene Pläne aufteilen? Der gemeinsame Plan verschwindet dann.`, 'Aufteilen')) return; const next = cfg().plan === d.id ? cfg().pos % n : -1; let active; for (let i = 0; i < n; i++) { const k = moveDay(d.id, 0); if (i === next) active = k; } if (active) setCfg({ plan: active, pos: 0 }); closeAll(); ui.mine = true; go('plans'); toast(`${n} eigene Pläne angelegt`); },
  additems: d => pick(sel => savePlan(d.id, p => p.days[+d.d].items.push(...sel.map(ex => ({ ex, n: 3, r: { w: '8-12', r: '10-15', t: '30', h: '40', c: '600' }[info(ex).t], rest: cfg().rest }))))),
  edititem: d => openItem(d.id, +d.d, +d.k), itemup: d => { stack.pop(); savePlan(d.id, p => swap(p.days[+d.d].items, +d.k, d.k - 1)); drawSheetBack(); }, itemdown: d => { stack.pop(); savePlan(d.id, p => swap(p.days[+d.d].items, +d.k, +d.k + 1)); drawSheetBack(); },
  delitem: d => { stack.pop(); savePlan(d.id, p => p.days[+d.d].items.splice(+d.k, 1)); drawSheetBack(); }, swapitem: d => pick(([ex]) => savePlan(d.id, p => { const i = p.days[+d.d].items[+d.k]; if (info(i.ex).t !== info(ex).t) i.r = ''; i.ex = ex; }), true),
  ex: d => openEx(d.id), star: d => { const f = { ...cfg().fav }; if (f[d.id]) delete f[d.id]; else f[d.id] = 1; setCfg({ fav: f }); drawSheet(); if (!live) relist(); }, newex: () => openCustom(), camera, gallery: () => $('#picfile').click(), nopic: () => { ui.pic = null; $('#pf').innerHTML = '<span>Noch kein Bild</span>'; $('#nopic').hidden = true; }, editex: d => openCustom(d.id),
  delex: async d => { if (!await ask('Diese Übung löschen? Sie verschwindet aus der Liste, alte Trainings behalten sie.', 'Löschen')) return; store.put('custom', d.id, { ...S.custom[d.id], del: true }); closeAll(); paint(); },
  fav: () => { ui.fav = !ui.fav; ui.max = 60; refilter(); }, group: d => { ui.g = ui.g === d.v ? '' : d.v; ui.max = 60; refilter(); }, gear: d => { ui.gear = ui.gear === d.v ? '' : d.v; ui.max = 60; refilter(); }, more: () => { ui.max += 60; relist(); },
  pick: d => { const p = ui.pick; if (p.single) { ui.pick = null; stack.pop(); p.done([d.id]); return drawSheetBack(); } p.sel = p.sel.includes(d.id) ? p.sel.filter(x => x !== d.id) : [...p.sel, d.id]; drawSheet(); },
  picked: () => { const p = ui.pick; ui.pick = null; stack.pop(); p.done(p.sel); drawSheetBack(); },
  addex: () => pick(sel => { act().items.push(...sel.map(ex => newItem({ ex }))); save(); paint(); }), addlive: d => { act().items.push(newItem({ ex: d.id })); save(); live = true; closeAll(); paint(); $('#main').scrollTop = 1e6; },
  addset: d => { const s = act().items[+d.k].sets; s.push({ k: s.at(-1)?.k === 'w' ? 'n' : s.at(-1)?.k || 'n' }); save(); paint(); }, itemmenu: d => liveMenu(+d.k), setmenu: d => setMenu(+d.k, +d.j), plates: d => openPlates(+d.k),
  setkind: d => { const { k, j } = N(d); act().items[k].sets[j].k = d.v; save(); closeAll(); paint(); }, delset: d => { const { k, j } = N(d); act().items[k].sets.splice(j, 1); save(); closeAll(); paint(); },
  check: d => {
    const { k, j } = N(d), a = act(), i = a.items[k], s = i.sets[j], x = info(i.ex);
    if (s.ok) { delete s.ok; save(); return paint(); }
    const g = ghost(i, x, lastItem(i.ex, a.start), j); for (const [f] of FIELDS[x.t]) s[f] ??= g[f] ?? null;
    if (FIELDS[x.t].every(([f]) => s[f] == null) || 'wr'.includes(x.t) && !s.reps) { paint(); toast('Trag zuerst die Wiederholungen ein.'); return $(`#s-${k}-${j}-reps`)?.focus(); }
    s.ok = true; try { audio ??= new AudioContext(); audio.resume(); } catch { /* ohne Ton */ }
    // Im Supersatz erst pausieren, wenn alle Übungen der Runde erledigt sind
    const mates = i.ss ? a.items.filter(o => o.ss === i.ss) : [], round = i.sets.filter(o => o.ok).length, wait = mates.some(o => o !== i && o.sets.length >= round && o.sets.filter(q => q.ok).length < round);
    if (a.items.some(o => o.sets.some(q => !q.ok)) && !wait) startRest(i.rest); else startRest(0);
    save(); paint();
  },
  lup: d => { swap(act().items, +d.k, d.k - 1); save(); closeAll(); paint(); }, ldown: d => { swap(act().items, +d.k, +d.k + 1); save(); closeAll(); paint(); }, ldel: d => { act().items.splice(+d.k, 1); save(); closeAll(); paint(); },
  lswap: d => { stack = []; pick(([ex]) => { const i = act().items[+d.k]; if (info(i.ex).t !== info(ex).t) { i.r = ''; i.sets = i.sets.map(s => ({ k: s.k })); } i.ex = ex; save(); paint(); }, true); },
  warm: d => { const i = act().items[+d.k], x = info(i.ex), n = i.sets.findIndex(s => s.k === 'n'), kg = i.sets[n]?.kg ?? ghost(i, x, lastItem(i.ex, act().start), Math.max(n, 0)).kg; const r = p => kg ? Math.max(x.q === 'bb' ? cfg().bar : 0, Math.round(kg * p / 2.5) * 2.5) : null; i.sets.unshift(...[[.4, 10], [.6, 6], [.8, 3]].map(([p, reps]) => ({ k: 'w', kg: r(p), ...(x.t === 'w' && { reps }) }))); save(); closeAll(); paint(); },
  restadd: d => { const r = act().rest; r.end = Math.max(Date.now(), r.end) + d.v * 1000; r.sec = Math.max(r.sec, (r.end - Date.now()) / 1000); save(); tick(); }, skip: () => { delete act().rest; save(); tick(); }, finish,
  discard: async () => { if (await ask(act().edit ? 'Änderungen verwerfen?' : 'Dieses Training wirklich verwerfen?', 'Verwerfen')) { store.put('active', 'main', null); go('home'); } },
  month: d => { const [y, m] = ui.month.split('-').map(Number); ui.month = ymd(new Date(y, m - 1 + +d.v, 1)).slice(0, 7); paint(); }, workout: d => openWorkout(d.id), watched: d => openWatched(d.id), hidewatched: d => { store.put('watch', d.id, { ...S.watch[d.id], hide: true }); closeAll(); paint(); toast('Ausgeblendet'); }, span: d => { ui.span = +d.v; paint(); },
  again: d => { const w = S.workouts[d.id]; begin(w.name, w.items.map(i => ({ ex: i.ex, r: i.r, rest: i.rest, ss: i.ss, n: i.sets.filter(s => s.k !== 'w').length }))); },
  editw: async d => { if (act()) return toast('Beende zuerst das laufende Training.'); store.put('active', 'main', { ...clone(S.workouts[d.id]), edit: d.id }); live = true; closeAll(); paint(); },
  toplan: d => { const w = S.workouts[d.id], id = uid('p'); store.put('plans', id, { name: w.name, at: Date.now(), days: [{ name: w.name, items: w.items.map(i => ({ ex: i.ex, n: i.sets.filter(s => s.k !== 'w').length || 1, r: i.r || '', rest: i.rest ?? cfg().rest, ...(i.ss && { ss: i.ss }) })) }] }); closeAll(); ui.mine = true; go('plans'); openPlan(id); },
  delw: async d => { if (await ask('Dieses Training löschen?', 'Löschen')) { store.put('workouts', d.id, null); closeAll(); paint(); } },
  late: () => { if (act()) return toast('Beende zuerst das laufende Training.'); sheet('Training nachtragen', `<form id="lform"><label>Name<input id="l-n" name="n" required maxlength="80" value="Training"></label><div class="two"><label>Datum<input id="l-d" type="date" name="d" required max="${ymd()}" value="${ymd()}"></label><label>Beginn<input id="l-t" type="time" name="t" required value="18:00"></label></div><label>Dauer in Minuten<input id="l-m" name="m" inputmode="numeric" required value="60"></label><button class="big">Sätze eintragen</button></form>`); },
  body: d => openBody(d.id && Object.keys(S.body).find(k => S.body[k].date === d.id)), delbody: d => { store.put('body', d.id, null); closeAll(); paint(); },
  export: d => exportData(d.v), import: () => $('#file').click(), gdfile: () => $('#gdfile').click(), gdgo: gdImport, gdmode: d => { ui.gd.own = !!d.v; ui.gd.list = d.v ? ui.gd.all : ui.gd.fresh; drawSheet(); },
  gymday: () => sheet('Aus Gym Day holen', '<p>Exportiere deine Daten in Gym Day und wähle die Datei hier aus. Beides geht:</p><dl class="g"><dt>Sicherung (ZIP)</dt><dd>Enthält auch Uhrzeit, Dauer, deine Pläne, Übungen mit Fotos und Notizen. Nimm diese, wenn du die Wahl hast.</dd><dt>CSV-Export</dt><dd>Enthält Datum, Übung, Gewicht und Wiederholungen.</dd></dl><p style="margin-top:14px">Vor dem Übernehmen siehst du alles im Überblick und kannst wählen, ob deine Übungen aus Gym Day übernommen oder den vorhandenen zugeordnet werden.</p><input id="gdfile" type="file" data-c="gdfile" hidden>', '<button class="big" data-a="gdfile">Datei auswählen</button>'),
  gdmap: d => { const m = ui.gd.map[+d.k]; pick(([id]) => { m.id = id; m.sure = true; }, true); }, demo: () => { demo(); redraw(); toast('Beispieldaten geladen'); },
  undemo: () => { for (const t of ['workouts', 'body', 'plans']) for (const k of Object.keys(S[t])) if (k.startsWith('demo')) store.put(t, k, null); if (!plan()) setCfg({ plan: '', pos: 0 }); redraw(); toast('Beispieldaten entfernt'); },
};
function refilter() { if (stack.length) drawSheet(); else { const y = [...document.querySelectorAll('#main .chips')].map(c => c.scrollLeft); paint(); document.querySelectorAll('#main .chips').forEach((c, i) => c.scrollLeft = y[i]); } }
const fail = e => { console.error(e); toast(e?.message || 'Das hat nicht geklappt.'); };
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) try { Promise.resolve(A[b.dataset.a](b.dataset)).catch(fail); } catch (x) { fail(x); } });

// Eingaben: während des Tippens nur merken, nicht neu zeichnen
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.c === 'q') { ui.q = t.value; ui.max = 60; relist(); }
  else if (d.c === 'set') { act().items[+d.k].sets[+d.j][d.f] = num(t.value); save(); }
  else if (d.c === 'wnote') { act().note = t.value; save(); }
  else if (d.c === 'inote') { act().items[+d.k].note = t.value; save(); }
  else if (d.c === 'pkg') { ui.kg = Math.min(num(t.value) || 0, 700); $('#pout').innerHTML = plateOut(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.c === 'inote') paint();
  else if (d.c === 'xnote') { store.put('settings', 'notes', { ...S.settings.notes, [d.id]: t.value.trim() }); if (live) paint(); }
  else if (d.c === 'irest') { act().items[+d.k].rest = Math.round(num(t.value) ?? cfg().rest); save(); }
  else if (d.c === 'iss') { if (t.value) act().items[+d.k].ss = t.value; else delete act().items[+d.k].ss; save(); paint(); }
  else if (d.c === 'pbar') { setCfg({ bar: num(t.value) ?? 20 }); $('#pout').innerHTML = plateOut(); }
  else if (d.c === 'cfg') { setCfg({ [d.f]: t.type === 'checkbox' ? t.checked : d.f === 'notify' || d.f === 'watch' ? t.value : d.f === 'goal' ? Math.min(14, Math.max(1, Math.round(num(t.value) || 3))) : num(t.value) ?? { rest: 90, bar: 20 }[d.f] }); paint(); }
  else if (d.c === 'dayname') savePlan(d.id, p => { p.days[+d.d].name = t.value.trim() || `Tag ${+d.d + 1}`; }, true);
  else if (d.c === 'item') savePlan(d.id, p => { const i = p.days[+d.d].items[+d.k], v = t.value.trim(); if (d.f === 'n') i.n = Math.min(30, Math.max(1, Math.round(num(v) || 3))); else if (d.f === 'rest') i.rest = Math.round(num(v) ?? 90); else if (d.f === 'ss') { if (v) i.ss = v; else delete i.ss; } else { const x = info(i.ex).t; if (x === 'c') i.r = num(v) ? String(Math.round(num(v) * 60)) : ''; else { const m = v.replace(/\s|bis/g, x => x === 'bis' ? '-' : '').replace('–', '-').match(/^\d{1,4}(-\d{1,4})?$/); i.r = m ? m[0] : i.r; } } }, true);
  else if (d.c === 'pic' && t.files[0]) { const f = t.files[0]; t.value = ''; createImageBitmap(f, { imageOrientation: 'from-image' }).then(usePic).catch(() => toast('Dieses Bild kann ich nicht lesen.')); }
  else if (d.c === 'file' && t.files[0]) importData(t.files[0]).catch(fail);
  else if (d.c === 'gdfile' && t.files[0]) { openGymDay(t.files[0]).catch(fail); t.value = ''; }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f)), id = f.dataset.id;
  if (f.id === 'cform') { const k = id || uid('c'), go = $('.big', f); let img = S.custom[k]?.img; go.disabled = true; try { img = ui.pic === undefined ? img : ui.pic && await storePic(ui.pic); } catch (x) { go.disabled = false; return fail(x); } if (!f.isConnected) return; ui.pic = undefined; const was = clone(S.custom[k] || {}); delete was.img; store.put('custom', k, { ...was, n: v.n.trim() || 'Übung', m: was.m?.[0] === v.m ? was.m : [v.m], q: v.q, t: v.t, ...(img && { img }) }); if (id) stack.pop(); stack.pop(); if (ui.pick && !id) { if (ui.pick.single) return A.pick({ id: k }); ui.pick.sel.push(k); } paint(); drawSheetBack(); toast('Übung gespeichert'); }
  if (f.id === 'pform') { stack.pop(); savePlan(id, p => { p.name = v.n.trim() || p.name; }); drawSheetBack(); }
  if (f.id === 'bform') { const b = { date: v.date }; for (const k in BODY) if (num(v[k])) b[k] = num(v[k]); if (Object.keys(b).length < 2) return toast('Trag mindestens einen Wert ein.'); const k = Object.keys(S.body).find(k => S.body[k].date === v.date && k !== id); if (k) Object.assign(b, { ...S.body[k], ...b }); if (id && id !== (k || id)) store.put('body', id, null); store.put('body', k || id || v.date, b); closeAll(); paint(); }
  if (f.id === 'lform') { const s = +new Date(`${v.d}T${v.t}`), id = uid('w'); store.put('active', 'main', { name: v.n.trim() || 'Training', start: s, end: s + Math.min(num(v.m) || 60, 1440) * 6e4, items: [], edit: id }); live = true; closeAll(); paint(); }
});
document.addEventListener('toggle', async e => {
  const id = e.target.dataset?.en; if (!id || !e.target.open) return;
  try { EN ??= await (await fetch('english.json')).json(); $('ol', e.target).innerHTML = EN[id].map(s => `<li>${esc(s)}</li>`).join(''); } catch { toast('Anleitung konnte nicht geladen werden.'); }
}, true);
document.addEventListener('focusin', e => { if (e.target.dataset?.c === 'set') e.target.select(); });
$('#sheet').addEventListener('cancel', e => { e.preventDefault(); back(); });
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeAll(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(); tick(); } });
setInterval(tick, 500);
// Fehlt ein Foto, erscheint das Symbol
document.addEventListener('error', e => { if (e.target.matches?.('img.th')) e.target.outerHTML = `<span class="th">${ic('home')}</span>`; else if (e.target.matches?.('img.pic')) e.target.remove(); }, true);

// Neue Werte der Uhr nur in ihrem Bereich zeichnen, damit beim Scrollen nichts springt
const drawWatch = () => { const e = $('#watch'); if (e) e.innerHTML = watchBox(); };
store.onwatch = drawWatch;
let late = false;
const typing = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName);
store.onchange = () => { if (typing() || $('#ask').open) late = true; else redraw(); };
document.addEventListener('focusout', () => setTimeout(() => { if (late && !typing()) { late = false; redraw(); } }, 50));
window.trainingsbuchHass = h => { if (h && EX.length && (h.themes?.darkMode !== dark || host.narrow !== narrow)) paint(); };

(async () => {
  try {
    [EX, TPL, GUIDE] = await Promise.all(['exercises', 'plans', 'guides'].map(async f => { const r = await fetch(f + '.json'); if (!r.ok) throw new Error(f); return r.json(); }));
    for (const x of EX) BY[x.id] = x;
    await store.start(); paint(); if (host?.hass) loadWatches().then(drawWatch).catch(e => console.warn('Trainingsbuch: Uhr', e));
  } catch (e) { console.error(e); $('#main').innerHTML = '<p class="empty">Die Übungen konnten nicht geladen werden. Bitte die Seite neu laden.</p>'; }
})();
