/* Chad Training – Prototyp 0.2 (Phase 6, Stufe 1)
 * Liest data/cockpit.json (Plan) und data/app.json (Verlauf) aus dem privaten
 * Daten-Repo und schreibt Einheiten und Check-ins nach inbox/app/.
 * Format: docs/app-format.md im Daten-Repo. Kennzahlen rechnet das Repo, nicht die App.
 * Gestaltungsregel: ein Thema je Bildschirm, Symbole statt Text, Details hinter einem Tipp.
 */
'use strict';

const APP_VERSION = '0.2.0';
const DEFAULT_REPO = 'WaystoneCoder/chad-data';
const LS = { cfg: 'chad.cfg', cockpit: 'chad.cockpit', appdata: 'chad.appdata', active: 'chad.active', outbox: 'chad.outbox', sessions: 'chad.sessions', err: 'chad.syncerr' };
const RIR_OPTIONS = ['0', '0–1', '1', '1–2', '2', '2–3', '3', '3–4', '4', '5'];
const PAIN_FIELDS = [['knee_right', 'Knie rechts'], ['shoulder_right', 'Schulter rechts']];
const SPORT = { strength: ['dumbbell', 'Kraft'], run: ['run', 'Lauf'], ride: ['bike', 'Rad'], other: ['pulse', 'Aktivität'] };
const NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  home: ['M3 11l9-8 9 8', 'M5 10v10h5v-6h4v6h5V10'],
  calendar: ['M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M8 3v4M16 3v4M4 10h16'],
  chart: ['M4 20h16', 'M5 15l4-5 4 3 6-8'],
  sliders: ['M4 7h9M19 7h1M4 17h1M11 17h9', 'M13 7a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M5 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  plus: ['M12 5v14M5 12h14'],
  minus: ['M5 12h14'],
  left: ['M15 5l-7 7 7 7'],
  right: ['M9 5l7 7-7 7'],
  down: ['M5 9l7 7 7-7'],
  x: ['M6 6l12 12M18 6L6 18'],
  swap: ['M4 8h14l-3-3', 'M20 16H6l3 3'],
  note: ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'],
  history: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5', 'M12 8v4l3 2'],
  info: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 11v5', 'M12 7.6v.4'],
  play: ['M8 5l11 7-11 7z'],
  flag: ['M5 21V4h12l-2.5 4L17 12H5'],
  cloud: ['M7 18h10a4 4 0 0 0 .6-7.9A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z'],
  refresh: ['M20 11a8 8 0 0 0-14.5-4M4 4v4h4', 'M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4'],
  dumbbell: ['M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12'],
  run: ['M13 4a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0', 'M6 20l4-4-2-4 5-3 3 4h3', 'M11 16l4 1v4'],
  bike: ['M3 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', 'M14 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', 'M6.5 17l4-8h5l2 8', 'M10.5 9l3 8M14 6h3'],
  pulse: ['M3 12h4l3-7 4 14 3-7h4'],
  heart: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
  trash: ['M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'],
};

// ---------- Speicher ----------
const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { toast('Speichern auf dem Gerät fehlgeschlagen'); return false; } },
  del(key) { try { localStorage.removeItem(key); } catch (e) { /* egal */ } },
};

let cfg = store.get(LS.cfg, null);
let cockpit = store.get(LS.cockpit, null);     // { data, fetchedAt }
let appdata = store.get(LS.appdata, null);     // data/app.json
let active = store.get(LS.active, null);       // laufende Einheit
if (active) { active.warmup = active.warmup || []; active.cooldown = active.cooldown || []; active.hints = active.hints || []; (active.exercises || []).forEach(e => { e.planLast = e.planLast || e.last || []; e.alt = e.alt || []; e.planned = e.planned || { sets: '', load: '', rir: '' }; }); }   // Stand aus 0.1 weiterführen
let view = 'home';
let calYM = null, exName = null, exQuery = '';
let dateIndex = null;

// ---------- kleine Helfer ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(3)) {
    if (kid == null || kid === false || kid === '') continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
function svg(tag, attrs, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v != null) el.setAttribute(k, v);
  for (const kid of kids.flat()) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
