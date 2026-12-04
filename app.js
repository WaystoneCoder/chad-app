/* Chad Training – Prototyp (Phase 6, Stufe 0)
 * Liest data/cockpit.json aus dem privaten Daten-Repo und schreibt Einheiten und
 * Check-ins nach inbox/app/. Format: docs/app-format.md im Daten-Repo.
 * Alle Daten liegen im lokalen Speicher des Geräts; ohne Netz wartet der Upload.
 */
'use strict';

const APP_VERSION = '0.1.0';
const DEFAULT_REPO = 'WaystoneCoder/chad-data';
const LS = { cfg: 'chad.cfg', cockpit: 'chad.cockpit', active: 'chad.active', outbox: 'chad.outbox', history: 'chad.history', err: 'chad.syncerr' };
const RIR_OPTIONS = ['0', '0–1', '1', '1–2', '2', '2–3', '3', '3–4', '4', '5'];
const PAIN_FIELDS = [['knee_right', 'Knie rechts'], ['shoulder_right', 'Schulter rechts']];

// ---------- Speicher ----------
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { toast('Speichern auf dem Gerät fehlgeschlagen'); return false; }
  },
  del(key) { try { localStorage.removeItem(key); } catch (e) { /* egal */ } },
};

let cfg = store.get(LS.cfg, null);
let cockpit = store.get(LS.cockpit, null);   // { data, fetchedAt }
let active = store.get(LS.active, null);     // laufende Einheit
let view = 'home';
let busy = false;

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
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  }
  return el;
}
const $app = () => document.getElementById('app');
function today() { return new Date().toLocaleDateString('sv-SE'); }
function isoLocal(d) {
  const off = -d.getTimezoneOffset(), sign = off >= 0 ? '+' : '-', p = n => String(Math.floor(Math.abs(n))).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + sign + p(off / 60) + ':' + p(off % 60);
}
function deNum(x) { return x == null ? '' : String(x).replace('.', ','); }
function toNum(s) {
  const t = String(s == null ? '' : s).trim().replace(',', '.');
  if (t === '' || isNaN(Number(t))) return null;
  return Number(t);
}
function parseLoad(s) { const m = String(s || '').match(/(\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : null; }
function parseReps(s) { const m = String(s || '').match(/[×x]\s*(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? { lo: +m[1], hi: +(m[2] || m[1]) } : null; }
function parseRir(s) { const m = String(s || '').match(/(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? { lo: +m[1], hi: +(m[2] || m[1]) } : null; }
function parseWarm(s) {
  const out = [], re = /(\d+(?:,\d+)?)\s*[×x]\s*(\d+)/g; let m;
  while ((m = re.exec(String(s || '')))) out.push({ w: parseFloat(m[1].replace(',', '.')), r: +m[2] });
  return out;
}
function rirLabel(lo, hi) { return lo == null ? '' : (lo === hi ? String(lo) : lo + '–' + hi); }
function slug(s) { return String(s || 'einheit').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'einheit'; }
function rand4() { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(4)); for (const b of r) s += a[b % a.length]; return s; }
function b64(text) { const bytes = new TextEncoder().encode(text); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }

let toastTimer = null;
function toast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

// ---------- GitHub ----------
async function gh(path, opts) {
  opts = opts || {};
  const headers = { 'Authorization': 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', 'Accept': opts.accept || 'application/vnd.github+json' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  return fetch('https://api.github.com/repos/' + cfg.repo + path, { method: opts.method || 'GET', headers, body: opts.body, cache: 'no-store' });
}
function httpMessage(res) {
  if (res.status === 401) return 'Token ungültig oder abgelaufen (401)';
  if (res.status === 403) return 'Zugriff verweigert (403): Token braucht „Contents: Read and write“ für dieses Repo';
  if (res.status === 404) return 'Nicht gefunden (404): Repo-Name prüfen und ob der Token für dieses Repo gilt';
  return 'GitHub antwortet mit ' + res.status;
}
function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }

async function fetchPlan() {
  const res = await gh('/contents/data/cockpit.json', { accept: 'application/vnd.github.raw+json' });
  if (!res.ok) throw new Error(httpMessage(res));
  const data = await res.json();
  cockpit = { data, fetchedAt: new Date().toISOString() };
  store.set(LS.cockpit, cockpit);
}

async function putFile(path, text) {
  const body = { message: 'App: ' + path.split('/').pop(), content: b64(text) };
  let res = await gh('/contents/' + encPath(path), { method: 'PUT', body: JSON.stringify(body) });
  if (res.status === 422 || res.status === 409) {           // Datei gibt es schon: mit sha ersetzen
    const cur = await gh('/contents/' + encPath(path));
    if (cur.ok) {
      body.sha = (await cur.json()).sha;
      res = await gh('/contents/' + encPath(path), { method: 'PUT', body: JSON.stringify(body) });
    }
  }
  if (!res.ok) throw new Error(httpMessage(res));
}

// ---------- Warteschlange ----------
function outbox() { return store.get(LS.outbox, []); }
function queue(path, obj, label) {
  const items = outbox().filter(x => x.path !== path);
  items.push({ path, text: JSON.stringify(obj, null, 1) + '\n', label, queuedAt: new Date().toISOString() });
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
      await putFile(items[0].path, items[0].text);
      items = outbox().filter(x => x.path !== items[0].path);
      store.set(LS.outbox, items);
      sent++;
    }
    store.del(LS.err);
  } catch (e) {
    const offline = e instanceof TypeError;       // fetch ohne Netz
    store.set(LS.err, offline ? 'Kein Netz. Die Übertragung läuft später von selbst.' : e.message);
    if (manual) toast(offline ? 'Kein Netz, wartet weiter' : e.message);
  } finally {
    flushing = false;
  }
  if (sent) {
    toast(sent === 1 ? 'Übertragen' : sent + ' Einträge übertragen');
    const hist = store.get(LS.history, []), waiting = new Set(outbox().map(x => x.path));
    hist.forEach(x => { if (!waiting.has(x.path)) x.sent = true; });
    store.set(LS.history, hist);
  }
  if (view === 'home') render();
}

// ---------- Einheit ----------
function planStrength() { return cockpit && cockpit.data && cockpit.data['cockpit/session'] && cockpit.data['cockpit/session'].strength || null; }

function startSession(plan) {
  const now = new Date();
  active = {
    id: today() + '-' + slug(plan.title) + '-' + rand4(),
    date: today(), title: plan.title, plan: { title: plan.title, date: plan.date || null },
    started_at: isoLocal(now), startedMs: now.getTime(),
    intro: plan.intro || '', hints: plan.hints || [], checkpoint: plan.checkpoint || '',
    warmupTitle: plan.warmupTitle || 'Warm-up', warmup: (plan.warmup || []).map(t => ({ t, on: false })),
    cooldown: plan.cooldown || [],
    exercises: (plan.ex || []).map(e => {
      const load = parseLoad(e.load), rir = parseRir(e.rir), reps = parseReps(e.sets);
      const sets = parseWarm(e.warm).map(w => ({ set_type: 'warmup', weight_kg: w.w, reps: w.r, done: false }));
      const n = e.nsets || 3;
      for (let i = 0; i < n; i++) sets.push({ set_type: 'work', weight_kg: load, reps: null, rir_min: rir ? rir.lo : null, rir_max: rir ? rir.hi : null, note: '', done: false });
      return { exercise: e.n, planned: { sets: e.sets || '', load: e.load || '', rir: e.rir || '' }, repsHint: reps ? (reps.lo === reps.hi ? String(reps.lo) : reps.lo + '–' + reps.hi) : '',
               opt: !!e.opt, group: e.g || '', restSec: e.restSec || 0, cue: e.cue || '', warmText: e.warm || '', last: e.last || [], alt: e.alt || [],
               swapped_from: null, swap_reason: null, note: '', sets };
    }),
  };
  saveActive();
  view = 'session';
  render();
  keepAwake();
}
function saveActive() { store.set(LS.active, active); }

function exportSession(extra) {
  return {
    schema: 'chad.session/1', id: active.id, date: active.date, sport: 'strength', title: active.title, plan: active.plan,
    started_at: active.started_at, ended_at: isoLocal(new Date()),
    duration_min: extra.duration_min, srpe: extra.srpe, note: extra.note, pain: extra.pain,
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
function startTimer(sec, label) {
  if (!sec) return;
  timer = { end: Date.now() + sec * 1000, total: sec, label, buzzed: false };
  clearInterval(timerInt); timerInt = setInterval(drawTimer, 500); drawTimer();
}
function stopTimer() { timer = null; clearInterval(timerInt); const el = document.getElementById('timer'); if (el) el.hidden = true; }
function fmt(sec) { const s = Math.max(0, Math.round(sec)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawTimer() {
  const el = document.getElementById('timer');
  if (!el || !timer || view !== 'session') { if (el) el.hidden = true; return; }
  const left = (timer.end - Date.now()) / 1000;
  el.hidden = false; el.className = left <= 0 ? 'over' : '';
  el.replaceChildren(
    h('div', {}, h('div', { class: 'kicker' }, left <= 0 ? 'Pause vorbei' : 'Pause'), h('div', { class: 'clock' }, left <= 0 ? '+' + fmt(-left) : fmt(left) + ' / ' + fmt(timer.total))),
    h('button', { class: 'ghost', onclick: stopTimer }, 'Weiter'));
  if (left <= 0 && !timer.buzzed) { timer.buzzed = true; if (navigator.vibrate) navigator.vibrate([200, 100, 200]); }
}
let wake = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && view === 'session' && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); }
  catch (e) { /* nicht erlaubt: egal */ }
}

// ---------- Ansichten ----------
function render() {
  const root = $app();
  if (!cfg) return root.replaceChildren(viewSetup());
  if (view === 'session' && active) return root.replaceChildren(viewSession());
  if (view === 'finish' && active) return root.replaceChildren(viewFinish());
  if (view === 'checkin') return root.replaceChildren(viewCheckin());
  if (view === 'settings') return root.replaceChildren(viewSetup(true));
  view = 'home';
  stopTimer();
  if (wake) { wake.release().catch(() => {}); wake = null; }
  root.replaceChildren(viewHome());
}

function viewSetup(edit) {
  const repo = h('input', { id: 'repo', value: (cfg && cfg.repo) || DEFAULT_REPO, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
  const token = h('input', { id: 'token', type: 'password', value: (cfg && cfg.token) || '', autocomplete: 'off', placeholder: 'github_pat_…' });
  const msg = h('p', { class: 'err' });
  const go = h('button', { class: 'primary', onclick: async () => {
    const r = repo.value.trim(), t = token.value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)) { msg.textContent = 'Repo im Format Konto/Name angeben.'; return; }
    if (!t) { msg.textContent = 'Token fehlt.'; return; }
    const before = cfg; cfg = { repo: r, token: t };
    go.disabled = true; msg.className = 'muted'; msg.textContent = 'Prüfe Verbindung …';
    try { await fetchPlan(); store.set(LS.cfg, cfg); view = 'home'; render(); flush(); }
    catch (e) { cfg = before; go.disabled = false; msg.className = 'err'; msg.textContent = e instanceof TypeError ? 'Keine Verbindung zu GitHub.' : e.message; }
  } }, 'Verbinden');
  return h('div', {},
    h('div', { class: 'kicker' }, 'Chad Training · Prototyp ' + APP_VERSION),
    h('h1', {}, edit ? 'Verbindung' : 'Einrichten'),
    h('p', { class: 'muted' }, 'Die App liest deinen Plan aus dem privaten Daten-Repo und schreibt deine Einheiten dorthin. Der Token bleibt auf diesem Gerät.'),
    h('div', { class: 'card' },
      h('label', { for: 'repo' }, 'Daten-Repo'), repo,
      h('label', { for: 'token' }, 'Zugriffstoken'), token,
      h('details', {}, h('summary', {}, 'Wo bekomme ich den Token?'),
        h('ul', { class: 'plain' },
          h('li', {}, 'Auf GitHub im Konto des Daten-Repos anmelden.'),
          h('li', {}, 'Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token.'),
          h('li', {}, 'Repository access: „Only select repositories“, nur das Daten-Repo wählen.'),
          h('li', {}, 'Permissions → Repository → Contents: „Read and write“. Sonst nichts.'),
          h('li', {}, 'Ablaufdatum setzen, Token erzeugen und hier einfügen.')))),
    msg, go,
    edit ? h('p', {}, h('button', { class: 'ghost', onclick: () => { view = 'home'; render(); } }, 'Zurück'), ' ',
      h('button', { class: 'ghost', onclick: (ev) => {
        const b = ev.currentTarget;
        if (b.dataset.sure) { store.del(LS.cfg); cfg = null; render(); }
        else { b.dataset.sure = '1'; b.textContent = 'Wirklich löschen? Nochmal tippen'; }
      } }, 'Token vom Gerät löschen')) : null);
}

function syncStatus() {
  const n = outbox().length, err = store.get(LS.err, null);
  if (!n) return h('div', { class: 'status' }, h('span', { class: 'dot' }), 'Alles übertragen');
  return h('div', {},
    h('div', { class: 'status' }, h('span', { class: 'dot warn' }), n === 1 ? '1 Eintrag wartet auf Übertragung' : n + ' Einträge warten auf Übertragung'),
    err ? h('p', { class: 'small muted' }, err) : null,
    h('button', { class: 'link', onclick: () => flush(true) }, 'Jetzt senden'));
}

function viewHome() {
  const plan = planStrength(), meta = cockpit && cockpit.data && cockpit.data['cockpit/meta'];
  const hist = store.get(LS.history, []);
  const refresh = h('button', { class: 'link', onclick: async () => {
    refresh.disabled = true; refresh.textContent = 'Lade …';
    try { await fetchPlan(); toast('Plan aktualisiert'); } catch (e) { toast(e instanceof TypeError ? 'Kein Netz, zeige den gespeicherten Plan' : e.message); }
    render();
  } }, 'Plan aktualisieren');
  const kids = [
    h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, 'Chad Training'), h('button', { class: 'link', onclick: () => { view = 'settings'; render(); } }, 'Verbindung')),
    h('h1', {}, 'Heute'),
    meta && meta.block ? h('p', { class: 'muted' }, meta.block.name + ' · Woche ' + meta.block.week + ' von ' + meta.block.weeks) : null,
  ];
  if (active) {
    const done = active.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
    kids.push(h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Läuft'), h('h2', {}, active.title), h('p', { class: 'muted' }, done + ' Sätze erfasst'),
      h('button', { class: 'primary', onclick: () => { view = 'session'; render(); keepAwake(); } }, 'Fortsetzen')));
  } else if (plan) {
    kids.push(h('div', { class: 'card' },
      h('div', { class: 'kicker' }, plan.done ? 'Schon geloggt' : 'Nächste Krafteinheit'),
      h('h2', {}, plan.title), h('p', { class: 'muted' }, plan.when || plan.date || ''),
      plan.intro ? h('p', { class: 'small muted' }, plan.intro) : null,
      h('p', { class: 'small muted' }, (plan.ex || []).length + ' Übungen'),
      h('button', { class: 'primary', onclick: () => startSession(plan) }, 'Training starten')));
  } else {
    kids.push(h('div', { class: 'card' }, h('p', {}, 'Kein Plan geladen.'), h('p', { class: 'muted small' }, 'Lege im Kraft-Chat eine Einheit an und aktualisiere dann den Plan.')));
  }
  kids.push(h('div', { class: 'row spread' },
    h('span', { class: 'small muted' }, cockpit ? 'Plan-Stand: ' + new Date(cockpit.fetchedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : ''), refresh));
  kids.push(h('div', { class: 'card' }, h('div', { class: 'row spread' }, h('h2', {}, 'Check-in'), h('button', { class: 'ghost', onclick: () => { view = 'checkin'; render(); } }, 'Eintragen')),
    h('p', { class: 'small muted' }, 'Energie, Schlaf, Muskelkater, Knie rechts')));
  kids.push(h('div', { class: 'card' }, h('h2', {}, 'Übertragung'), syncStatus()));
  if (hist.length) {
    kids.push(h('div', { class: 'card' }, h('h2', {}, 'Zuletzt auf diesem Gerät'),
      h('ul', { class: 'plain' }, hist.slice(0, 6).map(x => h('li', {}, x.date.slice(8, 10) + '.' + x.date.slice(5, 7) + '. · ' + x.label + (x.sent ? '' : ' · wartet'))))));
  }
  kids.push(h('p', { class: 'small muted' }, 'Prototyp ' + APP_VERSION + ': Kalender, Verlauf, Graphen und freie Einheiten folgen.'));
  return h('div', {}, kids);
}

function setRow(e, s, idx, no, refs) {
  const warm = s.set_type === 'warmup';
  const kg = h('input', { inputmode: 'decimal', 'aria-label': 'Gewicht in kg', value: deNum(s.weight_kg), disabled: s.done });
  const reps = h('input', { inputmode: 'numeric', 'aria-label': 'Wiederholungen', value: s.reps == null ? '' : String(s.reps), placeholder: warm ? '' : e.repsHint, disabled: s.done });
  refs[idx] = kg;
  kg.addEventListener('change', () => {
    const v = toNum(kg.value); s.weight_kg = v;
    if (!warm) for (let j = idx + 1; j < e.sets.length; j++) if (!e.sets[j].done && e.sets[j].set_type === 'work') { e.sets[j].weight_kg = v; if (refs[j]) refs[j].value = deNum(v); }
    saveActive();
  });
  reps.addEventListener('change', () => { const v = toNum(reps.value); s.reps = v == null ? null : Math.round(v); saveActive(); });
  let rir = null;
  if (!warm) {
    const cur = rirLabel(s.rir_min, s.rir_max);
    rir = h('select', { 'aria-label': 'RIR', disabled: s.done }, h('option', { value: '' }, '–'), RIR_OPTIONS.map(o => h('option', { value: o, selected: o === cur }, o)));
    rir.addEventListener('change', () => { const p = parseRir(rir.value); s.rir_min = p ? p.lo : null; s.rir_max = p ? p.hi : null; saveActive(); });
  }
  const check = h('button', { class: 'check', 'aria-label': s.done ? 'Satz zurücknehmen' : 'Satz abhaken', onclick: () => {
    if (s.done) { s.done = false; saveActive(); render(); return; }
    const r = toNum(reps.value);
    if (r == null) { reps.focus(); toast('Wiederholungen eintragen'); return; }
    s.reps = Math.round(r); s.weight_kg = toNum(kg.value) || 0; s.done = true;
    saveActive(); render();
    if (!warm) startTimer(e.restSec, e.exercise);
  } }, s.done ? '✓' : '○');
  return h('div', { class: 'set' + (warm ? ' warm' : '') + (s.done ? ' done' : '') }, h('div', { class: 'no' }, warm ? 'A' : String(no)), kg, reps, rir, check);
}

function exerciseCard(e) {
  let no = 0;
  const refs = [];
  const rows = e.sets.map((s, i) => setRow(e, s, i, s.set_type === 'work' ? ++no : 0, refs));
  const note = h('textarea', { placeholder: 'Notiz zur Übung', 'aria-label': 'Notiz zur Übung' }); note.value = e.note || '';
  note.addEventListener('change', () => { e.note = note.value.trim(); saveActive(); });
  const alts = (e.alt || []).filter(a => a && a.n && a.n !== e.exercise);
  return h('div', { class: 'card' + (e.opt ? ' opt' : '') },
    h('div', { class: 'kicker' }, (e.opt ? 'Add-on' : 'Übung') + (e.group ? ' · Superset ' + e.group : '') + (e.swapped_from ? ' · statt ' + e.swapped_from : '')),
    h('h2', {}, e.exercise),
    h('div', { class: 'target' }, [e.planned.sets, e.planned.load, e.planned.rir ? 'RIR ' + e.planned.rir : ''].filter(Boolean).join(' · ')),
    e.cue ? h('div', { class: 'cue' }, e.cue) : null,
    h('div', { class: 'sethead' }, h('div', {}, ''), h('div', {}, 'kg'), h('div', {}, 'Wdh.'), h('div', {}, 'RIR'), h('div', {}, '')),
    h('div', { class: 'sets' }, rows),
    h('div', { class: 'row' }, h('button', { class: 'link', onclick: () => {
      const lastWork = [...e.sets].reverse().find(s => s.set_type === 'work');
      e.sets.push({ set_type: 'work', weight_kg: lastWork ? lastWork.weight_kg : null, reps: null, rir_min: lastWork ? lastWork.rir_min : null, rir_max: lastWork ? lastWork.rir_max : null, note: '', done: false });
      saveActive(); render();
    } }, '+ Satz')),
    h('details', {}, h('summary', {}, 'Zuletzt, Notiz' + (alts.length ? ', Gerät besetzt' : '')),
      e.last && e.last.length ? h('ul', { class: 'plain' }, e.last.map(l => h('li', {}, l))) : null,
      e.warmText ? h('p', { class: 'small muted' }, 'Aufwärmen laut Plan: ' + e.warmText) : null,
      note,
      alts.length ? h('div', {}, h('label', {}, 'Gerät besetzt? Ausweichen auf'),
        h('div', { class: 'chips' }, alts.map(a => h('button', { class: 'chip', onclick: () => {
          e.swapped_from = e.swapped_from || e.exercise; e.swap_reason = 'besetzt'; e.exercise = a.n;
          e.last = a.last ? [a.last] : []; e.alt = []; e.cue = ''; e.warmText = '';
          e.sets = e.sets.filter(s => s.done || s.set_type === 'work'); e.sets.forEach(s => { if (!s.done) s.weight_kg = null; });
          e.planned = { sets: e.planned.sets, load: '', rir: e.planned.rir };
          saveActive(); render(); toast('Gewechselt. Last selbst eintragen.');
        } }, a.n))),
        h('p', { class: 'small muted' }, 'Ausweichübungen haben keine geplante Last.')) : null));
}

let clockInt = null;
function viewSession() {
  const total = active.exercises.filter(e => !e.opt).reduce((a, e) => a + e.sets.filter(s => s.set_type === 'work').length, 0);
  const done = active.exercises.filter(e => !e.opt).reduce((a, e) => a + e.sets.filter(s => s.set_type === 'work' && s.done).length, 0);
  const clock = h('div', { class: 'clock' });
  const tick = () => { clock.textContent = Math.floor((Date.now() - active.startedMs) / 60000) + ' min'; };
  clearInterval(clockInt); clockInt = setInterval(tick, 15000); tick();
  const bar = h('div', {}); bar.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
  return h('div', {},
    h('div', { class: 'topbar' }, h('button', { class: 'ghost', onclick: () => { view = 'home'; render(); } }, '‹ Übersicht'), clock),
    h('div', { class: 'progress' }, bar),
    h('h1', {}, active.title),
    h('p', { class: 'muted small' }, done + ' von ' + total + ' Arbeitssätzen'),
    (active.intro || active.hints.length || active.checkpoint) ? h('details', { class: 'card' }, h('summary', {}, 'Hinweise vor dem Start'),
      active.intro ? h('p', { class: 'small' }, active.intro) : null,
      active.hints.map(x => h('p', { class: 'small' }, h('strong', {}, (x.l || '') + ': '), x.t || '')),
      active.checkpoint ? h('p', { class: 'small muted' }, active.checkpoint) : null) : null,
    active.warmup.length ? h('div', { class: 'card' }, h('h2', {}, active.warmupTitle),
      h('ul', { class: 'check' }, active.warmup.map(w => h('li', {}, h('button', { class: w.on ? 'on' : '', onclick: () => { w.on = !w.on; saveActive(); render(); } }, (w.on ? '✓ ' : '') + w.t))))) : null,
    active.exercises.map(exerciseCard),
    active.cooldown.length ? h('div', { class: 'card' }, h('h2', {}, 'Cooldown'), h('ul', { class: 'plain' }, active.cooldown.map(c => h('li', {}, c)))) : null,
    h('button', { class: 'primary', onclick: () => { stopTimer(); view = 'finish'; render(); } }, 'Einheit abschließen'),
    h('p', {}, h('button', { class: 'ghost', onclick: (ev) => {
      const b = ev.currentTarget;
      if (b.dataset.sure) { active = null; store.del(LS.active); stopTimer(); view = 'home'; render(); }
      else { b.dataset.sure = '1'; b.textContent = 'Wirklich verwerfen? Nochmal tippen'; }
    } }, 'Einheit verwerfen')));
}

function chipScale(values, get, set) {
  const wrap = h('div', { class: 'chips' });
  const draw = () => wrap.replaceChildren(...values.map(v => h('button', { class: 'chip' + (get() === v ? ' on' : ''), onclick: () => { set(get() === v ? null : v); draw(); } }, String(v))));
  draw(); return wrap;
}

function viewFinish() {
  const f = active.finish || (active.finish = { srpe: null, duration_min: Math.max(1, Math.round((Date.now() - active.startedMs) / 60000)), note: '', pain: {} });
  const dur = h('input', { inputmode: 'numeric', value: String(f.duration_min), id: 'dur' });
  dur.addEventListener('change', () => { const v = toNum(dur.value); if (v) f.duration_min = Math.round(v); saveActive(); });
  const note = h('textarea', { id: 'note', placeholder: 'Was soll Chad wissen?' }); note.value = f.note;
  note.addEventListener('change', () => { f.note = note.value.trim(); saveActive(); });
  const msg = h('p', { class: 'err' });
  const nSets = active.exercises.reduce((a, e) => a + e.sets.filter(s => s.done).length, 0);
  return h('div', {},
    h('div', { class: 'topbar' }, h('button', { class: 'ghost', onclick: () => { view = 'session'; render(); } }, '‹ Zurück'), h('span', {})),
    h('h1', {}, 'Abschluss'), h('p', { class: 'muted' }, active.title + ' · ' + nSets + ' Sätze erfasst'),
    h('div', { class: 'card' }, h('label', {}, 'Wie hart war die Einheit? (sRPE 1–10)'),
      chipScale([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => f.srpe, v => { f.srpe = v; saveActive(); }),
      h('label', { for: 'dur' }, 'Dauer in Minuten'), dur),
    h('div', { class: 'card' }, PAIN_FIELDS.map(([key, label]) => h('div', {}, h('label', {}, label + ' (0–10)'),
      chipScale([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => (key in f.pain ? f.pain[key] : null), v => { if (v == null) delete f.pain[key]; else f.pain[key] = v; saveActive(); })))),
    h('div', { class: 'card' }, h('label', { for: 'note' }, 'Notiz'), note),
    msg,
    h('button', { class: 'primary', onclick: () => {
      if (!nSets) { msg.textContent = 'Noch kein Satz abgehakt.'; return; }
      if (f.srpe == null) { msg.textContent = 'Bitte sRPE antippen.'; return; }
      if (!('knee_right' in f.pain)) { msg.textContent = 'Bitte Knie rechts antippen (0 = nichts).'; return; }
      const out = exportSession({ duration_min: f.duration_min, srpe: f.srpe, note: note.value.trim(), pain: f.pain });
      const path = 'inbox/app/sessions/' + out.id + '.json';
      queue(path, out, out.title);
      const hist = store.get(LS.history, []); hist.unshift({ path, date: out.date, label: out.title + ' (' + nSets + ' Sätze)', sent: false });
      store.set(LS.history, hist.slice(0, 40));
      active = null; store.del(LS.active); view = 'home'; render();
      toast('Gespeichert'); flush();
    } }, 'Speichern und an Chad senden'));
}

function viewCheckin() {
  const c = { energy: null, sleep_h: null, soreness: null, knee_right: null, note: '' };
  const sleep = h('input', { inputmode: 'decimal', id: 'sleep', placeholder: 'z. B. 7,5' });
  const note = h('textarea', { id: 'cnote', placeholder: 'optional' });
  const msg = h('p', { class: 'err' });
  return h('div', {},
    h('div', { class: 'topbar' }, h('button', { class: 'ghost', onclick: () => { view = 'home'; render(); } }, '‹ Zurück'), h('span', {})),
    h('h1', {}, 'Check-in'), h('p', { class: 'muted' }, new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })),
    h('div', { class: 'card' },
      h('label', {}, 'Energie (1–10)'), chipScale([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => c.energy, v => { c.energy = v; }),
      h('label', { for: 'sleep' }, 'Schlaf in Stunden'), sleep,
      h('label', {}, 'Muskelkater (0–10)'), chipScale([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => c.soreness, v => { c.soreness = v; }),
      h('label', {}, 'Knie rechts (0–10)'), chipScale([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], () => c.knee_right, v => { c.knee_right = v; }),
      h('label', { for: 'cnote' }, 'Notiz'), note),
    msg,
    h('button', { class: 'primary', onclick: () => {
      const sl = toNum(sleep.value);
      if (c.energy == null || c.soreness == null || c.knee_right == null || sl == null || sl < 0 || sl > 24) { msg.textContent = 'Bitte Energie, Schlaf, Muskelkater und Knie ausfüllen.'; return; }
      const out = { schema: 'chad.checkin/1', date: today(), energy: c.energy, sleep_h: sl, soreness: c.soreness, knee_right: c.knee_right, note: note.value.trim() };
      const path = 'inbox/app/checkins/' + out.date + '.json';
      queue(path, out, 'Check-in');
      const hist = store.get(LS.history, []).filter(x => x.path !== path); hist.unshift({ path, date: out.date, label: 'Check-in', sent: false });
      store.set(LS.history, hist.slice(0, 40));
      view = 'home'; render(); toast('Gespeichert'); flush();
    } }, 'Speichern und senden'));
}

// ---------- Start ----------
window.addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { flush(); keepAwake(); drawTimer(); } });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

render();
flush();