function icon(name, cls) { return svg('svg', { viewBox: '0 0 24 24', class: 'ic' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, (ICONS[name] || []).map(d => svg('path', { d }))); }
function iconBtn(name, label, onclick, cls, extra) { return h('button', Object.assign({ class: 'ib' + (cls ? ' ' + cls : ''), 'aria-label': label, title: label, onclick }, extra || {}), icon(name)); }

function today() { return new Date().toLocaleDateString('sv-SE'); }
function isoLocal(d) {
  const off = -d.getTimezoneOffset(), sign = off >= 0 ? '+' : '-', p = n => String(Math.floor(Math.abs(n))).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + sign + p(off / 60) + ':' + p(off % 60);
}
function deNum(x) { return x == null ? '' : String(x).replace('.', ','); }
function toNum(s) { const t = String(s == null ? '' : s).trim().replace(',', '.'); return (t === '' || isNaN(Number(t))) ? null : Number(t); }
function shortDate(iso) { return iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.'; }
function parseLoad(s) { const m = String(s || '').match(/(\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : null; }
function parseReps(s) { const m = String(s || '').match(/[×x]\s*(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? { lo: +m[1], hi: +(m[2] || m[1]) } : null; }
function parseRir(s) { const m = String(s || '').match(/(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? { lo: +m[1], hi: +(m[2] || m[1]) } : null; }
function parseWarm(s) { const out = [], re = /(\d+(?:,\d+)?)\s*[×x]\s*(\d+)/g; let m; while ((m = re.exec(String(s || '')))) out.push({ w: parseFloat(m[1].replace(',', '.')), r: +m[2] }); return out; }
function rirLabel(lo, hi) { return lo == null ? '' : (lo === hi ? String(lo) : lo + '–' + hi); }
function slug(s) { return String(s || 'einheit').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'einheit'; }
function rand4() { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; for (const b of crypto.getRandomValues(new Uint8Array(4))) s += a[b % a.length]; return s; }
function b64(text) { const bytes = new TextEncoder().encode(text); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
/* [[kg, wdh, rir, 'w'|'a'], …] -> '70 × 10/8 @ 1,5/1,5 · 60 × 8 @ 2' (nur Arbeitssätze) */
function setsText(sets) {
  const groups = [];
  for (const s of sets) { if (s[3] !== 'w') continue; const g = groups[groups.length - 1]; if (g && g.w === s[0]) g.sets.push(s); else groups.push({ w: s[0], sets: [s] }); }
  return groups.map(g => deNum(g.w) + ' × ' + g.sets.map(s => s[1]).join('/') + (g.sets.some(s => s[2] != null) ? ' @ ' + g.sets.map(s => s[2] == null ? '–' : deNum(s[2])).join('/') : '')).join(' · ');
}

let toastTimer = null;
function toast(msg) { const el = document.getElementById('toast'); if (!el) return; el.textContent = msg; el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2800); }
function sheet(title, ...body) {
  const el = document.getElementById('sheet');
  el.replaceChildren(h('div', { class: 'backdrop', onclick: closeSheet }),
    h('div', { class: 'panel', role: 'dialog', 'aria-label': title }, h('div', { class: 'row spread' }, h('h2', {}, title), iconBtn('x', 'Schließen', closeSheet, 'bare')), body));
  el.hidden = false;
}
function closeSheet() { const el = document.getElementById('sheet'); el.hidden = true; el.replaceChildren(); }

// ---------- GitHub ----------
async function gh(path, opts) {
  opts = opts || {};
  const headers = { 'Authorization': 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', 'Accept': opts.accept || 'application/vnd.github+json' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  return fetch('https://api.github.com/repos/' + cfg.repo + path, { method: opts.method || 'GET', headers, body: opts.body, cache: 'no-store' });
}
function httpMessage(res) {
  if (res.status === 401) return 'Token ungültig oder abgelaufen (401)';
  if (res.status === 403) return 'Zugriff verweigert (403): Token braucht „Contents: Read and write“';
  if (res.status === 404) return 'Nicht gefunden (404): Repo-Name und Token prüfen';
  return 'GitHub antwortet mit ' + res.status;
}
function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }
async function getJson(path) {
  const res = await gh('/contents/' + encPath(path), { accept: 'application/vnd.github.raw+json' });
  if (!res.ok) { const e = new Error(httpMessage(res)); e.status = res.status; throw e; }
  return res.json();
}
async function fetchData() {
  cockpit = { data: await getJson('data/cockpit.json'), fetchedAt: new Date().toISOString() };
  store.set(LS.cockpit, cockpit);
  try { appdata = await getJson('data/app.json'); store.set(LS.appdata, appdata); dateIndex = null; }
  catch (e) { if (e.status !== 404) throw e; }      // Verlauf fehlt noch: App läuft ohne
}
async function putFile(path, text) {
  const body = { message: 'App: ' + path.split('/').pop(), content: b64(text) };
  let res = await gh('/contents/' + encPath(path), { method: 'PUT', body: JSON.stringify(body) });
  if (res.status === 422 || res.status === 409) {
    const cur = await gh('/contents/' + encPath(path));
    if (cur.ok) { body.sha = (await cur.json()).sha; res = await gh('/contents/' + encPath(path), { method: 'PUT', body: JSON.stringify(body) }); }
  }
  if (!res.ok) throw new Error(httpMessage(res));
}

// ---------- Warteschlange ----------
function outbox() { return store.get(LS.outbox, []); }
function queue(path, obj) {
  const items = outbox().filter(x => x.path !== path);
  items.push({ path, text: JSON.stringify(obj, null, 1) + '\n', queuedAt: new Date().toISOString() });
  store.set(LS.outbox, items);
}
let flushing = false;
async function flush(manual) {
  if (flushing || !cfg) return;
  let items = outbox();
  if (!items.length) return;
  flushing = true;
  let sent = 0;
  try {
    while (items.length) {
      const path = items[0].path;
      await putFile(path, items[0].text);
      items = outbox().filter(x => x.path !== path);
      store.set(LS.outbox, items);
      sent++;
    }
    store.del(LS.err);
  } catch (e) {
    const offline = e instanceof TypeError;
    store.set(LS.err, offline ? 'Kein Netz. Die Übertragung läuft später von selbst.' : e.message);
    if (manual) toast(offline ? 'Kein Netz, wartet weiter' : e.message);
  } finally { flushing = false; }
  if (sent) toast('Übertragen');
  if (view === 'home' || view === 'settings') render();
}

// ---------- Verlauf (Repo + noch nicht importierte Einheiten vom Gerät) ----------
function localSessions() { return store.get(LS.sessions, []); }
function localSets(e) { return e.sets.map(s => [s.weight_kg || 0, s.reps, s.rir_min == null ? null : (s.rir_min + s.rir_max) / 2, s.set_type === 'warmup' ? 'a' : 'w']); }
function exHistory(name) {
  const repo = (appdata && appdata.exercises && appdata.exercises[name] && appdata.exercises[name].s) || [];
  const have = new Set(repo.map(s => s.d)), out = repo.slice();
  for (const ses of localSessions()) for (const e of ses.exercises) if (e.exercise === name && !have.has(ses.date)) { out.push({ d: ses.date, sets: localSets(e), local: true }); have.add(ses.date); }
  return out.sort((a, b) => a.d < b.d ? -1 : 1);
}
function exNames() {
  const names = new Set(Object.keys((appdata && appdata.exercises) || {}));
  for (const ses of localSessions()) for (const e of ses.exercises) names.add(e.exercise);
  return [...names];
}
function exercisesOn(date) {
  if (!dateIndex) {
    dateIndex = {};
    for (const name of exNames()) for (const s of exHistory(name)) (dateIndex[s.d] = dateIndex[s.d] || []).push({ name, sets: s.sets });
  }
  return dateIndex[date] || [];
}
function dayEntries(date) {
  const repo = ((appdata && appdata.days && appdata.days[date]) || []).slice();
  if (!repo.some(x => x.s === 'strength')) for (const ses of localSessions()) if (ses.date === date) repo.push({ s: 'strength', t: ses.title, m: ses.duration_min, r: ses.srpe, local: true });
  return repo;
}
/* Ausweichübung aus dem Plan ("Iso-Lateral Shoulder Press 30 kg/Seite") auf den Namen im Katalog zurückführen */
function resolveName(raw) {
  const known = new Set(exNames().concat(((appdata && appdata.catalog) || []).map(c => c.n)));
  if (known.has(raw)) return { name: raw, load: null };
  const low = String(raw).toLowerCase(); let best = '';
  for (const k of known) if (low.startsWith(k.toLowerCase()) && k.length > best.length) best = k;
  return best ? { name: best, load: parseLoad(String(raw).slice(best.length)) } : { name: raw, load: null };
}
function lastSession(name) { const hst = exHistory(name); return hst.length ? hst[hst.length - 1] : null; }

// ---------- Einheit ----------
function planStrength() { return (cockpit && cockpit.data && cockpit.data['cockpit/session'] && cockpit.data['cockpit/session'].strength) || null; }
function planCardio() { return (cockpit && cockpit.data && cockpit.data['cockpit/session'] && cockpit.data['cockpit/session'].cardio) || null; }

function workSet(w, rir) { return { set_type: 'work', weight_kg: w, reps: null, rir_min: rir ? rir.lo : null, rir_max: rir ? rir.hi : null, note: '', done: false }; }
function exerciseFromPlan(e) {
  const load = parseLoad(e.load), rir = parseRir(e.rir), reps = parseReps(e.sets);
  const sets = parseWarm(e.warm).map(w => ({ set_type: 'warmup', weight_kg: w.w, reps: w.r, done: false }));
  for (let i = 0; i < (e.nsets || 3); i++) sets.push(workSet(load, rir));
  return { exercise: e.n, planned: { sets: e.sets || '', load: e.load || '', rir: e.rir || '' }, repsHint: reps ? (reps.lo === reps.hi ? String(reps.lo) : reps.lo + '–' + reps.hi) : '',
           opt: !!e.opt, group: e.g || '', restSec: e.restSec || 0, cue: e.cue || '', warmText: e.warm || '', planLast: e.last || [], alt: e.alt || [],
           swapped_from: null, swap_reason: null, note: '', sets };
}
function exerciseFromHistory(name) {
  const last = lastSession(name), work = last ? last.sets.filter(s => s[3] === 'w') : [];
  const n = work.length ? Math.min(work.length, 6) : 3, w = work.length ? work[0][0] : null;
  const sets = []; for (let i = 0; i < n; i++) sets.push(workSet(w, null));
  return { exercise: name, planned: { sets: '', load: '', rir: '' }, repsHint: work.length ? String(work[0][1]) : '', opt: false, group: '', restSec: 120, cue: '', warmText: '', planLast: [], alt: [],
           swapped_from: null, swap_reason: null, note: '', sets };
}
function startSession(plan) {
  const now = new Date(), title = plan ? plan.title : 'Freie Einheit';
  active = {
    id: today() + '-' + slug(title) + '-' + rand4(), date: today(), title, free: !plan, plan: plan ? { title: plan.title, date: plan.date || null } : null,
    started_at: isoLocal(now), startedMs: now.getTime(), step: 0,
    intro: (plan && plan.intro) || '', hints: (plan && plan.hints) || [], checkpoint: (plan && plan.checkpoint) || '',
    warmup: ((plan && plan.warmup) || []).map(t => ({ t, on: false })), cooldown: (plan && plan.cooldown) || [],
    exercises: ((plan && plan.ex) || []).map(exerciseFromPlan),
  };
  saveActive(); view = 'session'; render(); keepAwake();
}
function saveActive() { store.set(LS.active, active); }
function exportSession(extra) {
  return {
    schema: 'chad.session/1', id: active.id, date: active.date, sport: 'strength', title: extra.title || active.title, plan: active.plan,
    started_at: active.started_at, ended_at: isoLocal(new Date()), duration_min: extra.duration_min, srpe: extra.srpe, note: extra.note, pain: extra.pain,
    exercises: active.exercises.filter(e => e.sets.some(s => s.done)).map(e => ({
      exercise: e.exercise, planned: e.planned, swapped_from: e.swapped_from, swap_reason: e.swap_reason, note: e.note,
      sets: e.sets.filter(s => s.done).map(s => s.set_type === 'warmup'
        ? { set_type: 'warmup', weight_kg: s.weight_kg || 0, reps: s.reps, done: true }
        : { set_type: 'work', weight_kg: s.weight_kg || 0, reps: s.reps, rir_min: s.rir_min, rir_max: s.rir_max, note: s.note || '', done: true }),
    })),
    app: { version: APP_VERSION },
  };
}

// ---------- Pausen-Timer und Bildschirm ----------
let timer = null, timerInt = null;
function startTimer(sec) { if (!sec) return; timer = { end: Date.now() + sec * 1000, total: sec, buzzed: false }; clearInterval(timerInt); timerInt = setInterval(drawTimer, 500); drawTimer(); }
function stopTimer() { timer = null; clearInterval(timerInt); const el = document.getElementById('timer'); if (el) el.hidden = true; }
function fmt(sec) { const s = Math.max(0, Math.round(sec)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawTimer() {
  const el = document.getElementById('timer');
  if (!el || !timer || view !== 'session') { if (el) el.hidden = true; return; }
  const left = (timer.end - Date.now()) / 1000, bar = h('div', { class: 'fill' });
  bar.style.width = Math.max(0, Math.min(100, left / timer.total * 100)) + '%';
  el.hidden = false; el.className = left <= 0 ? 'over' : '';
  el.replaceChildren(bar, h('span', { class: 'clock' }, left <= 0 ? '+' + fmt(-left) : fmt(left)), iconBtn('x', 'Pause beenden', stopTimer, 'bare'));
  if (left <= 0 && !timer.buzzed) { timer.buzzed = true; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
}
let wake = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && view === 'session' && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); }
  catch (e) { /* nicht erlaubt: egal */ }
}

// ---------- Rahmen ----------
const TABS = [['home', 'home', 'Heute'], ['calendar', 'calendar', 'Kalender'], ['exercises', 'chart', 'Verlauf'], ['settings', 'sliders', 'Einstellungen']];
function tabbar() {
  const cur = view === 'exercise' ? 'exercises' : view;
  return h('nav', { class: 'tabbar', 'aria-label': 'Bereiche' }, TABS.map(([v, ic, label]) =>
    h('button', { class: 'tab' + (cur === v ? ' on' : ''), 'aria-label': label, 'aria-current': cur === v ? 'page' : null, onclick: () => { view = v; render(); window.scrollTo(0, 0); } }, icon(ic))));
}
function render() {
  const root = document.getElementById('app'), foot = document.getElementById('foot');
  closeSheet();
  if (!cfg) { foot.replaceChildren(); document.body.dataset.view = 'connect'; return root.replaceChildren(viewConnect()); }
  if ((view === 'session' || view === 'finish') && !active) view = 'home';
  if (view === 'exercise' && !exName) view = 'exercises';
  if (view !== 'session') { stopTimer(); if (wake) { wake.release().catch(() => {}); wake = null; } }
  const views = { home: viewHome, session: viewSession, finish: viewFinish, checkin: viewCheckin, calendar: viewCalendar, exercises: viewExercises, exercise: viewExercise, settings: viewSettings, connect: viewConnect };
  root.replaceChildren((views[view] || viewHome)());
  if (view === 'session') foot.replaceChildren(sessionNav());
  else if (['finish', 'checkin', 'connect'].includes(view)) foot.replaceChildren();
  else foot.replaceChildren(tabbar());
  document.body.dataset.view = view;
}

// ---------- Verbindung ----------
function viewConnect() {
  const repo = h('input', { id: 'repo', value: (cfg && cfg.repo) || DEFAULT_REPO, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Daten-Repo' });
  const token = h('input', { id: 'token', type: 'password', value: (cfg && cfg.token) || '', autocomplete: 'off', placeholder: 'Token', 'aria-label': 'Zugriffstoken' });
  const msg = h('p', { class: 'err' });
  const go = h('button', { class: 'primary', onclick: async () => {
    const r = repo.value.trim(), t = token.value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)) { msg.textContent = 'Repo als Konto/Name angeben.'; return; }
    if (!t) { msg.textContent = 'Token fehlt.'; return; }
    const before = cfg; cfg = { repo: r, token: t };
    go.disabled = true; msg.className = 'muted'; msg.textContent = 'Prüfe …';
    try { await fetchData(); store.set(LS.cfg, cfg); view = 'home'; render(); flush(); }
    catch (e) { cfg = before; go.disabled = false; msg.className = 'err'; msg.textContent = e instanceof TypeError ? 'Keine Verbindung zu GitHub.' : e.message; }
  } }, 'Verbinden');
  return h('div', { class: 'page narrow' },
    cfg ? h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { view = 'settings'; render(); }, 'bare')) : null,
    h('h1', {}, 'Verbinden'),
    h('label', { for: 'repo' }, 'Daten-Repo'), repo,
    h('label', { for: 'token' }, 'Token'), token,
    h('p', {}, h('button', { class: 'link', onclick: () => sheet('Token erzeugen', h('ol', { class: 'plain' },
      h('li', {}, 'Auf GitHub im Konto des Daten-Repos anmelden.'),
      h('li', {}, 'Settings → Developer settings → Personal access tokens → Fine-grained tokens.'),
      h('li', {}, 'Nur das Daten-Repo auswählen.'),
      h('li', {}, 'Permissions → Contents: „Read and write“.'),
      h('li', {}, 'Ablaufdatum setzen, erzeugen, hier einfügen.')),
      h('p', { class: 'small muted' }, 'Der Token bleibt auf diesem Gerät.')) }, 'Woher bekomme ich den Token?')),
    msg, go);
}

// ---------- Heute ----------
function syncDot() {
  const n = outbox().length;
  return h('button', { class: 'ib bare sync' + (n ? ' warn' : ''), 'aria-label': n ? n + ' warten auf Übertragung' : 'Alles übertragen', onclick: () => { if (n) flush(true); else toast('Alles übertragen'); } }, icon('cloud'), n ? h('span', { class: 'badge' }, String(n)) : null);
}
function hintsSheet(src) {
  sheet('Hinweise', src.intro ? h('p', {}, src.intro) : null, (src.hints || []).map(x => h('p', {}, h('strong', {}, (x.l || '') + ': '), x.t || '')), src.checkpoint ? h('p', { class: 'muted' }, src.checkpoint) : null);
}
function viewHome() {
  const plan = planStrength(), cardio = planCardio(), meta = cockpit && cockpit.data && cockpit.data['cockpit/meta'];
  const kids = [h('div', { class: 'row spread' },
    h('div', {}, h('div', { class: 'kicker' }, new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })),
      meta && meta.block ? h('div', { class: 'small muted' }, meta.block.name + ' · W' + meta.block.week + '/' + meta.block.weeks) : null), syncDot())];
  if (active) {
    const done = active.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
    kids.push(h('button', { class: 'hero', onclick: () => { view = 'session'; render(); keepAwake(); } }, h('div', { class: 'kicker' }, 'Läuft · ' + done + ' Sätze'), h('div', { class: 'big' }, active.title), h('span', { class: 'go' }, icon('play'))));
  } else if (plan) {
    kids.push(h('button', { class: 'hero', onclick: () => startSession(plan) },
      h('div', { class: 'kicker' }, [(plan.when || '').replace(/^([A-Za-zäöü]{2})[a-zäöü]*,?\s*/, '$1 ').replace(/\.\d{4}$/, '.'), (plan.ex || []).length + ' Übungen', plan.done ? 'geloggt' : ''].filter(Boolean).join(' · ')),
      h('div', { class: 'big' }, plan.title), h('span', { class: 'go' }, icon('play'))));
    if (plan.intro || (plan.hints || []).length) kids.push(h('button', { class: 'link', onclick: () => hintsSheet(plan) }, icon('info'), ' Hinweise'));
  } else {
    kids.push(h('div', { class: 'hero flat' }, h('div', { class: 'kicker' }, 'Kraft'), h('div', { class: 'big' }, 'Nichts geplant')));
  }
  if (cardio && cardio.title) {
    const c = SPORT[cardio.sport] || SPORT.other, t = (cardio.targets || [])[0];
    kids.push(h('button', { class: 'tile wide', onclick: () => sheet(cardio.title, cardio.text ? h('p', {}, cardio.text) : null,
        (cardio.targets || []).map(x => h('p', { class: 'target' }, x.l + ' ' + deNum(x.lo) + '–' + deNum(x.hi) + ' ' + (x.unit || '') + (x.max != null ? ' · max. ' + deNum(x.max) : ''))),
        (cardio.notes || []).map(n => h('p', { class: 'small muted' }, typeof n === 'string' ? n : [n.l, n.t].filter(Boolean).join(': ')))) },
      icon(c[0]), h('div', { class: 'grow' }, h('div', {}, cardio.title), h('div', { class: 'small muted' }, [cardio.when, t ? deNum(t.lo) + '–' + deNum(t.hi) + ' ' + (t.unit || '') : ''].filter(Boolean).join(' · ')))));
  }
  kids.push(h('div', { class: 'tiles' },
    h('button', { class: 'tile', 'aria-label': 'Check-in', onclick: () => { view = 'checkin'; render(); } }, icon('heart'), h('span', {}, 'Check-in')),
    active ? null : h('button', { class: 'tile', 'aria-label': 'Freie Einheit', onclick: () => startSession(null) }, icon('plus'), h('span', {}, 'Frei'))));
  return h('div', { class: 'page' }, kids);
}

// ---------- Einheit: ein Schritt je Bildschirm ----------
function steps() { return (active.warmup.length ? [{ type: 'warmup' }] : []).concat(active.exercises.map(e => ({ type: 'ex', e }))); }
function stepDone(st) { return st.type === 'warmup' ? active.warmup.every(w => w.on) : st.e.sets.some(s => s.done) && st.e.sets.filter(s => s.set_type === 'work').every(s => s.done); }
function go(i) { const n = steps().length; active.step = Math.max(0, Math.min(n - 1, i)); saveActive(); render(); window.scrollTo(0, 0); }

let clockInt = null;
function viewSession() {
  const all = steps();
  if (active.step == null || active.step >= all.length) active.step = Math.max(0, all.length - 1);
  const st = all[active.step];
  const clock = h('span', { class: 'clock small' }), tick = () => { clock.textContent = Math.floor((Date.now() - active.startedMs) / 60000) + '′'; };
  clearInterval(clockInt); clockInt = setInterval(tick, 15000); tick();
  return h('div', { class: 'page' },
    h('div', { class: 'row spread' }, iconBtn('down', 'Zur Übersicht', () => { view = 'home'; render(); }, 'bare'),
      h('div', { class: 'dots' }, all.map((s, i) => h('button', { class: 'dot' + (i === active.step ? ' cur' : '') + (stepDone(s) ? ' done' : ''), 'aria-label': 'Schritt ' + (i + 1), onclick: () => go(i) }))), clock),
    !st ? h('div', { class: 'empty' }, h('p', { class: 'muted' }, 'Noch keine Übung'), h('button', { class: 'primary', onclick: () => pickExercise('Übung hinzufügen', addExercise) }, icon('plus'), ' Übung'))
      : st.type === 'warmup' ? warmupStep() : exerciseStep(st.e));
}
function sessionNav() {
  const all = steps(), last = active.step >= all.length - 1, st = all[active.step];
  return h('nav', { class: 'stepnav' },
    iconBtn('left', 'Zurück', () => go(active.step - 1), '', { disabled: active.step <= 0 }),
    iconBtn('plus', 'Übung hinzufügen', () => pickExercise('Übung hinzufügen', addExercise), 'bare'),
    last ? h('button', { class: 'ib accent wide', 'aria-label': 'Abschließen', title: 'Abschließen', onclick: () => { stopTimer(); view = 'finish'; render(); window.scrollTo(0, 0); } }, icon('flag'))
         : h('button', { class: 'ib wide' + (st && stepDone(st) ? ' accent' : ''), 'aria-label': 'Weiter', title: 'Weiter', onclick: () => go(active.step + 1) }, icon('right')));
}
function warmupStep() {
  const hasInfo = active.intro || active.hints.length || active.checkpoint;
  return h('div', {},
    h('div', { class: 'row spread' }, h('h1', {}, 'Warm-up'), hasInfo ? iconBtn('info', 'Hinweise', () => hintsSheet(active), 'bare') : null),
    h('div', { class: 'checks' }, active.warmup.map(w => h('button', { class: 'checkrow' + (w.on ? ' on' : ''), onclick: () => { w.on = !w.on; saveActive(); render(); } }, h('span', { class: 'tick' }, w.on ? icon('check') : null), h('span', { class: 'grow' }, w.t)))));
}
function setRow(e, s, idx, no, refs, current) {
  const warm = s.set_type === 'warmup';
  const kg = h('input', { inputmode: 'decimal', 'aria-label': 'Gewicht in kg', value: deNum(s.weight_kg), disabled: s.done, placeholder: 'kg' });
  const reps = h('input', { inputmode: 'numeric', 'aria-label': 'Wiederholungen', value: s.reps == null ? '' : String(s.reps), placeholder: warm ? '' : e.repsHint, disabled: s.done });
  refs[idx] = kg;
  kg.addEventListener('change', () => {
    const v = toNum(kg.value); s.weight_kg = v;
    if (!warm) for (let j = idx + 1; j < e.sets.length; j++) if (!e.sets[j].done && e.sets[j].set_type === 'work') { e.sets[j].weight_kg = v; if (refs[j]) refs[j].value = deNum(v); }
    saveActive();
  });
  reps.addEventListener('change', () => { const v = toNum(reps.value); s.reps = v == null ? null : Math.round(v); saveActive(); });
  let rir = h('span', {});
  if (!warm) {
    const cur = rirLabel(s.rir_min, s.rir_max);
    rir = h('select', { 'aria-label': 'RIR', disabled: s.done }, h('option', { value: '' }, 'RIR'), RIR_OPTIONS.map(o => h('option', { value: o, selected: o === cur }, o)));
    rir.addEventListener('change', () => { const p = parseRir(rir.value); s.rir_min = p ? p.lo : null; s.rir_max = p ? p.hi : null; saveActive(); });
  }
  const check = h('button', { class: 'check', 'aria-label': s.done ? 'Satz zurücknehmen' : 'Satz abhaken', onclick: () => {
    if (s.done) { s.done = false; saveActive(); render(); return; }
    const r = toNum(reps.value);
    if (r == null) { reps.focus(); toast('Wiederholungen?'); return; }
    s.reps = Math.round(r); s.weight_kg = toNum(kg.value) || 0; s.done = true;
    saveActive(); render();
    if (!warm) startTimer(e.restSec);
  } }, s.done ? icon('check') : null);
  return h('div', { class: 'set' + (warm ? ' warm' : '') + (s.done ? ' done' : '') + (current ? ' cur' : '') }, h('div', { class: 'no' }, warm ? 'A' : String(no)), kg, reps, rir, check);
}
function exerciseStep(e) {
  let no = 0; const refs = [], firstOpen = e.sets.findIndex(s => !s.done);
  const rows = e.sets.map((s, i) => setRow(e, s, i, s.set_type === 'work' ? ++no : 0, refs, i === firstOpen));
  const last = lastSession(e.exercise);
  const target = [e.planned.sets, e.planned.load, e.planned.rir ? 'RIR ' + e.planned.rir : ''].filter(Boolean).join(' · ') || (last ? 'zuletzt ' + setsText(last.sets) : '');
  const kick = [e.opt ? 'Add-on' : '', e.group ? 'Superset ' + e.group : '', e.swapped_from ? 'statt ' + e.swapped_from : ''].filter(Boolean).join(' · ');
  return h('div', {},
    kick ? h('div', { class: 'kicker' }, kick) : null,
    h('h1', { class: 'exname' }, e.exercise),
    target ? h('div', { class: 'target' }, target) : null,
    h('div', { class: 'sets' }, rows),
    h('div', { class: 'tools' },
      (e.cue || e.warmText) ? iconBtn('info', 'Hinweise', () => sheet('Hinweise', e.cue ? e.cue.split(' · ').map(c => h('p', {}, c)) : null, e.warmText ? h('p', { class: 'small muted' }, 'Aufwärmen: ' + e.warmText) : null), 'bare') : null,
      iconBtn('history', 'Zuletzt', () => showLast(e), 'bare'),
      iconBtn('note', 'Notiz', () => editNote(e), 'bare' + (e.note ? ' has' : '')),
      iconBtn('swap', 'Andere Übung', () => swapExercise(e), 'bare'),
      iconBtn('minus', 'Satz entfernen', () => { const i = e.sets.map(s => !s.done && s.set_type === 'work').lastIndexOf(true); if (i >= 0) { e.sets.splice(i, 1); saveActive(); render(); } }, 'bare'),
      iconBtn('plus', 'Satz hinzufügen', () => { const lw = [...e.sets].reverse().find(s => s.set_type === 'work'); e.sets.push(workSet(lw ? lw.weight_kg : null, lw && lw.rir_min != null ? { lo: lw.rir_min, hi: lw.rir_max } : null)); saveActive(); render(); }, 'bare')));
}
function showLast(e) {
  const hst = exHistory(e.exercise).slice(-4).reverse();
  sheet('Zuletzt', hst.length ? hst.map(s => h('div', { class: 'histrow' }, h('span', { class: 'muted' }, shortDate(s.d)), h('span', {}, setsText(s.sets) || '–')))
    : (e.planLast.length ? e.planLast.map(l => h('p', {}, l)) : h('p', { class: 'muted' }, 'Noch nichts im Log.')));
}
function editNote(e) {
  const ta = h('textarea', { 'aria-label': 'Notiz zur Übung', placeholder: 'Notiz' }); ta.value = e.note || '';
  sheet('Notiz', ta, h('button', { class: 'primary', 'aria-label': 'Notiz speichern', onclick: () => { e.note = ta.value.trim(); saveActive(); render(); } }, icon('check')));
  ta.focus();
}
function pickExercise(title, onPick, quick) {
  const lastOf = {}; exNames().forEach(n => { const l = lastSession(n); lastOf[n] = l ? l.d : ''; });
  const cat = ((appdata && appdata.catalog) || []).filter(c => !c.off).map(c => c.n);
  const inSession = new Set(active ? active.exercises.map(e => e.exercise) : []);
  const all = [...new Set(Object.keys(lastOf).concat(cat))].filter(n => !inSession.has(n)).sort((a, b) => (lastOf[b] || '').localeCompare(lastOf[a] || '') || a.localeCompare(b));
  const list = h('div', { class: 'picklist' }), q = h('input', { type: 'search', placeholder: 'Suchen', 'aria-label': 'Übung suchen', autocomplete: 'off' });
  const draw = () => { const t = q.value.trim().toLowerCase(); list.replaceChildren(...all.filter(n => !t || n.toLowerCase().includes(t)).slice(0, 40).map(n => h('button', { class: 'pick', onclick: () => { closeSheet(); onPick(n); } }, h('span', { class: 'grow' }, n), lastOf[n] ? h('span', { class: 'small muted' }, shortDate(lastOf[n])) : null))); };
  q.addEventListener('input', draw); draw();
  sheet(title, quick && quick.length ? h('div', { class: 'chips' }, quick.map(n => h('button', { class: 'chip', onclick: () => { closeSheet(); onPick(n); } }, n))) : null, q, list);
}
function addExercise(name) {
  const off = active.warmup.length ? 1 : 0, at = Math.max(0, Math.min(active.exercises.length, (active.step || 0) - off + 1));
  active.exercises.splice(at, 0, exerciseFromHistory(name));
  go(off + at);
}
function swapExercise(e) {
  pickExercise('Andere Übung', (picked) => {
    const res = resolveName(picked), name = res.name;
    const fresh = exerciseFromHistory(name), done = e.sets.filter(s => s.done);
    const w = res.load != null ? res.load : (fresh.sets[0] ? fresh.sets[0].weight_kg : null);
    const n = Math.max(1, e.sets.filter(s => s.set_type === 'work' && !s.done).length);
    e.swapped_from = e.swapped_from || e.exercise; e.swap_reason = 'besetzt'; e.exercise = name;
    e.cue = ''; e.warmText = ''; e.alt = []; e.planLast = []; e.repsHint = e.repsHint || fresh.repsHint;
    e.sets = done.concat(Array.from({ length: n }, () => workSet(w, e.planned.rir ? parseRir(e.planned.rir) : null)));
    e.planned = { sets: e.planned.sets, load: res.load != null ? deNum(res.load) + ' kg' : '', rir: e.planned.rir };
    saveActive(); render();
  }, (e.alt || []).map(a => a && a.n).filter(n => n && n !== e.exercise));
}

// ---------- Abschluss und Check-in ----------
function chipScale(values, get, set) {
  const wrap = h('div', { class: 'chips scale' + (values.length === 10 ? ' five' : '') });
  const draw = () => wrap.replaceChildren(...values.map(v => h('button', { class: 'chip' + (get() === v ? ' on' : ''), onclick: () => { set(get() === v ? null : v); draw(); document.querySelectorAll('#app p.err').forEach(p => { p.textContent = ''; }); } }, String(v))));
  draw(); return wrap;
}
const R10 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], R0 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
function viewFinish() {
  const f = active.finish || (active.finish = { srpe: null, duration_min: Math.max(1, Math.round((Date.now() - active.startedMs) / 60000)), note: '', pain: {}, title: active.title });
  const dur = h('input', { inputmode: 'numeric', value: String(f.duration_min), id: 'dur', 'aria-label': 'Dauer in Minuten' });
  dur.addEventListener('change', () => { const v = toNum(dur.value); if (v) f.duration_min = Math.round(v); saveActive(); });
  const note = h('textarea', { id: 'note', placeholder: 'Notiz für Chad', 'aria-label': 'Notiz' }); note.value = f.note;
  note.addEventListener('change', () => { f.note = note.value.trim(); saveActive(); });
  const title = active.free ? h('input', { id: 'title', value: f.title, 'aria-label': 'Name der Einheit' }) : null;
  if (title) title.addEventListener('change', () => { f.title = title.value.trim() || 'Freie Einheit'; saveActive(); });
  const msg = h('p', { class: 'err' });
  const nSets = active.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  return h('div', { class: 'page narrow' },
    h('div', { class: 'row spread' }, iconBtn('left', 'Zurück', () => { view = 'session'; render(); }, 'bare'), h('span', { class: 'small muted' }, nSets + ' Sätze')),
    h('h1', {}, 'Fertig'),
    title,
    h('label', {}, 'Wie hart? sRPE'), chipScale(R10, () => f.srpe, v => { f.srpe = v; saveActive(); }),
    h('label', { for: 'dur' }, 'Minuten'), dur,
    PAIN_FIELDS.map(([key, label]) => [h('label', {}, label), chipScale(R0, () => (key in f.pain ? f.pain[key] : null), v => { if (v == null) delete f.pain[key]; else f.pain[key] = v; saveActive(); })]),
    h('label', { for: 'note' }, 'Notiz'), note,
    active.cooldown.length ? h('p', {}, h('button', { class: 'link', onclick: () => sheet('Cooldown', active.cooldown.map(c => h('p', {}, c))) }, icon('info'), ' Cooldown')) : null,
    msg,
    h('button', { class: 'primary', 'aria-label': 'Senden', onclick: () => {
      if (!nSets) { msg.textContent = 'Noch kein Satz abgehakt.'; return; }
      if (f.srpe == null) { msg.textContent = 'sRPE antippen.'; return; }
      if (!('knee_right' in f.pain)) { msg.textContent = 'Knie rechts antippen (0 = nichts).'; return; }
      const out = exportSession({ duration_min: f.duration_min, srpe: f.srpe, note: note.value.trim(), pain: f.pain, title: active.free ? f.title : null });
      queue('inbox/app/sessions/' + out.id + '.json', out);
      const loc = localSessions(); loc.unshift(out); store.set(LS.sessions, loc.slice(0, 60)); dateIndex = null;
      active = null; store.del(LS.active); view = 'home'; render(); toast('Gespeichert'); flush();
    } }, icon('check'), ' Senden'),
    h('p', { class: 'center' }, h('button', { class: 'link danger', onclick: (ev) => {
      const b = ev.currentTarget;
      if (b.dataset.sure) { active = null; store.del(LS.active); view = 'home'; render(); }
      else { b.dataset.sure = '1'; b.textContent = 'Wirklich verwerfen? Nochmal tippen'; }
    } }, 'Einheit verwerfen')));
}
function viewCheckin() {
  const c = { energy: null, soreness: null, knee_right: null };
  const sleep = h('input', { inputmode: 'decimal', id: 'sleep', placeholder: '7,5', 'aria-label': 'Schlaf in Stunden' });
  const note = h('textarea', { id: 'cnote', placeholder: 'Notiz', 'aria-label': 'Notiz' });
  const msg = h('p', { class: 'err' });
  return h('div', { class: 'page narrow' },
    h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { view = 'home'; render(); }, 'bare')),
    h('h1', {}, 'Check-in'),
    h('label', {}, 'Energie'), chipScale(R10, () => c.energy, v => { c.energy = v; }),
    h('label', { for: 'sleep' }, 'Schlaf (h)'), sleep,
    h('label', {}, 'Muskelkater'), chipScale(R0, () => c.soreness, v => { c.soreness = v; }),
    h('label', {}, 'Knie rechts'), chipScale(R0, () => c.knee_right, v => { c.knee_right = v; }),
    h('label', { for: 'cnote' }, 'Notiz'), note, msg,
    h('button', { class: 'primary', 'aria-label': 'Senden', onclick: () => {
      const sl = toNum(sleep.value);
      if (c.energy == null || c.soreness == null || c.knee_right == null || sl == null || sl < 0 || sl > 24) { msg.textContent = 'Energie, Schlaf, Muskelkater und Knie ausfüllen.'; return; }
      const out = { schema: 'chad.checkin/1', date: today(), energy: c.energy, sleep_h: sl, soreness: c.soreness, knee_right: c.knee_right, note: note.value.trim() };
      queue('inbox/app/checkins/' + out.date + '.json', out);
      view = 'home'; render(); toast('Gespeichert'); flush();
    } }, icon('check'), ' Senden'));
}

// ---------- Kalender ----------
function viewCalendar() {
  if (!calYM) calYM = today().slice(0, 7);
  const [y, m] = calYM.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 6) % 7, td = today();
  const shift = (d) => { const x = new Date(y, m - 1 + d, 1); calYM = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); render(); };
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'cell off' }));
  let count = 0;
  for (let d = 1; d <= n; d++) {
    const iso = calYM + '-' + String(d).padStart(2, '0'), ent = dayEntries(iso);
    count += ent.length;
    cells.push(h('button', { class: 'cell' + (iso === td ? ' today' : '') + (ent.length ? ' has' : ''), 'aria-label': iso + (ent.length ? ', ' + ent.length + ' Einheiten' : ''), disabled: !ent.length, onclick: () => showDay(iso) },
      h('span', { class: 'dn' }, String(d)), h('span', { class: 'marks' }, ent.slice(0, 3).map(x => h('i', { class: 'm ' + x.s })))));
  }
  return h('div', { class: 'page' },
    h('div', { class: 'row spread' }, iconBtn('left', 'Monat zurück', () => shift(-1), 'bare'),
      h('div', { class: 'center' }, h('h1', { class: 'month' }, first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })), h('div', { class: 'small muted' }, count + ' Einheiten')),
      iconBtn('right', 'Monat vor', () => shift(1), 'bare')),
    h('div', { class: 'cal head' }, ['M', 'D', 'M', 'D', 'F', 'S', 'S'].map(x => h('span', {}, x))),
    h('div', { class: 'cal' }, cells),
    h('div', { class: 'legend small muted' }, Object.entries(SPORT).map(([k, v]) => h('span', {}, h('i', { class: 'm ' + k }), ' ' + v[1]))));
}
function showDay(iso) {
  const ent = dayEntries(iso), exs = exercisesOn(iso);
  sheet(new Date(iso + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }),
    ent.map(x => { const sp = SPORT[x.s] || SPORT.other; return h('div', { class: 'dayrow' }, icon(sp[0]), h('div', { class: 'grow' }, h('div', {}, x.t || sp[1]),
      h('div', { class: 'small muted' }, [x.m != null ? Math.round(x.m) + '′' : '', x.k != null ? deNum(x.k) + ' km' : '', x.r != null ? 'sRPE ' + deNum(x.r) : '', x.local ? 'wartet auf Import' : ''].filter(Boolean).join(' · ')))); }),
    exs.length ? h('div', { class: 'daysets' }, exs.map(x => h('button', { class: 'histrow', onclick: () => { exName = x.name; view = 'exercise'; render(); window.scrollTo(0, 0); } }, h('span', {}, x.name), h('span', { class: 'muted small' }, setsText(x.sets) || 'nur Aufwärmen')))) : null);
}

// ---------- Verlauf ----------
function viewExercises() {
  const names = exNames().map(n => ({ n, last: lastSession(n) })).filter(x => x.last).sort((a, b) => b.last.d.localeCompare(a.last.d));
  const list = h('div', { class: 'picklist' }), q = h('input', { type: 'search', placeholder: 'Übung suchen', 'aria-label': 'Übung suchen', value: exQuery, autocomplete: 'off' });
  const draw = () => { exQuery = q.value; const t = q.value.trim().toLowerCase();
    list.replaceChildren(...names.filter(x => !t || x.n.toLowerCase().includes(t)).slice(0, 80).map(x => h('button', { class: 'pick', onclick: () => { exName = x.n; view = 'exercise'; render(); window.scrollTo(0, 0); } },
      h('span', { class: 'grow' }, h('div', {}, x.n), h('div', { class: 'small muted' }, setsText(x.last.sets) || '–')), h('span', { class: 'small muted' }, shortDate(x.last.d))))); };
  q.addEventListener('input', draw); draw();
  return h('div', { class: 'page' }, h('h1', {}, 'Verlauf'), names.length ? q : h('p', { class: 'muted' }, 'Noch kein Verlauf geladen.'), list);
}
function lineChart(points) {       // [{d, v}], v = e1RM aus dem Repo
  const W = 320, H = 150, L = 8, R = 8, T = 16, B = 22;
  const t = points.map(p => Date.parse(p.d)), vs = points.map(p => p.v);
  const t0 = Math.min(...t), t1 = Math.max(...t), v0 = Math.min(...vs), v1 = Math.max(...vs), pad = Math.max((v1 - v0) * 0.15, 1);
  const x = (ms) => L + (t1 === t0 ? 0.5 : (ms - t0) / (t1 - t0)) * (W - L - R), y = (v) => T + (1 - (v - (v0 - pad)) / ((v1 + pad) - (v0 - pad))) * (H - T - B);
  const pts = points.map((p, i) => x(t[i]).toFixed(1) + ',' + y(p.v).toFixed(1));
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': 'e1RM-Verlauf von ' + deNum(vs[0]) + ' auf ' + deNum(vs[vs.length - 1]) + ' kg' },
    svg('line', { x1: L, x2: W - R, y1: y(v1), y2: y(v1), class: 'grid' }), svg('line', { x1: L, x2: W - R, y1: y(v0), y2: y(v0), class: 'grid' }),
    svg('text', { x: W - R, y: y(v1) - 4, class: 'lbl end' }, deNum(v1)), svg('text', { x: W - R, y: y(v0) + 12, class: 'lbl end' }, deNum(v0)),
    svg('polyline', { points: pts.join(' '), class: 'line' }),
    points.map((p, i) => svg('circle', { cx: x(t[i]).toFixed(1), cy: y(p.v).toFixed(1), r: i === points.length - 1 ? 4 : 2.5, class: 'pt' + (i === points.length - 1 ? ' last' : '') })),
    svg('text', { x: L, y: H - 4, class: 'lbl' }, shortDate(points[0].d)), svg('text', { x: W - R, y: H - 4, class: 'lbl end' }, shortDate(points[points.length - 1].d)));
}
function viewExercise() {
  const hst = exHistory(exName), meta = (appdata && appdata.exercises && appdata.exercises[exName]) || {};
  const since = new Date(Date.now() - 365 * 864e5).toLocaleDateString('sv-SE'), yr = today().slice(0, 4);
  const pts = hst.filter(s => s.e != null && s.d >= since).map(s => ({ d: s.d, v: s.e }));
  const cur = pts.length ? pts[pts.length - 1].v : null, delta = pts.length > 1 ? Math.round((cur - pts[0].v) * 10) / 10 : null;
  return h('div', { class: 'page' },
    h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { view = 'exercises'; render(); }, 'bare')),
    h('h1', { class: 'exname' }, exName),
    meta.u ? h('div', { class: 'small muted' }, meta.u) : null,
    cur != null ? h('div', { class: 'stat' }, h('span', { class: 'num' }, deNum(cur)), h('span', { class: 'unit' }, 'kg e1RM'),
      delta != null ? h('span', { class: 'delta ' + (delta >= 0 ? 'up' : 'dn') }, (delta >= 0 ? '+' : '−') + deNum(Math.abs(delta))) : null) : null,
    pts.length > 1 ? lineChart(pts) : h('p', { class: 'muted small' }, 'Für einen Graphen braucht es zwei Tage mit auswertbaren Sätzen (RIR ≤ 3, höchstens 12 Wdh.).'),
    h('div', { class: 'hist' }, hst.slice().reverse().slice(0, 30).map(s => h('div', { class: 'histrow' }, h('span', { class: 'muted' }, shortDate(s.d) + (s.d.slice(0, 4) !== yr ? s.d.slice(2, 4) : '')), h('span', {}, setsText(s.sets) || 'nur Aufwärmen')))));
}

// ---------- Einstellungen ----------
function viewSettings() {
  const n = outbox().length;
  const refresh = h('button', { class: 'rowbtn', onclick: async () => {
    refresh.disabled = true;
    try { await fetchData(); toast('Aktualisiert'); } catch (e) { toast(e instanceof TypeError ? 'Kein Netz' : e.message); }
    render();
  } }, icon('refresh'), h('span', { class: 'grow' }, 'Plan und Verlauf laden'), h('span', { class: 'small muted' }, cockpit ? new Date(cockpit.fetchedAt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''));
  return h('div', { class: 'page' }, h('h1', {}, 'Einstellungen'),
    refresh,
    h('button', { class: 'rowbtn', onclick: () => flush(true), disabled: !n }, icon('cloud'), h('span', { class: 'grow' }, n ? n + ' warten auf Übertragung' : 'Alles übertragen')),
    h('button', { class: 'rowbtn', onclick: () => { view = 'connect'; render(); } }, icon('sliders'), h('span', { class: 'grow' }, 'Verbindung'), h('span', { class: 'small muted' }, cfg.repo)),
    h('button', { class: 'rowbtn danger', onclick: (ev) => {
      const b = ev.currentTarget;
      if (b.dataset.sure) { store.del(LS.cfg); cfg = null; render(); }
      else { b.dataset.sure = '1'; b.querySelector('.grow').textContent = 'Wirklich? Nochmal tippen'; }
    } }, icon('trash'), h('span', { class: 'grow' }, 'Token vom Gerät löschen')),
    h('p', { class: 'small muted center' }, 'Chad Training ' + APP_VERSION));
}

// ---------- Start ----------
window.addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { flush(); keepAwake(); drawTimer(); } });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
}
render();
if (cfg && !appdata) fetchData().then(render).catch(() => {});
flush();
