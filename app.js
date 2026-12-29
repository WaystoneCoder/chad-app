/* Chad Training 0.3 (Phase 6, Stufe 1)
 * Liest data/cockpit.json (Plan) und data/app.json (Verlauf) aus dem privaten
 * Daten-Repo und schreibt Einheiten, Check-ins und Orte nach inbox/app/.
 * Format: docs/app-format.md im Daten-Repo. Kennzahlen rechnet das Repo, nicht die App.
 * Gestaltungsregel: ein Thema je Bildschirm, Symbole und Kreise statt Text,
 * keine Rohdaten; Details nur auf Antippen.
 */
'use strict';

const APP_VERSION = '0.54.0';
const DEFAULT_REPO = 'WaystoneCoder/chad-data';
const LS = { cfg: 'chad.cfg', cockpit: 'chad.cockpit', appdata: 'chad.appdata', active: 'chad.active', outbox: 'chad.outbox', sessions: 'chad.sessions', err: 'chad.syncerr', opts: 'chad.opts', gone: 'chad.gone', medals: 'chad.medals', drafts: 'chad.drafts', bars: 'chad.bars', cis: 'chad.cis', equip: 'chad.equip', units: 'chad.units', rests: 'chad.rests', gear: 'chad.gear', gphoto: 'chad.gearphotos', comp: 'chad.complaints', fit: 'chad.fit', tracks: 'chad.tracks', routes: 'chad.routes', nudge: 'chad.nudge', nightok: 'chad.nightok', styleok: 'chad.styleok' };
const SPORT_WORD = { strength: ['Krafteinheit', 'Längste'], run: ['Lauf', 'Längster'], ride: ['Ausfahrt', 'Längste'], other: ['Einheit', 'Längste'] };
const SPORT = { strength: ['dumbbell', 'Kraft'], run: ['run', 'Lauf'], ride: ['bike', 'Rad'], other: ['pulse', 'Aktivität'] };
const GROUPS = { chest: 'Brust', back: 'Rücken', shoulders: 'Schultern', arms: 'Arme', legs: 'Beine', calves: 'Waden', core: 'Core', other: 'Sonstiges' };
const ENTRY_LAG_MS = 5000;     // Satz war etwa so lange vor dem Abhaken zu Ende
const TOUCH_LAG_MS = 3000;     // … oder kurz vor der ersten Eingabe
const WARM_REST_S = 45;         // Pause zwischen Aufwärmsätzen (Setzung, in den Regeln nicht festgelegt)
const REVEAL_MS = 15000;       // so lange steht der Wiederholungsbereich, dann die vorbelegte Zahl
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
  wind: ['M3 9h11a2.8 2.8 0 1 0-2.8-2.8', 'M3 13h15a2.8 2.8 0 1 1-2.8 2.8', 'M3 17h7.5a2 2 0 1 1-2 2'],
  climb: ['M2.5 19L9 7l4 7 2.500-4 6 9z'],
  thermo: ['M14 14.5V5a2 2 0 0 0-4 0v9.5a4 4 0 1 0 4 0z', 'M12 10v7.5'],
  undo: ['M9 7L4 12l5 5', 'M4 12h10a5 5 0 0 1 0 10h-2'],
  swap: ['M4 8h14l-3-3', 'M20 16H6l3 3'],
  note: ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'],
  bell: ['M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5z', 'M10 20.5h4', 'M12 5.5V3.5'],
  info: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 11v5', 'M12 7.6v.4'],
  play: ['M8 5l11 7-11 7z'],
  stop: ['M7 7h10v10H7z'],
  timer: ['M12 21a8 8 0 1 0 0-16a8 8 0 1 0 0 16z', 'M12 9v4.5', 'M9.5 2.5h5', 'M12 2.5V5', 'M18.5 6.5l1.5-1.5'],
  flag: ['M5 21V4h12l-2.5 4L17 12H5'],
  cloud: ['M7 18h10a4 4 0 0 0 .6-7.9A6 6 0 0 0 6.2 9.6 4.2 4.2 0 0 0 7 18z'],
  refresh: ['M20 11a8 8 0 0 0-14.5-4M4 4v4h4', 'M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4'],
  trash: ['M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13'],
  pin: ['M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z', 'M10 11a2 2 0 1 0 4 0a2 2 0 1 0-4 0'],
  lock: ['M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  clock: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M12 7v5l3 2'],
  layers: ['M12 4l8 4-8 4-8-4z', 'M4 12l8 4 8-4', 'M4 16l8 4 8-4'],
  heart: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
  glass: ['M7.5 4h9l-.7 5.6a3.83 3.83 0 0 1-7.6 0z', 'M12 13v7M9 20h6'],
  cup: ['M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z', 'M16 10.5h1.5a2.25 2.25 0 0 1 0 4.5H16', 'M8.5 3.5v2.5M12.5 3.5v2.5'],
  battery: ['M4 8h13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z', 'M21 11v2M6.5 11v2M10 11v2'],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4a7 7 0 1 0 10.5 10.5z'],
  bolt: ['M13 3L5 13h6l-1 8 8-10h-6z'],
  up: ['M4 16l5-5 4 3 7-8', 'M15 6h5v5'],
  dn: ['M4 8l5 5 4-3 7 8', 'M15 18h5v-5'],
  flat: ['M5 12h14'],
  weight: ['M9.5 7a2.5 2.5 0 1 1 5 0', 'M7 7h10l2.5 13h-15z'],
  repeat: ['M17 3l3 3-3 3', 'M4 11V9a3 3 0 0 1 3-3h13', 'M7 21l-3-3 3-3', 'M20 13v2a3 3 0 0 1-3 3H4'],
  gauge: ['M4 16a8 8 0 1 1 16 0', 'M12 16l4-5'],
  // Einheitentypen
  dumbbell: ['M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12'],
  disc: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z'],
  eq_bar: ['M2 12h20', 'M5.5 8v8', 'M8.5 6v12', 'M15.5 6v12', 'M18.5 8v8'],
  eq_ez: ['M2 12h4l1.5-1.5 2 3 2.5-3 2.5 3 2-3L18 12h4', 'M5 9v6', 'M19 9v6'],
  eq_db: ['M5 9v6', 'M8 7v10', 'M16 7v10', 'M19 9v6', 'M8 12h8'],
  eq_stack: ['M6 4h9v4H6z', 'M6 10h9v4H6z', 'M6 16h9v4H6z', 'M15 12h5'],
  eq_body: ['M12 3.5a2 2 0 1 0 0 4a2 2 0 1 0 0-4z', 'M12 8.5v6.5', 'M7 11h10', 'M9 21l3-6 3 6'],
  push: ['M12 20V6', 'M6 12l6-6 6 6'],
  pull: ['M12 4v14', 'M6 12l6 6 6-6'],
  upper: ['M8 20V7M4 11l4-4 4 4', 'M16 4v13M12 13l4 4 4-4'],
  legs: ['M4 20h4v-5h5v-5h5V5h2'],
  run: ['M13 4a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0', 'M6 20l4-4-2-4 5-3 3 4h3', 'M11 16l4 1v4'],
  bike: ['M3 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', 'M14 17a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', 'M6.5 17l4-8h5l2 8', 'M10.5 9l3 8M14 6h3'],
  shoe: ['M3 17V8.5c1.8 1.5 4.5 1.3 6-1l1-1.5c1.5 3.5 4.5 5 7.5 5.8C20.5 12.5 21.5 14.5 21.5 17z', 'M3 17v2h18.5v-2', 'M11.5 10.5l1.8-1.3', 'M14.5 12l1.5-1.5'],
  vibrate: ['M9 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M4.5 9v6M19.5 9v6M1.5 10.5v3M22.5 10.5v3'],
  camera: ['M4 8.5h3.5l1.5-2.5h6l1.5 2.5H20v10H4z', 'M12 10.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z'],
  drop: ['M12 3.5c3.5 4.5 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 2.5-6.5 6-11z'],
  chain: ['M8.5 8.5h-2a3.5 3.5 0 0 0 0 7h2.5', 'M15.5 15.5h2a3.5 3.5 0 0 0 0-7H15', 'M8.5 12h7'],
  tire: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z', 'M12 6.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11z', 'M12 12h.01'],
  brake: ['M12 4a8 8 0 1 0 8 8', 'M12 9.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z', 'M15 3.5a9 9 0 0 1 5.5 5.5l-3.5 1.2a5.5 5.5 0 0 0-3.2-3.2z'],
  sun: ['M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0', 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4'],
  pulse: ['M3 12h4l3-7 4 14 3-7h4'],
  trophy: ['M8 4h8v5a4 4 0 0 1-8 0z', 'M8 6H5a3 3 0 0 0 3 4', 'M16 6h3a3 3 0 0 1-3 4', 'M12 13v4', 'M8.5 20h7', 'M10 17h4'],
  flame: ['M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2 0 2 1 3 2 3 .5-3-1-5 1-8.8z'],
  star: ['M12 4l2.5 5.2 5.5.8-4 4 1 5.6-5-2.7-5 2.7 1-5.6-4-4 5.5-.8z'],
  route: ['M4 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M16 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7'],
  limit: ['M5 5h14', 'M12 20V10', 'M8 14l4-4 4 4'],
  expand: ['M4 9V4h5', 'M20 9V4h-5', 'M4 15v5h5', 'M20 15v5h-5'],
  move: ['M4 9h14', 'M14 5l4 4-4 4', 'M20 15H6', 'M10 11l-4 4 4 4'],
  target: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M7.5 12a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0', 'M12 12h.01'],
  g_chest: ['M12 7v10', 'M12 8.5C10 6.5 5.5 6.5 4 9.5c-1 4 2.5 7.5 8 7.5', 'M12 8.5c2-2 6.5-2 8 1c1 4-2.5 7.5-8 7.5'],
  g_back: ['M5 4c1 7 3 12 7 16c4-4 6-9 7-16', 'M12 4v16', 'M8.5 9.5l3.5 2 3.5-2'],
  g_shoulders: ['M3 18c0-5 3.5-9 9-9s9 4 9 9', 'M9 6.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M8 18v-3', 'M16 18v-3'],
  g_arms: ['M5 20v-4.5L7.5 6h3.5l.5 4.5', 'M11.5 10.5c3.500-2 8 0 8 4.500S16 20 12 20H5', 'M9 14.500c1.500-1.500 4-1.500 5.500 0'],
  g_legs: ['M7 3h10', 'M7 3l1.5 9L7 21', 'M17 3l-1.500 9L17 21', 'M12 3v7'],
  g_calves: ['M9 3c2.500 4 2.500 9 .5 13L9 21h4', 'M15.500 3c.5 5 0 9-1 13'],
  g_core: ['M8 4h8a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z', 'M12 4v16', 'M6 9.500h12', 'M6 14.500h12'],
  g_other: ['M6 12h.01', 'M12 12h.01', 'M18 12h.01'],
};

// ---------- Speicher ----------
const store = {
  get(key, fallback) { try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { toast('Speichern fehlgeschlagen'); return false; } },
  del(key) { try { localStorage.removeItem(key); } catch (e) { /* egal */ } },
};

let cfg = store.get(LS.cfg, null);
let cockpit = store.get(LS.cockpit, null);     // { data, fetchedAt }
let appdata = store.get(LS.appdata, null);     // data/app.json
let active = store.get(LS.active, null);       // laufende Einheit
if (active) {                                  // Stand aus älteren Versionen weiterführen
  active.warmup = active.warmup || []; active.cooldown = active.cooldown || []; active.hints = active.hints || [];
  (active.exercises || []).forEach(e => { e.alt = e.alt || []; e.planned = e.planned || { sets: '', load: '', rir: '' }; if (e.sel === undefined) e.sel = null;
    if (e.planW === undefined) { const w = e.sets.find(x => x.set_type === 'work'); e.planW = parseLoad(e.planned.load) != null ? parseLoad(e.planned.load) : (w ? w.weight_kg : null); } });
}
let view = 'home', backTo = 'exercises';
let calYM = null, exName = null, exQuery = '', exGroup = '', exRange = 365, exPick = null;
let dateIndex = null;
let opts = store.get(LS.opts, { sound: true, vibrate: true, notify: true });
let exZone = '';
let wellMetric = 'ready', wellPick = null;
let prog = { lvl: 'hub', g: '', sport: 'run', goal: '' }, exMetric = 'e1rm', spMetric = '', spPick = null;     // Fortschritt: Ebene, Muskelgruppe, Sportart, gewählte Kurven
let homeOff = 0, homeDay = null, swipe = null;     // Startseite: Woche relativ zur aktuellen, gewählter Tag
let fin = null, cheer = null, doneId = null, doneBack = 'home';     // Abhaken ohne Aufzeichnung, Abschlussbild, geöffnete erledigte Einheit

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
  for (const [k, v] of Object.entries(attrs || {})) if (v != null && v !== false) { if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'style') el.style.cssText = v; else el.setAttribute(k, v); }       // style als Attribut sperrt die CSP
  for (const kid of kids.flat(3)) if (kid != null) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
function icon(name, cls) { return svg('svg', { viewBox: '0 0 24 24', class: 'ic' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, (ICONS[name] || []).map(d => svg('path', { d }))); }
function iconBtn(name, label, onclick, cls, extra) { return h('button', Object.assign({ class: 'ib' + (cls ? ' ' + cls : ''), 'aria-label': label, title: label, onclick }, extra || {}), icon(name)); }
function chip(ic, text, cls, onclick) { return h(onclick ? 'button' : 'span', { class: 'meta' + (cls ? ' ' + cls : ''), onclick }, ic ? icon(ic) : null, text); }

function today() { return new Date().toLocaleDateString('sv-SE'); }
function isoLocal(d) {
  const off = -d.getTimezoneOffset(), sign = off >= 0 ? '+' : '-', p = n => String(Math.floor(Math.abs(n))).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + sign + p(off / 60) + ':' + p(off % 60);
}
function deNum(x) { return x == null ? '' : String(Math.round(x * 100) / 100).replace('.', ','); }
function toNum(s) { const t = String(s == null ? '' : s).trim().replace(',', '.'); return (t === '' || isNaN(Number(t))) ? null : Number(t); }
function addDays(iso, n) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); }
function dayDiff(a, b) { return Math.round((Date.parse(b + 'T12:00') - Date.parse(a + 'T12:00')) / 864e5); }
function dayWord(iso) { const td = today(); return iso === td ? 'Heute' : iso === addDays(td, 1) ? 'Morgen' : iso === addDays(td, -1) ? 'Gestern' : weekday(iso) + ' ' + shortDate(iso); }
function mondayOf(iso) { return addDays(iso, -((new Date(iso + 'T12:00').getDay() + 6) % 7)); }
function isoWeekId(iso) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); return d.getFullYear() + '-KW' + String(isoWeek(iso)).padStart(2, '0'); }
function isoWeek(iso) { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); const y0 = new Date(d.getFullYear(), 0, 4, 12); return 1 + Math.round(((d - y0) / 864e5 - 3 + ((y0.getDay() + 6) % 7)) / 7); }
function shortDate(iso) { return iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.'; }
function weekday(iso) { return new Date(iso + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''); }
function parseLoad(s) { const m = String(s || '').match(/(\d+(?:[.,]\d+)?)/); return m ? parseFloat(m[1].replace(',', '.')) : null; }
function parseReps(s) { const m = String(s || '').match(/[×x]\s*(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? { lo: +m[1], hi: +(m[2] || m[1]) } : null; }
function parseRir(s) { const m = String(s || '').match(/(\d+)(?:\s*[–-]\s*(\d+))?/); return m ? { lo: +m[1], hi: +(m[2] || m[1]) } : null; }
function parseWarm(s) { const out = [], re = /(\d+(?:,\d+)?)\s*[×x]\s*(\d+)/g; let m; while ((m = re.exec(String(s || '')))) out.push({ w: parseFloat(m[1].replace(',', '.')), r: +m[2] }); return out; }
function rirText(mid) { return mid == null ? '–' : (mid % 1 ? Math.floor(mid) + '–' + Math.ceil(mid) : String(mid)); }
function slug(s) { return String(s || 'einheit').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24) || 'einheit'; }
function rand4() { const a = 'abcdefghijkmnpqrstuvwxyz23456789'; let s = ''; for (const b of crypto.getRandomValues(new Uint8Array(4))) s += a[b % a.length]; return s; }
function b64(text) { const bytes = new TextEncoder().encode(text); let bin = ''; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin); }
function typeIcon(title, sport) {
  if (sport && sport !== 'strength') return (SPORT[sport] || SPORT.other)[0];
  const t = String(title || '').toLowerCase();
  if (/leg|bein|unterk/.test(t)) return 'legs';
  if (/push/.test(t)) return 'push';
  if (/pull/.test(t)) return 'pull';
  if (/ober|upper/.test(t)) return 'upper';
  return 'dumbbell';
}

let toastTimer = null;
function hideToast() { const el = document.getElementById('toast'); if (el) el.hidden = true; clearTimeout(toastTimer); }
// ---------- Bewegung ----------
/* Grundsätze: kurz (120–380 ms), beim Erscheinen ease-out, nur transform, opacity, clip und mask. Nichts an Stellen,
   die man dutzendfach tippt (Plus und Minus). Aus, wenn das System „Bewegung reduzieren“ meldet oder in den Einstellungen. */
const mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
function motionOn() { return opts.motion !== false && !(mqReduce && mqReduce.matches); }
function applyMotion() { document.documentElement.dataset.motion = motionOn() ? 'on' : 'off'; }
/* „Gerade eben“: eine Aktion merkt vor, was beim nächsten Zeichnen einmal pulsieren oder überblenden soll. */
const justSet = new Set();
function mark(k) { justSet.add(k); }
function just(k) { return justSet.has(k) && motionOn(); }
/* „Zum ersten Mal zu sehen“: Aufdecken mit Maske nur beim Betreten einer Ansicht, nicht bei jedem Neuzeichnen. */
const seenFx = new Set(); let fxCtx = '';
function fresh(k) { if (!motionOn() || seenFx.has(k)) return false; seenFx.add(k); return true; }
/* Ansicht wechseln, ohne dass das Auge das Element verliert: Das Element mit data-vt=key wächst in sein Gegenstück
   der neuen Ansicht (View Transitions; ohne Unterstützung wird einfach gezeichnet). Zustand vorher setzen, fn zeichnet nur. */
let vtKey = null, vtTok = 0;
function vt(fn, key) {
  if (!motionOn() || !document.startViewTransition || document.visibilityState !== 'visible') { fn(); return; }
  const tok = ++vtTok, sel = key ? '[data-vt="' + String(key).replace(/["\\]/g, '\\$&') + '"]' : null;
  const name = /^(plan|done):/.test(key || '') ? 'morph' : 'morphrow';       // Karten mit runden Ecken, Zeilen ohne
  const tag = () => { const el = sel && document.querySelector(sel); if (el) el.style.viewTransitionName = name; };
  const clear = () => document.querySelectorAll('[data-vt]').forEach(el => { el.style.viewTransitionName = ''; });
  clear(); tag();
  let t;
  try { t = document.startViewTransition(() => { clear(); fn(); tag(); }); } catch (e) { clear(); fn(); return; }
  if (t.ready) t.ready.catch(() => {});
  t.finished.catch(() => {}).then(() => { if (tok === vtTok) clear(); });
}
function nav(key) { if (key !== undefined) vtKey = key; const y = view === 'calendar' && calBackY != null ? calBackY : 0; if (view === 'calendar') calBackY = null; vt(() => { render(); window.scrollTo(0, y); }, vtKey); }
/* Icon an fester Stelle: beim Wechsel blenden altes und neues mit leichter Unschärfe über. */
const xslots = new Map();
function xicon(slot, name, cls) {
  const prev = xslots.get(slot); xslots.set(slot, name);
  if (!prev || prev === name || !motionOn()) return icon(name, cls);
  return h('span', { class: 'xf' }, icon(prev, ((cls || '') + ' xf-out').trim()), icon(name, ((cls || '') + ' xf-in').trim()));
}
/* Wischen mit Widerstand: Der Inhalt folgt dem Finger, über den Rand hinaus gedämpft, und federt beim Loslassen zurück. */
function swipeX(el, target, o) {       // o: canPrev(), canNext(), onPrev(), onNext()
  let s = null;
  const damp = (d) => d / (1 + Math.abs(d) / 90) * 0.55, move = (px) => { if (motionOn() && s) s.tg.style.transform = px ? 'translateX(' + px.toFixed(1) + 'px)' : ''; };
  el.addEventListener('touchstart', (ev) => {
    s = null;
    if (ev.touches.length !== 1 || !ev.target.closest || ev.target.closest('input, textarea')) return;
    const tg = typeof target === 'function' ? target(ev) : target; if (!tg) return;
    const t = ev.touches[0]; s = { x: t.clientX, y: t.clientY, t: Date.now(), lock: 0, tg }; tg.style.transition = 'none';
  }, { passive: true });
  el.addEventListener('touchmove', (ev) => {
    if (!s) return;
    const t = ev.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (!s.lock) { if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return; s.lock = Math.abs(dx) > 1.3 * Math.abs(dy) ? 1 : -1; if (s.lock > 0) document.documentElement.classList.add('swiping'); }     // beim Wischen geben Kacheln nicht nach
    if (s.lock > 0) move((dx < 0 ? o.canNext() : o.canPrev()) ? dx * 0.6 : damp(dx));
  }, { passive: true });
  const end = (ev) => {
    if (!s) return;
    const st = s, t = ev.changedTouches && ev.changedTouches[0], dx = t ? t.clientX - st.x : 0, dy = t ? t.clientY - st.y : 0, ms = Date.now() - st.t; s = null;
    document.documentElement.classList.remove('swiping');
    const horiz = st.lock ? st.lock > 0 : Math.abs(dx) > 1.5 * Math.abs(dy), free = dx < 0 ? o.canNext() : o.canPrev();
    if (ev.type === 'touchend' && horiz && free && ms < 900 && (Math.abs(dx) > 64 || (Math.abs(dx) > 44 && Math.abs(dx) / Math.max(ms, 1) > 0.5))) {
      // Der alte Inhalt bleibt, wo der Finger ihn gelassen hat, bis der neue gezeichnet ist (kein Zurückspringen dazwischen)
      const tg = st.tg; if (ev.cancelable) ev.preventDefault(); (dx < 0 ? o.onNext : o.onPrev)();
      setTimeout(() => { if (tg.isConnected && tg.style.transform) { tg.style.transition = 'transform 300ms cubic-bezier(0.23, 1, 0.32, 1)'; tg.style.transform = 'translateX(0)'; } }, 400);
      return;
    }
    if (st.tg.style.transform) { st.tg.style.transition = 'transform 460ms cubic-bezier(0.34, 1.45, 0.5, 1)'; st.tg.style.transform = 'translateX(0)'; }
  };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}
/* Seiten wischen: Startseite = Tage, Einheit = Übungen, Kalender = Monate. Nach links geht es weiter, nach rechts zurück.
   Die Geste gilt auf der ganzen Fläche, auch unter dem Inhalt; die Wochenleiste wischt weiter wochenweise. */
let daySlide = '', calSlide = '';
function homeSel() { return homeDay || (homeOff === 0 ? today() : null); }
function weekOff(iso) { return Math.round(dayDiff(mondayOf(today()), mondayOf(iso)) / 7); }
function canDay(d) { const sel = homeSel(); if (!sel) return d > 0 ? homeOff < 1 : homeOff > -26; const off = weekOff(addDays(sel, d)); return off >= -26 && off <= 1; }
function dayStep(d) {
  const sel = homeSel(); if (!sel) { weekNav(d); return; }       // Wochenübersicht ohne gewählten Tag: wochenweise
  if (!canDay(d)) return;
  const iso = addDays(sel, d), off = weekOff(iso);
  if (off !== homeOff) wkSlide = d > 0 ? 'l' : 'r';
  homeOff = off; homeDay = off === 0 && iso === today() ? null : iso; daySlide = d > 0 ? 'l' : 'r'; vt(render, null);
}
function calRange() { const first = (allDates()[0] || today()).slice(0, 7), x = new Date(today().slice(0, 7) + '-15T12:00'); x.setMonth(x.getMonth() + 1); return [first, x.toLocaleDateString('sv-SE').slice(0, 7)]; }
function calShift(d) { const [y, m] = (calYM || today().slice(0, 7)).split('-').map(Number), x = new Date(y, m - 1 + d, 1); calYM = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0'); calSlide = d > 0 ? 'l' : 'r'; render(); }
function canMonth(d) { const [lo, top] = calRange(), hi = calSport ? today().slice(0, 7) : top, cur = calYM || today().slice(0, 7); return d > 0 ? cur < hi : cur > lo; }
function pageSwipe() {
  const on = () => view === 'home' || view === 'year' || view === 'calendar' || view === 'day' || (view === 'session' && !!active);
  const can = (d) => view === 'year' ? yearCan(d) : view === 'home' ? canDay(d) : view === 'day' ? dayCan(d) : view === 'calendar' ? (monKey ? monCan(d) : canMonth(d)) : view === 'session' && active ? (d > 0 ? active.step < steps().length - 1 : active.step > 0) : false;
  const step = (d) => { if (view === 'year') yearGo(d); else if (view === 'home') dayStep(d); else if (view === 'day') dayGo(d); else if (view === 'calendar') { if (monKey) monGo(d); else calShift(d); } else if (view === 'session' && active) { slideDir = d > 0 ? 'l' : 'r'; go(active.step + d); } };
  swipeX(document, (ev) => {
    const t = ev.target;
    if (!on() || !document.getElementById('sheet').hidden) return null;
    if (!(t.closest('#app') || t === document.body || t === document.documentElement)) return null;      // nicht in Fußleiste oder Meldung
    if (t.closest('.wkbox, .chips, .gfilter, .numin')) return null;
    return document.querySelector('#app .swipebox') || document.querySelector('#app .page');
  }, { canPrev: () => can(-1), canNext: () => can(1), onPrev: () => step(-1), onNext: () => step(1) });
}
function sheetDrag(panel, zone) {      // Blatt am Griff nach unten ziehen schließt es; nach oben gibt es gedämpft nach
  let s = null;
  zone.addEventListener('touchstart', (ev) => { if (ev.touches.length !== 1 || ev.target.closest('button')) return; s = { y: ev.touches[0].clientY, t: Date.now(), dy: 0 }; panel.style.transition = 'none'; }, { passive: true });
  zone.addEventListener('touchmove', (ev) => {
    if (!s) return; s.dy = ev.touches[0].clientY - s.y;
    panel.style.transform = 'translateY(' + (s.dy > 0 ? s.dy : s.dy / (1 + Math.abs(s.dy) / 50) * 0.35).toFixed(1) + 'px)';
  }, { passive: true });
  const end = () => {
    if (!s) return; const st = s; s = null;
    if (st.dy > 0 && (st.dy > panel.offsetHeight * 0.33 || (st.dy > 28 && st.dy / Math.max(Date.now() - st.t, 1) > 0.3))) { closeSheet(); return; }
    panel.style.transition = 'transform 460ms cubic-bezier(0.34, 1.45, 0.5, 1)'; panel.style.transform = '';
  };
  zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);
}

function toast(msg) {
  const el = document.getElementById('toast'); if (!el) return;
  const ok = /^(Gesendet|Übertragen|Gemerkt|Aktualisiert$|Gespeichert|Aufwärmlasten angepasst|Verschoben|Getauscht|Wunsch gesendet)/.test(msg);
  el.classList.remove('pb', 'ok', 'in');
  if (ok) { el.replaceChildren(h('span', { class: 'tk' }, icon('check')), msg); el.classList.add('ok'); } else el.textContent = msg;
  el.hidden = false; void el.offsetWidth; el.classList.add('in');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 2600);
}
function sheet(title, ...body) {
  const el = document.getElementById('sheet'), was = !el.hidden;
  const head = h('div', { class: 'sheethead' }, h('i', { class: 'grab' }), h('div', { class: 'row spread' }, h('h2', {}, title), iconBtn('x', 'Schließen', closeSheet, 'bare')));
  const panel = h('div', { class: 'panel', role: 'dialog', 'aria-label': title }, head, body);
  el.classList.toggle('still', was);       // wird ein offenes Blatt nur neu gefüllt, fährt es nicht noch einmal herein
  el.replaceChildren(h('div', { class: 'backdrop', onclick: closeSheet }), panel);
  el.hidden = false; sheetDrag(panel, head); pageLock(true);
}
/* Solange ein Blatt offen ist, steht die Seite dahinter still. Ohne die Sperre wandert sie mit, sobald das Blatt am Ende ist oder nichts zu scrollen hat.
   Am PC verschwindet dabei die Bildlaufleiste; der Rand gleicht ihre Breite aus. */
function pageLock(on) { const r = document.documentElement; if (on === r.classList.contains('locked')) return; r.style.paddingRight = on ? (window.innerWidth - r.clientWidth) + 'px' : ''; r.classList.toggle('locked', on); }
function closeSheet() {
  const el = document.getElementById('sheet'), panel = el.querySelector('.panel'), back = el.querySelector('.backdrop');
  if (!el.hidden && panel && panel.animate && motionOn()) {       // das Blatt fährt als Kopie hinaus; #sheet selbst ist sofort leer
    const ghost = h('div', { class: 'sheetghost', 'aria-hidden': 'true' }), from = panel.style.transform || 'translateY(0)';
    ghost.append(...el.childNodes); document.body.append(ghost);
    if (back) back.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    panel.animate(desk() ? [{ opacity: 1 }, { opacity: 0, transform: 'scale(0.98)' }] : [{ transform: from }, { transform: 'translateY(100%)' }], { duration: desk() ? 130 : 220, easing: 'cubic-bezier(0.32, 0.72, 0, 1)', fill: 'forwards' });
    setTimeout(() => ghost.remove(), 230);
  }
  el.hidden = true; el.replaceChildren(); pageLock(false);
}

// ---------- GitHub ----------
async function gh(path, opts) {
  opts = opts || {};
  const headers = { 'Authorization': 'Bearer ' + cfg.token, 'X-GitHub-Api-Version': '2022-11-28', 'Accept': opts.accept || 'application/vnd.github+json' };
  if (opts.body) headers['Content-Type'] = 'application/json';
  const ctl = typeof AbortController === 'function' ? new AbortController() : null, t = ctl ? setTimeout(() => ctl.abort(), opts.body ? 60000 : 20000) : null;
  try { return await fetch('https://api.github.com/repos/' + cfg.repo + path, { method: opts.method || 'GET', headers, body: opts.body, cache: 'no-store', signal: ctl ? ctl.signal : undefined }); }
  finally { if (t) clearTimeout(t); }
}
function httpMessage(res) {
  if (res.status === 401) return 'Token ungültig oder abgelaufen (401)';
  if (res.status === 403) return 'Zugriff verweigert (403): Token braucht „Contents: Read and write“';
  if (res.status === 404) return 'Nicht gefunden (404): Repo-Name und Token prüfen';
  return 'GitHub antwortet mit ' + res.status;
}
function encPath(p) { return p.split('/').map(encodeURIComponent).join('/'); }
async function getJson(path) {
  const res = await gh('/contents/' + encPath(path) + '?ref=main', { accept: 'application/vnd.github.raw+json' });
  if (!res.ok) { const e = new Error(httpMessage(res)); e.status = res.status; throw e; }
  return res.json();
}
function saveBig(key, value) {       // große Dateien: bei vollem Speicher erst den alten Stand entfernen, dann neu schreiben
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { store.del(key); try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e2) { return false; } }
}
function genOf(x) { return Date.parse((x && (x.generated || (x.data && x.data['cockpit/meta'] && x.data['cockpit/meta'].generated))) || '') || 0; }
async function fetchData() {
  const c = { data: await getJson('data/cockpit.json'), fetchedAt: new Date().toISOString() };
  let a = appdata;
  try { a = await getJson('data/app.json'); } catch (e) { if (e.status !== 404) throw e; }
  // beide Dateien entstehen im selben Lauf der Action: ist der Plan deutlich älter als der Verlauf, ihn noch einmal holen
  if (a && genOf(a) - genOf(c) > 10 * 60000) c.data = await getJson('data/cockpit.json');
  cockpit = c; appdata = a; dateIndex = null;
  saveBig(LS.cockpit, cockpit); if (appdata) saveBig(LS.appdata, appdata);
  const waiting = new Set(outbox().map(x => x.path));       // gelöschte Einheiten vergessen, sobald das Repo sie nicht mehr führt
  store.set(LS.gone, goneList().filter(g => waiting.has('inbox/app/sessions/' + g.id + '.json') || (((appdata && appdata.days) || {})[g.date] || []).some(x => x.id === g.id)));
  reconcileDrafts(); syncPhotos();
}
function goneList() { return store.get(LS.gone, []); }
/* Wochenentwürfe: Verschieben, Streichen und die gewünschte Zahl der Einheiten. Die App zeigt die Änderung sofort,
   das Repo übernimmt sie in den Wochenplan (scripts/apply_weekdraft.py) und meldet das Ergebnis über data/app.json. */
function drafts() { return store.get(LS.drafts, {}); }
function draftOf(kw) { return drafts()[kw] || { kw, changes: [], wish: null }; }
function saveDraft(d) {
  const all = drafts(); all[d.kw] = d; d.at = isoLocal(new Date());
  Object.keys(all).sort().slice(0, -4).forEach(k => { delete all[k]; });
  store.set(LS.drafts, all);
  queue('inbox/app/weekdrafts/' + d.kw + '.json', { schema: 'chad.weekdraft/1', kw: d.kw, at: d.at, changes: d.changes.map(c => ({ at: c.at, label: c.label, sport: c.sport, from: c.from, to: c.to, swap: c.swap || null, issues: c.issues || [] })), wish: d.wish || null, avail: d.avail || undefined, note: '', app: { version: APP_VERSION } });
}
function reconcileDrafts() {        // übernommene Änderungen gelten als erledigt, abgelehnte werden einmal gemeldet
  const all = drafts(), book = (appdata && appdata.drafts) || {}; let dirty = false;
  for (const kw of Object.keys(all)) for (const c of all[kw].changes) {
    const res = book[kw] && book[kw].applied ? book[kw].applied[c.at] : undefined;
    if (res === 1 && !c.ok) { c.ok = true; dirty = true; }
    else if (typeof res === 'string' && !c.fail) { c.fail = res; dirty = true; toast('Nicht übernommen: ' + res); }
  }
  if (dirty) store.set(LS.drafts, all);
}
function struck(kw, label) { const cs = draftOf(kw).changes.filter(c => c.label === label && !c.fail); return cs.length > 0 && cs[cs.length - 1].to == null; }
let refreshing = 0;
function planStale() {             // Plan von einem früheren Tag oder älter als der Verlauf
  const m = cockpit && cockpit.data && cockpit.data['cockpit/meta'];
  return !m || (m.today && m.today < today()) || (appdata && genOf(appdata) - genOf(cockpit) > 10 * 60000);
}
async function refresh(force, loud) {     // Plan und Verlauf nachziehen, ohne eine laufende Einheit oder ein offenes Blatt zu stören
  if ((refreshing && Date.now() - refreshing < 60000) || !cfg || navigator.onLine === false) return;
  if (!force && !planStale() && cockpit && Date.now() - Date.parse(cockpit.fetchedAt) < 5 * 60000) return;
  refreshing = Date.now();
  try { await fetchData(); if (loud) toast('Aktualisiert'); if ((['home', 'calendar', 'day', 'exercises', 'preview', 'done'].includes(view) || (view === 'checkin' && ci && ci.auto && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName))) && document.getElementById('sheet').hidden) render(); }
  catch (e) { if (loud) toast('Aktualisieren fehlgeschlagen: ' + (e.name === 'AbortError' ? 'keine Antwort' : e.message)); } finally { refreshing = 0; }
}
/* Die Action im Daten-Repo holt Läufe und Nachtwerte von Garmin. Ihr Zeitplan fällt bei GitHub oft aus, deshalb stößt die App
   sie beim Öffnen an: morgens, solange die letzte Nacht fehlt (alle 45 Minuten), sonst wenn der letzte Anstoß drei Stunden her ist. */
async function nudge() {
  if (!cfg || !appdata || navigator.onLine === false) return;
  const d = today(), hr = new Date().getHours(), n = store.get(LS.nudge, {}), cnt = n.d === d ? n.n : 0, miss = !!appdata.night && appdata.night.d < d && hr >= 5 && hr < 14;
  if (cnt >= 8 || Date.now() - (n.t || 0) < (miss ? 45 : 180) * 60000) return;
  store.set(LS.nudge, { d, t: Date.now(), n: cnt + 1 });
  try { const res = await gh('/dispatches', { method: 'POST', body: JSON.stringify({ event_type: 'refresh' }) }); if (!res.ok) return; } catch (e) { return; }
  setTimeout(() => refresh(true), 45000);                       // ein Lauf dauert rund 20 Sekunden
  if (miss) setTimeout(() => { if (appdata.night.d < d) refresh(true); }, 120000);
}
async function removeFile(path) {
  const cur = await gh('/contents/' + encPath(path));
  if (cur.status === 404) return;
  if (!cur.ok) throw new Error(httpMessage(cur));
  const res = await gh('/contents/' + encPath(path), { method: 'DELETE', body: JSON.stringify({ message: 'App: ' + path.split('/').pop() + ' gelöscht', sha: (await cur.json()).sha }) });
  if (!res.ok && res.status !== 404) throw new Error(httpMessage(res));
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
function queueDelete(path) {
  const rest = outbox().filter(x => x.path !== path);
  rest.push({ path, del: true, queuedAt: new Date().toISOString() });     // gab es die Datei im Repo noch nicht, ist das Löschen dort ein Leerlauf
  store.set(LS.outbox, rest);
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
      const path = items[0].path, at = items[0].queuedAt;
      if (items[0].del) await removeFile(path); else await putFile(path, items[0].text);
      items = outbox().filter(x => x.path !== path || x.queuedAt !== at);      // inzwischen neu geschrieben: die neue Fassung geht auch noch raus
      store.set(LS.outbox, items);
      sent++;
    }
    store.del(LS.err);
  } catch (e) {
    const offline = e instanceof TypeError;
    store.set(LS.err, offline ? 'Kein Netz' : e.message);
    if (manual) toast(offline ? 'Kein Netz, wartet weiter' : e.message);
  } finally { flushing = false; }
  if (sent) { if (manual || document.getElementById('sheet').hidden) toast('Übertragen'); setTimeout(() => refresh(true), 45000); }     // das Repo rechnet nach dem Hochladen etwa eine halbe Minute
  if (['home', 'settings', 'done'].includes(view) && document.getElementById('sheet').hidden) render();
}

// ---------- Verlauf (Repo + noch nicht importierte Einheiten vom Gerät) ----------
function localSessions() { return store.get(LS.sessions, []); }
function localSets(e) { return e.sets.map(s => [s.weight_kg || 0, s.reps, s.rir_min == null ? null : (s.rir_min + s.rir_max) / 2, s.set_type === 'warmup' ? 'a' : 'w']); }
function exMeta(name) { return (appdata && appdata.exercises && appdata.exercises[name]) || ((appdata && appdata.catalog) || []).find(c => c.n === name) || {}; }
function groupOf(name) { return exMeta(name).g || 'other'; }
function gymNow() { const p = view === 'preview' ? previewPlan() : planStrength(); return (active && active.gym) || (p && p.gym) || (appdata && appdata.gym) || Object.keys((appdata && appdata.places) || {})[0] || ''; }
function zoneOf(name) { const p = exMeta(name).p; if (!p) return null; return Array.isArray(p) ? p[1] : (p[gymNow()] || null); }
function findLocal(id) { return localSessions().find(s => s.id === id) || null; }
function saveLocal(ses) {
  const loc = localSessions(), i = loc.findIndex(s => s.id === ses.id);
  if (i >= 0) loc[i] = ses; else loc.unshift(ses);
  store.set(LS.sessions, loc.slice(0, 60)); dateIndex = null;
}
/* e1RM wie scripts/e1rm.py (Epley mit RIR, bester Arbeitssatz, nur RIR ≤ 3 und höchstens 12 Wdh.). Die App rechnet es nur
   für Einheiten, die das Repo noch nicht nachgerechnet hat; maßgeblich bleibt der Wert aus dem Repo. */
function e1rmOfSets(sets) {
  let best = null;
  for (const s of sets) { if (s[3] !== 'w' || s[2] == null || s[2] > 3 || s[1] > 12 || !(s[0] > 0)) continue; const v = s[0] * (1 + (s[1] + s[2]) / 30); if (best == null || v > best) best = v; }
  return best == null ? null : Math.round(best * 10) / 10;
}
function exHistory(name) {
  const repo = (appdata && appdata.exercises && appdata.exercises[name] && appdata.exercises[name].s) || [];
  const by = new Map(repo.map(s => [s.d, s]));
  for (const ses of localSessions()) for (const e of (ses.exercises || [])) if (e.exercise === name && (!by.has(ses.date) || ses.edited_at)) {   // am Gerät geändert: gilt, bis das Repo nachgezogen hat
    const sets = localSets(e), x = { d: ses.date, sets, local: !by.has(ses.date) }, v = e1rmOfSets(sets), old = by.get(ses.date), pr = !e.swapped_from && !HOLD_RE.test((e.planned || {}).sets || '') ? parseReps((e.planned || {}).sets) : null;
    if (v != null) x.e = v;
    if (pr) x.pr = [pr.lo, pr.hi]; else if (old && old.pr) x.pr = old.pr;
    by.set(ses.date, x);
  }
  return [...by.values()].sort((a, b) => a.d < b.d ? -1 : 1);
}
function exNames() {
  const names = new Set(Object.keys((appdata && appdata.exercises) || {}));
  for (const ses of localSessions()) for (const e of (ses.exercises || [])) names.add(e.exercise);
  return [...names];
}
function exercisesOn(date) {
  if (!dateIndex) { dateIndex = {}; for (const name of exNames()) for (const s of exHistory(name)) (dateIndex[s.d] = dateIndex[s.d] || []).push(name); }
  return dateIndex[date] || [];
}
function dayEntries(date) {         // Einheiten eines Tages: Repo, ergänzt um das, was nur das Gerät schon kennt
  const gone = new Set(goneList().map(g => g.id));
  const repo = ((appdata && appdata.days && appdata.days[date]) || []).filter(x => !x.id || !gone.has(x.id)).map(x => Object.assign({}, x));
  for (const c of gearAssigns(date)) { const near = (x) => Math.abs((x.m || 0) - (c.min == null ? x.m || 0 : c.min)), e = repo.filter(x => x.s === c.sport).sort((a, b) => near(a) - near(b))[0]; if (e) e.g = c.gear; }
  for (const ses of localSessions()) {
    if (ses.date !== date) continue;
    const sport = ses.sport || 'strength', e = repo.find(x => x.id === ses.id) || repo.find(x => !x.id && x.s === sport && (!x.t || x.t === ses.title));
    if (e) { e.id = ses.id; if (ses.srpe != null) e.r = ses.srpe; if (!e.t) e.t = ses.title; if (!e.f) { if (ses.duration_min != null) e.m = ses.duration_min; if (ses.distance_km != null) e.k = ses.distance_km; } if (ses.gear) e.g = ses.gear; if (ses.cond) e.c = ses.cond; }
    else { const x = { s: sport, t: ses.title, m: ses.duration_min, r: ses.srpe, id: ses.id, local: true }; if (ses.distance_km != null) x.k = ses.distance_km; if (ses.gear) x.g = ses.gear; if (ses.cond) x.c = ses.cond; repo.push(x); }
  }
  return repo;
}
function allDates() { const set = new Set(Object.keys((appdata && appdata.days) || {})); localSessions().forEach(s => set.add(s.date)); return [...set].sort(); }
function lastSession(name) { const hst = exHistory(name); return hst.length ? hst[hst.length - 1] : null; }
/* Schwer und leicht auseinanderhalten (John 22.12.; dieselbe Regel wie scripts/rep_range.py im Repo): Endet der geplante
   Korridor bei höchstens 8 Wdh., heißt der Bereich „schwer“, sonst „leicht“. Ohne Plan zählt der beste Satz mit der
   höchsten Last. Verglichen wird nur innerhalb eines Bereichs und nur mit den letzten zwölf Wochen. */
const BAND = { h: 'schwer', l: 'leicht' };
function repRule() { return Object.assign({ heavy: 8, days: 84, light: 0.95 }, (appdata && appdata.rep) || {}); }
function bandOf(lo, hi) { return lo == null || hi == null ? null : hi <= repRule().heavy ? 'h' : 'l'; }
function bandOfDay(x) {            // Bereich einer Einheit aus dem Verlauf
  if (x.pr) return bandOf(x.pr[0], x.pr[1]);
  const w = x.sets.filter(s => s[3] === 'w'); if (!w.length) return null;
  const top = Math.max(...w.map(s => s[0] || 0)); return Math.max(...w.filter(s => (s[0] || 0) === top).map(s => s[1] || 0)) <= repRule().heavy ? 'h' : 'l';
}
function bandOfEx(e) { return e.repsLo == null || timedOf(e) ? null : bandOf(e.repsLo, e.repsHi); }
function lastInBand(name, b, before) {      // letzte Einheit im selben Bereich, die noch als Vergleich taugt
  const to = before || addDays(today(), 1), hst = exHistory(name).filter(x => x.d < to && dayDiff(x.d, to) <= repRule().days + 1 && bandOfDay(x) === b);
  return hst.length ? hst[hst.length - 1] : null;
}
function compareTo(e) { const b = bandOfEx(e); return b ? lastInBand(e.exercise, b) : lastSession(e.exercise); }
function bandTag(name, lo, hi) {   // „schwer“ immer; „leicht“ nur, wo es Verwechslung gibt, weil dieselbe Übung auch schwer läuft
  const b = bandOf(lo, hi); return b === 'h' || (b === 'l' && lastInBand(name, 'h')) ? BAND[b] : '';
}
function planReps(p) { return HOLD_RE.test(p.sets || '') ? null : parseReps(p.sets); }
function planBand(plan) {          // Einheit: schwer, sobald eine Übung des Grundgerüsts schwer ist; leicht nur neben schweren
  const isH = (p) => (p.ex || []).some(e => { const r = !e.opt && planReps(e); return r && bandOf(r.lo, r.hi) === 'h'; });
  if (!plan || !(plan.ex || []).some(e => planReps(e))) return '';
  if (isH(plan)) return BAND.h;
  const since = addDays(today(), -14); return planList().some(isH) || exNames().some(n => exHistory(n).some(x => x.d >= since && bandOfDay(x) === 'h')) ? BAND.l : '';
}
/* Startlast in einem neuen Bereich (Repo: loads.Steps.start): aus dem letzten e1RM für die Mitte des Korridors, abgerundet
   auf ein vorhandenes Gewicht; wären damit zu viele Wdh. möglich, die Stufe darüber, sofern sie für die untere Grenze reicht. */
function e1Base(name, b) {
  const x = exHistory(name).filter(s => s.e != null).pop(); if (!x) return null;
  return x.e * (b === 'l' && bandOfDay(x) === 'h' ? repRule().light : 1);
}
function canReps(e1, w, rir) { return Math.floor(30 * (e1 / w - 1) - rir + 1e-6); }
function startLoad(name, lo, hi, rir) {
  const b = bandOf(lo, hi), ref = b ? lastInBand(name, b) : lastSession(name), w0 = ref ? ref.sets.filter(x => x[3] === 'w') : [];
  if (w0.length || !b) return w0.length ? (w0.find(x => b && x[1] >= lo) || w0[0])[0] : null;      // die Last, mit der die untere Grenze zu schaffen war
  const e1 = e1Base(name, b); if (!e1) return null;
  const r = rir == null ? 2 : rir, w = nextWeight(name, e1 / (1 + (Math.ceil((lo + hi) / 2) + r) / 30) + 0.02, -1), up = w > 0 ? nextWeight(name, w, 1) : 0;
  return !(w > 0) ? null : canReps(e1, w, r) > hi && canReps(e1, up, r) >= lo ? up : w;
}
function firstReps(e, w) {         // Vorgabe für den ersten Arbeitssatz
  const lo = e.repsLo, hi = e.repsHi, b = bandOfEx(e); if (!b || lo === hi || !(w > 0)) return hi;
  const ref = lastInBand(e.exercise, b), lw = ref ? ref.sets.filter(x => x[3] === 'w') : [], clamp = (r) => Math.max(lo, Math.min(hi, r));
  if (lw.length && hi - lo <= 4) return hi;            // enger Korridor: Ziel ist wie bisher die obere Grenze
  const t = parseRir(e.planned.rir);
  if (lw.length && lw[0][0] === w) return clamp(lw[0][1] + (lw[0][2] == null || !t || lw[0][2] >= t.lo ? 1 : 0));      // gleiche Last: eine Wdh. mehr, wenn die Reserve gestimmt hat
  const e1 = e1Base(e.exercise, b); return e1 ? clamp(canReps(e1, w, t ? (t.lo + t.hi) / 2 : 2)) : hi;
}
function resolveName(raw) {      // Ausweichübung aus dem Plan ("Iso-Lat Shoulder Press 30 kg/Seite") auf den Namen im Katalog zurückführen
  const known = [...new Set(exNames().concat(((appdata && appdata.catalog) || []).map(c => c.n)))];
  if (known.includes(raw)) return { name: raw, load: null, known: true };
  const low = String(raw).toLowerCase(); let best = '';
  for (const k of known) if (low.startsWith(k.toLowerCase()) && k.length > best.length) best = k;
  if (best) return { name: best, load: parseLoad(String(raw).slice(best.length)), known: true };
  const toks = (t) => t.toLowerCase().split(/[^a-zäöüß]+/).filter(x => x.length > 1);
  const want = toks(String(raw).replace(/\d.*$/, '')); let pick = null, extra = 99;
  if (want.length) for (const k of known) { const have = toks(k); if (want.every(w => have.some(x => x.startsWith(w))) && have.length - want.length < extra) { pick = k; extra = have.length - want.length; } }
  return pick ? { name: pick, load: parseLoad((String(raw).match(/\d.*$/) || [''])[0]), known: true } : { name: raw, load: null, known: false };
}
/* Ausweichübungen bei besetztem Gerät: erst die aus dem Plan, dann gleicher Hauptmuskel und Typ
   aus dem Verlauf der letzten 150 Tage; gleicher Bereich im Studio zuerst. */
function alternativesFor(e) {
  const meta = exMeta(e.exercise), zone = zoneOf(e.exercise), since = new Date(Date.now() - 150 * 864e5).toLocaleDateString('sv-SE');
  const taken = new Set(active.exercises.map(x => x.exercise)), off = new Set(((appdata && appdata.catalog) || []).filter(c => c.off).map(c => c.n));
  const out = [], seen = new Set();
  const push = (name, load, plan) => { if (!name || seen.has(name) || taken.has(name) || off.has(name)) return; seen.add(name); const l = lastSession(name);
    out.push({ name, plan, load: load != null ? load : timedOf(e) || timedName(name, '') ? startLoad(name) : startLoad(name, e.repsLo, e.repsHi, targetRir(e)), last: l ? l.d : '', same: zone != null && zoneOf(name) === zone }); };
  (e.alt || []).forEach(a => { const r = resolveName(a && a.n); if (r.known) push(r.name, r.load, a.src === 'plan'); });
  if (meta.m) for (const n of exNames()) { const m = exMeta(n), l = lastSession(n); if (m.m === meta.m && (!m.ty || !meta.ty || m.ty === meta.ty) && l && l.d >= since) push(n, null, false); }
  const move = (n) => (String(n).toLowerCase().match(/pulldown|pull-up|row|press|curl|raise|fly|crossover|extension|push ?down|squat|thrust|lunge|deadlift|crunch|plank/) || [''])[0], mine = move(e.exercise);
  out.forEach(a => { a.move = !!mine && move(a.name) === mine; });
  return out.sort((a, b) => (b.plan - a.plan) || (b.move - a.move) || (b.same - a.same) || b.last.localeCompare(a.last)).slice(0, 6);
}

// ---------- Einheit ----------
function planStrength() { return (cockpit && cockpit.data && cockpit.data['cockpit/session'] && cockpit.data['cockpit/session'].strength) || null; }
/* Alle geplanten Krafteinheiten: die nächste (strength) und die vorgeplanten danach (strength_plans, docs/agents.md 4.2). */
function planList() { const s = cockpit && cockpit.data && cockpit.data['cockpit/session']; return s ? [s.strength].concat(s.strength_plans || []).filter(p => p && p.title) : []; }
/* Die Einheit zu einer Kraft-Zelle des Wochenplans an einem Tag: Zellenname = Anfang des Titels, Tag wie planDate(). */
function planFor(x, iso) { if (!x || x.sport !== 'strength' || x.done) return null; return planList().find(p => labelMatch(p.title, x.label) && !planDone(p) && planDate(p) === iso) || null; }
/* Welche Einheit die Vorschau zeigt: die angetippte, sonst die nächste. */
let pvKey = null;
function previewPlan() {
  const L = planList();
  if (pvKey) return L.find(p => p.title === pvKey.title && (p.date || null) === pvKey.date) || L.find(p => p.title === pvKey.title) || null;
  return L[0] || null;
}
function planKey(p) { return p ? 'plan:' + p.title + '|' + (p.date || '') : null; }
function openPreview(p) { pvKey = p ? { title: p.title, date: p.date || null } : null; show('preview', planKey(p)); }
function standOf(p) { if (!p) return ''; if (p.stand) return p.stand; const m = /Stand:\s*((?:Vorplan|aktualisiert)\s[^()]+?)\s*\(/.exec(p.intro || ''); return m ? m[1] : ''; }
function planCardio() { return (cockpit && cockpit.data && cockpit.data['cockpit/session'] && cockpit.data['cockpit/session'].cardio) || null; }
/* Erledigt? Das Gerät weiß es sofort (eigene Einheit), das Repo nach dem nächsten Abgleich. */
function planDone(plan) {
  if (!plan) return null;
  const td = today();
  const loc = localSessions().find(x => (x.sport || 'strength') === 'strength' && x.plan && x.plan.title === plan.title && (plan.date ? mondayOf(x.plan.date || x.date) === mondayOf(plan.date) : x.date === td));
  if (loc) return { date: loc.date, id: loc.id };
  const from = plan.date ? (mondayOf(plan.date) < addDays(td, -21) ? addDays(td, -21) : mondayOf(plan.date)) : null;   // auch vorgezogen, aber nur in der Woche des Plans
  if (from && from <= td) for (let d = from; d <= td; d = addDays(d, 1)) { const e = dayEntries(d).find(x => x.s === 'strength' && (x.t === plan.title || labelMatch(plan.title, x.t))); if (e) return { date: d, id: e.id || null }; }
  if (goneList().some(g => g.title === plan.title && (!plan.date || mondayOf(g.date) === mondayOf(plan.date)))) return null;     // gerade gelöscht: wieder startbar, auch wenn das Repo noch nicht nachgezogen hat
  return plan.done ? { date: plan.date || td, id: null } : null;
}
function cardioDone(c) {
  const td = today(), sport = c.sport || 'other', from = c.date || td;
  if (from > td) return null;
  for (let d = from < addDays(td, -7) ? addDays(td, -7) : from; d <= td; d = addDays(d, 1)) { const e = dayEntries(d).find(x => x.s === sport); if (e) return { date: d, id: e.id || null }; }
  const wk = weekItems();           // an einem anderen Tag gemacht (vorgezogen oder verschoben): der Ausweichtag entfällt
  if (wk && from >= wk.w.from && from <= wk.w.to) { const di = dayDiff(wk.w.from, from), its = wk.items.filter(x => x.sport === sport && (x.day === di || x.altDay === di)); if (its.length && its.every(x => x.done)) return { date: addDays(wk.w.from, its[0].day), id: null }; }
  return null;
}
/* Wochenplan aus dem Repo, ergänzt um Einheiten, die bisher nur das Gerät kennt. */
function weekData(off) {            // off = 0 aktuelle Woche, -1 vorige, 1 nächste
  const doc = cockpit && cockpit.data && cockpit.data['cockpit/weekplan'], td = today();
  const from = addDays(mondayOf(td), 7 * off), to = addDays(from, 6), tdi = dayDiff(from, td);
  const w = ((doc && doc.weeks) || []).find(x => x.from === from);
  if (!w) {                        // kein Wochenplan (mehr): zeigen, was gemacht wurde
    const items = [];
    for (let i = 0; i < 7; i++) dayEntries(addDays(from, i)).forEach(x => { const sp = SPORT[x.s] ? x.s : 'other'; items.push({ sport: sp, label: x.t || SPORT[sp][1], day: i, done: true }); });
    return { w: { from, to, id: isoWeekId(from), goals: {} }, items, today: tdi, planned: false };
  }
  const items = (w.items || []).map(x => Object.assign({}, x)), known = new Set();
  for (const c of draftOf(w.id).changes) {          // eigene Änderungen, die das Repo noch nicht übernommen hat
    if (c.ok || c.fail) continue;
    const fi = dayDiff(w.from, c.from), it = items.find(x => !x.done && x.label === c.label && x.day === fi);
    if (!it) continue;
    if (c.to == null) { items.splice(items.indexOf(it), 1); continue; }
    const ti = dayDiff(w.from, c.to), other = c.swap ? items.find(x => !x.done && x.label === c.swap && x.day === ti) : null;
    if (other) { other.day = fi; other.altDay = null; other.missed = false; other.moved = true; }
    it.day = ti; it.altDay = null; it.missed = false; it.moved = true;
  }
  fitItems(items, w);
  for (let i = 0; i < 7; i++) (((appdata && appdata.days) || {})[addDays(w.from, i)] || []).forEach(x => { if (x.id) known.add(x.id); });
  for (const ses of localSessions()) {
    if (ses.date < w.from || ses.date > w.to || known.has(ses.id)) continue;
    const sport = ses.sport || 'strength', di = dayDiff(w.from, ses.date), open = items.filter(x => x.sport === sport && !x.done);
    const hit = open.find(x => x.label === ses.title || (ses.plan && labelMatch(ses.plan.title, x.label))) || open.find(x => x.day === di || x.altDay === di);
    if (hit) { hit.done = true; hit.missed = false; hit.day = di; }
    else if (!items.some(x => x.sport === sport && x.done && x.day === di)) items.push({ sport, label: ses.title, day: di, done: true, extra: true });
  }
  // Krafteinheiten am Namen erkennen (wie build_cockpit.py): steht der Name in derselben Woche im Log, ist die Zelle erledigt,
  // auch wenn der Plan noch den alten Tag zeigt
  const ents = []; for (let i = 0; i < 7; i++) dayEntries(addDays(w.from, i)).forEach(x => { if (x.s === 'strength' && x.t) ents.push({ x, i }); });
  const used = new Set(), byName = (it) => ents.find(o => !used.has(o) && labelMatch(o.x.t, it.label));
  items.filter(x => x.sport === 'strength' && x.done).forEach(it => { const o = ents.find(o => !used.has(o) && o.i === it.day && labelMatch(o.x.t, it.label)) || byName(it); if (o) used.add(o); });
  items.filter(x => x.sport === 'strength' && !x.done && !x.extra).forEach(it => { const o = byName(it); if (o) { used.add(o); it.done = true; it.missed = false; it.day = o.i; } });
  const cents = []; for (let i = 0; i < 7; i++) dayEntries(addDays(w.from, i)).forEach(x => { if (x.s !== 'strength') cents.push({ x, i }); });
  const cused = new Set(); items.filter(x => x.sport !== 'strength' && x.done).forEach(it => { const o = cents.find(o => !cused.has(o) && o.i === it.day && o.x.s === it.sport); if (o) cused.add(o); });
  items.filter(x => x.sport !== 'strength' && !x.done && !x.extra).forEach(it => {      // Ausdauer: gleiche Sportart am selben Tag (oder am Namen)
    const o = cents.find(o => !cused.has(o) && o.x.s === it.sport && (o.i === it.day || (o.x.t && labelMatch(o.x.t, it.label))));
    if (o) { cused.add(o); it.done = true; it.missed = false; it.day = o.i; } });
  return { w, items, today: tdi, planned: true };
}
function weekItems() { const d = weekData(0); return d.planned ? d : null; }
function planDate(plan) {          // der Tag, an dem die Einheit laut Wochenplan liegt (auch nach dem Verschieben); sonst das Datum aus dem Plan
  if (!plan) return null;
  if (plan.date && fitGone(plan.title, plan.date)) return '';          // wegen Krankheit oder voller Woche abgesagt
  const home = plan.date ? mondayOf(plan.date) : null;       // gleiche Namen in zwei Wochen: die Woche des Plandatums zählt
  for (const off of [0, 1]) { const wk = weekData(off); if (!wk.planned || (home && wk.w.from !== home)) continue;
    const it = wk.items.find(x => x.sport === 'strength' && !x.done && labelMatch(plan.title, x.label));
    if (it) return addDays(wk.w.from, placeDay(it, wk.today));
    if (plan.date && plan.date >= wk.w.from && plan.date <= wk.w.to && (wk.w.items || []).some(x => labelMatch(plan.title, x.label) && struck(wk.w.id, x.label))) return ''; }
  if (home && home < mondayOf(today())) return '';      // Woche vorbei: gestrichen oder ausgefallen, wird nicht als „heute“ nachgetragen; was nachgeholt wird, steht im neuen Wochenplan
  return plan.date || null;
}
function planItem(plan) { const home = plan.date ? mondayOf(plan.date) : null; for (const off of [0, 1]) { const wk = weekData(off); if (!wk.planned || (home && wk.w.from !== home)) continue; const it = wk.items.find(x => x.sport === 'strength' && !x.done && labelMatch(plan.title, x.label)); if (it) return { it, wk }; } return null; }
/* Hinweise nach rules/integration.md 3 für eine Verteilung der Woche. Nur Hinweise: John entscheidet. */
function planIssues(items, w) {
  const out = [], on = (d) => items.filter(x => x.day === d), dn = (d) => 'MoDiMiDoFrSaSo'.substr(d * 2, 2), heavy = (x) => ['hard', 'run_long', 'ride_long'].includes(x.kind);
  for (const L of items.filter(x => x.kind === 'legs')) {
    on(L.day - 1).filter(heavy).forEach(x => out.push(x.label + ' am ' + dn(L.day - 1) + ': 24 h vor Legs nichts Hartes oder Langes'));
    on(L.day + 1).filter(heavy).forEach(x => out.push(x.label + ' am ' + dn(L.day + 1) + ': am Tag nach Legs nur locker'));
    on(L.day + 1).filter(x => x.kind === 'run').forEach(x => out.push(x.label + ' am ' + dn(L.day + 1) + ': Tag nach Legs, nur mit Gate (' + gateText() + ')'));
    on(L.day).filter(x => x.sport === 'run').forEach(x => out.push(x.label + ' am Leg-Tag (' + dn(L.day) + ')'));
    if (w.prevLegs && !L.done) { const gap = dayDiff(w.prevLegs, addDays(w.from, L.day)); if (gap < 5) out.push('Legs am ' + dn(L.day) + ': nur ' + gap + ' Tage nach den letzten Legs'); }
  }
  for (let d = 0; d < 7; d++) {
    const st = on(d).filter(x => x.sport === 'strength');
    if (st.length > 1) out.push(dn(d) + ': ' + st.length + ' Krafteinheiten an einem Tag');
    if (on(d).some(x => x.kind === 'hard') && on(d + 1).some(x => x.kind === 'hard')) out.push('Harte Einheiten an ' + dn(d) + ' und ' + dn(d + 1) + ' hintereinander');
    const key = on(d + 1).find(x => x.sport === 'strength' && x.key);
    if (key && on(d).some(x => x.kind === 'hard')) out.push('Harte Einheit am Tag vor ' + key.label);
  }
  const av = availMap(w);
  for (let d = 0; d < 7; d++) { const its = on(d).filter(x => !x.done && !x.info);
    if (av[d] === 'none') its.forEach(x => out.push(x.label + ' am ' + dn(d) + ': keine Zeit eingetragen'));
    else if (av[d] === 'one' && its.length > 1) out.push(dn(d) + ': nur eine Einheit möglich');
    else if (av[d] === 'short') its.filter(x => x.min > 50).forEach(x => out.push(x.label + ' am ' + dn(d) + ': nur kurz Zeit')); }
  return out;
}
function applyChange(wk, ch) {
  const d = draftOf(wk.w.id); ch.at = isoLocal(new Date()) + '.' + rand4();
  d.changes.push(ch); saveDraft(d);
  closeSheet(); if (view === 'preview') view = 'home'; if (ch.to) { mark('day:' + ch.to); homeDay = ch.to; homeOff = Math.round(dayDiff(mondayOf(today()), mondayOf(ch.to)) / 7); } render(); toast(ch.to == null ? 'Gestrichen' : ch.swap ? 'Getauscht' : 'Verschoben'); flush();
}
function applyChanges(wk, list) {   // mehrere Verschiebungen in einem Zug, in dieser Reihenfolge
  const d = draftOf(wk.w.id), now = isoLocal(new Date()); list.forEach((ch, k) => { ch.at = now + '.' + k + rand4().slice(1); d.changes.push(ch); }); saveDraft(d);      // der Import ordnet nach „at“: die Reihenfolge steckt in der Endung
  const to = list[list.length - 1].to;
  closeSheet(); if (view === 'preview') view = 'home'; mark('day:' + to); homeDay = to; homeOff = Math.round(dayDiff(mondayOf(today()), mondayOf(to)) / 7); render(); toast('Verschoben'); flush();
}
function moveSheet(x, wk) {
  const td = today(), fi = x.day, col = (a) => a.sport === 'strength', base = planIssues(wk.items.map(y => Object.assign({}, y, { day: placeDay(y, wk.today) })), wk.w), box = h('div', {});
  let pick = null;
  const info = (ti) => {
    const iso = addDays(wk.w.from, ti), same = wk.items.filter(y => y !== x && col(y) === col(x) && placeDay(y, wk.today) === ti);
    const done = same.find(y => y.done), other = same.find(y => !y.done) || null;
    const hyp = wk.items.map(y => Object.assign({}, y, { day: y === x ? ti : y === other ? placeDay(x, wk.today) : placeDay(y, wk.today) }));
    let chain = null;                 // statt zu tauschen: die Einheit dort rückt in dieselbe Richtung weiter, und was ihr im Weg steht, auch
    if (other && ti !== placeDay(x, wk.today)) { const dir = ti > placeDay(x, wk.today) ? 1 : -1; chain = [];
      for (let o = other, t = ti + dir; o; t += dir) {
        if (t < 0 || t > 6 || addDays(wk.w.from, t) < td) { chain = null; break; }
        const at = wk.items.filter(y => y !== x && col(y) === col(x) && placeDay(y, wk.today) === t);
        if (at.some(y => y.done)) { chain = null; break; }
        chain.push({ it: o, to: t }); o = at.find(y => !y.done) || null; } }
    const hyp2 = chain ? wk.items.map(y => { const c = chain.find(k => k.it === y); return Object.assign({}, y, { day: y === x ? ti : c ? c.to : placeDay(y, wk.today) }); }) : null;
    return { iso, other, chain, chainIssues: hyp2 ? planIssues(hyp2, wk.w).filter(t => !base.includes(t)) : [], off: iso < td || ti === placeDay(x, wk.today) || !!done || (!!other && !!other.done), issues: planIssues(hyp, wk.w).filter(t => !base.includes(t)) };
  };
  const draw = () => {
    const p = pick == null ? null : info(pick);
    const at = placeDay(x, wk.today), quick = (d) => { const ti = at + d; if (ti < 0 || ti > 6) return h('span', { class: 'grow' }); const n = info(ti);
      return h('button', { class: 'pill wide q1', disabled: n.off ? '' : null, 'aria-label': (d > 0 ? 'Einen Tag später' : 'Einen Tag früher') + ', ' + weekday(n.iso), onclick: () => {
        if (n.other || n.issues.length) { pick = ti; draw(); } else applyChange(wk, { label: x.label, sport: x.sport, from: addDays(wk.w.from, fi), to: n.iso, swap: null, issues: [] }); } },
        d < 0 ? icon('left') : null, (d > 0 ? '+1 · ' : '−1 · ') + weekday(n.iso), d > 0 ? icon('right') : null); };
    box.replaceChildren(h('div', {},
      h('div', { class: 'q1row' }, quick(-1), quick(1)),
      h('div', { class: 'mdays' }, [0, 1, 2, 3, 4, 5, 6].map(i => { const n = info(i), cur = i === placeDay(x, wk.today);
        return h('button', { class: 'mday' + (cur ? ' cur' : '') + (pick === i ? ' sel' : '') + (n.issues.length && !n.off ? ' warn' : ''), disabled: n.off ? '' : null, 'aria-pressed': pick === i ? 'true' : 'false', 'aria-label': weekday(n.iso) + ' ' + shortDate(n.iso) + (cur ? ', jetzt' : n.other ? ', tauscht mit ' + n.other.label : '') + (n.issues.length && !n.off ? ', mit Hinweis' : ''), onclick: () => { pick = i; draw(); } },
          h('span', { class: 'wl' }, 'MDMDFSS'[i]), h('span', { class: 'wn' }, String(+n.iso.slice(8, 10))), n.off ? null : n.other ? icon('move', 'mi') : h('i', { class: 'mdot' })); })),
      p ? [h('div', { class: 'mto' }, icon('right'), h('strong', {}, weekday(p.iso) + ' ' + shortDate(p.iso)), p.other ? h('span', { class: 'small muted' }, 'tauscht mit ' + p.other.label) : null),
        p.issues.map(t => h('div', { class: 'fact warnt' }, icon('info'), h('span', {}, t))),
        h('button', { class: 'primary', 'aria-label': p.other ? 'Tauschen' : 'Verschieben', onclick: () => applyChange(wk, { label: x.label, sport: x.sport, from: addDays(wk.w.from, fi), to: p.iso, swap: p.other ? p.other.label : null, issues: p.issues }) }, icon('move'), p.other ? 'Tauschen' : 'Verschieben'),
        p.chain ? [h('div', { class: 'mto alt' }, icon('right'), h('span', { class: 'small muted' }, 'oder: ' + p.chain.map(k => k.it.label + ' auf ' + weekday(addDays(wk.w.from, k.to))).join(', '))),
          p.chainIssues.map(t => h('div', { class: 'fact warnt' }, icon('info'), h('span', {}, t))),
          h('button', { class: 'pill wide', 'aria-label': 'Mit verschieben', onclick: () => applyChanges(wk, p.chain.slice().reverse().map(k => ({ label: k.it.label, sport: k.it.sport, from: addDays(wk.w.from, k.it.day), to: addDays(wk.w.from, k.to), swap: null, issues: [] }))
            .concat([{ label: x.label, sport: x.sport, from: addDays(wk.w.from, fi), to: p.iso, swap: null, issues: p.chainIssues }])) }, icon('right'), 'Mit verschieben')] : null]
        : h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'mdot' }), 'frei'), h('span', {}, icon('move'), 'Tausch'), h('span', {}, h('i', { class: 'mdot w' }), 'Hinweis')),
      h('p', { class: 'center' }, h('button', { class: 'link danger', 'aria-label': 'Diese Woche streichen', onclick: (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.replaceChildren(icon('trash'), (x.key ? 'Schlüsseleinheit ' : '') + 'wirklich streichen?'); return; }
        applyChange(wk, { label: x.label, sport: x.sport, from: addDays(wk.w.from, fi), to: null, swap: null, issues: x.key ? ['Schlüsseleinheit gestrichen'] : [] }); } }, icon('trash'), 'Diese Woche streichen'))));
  };
  draw();
  sheet(x.label + ' verschieben', box);
}
function moveBtn(x, wk) { return wk && wk.planned && x && !x.done && !x.info && x.day != null ? h('button', { class: 'pill wide move', 'aria-label': x.label + ' verschieben', onclick: () => moveSheet(x, wk) }, icon('move'), 'Verschieben') : null; }
function weekSheet(wk) {            // Zahl der Einheiten für die Woche wünschen; geplant wird sie von Chad
  const d = draftOf(wk.w.id), cnt = (sp) => wk.items.filter(x => x.sport === sp && !x.opt && !x.extra).length;
  const have = { strength: cnt('strength'), run: cnt('run') }, book = (appdata && appdata.drafts && appdata.drafts[wk.w.id]) || {};
  const cur = Object.assign({}, book.wish || {}, d.wish || {}), w = { strength: cur.strength != null ? cur.strength : (wk.planned ? have.strength : 4), run: cur.run != null ? cur.run : (wk.planned ? have.run : 2) }, box = h('div', {});
  const changes = d.changes.slice(-6).reverse(), av = availMap(wk.w), order = ['full', 'short', 'one', 'none'];
  const draw = () => box.replaceChildren(h('div', {},
    h('div', { class: 'metas' }, wk.planned ? [chip('dumbbell', String(have.strength)), chip('run', String(have.run)), chip(null, 'geplant')] : chip('calendar', 'Plan kommt Sonntagabend')),
    stepper('dumbbell', 'Krafteinheiten', String(w.strength), () => { w.strength = Math.max(0, w.strength - 1); draw(); }, () => { w.strength = Math.min(7, w.strength + 1); draw(); }, null, ''),
    stepper('run', 'Läufe', String(w.run), () => { w.run = Math.max(0, w.run - 1); draw(); }, () => { w.run = Math.min(6, w.run + 1); draw(); }, null, ''),
    h('div', { class: 'kicker sep' }, icon('clock'), 'Zeit je Tag'),
    h('div', { class: 'mdays' }, [0, 1, 2, 3, 4, 5, 6].map(i => { const iso = addDays(wk.w.from, i), st = av[i];
      return h('button', { class: 'mday av-' + st, disabled: iso < today() ? '' : null, 'aria-label': weekday(iso) + ' ' + shortDate(iso) + ': ' + AVAIL[st][1], onclick: () => { av[i] = order[(order.indexOf(st) + 1) % 4]; draw(); } },
        h('span', { class: 'wl' }, 'MDMDFSS'[i]), h('span', { class: 'wn' }, String(+iso.slice(8, 10))), AVAIL[st][0] ? icon(AVAIL[st][0], 'mi') : h('i', { class: 'mdot' })); })),
    h('div', { class: 'legend' }, ['short', 'one', 'none'].map(k => h('span', {}, icon(AVAIL[k][0]), AVAIL[k][1]))),
    h('button', { class: 'primary', 'aria-label': 'Wunsch senden', onclick: () => {
      if (!wk.planned || cur.strength != null || cur.run != null || w.strength !== have.strength || w.run !== have.run) d.wish = { strength: w.strength, run: w.run };
      d.avail = {}; av.forEach((st, i) => { if (st !== 'full') d.avail[addDays(wk.w.from, i)] = st; });
      saveDraft(d); closeSheet(); render(); toast('Gesendet'); flush(); } }, icon('check'), 'Senden'),
    h('div', { class: 'fact soft' }, icon('clock'), h('span', {}, 'Chad plant neu: täglich 19:15')),
    changes.length ? [h('div', { class: 'kicker sep' }, 'Deine Änderungen'), changes.map(c => h('div', { class: 'recline' }, h('span', { class: 'grow' }, c.label + ': ' + weekday(c.from) + (c.to ? ' → ' + weekday(c.to) : ' gestrichen') + (c.swap ? ' (Tausch mit ' + c.swap + ')' : '')),
      c.fail ? h('span', { class: 'small warnt' }, c.fail) : icon(c.ok ? 'check' : 'cloud', c.ok ? 'okc' : 'faint')))] : null));
  draw();
  sheet('KW ' + isoWeek(wk.w.from) + ' · Einheiten', box);
}
function labelMatch(title, label) { return !!title && !!label && title.toLowerCase().startsWith(label.toLowerCase()); }
function placeDay(x, td) { return (!x.done && x.day < td && x.altDay != null && x.altDay >= td) ? x.altDay : x.day; }
function nextUp(withToday) {       // was als Nächstes ansteht: erst der Wochenplan, dann die nächste Krafteinheit, dann der Block
  const wk = weekItems(), td = today(), meta = cockpit && cockpit.data && cockpit.data['cockpit/meta'];
  if (wk) {
    const open = wk.items.filter(x => !x.done && (withToday ? placeDay(x, wk.today) >= wk.today : placeDay(x, wk.today) > wk.today));
    if (open.length) { const d = Math.min(...open.map(x => placeDay(x, wk.today))); return { date: addDays(wk.w.from, d), items: open.filter(x => placeDay(x, wk.today) === d) }; }
  }
  const st = planStrength(), ca = planCardio();
  if (ca && ca.title && ca.date && ca.date > td && !fitOff(ca.sport || 'other', ca.date)) return { date: ca.date, items: [{ sport: ca.sport || 'other', label: cardioLabel(ca), text: ca.text }] };
  if (st && st.upcoming && st.upcoming.date > td) return { date: st.upcoming.date, items: [{ sport: 'strength', label: st.upcoming.title }] };
  if (st && st.date && st.date > td && !fitGone(st.title, st.date)) return { date: st.date, items: [{ sport: 'strength', label: st.title }] };
  const seg = meta && meta.block && (meta.block.segments || []).find(x => x.from > td);
  if (seg) return { date: seg.from, items: [{ sport: 'other', info: true, label: seg.deload ? 'Deload-Woche' : meta.block.name + ' · ' + seg.label }] };
  if (meta && meta.block && meta.block.next && meta.block.next.date > td) return { date: meta.block.next.date, items: [{ sport: 'other', info: true, label: meta.block.next.label }] };
  return null;
}
function cardioLabel(c) {          // „Lauf 1“ statt des Zellentexts aus dem Wochenplan
  const wk = weekItems();
  const di = wk ? dayDiff(wk.w.from, c.date || today()) : -1, it = wk && wk.items.find(x => x.sport === c.sport && !x.done && (x.day === di || x.altDay === di));
  return (it && it.label) || (/^(nur\s+)?falls\b|^optional\b/i.test(c.title || '') ? (SPORT[c.sport] || SPORT.other)[1] : c.title) || 'Ausdauer';
}
function planMinutes(plan) { const t = (plan && plan.timeline) || []; return t.length ? Math.max(...t.map(x => x.to || 0)) : null; }

function workSet(w, rir) { return { set_type: 'work', weight_kg: w, reps: null, rir_min: rir ? rir.lo : null, rir_max: rir ? rir.hi : null, note: '', done: false }; }
function exerciseFromPlan(e) {
  const load = parseLoad(e.load), rir = parseRir(e.rir), hm = HOLD_RE.exec(e.sets || ''), k = hm && /^min/i.test(hm[3]) ? 60 : 1, pr = parseReps(e.sets), reps = pr ? { lo: pr.lo * k, hi: pr.hi * k } : null;
  const sets = parseWarm(e.warm).map(w => ({ set_type: 'warmup', weight_kg: w.w, reps: w.r, done: false }));
  for (let i = 0; i < (e.nsets || 3); i++) sets.push(workSet(load, rir));
  return { exercise: e.n, planned: { sets: e.sets || '', load: e.load || '', rir: e.rir || '', rest: e.restSec || undefined }, repsLo: reps ? reps.lo : null, repsHi: reps ? reps.hi : null,
           opt: !!e.opt, group: e.g || '', restSec: e.restSec || 0, cue: e.cue || '', alt: e.alt || [], swapped_from: null, swap_reason: null, note: '', sel: null, planW: load, sets };
}
function exerciseFromHistory(name) {
  const last = lastSession(name), work = last ? last.sets.filter(s => s[3] === 'w') : [];
  const n = work.length ? Math.min(work.length, 6) : 3, w = work.length ? work[0][0] : null;
  const sets = []; for (let i = 0; i < n; i++) sets.push(workSet(w, null));
  return { exercise: name, planned: { sets: '', load: '', rir: '' }, repsLo: null, repsHi: work.length ? work[0][1] : null, opt: false, group: '', restSec: rests[name] != null ? rests[name] : 120, cue: '', alt: [],
           swapped_from: null, swap_reason: null, note: '', sel: null, planW: w, sets };
}
/* Fokus der Einheit: ein Satz aus dem Plan (Zeile „Fokus: …“, docs/agents.md 4.2 im Daten-Repo). Steht eine Pause dazwischen, die
   der Plan noch nicht kennt, passt er nicht mehr und bleibt weg. */
function planFocus(plan) { return !plan || !plan.focus || planDone(plan) || fitFirstBack(plan) || (backDue() && !planReduced(plan)) ? '' : plan.focus; }
function focusLine(t) { return t ? h('div', { class: 'focusline' }, icon('target'), h('span', {}, t)) : null; }
function startSession(plan) {
  if (isPc()) return;                      // Training läuft nur am Handy
  if (active) { toast('Es läuft schon eine Einheit'); return; }
  if (plan && planDone(plan)) { toast('Schon abgeschlossen'); return; }
  const now = new Date(), title = plan ? plan.title : 'Freie Einheit', gap = backDue();
  active = {
    id: today() + '-' + slug(title) + '-' + rand4(), date: today(), title, free: !plan, plan: plan ? { title: plan.title, date: plan.date || null } : null,
    started_at: isoLocal(now), startedMs: now.getTime(), step: 0, rest: null, plannedMin: planMinutes(plan),
    intro: (plan && plan.intro) || '', focus: planFocus(plan), hints: (plan && plan.hints) || [], checkpoint: (plan && plan.checkpoint) || '',
    warmup: ((plan && plan.warmup) || []).map(t => ({ t, on: false })), cooldown: (plan && plan.cooldown) || [],
    exercises: ((plan && plan.ex) || []).map(exerciseFromPlan),
  };
  ((plan && plan.timeline) || []).forEach(x => { const n = blockName(x.label), e = active.exercises.find(y => y.exercise === n) || active.exercises.find(y => blockName(y.exercise) === n); if (e && x.to > x.from) e.planned.min = x.to - x.from; });      // geplante Minuten je Übung aus dem Zeitrahmen
  timeInit(plan);
  if (plan && fitTired()) { active.fit = 'tired'; applyCut(4); } else if (fitFirstBack(plan)) { active.fit = 'back'; applyCut(3); } else if (plan && gap && !planReduced(plan)) { active.fit = 'gap'; active.gapDays = gap.days; applyCut(4); }
  saveActive(); view = 'session'; vt(render, null); keepAwake(); armAlerts();
  if (active.plannedMin) setTimeout(() => { if (active && view === 'session' && !anySetDone()) timeSheet(true); }, 450);     // passt die geplante Zeit heute?
}
function saveActive() { store.set(LS.active, active); shellSync(); }
function anySetDone() { return !!active && active.exercises.some(e => e.sets.some(x => x.done)); }
function discardActive(quiet) { clearInterval(restTick); clearInterval(holdTick); clearNotify(); active = null; store.del(LS.active); shellSync(); if (!quiet) toast('Verworfen'); }
function leaveSession() {          // eine freie Einheit ohne einen einzigen Satz war nur ein Blick hinein
  if (active && active.free && !anySetDone()) discardActive(true);
  homeOff = 0; homeDay = null; show('home');
}
function lastDoneMs() { let t = 0; if (active) for (const e of active.exercises) for (const x of e.sets) if (x.done && x.done_at) t = Math.max(t, Date.parse(x.done_at) || 0); return t; }
function sessionMinutes() {        // liegt der letzte Satz länger zurück (Einheit blieb offen), zählt die Zeit bis zu ihm
  const last = lastDoneMs(), end = last && Date.now() - last > 20 * 60000 ? last + 2 * 60000 : Date.now();
  return Math.max(1, Math.round((end - active.startedMs) / 60000));
}
function exportSession(extra) {
  return {
    schema: 'chad.session/1', id: active.id, date: active.date, sport: 'strength', title: extra.title || active.title, plan: active.plan ? Object.assign({}, active.plan, { min: active.plannedMin || undefined, warm: active.warmMin || undefined }) : active.plan,
    started_at: active.started_at, ended_at: isoLocal(new Date()), duration_min: extra.duration_min, srpe: extra.srpe, note: extra.note, pain: extra.pain, pain_at: extra.pain_at,
    exercises: active.exercises.filter(e => e.sets.some(s => s.done)).map(e => ({
      exercise: e.exercise, planned: e.planned, swapped_from: e.swapped_from, swap_reason: e.swap_reason, note: e.note, unit: timedOf(e) ? 's' : undefined, cut: e.sets.filter(s => s.set_type === 'work' && s.optl && !s.done).length || undefined, carry: e.carry && e.carry.w != null ? { from: e.carry.from, plan_kg: e.carry.planW, start_kg: e.carry.w, why: e.carry.why } : undefined,
      sets: e.sets.filter(s => s.done).map(s => s.set_type === 'warmup'
        ? { set_type: 'warmup', weight_kg: s.weight_kg || 0, reps: s.reps, done_at: s.done_at || null, done: true }
        : { set_type: 'work', weight_kg: s.weight_kg || 0, reps: s.reps, rir_min: s.rir_min, rir_max: s.rir_max, note: holdNote(e, s) || s.note || '', target_reps: s.goal == null ? null : s.goal, adjusted: s.adj || 0, done_at: s.done_at || null, done: true }),
    })),
    skipped: (() => { const l = active.exercises.filter(e => !e.sets.some(s => s.done) && e.planned && e.planned.sets).map(e => ({ exercise: e.exercise, sets: e.planned.sets, opt: e.opt || undefined, cut: e.sets.some(s => s.set_type === 'work') && e.sets.every(s => s.set_type !== 'work' || s.optl) || undefined })); return l.length ? l : undefined; })(),
    time: active.budget || active.cut ? { plan_min: active.plannedMin || null, budget_min: budgetMin(), cut: active.cut || 0, cut_label: cutName(active.cut || 0) } : undefined,
    fit: active.fit === 'tired' && active.cut === 4 ? 'tired' : active.fit === 'back' && active.cut === 3 ? 'back' : active.fit === 'gap' && active.cut === 4 ? 'gap' : undefined,
    app: { version: APP_VERSION },
  };
}

// ---------- Bildschirm wach halten ----------
let wake = null;
async function keepAwake() {
  if (shellHas('awake')) { shellAwake(); return; }
  try { if ('wakeLock' in navigator && view === 'session' && document.visibilityState === 'visible') wake = await navigator.wakeLock.request('screen'); }
  catch (e) { /* nicht erlaubt: egal */ }
}

// ---------- Rahmen ----------
const TABS = [['home', 'home', 'Heute'], ['calendar', 'calendar', 'Kalender'], ['exercises', 'chart', 'Fortschritt'], ['settings', 'sliders', 'Einstellungen']];
/* Am PC (Maus statt Finger) lässt sich kein Training starten, dafür ist das Handy da (John 28.12.2026). In breiten Fenstern steht
   das Menü links, und die Übersichten bekommen Spalten; schmale Fenster und das Handy sehen die Handy-Ansicht. */
const MOUSE = window.matchMedia('(hover: hover) and (pointer: fine)'), WIDE = window.matchMedia('(min-width: 1000px)');
function isPc() { return !window.chadShell && MOUSE.matches; }
function desk() { return isPc() && WIDE.matches; }
[MOUSE, WIDE].forEach(m => m.addEventListener('change', () => render()));
/* Lange Seiten stehen am PC in zwei Spalten: Die Reihenfolge bleibt, geteilt wird dort, wo beide etwa gleich lang sind, am liebsten
   vor einer Überschrift. Lädt etwas nach (Aufzeichnung), wird neu geteilt. */
const SPLIT = ['p-ins', 'p-all', 'p-goals', 'p-sport', 'done', 'mon', 'calsport'];
function deskSplit() {
  const page = document.querySelector('#app > .page'); if (!desk() || !page || !SPLIT.includes(document.body.dataset.page)) return;
  const was = page.querySelector('.cols'); if (was) { was.replaceWith(...[...was.children].flatMap(c => [...c.childNodes])); page.classList.remove('split'); }
  const sw = page.querySelector(':scope > .swipebox'), box = sw && page.children.length === 2 ? sw : page, kids = [...box.children].slice(box === page ? 1 : 0);
  if (kids.length < 3 || page.offsetHeight < window.innerHeight * 1.05) return;
  const isHead = (k) => k.matches('.kicker, h2'), top = kids[0].getBoundingClientRect().top, end = box.getBoundingClientRect().bottom, cuts = []; let bot = top;
  kids.forEach((k, i) => {
    const r = k.getBoundingClientRect(); if (!r.height) return;
    if (i && !isHead(kids[i - 1])) cuts.push({ i, long: Math.max(bot - top, end - r.top), head: isHead(k) });
    bot = r.bottom;
  });
  if (!cuts.length) return;
  const best = (l) => l.reduce((x, y) => y.long < x.long ? y : x), any = best(cuts), heads = cuts.filter(x => x.head), cut = heads.length && best(heads).long <= any.long * 1.4 ? best(heads) : any;
  page.classList.add('split'); box.append(h('div', { class: 'cols' }, h('div', { class: 'col' }, kids.slice(0, cut.i)), h('div', { class: 'col side' }, kids.slice(cut.i))));
}
function tabbar() {
  const cur = view === 'exercise' ? (backTo === 'calendar' ? 'calendar' : backTo === 'preview' || backTo === 'done' ? 'home' : 'exercises') : view === 'preview' ? 'home' : view === 'day' ? dayFrom : view === 'push' ? 'settings' : view === 'done' ? (doneBack === 'day' ? dayFrom : doneBack) : ['checkin', 'finish', 'cheer'].includes(view) ? 'home' : view;
  return h('nav', { class: 'tabbar', 'aria-label': 'Bereiche' }, TABS.map(([v, ic, label]) =>
    h('button', { class: 'tab' + (cur === v ? ' on' : ''), 'aria-label': label, 'aria-current': cur === v ? 'page' : null, onclick: () => tabTap(v) }, cur === v ? h('i', { class: 'tabpill' }) : null, icon(ic), h('span', { class: 'tab-l' }, label))));
}
/* Ein Symbol der Leiste führt immer auf die Übersicht seines Reiters, auch von einer Unterseite oder aus einem anderen Reiter.
   Wer schon dort ist, kommt an den Seitenanfang. */
function tabTap(v) {
  const root = view === v && (v === 'home' ? !homeOff && (!homeDay || homeDay === today()) : v === 'calendar' ? !monKey && !calSport && (!calYM || calYM === today().slice(0, 7)) && (!calDay || calDay === today()) : v === 'exercises' ? prog.lvl === 'hub' : true);
  if (root && window.scrollY > 4) { window.scrollTo({ top: 0, behavior: motionOn() ? 'smooth' : 'auto' }); return; }
  if (v === 'home') { homeOff = 0; homeDay = null; }
  monKey = null; monFrom = 'calendar'; dayKey = null; dayFrom = 'home'; insFrom = null;
  calDay = calSport = calBackY = null; liftAll = false;
  if (v === 'calendar') calYM = null;
  if (v === 'exercises') { prog = { lvl: 'hub', g: '', sport: prog.sport, goal: '' }; exQuery = ''; medalMore = false; }
  show(v, null);
}
let ringDraw = null, revealTimer = null, slideDir = '';
function render() {
  const root = document.getElementById('app'), foot = document.getElementById('foot');
  closeSheet(); ringDraw = null; holdDraw = null; clearTimeout(revealTimer); document.body.classList.toggle('desk', desk());
  if (!cfg) { foot.replaceChildren(); document.body.dataset.view = 'connect'; return root.replaceChildren(viewConnect()); }
  if ((view === 'session' && !active) || (view === 'finish' && !active && !fin) || (view === 'preview' && !previewPlan())) view = 'home';
  if (view !== 'finish' && fin) fin = null;
  if (view !== 'cheer') { cheer = null; const c = document.getElementById('confetti'); if (c) c.remove(); }
  if (view === 'exercise' && !exName) view = 'exercises';
  if (view !== 'session' && wake) { wake.release().catch(() => {}); wake = null; }
  shellAwake(); shellSync();
  const ctx = [view, prog.lvl, prog.g, prog.sport, prog.goal, prog.gear, exName, homeOff].join('|'); if (ctx !== fxCtx) { fxCtx = ctx; seenFx.clear(); }
  if (view === 'year' && !yearDoc()) view = 'home';
  if (view === 'day' && (!dayKey || !dayKeys().concat(today()).includes(dayKey))) view = 'home';
  const views = { year: viewYear, home: viewHome, preview: viewPreview, session: viewSession, finish: viewFinish, cheer: viewCheer, done: viewDone, checkin: viewCheckin, calendar: viewCalendar, day: viewDay, exercises: viewExercises, exercise: viewExercise, settings: viewSettings, push: viewPush, connect: viewConnect };
  root.replaceChildren((views[view] || viewHome)());
  if (view === 'session') foot.replaceChildren(sessionNav());
  else if (view === 'preview' && !isPc()) foot.replaceChildren(previewNav());
  else if ((desk() ? ['connect', 'year'] : ['finish', 'cheer', 'done', 'checkin', 'connect', 'year']).includes(view)) foot.replaceChildren();
  else foot.replaceChildren(tabbar());
  document.body.dataset.view = view; document.body.dataset.page = view === 'exercises' ? 'p-' + prog.lvl : view === 'calendar' ? (monKey ? 'mon' : calSport ? 'calsport' : 'calendar') : view;      // Spalten am PC
  deskSplit();
  justSet.clear();
  if (view === 'home') { clearTimeout(medalT); medalT = setTimeout(medalInbox, 500); }
}
let medalT = 0;
function show(v, key) { view = v; nav(key); }

// ---------- Verbindung ----------
function viewConnect() {
  const repo = h('input', { id: 'repo', value: (cfg && cfg.repo) || DEFAULT_REPO, autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false', 'aria-label': 'Daten-Repo' });
  const token = h('input', { id: 'token', type: 'password', value: (cfg && cfg.token) || '', autocomplete: 'off', placeholder: 'Token', 'aria-label': 'Zugriffstoken' });
  const msg = h('p', { class: 'err' });
  const btn = h('button', { class: 'primary', onclick: async () => {
    const r = repo.value.trim(), t = token.value.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(r)) { msg.textContent = 'Repo als Konto/Name angeben.'; return; }
    if (!t) { msg.textContent = 'Token fehlt.'; return; }
    const before = cfg; cfg = { repo: r, token: t };
    btn.disabled = true; msg.className = 'muted'; msg.textContent = 'Prüfe …';
    try { await fetchData(); store.set(LS.cfg, cfg); view = 'home'; render(); flush(); }
    catch (e) { cfg = before; btn.disabled = false; msg.className = 'err'; msg.textContent = e instanceof TypeError ? 'Keine Verbindung zu GitHub.' : e.message; }
  } }, 'Verbinden');
  return h('div', { class: 'page narrow' },
    cfg ? h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => show('settings'), 'bare')) : null,
    h('h1', {}, 'Verbinden'),
    h('label', { for: 'repo' }, 'Daten-Repo'), repo,
    h('label', { for: 'token' }, 'Token'), token,
    h('p', {}, h('button', { class: 'link', onclick: () => sheet('Token erzeugen', h('ol', { class: 'plain' },
      h('li', {}, 'Auf GitHub im Konto des Daten-Repos anmelden.'),
      h('li', {}, 'Settings → Developer settings → Personal access tokens → Fine-grained tokens.'),
      h('li', {}, 'Nur das Daten-Repo auswählen.'),
      h('li', {}, 'Permissions → Contents: „Read and write“.'),
      h('li', {}, 'Ablaufdatum setzen, erzeugen, hier einfügen.')),
      h('p', { class: 'small muted' }, 'Der Token bleibt auf diesem Gerät.')) }, icon('info'), 'Token')),
    msg, btn);
}

// ---------- Heute ----------
function syncDot() {
  const n = outbox().length, old = !cockpit || Date.now() - Date.parse(cockpit.fetchedAt) > 30 * 60000 || planStale();
  return h('button', { class: 'ib bare sync' + (n || old ? ' warn' : ''), 'aria-label': (n ? n + ' warten auf Übertragung' : old ? 'Plan veraltet' : 'Alles übertragen') + ', neu laden',
    onclick: () => { if (n) flush(true); refresh(true, true); } }, icon('cloud'), n ? h('span', { class: 'badge' }, String(n)) : null);
}
function hintIcon(l) { const t = (l || '').toLowerCase(); return /schulter|ellbogen|arm/.test(t) ? 'g_shoulders' : /knie|bein|wade|achilles/.test(t) ? 'g_legs' : /readiness|energie|schlaf|check-in/.test(t) ? 'gauge' : /48|last|erhol/.test(t) ? 'flame' : /supers/.test(t) ? 'swap' : /lauf|gate|spike/.test(t) ? 'run' : /zeit|dauer|pause/.test(t) ? 'clock' : /puls|hf|zone/.test(t) ? 'pulse' : 'info'; }
function hintState(t) { return /(→|:)\s*(grün|gruen)/i.test(t) ? 'ok' : /(→|:)\s*gelb/i.test(t) ? 'warn' : /(→|:)\s*rot/i.test(t) ? 'bad' : ''; }
function fold(ic, label, text, state, open) {
  return h('details', { class: 'fold', 'data-l': label.toLowerCase(), open: !!open }, h('summary', {}, icon(ic), h('span', { class: 'grow' }, label), state ? h('i', { class: 'sdot ' + state }) : null, icon('down', 'chev')), typeof text === 'string' ? h('p', {}, text) : h('div', { class: 'foldb' }, text));
}
function hintsSheet(src) {
  const intro = (src.intro || '').trim(), cut = intro.search(/[.!?]\s/), head = cut > 0 ? intro.slice(0, cut + 1) : intro, rest = cut > 0 ? intro.slice(cut + 2) : '';
  const hints = src.hints || [], solo = hints.length === 1 && !rest && !src.changed;
  sheet('Hinweise', head ? h('p', { class: 'lead' }, head) : null, h('div', { class: 'folds' }, src.changed ? fold('undo', 'Geändert' + (src.stand ? ' · ' + src.stand.replace(/^aktualisiert\s*/, '') : ''), src.changed, '', true) : null, rest ? fold('note', 'Aufbau', rest) : null, hints.map(x => fold(hintIcon(x.l), x.l || 'Hinweis', x.t || '', hintState(x.t || ''), solo))),
    src.checkpoint ? h('p', { class: 'small muted' }, src.checkpoint) : null);
}
function nameOf(t) { const m = /^(.*?)\s*\(([^()]+)\)\s*(.*)$/.exec(t || ''); return m && m[1] ? [(m[1] + ' ' + m[3]).trim(), m[2].replace(/,\s*/g, ' · ').replace(/^./, c => c.toUpperCase())] : [t || '', '']; }
function titleKids(t, cls, tag) { const [n, sub] = nameOf(t); return [h(tag || 'div', { class: cls }, n), sub ? h('div', { class: 'subt' }, sub) : null]; }
function planDay(plan) { return plan.date ? dayWord(plan.date) : ''; }
function entryMeta(x) { return [x.m != null ? Math.round(x.m) + '′' : '', x.k != null ? deNum(x.k) + ' km' : ''].filter(Boolean).join(' · '); }
function openEntry(x, iso) { if (x && x.id) openDone(x.id); else if (x && x.tr) routeSheet(x, iso); else showDay(iso); }
let wkSlide = '';
function weekNav(d) { const n = Math.max(-26, Math.min(1, homeOff + d)); if (n === homeOff) return; wkSlide = d > 0 ? 'l' : 'r'; homeOff = n; homeDay = null; render(); }
function weekStrip(wk, sel) {
  const sick = fitDays();
  const box = h('div', { class: 'wkbox' },
    h('div', { class: 'whead' }, iconBtn('left', 'Vorige Woche', () => weekNav(-1), 'bare sm', { disabled: homeOff <= -26 }),
      h('button', { class: 'wtitle', 'aria-label': homeOff < 0 ? 'Zur aktuellen Woche' : 'Einheiten der Woche einstellen', onclick: () => { if (homeOff < 0) { homeOff = 0; homeDay = null; render(); } else weekSheet(wk); } }, 'KW ' + isoWeek(wk.w.from) + ' · ' + (wk.w.from.slice(5, 7) === wk.w.to.slice(5, 7) ? shortDate(wk.w.from).slice(0, 3) : shortDate(wk.w.from)) + '–' + shortDate(wk.w.to),
        (() => { const ws = (draftOf(wk.w.id).wish || ((appdata && appdata.drafts && appdata.drafts[wk.w.id]) || {}).wish); return ws && ws.strength != null ? h('span', { class: 'tag' }, ws.strength + ' × Kraft') : icon('sliders', 'faint'); })()),
      iconBtn('right', 'Nächste Woche', () => weekNav(1), 'bare sm', { disabled: homeOff >= 1 })),
    h('div', { class: 'wstrip' + (wkSlide && motionOn() ? ' slide-' + wkSlide : ''), role: 'group', 'aria-label': 'Woche' }, [0, 1, 2, 3, 4, 5, 6].map(i => {
      const av = availMap(wk.w)[i], iso = addDays(wk.w.from, i), its = wk.items.filter(x => placeDay(x, wk.today) === i);
      return h('button', { class: 'wday' + (i === wk.today ? ' today' : '') + (iso === sel ? ' sel' : '') + (just('day:' + iso) ? ' pulse' : ''), 'aria-pressed': iso === sel ? 'true' : 'false', 'aria-label': weekday(iso) + ' ' + shortDate(iso) + ': ' + (its.map(x => x.label + (x.done ? ' erledigt' : '')).join(', ') || 'nichts geplant') + (av !== 'full' ? ', ' + AVAIL[av][1] : ''), onclick: () => { if (homeDay === iso || (!homeDay && iso === sel)) return; homeDay = iso; vt(render, null); } },
        iso === sel ? h('i', { class: 'selring' }) : null,
        sick.includes(iso) ? icon('thermo', 'wav none') : av !== 'full' && iso >= today() ? icon(AVAIL[av][0], 'wav ' + av) : null,
        h('span', { class: 'wl' }, 'MDMDFSS'[i]), h('span', { class: 'wn' }, String(+iso.slice(8, 10))),
        h('span', { class: 'wmarks' }, its.length ? its.slice(0, 3).map(x => h('i', { class: 'wm ' + (SPORT[x.sport] ? x.sport : 'other') + (x.done ? ' done' : i < wk.today ? ' missed' : '') + (x.opt && !x.done ? ' opt' : '') }, x.done ? icon('check') : null)) : h('i', { class: 'wm none' })));
    })));
  wkSlide = '';
  swipeX(box, box.querySelector('.wstrip'), { canPrev: () => homeOff > -26, canNext: () => homeOff < 1, onPrev: () => weekNav(-1), onNext: () => weekNav(1) });       // wischen: nächste oder vorige Woche
  return box;
}
function itemSheet(x, iso, wk) {       // Krafteinheit, für die es noch keinen Plan mit Übungen gibt
  sheet(x.label || 'Einheit', h('div', { class: 'metas' }, iso ? chip('calendar', dayWord(iso)) : null, x.min && !x.info ? chip('clock', '~' + x.min + '′') : null, x.key ? chip('star', 'Schlüsseleinheit') : null, x.opt ? chip(null, 'optional') : null),
    x.sport === 'strength' && iso && iso >= today() ? h('div', { class: 'fact soft' }, icon('clock'), h('span', {}, 'Übungen folgen am Vorabend')) : null,
    x.text && x.text !== x.label ? h('p', { class: 'small muted' }, x.text) : null, moveBtn(x, wk));
}
function openItem(x, iso, wk) { const p = planFor(x, iso); if (p) openPreview(p); else if (x.sport === 'strength' || x.info || !wk) itemSheet(x, iso, wk); else cardioSheet(cardioInfo(x, iso, wk), wk); }
function nextCard(nx) {
  const wk = weekItems();
  return h('div', { class: 'next' }, h('div', { class: 'kicker' }, 'Als Nächstes · ' + dayWord(nx.date)),
    nx.items.slice(0, 3).map(x => h('button', { class: 'nrow', 'aria-label': 'Als Nächstes: ' + x.label, onclick: () => openItem(x, nx.date, wk) },
      h('span', { class: 'badge-ic sm ' + (x.sport === 'strength' ? '' : SPORT[x.sport] ? x.sport : 'other') }, icon(typeIcon(x.label, x.sport))),
      h('span', { class: 'grow' }, x.label), x.opt ? h('span', { class: 'tag' }, 'optional') : null,
      h('span', { class: 'small muted nowrap' }, x.km ? deNum(x.km[0]) + '–' + deNum(x.km[1]) + ' km' : ''))));
}
/* Was an einem Tag ansteht und was gemacht wurde, in den großen Kacheln der Startseite. compact: Wochenübersicht. */
function dayBlocks(iso, wk, compact) {
  const td = today(), isToday = iso === td, out = [], ents = dayEntries(iso), di = dayDiff(wk.w.from, iso);
  const open = wk.items.filter(x => !x.done && placeDay(x, wk.today) === di), past = iso < td;
  const plans = planList().map((p, i) => { const pd = planDone(p), pdate = pd ? null : planDate(p); return { p, pd, pdate, first: i === 0 }; });
  const here = plans.filter(o => !o.pd && o.pdate !== '' && (o.pdate ? (o.pdate === iso || (isToday && o.pdate < td)) : isToday && o.first));
  const live = (p) => !!active && !!active.plan && active.plan.title === p.title;
  const heroEntries = new Set();
  if (isToday && active) {
    const all = active.exercises.reduce((a, e) => a + e.sets.filter(x => x.set_type === 'work').length, 0), done = active.exercises.reduce((a, e) => a + e.sets.filter(x => x.set_type === 'work' && x.done).length, 0);
    const stale = active.date !== td, dup = active.plan ? planDone({ title: active.plan.title, date: active.plan.date }) : null;
    out.push(h('button', { class: 'hero live', 'aria-label': active.title + ' fortsetzen', onclick: () => { view = 'session'; render(); keepAwake(); armAlerts(); } },
      h('span', { class: 'badge-ic' }, icon(typeIcon(active.title))), h('div', { class: 'kicker' }, (stale ? 'Offen seit ' + weekday(active.date) + ' ' + shortDate(active.date) : 'Läuft') + ' · ' + done + '/' + all), titleKids(active.title, 'big'), h('span', { class: 'go' }, icon('play'))));
    out.push(h('div', { class: 'livebar' }, dup ? h('span', { class: 'small warnt grow' }, 'Schon erledigt (' + dayWord(dup.date) + ') → verwerfen') : h('span', { class: 'grow' }),
      h('button', { class: 'link danger', 'aria-label': 'Laufende Einheit verwerfen', onclick: (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.replaceChildren(icon('trash'), 'Wirklich verwerfen?'); return; } discardActive(); render(); } }, icon('trash'), 'Verwerfen')));
  }
  here.forEach(({ p: plan, pdate }) => {
    if (isToday && live(plan)) return;            // läuft gerade: steht oben als laufende Einheit
    const min = planMinutes(plan), st = standOf(plan), pre = /^Vorplan/.test(st);
    out.push(h('button', { class: compact ? 'tile wide' : 'hero', 'aria-label': plan.title + ' ansehen', 'data-vt': planKey(plan), onclick: () => openPreview(plan) },
      h('span', { class: 'badge-ic' + (compact ? ' sm' : '') }, icon(typeIcon(plan.title))),
      compact ? h('div', { class: 'grow' }, h('div', {}, nameOf(plan.title)[0]), h('div', { class: 'small muted' }, [nameOf(plan.title)[1], min ? '~' + min + '′' : ''].filter(Boolean).join(' · ')))
        : [h('div', { class: 'kicker' }, [dayWord(pdate || iso), min ? min + '′' : '', pre ? 'Vorplan' : ''].filter(Boolean).join(' · ')), titleKids(plan.title, 'big')],
      compact ? icon('right', 'faint') : h('span', { class: 'go' }, icon('right'))));
  });
  plans.forEach(({ p: plan, pd }) => {             // abgehakt: nicht neu startbar, nur noch ansehen und korrigieren
    if (!pd || pd.date !== iso || compact) return;
    const he = ents.find(x => x.s === 'strength' && !heroEntries.has(x) && (pd.id ? x.id === pd.id : x.t === plan.title)) || null;
    if (he) heroEntries.add(he);
    out.push(h('button', { class: 'hero done', 'aria-label': plan.title + ' erledigt, ansehen', 'data-vt': pd.id ? 'done:' + pd.id : null, onclick: () => openEntry({ id: pd.id }, pd.date) },
      h('span', { class: 'badge-ic ok' + (pd.id && just('fin:' + pd.id) ? ' pulse' : '') }, icon('check')),
      h('div', { class: 'kicker' }, ['Erledigt', dayWord(pd.date), he && he.m != null ? Math.round(he.m) + '′' : ''].filter(Boolean).join(' · ')),
      titleKids(plan.title, 'big'), h('span', { class: 'go ghosted' }, icon(pd.id ? 'note' : 'right'))));
  });
  open.forEach(x => {
    const str = x.sport === 'strength', sp = str ? '' : SPORT[x.sport] ? x.sport : 'other';
    if (str && (here.some(o => labelMatch(o.p.title, x.label)) || (isToday && active && labelMatch(active.title, x.label)))) return;      // steht schon oben
    const sub = [x.km ? deNum(x.km[0]) + '–' + deNum(x.km[1]) + ' km' : '', x.min ? '~' + x.min + '′' : '', past ? 'offen' : ''].filter(Boolean).join(' · ');
    if (str && !compact) out.push(h('button', { class: 'hero soft' + (past ? ' missed' : ''), 'aria-label': x.label + ' ansehen', onclick: () => openItem(x, iso, wk) },
      h('span', { class: 'badge-ic' }, icon(typeIcon(x.label))), h('div', { class: 'kicker' }, [dayWord(iso), sub].filter(Boolean).join(' · ')), h('div', { class: 'big' }, x.label), h('span', { class: 'go ghosted' }, icon('right'))));
    else out.push(h('button', { class: 'tile wide' + (past ? ' missed' : ''), 'aria-label': x.label + ' ansehen', onclick: () => openItem(x, iso, wk) },
      h('span', { class: 'badge-ic sm ' + sp }, icon(typeIcon(x.label, x.sport))),
      h('div', { class: 'grow' }, h('div', {}, x.label), h('div', { class: 'small muted' }, sub)), x.opt ? h('span', { class: 'tag' }, 'optional') : null, icon('right', 'faint')));
  });
  if (isToday && !wk.planned) {    // ohne Wochenplan: die nächste Ausdauereinheit aus dem Repo
    const c = planCardio();
    if (c && c.title && !cardioDone(c) && (!c.date || c.date <= td)) { const x = { sport: c.sport || 'other', label: cardioLabel(c), text: c.text }, sp = SPORT[x.sport] ? x.sport : 'other';
      out.push(h('button', { class: 'tile wide', 'aria-label': x.label + ' ansehen', onclick: () => cardioSheet(cardioInfo(x, c.date || td, wk)) }, h('span', { class: 'badge-ic sm ' + sp }, icon(typeIcon('', x.sport))), h('div', { class: 'grow' }, x.label), icon('right', 'faint'))); }
  }
  ents.filter(x => !heroEntries.has(x)).forEach(x => {
    const sp = SPORT[x.s] ? x.s : 'other', ask = needsRating(x, iso);
    out.push(h('button', { class: 'tile wide donerow', 'aria-label': (x.t || SPORT[sp][1]) + (ask ? ' erledigt, Härte eintragen' : ' erledigt, ansehen'), 'data-vt': x.id ? 'done:' + x.id : null, onclick: () => ask ? rateEntry(x, iso) : openEntry(x, iso) },
      h('span', { class: 'badge-ic sm ' + (sp === 'strength' ? '' : sp) }, icon(typeIcon(x.t, x.s))),
      h('div', { class: 'grow' }, h('div', {}, x.t || SPORT[sp][1]), h('div', { class: 'small muted' }, entryMeta(x))), routeLine(x.tl, sp), ask ? h('span', { class: 'tag ask' }, 'Wie hart?') : null, icon('check', 'okc' + (x.id && just('fin:' + x.id) ? ' pulse' : ''))));
  });
  if (!out.length && !compact) out.push(h('div', { class: 'hero flat' }, h('span', { class: 'badge-ic other' }, icon('moon')), h('div', { class: 'big muted' }, past ? 'Nichts eingetragen' : 'Frei')));
  return out;
}
function viewHome() {
  const meta = cockpit && cockpit.data && cockpit.data['cockpit/meta'], td = today(), wk = weekData(homeOff);
  const sel = homeDay || (homeOff === 0 ? td : null), onToday = sel === td;
  const head = sel ? new Date(sel + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }) : (homeOff < 0 ? 'Vergangene Woche' : 'Kommende Woche');
  const kids = [h('div', { class: 'row spread' },
    h('div', {}, h('div', { class: 'kicker' }, head),
      onToday ? h('div', { class: 'hsub small muted' }, meta && meta.block ? meta.block.name + ' · ' + meta.block.week + '/' + meta.block.weeks : '')
        : h('button', { class: 'link back hsub', 'aria-label': 'Zurück zu heute', onclick: () => { const d = homeSel(), back = d && d > today() ? 'r' : 'l'; homeOff = 0; homeDay = null; daySlide = d ? back : ''; vt(render, null); } }, icon('undo'), 'Heute')), h('div', { class: 'row' }, onToday ? serieChip() : null, syncDot())),
    weekStrip(wk, sel)];
  const top = kids.splice(0), wide = desk(), side = wide ? [] : kids, wk0 = wide && homeOff ? weekData(0) : wk;       // am PC steht rechts immer, was heute gilt
  if (onToday || wide) side.push(fitCard(), nightCard(), styleHint(), dayCard(), backCard(wk0));
  if (homeOff < 0 && !homeDay) kids.push(recapCard(wk));
  if (sel) kids.push(dayBlocks(sel, wk, false));
  else {                           // andere Woche ohne gewählten Tag: alle Tage untereinander
    let any = false;
    for (let i = 0; i < 7; i++) { const iso = addDays(wk.w.from, i), bl = dayBlocks(iso, wk, true); if (bl.length) { any = true; kids.push(h('div', { class: 'kicker sep' }, weekday(iso) + ' ' + shortDate(iso)), bl); } }
    if (!any) kids.push(h('div', { class: 'hero flat' }, h('span', { class: 'badge-ic other' }, icon('calendar')), h('div', { class: 'big muted' }, homeOff > 0 ? 'Noch nicht geplant' : 'Keine Einträge')));
  }
  if (onToday || wide) {
    const nx = nextUp(false);
    if (new Date(td + 'T12:00').getDay() === 0 || (wk0.planned && wk0.items.some(x => !x.opt && !x.info) && wk0.items.filter(x => !x.opt && !x.info && !x.extra).every(x => x.done))) side.push(recapCard(wk0));
    side.push(backTile());
    side.push(gearHomeTile());
    side.push(monHomeTile());
    side.push(yearHomeTile());
    if (nx && onToday) kids.push(nextCard(nx));
    if (onToday) kids.push(h('div', { class: 'tiles ' + (isPc() ? 'two' : 'three') },
      h('button', { class: 'tile', 'aria-label': 'Check-in', onclick: () => show('checkin') }, icon(todayCheckin() ? 'check' : 'heart'), h('span', {}, 'Check-in')),
      active || isPc() ? null : h('button', { class: 'tile', 'aria-label': 'Freie Einheit', onclick: () => startSession(null) }, icon('dumbbell'), h('span', {}, 'Frei')),
      h('button', { class: 'tile', 'aria-label': 'Aktivität abhaken', onclick: () => sheet('Abhaken', h('div', { class: 'tiles three' }, ['run', 'ride', 'other'].map(k => h('button', { class: 'tile', 'aria-label': SPORT[k][1] + ' abhaken', onclick: () => startCheckoff(k, null) }, icon(SPORT[k][0]), h('span', {}, SPORT[k][1]))))) }, icon('check'), h('span', {}, 'Abhaken'))));
    side.push(complaintHome());
  }
  const box = h('div', { class: 'swipebox' + (daySlide && motionOn() ? ' slide-' + daySlide : '') }, kids); daySlide = '';
  const right = wide ? side.flat(2).filter(Boolean) : [];
  return h('div', { class: 'page' + (right.length ? ' pg2' : '') }, right.length ? [h('div', { class: 'col' }, top, box), h('aside', { class: 'col side', 'aria-label': 'Heute im Blick' }, right)] : [top, box]);
}
/* Ausdauereinheit aus dem Wochenplan, ergänzt um die Zielwerte der nächsten Einheit aus dem Repo, wenn es dieselbe ist. */
function cardioInfo(x, iso, wk) {
  const c = planCardio(), same = !!c && c.sport === x.sport && c.date === iso, tg = (l) => (same ? (c.targets || []).find(t => t.l === l) : null) || null;
  const d = tg('Distanz'), p = tg('Puls'), du = tg('Dauer'), w = tg('Leistung'), goal = (wk && wk.w.goals && wk.w.goals.run && wk.w.goals.run.text) || '';
  const hr = x.sport === 'run' ? goal.match(/Puls (\d+)\s*[–-]\s*(\d+)(?:[^;|]*?nie über (\d+))?/) : null, pace = x.sport === 'run' ? goal.match(/km 1[^;·|]*?(\d:\d\d(?:\s*[–-]\s*\d:\d\d)?)/) : null;
  const tags = [];
  ((x.text || '').match(/\(([^()]+)\)/g) || []).forEach(m => m.slice(1, -1).split(/[;,]/).forEach(t => { t = t.trim(); if (t && t.length <= 44) tags.push(t); }));
  const last = same && (c.last || []).length ? c.last : allDates().reverse().reduce((a, dt) => { if (a.length < 3 && dt <= today()) dayEntries(dt).forEach(e => { if (e.s === x.sport && a.length < 3 && (e.k || e.m)) a.push({ d: dt, km: e.k, min: e.m, srpe: e.r }); }); return a; }, []);
  const spike = d && (d.marks || []).find(m => /Spike/.test(m.l));
  return { x, iso, sport: x.sport, label: x.label, opt: !!x.opt, key: !!x.key, est: x.min || null,
    km: x.km || (d ? [d.lo, d.hi] : null), kmMax: x.max != null ? x.max : d ? d.max : null, spike: spike ? spike.v : null,
    hr: p ? [p.lo, p.hi] : hr ? [+hr[1], +hr[2]] : null, hrMax: p ? p.max : hr && hr[3] ? +hr[3] : null,
    min: du ? [du.lo, du.hi] : null, w: w ? [w.lo, w.hi] : null, wMax: w ? w.max : null,
    pace: pace ? pace[1].replace(/\s/g, '') : null, over: same ? c.over : null, tags, last, text: x.text || '', c: same ? c : null };
}
function targetCard(ic, cls, value, unit, max) {
  return h('div', { class: 'tcard ' + cls }, h('span', { class: 'tc-ic' }, icon(ic)), h('div', { class: 'tc-v' }, value, h('span', { class: 'tc-u' }, unit)),
    max != null ? h('div', { class: 'tc-max' }, icon('limit'), 'max ' + deNum(max)) : null);
}
function cardioSheet(ci, wk) {
  const sp = SPORT[ci.sport] ? ci.sport : 'other', rng = (a) => a[0] == null ? '≤ ' + deNum(a[1]) : deNum(a[0]) + '–' + deNum(a[1]);
  const cards = [ci.km ? targetCard('route', sp, rng(ci.km), 'km', ci.kmMax) : null, ci.min ? targetCard('clock', sp, rng(ci.min), 'min', null) : null,
    ci.w ? targetCard('bolt', sp, rng(ci.w), 'W', ci.wMax) : null, ci.hr ? targetCard('heart', 'hr', rng(ci.hr), 'bpm', ci.hrMax) : null].filter(Boolean);
  const facts = [ci.est && !ci.min ? ['clock', '~' + ci.est + '′'] : null, ci.pace ? ['gauge', 'km 1: ' + ci.pace + ' /km'] : null,
    ci.over && ci.hrMax ? ['heart', 'über ' + ci.hrMax + ': ' + ci.over] : null, ci.spike ? ['limit', 'Grenze ' + deNum(Math.round(ci.spike * 10) / 10) + ' km'] : null].filter(Boolean);
  sheet(ci.label,
    h('div', { class: 'row csh' }, h('span', { class: 'badge-ic ' + sp }, icon(typeIcon(ci.label, ci.sport))),
      h('div', { class: 'grow' }, h('div', { class: 'kicker' }, weekday(ci.iso) + ' ' + shortDate(ci.iso) + (ci.iso === today() ? ' · heute' : '')), h('div', { class: 'metas tight' }, ci.key ? chip('star', 'Schlüssel') : null, ci.opt ? chip(null, 'optional') : null))),
    cards.length ? h('div', { class: 'tcards n' + Math.min(cards.length, 3) }, cards) : null,
    ci.iso === today() && ci.x && ci.x.kind === 'hard' && fitTired() ? h('div', { class: 'fact' }, icon('moon'), h('span', {}, 'Müde gemeldet: heute locker statt hart, höchstens so lang wie geplant.')) : null,
    ci.x && ci.x.done ? null : linksPlanned({ sport: ci.sport, date: ci.iso, km: ci.km ? ci.km[1] : null, min: ci.est, label: ci.text || ci.label, kind: ci.x && ci.x.kind }),
    facts.length ? h('div', { class: 'facts' }, facts.map(([ic, t]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, t)))) : null,
    ci.sport === 'run' && ci.iso >= today() ? (() => { const it = gearNext(gearStats()); return it ? h('div', { class: 'fact' }, gearArt(it, 'xs'), h('span', {}, 'Dran: ' + it.name)) : null; })() : null,
    ci.tags.length ? h('div', { class: 'ctags' }, ci.tags.map(t => h('span', { class: 'tag' }, t))) : null,
    ci.last.length ? [h('div', { class: 'kicker sep' }, 'Zuletzt'), h('div', { class: 'lastrow' }, ci.last.map(l => h('div', { class: 'lastc' }, h('div', { class: 'small muted' }, weekday(l.d) + ' ' + shortDate(l.d)),
      h('div', { class: 'lc-v' }, l.km != null ? deNum(Math.round(l.km * 10) / 10) + ' km' : Math.round(l.min) + '′'), h('div', { class: 'small muted' }, [l.km != null && l.min ? Math.round(l.min) + '′' : '', l.hr ? '♥ ' + Math.round(l.hr) : ''].filter(Boolean).join(' · ')))))] : null,
    !cards.length && ci.text ? h('p', { class: 'small muted' }, ci.text) : null,
    moveBtn(ci.x, wk),
    ci.iso <= today() ? h('button', { class: 'primary', 'aria-label': 'Als erledigt abhaken', onclick: () => startCheckoff(ci.sport || 'other', { sport: ci.sport, date: ci.iso, title: ci.label, targets: ci.km ? [{ unit: 'km', lo: ci.km[0] }] : [], label: ci.label, est: ci.est }) }, icon('check'), 'Erledigt') : null);
}

// ---------- Vorschau ----------
function viewPreview() {
  const plan = previewPlan();
  if (!plan) return viewHome();
  const min = planMinutes(plan), nSets = (plan.ex || []).filter(e => !e.opt).reduce((a, e) => a + (e.nsets || 0), 0);
  const row = (e) => h('button', { class: 'prow' + (e.opt ? ' opt' : ''), 'data-vt': 'ex:' + resolveName(e.n).name, onclick: () => { exName = resolveName(e.n).name; backTo = 'preview'; show('exercise', 'ex:' + exName); } },
    gIcon(groupOf(e.n), 'xs c-' + groupOf(e.n)), h('span', { class: 'grow' }, e.n), (() => { const r = planReps(e), b = r && bandTag(resolveName(e.n).name, r.lo, r.hi); return b ? h('span', { class: 'tag' }, b) : null; })(), e.g ? h('span', { class: 'tag' }, e.g) : null, h('span', { class: 'small muted nowrap' }, (e.sets || '').replace(/\s/g, '')));
  return h('div', { class: 'page' },
    h('div', { class: 'row spread' }, iconBtn('left', 'Zurück', () => show('home', planKey(plan)), 'bare'),
      h('div', { class: 'row' }, (() => { const pi = !planDone(plan) && !active ? planItem(plan) : null; return pi ? iconBtn('move', plan.title + ' verschieben', () => moveSheet(pi.it, pi.wk), 'bare') : null; })(), (plan.intro || (plan.hints || []).length) ? iconBtn('info', 'Hinweise', () => hintsSheet(plan), 'bare') : null)),
    h('div', { class: 'pvcard', 'data-vt': planKey(plan) }, h('div', { class: 'row' }, h('span', { class: 'badge-ic' }, icon(typeIcon(plan.title))), h('div', { class: 'grow' }, titleKids(plan.title, 'exname', 'h1'))),
    h('div', { class: 'metas' }, chip('calendar', (() => { const pd2 = planDate(plan); return pd2 ? dayWord(pd2) : planDay(plan); })()), min ? chip('clock', min + '′') : null, chip('dumbbell', String((plan.ex || []).filter(e => !e.opt).length)), chip('layers', String(nSets)), (() => { const b = /schwer|leicht|heavy|volume/i.test(plan.title) ? '' : planBand(plan); return b ? chip('weight', b) : null; })(), planDone(plan) ? chip('check', '', 'ok') : null, (() => { const st = standOf(plan); return st && !planDone(plan) ? chip(/^Vorplan/.test(st) ? 'note' : 'undo', st.replace(/^aktualisiert/, 'neu')) : null; })())),
    focusLine(planFocus(plan)),
    planDone(plan) ? null : linksPlanned({ sport: 'strength', date: planDate(plan) || today(), names: (plan.ex || []).map(e => resolveName(e.n).name), ex: plan.ex, label: plan.title }),
    h('div', { class: 'plist' + (fresh('pv') ? ' rv-y' : '') }, (plan.ex || []).filter(e => !e.opt).map(row)),
    (plan.ex || []).some(e => e.opt) ? [h('div', { class: 'kicker sep' }, 'Add-ons'), h('div', { class: 'plist' }, plan.ex.filter(e => e.opt).map(row))] : null);
}
function previewNav() {
  const plan = previewPlan(), pd = planDone(plan), td = today();
  if (!plan) return h('nav', { class: 'stepnav' });
  if (pd) return h('nav', { class: 'stepnav' }, h('button', { class: 'primary quiet', 'aria-label': 'Erledigt, ansehen', onclick: () => openEntry({ id: pd.id }, pd.date) }, icon('check'), 'Erledigt'));
  if (active) {
    const same = active.plan && active.plan.title === plan.title;
    return h('nav', { class: 'stepnav' }, h('button', { class: 'primary' + (same ? '' : ' quiet'), 'aria-label': same ? 'Fortsetzen' : 'Laufende Einheit zuerst beenden', onclick: () => { if (same) { view = 'session'; render(); keepAwake(); armAlerts(); } else show('home'); } },
      icon(same ? 'play' : 'info', same ? 'fill' : ''), same ? 'Fortsetzen' : 'Erst „' + active.title + '“ beenden'));
  }
  const pdate = planDate(plan), early = !!pdate && pdate > td;
  return h('nav', { class: 'stepnav' }, h('button', { class: 'primary', 'aria-label': 'Starten', onclick: (ev) => {
    const b = ev.currentTarget;
    if (early && !b.dataset.sure) { b.dataset.sure = '1'; b.classList.add('warn'); b.replaceChildren(icon('play', 'fill'), 'Für ' + dayWord(pdate) + ' geplant. Jetzt starten?'); return; }
    startSession(plan);
  } }, icon('play', 'fill'), 'Start'));
}

// ---------- Einheit: ein Satz im Fokus ----------
function steps() { return (active.warmup.length ? [{ type: 'warmup' }] : []).concat(active.exercises.map(e => ({ type: 'ex', e }))); }
function stepDone(st) { return st.type === 'warmup' ? active.warmup.every(w => w.on) : st.e.sets.some(s => s.done) && st.e.sets.filter(s => s.set_type === 'work' && !s.optl).every(s => s.done); }
function stepOf(e) { return (active.warmup.length ? 1 : 0) + active.exercises.indexOf(e); }
function go(i) { const n = steps().length; active.step = Math.max(0, Math.min(n - 1, i)); saveActive(); render(); window.scrollTo(0, 0); }
function openSet(s) { return !s.done && !s.optl; }      // optl: aus Zeitgründen freigestellter Satz; er bleibt machbar, zählt aber nicht mehr mit
function curSet(e) { return (e.sel != null && e.sets[e.sel]) ? e.sel : e.sets.findIndex(openSet); }
function stepSize(e) { return gridOf(e.exercise)[0]; }
/* Gewichtsstufen je Übung aus dem Log (data/app.json: gr = [Schritt, Versatz], ws = benutzte Gewichte):
   Plus und Minus gehen zur nächsten Rasterstufe oder zum nächsten schon benutzten Gewicht, je nachdem was näher liegt. */
function gridOf(name) { const m = exMeta(name); if (m.gr) return m.gr; const q = equipOf(name); return [m.st || (q === 'dumbbell' ? 2 : 2.5), 0]; }
function nextWeight(name, w, dir) {      // „no“: Gewichte, die es am Gerät nicht gibt (data/load_steps.csv), werden übersprungen
  const no = exMeta(name).no || []; let x = stepWeight(name, w, dir);
  for (let i = 0; i < 5 && no.some(n => Math.abs(n - x) < 0.01); i++) x = stepWeight(name, x, dir);
  return x;
}
function stepWeight(name, w, dir) {
  const [st, o] = gridOf(name), ws = exMeta(name).ws || [], k = (w - o) / st, eps = 1e-6;
  const g = dir > 0 ? o + (Math.floor(k + eps) + 1) * st : o + (Math.ceil(k - eps) - 1) * st;
  const ob = dir > 0 ? ws.filter(x => x > w + eps) : ws.filter(x => x < w - eps);
  const n = ob.length ? (dir > 0 ? Math.min(g, Math.min(...ob)) : Math.max(g, Math.max(...ob))) : g;
  return Math.max(0, Math.round(n * 100) / 100);
}
function nearWeight(name, w, target) {     // die Stufe, die dem Ziel am nächsten liegt, mindestens eine Stufe weg von w
  const dir = target > w ? 1 : -1; let x = w, best = null;
  for (let i = 0; i < 30; i++) { const y = nextWeight(name, x, dir); if (y === x) break; x = y;
    if (best == null || Math.abs(x - target) < Math.abs(best - target)) best = x; if (dir > 0 ? x >= target : x <= target) break; }
  return best == null ? w : best;
}
function targetRir(e) { const p = parseRir(e.planned.rir); return p ? (p.lo + p.hi) / 2 : null; }
/* Vorschlag für die Folgesätze aus dem letzten erledigten Satz (rules/strength.md VI.1, In-Session-Protokoll):
   Reserve mehr als 1 über dem Ziel -> Last hoch; mehr als 1 darunter -> Last etwa 5 % runter; sonst halten.
   Wiederholungen unter dem Zielbereich zählen wie fehlende Reserve (7 bei 8–10 und RIR 2 entspricht RIR 1),
   Wiederholungen darüber wie zusätzliche. Innerhalb des Bereichs bei getroffener RIR bleibt die Last,
   und die Vorgabe für den nächsten Satz ist die zuletzt geschaffte Zahl. */
function suggest(e, s) {
  const t = targetRir(e), w = s.weight_kg || 0, st = stepSize(e), goal = s.goal != null ? s.goal : (e.repsHi != null ? e.repsHi : s.reps);
  const lo = e.repsLo != null ? e.repsLo : goal, hi = e.repsHi != null ? e.repsHi : goal;
  if (t == null || !w) return { w, reps: s.reps, adj: 0 };
  const a = s.rir_min == null ? t : (s.rir_min + s.rir_max) / 2, eq = a - Math.max(0, lo - s.reps) + Math.max(0, s.reps - hi);
  let nw = w, adj = 0;
  if (eq < t - 1) { nw = nearWeight(e.exercise, w, w * 0.95); adj = -1; }
  else if (eq > t + 1 && (nextWeight(e.exercise, w, 1) - w) / w <= 0.1) { nw = nearWeight(e.exercise, w, w * 1.04); adj = 1; }
  nw = Math.round(nw * 100) / 100;
  if (!adj) return { w, reps: Math.max(lo, Math.min(hi, s.reps)), adj: 0 };
  const e1 = w * (1 + (s.reps + a) / 30), est = nw > 0 ? Math.floor(30 * (e1 / nw - 1) - t - 1) : s.reps;   // Epley mit RIR, eine Wdh. Abzug für Ermüdung
  return { w: nw, reps: Math.max(lo, Math.min(hi, est)), adj };
}
/* Übertrag auf die nächste Übung derselben Hauptmuskelgruppe: Lagen die Arbeitssätze dort im Schnitt mehr als 1 RIR
   neben dem Ziel oder musste die App die Last ändern, startet die Folgeübung eine Stufe tiefer (etwa −5 %).
   Nach oben nur ein Hinweis; John entscheidet. Eine Setzung der App, in den Regeln steht dazu nichts. */
function carryFor(e) {
  const mus = (x) => { const m = exMeta(x.exercise); return m.m || m.g || ''; }, me = mus(e); if (!me || timedOf(e)) return null;
  let src = null, at = '';
  for (const x of active.exercises) { if (x === e || mus(x) !== me || timedOf(x)) continue;
    const d = x.sets.filter(t => t.set_type === 'work' && t.done && t.rir_min != null); if (d.length < 2 && !(d.length && x.sets.every(t => t.set_type !== 'work' || t.done))) continue;
    const last = d.map(t => t.done_at || '').sort().pop(); if (!src || last > at) { src = x; at = last; } }
  const t = src ? targetRir(src) : null; if (!src || t == null) return null;
  const d = src.sets.filter(x => x.set_type === 'work' && x.done && x.rir_min != null), lo = src.repsLo, hi = src.repsHi;
  const eq = d.map(x => (x.rir_min + x.rir_max) / 2 - (lo != null ? Math.max(0, lo - x.reps) : 0) + (hi != null ? Math.max(0, x.reps - hi) : 0)), mean = eq.reduce((a, b) => a + b, 0) / eq.length;
  const rir = d.reduce((a, x) => a + (x.rir_min + x.rir_max) / 2, 0) / d.length, low = d.some(x => x.adj < 0), up = d.some(x => x.adj > 0);
  const dir = mean < t - 1 || low ? -1 : mean > t + 1 || (up && !low) ? 1 : 0; if (!dir) return null;
  return { from: src.exercise, dir, why: 'RIR ' + deNum(Math.round(rir * 2) / 2) + ' statt ' + deNum(t) + (low ? ', Last gesenkt' : up && dir > 0 ? ', Last erhöht' : '') };
}
function carryPill(e) {            // Hinweis am ersten Arbeitssatz; Tipp stellt die Planlast wieder her bzw. nimmt die höhere Stufe
  const c = e.carry; if (!c || e.sets.some(x => x.set_type === 'work' && x.done)) return null;
  const nm = nameOf(c.from)[0], flip = (k) => () => { e[k] = !e[k]; e.sets.forEach(x => { if (x.set_type === 'work' && !x.done) x.mw = false; }); replan(e); saveActive(); render(); };
  if (c.dir < 0) return h('button', { class: 'pill wide carry', 'aria-label': e.carryOff ? 'Übertrag wieder anwenden' : 'Planlast wiederherstellen', onclick: flip('carryOff') }, icon('info'),
    h('span', { class: 'grow' }, e.carryOff ? 'Planlast · ' + nm + ' lief schwer (' + c.why + ')' : (c.w != null ? '−' + deNum(Math.round((c.planW - c.w) * 100) / 100) + ' kg' : 'Planlast') + ' wegen ' + nm + ' (' + c.why + ')'), icon(e.carryOff ? 'down' : 'undo'));
  return h('button', { class: 'pill wide carry', 'aria-label': e.carryUp ? 'Planlast wiederherstellen' : 'Eine Stufe mehr nehmen', onclick: flip('carryUp') }, icon('info'),
    h('span', { class: 'grow' }, e.carryUp ? '+' + deNum(Math.round((c.w - c.planW) * 100) / 100) + ' kg wegen ' + nm + ' (' + c.why + ')' : nm + ' lief leicht (' + c.why + '): eine Stufe mehr?'), icon(e.carryUp ? 'undo' : 'plus'));
}
/* Neues Rep-Ziel: Weicht der Korridor vom letzten Mal im selben Bereich ab, steht er vor dem ersten Arbeitssatz groß da
   (John hatte es zweimal überlesen). Der Wechsel zwischen schwer und leicht ist kein neues Ziel, solange beide Bereiche
   laufen; gab es den Bereich in den letzten zwölf Wochen nicht, schon. Ohne Plan zählt der erste Arbeitssatz. */
function goalNews(e) {
  const b = e.swapped_from || e.sets.some(x => x.set_type === 'work' && x.done) ? null : bandOfEx(e); if (!b) return null;
  const lo = e.repsLo, hi = e.repsHi, ref = lastInBand(e.exercise, b) || lastSession(e.exercise), w = ref ? ref.sets.filter(x => x[3] === 'w') : [], r = w.length ? w[0][1] : null, p = ref && ref.pr;
  const span = (a, z) => a === z ? String(a) : a + '–' + z;
  if (p) return p[0] === lo && p[1] === hi ? null : { now: span(lo, hi), was: span(p[0], p[1]), dir: Math.sign(lo + hi - p[0] - p[1]) };
  return r != null && (r > hi || r < lo) ? { now: span(lo, hi), was: String(r), dir: r > hi ? -1 : 1 } : null;
}
function goalCard(e) {
  const g = goalNews(e); if (!g) return null;
  return h('div', { class: 'goalnew', role: 'status', 'aria-label': 'Neues Ziel: ' + g.now + ' Wiederholungen, zuletzt ' + g.was },
    icon('target'), h('b', {}, g.now), h('span', { class: 'grow' }, 'Wdh. heute'), h('span', { class: 'was' }, g.dir ? icon(g.dir < 0 ? 'dn' : 'up') : null, 'zuletzt ' + g.was));
}
function replan(e) {              // offene Arbeitssätze neu vorbelegen; von Hand geänderte Werte bleiben
  const iLast = e.sets.map(x => x.set_type === 'work' && x.done).lastIndexOf(true);
  let base;
  if (iLast >= 0) base = suggest(e, e.sets[iLast]);
  else { const last = compareTo(e), lw = last ? last.sets.filter(x => x[3] === 'w') : [], w0 = e.planW != null ? e.planW : (lw.length ? lw[0][0] : startLoad(e.exercise, e.repsLo, e.repsHi, targetRir(e)) || 0);
    base = { w: w0, reps: e.repsHi != null ? firstReps(e, w0) : (lw.length ? lw[0][1] : 10), adj: 0 };
    const c = carryFor(e); e.carry = c;          // vorige Übung derselben Muskelgruppe lief deutlich neben dem Ziel
    if (c && base.w > 0) {
      if (c.dir < 0 && !e.carryOff) { const nw = Math.round(nearWeight(e.exercise, base.w, base.w * 0.95) * 100) / 100; if (nw < base.w) { c.planW = base.w; c.w = nw; base.w = nw; base.adj = -1; } }
      if (c.dir > 0 && e.carryUp) { const nw = nextWeight(e.exercise, base.w, 1); if ((nw - base.w) / base.w <= 0.1) { c.planW = base.w; c.w = nw; base.w = nw; base.adj = 1; } }
    } }
  e.sets.forEach(s => { if (s.set_type !== 'work' || s.done) return;
    if (!s.mw) { s.weight_kg = base.w; s.adj = base.adj; }
    if (!s.mr) s.reps = base.reps;
    s.goal = base.reps; });
}

// ---------- Zeit im Blick: Prognose, Budget, Kürzen in Stufen ----------
/* Die App schätzt, wie lange der Rest noch dauert (Sätze, Pausen, Wechsel), geeicht am Zeitrahmen des Plans.
   Reicht die Zeit nicht, schlägt sie Stufen vor; John wählt. Gekürzt wird nur durch „optional“: Die Sätze
   bleiben sichtbar und machbar, zählen aber nicht mehr mit. Reihenfolge nach den Regeln: Add-on zuerst
   (strength.md), dann der letzte Arbeitssatz der Nebenübungen, zuletzt zwei Sätze je Übung. */
const SET_S = 40, WARMSET_S = 30, CHANGE_S = 60;
const CUTS = ['Wie geplant', 'Ohne Add-on', 'Nebenübungen: letzter Satz optional', 'Zwei Sätze je Übung', 'Müde: letzter Satz je Übung optional'];
function cutName(l) { return l === 4 && active && active.fit === 'gap' ? 'Nach der Pause: letzter Satz je Übung optional' : CUTS[l]; }
function timeInit(plan) {
  const tl = (plan && plan.timeline) || [], w0 = tl.length && /warm/i.test(tl[0].label || '') ? (tl[0].to - (tl[0].from || 0)) : (active.warmup.length ? 5 : 0);
  active.warmMin = w0; active.cut = 0; active.budget = null;
  const m = modelSecs(() => true) / 60;
  active.k = active.plannedMin && m > 5 ? Math.max(0.7, Math.min(1.6, (active.plannedMin - w0) / m)) : 1;
}
function budgetMin() { return active.budget || active.plannedMin || null; }
function modelSecs(keep) {        // geschätzte Sekunden für alle Sätze, die keep durchlässt
  let t = 0;
  for (const e of active.exercises) {
    const work = e.sets.filter(x => x.set_type === 'work' && keep(e, x)); if (!work.length) continue;
    const dur = timedOf(e) ? ((e.repsHi || 30) * (perSide(e) ? 2 : 1) + 10) : SET_S;
    t += CHANGE_S + work.length * (dur + (e.restSec || 0)) + e.sets.filter(x => x.set_type === 'warmup' && !x.done).length * (WARMSET_S + WARM_REST_S);
  }
  return t;
}
function cutSet(level) {          // welche offenen Arbeitssätze die Stufe freistellt
  const out = new Set(), must = active.exercises.filter(e => !e.opt), main = must[0];
  if (level >= 1) for (const e of active.exercises) if (e.opt && !e.sets.some(x => x.set_type === 'work' && x.done)) e.sets.forEach(x => { if (x.set_type === 'work' && !x.done) out.add(x); });
  for (const e of must) { const work = e.sets.filter(x => x.set_type === 'work');
    if (level === 4) { const l = work[work.length - 1]; if (work.length >= 3 && !l.done) out.add(l); }
    else if (level >= 3) work.slice(2).forEach(x => { if (!x.done) out.add(x); });
    else if (level >= 2 && e !== main && work.length >= 3) { const l = work[work.length - 1]; if (!l.done) out.add(l); } }
  return out;
}
function forecastMin(level) {      // voraussichtliche Gesamtdauer in Minuten; ohne Stufe: so wie es jetzt eingestellt ist
  const cs = level == null ? null : cutSet(level), off = (x) => cs ? cs.has(x) : x.optl;
  const el = (Date.now() - active.startedMs) / 60000, wu = active.warmup.length && !anySetDone() ? (active.warmMin || 0) * active.warmup.filter(w => !w.on).length / active.warmup.length : 0;
  return el + wu + (active.k || 1) * modelSecs((e, x) => !x.done && !off(x)) / 60;
}
function applyCut(level) {
  const cs = cutSet(level); active.cut = level;
  for (const e of active.exercises) { for (const x of e.sets) if (x.set_type === 'work' && !x.done) x.optl = cs.has(x); if (e.sel != null && e.sets[e.sel] && e.sets[e.sel].optl) e.sel = null; }
  saveActive();
}
function timeNudge() {             // einmal je Stufe melden, wenn die Zeit nicht reicht
  const b = budgetMin(); if (!b) return; const over = forecastMin() - b;
  if (over > 3 && active.nudged !== (active.cut || 0) && (active.cut || 0) < 3) { active.nudged = active.cut || 0; setTimeout(() => flash('clock', 'Zeit wird knapp: etwa +' + Math.round(over) + '′ · oben antippen'), 900); }
}
function clockAt(min) { const d = new Date(active.startedMs + min * 60000); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }      // Uhrzeit nach so vielen Minuten Einheit
function timeSheet(atStart) {
  const box = h('div', {}), plan = active.plannedMin;
  const draw = () => {
    const b = budgetMin() || Math.round(forecastMin() / 5) * 5, cur = active.cut || 0, el = Math.floor((Date.now() - active.startedMs) / 60000);
    const lv = (cur === 4 ? [0, 1, 2, 4, 3] : [0, 1, 2, 3]).map(l => ({ l, n: cutSet(l).size, f: forecastMin(l) })).filter((x, i, a) => x.l === 0 || x.l === cur || x.n > a[i - 1].n);
    const fit = lv.find(x => x.f <= b + 2), setB = (v) => { active.budget = Math.max(15, Math.min(240, v)); active.nudged = null; saveActive(); draw(); };
    box.replaceChildren(h('div', {},
      active.fit === 'back' && cur === 3 ? h('div', { class: 'fact' }, icon('thermo'), h('span', {}, 'Erste Einheit nach der Krankheit: zwei Sätze je Übung reichen.')) : active.fit === 'tired' && cur === 4 ? h('div', { class: 'fact' }, icon('moon'), h('span', {}, 'Müde gemeldet: Lasten bleiben, der letzte Satz ist optional.')) : active.fit === 'gap' && cur === 4 ? h('div', { class: 'fact' }, icon('up'), h('span', {}, 'Erste Einheit nach ' + active.gapDays + ' Tagen Pause: letzter Satz optional, eine Wiederholung mehr in Reserve.')) : null,
      stepper('clock', 'Zeit heute', b + '′', () => setB(b - 5), () => setB(b + 5), (v) => { if (v != null && v >= 15) setB(Math.round(v)); }, plan ? 'Plan ' + plan + '′' + (el >= 1 ? ' · bisher ' + el + '′' : '') : (el >= 1 ? 'bisher ' + el + '′' : '')),
      stepper('flag', 'Fertig bis', clockAt(b), () => setB(b - 5), () => setB(b + 5), (v, raw) => { const m = /^(\d{1,2})[:.,h ]?(\d{2})?$/.exec(String(raw == null ? '' : raw).trim()); if (!m) { draw(); return; } const d = new Date(); d.setHours(+m[1], +(m[2] || 0), 0, 0); let min = Math.round((d.getTime() - active.startedMs) / 60000); if (min < 0) min += 1440; if (min >= 15 && min <= 240) setB(min); else draw(); }, 'Start ' + clockAt(0)),
      h('div', { class: 'lvls' }, lv.map(x => h('button', { class: 'lvl' + (x.l === cur ? ' on' : '') + (x.f > b + 2 ? ' late' : ''), 'aria-pressed': x.l === cur ? 'true' : 'false', 'aria-label': cutName(x.l) + ', etwa ' + Math.round(x.f) + ' Minuten', onclick: () => { applyCut(x.l); draw(); } },
        h('i', { class: 'radio' }), h('span', { class: 'grow' }, cutName(x.l), fit && fit.l === x.l && x.l !== cur ? h('span', { class: 'tag same' }, 'passt') : null), h('strong', {}, '≈ ' + Math.round(x.f) + '′', h('small', {}, clockAt(x.f)))))),
      !fit ? h('div', { class: 'fact warnt' }, icon('info'), h('span', {}, 'Auch gekürzt etwa ' + Math.round(lv[lv.length - 1].f - b) + '′ drüber.')) : null,
      active.checkpoint ? h('div', { class: 'fact soft' }, icon('flag'), h('span', {}, active.checkpoint)) : null,
      h('button', { class: 'primary', 'aria-label': atStart ? 'Passt' : 'Fertig', onclick: () => { closeSheet(); render(); } }, icon('check'), atStart ? 'Passt' : 'Fertig')));
  };
  draw(); sheet(atStart ? 'Passt die Zeit heute?' : 'Zeit', box);
}

// ---------- Android-Hülle ----------
/* Läuft die App in der Android-Hülle (android/BAUAUFTRAG.md, Abschnitt 6), gibt es window.chadShell. Meldet sie „rest“, macht
   nur sie Ton, Vibration und Mitteilung am Pausenende: Sie stellt einen System-Wecker und klingelt auch bei gesperrtem Handy.
   Im Browser fehlt das Objekt, dann bleibt alles beim Weg über die Web-App. */
const REST_MARKS = [10, 5, 4, 3, 2, 1];     // Vorwarnungen in Sekunden; nicht öfter, jede lässt eine gekoppelte Uhr vibrieren
const SHELL_GRACE_MS = 1500;                // meldet die Hülle das Pausenende bis dahin nicht, klingelt die sichtbare App selbst
const shell = { v: null, caps: [], perms: {}, sent: null, awake: null, done: null, wait: 0 };
function shellHas(cap) { return shell.v != null && shell.caps.includes(cap); }
function shellSend(type, data) { try { window.chadShell.postMessage(JSON.stringify(Object.assign({ v: 1, type }, data))); return true; } catch (e) { return false; } }
function shellHello() { if (window.chadShell) shellSend('hello', { app: APP_VERSION }); }
function shellAwake() {
  if (!shellHas('awake')) return;
  const on = view === 'session' && !!active; if (on !== shell.awake && shellSend('awake', { on })) shell.awake = on;
}
function restKey(m) { return JSON.stringify([m.id, m.start, m.total, m.label, m.sound, m.notify, m.vibrate]); }
function restMsg(r) { return { id: r.id, start: r.start, total: r.total, label: r.label || '', sound: opts.sound !== false, notify: opts.notify !== false, vibrate: opts.vibrate !== false, audio: 'duck', marks: REST_MARKS }; }
/* Gleicht die Pause der App mit der gemeldeten ab. Läuft bei jedem Speichern und Zeichnen, damit kein Weg (Satz, Pausenzeit
   ändern, Halteübung, Verwerfen, Abschluss) eine alte Pause in der Hülle zurücklässt. Gesendet wird nur, was sich geändert hat. */
function shellSync() {
  if (!shellHas('rest')) return;
  const r = active && active.rest && restLeft() > 0 ? active.rest : null;
  if (r) {
    if (!r.id) r.id = r.start + '-' + rand4();          // Pause aus einer älteren Version
    const m = restMsg(r), k = restKey(m); if (shell.sent && shell.sent.k === k) return;
    if (shellSend('rest.set', m)) shell.sent = { id: r.id, k };
  } else if (shell.sent && !(active && active.rest)) { const id = shell.sent.id; if (shellSend('rest.clear', { id })) shell.sent = null; }
}
function shellRestOver(r) {       // Pause regulär zu Ende: die Hülle klingelt, nicht abbrechen; nur wenn sie stumm bleibt, springt die App ein
  shell.sent = null; clearTimeout(shell.wait);
  if (shell.done === r.id || document.visibilityState !== 'visible' || Date.now() - (r.start + r.total) > SHELL_GRACE_MS) return;
  shell.wait = setTimeout(() => { if (shell.done !== r.id) { playDing(); buzz([300, 150, 300]); } }, SHELL_GRACE_MS);
}
function shellRestEvent(type, id) {
  if (typeof id !== 'string') return;
  const mine = active && active.rest && active.rest.id === id;
  if (type === 'rest.done') { shell.done = id; if (mine && restLeft() < 1000) stopRest(true); }
  else if (type === 'rest.skip' && mine) { shell.sent = null; endRest(); }
}
function shellMessage(ev) {
  let m = null; try { m = JSON.parse(ev.data); } catch (e) { return; }
  if (!m || typeof m !== 'object' || m.v !== 1) return;
  if (m.type === 'ready') {
    shell.v = String(m.shell || ''); shell.caps = Array.isArray(m.caps) ? m.caps : []; shell.perms = m.perms || {}; shell.awake = null;
    if (m.last) shellRestEvent(m.last.type, m.last.id);
    const r = active && active.rest;      // die Seite kann neu geladen sein: dieselbe Pause nicht noch einmal melden, eine fremde abräumen
    shell.sent = m.rest && m.rest.id ? { id: m.rest.id, k: r && r.id === m.rest.id && r.total === m.rest.total ? restKey(restMsg(r)) : '' } : null;
    shellSync(); keepAwake(); if (view === 'settings' && document.getElementById('sheet').hidden) render();
  } else shellRestEvent(m.type, m.id);
}

// ---------- Pause: Ring, Ton, Mitteilung ----------
function restLeft() { return active && active.rest ? active.rest.total - (Date.now() - active.rest.start) : 0; }
function fmt(sec) { const x = Math.max(0, Math.ceil(sec)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); }
let audioCtx = null, ding = null, restTick = null, lastSec = null;
/* Ton am Pausenende: ein einzelner, weicher Ton. Er läuft als kurze Mediendatei, damit Android andere
   Wiedergabe (z. B. Musik) dafür kurz leiser stellt; klappt das nicht, kommt derselbe Ton über Web Audio. */
function ensureAudio() { try { if (!ding) { ding = new Audio('sounds/ding.wav'); ding.preload = 'auto'; } } catch (e) { /* kein Ton möglich */ } }
function fallbackTone() {
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.02, o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = 587.33;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.8, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.3);
    o.connect(g); g.connect(audioCtx.destination); o.start(t0); o.stop(t0 + 1.35);
  } catch (e) { /* kein Ton möglich */ }
}
function playDing() {
  if (opts.sound === false) return;
  ensureAudio();
  try { ding.muted = false; ding.currentTime = 0; const p = ding.play(); if (p && p.catch) p.catch(fallbackTone); } catch (e) { fallbackTone(); }
}
function canNotify() { if (shellHas('rest')) return opts.notify !== false && shell.perms.notify !== false; return opts.notify !== false && 'Notification' in window && Notification.permission === 'granted' && 'serviceWorker' in navigator; }
async function notify(title, body, final) {
  if (shellHas('rest') || !canNotify()) return;
  const loud = final && opts.vibrate !== false;      // ohne Vibration auch die letzte Mitteilung still, sonst vibriert Android von sich aus; den Ton spielt die App selbst
  try { const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, tag: 'chad-rest', icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', silent: !loud, renotify: !!final, vibrate: loud ? [300, 150, 300] : undefined, actions: final ? [] : [{ action: 'skip', title: 'Weiter' }] });
  } catch (e) { /* Mitteilung nicht möglich */ }
}
async function clearNotify() { try { const reg = await navigator.serviceWorker.ready; (await reg.getNotifications({ tag: 'chad-rest' })).forEach(n => n.close()); } catch (e) { /* egal */ } }
function armAlerts() {            // braucht einen Tipp: Ton freischalten, Mitteilungen einmal erfragen
  ensureAudio();
  try { if (ding && ding.paused && !armAlerts.done) { armAlerts.done = true; ding.muted = true; const p = ding.play(); if (p && p.then) p.then(() => { ding.pause(); ding.currentTime = 0; ding.muted = false; }).catch(() => { ding.muted = false; }); } } catch (e) { /* egal */ }
  if (!shellHas('rest') && opts.notify !== false && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (e) { /* egal */ } }
}
function startRest(start, total, label) {
  active.rest = { id: start + '-' + rand4(), start, total, label: label || '', step: active.step };
  ensureAudio();
  lastSec = null; clearInterval(restTick); restTick = setInterval(tickRest, 250);
}
function tickRest() {
  if (!active || !active.rest) { clearInterval(restTick); return; }
  const left = restLeft();
  if (left <= 0) { stopRest(true); return; }
  const sec = Math.ceil(left / 1000);
  if (sec !== lastSec) { lastSec = sec; if (sec === 10 || sec <= 5) notify('Pause ' + fmt(sec), active.rest.label, false); }   // nur kurz vor Schluss: jede Mitteilung lässt eine gekoppelte Uhr vibrieren
  if (ringDraw) ringDraw(left);
}
/* Tippt gerade jemand eine Zahl ein, zeichnet kein Zeitgeber neu, sonst ginge die Eingabe verloren; das Verlassen des Felds holt es nach. */
function typingNum() { const a = document.activeElement; return !!a && a.matches('.numin'); }
function stopRest(natural) {
  if (!active || !active.rest) return;
  const r = active.rest, label = r.label, native = shellHas('rest'); if (native && natural) shellRestOver(r);
  active.rest = null; clearInterval(restTick); saveActive();
  if (native) { /* Ton, Vibration und Mitteilung macht die Hülle */ }
  else if (natural) { playDing(); buzz([300, 150, 300]); notify('Pause vorbei', label, true); }
  else clearNotify();
  const pill = document.querySelector('#app .restpill');
  if (view === 'session' && typingNum()) { if (pill) pill.remove(); }
  else if (view === 'session') render();
}
function endRest() { stopRest(false); }

// ---------- Halteübungen: Stoppuhr statt Wiederholungen ----------
/* Plank und Ähnliches zählt in Sekunden. Im Log stehen sie wie bisher in „reps“, die Satznotiz sagt es dazu
   („Sekunden statt Wdh.: 35 s“). Die Uhr startet per Tipp, zählt nach kurzem Vorlauf hoch und meldet die
   untere und die obere Grenze des Zielbereichs. Sie rechnet mit der Uhrzeit, übersteht also Neuzeichnen und Neuladen. */
const HOLD_LEAD_S = 3;          // Vorlauf nach dem Antippen, um in die Position zu kommen (Setzung)
const HOLD_RE = /[×x]\s*(\d+)(?:\s*[–-]\s*(\d+))?\s*(s|sek|sekunden|min)(?![a-zäöü])/i;
const HOLD_NAME = /plank$|\b(hold|hang|wall sit|l-sit)$/i;
const SIDE_RE = /(\/|pro|je)\s*Seite/i;
let units = store.get(LS.units, {});
function timedName(name, plan) {  // eigene Wahl auf dem Gerät vor Plantext, Katalogvermerk und Namen
  const u = units[name]; if (u) return u === 's';
  return HOLD_RE.test(plan || '') || /Sekunden statt/i.test(exMeta(name).u || '') || HOLD_NAME.test(String(name || '').trim());
}
function planText(e) { return e.swapped_from ? '' : (e.planned && e.planned.sets) || ''; }      // nach „Besetzt“ gilt der Plantext der alten Übung nicht für die neue
function timedOf(e) { return timedName(e.exercise, planText(e)); }
function perSide(e) { return SIDE_RE.test(planText(e)) || SIDE_RE.test(exMeta(e.exercise).u || ''); }
function setUnit(name, timed) { units[name] = timed ? 's' : 'r'; store.set(LS.units, units); }
function upClock(sec) { const x = Math.max(0, Math.floor(sec)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0'); }
function setLabel(e, s) {         // „60 × 8–10“, bei Halteübungen „30–40 s“
  const warm = s.set_type === 'warmup', r = warm ? s.reps : repsShown(e, s);
  return !warm && timedOf(e) ? (s.weight_kg ? deNum(s.weight_kg) + ' kg · ' : '') + r + ' s' : deNum(s.weight_kg || 0) + ' × ' + r;
}
function holdNote(e, s) {
  if (!timedOf(e) || s.reps == null) return '';
  const side = perSide(e), own = s.held && s.reps === Math.min(...s.held);
  return 'Sekunden statt Wdh.: ' + (own && s.held.length === 2 ? s.held[0] + ' s / ' + s.held[1] + ' s' : s.reps + ' s') + (side ? ' pro Seite' : '') + (side && own && s.held.length === 1 ? ' (nur eine Seite gemessen)' : '');
}
let holdTick = null, holdDraw = null, holdLast = null;
function holdCtx() {              // laufende Uhr samt Übung und Satz; gibt es den Satz nicht mehr, ist auch die Uhr weg
  const hd = active && active.hold; if (!hd) return null;
  for (const e of active.exercises) { const i = e.sets.findIndex(x => x.hid === hd.id); if (i >= 0 && !e.sets[i].done) return { hd, e, i, s: e.sets[i] }; }
  active.hold = null; clearInterval(holdTick); return null;
}
function holdTarget(e, hd) {      // Zielbereich in Sekunden; die zweite Seite richtet sich nach der ersten
  if (hd.side === 2 && hd.first) return { lo: null, hi: hd.first };
  const hi = e.repsHi != null ? e.repsHi : null;
  return { lo: e.repsLo != null && e.repsLo !== hi ? e.repsLo : null, hi };
}
function blip(freq, dur, at) {    // kurzer Zählton über Web Audio
  if (opts.sound === false) return;
  try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume();
    const t0 = audioCtx.currentTime + 0.01 + (at || 0), o = audioCtx.createOscillator(), g = audioCtx.createGain(); o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(audioCtx.destination); o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (err) { /* kein Ton möglich */ }
}
function buzz(p) { if (opts.vibrate === false) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (err) { /* egal */ } }
function holdStart(e, i, side) {
  const s = e.sets[i]; if (!s || s.done) return;
  if (active.rest) { active.rest = null; clearInterval(restTick); clearNotify(); }
  armAlerts(); blip(660, 0.1); buzz(25);
  if (!s.hid) s.hid = rand4();
  const prev = active.hold && active.hold.id === s.hid ? active.hold : null;
  active.hold = { id: s.hid, t0: Date.now() + HOLD_LEAD_S * 1000, side: side === 2 && prev && prev.first ? 2 : 1, first: side === 2 && prev ? prev.first : null, endMs: side === 2 && prev ? prev.endMs : null, sig: 0 };
  if (!e.touchedAt) e.touchedAt = Date.now();
  holdLast = HOLD_LEAD_S; clearInterval(holdTick); holdTick = setInterval(tickHold, 100);
  saveActive(); if (view === 'session') render();
}
function tickHold() {
  const c = holdCtx(); if (!c) { clearInterval(holdTick); return; }
  const hd = c.hd; if (hd.wait) return;
  const el = (Date.now() - hd.t0) / 1000;
  if (el < 0) { const n = Math.ceil(-el); if (n !== holdLast) { holdLast = n; blip(660, 0.1); buzz(25); } }
  else {
    if (!hd.go) { hd.go = 1; blip(990, 0.28); buzz(90); saveActive(); }
    const t = holdTarget(c.e, hd);
    if (t.hi != null && hd.sig < 2 && el >= t.hi) { hd.sig = 2; playDing(); buzz([220, 120, 220]); saveActive(); }
    else if (t.lo != null && hd.sig < 1 && el >= t.lo) { hd.sig = 1; blip(880, 0.16); blip(880, 0.16, 0.22); buzz(120); saveActive(); }
  }
  if (holdDraw) holdDraw(el);
}
function holdEnd(c, held, endMs) {
  const s = c.s;
  held = held.map(x => Math.min(500, x));       // der Import nimmt höchstens 500 an; eine vergessene Uhr soll die Einheit nicht ungültig machen
  s.held = held; s.reps = Math.min(...held); s.mr = true; s.reveal = true; s.heldEnd = endMs || Date.now();
  active.hold = null; clearInterval(holdTick); mark('held'); saveActive(); if (view === 'session') render();
}
function holdTap() {              // Tipp auf den Ring: im Vorlauf zurück, sonst stoppen; zwischen den Seiten startet er die zweite
  const c = holdCtx(); if (!c) return;
  const { hd, e, i } = c, now = Date.now(), sec = Math.floor((now - hd.t0) / 1000);
  if (hd.wait) { holdStart(e, i, 2); return; }
  if (sec < 1) {
    if (hd.side === 2 && hd.first) { hd.wait = true; hd.go = 0; hd.sig = 0; } else { active.hold = null; clearInterval(holdTick); }
    saveActive(); render(); return;
  }
  buzz(40);
  if (perSide(e) && hd.side === 1) { hd.first = sec; hd.endMs = now; hd.wait = true; hd.go = 0; hd.sig = 0; saveActive(); render(); return; }
  holdEnd(c, hd.side === 2 ? [hd.first, sec] : [sec], now);
}
function holdRing(c) {
  const { hd, e } = c, R = 86, C = 2 * Math.PI * R, t = holdTarget(e, hd), full = t.hi || 60, sides = perSide(e);
  const arc = svg('circle', { cx: 100, cy: 100, r: R, class: 'arc', 'stroke-dasharray': C.toFixed(1), transform: 'rotate(-90 100 100)' });
  const label = svg('text', { x: 100, y: 112, class: 'rt' });
  let notch = null;
  if (t.lo != null && t.hi) { const a = (t.lo / t.hi) * 2 * Math.PI - Math.PI / 2, px = (r) => (100 + r * Math.cos(a)).toFixed(1), py = (r) => (100 + r * Math.sin(a)).toFixed(1);
    notch = svg('line', { x1: px(R - 8), y1: py(R - 8), x2: px(R + 8), y2: py(R + 8), class: 'lo' }); }
  const ctl = hd.wait ? svg('path', { d: 'M92 126l20 12-20 12z', class: 'ctl go' }) : svg('rect', { x: 92, y: 130, width: 16, height: 16, rx: 3, class: 'ctl' });
  const ring = h('button', { class: 'ring hold', 'aria-label': hd.wait ? 'Zweite Seite starten' : 'Stoppuhr stoppen', onclick: holdTap },
    svg('svg', { viewBox: '0 0 200 200' }, svg('circle', { cx: 100, cy: 100, r: R, class: 'track' }), arc, notch,
      sides ? svg('text', { x: 100, y: 72, class: 'rs' }, 'Seite ' + (hd.side === 2 ? 2 : 1)) : null, label, ctl));
  const draw = (el) => {
    if (hd.wait) { ring.dataset.ph = 'wait'; arc.setAttribute('stroke-dashoffset', '0'); label.textContent = upClock(hd.first); return; }
    if (el < 0) { ring.dataset.ph = 'lead'; label.setAttribute('y', '122'); label.textContent = String(Math.ceil(-el)); arc.setAttribute('stroke-dashoffset', (C * (1 + el / HOLD_LEAD_S)).toFixed(1)); return; }
    ring.dataset.ph = t.lo != null ? (el >= t.hi ? 'over' : el >= t.lo ? 'in' : 'run') : (t.hi != null && el >= t.hi ? 'in' : 'run');   // grau bis zum Ziel, grün im Bereich, gelb darüber
    label.setAttribute('y', '112'); label.textContent = upClock(el); arc.setAttribute('stroke-dashoffset', (C * (1 - Math.min(1, el / full))).toFixed(1));
  };
  holdDraw = draw; draw((Date.now() - hd.t0) / 1000);
  const goal = hd.side === 2 && hd.first ? 'Seite 1: ' + hd.first + ' s' : t.hi != null ? (t.lo != null ? t.lo + '–' + t.hi : t.hi) + ' s' + (sides ? ' je Seite' : '') : '';
  return h('div', { class: 'rest' }, ring,
    goal ? h('div', { class: 'upnext' }, icon('timer'), goal) : null,
    hd.wait ? h('button', { class: 'pill ok', 'aria-label': 'Nur eine Seite', onclick: () => holdEnd(c, [hd.first], hd.endMs) }, icon('check'), 'Nur eine Seite') : null);
}
function holdPill(c) {            // beim Durchblättern: laufende Uhr oben, Tipp führt zurück
  const t = h('span', {}, c.hd.wait ? upClock(c.hd.first) : '');
  holdDraw = (el) => { if (!c.hd.wait) t.textContent = el < 0 ? String(Math.ceil(-el)) : upClock(el); };
  holdDraw((Date.now() - c.hd.t0) / 1000);
  return h('div', { class: 'row center' }, h('button', { class: 'pill restpill peek', 'aria-label': 'Zurück zur Stoppuhr', onclick: () => go(stepOf(c.e)) },
    icon('timer'), t, h('span', { class: 'pk-n' }, nameOf(c.e.exercise)[0]), icon('undo', 'pk-b')));
}

let clockInt = null;
function viewSession() {
  const all = steps();
  if (active.step == null || active.step >= all.length) active.step = Math.max(0, all.length - 1);
  const st = all[active.step];
  const clock = h('button', { class: 'clock small', 'aria-label': 'Zeit anpassen', onclick: () => timeSheet(false) }), tick = () => { if (!active) { clearInterval(clockInt); return; } const b = budgetMin(), f = forecastMin(), over = b && f > b + 2;
    clock.classList.toggle('over', !!over); clock.replaceChildren(...[Math.floor((Date.now() - active.startedMs) / 60000) + (b ? '/' + b : '') + '′', over ? h('i', {}, '+' + Math.round(f - b)) : null].filter(Boolean)); };
  clearInterval(clockInt); clockInt = setInterval(tick, 15000); tick();
  const page = h('div', { class: 'page' + (slideDir ? ' slide-' + slideDir : '') },
    h('div', { class: 'row spread' }, iconBtn('down', 'Zur Übersicht', leaveSession, 'bare'),
      h('div', { class: 'dots' }, all.map((s, i) => h('button', { class: 'dot' + (i === active.step ? ' cur' : '') + (stepDone(s) ? ' done' : ''), 'aria-label': 'Schritt ' + (i + 1), onclick: () => go(i) }))), clock),
    active.step === 0 ? focusLine(active.focus) : null,
    !st ? h('div', { class: 'empty' }, h('button', { class: 'ib accent xl', 'aria-label': 'Übung hinzufügen', onclick: () => pickExercise('Übung', addExercise) }, icon('plus')))
      : st.type === 'warmup' ? warmupStep() : exerciseStep(st.e));
  slideDir = '';
  return page;
}
function sessionNav() {
  const all = steps(), last = active.step >= all.length - 1, st = all[active.step];
  return h('nav', { class: 'stepnav' },
    iconBtn('left', 'Zurück', () => go(active.step - 1), '', { disabled: active.step <= 0 }),
    iconBtn('plus', 'Übung hinzufügen', () => pickExercise('Übung', addExercise), 'bare'),
    last ? h('button', { class: 'ib wide' + (!st || stepDone(st) ? ' accent' : ''), 'aria-label': 'Abschließen', title: 'Abschließen', onclick: () => { endRest(); show('finish', null); } }, xicon('nav-next', 'flag'))
         : h('button', { class: 'ib wide' + (st && stepDone(st) ? ' accent' : ''), 'aria-label': 'Weiter', title: 'Weiter', onclick: () => go(active.step + 1) }, xicon('nav-next', 'right')));
}
function warmupStep() {
  const hasInfo = active.intro || active.hints.length || active.checkpoint;
  return h('div', {},
    h('div', { class: 'row spread' }, h('h1', {}, 'Warm-up'), hasInfo ? iconBtn('info', 'Hinweise', () => hintsSheet(active), 'bare') : null),
    h('div', { class: 'checks' }, active.warmup.map((w, wi) => h('button', { class: 'checkrow' + (w.on ? ' on' : ''), onclick: () => { w.on = !w.on; if (w.on) mark('warm:' + wi); saveActive(); render(); } }, h('span', { class: 'tick' + (w.on && just('warm:' + wi) ? ' pulse' : '') }, w.on ? icon('check', just('warm:' + wi) ? 'xf-in' : '') : null), h('span', { class: 'grow' }, w.t)))));
}
function stepper(ic, label, text, onMinus, onPlus, onType, hint, soft, onLabel) {
  const num = h('button', { class: 'num' + (soft ? ' soft' : ''), 'aria-label': label + ' ' + text + ', antippen zum Eingeben', onclick: () => {
    if (!onType) return;
    if (soft) { onType(null); return; }
    const inp = h('input', { class: 'numin', inputmode: 'decimal', 'aria-label': label, value: text === '–' ? '' : text });
    num.replaceWith(inp); inp.focus(); inp.select();
    inp.addEventListener('blur', () => { onType(toNum(inp.value), inp.value); });
    inp.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') inp.blur(); });
  } }, text);
  if ((label === 'Wdh.' && just('reps')) || (label === 'Sek.' && (just('reps') || just('held')))) num.classList.add('rv-y');
  return h('div', { class: 'stepper' },
    h('div', { class: 'slabel' }, onLabel ? h('button', { class: 'unitsw', 'aria-label': label + ', antippen: ' + (label === 'Sek.' ? 'Wiederholungen' : 'Sekunden') + ' zählen', onclick: onLabel }, icon(ic), label, icon('swap', 'usw')) : [icon(ic), label], hint ? h('span', { class: 'hint' }, hint) : null),
    h('div', { class: 'srow' }, iconBtn('minus', label + ' weniger', onMinus), num, iconBtn('plus', label + ' mehr', onPlus)));
}
function setCircles(e, cur) {
  let no = 0; const xi = active.exercises.indexOf(e);
  return h('div', { class: 'circles' + (just('exdone:' + xi) ? ' wave' : '') }, e.sets.map((s, i) => { const warm = s.set_type === 'warmup'; if (!warm) no++;
    const jd = s.done && just('set:' + xi + ':' + i);
    return h('button', { class: 'sc' + (warm ? ' warm' : '') + (s.done ? ' done' : '') + (s.pb && s.done ? ' pb' : '') + (s.optl && !s.done ? ' optl' : '') + (i === cur ? ' cur' : '') + (jd ? ' pulse' : ''), 'aria-label': (warm ? 'Aufwärmsatz' : 'Satz ' + no) + (s.done ? ', erledigt' : s.optl ? ', optional' : ''), onclick: () => { e.sel = i; saveActive(); render(); } }, s.done ? (jd ? h('span', { class: 'xf' }, warm ? null : h('span', { class: 'xf-out' }, String(no)), icon('check', 'xf-in')) : icon('check')) : (warm ? '' : String(no))); }),
    iconBtn('plus', 'Satz hinzufügen', () => { const lw = [...e.sets].reverse().find(s => s.set_type === 'work'); e.sets.push(workSet(lw ? lw.weight_kg : null, lw && lw.rir_min != null ? { lo: lw.rir_min, hi: lw.rir_max } : null)); e.sel = null; saveActive(); render(); }, 'bare sm'));
}
function finishSet(e, i) {
  const s = e.sets[i], now = Date.now(), warm = s.set_type === 'warmup';
  const first = !s.done;
  if (first && restOwn(e)) { active.rest = null; clearInterval(restTick); clearNotify(); }      // der nächste Satz ist gemacht: die alte Pause endet, auch wenn (Supersatz) keine neue beginnt
  const end = Math.max(first && s.heldEnd ? s.heldEnd : e.touchedAt ? e.touchedAt - TOUCH_LAG_MS : now - ENTRY_LAG_MS, active.lastEndMs || active.startedMs);
  if (first) { active.lastEndMs = end; s.done_at = isoLocal(new Date(end)); }
  s.done = true; s.optl = false; e.touchedAt = null; e.sel = null;
  mark('set:' + active.exercises.indexOf(e) + ':' + i); if (first && !warm && e.sets.filter(x => x.set_type === 'work' && !x.optl).every(x => x.done)) { mark('exdone:' + active.exercises.indexOf(e)); buzz(18); }
  replan(e);
  let rest = false;
  if (first && !warm) {
    pbCheck(e, s);
    const members = e.group ? active.exercises.filter(x => x.group === e.group) : [e], idx = members.indexOf(e);
    const hasOpen = (x) => x.sets.some(t => t.set_type === 'work' && openSet(t));
    let target = null; rest = true;
    for (let k = 1; k < members.length; k++) { const m = members[(idx + k) % members.length]; if (hasOpen(m)) { target = m; rest = (idx + k) >= members.length; break; } }
    if (target) active.step = stepOf(target);
    const shown = target || e;
    timeNudge();
    if (rest && e.restSec) { replan(shown); if (end + e.restSec * 1000 > now + 1500) startRest(end, e.restSec * 1000, nextLabel(shown)); }
  } else if (first && warm) {     // kurze Pause nach Aufwärmsätzen: 45 s dazwischen, vor dem ersten Arbeitssatz 45–90 s je nach Übung
    const nx = e.sets.find(openSet);
    if (nx) startRest(end, (nx.set_type === 'warmup' ? WARM_REST_S : Math.min(90, Math.max(WARM_REST_S, (e.restSec || 120) * 0.75))) * 1000, nextLabel(e));
  }
  saveActive(); render();
}
function repsShown(e, s) { return (e.repsLo != null && e.repsHi != null && e.repsLo !== e.repsHi && !s.reveal) ? e.repsLo + '–' + e.repsHi : String(s.reps == null ? '–' : s.reps); }
function nextLabel(e) {
  const i = e.sets.findIndex(openSet);
  if (i >= 0) { const s = e.sets[i]; return e.exercise + ' · ' + setLabel(e, s); }
  const nx = active.exercises[active.exercises.indexOf(e) + 1]; return nx ? nx.exercise : 'Letzte Übung geschafft';
}
function restStep() {               // zu welchem Schritt die laufende Pause gehört: ihre Übung, oder, wenn die fertig ist, die nächste offene
  const rs = active && active.rest; if (!rs || rs.step == null) return null;
  const all = steps(), st = all[rs.step];
  if (st && !(st.type === 'ex' && st.e.sets.every(x => !openSet(x)))) return rs.step;
  const nx = all.findIndex((x, i) => i > rs.step && x.type === 'ex' && x.e.sets.some(t => !t.done));
  return nx < 0 ? rs.step : nx;
}
function restOwn(e) { if (!active || !active.rest) return false; const k = restStep(), i = stepOf(e); return k == null || k === i || active.rest.step === i; }
function peekPill() {               // beim Durchblättern: laufende Pause oben, Tipp führt zurück
  const k = restStep(), st = steps()[k], t = h('span', {}, fmt(restLeft() / 1000));
  ringDraw = (left) => { t.textContent = fmt(left / 1000); };
  return h('div', { class: 'row center' }, h('button', { class: 'pill restpill peek', 'aria-label': 'Zurück zur Pause', onclick: () => go(k) },
    icon('clock'), t, st && st.type === 'ex' ? h('span', { class: 'pk-n' }, nameOf(st.e.exercise)[0]) : null, icon('undo', 'pk-b')));
}
function restRing(e) {
  const R = 86, C = 2 * Math.PI * R, arc = svg('circle', { cx: 100, cy: 100, r: R, class: 'arc', 'stroke-dasharray': C.toFixed(1), transform: 'rotate(-90 100 100)' });
  const label = svg('text', { x: 100, y: 112, class: 'rt' });
  const nextI = e.sets.findIndex(s => !s.done), next = nextI >= 0 ? e.sets[nextI] : null, nextEx = active.exercises[active.exercises.indexOf(e) + 1];
  ringDraw = (left) => { arc.setAttribute('stroke-dashoffset', (C * (1 - left / active.rest.total)).toFixed(1)); label.textContent = fmt(left / 1000); };
  ringDraw(restLeft());
  return h('div', { class: 'rest' },
    h('button', { class: 'ring', 'aria-label': 'Pause überspringen', onclick: () => { const jump = !next && nextEx; endRest(); if (jump) go(active.step + 1); } },
      svg('svg', { viewBox: '0 0 200 200' }, svg('circle', { cx: 100, cy: 100, r: R, class: 'track' }), arc, label)),
    next && next.set_type === 'work' ? goalCard(e) : null,
    h('div', { class: 'upnext' + (next && next.set_type === 'work' ? ' work' : '') }, next ? [h('span', { class: 'sc mini' }, next.set_type === 'warmup' ? '' : String(e.sets.slice(0, nextI + 1).filter(s => s.set_type === 'work').length)), setLabel(e, next), next.adj ? icon(next.adj < 0 ? 'dn' : 'up', 'tr ' + (next.adj < 0 ? 'dn' : 'up')) : null]
      : nextEx ? [icon('right'), nextEx.exercise] : [icon('flag')]));
}
function setEditor(e, i) {
  const s = e.sets[i], warm = s.set_type === 'warmup', st = stepSize(e), timed = !warm && timedOf(e);
  const hasRange = !warm && !s.done && e.repsLo != null && e.repsHi != null && e.repsLo !== e.repsHi;
  if (hasRange && !s.reveal && !timed) {     // erst der Bereich, nach kurzer Zeit die vorbelegte Zahl; bei Halteübungen bleibt er, bis die Uhr lief
    if (!s.shownAt) s.shownAt = Date.now();
    const wait = REVEAL_MS - (Date.now() - s.shownAt);
    if (wait <= 0) s.reveal = true; else revealTimer = setTimeout(() => { s.reveal = true; saveActive(); if (view === 'session') { mark('reps'); if (!typingNum()) render(); } }, wait);
  }
  const showRange = hasRange && !s.reveal;
  const touch = () => { if (!s.done && !e.touchedAt && restLeft() <= 0) e.touchedAt = Date.now(); };      // in der laufenden Pause ist es Vorbereitung, nicht das Satzende
  const upd = (fn) => () => { touch(); fn(); saveActive(); render(); };
  const mid = s.rir_min == null ? null : (s.rir_min + s.rir_max) / 2;
  const setRir = (v) => { if (v == null) { s.rir_min = s.rir_max = null; } else { v = Math.max(0, Math.min(6, v)); s.rir_min = Math.floor(v); s.rir_max = Math.ceil(v); } };
  const last = compareTo(e), lw = last ? last.sets.filter(x => x[3] === 'w') : [], k = e.sets.slice(0, i).filter(x => x.set_type === 'work').length, ref = !warm && lw.length ? lw[Math.min(k, lw.length - 1)] : null;
  const kgHint = (!warm && !s.done && s.adj && e.planW != null) ? [icon(s.adj < 0 ? 'dn' : 'up', 'tr ' + (s.adj < 0 ? 'dn' : 'up')), deNum(e.planW)] : (ref ? '↺ ' + deNum(ref[0]) : '');
  const old = ref && (e.repsHi == null || e.repsLo == null || (ref[1] >= e.repsLo && ref[1] <= e.repsHi)) ? '↺ ' + ref[1] : '';      // außerhalb des Ziels wäre die alte Zahl eine falsche Fährte
  const repsHint = showRange ? old : [hasRange || (!warm && e.repsLo != null && e.repsLo !== e.repsHi) ? e.repsLo + '–' + e.repsHi : '', old].filter(Boolean).join(' · ');
  const reveal = () => { s.reveal = true; };
  let restPill = null;
  if (active.rest && restLeft() > 0 && restOwn(e)) {       // Pause läuft weiter, während ein Satz offen ist (Antippen öffnet ihn nur)
    const t = h('span', {}, fmt(restLeft() / 1000));
    restPill = h('button', { class: 'pill restpill', 'aria-label': 'Zurück zur Pause', onclick: () => { e.sel = null; saveActive(); render(); } }, icon('clock'), t);
    ringDraw = (left) => { t.textContent = fmt(left / 1000); };
  }
  const canTime = timed && !s.done, fresh = canTime && s.held == null && !s.mr;      // noch nichts gemessen oder eingetippt: Start ist die Hauptsache
  const confirm = () => { if (showRange) { reveal(); saveActive(); render(); toast(timed ? 'Sekunden prüfen' : 'Wiederholungen prüfen'); return; } finishSet(e, i); };
  return h('div', { class: 'editor' }, restPill ? h('div', { class: 'row center' }, restPill) : null, !warm && !s.done ? goalCard(e) : null, !warm && !s.done ? carryPill(e) : null,
    stepper('weight', 'kg', deNum(s.weight_kg || 0), upd(() => { s.mw = true; s.weight_kg = nextWeight(e.exercise, s.weight_kg || 0, -1); }), upd(() => { s.mw = true; s.weight_kg = nextWeight(e.exercise, s.weight_kg || 0, 1); }), (v) => { touch(); if (v != null && v >= 0) { s.mw = true; s.weight_kg = v; } saveActive(); render(); }, kgHint),
    stepper(timed ? 'timer' : 'repeat', timed ? 'Sek.' : 'Wdh.', showRange ? e.repsLo + '–' + e.repsHi : String(s.reps == null ? 0 : s.reps), upd(() => { reveal(); s.mr = true; s.reps = Math.max(0, (s.reps || 0) - 1); }), upd(() => { reveal(); s.mr = true; s.reps = (s.reps || 0) + 1; }), showRange ? (() => { reveal(); saveActive(); render(); }) : ((v) => { touch(); if (v != null && v >= 0) { s.mr = true; s.reps = Math.round(v); } saveActive(); render(); }), repsHint, showRange,
      !warm && !s.done && (timed || !(s.weight_kg > 0)) ? () => { setUnit(e.exercise, !timed); toast(timed ? 'Zählt Wiederholungen' : 'Zählt Sekunden'); render(); } : null),
    warm ? null : stepper('gauge', 'RIR', rirText(mid), upd(() => setRir(mid == null ? 2 : mid - 0.5)), upd(() => setRir(mid == null ? 2 : mid + 0.5)), null, e.planned.rir ? '◎ ' + e.planned.rir : ''),
    h('div', { class: 'row center gap' },
      s.done ? iconBtn('undo', 'Satz zurücknehmen', () => { s.done = false; s.pb = 0; s.done_at = null; e.sel = null; saveActive(); render(); }, 'bare') : (e.sets.length > 1 ? iconBtn('trash', 'Satz entfernen', () => { e.sets.splice(i, 1); e.sel = null; saveActive(); render(); }, 'bare') : null),
      fresh ? h('button', { class: 'ib accent xl', 'aria-label': 'Stoppuhr starten', onclick: () => holdStart(e, i) }, icon('play'))
        : h('button', { class: 'ib accent xl', 'aria-label': s.done ? 'Änderung speichern' : 'Satz fertig', onclick: confirm }, icon('check')),
      !canTime ? h('span', { class: 'ib bare ghost' }) : fresh ? iconBtn('check', 'Satz fertig', confirm, 'bare') : iconBtn('timer', 'Stoppuhr starten', () => holdStart(e, i), 'bare')));
}
function exerciseStep(e) {
  replan(e);
  if (active.rest && restLeft() <= 0) stopRest(true);
  const hc = holdCtx(), holding = !!hc && hc.e === e;
  const cur = holding ? hc.i : curSet(e), own = restOwn(e), resting = !holding && !!active.rest && e.sel == null && own;
  const kick = [bandOfEx(e) ? bandTag(e.exercise, e.repsLo, e.repsHi) : '', e.opt ? 'Add-on' : '', e.group ? 'Superset ' + e.group : '', e.swapped_from ? '⇄' : ''].filter(Boolean).join(' · ');
  return h('div', {}, hc && !holding ? holdPill(hc) : active.rest && !own && restLeft() > 0 && restStep() != null ? peekPill() : null,
    h('div', { class: 'row top' }, gIcon(groupOf(e.exercise), 'c-' + groupOf(e.exercise)), h('div', { class: 'grow' }, kick ? h('div', { class: 'kicker' }, kick) : null, h('h1', { class: 'exname' }, e.exercise))),
    setCircles(e, resting ? -1 : cur),
    painNotice(e),
    holding ? holdRing(hc) : resting ? restRing(e) : cur >= 0 ? setEditor(e, cur) : h('div', { class: 'alldone' }, icon('check')),
    h('div', { class: 'tools' },
      e.cue ? iconBtn('info', 'Hinweise', () => sheet('Hinweise', e.cue.split(' · ').map(c => h('p', {}, c))), 'bare') : null,
      iconBtn('chart', 'Verlauf', () => chartSheet(e.exercise, bandOfEx(e)), 'bare'),
      iconBtn('note', 'Notiz', () => editNote(e), 'bare' + (e.note ? ' has' : '')),
      !equipOf(e.exercise) || PLATED.includes(equipOf(e.exercise)) ? iconBtn('disc', 'Scheiben und Aufwärmsätze', () => plateSheet(e), 'bare' + (equipOf(e.exercise) ? '' : ' dim')) : null,
      ownExercise(e) ? h('button', { class: 'pill restset', 'aria-label': 'Pause einstellen, jetzt ' + (e.restSec ? fmt(e.restSec) : 'aus'), onclick: () => restSheet(e) }, icon('clock'), e.restSec ? fmt(e.restSec) : 'aus') : null,
      e.sets.some(x => x.done) ? (ownExercise(e) ? null : h('span', { class: 'ib bare ghost' })) : h('button', { class: 'pill', 'aria-label': 'Gerät besetzt', onclick: () => busySheet(e) }, icon('swap'), 'Besetzt')));
}
/* Pause selbst einstellen: nur bei Übungen ohne Plan (selbst hinzugefügt, freie Einheit); bei geplanten steht sie im Plan.
   Die Wahl gilt sofort, auch für eine laufende Pause, und bleibt auf dem Gerät für das nächste Mal gemerkt. */
const REST_CHOICES = [30, 45, 60, 90, 120, 150, 180, 240];
let rests = store.get(LS.rests, {});
function ownExercise(e) { return !(e.planned && e.planned.sets); }
function restSheet(e) {
  const pick = (sec) => {
    e.restSec = sec; rests[e.exercise] = sec; store.set(LS.rests, rests);
    if (active.rest && restOwn(e)) { if (sec) active.rest.total = sec * 1000; else { active.rest = null; clearInterval(restTick); clearNotify(); } }
    closeSheet(); saveActive(); render(); toast('Gemerkt: ' + (sec ? 'Pause ' + fmt(sec) : 'ohne Pause'));
  };
  sheet('Pause', h('div', { class: 'chips restchips' }, REST_CHOICES.concat([0]).map(sec => h('button', { class: 'chip' + ((e.restSec || 0) === sec ? ' on' : ''), 'aria-pressed': (e.restSec || 0) === sec ? 'true' : 'false', 'aria-label': sec ? 'Pause ' + fmt(sec) : 'Ohne Pause', onclick: () => pick(sec) }, sec ? fmt(sec) : 'aus'))));
}
function chartSheet(name, b) {      // in der Einheit steht der Vergleich im selben Bereich gleich da
  const hst = exHistory(name), pts = hst.filter(s => s.e != null).slice(-12).map(s => ({ d: s.d, v: s.e, sets: s.sets })), box = h('div', {}), last = b && lastInBand(name, b);
  if (last) box.replaceChildren(h('div', { class: 'kicker sep' }, 'Zuletzt ' + BAND[b]), pointCard({ d: last.d, v: last.e, sets: last.sets }));
  sheet(name, pts.length > 1 ? lineChart(pts, null, (p) => box.replaceChildren(pointCard(p))) : h('p', { class: 'muted' }, 'Noch zu wenig Daten.'), box);
}
function editNote(e) {
  const ta = h('textarea', { 'aria-label': 'Notiz zur Übung', placeholder: 'Notiz' }); ta.value = e.note || '';
  sheet('Notiz', ta, h('button', { class: 'primary', 'aria-label': 'Notiz speichern', onclick: () => { e.note = ta.value.trim(); saveActive(); render(); } }, icon('check')),
    h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { e.note = ta.value.trim(); complaintWizard({ trigger: [e.exercise], picked: [e.exercise], onSaved: (id, v) => { (active.pain = active.pain || {})[id] = v; (active.pain_at = active.pain_at || {})[id] = e.exercise; if (active.finish) { active.finish.pain[id] = v; (active.finish.pain_at = active.finish.pain_at || {})[id] = e.exercise; } saveActive(); render(); } }); } }, icon('pulse'), 'Beschwerde bei dieser Übung')));
  ta.focus();
}
function pickExercise(title, onPick, quick) {
  const lastOf = {}; exNames().forEach(n => { const l = lastSession(n); lastOf[n] = l ? l.d : ''; });
  const cat = ((appdata && appdata.catalog) || []).filter(c => !c.off).map(c => c.n);
  const inSession = new Set(active ? active.exercises.map(e => e.exercise) : []);
  const all = [...new Set(Object.keys(lastOf).concat(cat))].filter(n => !inSession.has(n)).sort((a, b) => (lastOf[b] || '').localeCompare(lastOf[a] || '') || a.localeCompare(b));
  let grp = '';
  const list = h('div', { class: 'picklist' }), q = h('input', { type: 'search', placeholder: 'Suchen', 'aria-label': 'Übung suchen', autocomplete: 'off' }), filters = h('div', { class: 'gfilter' });
  const draw = () => {
    const t = q.value.trim().toLowerCase();
    filters.replaceChildren(...Object.keys(GROUPS).filter(g => g !== 'other').map(g => h('button', { class: 'gchip' + (grp === g ? ' on' : ''), 'aria-label': GROUPS[g], 'aria-pressed': grp === g ? 'true' : 'false', onclick: () => { grp = grp === g ? '' : g; draw(); } }, gIcon(g, 'xs c-' + g), GROUPS[g])));
    list.replaceChildren(...all.filter(n => (!t || n.toLowerCase().includes(t)) && (!grp || groupOf(n) === grp)).slice(0, 40).map(n => h('button', { class: 'pick', onclick: () => { closeSheet(); onPick(n); } }, gIcon(groupOf(n), 'xs c-' + groupOf(n)), h('span', { class: 'grow' }, n), (zoneOf(n) ? h('span', { class: 'tag' }, zoneOf(n)) : null))));
  };
  q.addEventListener('input', draw); draw();
  sheet(title, quick && quick.length ? h('div', { class: 'chips' }, quick.map(n => h('button', { class: 'chip', onclick: () => { closeSheet(); onPick(n); } }, resolveName(n).name))) : null, q, filters, list);
}
function addExercise(name) {
  const off = active.warmup.length ? 1 : 0, at = Math.max(0, Math.min(active.exercises.length, (active.step || 0) - off + 1));
  active.exercises.splice(at, 0, exerciseFromHistory(name));
  go(off + at);
}
function doSwap(e, picked, load) {
  const res = resolveName(picked), name = res.name, fresh = exerciseFromHistory(name), done = e.sets.filter(s => s.done), wasTimed = timedOf(e);
  const own = wasTimed || timedName(name, '') ? null : startLoad(name, e.repsLo, e.repsHi, targetRir(e));       // Last aus demselben Bereich, sonst aus dem e1RM
  const w = load != null ? load : res.load != null ? res.load : own != null ? own : (fresh.sets[0] ? fresh.sets[0].weight_kg : null);
  const n = Math.max(1, e.sets.filter(s => s.set_type === 'work' && !s.done).length);
  e.swapped_from = e.swapped_from || e.exercise; e.swap_reason = 'besetzt'; e.exercise = name; e.cue = ''; e.alt = []; e.sel = null; e.planW = w;
  e.sets = done.concat(Array.from({ length: n }, () => workSet(w, e.planned.rir ? parseRir(e.planned.rir) : null)));
  e.planned = Object.assign({}, e.planned, { load: w != null ? deNum(w) + ' kg' : '' });
  if (wasTimed !== timedOf(e)) { e.repsLo = fresh.repsLo; e.repsHi = fresh.repsHi; for (const x of e.sets) if (!x.done) { x.reps = fresh.repsHi; x.goal = null; } }   // Sekunden sind keine Wiederholungen: Ziel aus dem Verlauf der neuen Übung
  closeSheet(); saveActive(); render();
}
function moveLater(e) {
  const i = active.exercises.indexOf(e);
  if (i < 0 || i >= active.exercises.length - 1) { toast('Schon die letzte Übung'); return; }
  active.exercises.splice(i, 1); active.exercises.splice(i + 1, 0, e); e.sel = null;
  closeSheet(); saveActive(); render();
}
function busySheet(e) {
  const alts = alternativesFor(e), isLast = active.exercises.indexOf(e) >= active.exercises.length - 1;
  sheet('Besetzt',
    isLast ? null : h('button', { class: 'prow', 'aria-label': 'Später machen', onclick: () => moveLater(e) }, h('span', { class: 'badge-ic sm other' }, icon('clock')), h('span', { class: 'grow' }, 'Später'), icon('right', 'faint')),
    alts.length ? h('div', { class: 'kicker sep' }, 'Stattdessen') : null,
    h('div', { class: 'plist' }, alts.map(a => h('button', { class: 'prow', 'aria-label': 'Stattdessen ' + a.name, onclick: () => doSwap(e, a.name, a.load) },
      gIcon(groupOf(a.name), 'xs c-' + groupOf(a.name)), h('span', { class: 'grow' }, a.name), zoneOf(a.name) ? h('span', { class: 'tag' + (a.same ? ' same' : '') }, zoneOf(a.name)) : null, a.load != null ? h('span', { class: 'small muted nowrap' }, deNum(a.load)) : null))),
    h('p', {}, h('button', { class: 'link', onclick: () => pickExercise('Andere Übung', (n) => doSwap(e, n, null)) }, icon('swap'), 'Andere Übung')));
}

// ---------- Ort einer Übung ----------
function placeSheet(name) {
  const gym = gymNow(), zones = ((appdata && appdata.places) || {})[gym] || [], cur = zoneOf(name);
  const save = (zone) => {
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
    queue('inbox/app/catalog/' + stamp + '-' + rand4() + '.json', { schema: 'chad.catalog/1', at: isoLocal(new Date()), changes: [{ exercise: name, gym, zone }] });
    const put = (o) => { if (!o) return; let p = o.p; if (!p || Array.isArray(p)) p = {}; if (zone) p[gym] = zone; else delete p[gym]; o.p = p; };   // sofort anzeigen, bis das Repo nachgezogen hat
    if (appdata) { put(appdata.exercises && appdata.exercises[name]); (appdata.catalog || []).forEach(c => { if (c.n === name) put(c); }); store.set(LS.appdata, appdata); }
    closeSheet(); render(); flush();
  };
  sheet(name, h('div', { class: 'small muted row' }, icon('pin', 'faint'), gym || 'Kein Studio hinterlegt'),
    h('div', { class: 'chips' }, zones.map(z => h('button', { class: 'chip' + (cur === z ? ' on' : ''), 'aria-pressed': cur === z ? 'true' : 'false', onclick: () => save(cur === z ? '' : z) }, z))));
}

// ---------- Abschluss und Check-in ----------
function scale(values, get, set) {
  const wrap = h('div', { class: 'scale n' + values.length, role: 'group' });
  const draw = () => wrap.replaceChildren(...values.map(v => h('button', { class: 'sv' + (get() === v ? ' on' : ''), 'aria-pressed': get() === v ? 'true' : 'false', onclick: () => { set(get() === v ? null : v); draw(); document.querySelectorAll('#app p.err').forEach(p => { p.textContent = ''; }); } }, String(v))));
  draw(); return wrap;
}
const R10 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], R0 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
function field(ic, label, control) { return h('div', { class: 'field' }, h('div', { class: 'slabel' }, icon(ic), label), control); }
function bigScale(values, get, set) {
  const wrap = h('div', { class: 'scale big', role: 'group' });
  const draw = () => wrap.replaceChildren(...values.map(v => h('button', { class: 'sv' + (get() === v ? ' on' : ''), 'aria-pressed': get() === v ? 'true' : 'false', 'aria-label': String(v), onclick: () => { set(v); draw(); } }, String(v))));
  draw(); return wrap;
}
/* Aufzeichnung von Garmin ohne Angaben aus der App: Härte und Beschwerden fehlen noch (nur die letzten sieben Tage). */
function needsRating(x, iso) { return !!x.f && x.r == null && !x.id && x.s !== 'strength' && iso > addDays(today(), -7) && iso <= today(); }
function rateEntry(x, iso) {
  const di = dayDiff(mondayOf(iso), iso), wk = weekData(dayDiff(mondayOf(today()), mondayOf(iso)) / 7), it = wk.items.find(i => i.sport === x.s && i.day === di);
  startCheckoff(x.s, { label: x.t || (it && it.label) || (SPORT[x.s] || SPORT.other)[1], date: iso, est: x.m, rec: { date: iso, km: x.k == null ? null : x.k, cond: x.c || null, gear: x.g || null } });
}
function startCheckoff(sport, c) {   // Ausdauer oder andere Aktivität ohne Aufzeichnung abhaken; die FIT-Datei kann später folgen
  const wk = weekItems(), it = wk && wk.items.find(x => x.sport === sport && !x.done && placeDay(x, wk.today) === wk.today);
  const name = c ? (c.label || cardioLabel(c)) : (it && it.label) || SPORT[sport][1];
  fin = { sport, title: name, named: !!(c || it), plan: c ? { title: name, date: c.date || null } : it ? { title: it.label, date: null } : null,
          date: today(), step: 0, srpe: null, duration_min: (c && c.est) || (it && it.min) || (sport === 'ride' ? 60 : sport === 'run' ? 35 : 45), distance_km: null,
          kmStart: (c && (c.targets || []).find(x => x.unit === 'km') || {}).lo || (it && it.km && it.km[0]) || (sport === 'ride' ? 30 : 5), pain: {}, note: '', gear: gearDefault(sport), cond: sport === 'ride' ? (/rolle|indoor|ergometer|zwift/i.test(name) ? 'indoor' : 'dry') : null };
  if (c && c.rec) { fin.rec = true; fin.date = c.rec.date; fin.distance_km = c.rec.km; if (c.rec.gear) fin.gear = c.rec.gear; if (c.rec.cond) fin.cond = c.rec.cond; }      // Messwerte stehen schon fest
  closeSheet(); show('finish');
}
/* Abschluss in drei Schritten, je eine Frage: Härte, Beschwerden, Umfang und Notiz. */
function viewFinish() {
  const cardio = !!fin;
  const f = fin || active.finish || (active.finish = { srpe: null, duration_min: sessionMinutes(), note: '', pain: Object.assign({}, active.pain), pain_at: Object.assign({}, active.pain_at), title: active.title });
  if (f.step == null) f.step = 0;
  if (!f.pain_at) f.pain_at = {};
  const sport = cardio ? f.sport : 'strength', names = cardio ? [] : active.exercises.filter(e => e.sets.some(x => x.done)).map(e => e.exercise);
  const pains = painAsks(sport, names, cardio ? f.date : active.date, f.pain), order = pains.length ? [0, 1, 2] : [0, 2];       // nichts nachzufragen: der Schritt entfällt
  if (!order.includes(f.step)) f.step = 2;
  const keep = () => { if (!cardio) saveActive(); };
  const to = (i) => { f.step = i; keep(); render(); window.scrollTo(0, 0); };
  const next = () => to(order[order.indexOf(f.step) + 1]), back = () => to(order[order.indexOf(f.step) - 1]);
  const report = () => complaintWizard({ trigger: names, onSaved: (id, v) => { f.pain[id] = v; keep(); render(); } });
  const nSets = cardio ? 0 : active.exercises.reduce((a, e) => a + e.sets.filter(x => x.done).length, 0);
  const head = h('div', { class: 'row spread' },
    iconBtn('left', 'Zurück', () => { if (f.step > 0) back(); else if (cardio) { fin = null; show('home'); } else show('session'); }, 'bare'),
    h('div', { class: 'dots' }, order.map(i => h('span', { class: 'dot' + (i === f.step ? ' cur' : '') + (i < f.step ? ' done' : '') }))),
    cardio ? h('span', { class: 'badge-ic sm ' + sport }, icon(typeIcon('', sport))) : chip('layers', String(nSets)));
  const msg = h('p', { class: 'err' });
  let body;
  if (f.step === 0) {
    body = [h('div', { class: 'q' }, icon('bolt'), h('h1', {}, 'Wie hart war es?')),
      bigScale(R10, () => f.srpe, v => { f.srpe = v; keep(); setTimeout(() => { if (view === 'finish' && f.step === 0) next(); }, 240); }),
      h('div', { class: 'row spread small muted ends' }, h('span', {}, 'sehr leicht'), h('span', {}, 'maximal')),
      f.srpe != null ? h('button', { class: 'primary', 'aria-label': 'Weiter', onclick: next }, icon('right')) : null];
  } else if (f.step === 1) {
    body = [h('div', { class: 'q' }, icon('pulse'), h('h1', {}, 'Beschwerden?')),
      h('button', { class: 'pill wide' + (pains.every(c => f.pain[c.id] === 0) ? ' on' : ''), 'aria-label': 'Nichts gespürt', onclick: () => { pains.forEach(c => { f.pain[c.id] = 0; delete f.pain_at[c.id]; }); to(2); } }, icon('check'), 'Nichts gespürt'),
      pains.map(c => painField(c, f, names, keep)),
      h('p', { class: 'center' }, h('button', { class: 'link', onclick: report }, icon('plus'), 'Andere Beschwerde melden')),
      msg,
      h('button', { class: 'primary', 'aria-label': 'Weiter', onclick: () => { const miss = pains.find(c => !(c.id in f.pain)); if (miss && !f.skipOk) { f.skipOk = true; msg.textContent = compLabel(miss.id) + ' fehlt noch (0 = nichts). Nochmal tippen geht ohne.'; return; } to(2); } }, icon('right'))];
  } else {
    const note = h('textarea', { id: 'note', placeholder: 'Notiz für Chad', 'aria-label': 'Notiz' }); note.value = f.note;
    note.addEventListener('change', () => { f.note = note.value.trim(); keep(); });
    const title = (cardio ? !f.named : active.free) ? h('input', { id: 'title', value: f.title, 'aria-label': 'Name der Einheit' }) : null;
    if (title) title.addEventListener('change', () => { f.title = title.value.trim() || (cardio ? SPORT[sport][1] : 'Freie Einheit'); keep(); });
    const dur = (d) => () => { f.duration_min = Math.max(1, f.duration_min + d); keep(); render(); };
    const km = (d) => () => { f.distance_km = Math.max(0, Math.round(((f.distance_km == null ? f.kmStart - d : f.distance_km) + d) * 10) / 10); render(); };
    const send = () => {
      f.note = note.value.trim(); if (title) f.title = title.value.trim() || f.title;
      if (f.srpe == null) { to(0); return; }
      let out, complete = false;
      if (cardio) {
        out = { schema: 'chad.session/1', id: f.date + '-' + slug(f.title) + '-' + rand4(), date: f.date, sport, title: f.title, plan: f.plan, source: 'checkoff',
                duration_min: f.duration_min, srpe: f.srpe, note: f.note, pain: f.pain, exercises: [], app: { version: APP_VERSION } };
        if (sport === 'run' && !f.gear && gearItems('run').length) { msg.textContent = 'Welcher Schuh?'; return; }
        if (f.distance_km) out.distance_km = f.distance_km;
        if (f.gear) out.gear = f.gear;
        if (f.cond) out.cond = f.cond;
      } else {
        if (!nSets) { msg.textContent = 'Noch kein Satz.'; return; }
        const dup = active.plan ? planDone({ title: active.plan.title, date: active.plan.date }) : null;
        if (dup && !f.dupOk) { f.dupOk = true; msg.textContent = 'Diese Einheit ist schon abgeschlossen (' + dayWord(dup.date) + '). Nochmal tippen speichert sie zusätzlich; sonst unten verwerfen.'; return; }
        out = exportSession({ duration_min: f.duration_min, srpe: f.srpe, note: f.note, pain: f.pain, pain_at: Object.keys(f.pain_at).length ? f.pain_at : undefined, title: active.free ? f.title : null });
        const must = active.exercises.filter(e => !e.opt);
        complete = !active.free && must.length > 0 && must.every(e => !e.swapped_from && e.sets.filter(x => x.set_type === 'work').every(x => x.done));
      }
      const hl = highlightsFor(out, complete);
      if (closesWeekKeys(out)) hl.push({ ic: 'star', t: 'Alle Schlüsseleinheiten der Woche', p: 6 });
      saveLocal(out); const hits = newHits(out); medalSeen(hits);
      hits.forEach(x => hl.unshift({ ic: 'trophy', t: x.m.g ? 'Ziel erreicht' : 'Etappe erreicht', v: goalName(x.p, x.m), p: 1, st: 1 }));
      out.app.highlights = hl.map(x => [x.t, x.v, x.sub].filter(Boolean).join(' · '));
      queue('inbox/app/sessions/' + out.id + '.json', out); saveLocal(out);
      cheer = { id: out.id, hl, cooldown: cardio ? [] : active.cooldown };
      if (!cardio) { active = null; store.del(LS.active); }
      fin = null; view = 'cheer'; if (hits.length) celebrate(hits, () => { render(); window.scrollTo(0, 0); }); else { render(); window.scrollTo(0, 0); } flush();
    };
    body = [h('div', { class: 'q' }, icon('clock'), h('h1', {}, f.rec ? 'Noch etwas?' : cardio ? 'Wie viel?' : 'Passt die Zeit?')), title,
      cardio && !f.rec ? h('div', { class: 'seg' }, [[today(), 'Heute'], [addDays(today(), -1), 'Gestern']].map(([d, l]) => h('button', { class: 'segb' + (f.date === d ? ' on' : ''), 'aria-pressed': f.date === d ? 'true' : 'false', onclick: () => { f.date = d; render(); } }, l))) : null,
      f.rec ? h('div', { class: 'fact soft mid' }, icon('check'), h('span', {}, [Math.round(f.duration_min) + '′', f.distance_km ? deNum(f.distance_km) + ' km' : ''].filter(Boolean).join(' · ') + ' von Garmin')) : stepper('clock', 'Minuten', String(f.duration_min), dur(-1), dur(1), (v) => { if (v) f.duration_min = Math.round(v); keep(); render(); }),
      cardio && !f.rec && sport !== 'other' ? stepper(SPORT[sport][0], 'km', f.distance_km == null ? '–' : deNum(f.distance_km), km(-0.5), km(0.5), (v) => { f.distance_km = v == null || v <= 0 ? null : Math.round(v * 100) / 100; render(); }, 'optional') : null,
      cardio ? gearPicker(sport, f) : null,
      note, h('p', { class: 'center' }, painChips(f.pain), h('button', { class: 'link', onclick: report }, icon('pulse'), 'Beschwerde melden')), msg,
      h('button', { class: 'primary', 'aria-label': 'Senden', onclick: send }, icon('check'), 'Fertig'),
      f.rec ? null : cardio ? h('div', { class: 'fact soft mid' }, icon('cloud'), h('span', {}, 'Garmin-Werte kommen nach'))
        : h('p', { class: 'center' }, h('button', { class: 'link danger', 'aria-label': 'Einheit verwerfen', onclick: (ev) => {
            const b = ev.currentTarget;
            if (b.dataset.sure) { active = null; store.del(LS.active); view = 'home'; render(); }
            else { b.dataset.sure = '1'; b.replaceChildren(icon('trash'), 'Wirklich verwerfen?'); }
          } }, icon('trash')))];
  }
  return h('div', { class: 'page narrow wizard' }, head, body);
}

// ---------- Highlights: nur wenn es einen Anlass gibt (rules/core.md I) ----------
function closesWeekKeys(ses) {      // diese Einheit ist die letzte offene Schlüsseleinheit der Woche (Liste aus dem Wochenplan im Repo)
  const data = (cockpit && cockpit.data) || {}, wdoc = data['cockpit/meta'] && data['weeks/' + data['cockpit/meta'].currentWeek];
  if (!wdoc || ses.date < wdoc.from || ses.date > wdoc.to) return false;
  const keys = (wdoc.plan && wdoc.plan.key) || [], open = keys.filter(x => !x.done);
  return keys.length >= 2 && open.length > 0 && open.every(x => x.t === ses.title || (ses.plan && x.t === ses.plan.title));
}
function paceText(minPerKm) { const sec = Math.round(minPerKm * 60); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' /km'; }
function highlightsFor(ses, complete) {
  const out = [], sport = ses.sport || 'strength', word = SPORT_WORD[sport] || SPORT_WORD.other;
  if (sport === 'strength') for (const e of (ses.exercises || [])) {
    const hst = exHistory(e.exercise).filter(x => x.d < ses.date), sets = localSets(e), work = sets.filter(x => x[3] === 'w');
    if (hst.length < 3 || !work.length) continue;      // erst ab drei früheren Tagen, wie im Cockpit
    const now = e1rmOfSets(sets), prevE = Math.max(0, ...hst.map(x => x.e != null ? x.e : (e1rmOfSets(x.sets) || 0)));
    if (now != null && prevE > 0 && now > prevE) { out.push({ ic: 'trophy', t: e.exercise, v: 'e1RM ' + deNum(now) + ' kg', sub: '+' + deNum(Math.round((now - prevE) * 10) / 10), p: 1 }); continue; }
    const prevW = [].concat(...hst.map(x => x.sets.filter(y => y[3] === 'w'))), maxW = Math.max(0, ...prevW.map(x => x[0])), top = work.reduce((a, c) => c[0] > a[0] ? c : a);
    if (maxW > 0 && top[0] > maxW) { out.push({ ic: 'trophy', t: e.exercise, v: 'Schwerster Satz: ' + deNum(top[0]) + ' kg × ' + top[1], p: 2 }); continue; }
    let best = null;
    for (const x of work) { const pr = Math.max(0, ...prevW.filter(y => y[0] >= x[0]).map(y => y[1])); if (pr > 0 && x[1] > pr && (!best || x[1] - pr > best.d)) best = { x, pr, d: x[1] - pr }; }
    if (best) out.push({ ic: 'up', t: e.exercise, v: deNum(best.x[0]) + ' kg × ' + best.x[1], sub: 'bisher ' + best.pr, p: 3 });
  }
  const prev = [], dates = allDates();
  for (const d of dates) if (d <= ses.date) dayEntries(d).forEach(x => { if (x.id !== ses.id) prev.push(Object.assign({ d }, x)); });
  const same = prev.filter(x => x.s === sport), min = ses.duration_min, km = ses.distance_km;
  if (km) {
    const ks = same.filter(x => x.k), top = Math.max(0, ...ks.map(x => x.k));
    if (ks.length >= 3 && km > top) out.push({ ic: 'trophy', t: word[1] + ' ' + word[0], v: deNum(km) + ' km', sub: 'bisher ' + deNum(top), p: 1 });
    else if (ks.length >= 3) { const lastAsLong = ks.filter(x => x.k >= km).map(x => x.d).sort().pop(), weeks = lastAsLong ? Math.floor(dayDiff(lastAsLong, ses.date) / 7) : 0; if (weeks >= 6) out.push({ ic: 'up', t: word[1] + ' ' + word[0] + ' seit ' + weeks + ' Wochen', v: deNum(km) + ' km', p: 2 }); }
    if (sport === 'run' && km >= 3 && min) { const ps = same.filter(x => x.k >= 3 && x.m).map(x => x.m / x.k); if (ps.length >= 3 && min / km < Math.min(...ps)) out.push({ ic: 'bolt', t: 'Schnellster Lauf', v: paceText(min / km), p: 2 }); }
  }
  if (sport !== 'strength' && min) { const ms = same.filter(x => x.m).map(x => x.m); if (ms.length >= 5 && min > Math.max(...ms)) out.push({ ic: 'clock', t: word[1] + ' ' + word[0] + ' nach Zeit', v: Math.round(min) + '′', p: 3 }); }
  if (min && ses.srpe) { const ls = same.filter(x => x.m && x.r).map(x => x.m * x.r); if (ls.length >= 5 && min * ses.srpe > Math.max(...ls)) out.push({ ic: 'bolt', t: 'Höchste Last', v: String(Math.round(min * ses.srpe)), sub: word[0], p: 4 }); }
  const lastSame = same.map(x => x.d).filter(d => d < ses.date).sort().pop(), off = lastSame ? dayDiff(lastSame, ses.date) - 1 : 0;
  if ((sport === 'strength' || sport === 'run') && same.length >= 3 && off >= backRule().min && !same.some(x => x.d === ses.date)) out.push({ ic: 'repeat', t: sport === 'run' ? 'Erster Lauf' : 'Wieder da', v: 'nach ' + off + ' Tagen Pause', p: sport === 'run' ? 5 : 0 });
  if (ses.date >= mondayOf(today())) { const a = serieNow(null), b = serieNow(ses);      // diese Einheit macht die Trainingswoche voll
    if (b && b.ok && !a.ok) out.push({ ic: 'flame', wk: 1, t: b.v > 1 ? b.v + ' Wochen in Folge' : 'Trainingswoche voll', sub: b.p.ms.some(m => m.v === b.v) ? 'Meilenstein' : '', p: 5 }); }
  const n = same.length + 1;
  if (n >= 25 && n % 25 === 0) out.push({ ic: 'star', t: n + '. ' + word[0], p: 5 });
  if (complete) out.push({ ic: 'check', t: 'Plan komplett', v: (ses.exercises || []).reduce((a, e) => a + e.sets.filter(x => x.set_type === 'work').length, 0) + ' Sätze', p: 7 });
  return out.sort((a, b) => a.p - b.p).slice(0, 5);
}
function hlCard(x) { return h('div', { class: 'hl p' + x.p }, h('span', { class: 'hl-ic' }, icon(x.ic)), h('div', { class: 'grow' }, h('div', { class: 'hl-t' }, x.t), x.v ? h('div', { class: 'hl-v' }, x.v) : null), x.sub ? h('span', { class: 'small muted nowrap' }, x.sub) : null); }
function confetti(n) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const old = document.getElementById('confetti'); if (old) old.remove();
  const colors = ['#19e0a3', '#ffb648', '#5aa9ff', '#ff7a90', '#c69bff', '#f4f5f6'], box = h('div', { id: 'confetti', 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) { const p = document.createElement('i'), r = Math.random;
    p.style.cssText = 'left:' + (r() * 100).toFixed(1) + '%;background:' + colors[i % colors.length] + ';animation-delay:' + (r() * 0.5).toFixed(2) + 's;animation-duration:' + (1.5 + r() * 1.3).toFixed(2) + 's;--dx:' + ((r() - 0.5) * 160).toFixed(0) + 'px;--rot:' + (r() * 900 - 450).toFixed(0) + 'deg;width:' + (6 + r() * 6).toFixed(0) + 'px;height:' + (8 + r() * 8).toFixed(0) + 'px';
    box.appendChild(p); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3600);
}
function viewCheer() {
  const ses = cheer && findLocal(cheer.id);
  if (!ses) return viewHome();
  const sport = ses.sport || 'strength', nWork = (ses.exercises || []).reduce((a, e) => a + e.sets.filter(x => x.set_type === 'work').length, 0), nx = nextUp(true);
  if (!cheer.fired) { cheer.fired = true; if (!cheer.hl.some(x => x.st)) { setTimeout(() => confetti(cheer.hl.some(x => x.p <= 5) ? 70 : 28), 80); buzz(cheer.hl.length ? [40, 60, 40, 60, 120] : [40, 60, 80]); } }      // nach der Bühne kein Konfetti
  return h('div', { class: 'page narrow cheer' },
    h('div', { class: 'bigcheck' + (cheer.hl.some(x => x.p <= 5) ? ' gold' : '') }, svg('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true' }, svg('circle', { cx: 60, cy: 60, r: 52, class: 'bc-ring' }), svg('path', { d: 'M38 62l15 15 30-33', class: 'bc-tick' }))),
    h('h1', { class: 'center' }, cheer.hl.some(x => x.p === 0) ? 'Wieder da!' : cheer.hl.some(x => x.p <= 2) ? 'Stark!' : 'Geschafft'), h('div', { class: 'center muted' }, nameOf(ses.title)[0]),
    h('div', { class: 'metas center' }, ses.duration_min != null ? chip('clock', Math.round(ses.duration_min) + '′') : null, nWork ? chip('layers', String(nWork)) : null, ses.distance_km ? chip(SPORT[sport][0], deNum(ses.distance_km) + ' km') : null, ses.srpe != null ? chip('bolt', deNum(ses.srpe)) : null),
    linksDone(linkOfSes(ses), true),
    cheer.hl.length ? h('div', { class: 'hls' }, cheer.hl.filter(x => !x.st).map(x => x.wk ? weekBurst(x) : hlCard(x))) : null,
    sport === 'strength' ? backCheer(ses) : null,
    Object.keys(ses.pain || {}).filter(k => ses.pain[k] >= 3).map(k => ampelCard(k, ses.pain[k])),
    nx ? nextCard(nx) : null,
    cheer.cooldown && cheer.cooldown.length ? h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => sheet('Cooldown', cheer.cooldown.map(c => h('p', {}, c))) }, icon('info'), 'Cooldown')) : null,
    h('button', { class: 'primary', 'aria-label': 'Zur Übersicht', onclick: () => { mark('fin:' + cheer.id); cheer = null; homeOff = 0; homeDay = null; show('home', null); } }, icon('check')));
}

// ---------- Rückkehr nach einer Kraftpause ----------
/* Pause = volle Tage ohne Krafteinheit. Schwellen und Bänder rechnet das Repo (scripts/comeback.py), die Stufen stehen in
   rules/integration.md 8. Vergleich je Übung: bestes e1RM der letzten zwei Einheiten vor der Pause; war dort „schwer“ und jetzt
   „leicht“ geplant, gilt derselbe Abschlag wie bei der Startlast. */
function backRule() { return Object.assign({ min: 8, ref: 21, ok: 97, show: 28, bands: [] }, (appdata && appdata.back) || {}); }
function backInfo() {
  const td = today(), r = backRule(), L = allDates().filter(d => d <= td && d >= addDays(td, -150) && dayEntries(d).some(x => x.s === 'strength'));
  if (!L.length) return null;
  const last = L[L.length - 1], off = dayDiff(last, td) - 1;
  if (off >= r.min) return { due: true, from: last, days: off };
  for (let i = L.length - 1; i > 0 && dayDiff(L[i], td) <= r.show; i--) { const g = dayDiff(L[i - 1], L[i]) - 1; if (g >= r.min) return { due: false, from: L[i - 1], to: L[i], days: g }; }
  return null;
}
function backDue() { const b = backInfo(); return b && b.due ? b : null; }
function backBand(days) { return backRule().bands.find(b => days >= b[0] && days <= b[1]) || null; }
function backRows(info, names) {
  const r = backRule(), out = [];
  for (const n of names || exNames()) {
    const hst = exHistory(n).filter(x => x.e != null), pre = hst.filter(x => x.d <= info.from && dayDiff(x.d, info.from) <= r.ref).slice(-2), post = hst.filter(x => x.d >= info.to);
    if (!pre.length || !post.length) continue;
    const pts = post.map(x => ({ d: x.d, p: 100 * x.e / Math.max(...pre.map(y => y.e * (bandOfDay(x) === 'l' && bandOfDay(y) === 'h' ? repRule().light : 1))) }));
    out.push({ n, pts, now: pts[pts.length - 1].p, ok: pts.some(x => x.p >= r.ok), band: backBand(dayDiff(pre[pre.length - 1].d, post[0].d) - 1), main: exMeta(n).ty === 'compound' ? 1 : 0, w: pre[pre.length - 1].e });
  }
  return out.sort((a, b) => b.main - a.main || b.w - a.w);
}
/* Hat Chad die Einheit schon als Wiedereinstieg geplant (Wort im Einleitungssatz, docs/agents.md 3.4), kürzt die App nicht noch einmal. */
function planReduced(plan) { return /wiedereinstieg/i.test([plan.title, plan.intro].concat((plan.hints || []).map(x => x.l)).join(' ').replace(/\b(kein|keine|ohne)\s+wiedereinstieg\w*/gi, '')); }
function backScale(band, pts, ok, label) {      // Achse 75–110 %: Band = erste Einheit nach früheren Pausen, Linie = Stand vor der Pause
  const W = 320, H = label ? 46 : 26, y = 13, x = (p) => 6 + (Math.max(75, Math.min(110, p)) - 75) / 35 * (W - 12), n = pts.length;
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'bkscale', role: 'img', 'aria-label': (n ? pts.map(a => Math.round(a.p) + ' %').join(', ') + ' vom Stand vor der Pause' : 'Übliche erste Einheit') + (band ? '; nach früheren Pausen ' + band[2] + ' bis ' + band[4] + ' %' : '') },
    svg('line', { x1: 6, x2: W - 6, y1: y, y2: y, class: 'bk-axis' }),
    band ? svg('rect', { x: x(band[2]).toFixed(1), y: y - 8, width: Math.max(4, x(band[4]) - x(band[2])).toFixed(1), height: 16, rx: 8, class: 'bk-band' }) : null,
    svg('line', { x1: x(100), x2: x(100), y1: y - 11, y2: y + 11, class: 'bk-ref' }),
    n > 1 ? svg('polyline', { points: pts.map(a => x(a.p).toFixed(1) + ',' + y).join(' '), class: 'bk-way' }) : null,
    pts.map((a, i) => svg('circle', { cx: x(a.p).toFixed(1), cy: y, r: i === n - 1 ? 6 : 3.5, class: 'bk-dot' + (i === n - 1 ? ' last' + (ok ? ' ok' : '') : '') })),
    label ? [band ? svg('text', { x: ((x(band[2]) + x(band[4])) / 2).toFixed(1), y: 40, class: 'lbl mid' }, band[2] + '–' + band[4] + ' %') : null, !band || x(100) - (x(band[2]) + x(band[4])) / 2 > 62 ? svg('text', { x: x(100), y: 40, class: 'lbl mid' }, 'vorher') : null] : null);
}
function backList(rows, open) {
  return h('div', { class: 'bklist' }, rows.map(r => h(open ? 'button' : 'div', { class: 'bkrow', 'aria-label': open ? r.n + ' ansehen' : null, onclick: open ? () => { closeSheet(); exName = r.n; backTo = 'home'; show('exercise'); } : null },
    h('div', { class: 'row spread' }, h('span', { class: 'bk-n' }, r.n), h('strong', { class: 'nowrap' + (r.ok ? ' okt' : '') }, Math.round(r.now) + ' %', r.ok ? icon('check') : null)), backScale(r.band, r.pts, r.ok))));
}
function backLegend(rows) { return h('div', { class: 'gleg small muted' }, h('span', {}, h('i', { class: 'bk-lb' }), 'üblich nach Pausen'), h('span', {}, h('i', { class: 'bk-lr' }), 'Stand vorher')); }
function backCard(wk) {            // Startseite, nur an dem Tag, an dem die erste Krafteinheit ansteht
  const b = backDue(); if (!b || active || fitSick()) return null;
  const td = today(), plan = planList().find(p => !planDone(p) && planDate(p) === td) || null;
  if (!plan && !wk.items.some(x => x.sport === 'strength' && !x.done && placeDay(x, wk.today) === wk.today)) return null;
  const sub = !plan ? 'weniger Sätze als sonst' : fitFirstBack(plan) ? 'zwei Sätze je Übung reichen' : planReduced(plan) ? 'Plan ist schon leichter' : 'letzter Satz optional';
  return h('button', { class: 'recap backcard', 'aria-label': 'Erste Krafteinheit nach ' + b.days + ' Tagen Pause, mehr dazu', onclick: () => backSheet(b) }, h('span', { class: 'badge-ic sm' }, icon('repeat')),
    h('div', { class: 'grow' }, h('strong', {}, 'Wiedereinstieg'), h('div', { class: 'small muted' }, b.days + ' Tage Pause · ' + sub)), icon('right', 'faint'));
}
function backTile() {              // danach: wie viele Übungen wieder auf dem Stand vor der Pause sind
  const b = backInfo(); if (!b || b.due || active) return null;
  const rows = backRows(b), ok = rows.filter(r => r.ok).length; if (!rows.length || ok === rows.length) return null;
  return h('button', { class: 'recap backcard', 'aria-label': 'Rückweg: ' + ok + ' von ' + rows.length + ' Übungen wieder auf dem Stand vor der Pause', onclick: () => backSheet(b) }, miniRing(ok / rows.length, icon('up'), 'strength'),
    h('div', { class: 'grow' }, h('strong', {}, 'Rückweg'), h('div', { class: 'small muted' }, ok + ' von ' + rows.length + ' Übungen zurück')), icon('right', 'faint'));
}
function backSheet(b) {
  if (b.due) { const band = backBand(b.days);
    sheet('Nach ' + b.days + ' Tagen Pause', h('div', { class: 'facts' },
      h('div', { class: 'fact' }, icon('layers'), h('span', {}, b.days >= 15 ? 'Diese Woche etwa 70 % der Sätze' : 'Heute etwa 70 % der Sätze')),
      h('div', { class: 'fact' }, icon('gauge'), h('span', {}, 'Eine Wiederholung mehr in Reserve'))),
      band ? [h('div', { class: 'kicker sep' }, 'So kamst du bisher zurück'), backScale(band, [], false, true), h('p', { class: 'small muted' }, 'Erste Einheit nach ' + band[0] + ' bis ' + band[1] + ' Tagen Pause, gemessen am e1RM davor. Weniger ist heute kein Rückschritt.')] : null,
      h('button', { class: 'primary', 'aria-label': 'Verstanden', onclick: closeSheet }, icon('check')));
    return; }
  const rows = backRows(b);
  sheet('Rückweg', h('p', { class: 'small muted' }, 'e1RM seit der Pause (' + b.days + ' Tage) gegen den Stand davor'), backList(rows, true), backLegend());
}
function backCheer(ses) {          // Abschlussbild: der Rückweg der Übungen von heute
  const b = backInfo(); if (!b || b.due || ses.date < b.to) return null;
  const rows = backRows(b, [...new Set((ses.exercises || []).map(e => e.exercise))]).filter(r => r.pts[r.pts.length - 1].d === ses.date);
  return rows.length ? h('div', { class: 'recap bkcheer' }, h('div', { class: 'kicker' }, 'Rückweg'), backList(rows.slice(0, 5), false), backLegend()) : null;
}

// ---------- Trainingswochen in Folge ----------
/* Regel und Joker rechnet das Repo (scripts/build_goals.py, Weg „Kraft-Serie“); die App ergänzt nur die laufende Woche. */
function serieDoc() { const g = goalsDoc(); return (g && g.paths.find(p => p.typ === 'kraft_serie' && p.wk && p.cur)) || null; }
function serieNow(add) {           // add: Einheit, die noch nicht im Verlauf steht
  const p = serieDoc(); if (!p) return null;
  const mon = mondayOf(today()), row = p.wk.find(w => w[0] === mon), ex = !!(row && row[4]); let k = 0, r = 0;
  for (let i = 0; i < 7; i++) { const d = addDays(mon, i), es = dayEntries(d).concat(add && add.date === d ? [{ s: add.sport || 'strength' }] : []); if (es.some(x => x.s === 'strength')) k++; r += es.filter(x => x.s === 'run').length; }
  const was = !!row && row[1] === 'ok', ok = was || k >= 3 || (ex && r >= 2), wk = p.wk.filter(w => w[0] < mon).concat([[mon, ok ? 'ok' : 'now', k, r, ex ? 1 : 0]]);
  return { p, wk, ok, ex, k, r, v: p.cur.v + (ok && !was ? 1 : 0) };
}
function serieChip() {
  const s = serieNow(null); if (!s || !(s.v || (s.p.yr && s.p.yr[1]))) return null;
  const t = s.v ? String(s.v) : s.p.yr[0] + '/' + s.p.yr[1];
  return h('button', { class: 'meta serie' + (s.ok ? ' on' : ''), 'aria-label': s.v ? s.v + (s.v === 1 ? ' Trainingswoche' : ' Trainingswochen in Folge') : s.p.yr[0] + ' von ' + s.p.yr[1] + ' Trainingswochen', onclick: () => serieSheet(serieNow(null)) }, icon(s.v ? 'flame' : 'calendar'), t);
}
const SERIE = { ok: ['flame', 'zählt'], pause: ['moon', 'Pause'], joker: ['star', 'Joker'], miss: ['minus', 'zu wenig'] };
function serieBody(s) {
  const jk = s.p.jk, need = s.ex ? 2 : 3, have = s.ex ? s.r : s.k;
  const dot = (w) => { const kw = isoWeek(w[0]); return h('div', { class: 'sw ' + w[1], role: 'img', 'aria-label': 'KW ' + kw + ': ' + (w[1] === 'now' ? 'läuft, ' + have + ' von ' + need : SERIE[w[1]][1]) },
    w[1] === 'now' ? miniRing(have / need, h('span', { class: 'small' }, have + '/' + need), s.ex ? 'run' : 'strength') : h('span', { class: 'sw-c' }, icon(SERIE[w[1]][0])), h('span', { class: 'small muted' }, String(kw))); };
  return h('div', {}, h('div', { class: 'swrow' }, s.wk.slice(-12).map(dot)),
    h('div', { class: 'facts' },
      h('div', { class: 'fact' }, icon(s.ok ? 'check' : s.ex ? 'run' : 'dumbbell'), h('span', {}, s.ok ? 'Diese Woche zählt' : s.ex ? 'Pause: Die Serie bleibt stehen, mit 2 Läufen wächst sie' : 'Ab 3 Krafteinheiten zählt die Woche')),
      jk ? h('div', { class: 'fact' }, icon('star'), h('span', {}, jk.left > 0 ? 'Joker frei bis ' + shortDate(jk.to) + ', er überbrückt eine schwache Woche' : 'Joker genutzt, der nächste kommt am ' + shortDate(addDays(jk.to, 1)))) : null));
}
function serieSheet(s) {
  sheet('Trainingswochen', h('div', { class: 'stat gstat' }, h('span', { class: 'num' }, String(s.v || s.p.yr[0])), h('span', { class: 'unit' }, s.v ? (s.v === 1 ? 'Woche' : 'Wochen in Folge') : 'von ' + s.p.yr[1] + ' Wochen')), serieBody(s),
    h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { closeSheet(); view = 'exercises'; openGoals(s.p.id); } }, icon('target'), 'Meilensteine')));
}

// ---------- Zielbezug: worauf eine Einheit einzahlt ----------
/* Stand, Etappen und Haken kommen aus dem Repo (scripts/build_goals.py). Damit der Bezug direkt nach der Einheit stimmt,
   rechnet die App denselben Zwischenstand aus dem Verlauf: bei Sätzen die Wiederholungen bei der Ziellast (je Satz höchstens
   die Zielzahl), beim Lauf und Rad die längste Einheit, sonst die Summe seit Beginn des Wegs. */
function repsAt(sets, t) { return sets.filter(x => x[3] === 'w' && (x[0] || 0) >= t[0] - 1e-6).map(x => Math.min(t[1], x[1] || 0)).sort((a, b) => b - a).slice(0, t[2]).reduce((a, b) => a + b, 0); }
function goalVal(p, t, from, to) {   // t = Ziellast [kg, Wdh., Sätze] bei Sätzen
  const a = from > (p.ab || '') ? from : p.ab || '', days = () => allDates().filter(d => d >= a && d <= to), sp = p.typ === 'rad_max' ? 'ride' : 'run';
  if (p.typ === 'satz') return t ? Math.max(0, ...exHistory(p.ex).filter(x => x.d >= a && x.d <= to).map(x => repsAt(x.sets, t))) : 0;
  if (p.typ === 'lauf_max' || p.typ === 'rad_max') return Math.max(0, ...days().map(d => Math.max(0, ...dayEntries(d).filter(x => x.s === sp).map(x => x.k || 0))));
  if (p.typ === 'summe') return sumAt(p, to, from);
  if (p.typ === 'kraft_serie') { const sn = to >= today() && !from ? serieNow(null) : null; return sn && sn.p === p ? sn.v : p.cur ? p.cur.v || 0 : 0; }
  if (p.typ === 'kraft_anzahl') return days().filter(d => dayEntries(d).some(x => x.s === 'strength')).length;
  if (p.typ === 'ausdauer_stunden') return days().reduce((s, d) => s + dayEntries(d).filter(x => x.s !== 'strength').reduce((q, x) => q + (x.m || 0) / 60, 0), 0);
  return p.cur && p.cur.v != null && (!p.cur.d || p.cur.d <= to) ? p.cur.v : 0;
}
function goalNeed(m) { return m.s ? m.s[1] * m.s[2] : m.v; }
function goalHit(p, m, to) { if (m.done) return m.done <= to; const need = goalNeed(m); return need != null && p.typ !== 'messwert' && p.typ !== 'kraft_serie' && goalVal(p, m.s, '', to) >= need - (/_max$/.test(p.typ) ? 0.05 : 1e-6); }
function goalStep(p, to) {           // nächste Etappe an einem Tag: { m, have, need, frac, i, n }
  const main = p.ms.filter(m => !m.st), i = p.ms.findIndex(m => !goalHit(p, m, to)), m = p.ms[i]; if (!m || goalNeed(m) == null) return null;
  const have = goalVal(p, m.s, '', to), need = goalNeed(m), prev = i > 0 && !m.s ? p.ms[i - 1].v || 0 : m.s ? 0 : (p.start || [0, 0])[1];
  return { m, have, need, prev, frac: need > prev ? Math.max(0, Math.min(1, (have - prev) / (need - prev))) : 0, i: main.indexOf(m) + 1, n: main.length };
}
function goalUnit(p, v) {
  if (p.typ === 'summe') return sumText(p, v) + ' ' + (p.q === 'kraft' && Math.round(v) === 1 ? 'Einheit' : p.unit);
  if (p.typ === 'satz') return v + (v === 1 ? ' Wiederholung' : ' Wiederholungen');
  if (/_max$/.test(p.typ)) return deNum(Math.round(v * 10) / 10) + ' km';
  if (p.typ === 'ausdauer_stunden') return v < 1 ? Math.round(v * 60) + '′' : deNum(Math.round(v * 10) / 10) + ' h';
  return Math.round(v) + (p.typ === 'kraft_anzahl' ? (Math.round(v) === 1 ? ' Einheit' : ' Einheiten') : ' ' + p.unit);
}
function goalRest(p, st) { if (p.typ === 'messwert') return /test/i.test(st.m.l) ? 'steht noch aus' : 'Ziel ' + deNum(st.need) + ' ' + p.unit; if (p.typ === 'summe') return st.need - st.have > 0 && st.have > 0 ? 'noch ' + goalUnit(p, st.need - st.have) : p.ab > today() ? 'ab ' + shortDate(p.ab) : '0 von ' + goalUnit(p, st.need); return st.frac >= 0.5 ? 'noch ' + goalUnit(p, st.need - st.have) : (st.have > 0 ? 'schon ' : '') + (p.typ === 'satz' || !(st.have > 0) ? goalUnit(p, st.have).split(' ')[0] + ' von ' + goalUnit(p, st.need) : goalUnit(p, st.have)); }      // anfangs zählt das Geschaffte, kurz vor der Etappe der Rest
function goalName(p, m) { if (p.typ === 'summe') return p.way ? m.l : p.q === 'kraft' ? m.l + ' Einheiten' : p.q === 'last' ? m.l + ' bewegt' : p.q === 'uebung' ? m.l + ' Bankdrücken' : m.l + (p.q === 'lauf' ? ' gelaufen' : ' geradelt'); return p.typ === 'satz' ? p.t.replace(/\s*\d+\s*kg$/, '') + ' ' + m.l : p.typ === 'kraft_anzahl' ? m.l + ' Einheiten' : p.typ === 'ausdauer_stunden' ? m.l + ' Ausdauer' : m.l; }
/* Summen (plans/medaillen.md, „sets“ im Ziele-Dokument): Einheiten, bewegte Last, Kilometer, dazu die Reisen. Der Stand kommt
   aus dem Repo; was nur das Gerät schon kennt, kommt dazu, und für jeden Tag lässt sich der damalige Stand rechnen. */
function allPaths() { const g = goalsDoc(); return g ? g.paths.concat(g.sets || []) : []; }
function sumFmt(v, dec) { return v.toLocaleString('de-DE', { maximumFractionDigits: dec, minimumFractionDigits: 0 }); }
function sumText(p, v) { return sumFmt(v, p.q === 'kraft' ? 0 : p.unit === 't' ? (v < 1000 ? 1 : 0) : v < 100 ? 1 : 0); }
let sumMemo = { m: {} };
function sumIdx(p) {                 // Beiträge je Tag: h mit dem Gerät, r nur aus dem Repo
  const raw = (localStorage.getItem(LS.sessions) || '') + '|' + (localStorage.getItem(LS.gone) || ''); if (sumMemo.a !== appdata || sumMemo.raw !== raw) sumMemo = { a: appdata, raw, m: {} };
  const key = p.q + '|' + (p.ex || ''); if (sumMemo.m[key]) return sumMemo.m[key];
  const h = new Map(), r = new Map(), add = (m, d, v) => { if (v) m.set(d, (m.get(d) || 0) + v); }, days = (appdata && appdata.days) || {}, loc = localSessions();
  if (p.q === 'last' || p.q === 'uebung') {
    const t = (sets) => sets.reduce((a, x) => a + (x[0] || 0) * (x[1] || 0), 0) / 1000, ex = (appdata && appdata.exercises) || {}, mine = new Set(loc.flatMap(q => (q.exercises || []).map(e => e.exercise)));
    for (const n of new Set([...Object.keys(ex), ...mine])) { if ((p.q === 'uebung' && n !== p.ex) || /plank|hold|wall sit|halten/i.test(n)) continue;
      const rs = (ex[n] && ex[n].s) || []; rs.forEach(x => add(r, x.d, t(x.sets))); (mine.has(n) ? exHistory(n) : rs).forEach(x => add(h, x.d, t(x.sets))); }
  } else {
    const sp = p.q === 'kraft' ? 'strength' : p.q === 'lauf' ? 'run' : 'ride', val = (es) => p.q === 'kraft' ? (es.some(x => x.s === sp) ? 1 : 0) : es.reduce((a, x) => a + (x.s === sp ? x.k || 0 : 0), 0), own = new Set(loc.map(q => q.date).concat(goneList().map(q => q.date)));
    for (const d in days) { add(r, d, val(days[d])); if (!own.has(d)) add(h, d, val(days[d])); } own.forEach(d => add(h, d, val(dayEntries(d))));
  }
  return (sumMemo.m[key] = { h: [...h].sort((a, b) => a[0] < b[0] ? -1 : 1), r: [...r] });
}
function sumAt(p, to, from) {
  const x = sumIdx(p), a = p.ab || '', z = p.to || '9', sum = (l, lo, hi) => l.reduce((q, [d, v]) => q + (d >= lo && d <= hi ? v : 0), 0);
  if (from && from > a) return sum(x.h, from, to < z ? to : z);
  return Math.max(0, ((p.cur && p.cur.v) || 0) - sum(x.r, a, z) + sum(x.h, a, to < z ? to : z));
}
function sumsFor(x) {                // die Summen, zu denen eine Einheit beiträgt; Reise zuerst
  const g = goalsDoc(), q = x.sport === 'strength' ? ['kraft', 'last', 'uebung'] : x.sport === 'run' ? ['lauf'] : x.sport === 'ride' ? ['rad'] : [];
  return ((g && g.sets) || []).filter(p => !p.arch && q.includes(p.q) && (p.q !== 'uebung' || (x.names || []).includes(p.ex)) && x.date >= (p.ab || '') && x.date <= (p.to || '9')).sort((a, b) => (b.way ? 1 : 0) - (a.way ? 1 : 0));
}
function linkPaths(x) {              // x: { sport, date, names, km, label, kind } → der Weg, auf den die Einheit vor allem einzahlt
  const g = goalsDoc(); if (!g) return [];
  const ps = g.paths.filter(p => x.date >= (p.ab || '')), of = (t) => ps.find(p => p.typ === t), out = [];
  if (x.sport === 'strength') { ps.filter(p => p.typ === 'satz' && (x.names || []).includes(p.ex)).forEach(p => out.push(p)); if (!out.length && of('kraft_anzahl')) out.push(of('kraft_anzahl')); }
  else if (x.sport === 'run') { const p = of('lauf_max'), best = p ? goalVal(p, null, '', addDays(x.date, -1)) : 0; out.push(p && (x.kind === 'run_long' || /lang/i.test(x.label || '') || (x.km && x.km >= best * 0.97)) ? p : of('ausdauer_stunden')); }
  else if (x.sport === 'ride') { const p = of('rad_max'), id = (i) => ps.find(q => q.id === i); out.push(/ftp/i.test(x.label || '') ? id('ftp') : x.kind === 'hard' && id('sst') ? id('sst') : p && (/lang|ausfahrt/i.test(x.label || '') || (x.km || 0) >= 80) ? p : of('ausdauer_stunden')); }
  else out.push(of('ausdauer_stunden'));
  return out.filter(Boolean).slice(0, 2);
}
function goGoal(id) { closeSheet(); if (view !== 'exercises') { view = 'exercises'; } openGoals(id); }
function goalRing(o) {               // o: frac, from (wächst von dort), ghost (heute möglich), text, cls
  const R = 23, C = 2 * Math.PI * R, off = (f) => (C * (1 - Math.max(0, Math.min(1, f)))).toFixed(1), grow = o.from != null && o.from < o.frac && motionOn();
  const arc = svg('circle', { cx: 28, cy: 28, r: R, class: 'arc', 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': off(grow ? o.from : o.frac), transform: 'rotate(-90 28 28)' });
  if (o.frac <= 0) arc.setAttribute('class', 'arc zero');
  if (grow) setTimeout(() => { arc.setAttribute('stroke-dashoffset', off(o.frac)); }, 420 + (o.delay || 0));
  return h('span', { class: 'gring goalring ' + (o.cls || '') }, svg('svg', { viewBox: '0 0 56 56', 'aria-hidden': 'true' }, svg('circle', { cx: 28, cy: 28, r: R, class: 'track' }),
    o.ghost > o.frac ? svg('circle', { cx: 28, cy: 28, r: R, class: 'ghost', 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': off(o.ghost), transform: 'rotate(-90 28 28)' }) : null, arc), h('span', { class: 'gr-in' }, o.text));
}
function ringText(p, st) { if (p.typ === 'summe') return st.have < 9999 ? String(Math.round(st.have)) : icon(p.icon); return p.typ === 'satz' || p.typ === 'kraft_anzahl' ? String(st.have) : /_max$/.test(p.typ) ? deNum(Math.round(st.have * 10) / 10) : p.typ === 'ausdauer_stunden' ? String(Math.round(st.have)) : icon(p.icon); }
function linkRow(p, st, sub, o) {
  o = o || {};
  return h('button', { class: 'glink', 'aria-label': goalName(p, st.m) + ', ' + (typeof sub === 'string' ? sub : goalRest(p, st)) + ', zum Ziel', onclick: () => goGoal(p.id) },
    goalRing({ frac: st.frac, from: o.from, ghost: o.ghost, delay: o.delay, text: ringText(p, st), cls: goalCls(p) }), h('div', { class: 'grow' }, h('strong', {}, goalName(p, st.m)), h('div', { class: 'small muted' }, sub)), o.end || null);
}
function weekRow(sport, date, before) {      // die Woche: Punkte füllen sich
  const mon = mondayOf(date); if (!SPORT[sport] || sport === 'other') return null;
  const wk = mon === mondayOf(today()) ? weekData(0) : mon === mondayOf(addDays(today(), 7)) ? weekData(1) : null, plan = wk ? wk.items.filter(x => x.sport === sport && !x.opt).length : 0;
  if (!plan && sport !== 'strength') return null;
  let k = 0; for (let i = 0; i < 7; i++) { const d = addDays(mon, i); if (d <= date || before === undefined) k += dayEntries(d).filter(x => x.s === sport).length; }
  const n = Math.max(sport === 'strength' ? 3 : 0, plan, k); if (n < 2 || n > 7) return null;
  const has = before ? k - 1 : k, word = sport === 'strength' ? 'Krafteinheiten' : sport === 'run' ? 'Läufe' : 'Radeinheiten';
  return h('div', { class: 'gweek ' + sport, role: 'img', 'aria-label': k + ' von ' + n + ' ' + word + ' diese Woche' }, h('span', { class: 'gw-d' }, Array.from({ length: n }, (_, i) => h('i', { class: i < has ? 'on' : i < k ? 'on new' : '' }))), h('span', { class: 'small muted' }, k + ' von ' + n + ' ' + word));
}
function linkBox(rows, title) { rows = rows.filter(Boolean); return rows.length ? h('div', { class: 'glinks' }, h('div', { class: 'kicker' }, title || 'Zahlt ein auf'), rows) : null; }
function linksPlanned(x) {           // vor der Einheit: Stand heute und was heute möglich ist (heller Bogen)
  const to = today(), at = Object.assign({}, x, { date: x.date > to ? x.date : to }), rows = linkPaths(at).concat(sumsFor(at)).map(p => {
    const st = goalStep(p, to); if (!st) return null; let pot = null;
    if (p.typ === 'summe') { const e = p.q === 'uebung' && (x.ex || []).find(q => resolveName(q.n).name === p.ex), r = e && planReps(e), kg = e && parseFloat(String(e.load || '').replace(',', '.')); pot = st.have + (p.q === 'kraft' ? 1 : r && kg ? (e.nsets || 0) * r.lo * kg / 1000 : x.km || 0); if (p.q === 'last' || pot < st.need) return null; }      // Summen nur zeigen, wenn die Stufe heute fällt
    if (p.typ === 'satz' && x.ex) { const e = x.ex.find(q => resolveName(q.n).name === p.ex), r = e && planReps(e), kg = e && parseFloat(String(e.load || '').replace(',', '.')); if (r && kg >= st.m.s[0]) pot = Math.min(e.nsets || 0, st.m.s[2]) * Math.min(r.hi, st.m.s[1]); }
    else if (/_max$/.test(p.typ) && x.km) pot = x.km; else if (p.typ === 'kraft_anzahl') pot = st.have + 1; else if (p.typ === 'ausdauer_stunden' && x.min) pot = st.have + x.min / 60;
    const g = pot != null && st.need > st.prev ? Math.max(st.frac, Math.min(1, (pot - st.prev) / (st.need - st.prev))) : 0, can = pot != null && pot >= st.need - 1e-6;
    return linkRow(p, st, can ? (x.date > to ? 'hier möglich' : 'heute möglich') : goalRest(p, st), { ghost: g, end: can ? medalPic(p, st.m, 44, true) : null }); });
  return linkBox(rows.concat(weekRow(x.sport, x.date)));
}
function linksDone(x, grow) {        // nach der Einheit: der Ring wächst um das, was sie gebracht hat
  const prev = addDays(x.date, -1), rows = linkPaths(x).concat(sumsFor(x)).map((p, i) => {
    const a = goalStep(p, prev), b = goalStep(p, x.date); if (!a) return null;
    const hit = !b || b.m !== a.m; if (p.typ === 'summe' && !p.way && !hit) return null;
    const st = hit ? Object.assign({}, a, { have: Math.max(a.need, goalVal(p, a.m.s, '', x.date)), frac: 1 }) : b, d = st.have - a.have;
    const best = p.typ === 'satz' ? repsAt((exHistory(p.ex).find(q => q.d === x.date) || { sets: [] }).sets, a.m.s) : null;
    const sub = hit ? h('span', { class: 'okt' }, 'Etappe erreicht') : d > 0.04 ? [h('strong', { class: 'okt' }, '+' + goalUnit(p, d)), ' · ' + (st.frac >= 0.5 ? 'noch ' + (p.typ === 'satz' || p.typ === 'kraft_anzahl' ? st.need - st.have : goalUnit(p, st.need - st.have)) : goalRest(p, st))] : p.typ === 'satz' ? (best ? 'heute ' + best + ' von ' + st.need : goalRest(p, st)) : x.km && /_max$/.test(p.typ) ? 'heute ' + deNum(Math.round(x.km * 10) / 10) + ' km' : goalRest(p, st);
    return linkRow(p, st, sub, { from: grow ? a.frac : null, delay: i * 180, end: hit ? medalPic(p, a.m, 44) : null }); });
  return linkBox(rows.concat(weekRow(x.sport, x.date, !!grow)), grow ? 'Eingezahlt auf' : 'Zahlte ein auf');
}
function linkOfSes(ses) { return { sport: ses.sport || 'strength', date: ses.date, names: (ses.exercises || []).map(e => e.exercise), km: ses.distance_km, label: ses.title }; }

// Etappen für Monat und Woche: im Repo gesetzt (Ziele-Datei, Wochenplan), hier geprüft
function stepRow(it, from, to) {
  const g = goalsDoc(), p = it.p && g.paths.find(x => x.id === it.p), week = from >= mondayOf(today()); let have = it.have, need = it.v, ok;
  if (p) { const start = p.typ === 'satz' && !week ? '' : /_max$/.test(p.typ) && !week ? '' : from; have = p.typ === 'messwert' ? (p.cur && p.cur.d && p.cur.d >= from ? p.cur.v : 0) : p.typ === 'kraft_serie' ? goalVal({ typ: 'kraft_anzahl' }, null, start, to) : goalVal(p, it.s, start, to); if (p.typ === 'messwert' && need == null) need = have || 1; }
  ok = need != null && have >= need - (p && /_max$/.test(p.typ) ? 0.05 : 1e-6); const c = p ? goalCls(p) : it.sport === 'run' || it.sport === 'ride' ? it.sport : 'strength';
  return h(p ? 'button' : 'div', { class: 'gstep' + (ok ? ' ok' : ''), 'aria-label': it.l + (ok ? ', erreicht' : ''), onclick: p ? () => openGoals(p.id) : null }, miniRing(need ? have / need : 0, icon(ok ? 'check' : p ? p.icon : it.icon), c + (ok ? ' full' : '')), h('span', { class: 'grow' }, it.l),
    p && p.typ === 'satz' && !ok ? h('span', { class: 'small muted' }, have + '/' + need) : !p ? h('span', { class: 'small muted' }, have + '/' + need) : null);
}
function weekSteps() {
  const g = goalsDoc(), wk = weekData(0), mon = mondayOf(today()), set = g && g.week && g.week[wk.w.id]; if (set && set.length) return set.slice(0, 3);
  return [['strength', 'dumbbell', 'Krafteinheit', 'en'], ['run', 'run', 'Lauf', ''], ['ride', 'bike', 'Radeinheit', 'en']].map(([sp, ic, w, pl]) => { const n = wk.items.filter(x => x.sport === sp && !x.opt).length; let k = 0; for (let i = 0; i < 7; i++) k += dayEntries(addDays(mon, i)).filter(x => x.s === sp).length;
    return n ? { l: n + ' ' + (sp === 'run' && n > 1 ? 'Läufe' : w + (n > 1 ? pl : '')), sport: sp, icon: ic, have: k, v: n } : null; }).filter(Boolean);
}

// ---------- Medaillen ----------
/* Jeder Meilenstein ist eine Medaille (medal.js zeichnet sie). Verdient ist sie, sobald das Repo den Haken setzt oder die App
   ihn direkt nach der Einheit selbst erkennt; der eigene Eintrag gilt, bis das Repo nachgerechnet hat. */
const M_COL = { bench: [12, 190, 138], row: [14, 150, 170], bss: [120, 170, 30], hm: [255, 104, 38], ftp: [36, 112, 255], sst: [96, 78, 240], ride: [20, 150, 225], kraft: [30, 165, 110], serie: [255, 140, 24], ausdauer: [226, 40, 72] };
const M_FORM = { satz: ['hex', 'knurl'], lauf_max: ['round', 'track'], rad_max: ['gear', 'spokes'], messwert: ['gear', 'rosette'], kraft_anzahl: ['petal', 'knurl'], kraft_serie: ['petal', 'rosette'], ausdauer_stunden: ['round', 'pulse'] };
/* Summen haben ein eigenes Aussehen: Gesamt in Kupfer auf dunkler Emaille, Jahr in Silber; die letzte Stufe ist Gold. */
const M_SUM = { kraft: ['round', 'rosette', [26, 30, 38], [18, 118, 84]], last: ['round', 'knurl', [26, 30, 38], [128, 26, 44]], uebung: ['hex', 'knurl', [16, 60, 52], [12, 150, 112]], lauf: ['round', 'track', [70, 30, 22], [200, 60, 25]], rad: ['gear', 'track', [18, 38, 84], [24, 84, 205]] };
function medalLook(p, m) {
  const f = M_SUM[p.q]; if (p.typ !== 'summe' || !f) return { shape: (M_FORM[p.typ] || ['round'])[0], pat: p.id === 'ftp' ? 'pulse' : (M_FORM[p.typ] || [0, 'spokes'])[1], tone: m.g ? 'gold' : m.st ? 'iris' : 'steel', color: m.st ? [24, 28, 40] : M_COL[p.id] || [25, 200, 150], glow: m.st ? [150, 160, 255] : M_COL[p.id] || [25, 224, 163] };
  if (p.grp === 'jahr') { const c = p.q === 'rad' ? [36, 112, 255] : [255, 104, 38]; return { shape: f[0], pat: 'spokes', tone: m.g ? 'gold' : m.st ? 'iris' : 'steel', color: m.st ? [24, 28, 40] : c, glow: m.st ? [150, 160, 255] : c }; }
  return { shape: f[0], pat: f[1], tone: m.g ? 'gold' : 'copper', color: m.g ? f[3] : f[2], glow: m.g ? f[3] : [226, 138, 92] };
}
function medalKey(p, m) { return p.id + '|' + m.l; }
function medalBook() { return store.get(LS.medals, null); }
function medalDate(p, m) { if (m.done) return m.done; const e = (medalBook() || {})[medalKey(p, m)]; return e && e.d && e.at > genOf(cockpit) - 36e5 ? e.d : null; }
function medalSpec(p, m, mini) {
  const f = medalLook(p, m), d = medalDate(p, m), main = p.ms.filter(x => !x.st), l = m.l; let big = l, small = '';
  if (p.typ === 'summe') { big = String(m.v); small = p.way ? l.toUpperCase() : p.q === 'kraft' ? 'EINHEITEN' : p.unit === 't' ? 'TONNEN' : 'KM' + (p.year ? ' ' + p.year : ''); } else if (p.typ === 'satz') { small = 'KG'; if (mini) big = deNum(m.s[0]); } else if (/_max$/.test(p.typ)) { big = deNum(m.v); small = 'KM'; } else if (p.typ === 'kraft_anzahl') { big = String(m.v); small = 'EINHEITEN'; } else if (p.typ === 'kraft_serie') { big = String(m.v); small = 'WOCHEN'; } else if (p.typ === 'ausdauer_stunden') { big = String(m.v); small = 'STUNDEN'; }
  else if (/test/i.test(l)) { big = 'FTP'; small = 'TEST'; } else if (p.unit === 'W') { big = String(m.v); small = 'WATT'; } else { const q = /^(.*?)\s*min\b/.exec(l); big = q ? q[1].replace(/^1 × /, '') : l; small = 'MINUTEN'; }
  const long = (x) => new Date(x + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  return { key: medalKey(p, m) + '|' + (d || '-') + (mini ? '|m' : ''), mini, shape: f.shape, pat: f.pat, tone: f.tone, color: f.color, icon: ICONS[p.icon] || ICONS.target, big, small,
    pip: m.st ? null : [main.indexOf(m) + 1, main.length], locked: !d, back: [p.t.replace(/\s*\d+\s*kg$/, ''), l, d ? long(d) : m.by ? 'bis ' + long(m.by) : '', d && p.start && p.start[1] && !m.s ? 'von ' + deNum(p.start[1]) + ' ' + p.unit : ''] };
}
const medalJobs = []; let medalBusy = false, medalEye = null;
function medalWork() {               // eine Medaille je Bild, damit das Blättern flüssig bleibt
  const j = medalJobs.shift(); if (!j) { medalBusy = false; return; } medalBusy = true;
  if (j.c.isConnected) { Medal.draw(j.c, j.s); j.c.classList.add('in'); } (window.requestIdleCallback || ((f) => setTimeout(f, 16)))(() => requestAnimationFrame(medalWork), { timeout: 120 });
}
function medalPic(p, m, size, lit) {     // stehendes Bild; lit: als verdient zeigen (Vorschau)
  const c = document.createElement('canvas'), px = Math.round(size * Math.min(3, window.devicePixelRatio || 2)), s = medalSpec(p, m, size < 80); c.width = c.height = px; c.className = 'medal'; c.style.width = c.style.height = size + 'px'; c.setAttribute('aria-hidden', 'true');
  if (lit && s.locked) { s.locked = false; s.key += '|lit'; }
  if (!medalEye && 'IntersectionObserver' in window) medalEye = new IntersectionObserver((es) => es.forEach(e => { if (!e.isIntersecting) return; medalEye.unobserve(e.target); medalJobs.push({ c: e.target, s: e.target._spec }); if (!medalBusy) medalWork(); }), { rootMargin: '160px' });
  c._spec = s; if (medalEye) setTimeout(() => medalEye.observe(c), 0); else setTimeout(() => { medalJobs.push({ c, s }); if (!medalBusy) medalWork(); }, 0);
  return c;
}
function medalAll() { return allPaths().flatMap(p => p.ms.map(m => ({ p, m, d: medalDate(p, m) }))); }
function openMedals() { prog = { lvl: 'medals', g: '', sport: prog.sport }; render(); window.scrollTo(0, 0); }
function medalTile() {
  const all = medalAll(); if (!all.length) return null;
  const got = all.filter(x => x.d).sort((a, b) => a.d < b.d ? 1 : -1), next = all.filter(x => !x.d && !x.m.st && x.p.ms.find(m => !medalDate(x.p, m)) === x.m && x.m.by).sort((a, b) => a.m.by < b.m.by ? -1 : 1);
  return h('button', { class: 'ptile mtile', 'aria-label': 'Medaillen: ' + got.length + ' verdient', onclick: openMedals }, h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, 'Medaillen'), h('div', { class: 'pt-v' }, String(got.length), h('span', { class: 'tc-u' }, 'verdient'))),
    h('span', { class: 'mstack' }, got.concat(next).slice(0, 3).map(x => medalPic(x.p, x.m, 58))), icon('right', 'faint'));
}
function medalName(p) { return p.way ? '→ ' + p.way[p.way.length - 1].l : p.t.replace(/ gesamt$/, '').replace(/\s*\d+\s*kg$/, ''); }
let medalMore = false;
function progMedals() {
  const g = goalsDoc(); if (!g) { prog.lvl = 'hub'; return progHub(); }
  const got = medalAll().filter(x => x.d).sort((a, b) => a.d < b.d ? 1 : -1), few = got.length < 3, max = medalMore ? got.length : 9, grp = (p) => p.grp || (/^(kraft_anzahl|ausdauer_stunden)$/.test(p.typ) ? 'jahr' : 'ziel');
  const cell = (x, size, foot) => h('button', { class: 'mcell' + (x.d ? '' : ' off'), 'aria-label': medalName(x.p) + ' ' + x.m.l + (x.d ? ', erreicht am ' + shortDate(x.d) : ', noch offen'), onclick: () => medalSheet(x.p, x.m) }, medalPic(x.p, x.m, size), h('span', { class: 'mc-l' }, x.m.l), h('span', { class: 'small muted mc-n' }, medalName(x.p).replace(/ \d{4}$/, x.d ? '$&' : '')), foot);
  const open = (id) => allPaths().filter(p => !p.arch && grp(p) === id).map(p => { const m = p.ms.find(q => !medalDate(p, q)); if (!m) return null; const st = p.typ === 'messwert' ? null : goalStep(p, today());      // je Reihe nur die nächste Stufe
    return cell({ p, m }, 96, st && st.m === m ? h('span', { class: 'gbar mbar' }, pbar('gbar-f ' + goalCls(p), st.frac * 100)) : null); }).filter(Boolean);
  const sec = (t, cells) => cells.length ? [h('div', { class: 'kicker sep' }, t), h('div', { class: 'mgrid' }, cells)] : null;
  return h('div', { class: 'page' }, h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; render(); }, 'bare'), h('h1', { class: 'exname grow' }, 'Medaillen'), h('span', { class: 'meta' }, icon('trophy'), String(got.length))),
    got.length ? [h('div', { class: 'kicker sep' }, 'Verdient'), h('div', { class: 'mgrid' + (few ? ' big' : '') }, got.slice(0, max).map(x => cell(x, few ? 148 : 108, h('span', { class: 'small okt' }, shortDate(x.d) + (x.d.slice(0, 4) === today().slice(0, 4) ? '' : x.d.slice(2, 4)))))),
      got.length > max ? h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { medalMore = true; render(); } }, 'Alle ' + got.length)) : null] : null,
    sec('Gesamt', open('ges')), sec('Jahr ' + g.year, open('jahr')), sec('Ziele', open('ziel')));
}

// ---------- Reise: Summe der Kilometer als Strecke auf der Karte ----------
/* Orte und Kilometer kommen aus plans/medaillen.md (`way`), die Umrisse aus land.json (Natural Earth, tools/build_land.mjs).
   Mercator, Großkreis zwischen den Orten; gelaufen durchgezogen, offen gepunktet. */
let landP = null;
function landData() { return landP || (landP = fetch('land.json').then(r => r.json()).catch(() => { landP = null; return null; })); }
function tripMap(p, maxH) {
  const way = p.way, W = 340, rd = Math.PI / 180, my = (la) => -Math.log(Math.tan(Math.PI / 4 + la * rd / 2)), xs = way.map(w => w.p[1] * rd), ys = way.map(w => my(w.p[0])), lim = (f, a) => f(...a);
  const bw = Math.max(0.02, lim(Math.max, xs) - lim(Math.min, xs)), bh = Math.max(0.02, lim(Math.max, ys) - lim(Math.min, ys)), H = Math.round(Math.max(230, Math.min(maxH || 430, bh / bw * (W - 150) + 64))), k = Math.min((W - 150) / bw, (H - 64) / bh), cx = (lim(Math.max, xs) + lim(Math.min, xs)) / 2, cy = (lim(Math.max, ys) + lim(Math.min, ys)) / 2;
  const X = (lo) => W / 2 + (lo * rd - cx) * k, Y = (la) => H / 2 + (my(la) - cy) * k, have = goalVal(p, null, '', today()), f1 = (n) => n.toFixed(1);
  const vec = (q) => [Math.cos(q[0] * rd) * Math.cos(q[1] * rd), Math.cos(q[0] * rd) * Math.sin(q[1] * rd), Math.sin(q[0] * rd)];
  const mid = (a, b, f) => { const u = vec(a), v = vec(b), w = Math.acos(Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2])) || 1e-9, s1 = Math.sin((1 - f) * w) / Math.sin(w), s2 = Math.sin(f * w) / Math.sin(w), q = u.map((n, i) => n * s1 + v[i] * s2); return [Math.asin(q[2]) / rd, Math.atan2(q[1], q[0]) / rd]; };
  const pts = []; for (let i = 1; i < way.length; i++) for (let j = i > 1 ? 1 : 0; j <= 20; j++) pts.push({ v: way[i - 1].v + (way[i].v - way[i - 1].v) * j / 20, p: mid(way[i - 1].p, way[i].p, j / 20) });
  const n = pts.findIndex(q => q.v > have), done = n < 0 ? pts.slice() : pts.slice(0, n); let me = pts[pts.length - 1].p;
  if (n > 0) { const a = pts[n - 1], b = pts[n]; me = mid(a.p, b.p, (have - a.v) / ((b.v - a.v) || 1)); done.push({ p: me }); } else if (n === 0) me = pts[0].p;
  const d = (l) => l.map((q, i) => (i ? 'L' : 'M') + f1(X(q.p[1])) + ' ' + f1(Y(q.p[0]))).join(''), c = goalCls(p), land = svg('g', { class: 'tm-land' });
  const side = way.map((w, i) => { const nb = [way[i - 1], way[i + 1]].filter(Boolean), m = nb.reduce((a, q) => a + X(q.p[1]), 0) / nb.length, r = m <= X(w.p[1]) + 1; return r && X(w.p[1]) + 12 + w.l.length * 6.6 > W ? false : !r && X(w.p[1]) - 12 - w.l.length * 6.6 < 0 ? true : r; });
  const mx = X(me[1]), mY = Y(me[0]), near = way.map((w, i) => ({ i, q: Math.abs(Y(w.p[0]) - mY) })).sort((a, b) => a.q - b.q)[0], right = near.q < 22 ? !side[near.i] : true, kmT = sumText(p, have) + ' km';
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'tripmap ' + c, role: 'img', 'aria-label': p.t + ': ' + kmT + ' von ' + sumFmt(way[way.length - 1].v, 0) + ' km' }, land,
    svg('path', { d: d(pts), class: 'tm-way' }), done.length > 1 ? [svg('path', { d: d(done), class: 'tm-glow' }), svg('path', { d: d(done), class: 'tm-done', pathLength: 1 })] : null,
    way.map((w, i) => { const x = X(w.p[1]), y = Y(w.p[0]), on = have >= w.v, big = !i || w.m; return svg('g', { class: 'tm-c' + (on ? ' on' : '') + (big ? '' : ' via') }, svg('circle', { cx: f1(x), cy: f1(y), r: big ? 4 : 2.2 }), svg('text', { x: f1(x + (side[i] ? 9 : -9)), y: f1(y + 4), 'text-anchor': side[i] ? 'start' : 'end' }, w.l)); }),
    svg('g', { class: 'tm-me' }, svg('circle', { cx: f1(mx), cy: f1(mY), r: 6, class: 'tm-ping' }), svg('circle', { cx: f1(mx), cy: f1(mY), r: 5.5, class: 'tm-dot' }), svg('text', { x: f1(mx + (right ? 11 : -11)), y: f1(mY + 4.5), 'text-anchor': right ? 'start' : 'end' }, kmT)));
  landData().then(g => { if (!g) return; const trace = (str, close) => { const a = decodeInts(str); let la = 0, lo = 0, out = '', px = 1e9, py = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i + 1 < a.length; i += 2) { la += a[i]; lo += a[i + 1]; const x = X(lo / 100), y = Y(la / 100); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); if (Math.abs(x - px) + Math.abs(y - py) < 0.7 && i + 3 < a.length) continue; out += (out ? 'L' : 'M') + f1(x) + ' ' + f1(y); px = x; py = y; }
      return x1 < 0 || x0 > W || y1 < 0 || y0 > H ? '' : out + (close ? 'Z' : ''); };
    land.append(svg('path', { d: g.land.map(l => trace(l, true)).join(''), class: 'tm-l', 'fill-rule': 'evenodd' }), svg('path', { d: g.rand.map(l => trace(l)).join(''), class: 'tm-b' })); });
  return el;
}
function sumChart(p) {               // Summe über die Zeit, die nächste Stufe als Linie
  const l = sumIdx(p).h.filter(x => x[0] >= (p.ab || '') && x[0] <= (p.to || '9')), now = goalVal(p, null, '', today()), st = goalStep(p, today()); if (l.length < 2) return null;
  const W = 320, H = 150, L = 12, R = 14, T = 20, B = 22, ts = (d) => Date.parse(d + 'T12:00'), t0 = ts(l[0][0]), t1 = Math.max(ts(today()), t0 + 864e5), hi = Math.max(now, st ? st.need : 0) * 1.02, x = (d) => f(L + (ts(d) - t0) / (t1 - t0) * (W - L - R)), y = (v) => f(T + (1 - v / hi) * (H - T - B)), f = (n) => n.toFixed(1);
  let sum = now - l.reduce((a, q) => a + q[1], 0); const line = l.map(([d, v]) => { sum += v; return x(d) + ',' + y(sum); });
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart goal', role: 'img', 'aria-label': goalUnit(p, now) + ' seit ' + shortDate(l[0][0]) },
    st ? [svg('line', { x1: L, x2: W - R, y1: y(st.need), y2: y(st.need), class: 'grid' }), svg('text', { x: W - R, y: +y(st.need) - 5, class: 'lbl end hi' }, st.m.l)] : null,
    svg('polyline', { points: line.concat(x(today()) + ',' + y(now)).join(' '), class: 'line ' + goalCls(p) }), svg('circle', { cx: x(today()), cy: y(now), r: 4.5, class: 'pt last ' + goalCls(p) }),
    svg('text', { x: L, y: H - 4, class: 'lbl' }, shortDate(l[0][0])), svg('text', { x: W - R, y: H - 4, class: 'lbl end' }, 'heute'));
}
let medalLive = null;
function medalSheet(p, m) {
  const d = medalDate(p, m), S = p.way ? 210 : 260, px = Math.round(S * Math.min(2, window.devicePixelRatio || 2)), c = document.createElement('canvas'), st = d ? null : goalStep(p, today()), mine = st && st.m === m; c.width = c.height = px; c.className = 'medal live'; c.style.width = c.style.height = S + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Medaille ' + p.t + ' ' + m.l + ', ziehen dreht, antippen wendet');
  sheet(p.t, h('div', { class: 'mshow' }, c), h('div', { class: 'center' }, h('div', { class: 'ms-t' }, m.l), h('div', { class: 'muted small' }, (p.way ? sumFmt(m.v, 0) + ' km' + (d ? ' · ' : '') : '') + (d ? 'erreicht am ' + shortDate(d) + d.slice(0, 4) : m.by ? 'geplant bis ' + shortDate(m.by) + m.by.slice(0, 4) : ''))),
    p.way ? tripMap(p) : null,
    mine ? h('div', { class: 'glinks bare' }, linkRow(p, st, goalRest(p, st))) : null, m.h ? h('p', { class: 'small muted center' }, m.h) : null, view === 'exercises' && prog.lvl === 'goal' ? null : h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => goGoal(p.id) }, icon(p.typ === 'summe' ? 'trophy' : 'target'), p.typ === 'summe' ? 'Alle Stufen' : 'Zum Ziel')));
  if (medalLive) medalLive.stop(); medalLive = Medal.live(c, medalSpec(p, m), { still: !motionOn() });
}

// ---------- Feier: Etappe und Hauptziel ----------
/* Vier Stufen: Einheit (Ring wächst, linksDone) · Woche voll (weekBurst) · Etappe (diese Bühne) · Hauptziel (Bühne mit Weg).
   Ablauf der Bühne: Der Ring der Etappe schließt sich, daraus dreht sich die Medaille heran, Licht läuft über das Metall. */
function newHits(ses) {              // Etappen, die genau diese Einheit erreicht hat
  const g = goalsDoc(); if (!g) return [];
  const prev = addDays(ses.date, -1), sn = serieNow(null), out = [];
  for (const p of allPaths()) for (const m of p.arch ? [] : p.ms) { if (medalDate(p, m)) continue;
    const hit = p.typ === 'kraft_serie' ? sn && sn.p === p && ses.date >= mondayOf(today()) && sn.ok && sn.v >= m.v && p.cur.v < m.v : ses.date >= (p.ab || '') && ses.date <= (p.to || '9') && goalHit(p, m, ses.date) && !goalHit(p, m, prev);
    if (hit) out.push({ p, m, d: ses.date }); }
  return out;
}
function medalSeen(list) { const b = medalBook() || {}; list.forEach(x => { b[medalKey(x.p, x.m)] = { d: x.d, at: Date.now() }; }); store.set(LS.medals, b); }
function medalInbox() {              // Haken aus dem Repo, die hier noch nicht gefeiert wurden (Lauf von der Uhr, FTP-Test)
  const g = goalsDoc(); if (!g || active || view !== 'home' || !document.getElementById('sheet').hidden || document.getElementById('stage')) return;
  const b = medalBook(), all = medalAll().filter(x => x.m.done).map(x => ({ p: x.p, m: x.m, d: x.m.done }));
  if (!b) { store.set(LS.medals, {}); medalSeen(all); return; }        // erster Start: Altes gilt als gesehen
  if (all.some(x => x.p.grp) && !Object.keys(b).some(k => /^[gj]-/.test(k))) {      // die Summen sind neu: die jüngste Medaille feiern, danach die Sammlung zeigen
    const sums = all.filter(x => x.p.grp).sort((x, y) => x.d < y.d ? 1 : -1); medalSeen(sums); celebrate(sums.slice(0, 1), () => { view = 'exercises'; openMedals(); }); return; }
  const fresh = all.filter(x => { const e = b[medalKey(x.p, x.m)]; return !e || e.d < addDays(x.d, -1); }); if (!fresh.length) return;
  medalSeen(fresh); const near = fresh.filter(x => dayDiff(x.d, today()) <= 21).slice(-3); if (near.length) celebrate(near, () => render());
}
function dust(cv, col, gold) {       // feiner Metallstaub: löst sich beim Aufsetzen, treibt langsam aus
  const x = cv.getContext('2d'), D = Math.min(2, window.devicePixelRatio || 2), W = cv.width = cv.clientWidth * D, H = cv.height = cv.clientHeight * D, cx = W / 2, cy = H * 0.5, r = Math.random, hot = gold ? [255, 214, 140] : [226, 236, 244], ps = [];
  for (let i = 0; i < (gold ? 90 : 60); i++) { const a = r() * 6.283, v = (30 + 190 * Math.pow(r(), 2.2)) * D, q = 120 * D; ps.push({ x: cx + Math.cos(a) * q, y: cy + Math.sin(a) * q, vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: (0.5 + 1.5 * Math.pow(r(), 2)) * D, l: 1.3 + r() * 2.2, c: r() < 0.62 ? hot : col, w: 4 + r() * 7, p: r() * 6 }); }
  let last = performance.now(), t = 0; const step = (now) => { if (!cv.isConnected) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt; x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter'; let on = false;
    for (const p of ps) { const k = t / p.l; if (k >= 1) continue; on = true; const f = Math.exp(-2.1 * dt); p.vx *= f; p.vy = p.vy * f - 5 * D * dt; p.x += p.vx * dt; p.y += p.vy * dt; const al = Math.min(1, k * 9) * Math.pow(1 - k, 1.4) * (0.55 + 0.45 * Math.sin(p.w * t + p.p)), R = p.s * 3.2, g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, R); g.addColorStop(0, 'rgba(' + p.c + ',' + al.toFixed(3) + ')'); g.addColorStop(0.35, 'rgba(' + p.c + ',' + (al * 0.35).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + p.c + ',0)'); x.fillStyle = g; x.fillRect(p.x - R, p.y - R, 2 * R, 2 * R); }
    if (on) requestAnimationFrame(step); else x.clearRect(0, 0, W, H); }; requestAnimationFrame(step);
}
function celebrate(list, done) {
  const old = document.getElementById('stage'); if (old) old.remove();
  let i = 0, live = null, timers = []; const el = h('div', { id: 'stage', role: 'dialog', 'aria-modal': 'true' }); document.body.appendChild(el); document.documentElement.classList.add('staged');
  const clear = () => { timers.forEach(clearTimeout); timers = []; if (live) live.stop(); live = null; }, at = (ms, f) => timers.push(setTimeout(f, ms));
  const end = () => { clear(); window.removeEventListener('popstate', end); el.classList.add('out'); setTimeout(() => { el.remove(); document.documentElement.classList.remove('staged'); }, motionOn() ? 260 : 0); if (done) done(); };
  const show1 = () => {
    clear(); const { p, m, d } = list[i], gold = !!m.g, col = medalLook(p, m).glow, S = Math.min(300, Math.round(window.innerWidth * 0.74)), mo = motionOn(), D = Math.min(2, window.devicePixelRatio || 2);
    const before = p.typ === 'kraft_serie' ? { have: m.v - 1, need: m.v, frac: 1 - 1 / m.v } : p.typ === 'messwert' ? { have: 0, need: 1, frac: 0 } : (() => { const a = goalStep(p, addDays(d, -1)); return a && a.m === m ? a : { have: goalNeed(m) - 1, need: goalNeed(m), frac: 0.9 }; })();
    const spec = Object.assign(medalSpec(p, m), { locked: false, key: medalKey(p, m) + '|stage|' + d }), c = document.createElement('canvas'), dc = document.createElement('canvas'), R = 47, C = 2 * Math.PI * R; c.width = c.height = S * D; c.className = 'medal live'; dc.className = 'st-dust'; spec.back = medalSpec(p, m).back; spec.back[2] = new Date(d + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
    const arc = svg('circle', { cx: 50, cy: 50, r: R, class: 'st-arc', 'stroke-dasharray': C.toFixed(2), 'stroke-dashoffset': (C * (1 - before.frac)).toFixed(2), transform: 'rotate(-90 50 50)' }), num = h('span', { class: 'st-num' }), fmt = (v) => p.typ === 'satz' || p.typ === 'kraft_anzahl' || p.typ === 'kraft_serie' ? String(Math.round(v)) : p.typ === 'messwert' ? '' : p.typ === 'summe' ? sumFmt(v, p.unit === 't' && before.need < 1000 ? 1 : 0) : deNum(Math.round(v * 10) / 10);
    num.textContent = fmt(before.have); const main = p.ms.filter(x => !x.st), idx = main.indexOf(m), nx = p.ms.find(x => x !== m && !medalDate(p, x)), n0 = p.start && p.start[1] ? p.start : null;
    const count = !gold ? 0 : p.typ === 'summe' ? sumIdx(p).h.filter(x => x[0] >= p.ab && x[0] <= d).length : p.typ === 'satz' ? exHistory(p.ex).filter(x => x.d >= p.ab && x.d <= d).length : allDates().filter(x => x >= p.ab && x <= d && dayEntries(x).some(e => p.sport === 'strength' ? e.s === 'strength' : p.typ === 'ausdauer_stunden' ? e.s !== 'strength' : e.s === p.sport)).length, weeks = Math.max(1, Math.round(dayDiff(n0 ? n0[0] : p.typ === 'summe' ? p.start[0] : p.ab || d, d) / 7));
    el.className = (gold ? 'gold ' : m.st ? 'iris ' : '') + (mo ? 'go' : 'still'); el.style.setProperty('--c', col.join(',')); el.style.setProperty('--s', S + 'px'); el.setAttribute('aria-label', (gold ? 'Ziel erreicht: ' : 'Etappe erreicht: ') + p.t + ' ' + m.l);
    el.replaceChildren(h('div', { class: 'st-in' },
      h('div', { class: 'kicker st-k' }, p.t), h('div', { class: 'st-box' }, h('div', { class: 'st-glow' }), dc, svg('svg', { viewBox: '0 0 100 100', class: 'st-ring', 'aria-hidden': 'true' }, svg('circle', { cx: 50, cy: 50, r: R, class: 'st-track' }), arc), num, c),
      h('div', { class: 'st-txt' }, h('h1', {}, p.way ? m.l : gold ? 'Ziel erreicht' : m.st ? 'Über das Ziel hinaus' : 'Etappe erreicht'), h('div', { class: 'st-l' }, p.way ? sumFmt(m.v, 0) + ' km ' + (p.q === 'lauf' ? 'gelaufen' : 'geradelt') : goalName(p, m))),
      gold ? h('div', { class: 'st-way' }, p.way ? tripMap(p, 230) : goalChart(p), h('div', { class: 'metas center' }, chip('calendar', weeks + ' Wochen'), count ? chip(p.icon, count + (p.sport === 'run' ? ' Läufe' : ' Einheiten')) : null, n0 && !m.s ? chip('up', deNum(n0[1]) + ' → ' + deNum(m.v)) : null))
        : idx >= 0 ? h('div', { class: 'st-lad', 'aria-label': 'Etappe ' + (idx + 1) + ' von ' + main.length }, main.map((x, q) => h('i', { class: q < idx ? 'on' : q === idx ? 'on new' : '' }))) : null,
      nx && !gold ? h('div', { class: 'st-nx small muted' }, 'Als Nächstes ', h('strong', {}, goalName(p, nx))) : null),
      h('button', { class: 'primary st-go', 'aria-label': 'Weiter', onclick: () => { if (++i < list.length) show1(); else end(); } }, icon('check')));
    const land = () => { el.classList.add('landed'); buzz(gold ? [12, 50, 26, 60, 34] : [12, 50, 26]); if (mo) dust(dc, col, gold); };
    if (!mo) { live = Medal.live(c, spec, { still: true }); el.classList.add('landed', 'open'); return; }
    at(260, () => { arc.setAttribute('stroke-dashoffset', '0'); const t0 = performance.now(), run = (now) => { const k = Math.min(1, (now - t0) / 820), e = 1 - Math.pow(1 - k, 3); num.textContent = fmt(before.have + (before.need - before.have) * e); if (k < 1 && num.isConnected) requestAnimationFrame(run); }; requestAnimationFrame(run); });
    at(1120, () => { buzz(10); el.classList.add('open'); live = Medal.live(c, spec, { intro: true, spin: gold ? 3.5 : 2.5, landed: land }); });
  };
  window.addEventListener('popstate', end); show1();
}
function weekBurst(x) {              // Trainingswoche voll: drei Punkte füllen sich, dann springt die Zahl
  const n = +(/^(\d+)/.exec(x.t) || [0, 1])[1], mo = motionOn();
  return h('div', { class: 'wburst' + (mo ? ' go' : '') }, h('span', { class: 'wb-f' }, svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, svg('path', { d: ICONS.flame[0], class: 'wb-o' }), svg('path', { d: 'M12 20.5a3 3 0 0 1-3-3c0-1.6 1.2-2.4 2-4 .6 1 .8 1.4 1.4 2 .2-.9.1-1.6.4-2.3 1.300 1.100 2.200 2.500 2.200 4.300a3 3 0 0 1-3 3z', class: 'wb-i' }))),
    h('div', { class: 'grow' }, h('div', { class: 'wb-n' }, String(n), h('span', { class: 'tc-u' }, n === 1 ? 'Woche voll' : 'Wochen in Folge')), h('span', { class: 'wb-d' }, [0, 1, 2].map(() => h('i')))), x.sub ? h('span', { class: 'tag' }, x.sub) : null);
}

// ---------- Erledigte Einheit: ansehen und korrigieren ----------
async function openDone(id, back) {
  let ses = findLocal(id);
  if (!ses) {
    toast('Lade …');
    try { ses = await getJson('inbox/app/sessions/' + id + '.json'); saveLocal(ses); hideToast(); }
    catch (e) { toast(e instanceof TypeError ? 'Kein Netz' : 'Einheit nicht gefunden'); return; }
  }
  doneId = id; doneBack = back || (['home', 'calendar'].includes(view) ? view : 'home'); show('done', 'done:' + id);
}
let editTimer = null;
function commitEdit(ses) {         // dieselbe Datei noch einmal: der Import ersetzt die Zeilen der früheren Fassung
  ses.edited_at = isoLocal(new Date());
  saveLocal(ses); queue('inbox/app/sessions/' + ses.id + '.json', ses);
  clearTimeout(editTimer); editTimer = setTimeout(() => flush(), 6000);
  closeSheet(); render(); toast('Geändert');
}
function setSheet(ses, e, i) {
  const src = i == null ? null : e.sets[i], lastWork = [...e.sets].reverse().find(x => x.set_type === 'work') || e.sets[e.sets.length - 1] || {};
  const d = src ? Object.assign({}, src) : { set_type: 'work', weight_kg: lastWork.weight_kg || 0, reps: lastWork.reps || 10, rir_min: lastWork.rir_min == null ? 2 : lastWork.rir_min, rir_max: lastWork.rir_max == null ? 2 : lastWork.rir_max, note: '', done: true, done_at: null };
  const warm = d.set_type === 'warmup', st = exMeta(e.exercise).st || 2.5, box = h('div', {}), timed = !warm && doneTimed(e);
  const keep = () => { if (timed && (!src || d.reps !== src.reps)) d.note = 'Sekunden statt Wdh.: ' + d.reps + ' s' + (SIDE_RE.test((e.planned && e.planned.sets) || '') || /pro Seite/.test((src && src.note) || '') ? ' pro Seite' : ''); };
  const setRir = (v) => { v = Math.max(0, Math.min(6, v)); d.rir_min = Math.floor(v); d.rir_max = Math.ceil(v); };
  const draw = () => { const mid = d.rir_min == null ? null : (d.rir_min + d.rir_max) / 2; box.replaceChildren(h('div', {},
    stepper('weight', 'kg', deNum(d.weight_kg || 0), () => { d.weight_kg = nextWeight(e.exercise, d.weight_kg || 0, -1); draw(); }, () => { d.weight_kg = nextWeight(e.exercise, d.weight_kg || 0, 1); draw(); }, (v) => { if (v != null && v >= 0) d.weight_kg = v; draw(); }, src ? '↺ ' + deNum(src.weight_kg || 0) : ''),
    stepper(timed ? 'timer' : 'repeat', timed ? 'Sek.' : 'Wdh.', String(d.reps || 0), () => { d.reps = Math.max(0, (d.reps || 0) - 1); draw(); }, () => { d.reps = (d.reps || 0) + 1; draw(); }, (v) => { if (v != null && v >= 0) d.reps = Math.round(v); draw(); }, src ? '↺ ' + src.reps : ''),
    warm ? null : stepper('gauge', 'RIR', rirText(mid), () => { setRir(mid == null ? 2 : mid - 0.5); draw(); }, () => { setRir(mid == null ? 2 : mid + 0.5); draw(); }, null, ''),
    h('div', { class: 'row center gap' },
      src && ses.exercises.reduce((a, x) => a + x.sets.length, 0) > 1 ? iconBtn('trash', 'Satz löschen', (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.classList.add('sure'); toast('Nochmal tippen zum Löschen'); return; }
        e.sets.splice(i, 1); if (!e.sets.length) ses.exercises.splice(ses.exercises.indexOf(e), 1); commitEdit(ses); }, 'bare') : h('span', { class: 'ib bare ghost' }),
      h('button', { class: 'ib accent xl', 'aria-label': 'Änderung speichern', onclick: () => { keep(); if (src) Object.assign(src, d); else e.sets.push(d); commitEdit(ses); } }, icon('check')),
      h('span', { class: 'ib bare ghost' })))); };
  draw();
  sheet(e.exercise, box);
}
function summarySheet(ses) {
  const sport = ses.sport || 'strength', names = (ses.exercises || []).map(e => e.exercise), pains = painAsks(sport, names, ses.date, ses.pain || {}, true);
  const d = { srpe: ses.srpe, duration_min: ses.duration_min || 1, distance_km: ses.distance_km == null ? null : ses.distance_km, pain: Object.assign({}, ses.pain || {}), pain_at: Object.assign({}, ses.pain_at || {}), gear: gearOfSes(ses), cond: ses.cond || (sport === 'ride' ? (dayEntries(ses.date).find(x => x.id === ses.id) || {}).c || 'dry' : null) }, box = h('div', {});
  const note = h('textarea', { placeholder: 'Notiz für Chad', 'aria-label': 'Notiz' }); note.value = ses.note || '';
  const draw = () => box.replaceChildren(h('div', {},
    field('bolt', 'Härte', scale(R10, () => d.srpe, v => { if (v != null) d.srpe = v; })),
    stepper('clock', 'Minuten', String(d.duration_min), () => { d.duration_min = Math.max(1, d.duration_min - 1); draw(); }, () => { d.duration_min += 1; draw(); }, (v) => { if (v) d.duration_min = Math.round(v); draw(); }),
    sport === 'run' || sport === 'ride' ? stepper(SPORT[sport][0], 'km', d.distance_km == null ? '–' : deNum(d.distance_km), () => { d.distance_km = Math.max(0, Math.round(((d.distance_km || 0) - 0.1) * 10) / 10); draw(); }, () => { d.distance_km = Math.round(((d.distance_km || 0) + 0.1) * 10) / 10; draw(); }, (v) => { d.distance_km = v == null || v <= 0 ? null : Math.round(v * 100) / 100; draw(); }) : null,
    gearPicker(sport, d),
    pains.map(c => painField(c, d, names, () => {})),
    note,
    h('button', { class: 'primary', 'aria-label': 'Änderung speichern', onclick: () => { ses.srpe = d.srpe; ses.duration_min = d.duration_min; if (d.distance_km) ses.distance_km = d.distance_km; else delete ses.distance_km; if (d.gear) ses.gear = d.gear; if (d.cond) ses.cond = d.cond; ses.pain = d.pain; if (Object.keys(d.pain_at).length) ses.pain_at = d.pain_at; else delete ses.pain_at; ses.note = note.value.trim(); commitEdit(ses); } }, icon('check')),
    h('p', { class: 'center' }, h('button', { class: 'link danger', 'aria-label': 'Eintrag löschen', onclick: (ev) => {
      const b = ev.currentTarget, n = (ses.exercises || []).reduce((a, e) => a + e.sets.length, 0), step = +(b.dataset.sure || 0);
      if (step === 0) { b.dataset.sure = '1'; b.replaceChildren(icon('trash'), n ? 'Einheit mit ' + n + ' Sätzen löschen?' : 'Wirklich löschen?'); return; }
      if (step === 1 && n) { b.dataset.sure = '2'; b.replaceChildren(icon('trash'), 'Endgültig löschen'); return; }
      store.set(LS.sessions, localSessions().filter(x => x.id !== ses.id)); dateIndex = null; queueDelete('inbox/app/sessions/' + ses.id + '.json');
      store.set(LS.gone, goneList().filter(g => g.id !== ses.id).concat([{ id: ses.id, date: ses.date, title: (ses.plan && ses.plan.title) || ses.title }]));
      closeSheet(); view = doneBack; render(); toast('Gelöscht'); flush();
    } }, icon('trash'), 'Löschen'))));
  draw();
  sheet('Korrigieren', box);
}
function doneTimed(e) { return e.unit === 's' || (e.unit == null && timedName(e.exercise, e.planned && e.planned.sets)); }
function viewDone() {
  const ses = findLocal(doneId);
  if (!ses) return viewHome();
  const sport = ses.sport || 'strength', exs = ses.exercises || [], waiting = outbox().some(x => x.path.endsWith('/' + ses.id + '.json'));
  const edit = () => summarySheet(ses), pain = Object.keys(ses.pain || {}).filter(k => ses.pain[k] > 0);
  const en = dayEntries(ses.date).find(x => x.id === ses.id) || {}, min = en.f && en.m != null ? en.m : ses.duration_min, km = en.f && en.k != null ? en.k : ses.distance_km;      // mit Aufzeichnung gelten deren Werte
  const tmC = exs.length ? timeCard(ses) : null, strG = exs.length ? strRings(ses, !!tmC) : null;
  return h('div', { class: 'page' },
    h('div', { class: 'row spread' }, iconBtn('left', 'Zurück', () => { clearTimeout(editTimer); flush(); show(doneBack, 'done:' + ses.id); }, 'bare'), waiting ? chip('cloud', 'wartet', 'warnc') : null, iconBtn('note', 'Angaben korrigieren', edit, 'bare')),
    h('div', { class: 'pvcard done', 'data-vt': 'done:' + ses.id }, h('div', { class: 'row' }, h('span', { class: 'badge-ic ok' }, icon('check')), h('div', { class: 'grow' }, h('div', { class: 'kicker' }, weekday(ses.date) + ' ' + shortDate(ses.date) + (ses.edited_at ? ' · korrigiert' : '')), titleKids(ses.title, 'exname', 'h1'))),
    h('div', { class: 'metas' }, chip('clock', min != null ? Math.round(min) + '′' : '–', '', edit), km ? chip(SPORT[sport][0], deNum(km) + ' km', '', edit) : null, chip('bolt', ses.srpe != null ? deNum(ses.srpe) : '–', '', edit),
      (() => { const it = gearById(gearOfSes(ses)); return it ? h('button', { class: 'meta gchipart', 'aria-label': 'Ausrüstung: ' + it.name, onclick: edit }, gearArt(it, 'xs'), it.name) : sport === 'run' && gearItems('run').length && !ses.gear ? chip('shoe', 'Schuh?', 'warnc', edit) : null; })(),
      pain.map(k => chip('pulse', compLabel(k) + ' ' + ses.pain[k], 'warnc', edit)))),
    strG, tmC,
    linksDone(Object.assign(linkOfSes(ses), { km })),
    en.tr ? recBlock(en, ses.date, false, true, (doc) => { if (Object.keys(doc.goal || {}).some(k => k !== 'hard')) document.querySelectorAll('#app .fold[data-l="soll/ist"]').forEach(f => f.remove()); }) : null,       // die Grafik ersetzt den Textabsatz
    ((ses.app && ses.app.highlights) || []).length ? h('div', { class: 'hls' }, ses.app.highlights.map(t => h('div', { class: 'hl' }, h('span', { class: 'hl-ic' }, icon('star')), h('div', { class: 'grow hl-t' }, t)))) : null,
    ses.note ? h('p', { class: 'muted' }, ses.note) : null,
    exs.length ? [(() => { const t = strTimes(ses); return exs.map(e => strExercise(ses, e, t)); })(), strMuscles(ses, en)] : null,
    !exs.length && ses.source === 'checkoff' && !dayEntries(ses.date).some(x => x.id === ses.id && x.f) ? h('div', { class: 'fact soft' }, icon('cloud'), h('span', {}, 'Ohne Aufzeichnung · FIT ergänzt Puls und Zonen')) : null,
    (() => { const f = feedbackFor(ses); return f ? feedbackCard(f, strG ? /^soll\/ist$/i : null) : null; })());
}

// ---------- Beschwerden ----------
/* Melden, einordnen, nachhalten. Den Status (aktiv, beobachten, ruht) rechnet scripts/complaints.py im Repo nach
   rules/core.md II; hier steht, wann gefragt wird. Regionen, Stellen und Warnzeichen kommen aus data/pain_regions.json. */
const C_KINDS = [['pull', 'ziehend'], ['sharp', 'stechend'], ['dull', 'dumpf'], ['burn', 'brennend'], ['stiff', 'steif'], ['tingle', 'kribbelt, taub'], ['loose', 'instabil']];
const C_WHEN = [['load', 'beim Belasten'], ['after', 'danach'], ['morning', 'am Morgen'], ['rest', 'in Ruhe']];
const C_ONSET = [['slow', 'schleichend'], ['sudden', 'plötzlich']];
const C_BEGAN = [['today', 'heute'], ['days', 'ein paar Tage'], ['weeks', 'über 1 Woche'], ['long', 'über 3 Wochen']];
const C_EFFECT = [['normal', 'geht normal'], ['adapt', 'nur angepasst'], ['stop', 'geht nicht']];
const C_STAT = { active: ['aktiv', 'warnc'], watch: ['beobachten', ''], rest: ['ruht', 'dim'] };
let compPend = store.get(LS.comp, []);          // noch nicht übernommene Meldungen: { file, changes }
function compBook() { return (appdata && appdata.complaints) || {}; }
function compOpen() { const seen = new Set(compBook().seen || []); return compPend.filter(x => !seen.has(x.file)); }
function compSplit(id) { const m = /^(.+)_(left|right)$/.exec(id); return m ? [m[1], m[2]] : [id, '']; }
function compReg(id) { const r = compSplit(id)[0]; return (compBook().regions || []).find(x => x.id === r) || null; }
function compLabel(id) { const [r, s] = compSplit(id), reg = compReg(id); return (reg ? reg.label : r.replace(/_/g, ' ')) + (s ? (s === 'left' ? ' links' : ' rechts') : ''); }
function compSpot(c) { const reg = compReg(c.id); return ((reg && reg.spots.find(x => x[0] === c.spot)) || [])[1] || ''; }
function ciPain(ci) { const p = Object.assign({}, ci.pain); ['knee_right', 'shoulder_right'].forEach(k => { if (ci[k] != null && p[k] == null) p[k] = ci[k]; }); return p; }
function compItems() {              // Stand aus dem Repo, ergänzt um Meldungen und Werte, die nur das Gerät schon kennt
  const items = (compBook().items || []).map(c => Object.assign({}, c, { h: c.h.slice() })), get = (id) => items.find(c => c.id === id);
  const put = (c, row) => { c.h.push(row); c.h.sort((a, b) => a[0].localeCompare(b[0])); const v = row[1]; if (v >= 3) { if (c.st !== 'active') c.since = row[0]; c.st = 'active'; } else if (v > 0 && c.st === 'rest') { c.st = 'watch'; c.since = row[0]; } if (v > 0) { c.pos = row[0]; if (c.clean) c.clean = [0, c.clean[1]]; } };
  const stat = {};
  for (const x of compOpen()) for (const ch of x.changes) {
    let c = get(ch.id);
    if (ch.type === 'remove') { const i = items.indexOf(c); if (i >= 0) items.splice(i, 1); continue; }
    if (ch.type === 'status') { stat[ch.id] = ch; continue; }
    if (ch.type === 'value') { if (c) put(c, [ch.date, ch.value, 'r', '']); continue; }
    if (!c) { c = { id: ch.id, side: compSplit(ch.id)[1], st: 'watch', since: ch.date, h: [] }; items.push(c); }
    ['spot', 'kinds', 'when', 'onset', 'began', 'effect', 'flags', 'note'].forEach(k => { if (ch[k] && ch[k].length) c[k] = ch[k]; else if (k !== 'note' || ch.type === 'set') delete c[k]; });
    if ((ch.trigger || []).length) c.trigger = [...new Set((ch.type === 'add' ? c.trigger || [] : []).concat(ch.trigger))];
    if (ch.type === 'add') { delete stat[ch.id]; if (c.st === 'rest') { c.st = 'watch'; c.since = ch.date; } put(c, [ch.date, ch.value, 'r', '']); }
    if ((c.flags || []).length || c.effect === 'adapt' || c.effect === 'stop') c.st = 'active';
  }
  const cis = store.get(LS.cis, {});
  for (const d of Object.keys(cis)) { const p = ciPain(cis[d]); for (const id of Object.keys(p)) { const c = get(id); if (!c || p[id] == null) continue; const i = c.h.findIndex(x => x[0] === d && x[2] === 'm'); if (i >= 0) { if (c.h[i][1] === p[id]) continue; c.h.splice(i, 1); } put(c, [d, p[id], 'm', '']); } }
  for (const s of localSessions()) { if (!s.pain || ((appdata && appdata.days && appdata.days[s.date]) || []).some(x => x.id === s.id)) continue; for (const id of Object.keys(s.pain)) { const c = get(id); if (c) put(c, [s.date, s.pain[id], 's', (s.pain_at || {})[id] || '']); } }
  for (const id of Object.keys(stat)) { const c = get(id), s = stat[id]; if (!c || c.h.some(x => x[1] > 0 && x[0] > s.date)) continue; c.st = s.status; c.since = s.date; if (s.status !== 'active') { delete c.flags; delete c.effect; } }
  const o = { active: 0, watch: 1, rest: 2 };
  return items.sort((a, b) => o[a.st] - o[b.st] || a.id.localeCompare(b.id));
}
function sendComp(changes) {
  const file = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 18) + '-' + rand4() + '.json';
  compPend = compOpen().concat([{ file, changes }]); store.set(LS.comp, compPend);
  queue('inbox/app/complaints/' + file, { schema: 'chad.complaint/1', at: isoLocal(new Date()), changes, app: { version: APP_VERSION } }); flush();
}
/* Wann gefragt wird. Einheit: wenn sie die Region belastet hat. Morgen: täglich nur bei aktiven, sonst am Tag nach der Belastung.
   Ruhende nur nach einer Übung, die als Auslöser gilt oder deswegen ausgesetzt war. */
function compHit(c, sport, names) { const r = compReg(c.id); return !!r && (sport === 'strength' ? names.some(n => r.muscles.includes(exMeta(n).m)) : r.sports.includes(sport)); }
function painAsks(sport, names, date, have, edit) {
  return compItems().filter(c => { if (have && have[c.id] > 0) return true; if (edit && have && c.id in have) return c.st !== 'rest';
    const hit = compHit(c, sport, names);
    if (c.st === 'active') return hit || (!edit && !c.h.some(x => x[0] === date));      // belastet nichts die Region, reicht ein Wert am Tag
    return c.st === 'watch' ? hit : (c.re || []).some(n => names.includes(n)); });
}
function namesOn(date) { const loc = [].concat(...localSessions().filter(s => s.date === date).map(s => (s.exercises || []).map(e => e.exercise))); return [...new Set(loc.concat(exNames().filter(n => exHistory(n).some(x => x.d === date))))]; }
function askMorning(have) {
  const td = today(), y = addDays(td, -1), ent = dayEntries(y), names = ent.some(e => e.s === 'strength') ? namesOn(y) : [];
  return compItems().map(c => {
    const mine = have && c.id in have;                                                    // schon in diesem Check-in beantwortet
    if (!mine && c.h.some(x => x[0] === td)) return null;                                 // heute schon ein Wert da
    const by = ent.find(e => compHit(c, e.s, e.s === 'strength' ? names : [])), re = (c.re || []).find(n => names.includes(n));
    if (c.st === 'active') return { c, why: by ? 'Morgen nach ' + (by.t || SPORT[by.s][1]) : 'einmal am Tag, solange sie aktiv ist' };
    return c.st === 'watch' ? (by ? { c, why: 'Morgen nach ' + (by.t || SPORT[by.s][1]) } : null) : re ? { c, why: 'Morgen nach ' + re } : null;
  }).filter(Boolean).concat(!have ? [] : compItems().filter(c => have[c.id] > 0).map(c => ({ c, why: '' }))).filter((x, i, a) => a.findIndex(y => y.c.id === x.c.id) === i);
}
function gateText() {
  const l = compItems().filter(c => c.st !== 'rest' && (compReg(c.id) || { sports: [] }).sports.includes('run')).map(c => compLabel(c.id));
  return 'Muskelkater ≤ 4' + (l.length ? ', ' + l.join(' und ') + ' ≤ 2' : '');
}
function ampel(v, c) { return v > 5 || (v >= 3 && ((c && c.kinds) || []).includes('sharp')) ? 'red' : v >= 3 ? 'yellow' : v > 0 ? 'green' : ''; }
const AMPEL = { red: ['Rot', 'Heute nichts mehr, was diese Stelle belastet. Die Auslöser fehlen im nächsten Plan, bis es wieder höchstens 2 ist.'],
  yellow: ['Gelb', 'Weitermachen geht, wenn es morgen früh wieder wie vorher ist. Bis dahin leichter oder eine Variante, keine Steigerung.'],
  green: ['Grün', 'Training wie geplant.'] };
function ampelCard(id, v) {
  const c = compItems().find(x => x.id === id), a = ampel(v, c); if (!a) return null;
  return h('div', { class: 'ampel ' + a }, h('i', { class: 'lamp' }), h('div', { class: 'grow' }, h('strong', {}, compLabel(id) + ' ' + v + '/10'), h('div', { class: 'small muted' }, a === 'green' && c && c.st === 'active' ? 'Geht zurück. Noch angepasst weiter und nicht steigern, bis der Wert drei Tage höchstens 2 ist.' : AMPEL[a][1])));
}
function painField(c, f, names, keep, why) {        // Skala, darunter ab 3 die Folge und bei Kraft die Übung
  const box = h('div', {}), lastV = [...c.h].reverse().find(x => x[1] > 0), f1 = () => f.pain[c.id];
  if (!f.pain_at) f.pain_at = {};
  const draw = () => { const v = f1(), hits = names.filter(n => compHit(c, 'strength', [n]));
    box.replaceChildren(...[v >= 3 ? ampelCard(c.id, v) : null, v >= 1 && hits.length > 1 ? h('div', { class: 'chips' }, hits.map(n => h('button', { class: 'gchip' + (f.pain_at[c.id] === n ? ' on' : ''), 'aria-pressed': f.pain_at[c.id] === n ? 'true' : 'false', onclick: () => { if (f.pain_at[c.id] === n) delete f.pain_at[c.id]; else f.pain_at[c.id] = n; keep(); draw(); } }, n))) : null].filter(Boolean)); };
  draw();
  return h('div', { class: 'field' }, h('div', { class: 'slabel' }, icon('pulse'), compLabel(c.id), lastV ? h('span', { class: 'hint' }, '↺ ' + lastV[1] + ' · ' + shortDate(lastV[0])) : null), why ? h('div', { class: 'small muted' }, why) : null,
    scale(R0, () => (c.id in f.pain ? f.pain[c.id] : null), v => { if (v == null) { delete f.pain[c.id]; delete f.pain_at[c.id]; } else { f.pain[c.id] = v; if (!v) delete f.pain_at[c.id]; } keep(); draw(); }), box);
}
function painChips(pain) { return Object.keys(pain || {}).filter(k => pain[k] > 0).map(k => chip('pulse', compLabel(k) + ' ' + pain[k], 'warnc')); }
function painNotice(e) {              // in der Einheit nur bei aktiven Beschwerden der Region
  const c = compItems().find(x => x.st === 'active' && compHit(x, 'strength', [e.exercise])); if (!c) return null;
  return h('button', { class: 'meta warnc pnote', 'aria-label': compLabel(c.id) + ', Schmerz-Ampel ansehen', onclick: () => compSheet(c.id) }, icon('pulse'), compLabel(c.id) + ' · bis 3 weiter');
}

/* Körper zum Antippen: Zeichnung in body/*.webp, Flächen im selben Maß (1000 × 1500, je Eintrag Bildhälfte links und rechts).
   Zeichnung und Muskelflächen nach js-rich-body-highlighter (MIT, body/LICENSE.txt), Gelenke und Sehnen ergänzt. */
const BSHAPE = {"front":{"chest":["M491 330Q490 317 487 313Q484 308 481 305Q477 303 469 300Q461 298 451 296Q441 295 426 295Q411 295 402 300Q393 305 381 315Q369 325 362 332Q356 340 350 352Q343 364 345 371Q347 378 354 388Q361 398 370 408Q380 419 385 422Q390 425 395 427Q400 428 414 429Q427 429 435 427Q442 426 457 421Q472 416 477 413Q483 410 486 406Q490 401 491 397Q492 393 493 368Q493 342 491 330Z","M508 380Q508 366 508 347Q508 329 512 319Q516 309 520 306Q524 304 530 302Q535 300 558 298Q581 295 586 296Q590 296 595 298Q600 301 615 312Q630 322 636 330Q643 338 650 349Q657 360 656 367Q655 373 650 382Q645 391 631 406Q618 420 611 423Q605 426 594 428Q583 430 567 427Q551 424 538 419Q525 414 521 411Q516 408 513 401Q509 394 508 380Z"],"abs":["M495 466Q495 463 495 448Q495 432 491 428Q488 423 483 424Q479 424 460 431Q440 438 436 441Q432 445 430 451Q428 458 429 471Q430 484 432 488Q435 492 438 492Q441 492 451 488Q460 483 475 479Q490 475 493 472Q495 469 495 466ZM443 545Q447 546 457 543Q467 541 477 540Q487 539 491 536Q494 534 495 512Q495 491 494 488Q492 485 488 484Q483 483 471 487Q459 490 449 495Q440 499 438 501Q435 502 434 505Q433 507 433 513Q432 519 434 528Q435 537 437 541Q439 544 443 545ZM450 600Q454 600 471 600Q488 599 491 595Q495 592 495 573Q496 555 494 550Q492 546 487 545Q481 544 463 547Q445 550 443 551Q441 552 440 555Q438 558 438 561Q437 564 439 578Q441 591 443 595Q446 599 450 600ZM496 617Q495 612 491 609Q488 605 468 605Q448 605 446 607Q443 609 443 613Q442 617 444 628Q445 639 449 654Q453 668 460 688Q467 709 473 716Q479 723 484 725Q489 727 491 726Q493 726 495 723Q497 721 497 671Q497 621 496 617Z","M504 463Q504 457 504 443Q505 429 507 427Q510 424 514 424Q518 424 537 430Q556 437 561 441Q565 445 568 449Q570 454 570 464Q570 475 569 481Q567 487 565 489Q563 491 561 491Q559 491 549 487Q539 483 523 479Q507 475 506 473Q504 470 504 463ZM504 533Q504 530 504 510Q504 490 507 486Q510 483 524 486Q538 490 546 492Q553 495 558 497Q562 500 564 506Q566 512 565 521Q564 531 562 537Q560 542 558 544Q555 547 543 544Q532 541 521 540Q511 539 508 537Q505 535 504 533ZM504 593Q503 591 502 575Q502 559 503 556Q503 553 506 549Q508 545 522 546Q536 547 543 549Q550 550 553 552Q556 553 558 556Q559 559 559 569Q559 579 557 585Q556 590 554 595Q551 599 549 599Q546 600 531 600Q517 599 511 597Q506 596 504 593ZM502 613Q503 611 506 608Q508 605 511 605Q514 605 531 605Q549 605 552 608Q554 610 554 618Q554 626 549 651Q543 675 539 686Q535 696 532 704Q528 712 525 717Q522 721 519 723Q516 725 512 726Q508 727 506 727Q504 726 503 724Q501 722 501 669Q501 615 502 613Z"],"obl":["M371 453Q374 455 378 458Q383 460 386 460Q390 460 386 452Q382 444 380 443Q378 441 374 440Q369 440 369 441Q368 443 369 447Q369 450 371 453ZM389 453Q393 459 397 461Q400 462 409 459Q417 457 418 452Q419 448 418 443Q417 439 415 437Q412 435 410 435Q408 435 397 438Q387 440 386 443Q385 446 389 453ZM407 492Q416 499 418 499Q421 499 421 496Q422 493 420 480Q418 466 416 464Q414 463 407 464Q400 465 398 470Q395 474 397 480Q398 485 407 492ZM375 474Q378 480 382 484Q386 487 389 487Q392 487 393 484Q395 482 394 477Q393 473 390 468Q386 464 380 462Q374 460 373 464Q371 468 375 474ZM410 529Q423 540 425 538Q427 536 425 522Q423 509 422 507Q421 505 410 497Q398 489 395 490Q393 490 392 497Q392 504 395 511Q398 518 410 529ZM385 510Q382 507 378 499Q373 490 372 486Q372 483 373 482Q374 481 381 487Q388 493 390 503Q392 513 391 513Q390 514 389 513Q388 513 385 510ZM409 567Q428 586 429 584Q430 581 430 573Q430 565 429 560Q429 555 426 551Q424 546 410 532Q396 518 393 517Q391 516 389 518Q387 520 386 522Q386 524 388 535Q390 547 409 567ZM431 678Q443 690 445 688Q447 686 446 680Q445 674 442 659Q439 645 436 640Q434 636 433 635Q432 634 430 637Q427 639 424 641Q421 642 414 642Q407 643 413 654Q419 665 431 678ZM428 636Q432 633 434 626Q437 619 433 608Q430 596 423 587Q416 577 403 564Q390 551 387 568Q384 586 384 601Q384 617 388 623Q393 628 401 635Q409 641 416 640Q423 640 428 636Z","M549 690Q551 690 562 679Q574 668 581 656Q588 644 587 643Q586 643 580 643Q573 643 568 639Q562 634 555 657Q548 679 548 684Q548 689 549 690ZM573 641Q577 642 585 641Q592 639 600 634Q607 628 610 626Q613 623 614 619Q615 616 616 608Q617 599 614 572Q611 546 592 567Q573 587 568 595Q564 603 562 613Q561 624 561 627Q562 631 565 635Q569 639 573 641ZM568 587Q570 587 585 572Q600 557 604 551Q608 545 610 537Q611 530 610 523Q609 516 606 516Q603 516 600 520Q598 523 587 533Q576 543 573 546Q571 550 568 564Q565 578 566 582Q567 587 568 587ZM571 539Q573 542 585 531Q597 521 601 516Q604 512 606 502Q607 492 605 490Q602 488 599 490Q595 491 585 500Q575 510 572 522Q570 535 571 539ZM575 501Q577 503 588 494Q599 485 600 477Q600 469 596 467Q592 464 587 465Q583 465 580 469Q577 473 575 480Q573 486 573 493Q573 499 575 501ZM590 461Q584 459 581 455Q578 452 580 444Q582 436 589 436Q596 436 604 439Q612 441 613 443Q613 444 609 451Q606 457 603 458Q600 459 598 461Q596 463 590 461ZM615 459Q618 459 622 456Q626 453 627 447Q629 441 625 441Q622 441 618 444Q614 448 611 453Q609 457 611 458Q613 460 615 459ZM607 486Q609 486 617 481Q625 475 625 471Q626 467 626 464Q625 461 618 462Q611 463 608 464Q606 466 604 475Q603 483 603 484Q604 486 607 486ZM609 501Q607 513 609 513Q612 513 617 506Q621 499 622 494Q624 490 624 486Q625 482 624 482Q623 481 617 485Q610 489 609 501Z"],"delt":["M284 409Q286 413 306 393Q327 372 343 351Q358 329 376 314Q393 298 392 296Q392 294 389 292Q386 290 380 290Q374 289 360 290Q345 291 339 292Q332 293 325 296Q319 299 313 303Q308 307 300 318Q292 328 287 341Q282 355 281 369Q280 383 281 394Q282 405 284 409Z","M624 313Q608 299 610 296Q613 294 617 292Q622 291 637 291Q651 291 659 292Q667 293 674 296Q681 299 690 307Q699 315 704 322Q708 329 712 336Q715 343 717 351Q718 358 719 377Q719 396 717 405Q715 414 697 396Q678 377 660 352Q641 328 624 313Z"],"biceps":["M258 506Q260 502 263 486Q266 470 274 447Q281 425 279 419Q276 413 275 414Q274 414 270 421Q267 427 262 440Q258 453 256 479Q254 505 255 507Q255 508 256 509Q257 509 258 506ZM281 552Q282 553 291 548Q300 542 304 538Q308 534 314 525Q321 515 326 503Q332 491 337 474Q342 456 344 442Q346 428 346 411Q346 394 344 389Q343 384 341 383Q339 382 332 385Q325 387 314 394Q303 401 295 413Q287 426 282 441Q277 455 273 469Q270 483 269 498Q267 512 270 525Q272 538 275 544Q279 551 281 552Z","M736 479Q740 488 740 472Q741 456 739 448Q738 440 734 431Q730 422 728 419Q727 417 725 416Q723 415 721 422Q720 428 726 450Q732 471 736 479ZM712 424Q708 417 701 409Q695 401 679 393Q663 385 662 385Q660 386 658 391Q656 396 656 414Q656 433 660 456Q664 480 670 495Q676 511 685 525Q694 538 698 542Q702 546 710 550Q718 555 724 544Q730 533 731 516Q732 499 730 487Q729 475 727 467Q724 458 720 445Q716 431 712 424Z"],"fore":["M204 715Q204 718 225 725Q246 731 253 712Q260 692 275 666Q289 641 295 628Q302 614 306 597Q310 581 310 573Q310 565 311 564Q313 562 314 558Q315 554 315 547Q316 540 315 540Q314 539 310 545Q305 551 292 560Q279 570 277 570Q275 569 273 567Q270 565 269 561Q267 557 263 540Q258 523 256 522Q254 521 251 523Q248 524 243 532Q238 540 230 559Q223 578 220 595Q218 612 216 636Q214 660 209 686Q204 712 204 715Z","M755 732Q757 733 764 730Q772 727 784 724Q796 721 797 720Q798 719 792 692Q787 665 785 635Q783 605 780 587Q776 570 773 563Q770 556 761 539Q751 522 746 521Q741 520 736 538Q732 557 727 563Q722 568 719 567Q716 566 702 554Q688 543 687 542Q686 541 685 544Q684 546 685 552Q686 559 688 562Q690 565 691 578Q692 591 696 605Q700 619 704 627Q708 636 722 659Q737 683 745 707Q753 730 755 732Z"],"quads":["M360 986Q364 994 368 989Q372 985 373 980Q375 976 376 960Q378 944 382 950Q386 957 390 950Q395 943 395 959Q396 976 400 986Q403 996 408 1001Q413 1007 416 1007Q419 1007 426 1001Q433 996 436 991Q439 986 442 977Q446 968 463 915Q480 861 483 845Q486 828 487 815Q488 803 488 792Q488 782 483 775Q479 768 475 756Q471 745 466 735Q461 724 446 706Q432 687 410 669Q389 651 385 663Q382 675 372 695Q363 716 360 725Q357 735 352 760Q346 785 341 814Q336 843 336 857Q335 870 336 885Q337 901 339 916Q342 931 349 955Q356 978 360 986Z","M578 1008Q581 1008 585 1003Q590 999 593 993Q596 987 598 982Q600 976 601 960Q603 943 607 950Q611 958 614 950Q618 943 619 945Q620 947 620 954Q619 961 620 972Q622 983 626 989Q630 995 631 994Q632 994 644 954Q657 914 659 894Q662 873 660 847Q659 821 653 791Q647 761 643 745Q639 730 630 706Q621 683 614 668Q606 653 590 667Q574 680 566 690Q558 699 545 721Q531 743 527 755Q523 766 516 774Q509 782 513 818Q516 854 520 871Q524 887 531 907Q539 927 545 954Q552 982 555 988Q558 993 563 998Q568 1003 571 1005Q575 1007 578 1008Z"],"calf":["M410 1212Q406 1205 400 1182Q395 1159 395 1152Q395 1145 399 1130Q403 1115 406 1108Q409 1101 416 1091Q423 1080 428 1113Q432 1146 431 1165Q430 1184 425 1197Q420 1210 417 1214Q414 1219 410 1212Z","M583 1100Q575 1085 610 1059Q646 1033 641 1035Q636 1036 615 1049Q594 1063 581 1073Q568 1083 565 1112Q562 1140 562 1154Q562 1167 566 1184Q569 1201 572 1208Q575 1215 577 1218Q580 1220 587 1202Q593 1184 596 1167Q599 1149 598 1143Q598 1136 594 1125Q591 1114 583 1100Z"],"neck":["M451 212Q452 190 476 202Q500 215 500 258Q500 300 470 297Q440 294 406 288Q372 282 396 272Q420 262 435 248Q450 235 451 212Z","M549 212Q550 235 565 248Q580 262 604 272Q628 282 594 288Q560 294 530 297Q500 300 500 258Q500 215 524 202Q548 190 549 212Z"],"elbow":["M320 529Q327 545 320 561Q314 578 297 584Q281 591 265 584Q248 578 242 561Q235 545 242 529Q248 512 265 506Q281 499 297 506Q314 512 320 529Z","M680 529Q686 512 703 506Q719 499 735 506Q752 512 758 529Q765 545 758 561Q752 578 735 584Q719 591 703 584Q686 578 680 561Q673 545 680 529Z"],"hand":["M251 740Q259 765 251 790Q244 816 225 826Q207 837 189 826Q170 816 163 790Q155 765 163 740Q170 714 189 704Q207 693 225 704Q244 714 251 740Z","M749 740Q756 714 775 704Q793 693 811 704Q830 714 837 740Q845 765 837 790Q830 816 811 826Q793 837 775 826Q756 816 749 790Q741 765 749 740Z"],"hip":["M452 678Q460 700 452 722Q443 744 423 753Q402 762 381 753Q361 744 352 722Q344 700 352 678Q361 656 381 647Q402 638 423 647Q443 656 452 678Z","M548 678Q557 656 577 647Q598 638 619 647Q639 656 648 678Q656 700 648 722Q639 744 619 753Q598 762 577 753Q557 744 548 722Q540 700 548 678Z"],"add":["M438 761Q440 722 451 734Q462 745 475 765Q488 785 489 818Q490 850 483 878Q476 905 467 915Q458 925 452 902Q446 880 441 840Q436 800 438 761Z","M562 761Q564 800 559 840Q554 880 548 902Q542 925 533 915Q524 905 517 878Q510 850 511 818Q512 785 525 765Q538 745 549 734Q560 722 562 761Z"],"knee":["M426 1005Q433 1025 426 1045Q419 1065 402 1073Q385 1081 368 1073Q351 1065 344 1045Q337 1025 344 1005Q351 985 368 977Q385 969 402 977Q419 985 426 1005Z","M574 1005Q581 985 598 977Q615 969 632 977Q649 985 656 1005Q663 1025 656 1045Q649 1065 632 1073Q615 1081 598 1073Q581 1065 574 1045Q567 1025 574 1005Z"],"shin":["M343 1118Q352 1085 368 1082Q384 1078 391 1104Q398 1130 399 1165Q400 1200 397 1265Q394 1330 375 1330Q356 1330 349 1280Q342 1230 338 1190Q334 1150 343 1118Z","M657 1118Q666 1150 662 1190Q658 1230 651 1280Q644 1330 625 1330Q606 1330 603 1265Q600 1200 601 1165Q602 1130 609 1104Q616 1078 632 1082Q648 1085 657 1118Z"],"ankle":["M410 1341Q416 1352 410 1363Q404 1375 389 1379Q374 1384 359 1379Q344 1375 338 1363Q332 1352 338 1341Q344 1329 359 1325Q374 1320 389 1325Q404 1329 410 1341Z","M590 1341Q596 1329 611 1325Q626 1320 641 1325Q656 1329 662 1341Q668 1352 662 1363Q656 1375 641 1379Q626 1384 611 1379Q596 1375 590 1363Q584 1352 590 1341Z"],"foot":["M404 1398Q412 1415 404 1432Q396 1449 376 1456Q356 1463 336 1456Q316 1449 308 1432Q300 1415 308 1398Q316 1381 336 1374Q356 1367 376 1374Q396 1381 404 1398Z","M596 1398Q604 1381 624 1374Q644 1367 664 1374Q684 1381 692 1398Q700 1415 692 1432Q684 1449 664 1456Q644 1463 624 1456Q604 1449 596 1432Q588 1415 596 1398Z"]},"back":{"trap":["M484 471Q486 472 488 471Q489 470 490 464Q491 457 492 438Q492 418 492 416Q491 414 492 412Q494 411 493 406Q491 401 492 399Q493 396 492 386Q491 377 493 368Q494 359 492 354Q490 349 492 345Q494 341 494 336Q494 332 492 328Q490 323 492 320Q493 316 493 309Q492 302 491 299Q489 297 491 292Q492 287 491 283Q491 279 488 277Q484 274 488 267Q492 261 492 254Q491 247 493 243Q494 239 493 235Q492 230 493 227Q494 224 495 201Q495 178 494 174Q494 171 492 168Q490 166 488 166Q486 166 479 168Q473 170 470 173Q468 175 467 189Q465 204 463 209Q461 215 455 223Q449 232 442 237Q434 242 409 255Q384 269 376 274Q368 279 367 282Q365 284 366 285Q367 287 390 292Q413 297 416 299Q419 301 417 305Q415 308 415 310Q415 312 423 330Q431 347 440 381Q449 415 460 436Q472 458 477 464Q482 470 484 471Z","M515 472Q516 472 519 471Q522 469 530 458Q538 446 546 430Q555 413 563 386Q571 359 576 346Q581 333 585 324Q590 315 590 312Q591 310 588 305Q585 301 612 293Q640 285 636 280Q632 276 603 260Q575 245 563 236Q551 227 548 222Q545 218 541 209Q538 200 537 196Q537 193 539 185Q540 176 535 173Q531 169 526 167Q520 166 518 166Q516 166 513 169Q510 173 510 199Q510 225 512 228Q514 231 512 234Q510 237 510 241Q510 244 511 248Q513 251 512 254Q511 257 512 261Q512 264 516 269Q520 274 516 277Q513 280 512 282Q511 284 511 288Q511 292 514 295Q516 298 514 299Q512 301 511 308Q510 315 511 317Q511 319 513 320Q515 321 513 326Q511 331 510 338Q509 345 511 347Q513 349 511 352Q510 356 510 364Q510 372 511 375Q513 377 511 381Q509 384 509 387Q509 390 511 393Q513 396 511 398Q510 399 510 405Q509 411 511 413Q513 415 511 421Q509 427 509 438Q509 449 511 459Q512 469 513 470Q514 472 515 472Z"],"lats":["M429 598Q430 598 433 597Q436 595 443 582Q450 570 466 525Q482 481 460 447Q439 413 427 414Q415 415 401 414Q388 412 376 409Q365 405 355 399Q346 394 351 428Q357 462 362 478Q368 494 383 522Q397 551 412 574Q427 597 429 598ZM396 408Q411 411 423 410Q435 409 436 407Q437 406 437 403Q436 400 431 377Q425 355 420 342Q415 329 410 322Q404 316 398 311Q391 307 385 311Q379 315 357 335Q335 354 335 357Q335 360 339 372Q343 383 346 387Q349 390 353 393Q358 397 369 401Q381 406 396 408Z","M577 360Q566 390 566 398Q566 407 567 408Q567 410 571 410Q574 411 589 411Q604 410 618 406Q632 403 639 398Q646 394 652 388Q658 382 662 373Q665 364 665 358Q665 352 649 339Q633 326 626 318Q619 311 613 310Q607 308 604 311Q601 313 594 321Q588 329 577 360ZM568 597Q571 598 591 565Q610 531 619 515Q627 498 637 469Q648 440 652 421Q655 402 654 400Q653 399 639 405Q625 412 613 414Q600 416 583 415Q565 415 563 415Q560 416 550 435Q539 455 531 467Q524 479 525 487Q526 496 532 512Q539 528 539 533Q540 538 544 548Q547 559 550 563Q552 567 552 570Q552 572 558 584Q565 595 568 597Z"],"low":["M412 626Q426 629 426 627Q427 625 425 615Q424 604 413 585Q402 565 394 553Q387 541 386 541Q385 541 385 554Q385 566 382 578Q379 591 379 600Q378 609 379 615Q380 621 381 622Q382 623 391 623Q399 623 412 626ZM471 531Q483 498 485 501Q488 504 490 513Q492 521 492 528Q491 536 490 537Q489 539 490 545Q491 552 491 558Q491 564 488 565Q486 567 488 571Q489 574 489 580Q490 586 488 591Q487 596 485 596Q483 597 486 600Q489 603 488 611Q488 619 485 623Q483 626 485 629Q487 633 488 639Q489 646 487 649Q486 651 488 657Q490 663 491 671Q491 679 489 681Q487 683 468 659Q449 636 446 630Q443 623 443 618Q442 613 444 604Q445 594 452 579Q460 565 471 531Z","M537 549Q519 502 515 509Q511 517 511 526Q511 535 513 538Q514 541 512 543Q510 545 510 555Q511 564 512 567Q514 569 512 572Q510 575 511 584Q512 594 514 596Q516 598 514 600Q512 602 512 605Q512 608 513 615Q514 622 516 624Q518 626 515 630Q512 633 511 639Q510 646 511 648Q511 651 513 652Q515 653 513 656Q511 659 510 662Q510 665 511 671Q511 678 513 680Q515 682 523 671Q532 659 540 652Q547 645 551 637Q555 629 557 620Q559 610 557 603Q556 596 537 549ZM574 623Q575 629 586 626Q597 622 609 623Q621 623 622 610Q622 597 618 579Q613 560 614 551Q615 541 614 542Q613 542 597 571Q581 600 577 608Q574 617 574 623Z"],"glutes":["M370 706Q372 709 377 698Q381 686 387 676Q392 665 396 660Q400 655 412 646Q424 637 424 636Q423 634 415 631Q408 629 400 628Q393 628 388 629Q382 631 377 645Q371 660 369 671Q366 683 367 693Q367 703 370 706ZM382 792Q385 799 397 799Q409 799 429 795Q450 792 459 788Q469 784 479 775Q488 766 491 755Q495 744 495 738Q496 732 495 726Q494 720 491 712Q489 703 481 689Q473 674 468 668Q463 662 454 655Q445 648 441 646Q437 644 433 644Q430 643 425 645Q421 646 411 654Q402 662 395 673Q388 685 385 694Q382 702 378 717Q375 732 375 747Q374 762 376 774Q379 786 382 792Z","M617 792Q614 799 600 799Q586 799 565 795Q545 792 537 788Q528 784 522 778Q515 772 512 765Q508 757 506 749Q504 741 505 735Q505 729 510 713Q515 698 523 685Q530 672 535 666Q541 660 552 652Q563 643 567 643Q572 643 580 648Q589 653 599 666Q609 678 613 687Q616 696 619 704Q621 712 623 738Q624 764 622 774Q620 785 617 792ZM578 636Q579 635 588 632Q596 629 602 628Q608 628 613 630Q619 633 625 653Q631 672 632 685Q633 697 632 702Q631 707 630 707Q629 708 628 705Q626 703 623 693Q620 683 613 672Q606 660 599 653Q592 646 585 641Q578 637 578 636Z"],"hams":["M373 989Q377 980 383 968Q390 956 392 954Q393 952 395 952Q396 953 398 958Q400 963 403 985Q406 1007 410 1017Q414 1027 417 1026Q421 1024 435 988Q449 952 452 940Q455 927 462 911Q468 895 471 883Q475 872 478 858Q481 845 483 833Q485 821 486 800Q487 780 482 783Q477 787 469 791Q462 795 450 798Q438 802 410 806Q382 810 375 816Q369 822 364 830Q359 839 357 846Q354 853 354 866Q353 880 357 940Q360 1000 362 1002Q363 1004 366 1001Q368 998 373 989Z","M588 1014Q591 1002 596 972Q601 942 603 943Q604 944 611 961Q618 978 623 987Q629 996 633 1001Q637 1007 639 1006Q641 1005 644 937Q647 869 645 855Q643 840 639 831Q635 822 626 814Q617 807 589 803Q561 799 550 796Q539 792 529 788Q520 784 515 779Q510 774 512 806Q515 839 518 853Q520 868 524 882Q528 896 535 915Q542 934 544 947Q546 960 551 972Q556 983 567 1005Q579 1026 582 1026Q585 1026 588 1014Z"],"calf":["M341 1210Q345 1215 348 1216Q350 1217 353 1216Q356 1215 360 1211Q364 1207 366 1203Q369 1199 372 1189Q375 1179 377 1136Q379 1092 376 1068Q373 1044 372 1041Q371 1039 369 1038Q367 1037 366 1037Q364 1037 355 1058Q346 1078 340 1093Q335 1108 331 1125Q327 1143 328 1160Q329 1178 333 1192Q337 1206 341 1210ZM413 1057Q417 1067 423 1103Q430 1139 431 1157Q431 1175 429 1185Q428 1194 424 1202Q421 1211 418 1214Q415 1218 409 1221Q402 1224 399 1222Q396 1220 393 1215Q389 1210 385 1196Q381 1183 381 1147Q382 1111 384 1098Q386 1085 392 1068Q397 1051 400 1047Q404 1043 406 1045Q409 1047 413 1057Z","M620 1135Q622 1179 625 1188Q627 1197 631 1204Q635 1210 638 1212Q641 1214 647 1215Q652 1215 654 1214Q656 1213 659 1209Q662 1204 665 1197Q667 1190 670 1178Q672 1166 672 1150Q672 1134 669 1120Q666 1107 656 1081Q647 1056 643 1047Q638 1039 635 1037Q632 1036 630 1038Q627 1040 623 1055Q620 1071 619 1081Q618 1091 620 1135ZM587 1223Q590 1224 593 1223Q595 1222 601 1216Q607 1210 611 1201Q615 1193 617 1184Q619 1175 618 1145Q618 1114 616 1093Q614 1073 609 1061Q605 1049 601 1046Q597 1042 594 1043Q590 1045 588 1047Q586 1050 579 1083Q571 1115 569 1140Q566 1164 566 1171Q567 1178 570 1191Q573 1203 576 1209Q578 1215 581 1219Q584 1222 587 1223Z"],"delt":["M283 395Q286 391 299 378Q312 366 344 339Q375 312 377 308Q380 305 378 300Q376 296 365 292Q355 288 341 289Q327 289 319 292Q310 296 303 302Q296 308 290 316Q284 325 281 331Q278 338 275 351Q272 364 272 376Q272 387 274 392Q275 397 277 398Q279 399 283 395Z","M728 394Q729 390 730 379Q730 368 729 355Q727 343 721 331Q716 319 709 311Q702 303 694 298Q686 293 676 290Q665 287 653 288Q642 288 633 292Q624 297 622 299Q621 302 622 306Q623 309 637 322Q651 334 676 353Q701 372 714 385Q726 399 728 394Z"],"tri":["M287 537Q291 535 299 529Q307 523 315 515Q322 506 329 495Q335 483 339 471Q343 458 344 441Q345 425 342 408Q340 391 337 385Q335 379 328 375Q321 371 319 371Q318 371 315 372Q312 374 303 381Q294 387 283 398Q271 410 267 418Q262 426 258 440Q253 455 253 460Q252 465 254 471Q255 476 257 478Q260 480 261 479Q263 478 267 472Q270 466 276 459Q283 452 287 459Q292 467 291 482Q290 497 286 516Q283 535 283 537Q284 539 287 537Z","M740 480Q742 485 745 482Q748 480 749 472Q750 463 747 451Q745 439 739 427Q734 415 723 403Q713 390 702 382Q692 374 688 372Q684 371 678 372Q672 374 668 379Q665 385 662 393Q660 401 658 412Q657 423 656 436Q656 450 660 461Q664 472 671 487Q679 502 686 510Q693 519 703 528Q714 537 716 538Q718 538 718 534Q718 530 715 516Q711 502 711 484Q710 465 713 462Q716 460 717 456Q718 453 719 453Q720 453 729 464Q738 474 740 480Z"],"fore":["M212 720Q218 722 220 716Q223 710 228 686Q233 663 242 615Q250 568 251 546Q251 524 251 521Q251 517 249 516Q248 516 243 522Q237 529 233 538Q229 546 225 555Q222 565 220 576Q218 587 216 603Q214 620 214 635Q215 650 210 682Q205 713 206 716Q206 718 212 720ZM227 725Q228 727 236 729Q244 732 243 731Q242 730 245 727Q247 724 250 714Q253 704 261 684Q270 664 281 644Q293 624 297 610Q302 597 304 576Q306 556 308 554Q309 552 310 541Q311 531 310 530Q309 530 298 538Q287 547 284 552Q281 558 274 564Q267 570 265 573Q263 577 253 612Q243 648 235 683Q227 719 226 722Q226 724 227 725Z","M777 723Q777 727 768 729Q760 732 759 731Q758 730 753 714Q748 698 726 655Q705 612 702 598Q699 584 695 556Q691 528 692 527Q693 526 702 534Q710 543 714 550Q718 557 725 564Q733 572 737 579Q741 587 751 624Q762 662 769 690Q776 719 777 723ZM794 694Q799 720 793 722Q787 724 786 723Q785 722 783 718Q781 713 776 694Q772 674 763 628Q755 581 754 552Q753 523 755 521Q757 519 765 532Q773 546 778 559Q782 572 784 581Q786 590 787 629Q789 668 794 694Z"],"neck":["M461 194Q466 160 483 159Q500 158 500 229Q500 300 470 299Q440 298 401 291Q362 284 396 270Q430 255 443 242Q456 228 461 194Z","M539 194Q544 228 557 242Q570 255 604 270Q638 284 599 291Q560 298 530 299Q500 300 500 229Q500 158 517 159Q534 160 539 194Z"],"sac":["M489 485Q500 470 500 585Q500 700 489 695Q478 690 459 660Q440 630 442 595Q444 560 461 530Q478 500 489 485Z","M511 485Q522 500 539 530Q556 560 558 595Q560 630 541 660Q522 690 511 695Q500 700 500 585Q500 470 511 485Z"],"elbow":["M309 519Q316 535 309 551Q303 568 286 574Q270 581 254 574Q237 568 231 551Q224 535 231 519Q237 502 254 496Q270 489 286 496Q303 502 309 519Z","M691 519Q697 502 714 496Q730 489 746 496Q763 502 769 519Q776 535 769 551Q763 568 746 574Q730 581 714 574Q697 568 691 551Q684 535 691 519Z"],"hand":["M251 740Q259 765 251 790Q244 816 225 826Q207 837 189 826Q170 816 163 790Q155 765 163 740Q170 714 189 704Q207 693 225 704Q244 714 251 740Z","M749 740Q756 714 775 704Q793 693 811 704Q830 714 837 740Q845 765 837 790Q830 816 811 826Q793 837 775 826Q756 816 749 790Q741 765 749 740Z"],"knee":["M429 1006Q436 1022 429 1038Q423 1055 406 1061Q390 1068 374 1061Q357 1055 351 1038Q344 1022 351 1006Q357 989 374 983Q390 976 406 983Q423 989 429 1006Z","M571 1006Q577 989 594 983Q610 976 626 983Q643 989 649 1006Q656 1022 649 1038Q643 1055 626 1061Q610 1068 594 1061Q577 1055 571 1038Q564 1022 571 1006Z"],"ach":["M364 1268Q364 1235 381 1235Q398 1235 396 1262Q394 1290 395 1338Q396 1385 385 1392Q374 1400 369 1350Q364 1300 364 1268Z","M636 1268Q636 1300 631 1350Q626 1400 615 1392Q604 1385 605 1338Q606 1290 604 1262Q602 1235 619 1235Q636 1235 636 1268Z"],"ankle":["M410 1374Q416 1385 410 1396Q405 1406 391 1411Q378 1415 365 1411Q351 1406 346 1396Q340 1385 346 1374Q351 1364 365 1359Q378 1355 391 1359Q405 1364 410 1374Z","M590 1374Q595 1364 609 1359Q622 1355 635 1359Q649 1364 654 1374Q660 1385 654 1396Q649 1406 635 1411Q622 1415 609 1411Q595 1406 590 1396Q584 1385 590 1374Z"],"heel":["M414 1420Q422 1432 414 1444Q407 1456 388 1461Q370 1466 352 1461Q333 1456 326 1444Q318 1432 326 1420Q333 1408 352 1403Q370 1398 388 1403Q407 1408 414 1420Z","M586 1420Q593 1408 612 1403Q630 1398 648 1403Q667 1408 674 1420Q682 1432 674 1444Q667 1456 648 1461Q630 1466 612 1461Q593 1456 586 1444Q578 1432 586 1420Z"]}};
const BSOFT = ['neck', 'sac', 'elbow', 'hand', 'hip', 'add', 'knee', 'shin', 'ankle', 'foot', 'ach', 'heel'];      // ohne scharfe Kante im Bild: weicher Rand
const BVIEW = [120, 30, 760, 1440];
/* Region: Flächen vorn und hinten, Mitte vorn und hinten (linke Bildhälfte; ohne Seite die Bildmitte), Breite des Ausschnitts beim Zoomen */
const BREG = { neck: [['neck'], ['neck'], [500, 245], [500, 225], 330], shoulder: [['delt'], ['delt'], [330, 335], [320, 335], 300], upper_arm: [['biceps'], ['tri'], [300, 465], [297, 450], 290], elbow: [['elbow'], ['elbow'], [281, 545], [270, 535], 230],
  wrist: [['hand'], ['hand'], [212, 755], [212, 755], 250], chest: [['chest'], [], [500, 360], [500, 360], 420], upper_back: [[], ['trap', 'lats'], [500, 380], [500, 390], 440], lower_back: [[], ['low', 'sac'], [500, 600], [500, 605], 320], abdomen: [['abs', 'obl'], [], [500, 570], [500, 570], 380],
  hip: [['hip'], [], [402, 700], [402, 700], 280], glute: [[], ['glutes'], [430, 720], [430, 715], 300], quad: [['quads'], [], [400, 870], [400, 870], 340], hamstring: [[], ['hams'], [415, 890], [415, 895], 320], adductor: [['add'], [], [464, 820], [464, 820], 280],
  knee: [['knee'], ['knee'], [385, 1025], [390, 1022], 220], shin: [['shin'], [], [372, 1200], [372, 1200], 280], calf: [['calf'], ['calf'], [405, 1150], [381, 1142], 270], achilles: [[], ['ach'], [380, 1310], [380, 1318], 230], ankle: [['ankle'], ['ankle'], [374, 1352], [378, 1385], 210], foot: [['foot'], ['heel'], [356, 1410], [372, 1425], 230] };
/* Genaue Stellen: Ansicht (0 vorn, 1 hinten), x, y in der linken Bildhälfte; Stellen ohne Punkt (tief im Gelenk, Fußsohle) gibt es nur als Wahlknopf */
const BSPOT = { neck: { mid: [1, 500, 245], left: [1, 458, 250], right: [1, 542, 250], skull: [1, 500, 172] }, shoulder: { front: [0, 350, 335], side: [0, 292, 362], top: [0, 352, 296], back: [1, 318, 338] }, upper_arm: { front: [0, 310, 465], back: [1, 303, 440], side: [0, 266, 455] },
  elbow: { outer: [0, 248, 548], inner: [0, 312, 552], tip: [1, 268, 535], front: [0, 280, 566] }, wrist: { thumb: [0, 205, 738], little: [0, 243, 748], back: [1, 212, 790], palm: [0, 210, 782], forearm: [0, 262, 650], hand: [0, 196, 836] },
  chest: { left: [0, 582, 365], right: [0, 418, 365], sternum: [0, 500, 355] }, upper_back: { mid: [1, 500, 380], left: [1, 452, 400], right: [1, 548, 400] }, lower_back: { mid: [1, 500, 585], left: [1, 463, 600], right: [1, 537, 600], si: [1, 500, 676] },
  abdomen: { upper: [0, 500, 465], lower: [0, 500, 660] }, hip: { groin: [0, 450, 722], side: [0, 352, 735], front: [0, 402, 680] }, glute: { upper: [1, 402, 668], mid: [1, 435, 722], sit: [1, 442, 785] }, quad: { upper: [0, 396, 745], mid: [0, 382, 850], lower: [0, 384, 950] },
  hamstring: { upper: [1, 440, 815], mid: [1, 418, 885], lower: [1, 410, 985], outer: [1, 368, 915], inner: [1, 462, 890] }, adductor: { upper: [0, 464, 762], mid: [0, 468, 835], lower: [0, 460, 908] }, knee: { kneecap: [0, 383, 1022], below: [0, 380, 1066], above: [0, 386, 976], inner: [0, 424, 1030], outer: [0, 348, 1030], hollow: [1, 390, 1022] },
  shin: { inner: [0, 393, 1190], front: [0, 371, 1205], outer: [0, 346, 1165] }, calf: { upper: [1, 381, 1068], mid: [1, 381, 1140], lower: [1, 380, 1222] }, achilles: { mid: [1, 381, 1300], insert: [1, 382, 1392] }, ankle: { outer: [0, 346, 1364], inner: [0, 402, 1358], front: [0, 374, 1342] },
  foot: { heel: [1, 380, 1432], fore: [0, 348, 1424], toes: [0, 336, 1450], top: [0, 364, 1394] } };
let bodyNo = 0;
function bodySide(id, vi) { const s = compSplit(id)[1]; return !s ? -1 : (s === 'right') === (vi === 0) ? 0 : 1; }      // Bildhälfte der Seite: vorn liegt rechts vom Körper links im Bild
/* Eine Ansicht: Bild, darüber farbige Flächen (behalten die Schattierung) und Punkte. */
function bodyCanvas(vi) {
  const view = ['front', 'back'][vi], k = 'bd' + (++bodyNo), box = { x: BVIEW[0], y: BVIEW[1], width: BVIEW[2], height: BVIEW[3] }, tint = svg('g', {}), top = svg('g', {});
  const el = svg('svg', { viewBox: BVIEW.join(' '), class: 'bodymap', role: 'img', 'aria-label': vi ? 'Körper von hinten' : 'Körper von vorn' },
    svg('defs', {}, svg('filter', { id: k + 'b', x: '-30%', y: '-30%', width: '160%', height: '160%' }, svg('feGaussianBlur', { stdDeviation: 8 })), svg('mask', { id: k + 'm', 'mask-type': 'alpha', maskUnits: 'userSpaceOnUse', x: box.x, y: box.y, width: box.width, height: box.height }, svg('image', Object.assign({ href: 'body/' + view + '.webp' }, box)))),
    svg('image', Object.assign({ href: 'body/' + view + '.webp' }, box)), tint, top);
  const shape = (n, side, cls) => (side < 0 ? [0, 1] : [side]).map(s => BSHAPE[view][n][s]).flatMap(d => ['bt', 'bo'].map(l => { const p = svg('path', { d, class: l + ' ' + cls, filter: BSOFT.includes(n) ? 'url(#' + k + 'b)' : null }); return BSOFT.includes(n) ? svg('g', { class: l + 'g', mask: 'url(#' + k + 'm)' }, p) : p; }));
  return { el, vi, view, tint, top, shape };
}
/* Vorn und hinten nebeneinander. set({ sel, spot, marks, zoom }) malt neu, ohne die Bilder neu zu laden. */
function bodyMap(onPick, onSpot) {
  const cs = [0, 1].map(bodyCanvas), known = (compBook().regions || []).filter(r => BREG[r.id]); let st = {}, cur = BVIEW.slice(), run = 0;
  const pts = (vi) => known.filter(r => BREG[r.id][vi].length).flatMap(r => { const [x, y] = BREG[r.id][2 + vi]; return r.paired ? ['left', 'right'].map(s => { const id = r.id + '_' + s; return { id, x: bodySide(id, vi) ? 1000 - x : x, y }; }) : [{ id: r.id, x, y }]; });
  const spots = (vi) => { const [r, s] = compSplit(st.sel || ''), side = bodySide(st.sel || '', vi); return Object.entries(BSPOT[r] || {}).filter(e => e[1][0] === vi).map(([k, [, x, y]]) => ({ k, x: s && side ? 1000 - x : x, y })); };
  for (const c of cs) {           // unsichtbare Flächen zum Treffen, Gelenke und Sehnen zuoberst
    const all = known.flatMap(r => BREG[r.id][c.vi].flatMap(n => [0, 1].map(s => ({ n, d: BSHAPE[c.view][n][s], id: r.paired ? r.id + (!s === (c.vi === 0) ? '_right' : '_left') : r.id })))).sort((a, b) => BSOFT.includes(a.n) - BSOFT.includes(b.n));
    c.el.append(svg('g', {}, all.map(x => svg('path', { d: x.d, class: 'bhit', 'data-r': x.id }))));
    c.el.addEventListener('click', (ev) => {
      const m = c.el.getScreenCTM(); if (!m) return;
      const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()), dist = (p) => Math.hypot(p.x - q.x, p.y - q.y);
      if (st.zoom && st.sel) { const s = spots(c.vi).sort((a, b) => dist(a) - dist(b))[0]; if (s && dist(s) < cur[2] * 0.13) { onSpot(s.k); return; } }
      const near = pts(c.vi).sort((a, b) => dist(a) - dist(b)), id = (ev.target.dataset && ev.target.dataset.r) || near[0].id;
      onPick(id, near.filter(p => p.id !== id && dist(p) < 210).slice(0, 2).map(p => p.id));
    });
  }
  const view = (to) => {          // beide Ansichten fahren zusammen
    const from = cur.slice(), t0 = performance.now(), my = ++run, put = (v) => { cur = v; cs.forEach(c => { const f = c.vi && st.sel && compSplit(st.sel)[1] && v[2] < BVIEW[2] ? [1000 - v[0] - v[2], v[1], v[2], v[3]] : v; c.el.setAttribute('viewBox', f.map(x => x.toFixed(1)).join(' ')); }); };
    if (from.every((x, i) => Math.abs(x - to[i]) < 0.5) || !motionOn()) { put(to); return; }
    const step = (t) => { if (my !== run) return; const k = Math.min(1, (t - t0) / 320), e = 1 - Math.pow(1 - k, 3); put(from.map((x, i) => x + (to[i] - x) * e)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const target = () => {
    if (!st.zoom || !st.sel) return BVIEW;
    const r = BREG[compSplit(st.sel)[0]], a = r[2], b = r[3], w = r[4], hh = w * BVIEW[3] / BVIEW[2], x = bodySide(st.sel, 0) > 0 ? 1000 - a[0] : a[0], y = r[0].length && r[1].length ? (a[1] + b[1]) / 2 : r[0].length ? a[1] : b[1];
    return [Math.max(BVIEW[0], Math.min(BVIEW[0] + BVIEW[2] - w, x - w / 2)), Math.max(BVIEW[1], Math.min(BVIEW[1] + BVIEW[3] - hh, y - hh / 2)), w, hh];
  };
  const set = (n) => {
    st = Object.assign({}, st, n); const z = target(), px = z[2] / 170;      // ein Bildpunkt der Anzeige im Maß der Zeichnung
    cs.forEach(c => {
      const open = (st.marks || []).filter(x => x.id !== st.sel && BREG[compSplit(x.id)[0]]);
      c.tint.replaceChildren(...open.flatMap(x => BREG[compSplit(x.id)[0]][c.vi].flatMap(k => c.shape(k, bodySide(x.id, c.vi), x.st))), ...(st.sel && BREG[compSplit(st.sel)[0]] ? BREG[compSplit(st.sel)[0]][c.vi].flatMap(k => c.shape(k, bodySide(st.sel, c.vi), 'sel')) : []));
      c.top.replaceChildren(...(st.sel ? spots(c.vi).filter(s => st.zoom || s.k === st.spot).flatMap(s => [s.k === st.spot ? svg('circle', { cx: s.x, cy: s.y, r: 11 * px, class: 'bring' }) : null, svg('circle', { cx: s.x, cy: s.y, r: (s.k === st.spot ? 5.5 : 4) * px, class: 'bspot' + (s.k === st.spot ? ' on' : ''), 'stroke-width': 1.5 * px })]).filter(Boolean) : []));
    });
    el.classList.toggle('zoom', z !== BVIEW); view(z);
  };
  const el = h('div', { class: 'bpick' }, cs.map(c => h('div', { class: 'bm-fig' }, h('div', { class: 'bm-pic' }, c.el, h('span', { class: 'bside' }, c.vi ? 'L' : 'R'), h('span', { class: 'bside end' }, c.vi ? 'R' : 'L')), h('div', { class: 'small muted center' }, c.vi ? 'hinten' : 'vorn'))));
  return { el, set };
}
/* Beschwerde melden oder ergänzen: Wo, Wie, Woher, Warnzeichen. Pflicht sind nur Ort und Stärke. */
function complaintWizard(o) {
  o = o || {};
  if (!(compBook().regions || []).length) { toast('Erst die Daten laden'); return; }
  const old = o.id ? compItems().find(c => c.id === o.id) : null, edit = o.again ? null : old;      // again: ruhende Beschwerde ist wieder da
  const w = { step: o.id ? 1 : 0, id: o.id || null, near: [], value: null, spot: '', kinds: [], when: [], onset: '', began: '', effect: '', flags: [], trigger: (o.picked || []).slice(), note: '' };
  const fill = (c) => { if (c) ['spot', 'kinds', 'when', 'onset', 'began', 'effect', 'flags', 'note'].forEach(k => { if (c[k]) w[k] = Array.isArray(c[k]) ? c[k].slice() : c[k]; }); };
  if (old) { fill(old); if (edit) w.trigger = (old.trigger || []).slice(); else Object.assign(w, { flags: [], effect: '', began: '', onset: '', kinds: [], when: [], note: '' }); }
  const box = h('div', { class: 'cwiz' }), msg = h('p', { class: 'err' });
  const one = (k, list) => h('div', { class: 'chips' }, list.map(([v, l]) => h('button', { class: 'gchip' + (w[k] === v ? ' on' : ''), 'aria-pressed': w[k] === v ? 'true' : 'false', onclick: () => { w[k] = w[k] === v ? '' : v; draw(); } }, l)));
  const many = (k, list) => h('div', { class: 'chips' }, list.map(([v, l]) => h('button', { class: 'gchip' + (w[k].includes(v) ? ' on' : ''), 'aria-pressed': w[k].includes(v) ? 'true' : 'false', onclick: () => { w[k] = w[k].includes(v) ? w[k].filter(x => x !== v) : w[k].concat(v); draw(); } }, l)));
  const lab = (t) => h('div', { class: 'slabel clab' }, t);
  const go = (n) => { w.step = n; draw(); const p = document.querySelector('#sheet .panel'); if (p) p.scrollTop = 0; };
  const foot = (label, fn, cls) => h('div', { class: 'cfoot' }, w.step > (old ? 1 : 0) ? iconBtn('left', 'Zurück', () => go(w.step - 1), 'bare') : null, h('button', { class: 'primary' + (cls || ''), 'aria-label': label, onclick: fn }, label));
  const save = () => {
    const base = { id: w.id, date: today(), spot: w.spot, kinds: w.kinds, when: w.when, onset: w.onset, began: w.began, effect: w.effect, flags: w.flags, trigger: w.trigger, note: w.note };
    sendComp(edit ? [Object.assign({ type: 'set' }, base)].concat(w.value == null ? [] : [{ type: 'value', id: w.id, date: today(), value: w.value }]) : [Object.assign({ type: 'add', value: w.value }, base)]);
    if (w.value != null && o.onSaved) o.onSaved(w.id, w.value); else render();
    doneSheet();
  };
  const doneSheet = () => {
    const c = compItems().find(x => x.id === w.id), fl = worstFlag(w.flags);
    sheet('Notiert', fl ? flagCard(fl) : w.value != null ? ampelCard(w.id, w.value) || h('div', { class: 'fact' }, icon('check'), compLabel(w.id) + ' 0/10') : h('div', { class: 'fact' }, icon('check'), compLabel(w.id) + ' aktualisiert'),
      fl && compBook().flags[fl][0] === 0 ? null : h('div', { class: 'fact soft' }, icon('repeat'), h('span', {}, askText(c))), h('button', { class: 'primary', 'aria-label': 'Fertig', onclick: closeSheet }, icon('check')));
  };
  let map = null;
  const draw = () => {
    msg.textContent = '';
    const reg = w.id ? compReg(w.id) : null, known = w.id && !edit ? compItems().find(c => c.id === w.id) : null;
    if (w.step === 0) {
      const pick = (id, near) => { if (w.id !== id) { Object.assign(w, { spot: '', kinds: [], when: [], onset: '', began: '', effect: '', flags: [], note: '' }); const c = compItems().find(x => x.id === id); if (c) w.spot = c.spot || ''; } w.id = id; w.zoom = true; if (near) w.near = near; draw(); };
      if (!map) map = bodyMap(pick, (s) => { w.spot = w.spot === s ? '' : s; draw(); });
      map.set({ sel: w.id, spot: w.spot, zoom: !!w.zoom, marks: compItems().filter(c => c.st !== 'rest') });
      box.replaceChildren(...[map.el,
        w.id ? [h('h2', { class: 'center cname' }, compLabel(w.id)), h('div', { class: 'chips center' }, w.zoom ? h('button', { class: 'gchip dimc', onclick: () => { w.zoom = false; draw(); } }, icon('left'), 'Ganzer Körper') : null, w.near.map(id => h('button', { class: 'gchip dimc', onclick: () => pick(id, [w.id].concat(w.near.filter(x => x !== id))) }, compLabel(id)))),
          known ? h('p', { class: 'small muted center' }, known.st === 'rest' ? 'Schon bekannt' + (known.pos ? ' (zuletzt ' + shortDate(known.pos) + ')' : '') + ', wird wieder aufgenommen.' : 'Wird schon nachgehalten. Du ergänzt den Eintrag.') : null,
          lab('Genauer'), one('spot', reg.spots)] : h('p', { class: 'muted center' }, 'Tippe an, wo es ist. Danach zoomt die Figur hinein.'),
        foot('Weiter', () => { if (!w.id) { msg.textContent = 'Erst den Ort antippen.'; return; } go(1); }), msg].flat().filter(Boolean));
    } else if (w.step === 1) {
      box.replaceChildren(...[h('div', { class: 'kicker' }, compLabel(w.id) + (w.spot ? ' · ' + compSpot({ id: w.id, spot: w.spot }) : '')), lab(edit ? 'Wie stark ist es jetzt? (optional)' : 'Wie stark, wenn es am deutlichsten ist?'), scale(edit ? R0 : R0.slice(1), () => w.value, v => { w.value = v; }),
        h('div', { class: 'row spread small muted ends' }, h('span', {}, 'kaum'), h('span', {}, 'unerträglich')), lab('Wie fühlt es sich an?'), many('kinds', C_KINDS), lab('Wann?'), many('when', C_WHEN),
        foot('Weiter', () => { if (w.value == null && !edit) { msg.textContent = 'Stärke antippen.'; return; } go(2); }), msg].filter(Boolean));
    } else if (w.step === 2) {
      const td = today(), rec = [...new Set((o.trigger || []).concat(namesOn(td), namesOn(addDays(td, -1))).filter(n => reg.muscles.includes(exMeta(n).m)).concat([td, addDays(td, -1)].flatMap(d => dayEntries(d)).filter(e => e.s !== 'strength' && reg.sports.includes(e.s)).map(e => SPORT[e.s][1]), w.trigger))].slice(0, 8).map(n => [n, n]);
      const note = h('textarea', { placeholder: 'Notiz (optional)', 'aria-label': 'Notiz' }); note.value = w.note; note.addEventListener('input', () => { w.note = note.value.trim(); });
      box.replaceChildren(...[h('div', { class: 'kicker' }, compLabel(w.id)), lab('Wie geht Training damit?'), one('effect', C_EFFECT), lab('Seit wann?'), one('began', C_BEGAN), lab('Wie kam es?'), one('onset', C_ONSET), rec.length ? [lab('Auslöser?'), many('trigger', rec)] : null, note, foot('Weiter', () => go(3)), msg].flat().filter(Boolean));
    } else {
      if (w.kinds.includes('tingle') && !w.seenT) { w.seenT = true; if (!w.flags.includes('numb') && reg.flags.includes('numb')) w.flags.push('numb'); }
      const all = compBook().flags || {}, fl = worstFlag(w.flags);
      box.replaceChildren(...[h('div', { class: 'kicker' }, compLabel(w.id)), h('h2', {}, 'Trifft etwas davon zu?'), fl ? flagCard(fl) : null, h('div', { class: 'checks' }, reg.flags.filter(k => all[k]).map(k => h('button', { class: 'checkrow flag' + (w.flags.includes(k) ? ' on' : ''), 'aria-pressed': w.flags.includes(k) ? 'true' : 'false', onclick: () => { w.flags = w.flags.includes(k) ? w.flags.filter(x => x !== k) : w.flags.concat(k); draw(); } }, h('span', { class: 'tick' }, w.flags.includes(k) ? icon('check') : null), h('span', { class: 'grow' }, all[k][1])))),
        foot(fl ? 'Speichern' : 'Nichts davon', save), msg].filter(Boolean));
    }
  };
  draw(); sheet(edit ? 'Beschwerde ändern' : 'Beschwerde melden', box);
}
function worstFlag(keys) { const all = compBook().flags || {}; return (keys || []).filter(k => all[k]).sort((a, b) => all[a][0] - all[b][0])[0] || null; }
function flagCard(k) {
  const l = compBook().flags[k][0];
  return h('div', { class: 'ampel red' }, h('i', { class: 'lamp' }), h('div', { class: 'grow' }, h('strong', {}, l === 0 ? 'Sofort abklären: 112 oder Notaufnahme' : l === 1 ? 'Bitte ärztlich abklären lassen' : 'Im Blick behalten'),
    h('div', { class: 'small muted' }, l === 0 ? 'Kein Training. Nicht abwarten, ob es besser wird.' : l === 1 ? 'Bis dahin die Region nicht belasten. Alles, was nichts auslöst, geht weiter.' : 'Hält es länger als zwei Wochen an oder nimmt es zu, bitte abklären lassen. Auslöser so lange weglassen.')));
}
function askText(c) {
  if (!c) return '';
  if (c.st === 'active') return 'Nachfrage einmal am Tag und nach Einheiten, die diese Stelle belasten, bis der Wert drei Tage höchstens 2 ist.';
  if (c.st === 'watch') return 'Nachfrage nur nach Einheiten, die diese Stelle belasten, und am Morgen danach' + (c.clean ? ' (' + Math.min(c.clean[0], c.clean[1]) + ' von ' + c.clean[1] + ' ohne Beschwerden' + (c.early ? ', fällt frühestens am ' + shortDate(c.early) + ' weg' : '') + ')' : '') + '.';
  return 'Keine Nachfragen' + ((c.re || []).length ? ', außer nach ' + c.re.slice(0, 2).join(' oder ') + (c.re.length > 2 ? ' und ' + (c.re.length - 2) + ' weiteren Übungen' : '') : '') + '.';
}
function compSheet(id) {
  const c = compItems().find(x => x.id === id); if (!c) return;
  const by = new Map(); c.h.forEach(x => by.set(x[0], Math.max(by.has(x[0]) ? by.get(x[0]) : 0, x[1])));
  const pts = [...by].map(([d, v]) => ({ d, v })).sort((a, b) => a.d.localeCompare(b.d)).slice(-60), last = pts[pts.length - 1], fl = worstFlag(c.flags);
  const names = (list, keys) => (keys || []).map(k => (list.find(x => x[0] === k) || [])[1]).filter(Boolean), facts = [compSpot(c)].concat(names(C_KINDS, c.kinds), names(C_WHEN, c.when)).filter(Boolean);
  const val = { v: null };
  sheet(compLabel(id), h('div', { class: 'metas' }, chip('pulse', C_STAT[c.st][0] + (c.since ? ' seit ' + shortDate(c.since) : ''), C_STAT[c.st][1]), last ? chip(null, 'zuletzt ' + last.v + '/10') : null, facts.map(t => chip(null, t))),
    fl ? flagCard(fl) : last && last.v > 0 && c.st !== 'rest' ? ampelCard(id, last.v) : null, c.esc && !fl ? h('div', { class: 'fact warnt' }, icon('info'), h('span', {}, 'Hält sich oder kommt wieder: Physio wäre jetzt der richtige Schritt.')) : null,
    h('div', { class: 'fact soft' }, icon('repeat'), h('span', {}, askText(c))),
    pts.length > 1 ? lineChart(pts, null, null, (v) => String(v), '/10') : null, c.note ? h('p', { class: 'small muted' }, c.note) : null,
    c.st !== 'rest' ? h('div', { class: 'field' }, h('div', { class: 'slabel' }, icon('pulse'), 'Wert jetzt'), scale(R0, () => val.v, v => { if (v == null) return; val.v = v; sendComp([{ type: 'value', id, date: today(), value: v }]); render(); setTimeout(() => compSheet(id), 260); })) : null,
    h('div', { class: 'row q1row' }, h('button', { class: 'pill', onclick: () => complaintWizard({ id }) }, icon('note'), 'Ändern'),
      c.st === 'rest' ? h('button', { class: 'pill', onclick: () => complaintWizard({ id, again: true }) }, icon('undo'), 'Wieder da') : h('button', { class: 'pill', onclick: () => { sendComp([{ type: 'status', id, date: today(), status: 'rest' }]); closeSheet(); render(); toast(compLabel(id) + ' ruht'); } }, icon('check'), 'Erledigt')),
    h('p', { class: 'center' }, h('button', { class: 'link danger', onclick: (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.replaceChildren(icon('trash'), 'Wirklich löschen? Die Werte bleiben im Log.'); return; } sendComp([{ type: 'remove', id, date: today() }]); closeSheet(); render(); toast('Gelöscht'); } }, icon('trash'), 'Löschen')));
}
function compRow(c) {
  const v = [...c.h].reverse()[0];
  return h('button', { class: 'prow', 'aria-label': compLabel(c.id) + ', ' + C_STAT[c.st][0], onclick: () => compSheet(c.id) }, h('i', { class: 'lamp ' + (c.st === 'active' ? (ampel(v ? v[1] : 3, c) === 'red' ? 'red' : 'yellow') : c.st) }), h('span', { class: 'grow' }, compLabel(c.id), h('div', { class: 'small muted' }, C_STAT[c.st][0] + (c.pos ? ' · zuletzt gespürt ' + shortDate(c.pos) : ''))), v && c.st !== 'rest' ? h('strong', {}, String(v[1])) : null, icon('right', 'faint'));
}
function complaintList() {
  const all = compItems(), on = all.filter(c => c.st !== 'rest'), off = all.filter(c => c.st === 'rest');
  return h('div', {}, h('div', { class: 'kicker sep' }, icon('pulse'), 'Beschwerden'), on.length ? h('div', { class: 'plist' }, on.map(compRow)) : h('p', { class: 'muted' }, 'Gerade nichts. Du wirst auch nicht gefragt.'),
    off.length ? h('div', { class: 'folds' }, fold('check', 'Ruhend (' + off.length + ')', [h('div', { class: 'plist' }, off.map(compRow))])) : null,
    h('button', { class: 'pill wide', onclick: () => complaintWizard({}) }, icon('plus'), 'Beschwerde melden'));
}
function complaintHome() {            // Startseite: aktive Beschwerden, sonst nur der Weg zum Melden
  const on = compItems().filter(c => c.st === 'active');
  return h('div', { class: 'chome' }, fitChips(), on.map(c => h('button', { class: 'meta warnc', onclick: () => compSheet(c.id) }, icon('pulse'), compLabel(c.id) + ' · ' + ((c.h[c.h.length - 1] || [])[1] != null ? c.h[c.h.length - 1][1] + '/10' : 'aktiv'))),
    h('div', { class: 'row chlinks' }, h('button', { class: 'link', onclick: fitSheet }, icon('thermo'), 'Nicht fit?'), h('button', { class: 'link', onclick: () => complaintWizard({}) }, icon('plus'), 'Beschwerde melden')));
}

// ---------- Nicht fit ----------
/* Müde, krank oder volle Woche melden (rules/integration.md 8, strength.md VI.4). Fieber sagt sofort ab, alles andere erst
   nach Bestätigung (John 23.12.). Eine Meldung ist eine Datei, die bei jeder Änderung ganz neu geschrieben wird;
   scripts/apply_fit.py übernimmt sie in Wochenplan und Verfügbarkeit und legt Einheiten auch wieder zurück. */
const FIT_SYM = { light: ['Schnupfen, Halskratzen', 'Nur oberhalb des Halses, kein Fieber', 1, 'Schnupfen'], body: ['Husten, Gliederschmerzen, sehr schlapp', 'Kein Training', 3, 'Husten, Glieder'], fever: ['Fieber', 'Sagt sofort alles ab', 4, 'Fieber'] };
const FIT_HARD = ['hard', 'run_long', 'ride_long', 'legs', 'upper'];
function fitAll() {               // eigener Stand und Repo, je Meldung gilt der jüngere
  const by = new Map(((appdata && appdata.fit) || []).map(m => [m.id, m]));
  store.get(LS.fit, []).forEach(m => { const r = by.get(m.id); if (!r || (r.at || '') <= (m.at || '')) by.set(m.id, m); });
  return [...by.values()].filter(m => !m.undone).sort((a, b) => a.id.localeCompare(b.id));
}
function fitSick() { return fitAll().filter(m => m.kind === 'sick' && !m.ended && m.from <= today() && addDays(m.until, 14) >= today()).pop() || null; }
function fitTired() { return fitAll().filter(m => m.kind === 'tired' && m.from === today()).pop() || null; }
function fitBusy() { return fitAll().filter(m => m.kind === 'busy' && m.from <= today() && m.until >= today()).pop() || null; }
function fitComeback() { const m = fitAll().filter(x => x.kind === 'sick' && x.ended && x.ended <= today() && addDays(x.ended, 10) > today()).pop(); return m && !dayRange(m.ended, today()).some(d => dayEntries(d).some(e => e.s === 'strength')) ? m : null; }
function dayRange(a, b) { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; }
function saveFit(m) {
  m.at = isoLocal(new Date()) + '.' + rand4();
  store.set(LS.fit, store.get(LS.fit, []).filter(x => x.id !== m.id).concat([m]).slice(-20));
  queue('inbox/app/fit/' + m.id + '.json', { schema: 'chad.fit/1', id: m.id, kind: m.kind, sym: m.sym, from: m.from, until: m.until, ended: m.ended || null, undone: !!m.undone, drop: (m.drop || []).map(d => ({ date: d.date, label: d.label, sport: d.sport })), at: m.at, app: { version: APP_VERSION } });
  flush();
}
function fitGone(label, date) {   // entfällt diese Einheit in der Woche dieses Tages?
  return fitAll().some(m => (m.drop || []).some(d => d.sport === 'strength' && labelMatch(label, d.label) && mondayOf(d.date) === mondayOf(date)));
}
function fitItems(items, w) {     // abgesagte Einheiten aus der Woche nehmen, zurückgeholte zeigen, bis das Repo nachgezogen hat
  for (const m of fitAll()) (m.drop || []).forEach(d => { if (d.date < w.from || d.date > w.to) return; const i = items.findIndex(x => !x.done && x.label === d.label && (addDays(w.from, x.day) === d.date || (x.altDay != null && addDays(w.from, x.altDay) === d.date))); if (i >= 0) items.splice(i, 1); });
  for (const m of store.get(LS.fit, [])) (m.back || []).forEach(b => { if (b.date < w.from || b.date > w.to || items.some(x => x.label === b.label)) return; const r = ((appdata && appdata.fit) || []).find(x => x.id === m.id); if (r && r.at === m.at) return; items.push(Object.assign({}, b.it, { day: dayDiff(w.from, b.date), missed: false })); });
}
function fitOpen(from, until) {   // offene Einheiten im Zeitraum, aus dieser und der nächsten Woche
  const out = [];
  for (const off of [0, 1]) { const wk = weekData(off); if (!wk.planned) continue; wk.items.forEach(x => { if (x.done || x.info || x.extra) return; const date = addDays(wk.w.from, placeDay(x, wk.today)); if (date >= from && date <= until) out.push({ date, label: x.label, sport: x.sport, it: x, wk }); }); }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}
function fitLine(d) { return weekday(d.date) + ' ' + shortDate(d.date) + ' · ' + d.label; }
function fitWord(n) { return n === 1 ? '1 Einheit' : n + ' Einheiten'; }
function fitId(kind) { return today() + '-' + { sick: 'krank', busy: 'volle-woche', tired: 'muede' }[kind] + '-' + rand4(); }
function fitDoc() { return h('div', { class: 'fact soft' }, icon('info'), h('span', {}, 'Atemnot, Brustschmerz oder Fieber über drei Tage: bitte ärztlich abklären lassen.')); }

function fitSheet() {
  const t = fitTired(), b = fitBusy(), s = fitSick();
  const row = (ic, label, sub, fn) => h('button', { class: 'checkrow fitrow', 'aria-label': label, onclick: fn }, h('span', { class: 'badge-ic sm' }, icon(ic)), h('span', { class: 'grow' }, h('strong', {}, label), h('div', { class: 'small muted' }, sub)), icon('right', 'faint'));
  sheet('Nicht fit?', h('div', { class: 'checks' },
    row('moon', 'Müde', t ? 'Für heute gemeldet' : 'Heute leichter, Lasten bleiben', () => t ? tiredSheet(t) : tiredStart()),
    row('thermo', 'Krank', s ? 'Gemeldet bis ' + shortDate(s.until) : 'Einheiten absagen, bis du wieder fit bist', () => s ? sickSheet(s) : sickPick()),
    row('calendar', 'Volle Woche', b ? 'Plan B bis Sonntag' : 'Rest der Woche auf das Minimum', () => b ? busySheet2(b) : busyStart())));
}
/* Müde: gilt nur heute, wirkt auch ohne Netz. */
function tiredStart() {
  const m = { id: fitId('tired'), kind: 'tired', from: today(), until: today(), drop: [] };
  saveFit(m); if (active && active.date === today() && !active.free) { active.fit = 'tired'; applyCut(4); }
  render(); tiredSheet(m);
}
function tiredSheet(m) {
  const its = fitOpen(today(), today()), str = its.find(x => x.sport === 'strength'), hard = its.find(x => x.it.kind === 'hard'), p = str ? planFor(str.it, str.date) : null;
  const all = p ? p.ex.filter(e => !e.opt).reduce((a, e) => a + (e.nsets || 0), 0) : 0, less = p ? p.ex.filter(e => !e.opt && (e.nsets || 0) >= 3).length : 0, first = str || hard || its[0];
  sheet('Heute leichter', str ? h('div', { class: 'fact' }, icon('dumbbell'), h('span', {}, str.label + ': ' + (all ? (all - less) + ' statt ' + all + ' Sätze' : 'letzter Satz je Übung optional') + ', keine Add-ons. Die Gewichte bleiben.')) : null,
    hard ? h('div', { class: 'fact' }, icon('heart'), h('span', {}, hard.label + ': locker statt hart, höchstens so lang wie geplant.')) : null,
    !its.length ? h('div', { class: 'fact soft' }, icon('check'), h('span', {}, 'Heute ist nichts mehr geplant.')) : !str && !hard ? h('div', { class: 'fact' }, icon('check'), h('span', {}, first.label + ' ist schon locker. Bleib am unteren Rand.')) : null,
    first ? h('button', { class: 'pill wide move', onclick: () => moveSheet(first.it, first.wk) }, icon('move'), 'Lieber verschieben') : null,
    h('div', { class: 'cfoot' }, h('button', { class: 'pill', onclick: () => { m.undone = true; saveFit(m); if (active && active.fit === 'tired') { delete active.fit; applyCut(0); } closeSheet(); render(); toast('Zurückgenommen'); } }, icon('undo'), 'Rückgängig'), h('button', { class: 'primary', 'aria-label': 'Fertig', onclick: () => { closeSheet(); render(); } }, icon('check'))));
}
/* Auswahl, was entfällt oder zurückkommt: jede Zeile lässt sich an- und abwählen. */
function fitList(list, on, note) {
  return h('div', { class: 'checks fitlist' }, list.map(d => { const b = h('button', { class: 'checkrow flag', onclick: () => { d.on = !d.on; draw(); on(); } }), draw = () => { b.className = 'checkrow flag' + (d.on ? ' on' : ''); b.setAttribute('aria-pressed', d.on ? 'true' : 'false'); b.replaceChildren(h('span', { class: 'tick' }, d.on ? icon('check') : null), h('span', { class: 'grow' }, fitLine(d), h('div', { class: 'small muted' }, note(d)))); }; draw(); return b; }));
}
function sickPick() {
  sheet('Was trifft zu?', h('div', { class: 'checks' }, ['light', 'body', 'fever'].map(k => h('button', { class: 'checkrow fitrow' + (k === 'fever' ? ' hot' : ''), 'aria-label': FIT_SYM[k][0], onclick: () => { if (k === 'fever') sickFever(null, addDays(today(), FIT_SYM.fever[2])); else sickConfirm(k, null); } },
    h('span', { class: 'badge-ic sm' }, icon(k === 'fever' ? 'thermo' : k === 'body' ? 'pulse' : 'moon')), h('span', { class: 'grow' }, h('strong', {}, FIT_SYM[k][0]), h('div', { class: 'small muted' }, FIT_SYM[k][1])), icon('right', 'faint')))));
}
function untilStepper(get, set, from) { const go = (d) => { const n = addDays(get(), d); if (n >= from && n <= addDays(today(), 21)) set(n); }; return h('div', { class: 'fitform' }, stepper('calendar', 'Voraussichtlich bis', weekday(get()) + ' ' + shortDate(get()), () => go(-1), () => go(1))); }
/* Fieber: alles im Zeitraum entfällt sofort, ohne Rückfrage. Danach lässt sich das Ende ändern oder alles zurücknehmen. */
function sickFever(m, until) {
  const td = today(); m = m || { id: fitId('sick'), kind: 'sick', from: td, drop: [] };
  m.sym = 'fever'; m.until = until; const free = m.drop.filter(d => d.date > until && d.it); m.drop = m.drop.filter(d => d.date <= until);
  const more = fitOpen(td, until).filter(x => !m.drop.some(d => d.date === x.date && d.label === x.label)); m.drop = m.drop.concat(more.map(x => ({ date: x.date, label: x.label, sport: x.sport, it: x.it }))); fitBack(m, free); saveFit(m); render(); sickSheet(m);
}
function fitBack(m, more) { m.back = (m.back || []).concat(more || []).filter((d, i, a) => !m.drop.some(x => x.date === d.date && x.label === d.label) && a.findIndex(x => x.date === d.date && x.label === d.label) === i); }
/* Alles andere: erst zeigen, was entfällt, dann bestätigen. Bei leichten Symptomen bleiben lockere Einheiten vorgewählt stehen. */
function sickConfirm(sym, m) {
  const td = today(), from = m ? m.from : td, box = h('div', {}), st = { until: addDays(td, FIT_SYM[sym][2]), list: [] };
  if (m && m.until > st.until) st.until = m.until;
  const fill = () => { const old = st.list; st.list = fitOpen(td, st.until).map(x => Object.assign(x, { on: (old.find(o => o.date === x.date && o.label === x.label) || { on: sym !== 'light' || FIT_HARD.includes(x.it.kind) }).on })); };
  const draw = () => {
    const n = st.list.filter(x => x.on).length, go = h('button', { class: 'primary', onclick: () => {
      const d = m || { id: fitId('sick'), kind: 'sick', from, drop: [] }; d.sym = sym; d.until = st.until; d.drop = (d.drop || []).concat(st.list.filter(x => x.on).map(x => ({ date: x.date, label: x.label, sport: x.sport, it: x.it })));
      fitBack(d); saveFit(d); render(); sickSheet(d); } });
    const label = () => { const k = st.list.filter(x => x.on).length; go.setAttribute('aria-label', 'Bestätigen'); go.replaceChildren(icon('check'), k ? fitWord(k) + ' absagen' : m ? 'Weiter krank' : 'Krank melden'); }; label();
    box.replaceChildren(...[untilStepper(() => st.until, (v) => { st.until = v; fill(); draw(); }, td), st.list.length ? h('div', { class: 'slabel clab' }, 'Das entfällt') : h('div', { class: 'fact soft' }, icon('check'), h('span', {}, 'In der Zeit ist nichts geplant.')),
      st.list.length ? fitList(st.list, label, x => FIT_HARD.includes(x.it.kind) ? (x.it.key ? 'Schlüsseleinheit' : '') : sym === 'light' ? 'Kurz und locker geht, wenn es sich gut anfühlt' : '') : null, sym === 'body' ? fitDoc() : null, go].filter(Boolean));
    return n; };
  fill(); draw(); sheet(m ? 'Noch krank' : 'Krank melden', box);
}
function sickSheet(m) {
  const over = m.until < today(), n = m.drop.length, fever = m.sym === 'fever';
  sheet(over ? 'Wieder fit?' : 'Krank gemeldet', h('div', { class: 'metas' }, chip('thermo', FIT_SYM[m.sym][3], 'warnc'), chip('calendar', (over ? 'bis ' : 'voraussichtlich bis ') + weekday(m.until) + ' ' + shortDate(m.until))),
    n ? h('div', { class: 'plist' }, m.drop.map(d => h('div', { class: 'recline' }, h('span', { class: 'grow' }, fitLine(d)), h('span', { class: 'small muted' }, 'abgesagt')))) : h('p', { class: 'muted' }, 'Es ist nichts abgesagt.'),
    fever ? h('div', { class: 'fact soft' }, icon('info'), h('span', {}, 'Kein Training, auch nichts Lockeres. Wieder anfangen frühestens nach 24 Stunden ohne Fieber und ohne Medikamente.')) : null, m.sym !== 'light' ? fitDoc() : null,
    fever && !over ? untilStepper(() => m.until, (v) => sickFever(m, v), today()) : null,
    fever && !over ? null : h('div', { class: 'row q1row' }, h('button', { class: 'pill', onclick: () => { if (fever) sickFever(m, addDays(today(), 1)); else sickConfirm(m.sym, m); } }, icon('clock'), over ? 'Noch krank' : 'Länger krank'),
      fever ? null : h('button', { class: 'pill', onclick: () => { const u = addDays(today(), FIT_SYM.fever[2]); sickFever(m, u > m.until ? u : m.until); } }, icon('thermo'), 'Jetzt Fieber')),
    h('button', { class: 'primary', onclick: () => fitEnd(m) }, icon('check'), 'Wieder fit'),
    h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { m.back = m.drop.filter(d => d.it); m.drop = []; m.undone = true; saveFit(m); closeSheet(); render(); toast('Zurückgenommen'); } }, icon('undo'), 'Meldung zurücknehmen')));
}
function fitEnd(m, asked) {       // nach Fieber erst die 24-Stunden-Frage; dann bestätigen, was zurückkommt
  if (m.sym === 'fever' && !asked) {
    sheet('Seit 24 Stunden fieberfrei?', h('p', { class: 'muted' }, 'Ohne fiebersenkende Medikamente. Vorher lohnt sich kein Training.'), h('button', { class: 'primary', onclick: () => fitEnd(m, true) }, icon('check'), 'Ja'),
      h('button', { class: 'pill wide move', onclick: () => sickFever(m, m.until > today() ? m.until : addDays(today(), 1)) }, icon('clock'), 'Noch nicht')); return; }
  const td = today(), list = m.drop.filter(d => d.date >= td).map(d => Object.assign({}, d, { on: !(d.it && ['hard', 'run_long', 'ride_long'].includes(d.it.kind)) })), go = h('button', { class: 'primary', onclick: () => {
    const back = list.filter(x => x.on); m.ended = td; m.drop = m.drop.filter(d => !back.some(x => x.date === d.date && x.label === d.label)); fitBack(m, back.filter(d => d.it)); saveFit(m); closeSheet(); render(); toast('Schön, dass du wieder da bist'); } });
  const label = () => { const k = list.filter(x => x.on).length; go.replaceChildren(icon('check'), k ? 'Fit, ' + fitWord(k) + ' zurück' : 'Wieder fit'); }; label();
  sheet('Wieder fit', list.length ? h('div', { class: 'slabel clab' }, 'Das kommt zurück') : null, list.length ? fitList(list, label, x => x.it && ['hard', 'run_long', 'ride_long'].includes(x.it.kind) ? 'Hart oder lang: besser noch warten' : '') : null,
    h('div', { class: 'fact soft' }, icon('info'), h('span', {}, 'Die ersten ein bis zwei Einheiten mit 50 bis 70 %. Kommen Symptome zurück, hör auf. Chad passt den Plan am Abend an.')), go);
}
/* Volle Woche: vorgewählt entfällt, was über die Minimalwoche hinausgeht, zuerst nach „Wenn es eng wird“. */
function busyStart() {
  const wk = weekData(0), td = today(), sun = wk.w.to, open = fitOpen(td, sun).filter(x => x.wk.w.from === wk.w.from), str = wk.items.filter(x => x.sport === 'strength' && !x.opt && !x.extra), need = ((wk.w.goals || {}).strength || {}).b; let ks = str.length, kc = wk.items.filter(x => x.sport !== 'strength' && !x.opt && !x.extra).length;
  const rank = (x) => { const i = (wk.w.drop || []).indexOf(x.it.id); return i >= 0 ? i : x.it.key ? 99 : 50; };
  open.slice().sort((a, b) => rank(a) - rank(b)).forEach(x => { if (x.it.opt) { x.on = true; return; } if (x.sport === 'strength') { x.on = ks > (need == null ? 3 : need); if (x.on) ks--; } else { x.on = kc > 2 && !x.it.key; if (x.on) kc--; } });
  const go = h('button', { class: 'primary', onclick: () => { const m = { id: fitId('busy'), kind: 'busy', from: td, until: sun, drop: open.filter(x => x.on).map(x => ({ date: x.date, label: x.label, sport: x.sport, it: x.it })) }; saveFit(m); render(); busySheet2(m); } });
  const label = () => { const k = open.filter(x => x.on).length; go.replaceChildren(icon('check'), k ? fitWord(k) + ' absagen' : 'Als volle Woche melden'); }; label();
  sheet('Volle Woche', open.length ? h('div', { class: 'slabel clab' }, 'Das entfällt') : h('div', { class: 'fact soft' }, icon('check'), h('span', {}, 'Bis Sonntag ist nichts mehr geplant.')), open.length ? fitList(open, label, x => x.it.key ? 'Schlüsseleinheit' : x.it.opt ? 'optional' : '') : null,
    (wk.w.planB || []).length ? h('div', { class: 'fact soft' }, icon('info'), h('span', {}, 'Die Minimalwoche zählt als voll erfüllt: ' + wk.w.planB.join(' · '))) : null, go);
}
function busySheet2(m) {
  sheet('Volle Woche', h('div', { class: 'metas' }, chip('calendar', 'Plan B bis ' + weekday(m.until) + ' ' + shortDate(m.until))), m.drop.length ? h('div', { class: 'plist' }, m.drop.map(d => h('div', { class: 'recline' }, h('span', { class: 'grow' }, fitLine(d)), h('span', { class: 'small muted' }, 'abgesagt')))) : h('p', { class: 'muted' }, 'Es ist nichts abgesagt.'),
    h('div', { class: 'cfoot' }, h('button', { class: 'pill', onclick: () => { m.back = m.drop.filter(d => d.it); m.drop = []; m.undone = true; saveFit(m); closeSheet(); render(); toast('Zurückgenommen'); } }, icon('undo'), 'Rückgängig'), h('button', { class: 'primary', 'aria-label': 'Fertig', onclick: closeSheet }, icon('check'))));
}
function fitCard() {              // Startseite: steht oben, solange eine Krankmeldung läuft
  const m = fitSick(); if (!m) return null; const over = m.until < today(), n = m.drop.length;
  return h('button', { class: 'recap fitcard', 'aria-label': over ? 'Wieder fit?' : 'Krankmeldung ansehen', onclick: () => sickSheet(m) }, h('span', { class: 'badge-ic sm' }, icon('thermo')),
    h('div', { class: 'grow' }, h('strong', {}, over ? 'Wieder fit?' : 'Gute Besserung'), h('div', { class: 'small muted' }, over ? 'Krank gemeldet bis ' + weekday(m.until) + ' ' + shortDate(m.until) : 'Krank bis ' + weekday(m.until) + ' ' + shortDate(m.until) + (n ? ' · ' + fitWord(n) + ' abgesagt' : ''))), icon('right', 'faint'));
}
/* Nachtwerte (scripts/night_check.py im Daten-Repo): Die App bekommt nur die letzte Nacht und meldet sich nur, wenn drei Nächte
   hintereinander deutlich neben Johns Basis lagen. Dann fragt sie nach dem Befinden; die Nächte allein ändern keinen Plan. */
function nightSleep() { const n = appdata && appdata.night; return n && n.d === today() && n.h ? Math.round(n.h * 10) / 10 : null; }
function nightFlag() {
  const n = appdata && appdata.night; if (!n || !n.flag || dayDiff(n.d, today()) > 1 || fitSick() || fitTired()) return null;
  const ok = store.get(LS.nightok, null); return ok && dayDiff(ok, today()) < 4 ? null : n.flag;
}
function nightCard() {
  const f = nightFlag(); if (!f || (!todayCheckin() && new Date().getHours() < 12)) return null;      // erst fragen, wie er sich fühlt, dann die Werte der Uhr zeigen
  return h('button', { class: 'recap fitcard nightcard', 'aria-label': 'Drei Nächte auffällig, wie geht es dir?', onclick: () => nightSheet(f) }, h('span', { class: 'badge-ic sm' }, icon('moon')),
    h('div', { class: 'grow' }, h('strong', {}, 'Wie geht es dir?'), h('div', { class: 'small muted' }, 'Drei Nächte mit höherem Puls und niedrigerer HRV')), icon('right', 'faint'));
}
function nightSheet(f) {
  const done = () => store.set(LS.nightok, today()), val = (ic, cls, v, unit, l) => h('div', { class: 'tcard ' + cls }, h('span', { class: 'tc-ic' }, icon(ic)), h('div', { class: 'tc-v' }, String(v[0]), h('span', { class: 'tc-u' }, unit)), h('div', { class: 'tc-max calm' }, l + ' · sonst ' + v[1]));
  const row = (ic, label, sub, fn) => h('button', { class: 'checkrow fitrow', 'aria-label': label, onclick: fn }, h('span', { class: 'badge-ic sm' }, icon(ic)), h('span', { class: 'grow' }, h('strong', {}, label), h('div', { class: 'small muted' }, sub)), icon('right', 'faint'));
  sheet('Wie geht es dir?', h('div', { class: 'tcards n2' }, val('heart', 'hr', f.hr, 'bpm', 'Puls'), val('pulse', 'other', f.hrv, 'ms', 'HRV')),
    h('div', { class: 'checks' },
      row('check', 'Gut', 'Alles bleibt wie geplant', () => { done(); closeSheet(); render(); toast('Alles klar'); }),
      row('moon', 'Müde', 'Heute leichter, Lasten bleiben', () => { done(); tiredStart(); }),
      row('thermo', 'Krank', 'Einheiten absagen, bis du wieder fit bist', () => sickPick())),
    h('div', { class: 'fact soft' }, icon('info'), h('span', {}, 'Schnitt der letzten drei Nächte im Schlaf, sehr kurze zählen nicht. Häufige Gründe: Infekt, Alkohol, viel Training, Hitze.')));
}
/* Erste Krafteinheit nach einer Krankheit: zwei Sätze je Übung, wenn Chad den Plan seitdem noch nicht angepasst hat. */
function fitFirstBack(plan) {
  const m = fitComeback(); if (!m || !plan) return false;
  const s = /(\d{2})\.(\d{2})\./.exec(standOf(plan) || ''); if (!s || /^Vorplan/.test(standOf(plan))) return true;
  return ![+m.ended.slice(0, 4), +m.ended.slice(0, 4) + 1].some(y => { const d = y + '-' + s[2] + '-' + s[1]; return d >= m.ended && d <= addDays(m.ended, 15); });
}
function fitDays() { return fitAll().filter(m => m.kind === 'sick').flatMap(m => dayRange(m.from, m.ended ? addDays(m.ended, -1) : m.until)); }
function fitOff(sport, date) { return fitAll().some(m => (m.drop || []).some(d => d.date === date && d.sport === sport)); }
function fitChips() { const t = fitTired(), b = fitBusy(); return [t ? h('button', { class: 'meta', onclick: () => tiredSheet(t) }, icon('moon'), 'Heute leichter') : null, b ? h('button', { class: 'meta', onclick: () => busySheet2(b) }, icon('calendar'), 'Volle Woche') : null].filter(Boolean); }

/* Fragen je Anlass (John 25.12.2026). Welche es gibt und welche Tests laufen, sagt das Repo (data/questions.json, scripts/questions.py);
   ob heute ein Anlass vorliegt, entscheidet die App. Reihenfolge: erst Energie und Muskelkater, dann die Fragen, die Nacht erst nach dem Senden. */
const READY_LOW = 65;             // rules/strength.md VI.4
function readyOf(c) { return Math.round(((c.energy - 1) / 9 + Math.min(c.sleep_h / 8, 1) + (1 - c.soreness / 10)) / 3 * 100); }
function askDoc() { return (appdata && appdata.ask) || null; }
function askPool(when) { const a = askDoc(); return (a && (a.pool || []).find(q => q.when === when)) || null; }
function askOff(from, until) { const off = (askDoc() || {}).off || []; return dayRange(from, until).every(d => off.some(o => o[0] <= d && o[1] >= d)); }
function askGiven(d) { const c = store.get(LS.cis, {})[d]; if (c) return c.ask || []; return (((askDoc() || {}).a || {})[d] || []).map(x => ({ q: x[0], v: x[1], ref: x[2] })); }
function hardDay(d) {             // die Einheit eines Tages, nach der sich die Erholung zu fragen lohnt
  const ent = dayEntries(d), legs = ent.find(e => e.s === 'strength' && typeIcon(e.t, e.s) === 'legs'); if (legs) return { k: 'legs', w: 'von Legs' };
  const far = ent.find(e => (e.s === 'run' || e.s === 'ride') && ((e.m >= 90 && (e.r == null || e.r >= 3)) || /\blang(e|er|es)?\b/i.test(e.t || '')));
  if (far) return { k: 'long', w: far.s === 'run' ? 'vom langen Lauf' : 'von der langen Ausfahrt' };
  const hard = ent.find(e => e.r >= 7 && e.m >= 20); return hard ? { k: 'hard', w: hard.s === 'run' ? 'vom harten Lauf' : hard.s === 'ride' ? 'von der harten Radeinheit' : hard.t ? 'von ' + hard.t : 'von gestern' } : null;
}
function askRec() {               // Tag nach einer harten Einheit; wer da nicht erholt war, wird am zweiten Tag noch einmal gefragt
  const q = askPool('after_hard'), y = addDays(today(), -1), y2 = addDays(today(), -2); if (!q) return null;
  const a = hardDay(y); if (a) return Object.assign({}, q, { t: q.t + ' ' + a.w + '?', ref: y + ':' + a.k });
  const b = hardDay(y2); if (!b) return null; const ref = y2 + ':' + b.k;
  return askGiven(y).some(x => x.q === 'rec' && x.ref === ref && x.v === 'fit') ? null : Object.assign({}, q, { t: q.t + ' ' + b.w + '?', s: 'Zweiter Tag danach', ref });
}
function askToday() {
  const td = today(), wd = dayDiff(mondayOf(td), td), y = addDays(td, -1), sick = !!fitSick(), rec = sick ? null : askRec();
  return [wd >= 5 ? askPool('weekend') : null, wd === 6 && !sick && !askOff(addDays(td, 1), addDays(td, 7)) ? askPool('sunday') : null, rec,
    !rec && !sick && wd >= 1 && wd <= 4 && !askOff(y, y) ? askPool('test') : null].filter(Boolean);
}
function askState(list, qs) {     // gespeicherte Antworten zurück in die Auswahl
  const st = {}; for (const a of list || []) { const t = qs.find(q => q.id === 'test' && q.opts.some(o => o[0] === a.q)); if (t) { st.test = st.test || []; if (a.v === '1') st.test.push(a.q); } else st[a.q] = String(a.v).split('+'); }
  if (st.test && !st.test.length) st.test = ['none']; return st;
}
function askOut(st, qs) {         // laufende Tests einzeln, damit „nicht angetippt“ als Nein zählt
  return qs.flatMap(q => { const v = st[q.id]; if (!v || !v.length) return []; return q.id === 'test' ? q.opts.filter(o => o[0] !== 'none').map(o => ({ q: o[0], v: v.includes(o[0]) ? '1' : '0', ref: '' })) : [{ q: q.id, v: v.join('+'), ref: q.ref || '' }]; });
}
function askField(q, st, after, skip) {
  const box = h('div', { class: 'chips askopts', role: 'group', 'aria-label': q.t });
  const draw = () => box.replaceChildren(...q.opts.filter(o => !(skip || []).includes(o[0])).map(([v, l]) => { const on = (st[q.id] || []).includes(v);
    return h('button', { class: 'gchip' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', onclick: () => { const cur = st[q.id] || []; st[q.id] = on ? cur.filter(x => x !== v) : q.multi && v !== 'none' ? cur.filter(x => x !== 'none').concat([v]) : [v]; draw(); if (after) after(); } }, l); }));
  draw(); return h('div', { class: 'field ask' }, h('div', { class: 'slabel' }, icon(ICONS[q.ic] ? q.ic : 'info'), q.t), q.s ? h('div', { class: 'small muted' }, q.s) : null, box);
}

let ci = null, ciTimer = null;
function saveCheckin(out) {       // auf dem Gerät merken und einreihen; gesendet wird mit flush()
  const cis = store.get(LS.cis, {}); cis[out.date] = out; Object.keys(cis).sort().slice(0, -45).forEach(k => { delete cis[k]; }); store.set(LS.cis, cis);
  queue('inbox/app/checkins/' + out.date + '.json', out);
}
function viewCheckin() {
  const qs = askToday();
  if (!ci) { const t = todayCheckin();          // heute schon gesendet: die Werte stehen wieder da und lassen sich ändern
    ci = t ? { energy: t.energy, sleep_h: t.sleep_h != null ? t.sleep_h : 7.5, soreness: t.soreness, pain: Object.assign({}, t.pain), weight_kg: t.weight_kg != null ? t.weight_kg : null, note: t.note || '', own: !!t.sleep_own, ask: askState(askGiven(today()), qs), sent: true }
      : { energy: null, sleep_h: 7.5, soreness: null, pain: {}, weight_kg: null, note: '', own: false, ask: {} }; }
  const ns = nightSleep(); if (ns != null && !ci.own) ci.sleep_h = ns;      // Schlaf von der Uhr; angezeigt und änderbar erst im Ergebnis
  const asks = askMorning(ci.pain), c = ci, note = h('textarea', { id: 'cnote', placeholder: 'Notiz', 'aria-label': 'Notiz' }); note.value = c.note;
  note.addEventListener('change', () => { c.note = note.value.trim(); });
  const msg = h('p', { class: 'err' }), sl = (d) => () => { c.sleep_h = Math.max(0, Math.min(14, c.sleep_h + d)); render(); };
  return h('div', { class: 'page narrow' },
    h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { ci = null; show('home'); }, 'bare')),
    h('h1', {}, 'Check-in'),
    c.sent ? h('div', { class: 'metas' }, chip('check', 'Heute gesendet · änderbar')) : null,
    field('bolt', 'Energie', scale(R10, () => c.energy, v => { c.energy = v; })),
    field('dumbbell', 'Muskelkater', scale(R0, () => c.soreness, v => { c.soreness = v; })),
    ns == null ? stepper('moon', 'Schlaf', deNum(c.sleep_h), sl(-0.5), sl(0.5), (v) => { if (v != null && v >= 0 && v <= 24) c.sleep_h = v; render(); }, 'noch nicht von der Uhr') : null,
    asks.map(({ c: x, why }) => painField(x, c, [], () => {}, why)),
    qs.map(q => askField(q, c.ask)),
    c.kg || c.weight_kg != null ? (() => { const base = () => c.weight_kg != null ? c.weight_kg : (lastWeight() || 80), kg = (d) => () => { c.weight_kg = Math.round((base() + (c.weight_kg == null ? 0 : d)) * 10) / 10; render(); };
      return stepper('weight', 'Gewicht', c.weight_kg == null ? '–' : deNum(c.weight_kg), kg(-0.1), kg(0.1), (v) => { c.weight_kg = v != null && v >= 30 && v <= 250 ? Math.round(v * 10) / 10 : null; render(); }, 'optional'); })() : null,
    note, h('p', { class: 'center cilinks' }, h('button', { class: 'link', onclick: () => { c.note = note.value.trim(); complaintWizard({ onSaved: () => render() }); } }, icon('pulse'), 'Beschwerde melden'),
      c.kg || c.weight_kg != null ? null : h('button', { class: 'link', onclick: () => { c.note = note.value.trim(); c.kg = true; render(); } }, icon('weight'), 'Gewicht')), msg,
    h('button', { class: 'primary', 'aria-label': 'Senden', onclick: () => {
      if (c.energy == null || c.soreness == null) { msg.textContent = 'Energie und Muskelkater antippen.'; return; }
      const miss = asks.find(a => c.pain[a.c.id] == null);
      if (miss && !c.skipOk) { c.skipOk = true; msg.textContent = compLabel(miss.c.id) + ' fehlt noch (0 = nichts). Nochmal tippen sendet ohne.'; return; }
      const out = { schema: 'chad.checkin/1', date: today(), energy: c.energy, sleep_h: c.sleep_h, soreness: c.soreness, pain: c.pain, note: note.value.trim() }, said = askOut(c.ask, qs).concat(c.ask.night && c.ask.night.length ? [{ q: 'night', v: c.ask.night.join('+'), ref: '' }] : []);
      if (c.weight_kg != null) out.weight_kg = c.weight_kg; if (c.own) out.sleep_own = true; if (said.length) out.ask = said;
      saveCheckin(out); ci = null; openDay(today(), 'home'); flush();
    } }, icon('check'), c.sent ? 'Aktualisieren' : null));
}
/* Dein Tag (John 27.12.2026): die Nacht gegen den eigenen Bereich, was dahintersteckt, und was das für heute heißt.
   Messwerte und Funde rechnet das Repo (scripts/day_insights.py). Die Empfehlung rechnet die App, weil sie Plan und Check-in sofort kennt.
   Heute zeigt die Seite die Werte erst nach dem Check-in (oder ab zwölf Uhr): erst fragen, wie er sich fühlt, dann messen. */
let dayKey = null, dayFrom = 'home', dayFix = false, insFrom = null;
function dayDoc(d) { return ((appdata && appdata.day) || {})[d] || null; }
function dayLocked(d) { return d === today() && !todayCheckin() && new Date().getHours() < 12; }
function dayKeys() { const k = Object.keys((appdata && appdata.day) || {}), td = today(); if (!k.includes(td) && todayCheckin()) k.push(td); return k.sort(); }
function openDay(d, from) { dayKey = d; dayFrom = from; dayFix = false; show('day', 'day'); }
function closeDay() { const v = dayFrom; dayKey = null; dayFrom = 'home'; show(v, 'day'); }
function dayCan(n) { const k = dayKeys(), i = k.indexOf(dayKey) + n; return i >= 0 && i < k.length; }
function dayGo(n) { if (!dayCan(n)) return; const k = dayKeys(); dayKey = k[k.indexOf(dayKey) + n]; dayFix = false; daySlide = n > 0 ? 'l' : 'r'; render(); window.scrollTo(0, 0); }
function dayTone(d) { const g = (d && d.sig) || []; return g.includes('flag') || g.includes('odd') ? 'warnb' : g.includes('calm') ? '' : 'night'; }
function nbar(v, lo, hi, odd, old) {      // Punkt: letzte Nacht, blass: die Nächte davor, Fläche: üblicher Bereich
  const at = (q) => Math.max(0.03, Math.min(0.97, 0.5 + (q - (lo + hi) / 2) / (hi - lo) * 0.4)), x = at(v);
  return svg('svg', { viewBox: '0 0 300 14', class: 'nbar' + (odd ? ' odd' : ''), 'aria-hidden': 'true' }, svg('rect', { x: 0, y: 4, width: 300, height: 6, rx: 3, class: 'trk' }), svg('rect', { x: 90, y: 4, width: 120, height: 6, rx: 3, class: 'usual' }), (old || []).map(q => svg('circle', { cx: (at(q) * 300).toFixed(1), cy: 7, r: 4, class: 'was' })), svg('circle', { cx: (x * 300).toFixed(1), cy: 7, r: 6, class: 'dot' }));
}
function nightMini(r) {           // drei kleine Balken für die Karte: Schlaf, Puls, HRV
  const row = (k, i) => { const [v, lo, hi] = r[k], x = Math.max(0.07, Math.min(0.93, 0.5 + (v - (lo + hi) / 2) / (hi - lo) * 0.4)); return [svg('rect', { x: 0, y: 4 + i * 13, width: 46, height: 4, rx: 2, class: 'trk' }), svg('rect', { x: 13.8, y: 4 + i * 13, width: 18.4, height: 4, rx: 2, class: 'usual' }), svg('circle', { cx: (x * 46).toFixed(1), cy: 6 + i * 13, r: 4, class: 'dot' + (r.odd && k !== 'h' ? ' odd' : '') })]; };
  return svg('svg', { viewBox: '0 0 46 38', class: 'nmini', 'aria-hidden': 'true' }, ['h', 'hr', 'hrv'].map(row));
}
function clk(m) { const q = ((Math.round(m) % 1440) + 1440) % 1440; return Math.floor(q / 60) + ':' + String(q % 60).padStart(2, '0'); }
function dayBed(d) {              // bis wann einschlafen, damit der übliche Schlaf zusammenkommt
  return d && d.bed ? 'Für deine üblichen ' + hm(Math.round((d.r.h[1] + d.r.h[2]) * 30)) + ' h Schlaf bis ' + clk(d.bed[0]) + ' Uhr einschlafen, wenn du gegen ' + clk(d.bed[1]) + ' Uhr aufstehst.' : null;
}
const DAY_TOUGH = ['legs', 'hard', 'run_long', 'ride_long'];
function dayName(x) { return x.label + (x.it.km ? ', ' + deNum(x.it.km[0]) + '–' + deNum(x.it.km[1]) + ' km' : ''); }
function dayAdvice(d, c) {        // [{ic, t, s, easy, ask}] für heute; das erste ist das Wichtigste
  const td = today(), tm = addDays(td, 1), sig = (d && d.sig) || [], has = (...k) => k.some(x => sig.includes(x)), all = fitOpen(td, td), its = all.filter(x => !x.it.opt), opt = all.filter(x => x.it.opt), out = [];
  const sick = fitSick(), tired = fitTired(), rec = c && (c.ask || askGiven(td)).find(a => a.q === 'rec'), tough = its.some(x => DAY_TOUGH.includes(x.it.kind)), rd = c && c.energy != null && c.soreness != null ? readyOf(c) : null;
  const low = rd != null && rd < READY_LOW, flat = !!rec && rec.v === 'flat' && tough, short = has('short', 'debt'), high = has('odd', 'up');
  if (sick) out.push({ ic: 'thermo', t: 'Schonen', s: 'Die Einheiten sind abgesagt, bis du wieder fit bist.' });
  else if (tired) out.push({ ic: 'moon', t: 'Heute leichter', s: 'Letzter Satz je Übung optional, die Gewichte bleiben.' });
  else if (its.length && (low || flat)) out.push({ ic: 'moon', t: 'Heute lieber leichter', s: low ? 'Deine Readiness ist ' + rd + '. Unter ' + READY_LOW + ' gilt sie bei dir als niedrig.' : 'Du bist noch platt, und heute steht eine harte Einheit an.', easy: true });
  else if (its.length) {
    const kraft = its.some(x => x.sport === 'strength'), n = its.map(dayName).join(' und ');
    out.push({ ic: typeIcon(its[0].label, its[0].sport), t: n + ' wie geplant', s: kraft ? (has('short') ? (new Date().getHours() < 12 ? 'Wenn es passt, eher vormittags: Kurze Nächte kosteten in Studien vor allem abends Leistung.' : 'Halt dich an den Ziel-RIR, nicht an das Gewicht.') : high ? 'Eine einzelne Nacht ändert den Plan nicht. Beim Aufwärmen merkst du, ob das Gewicht heute passt.' : d ? 'Aus der Nacht spricht nichts dagegen.' : '')
      : (high ? (its[0].sport === 'ride' ? 'Fahr' : 'Lauf') + ' nach Puls, nicht nach Tempo: Er kann heute etwas höher liegen.' : has('short') ? 'Halt es locker, der Puls gibt die Grenze vor.' : d ? 'Aus der Nacht spricht nichts dagegen.' : '') });
  } else if (dayEntries(td).length) out.push({ ic: 'check', t: 'Training erledigt', s: '' });
  else if (opt.length) out.push({ ic: typeIcon(opt[0].label, opt[0].sport), t: 'Optional: ' + dayName(opt[0]), s: short || high ? 'Auslassen kostet heute nichts.' : '' });
  else out.push({ ic: 'home', t: 'Heute ist frei', s: short ? 'Passt gut: Schlaf bringt dir heute mehr als Training.' : has('long') ? 'Passt gut nach der langen Einheit gestern.' : '' });
  const easyOut = !!out[0].easy || !!tired;
  if (nightFlag()) out.push({ ic: 'pulse', t: 'Wie geht es dir?', s: 'Davon hängt ab, ob der Plan bleibt.', ask: true });
  if (d && c && !sick && !easyOut && its.length + opt.length && c.energy != null && c.energy <= 4 && !high && !short) out.push({ ic: 'bolt', t: 'Dein Gefühl zählt mehr als die Uhr', s: 'Energie ' + c.energy + ' trotz unauffälliger Nacht. Wird es zäh, ist weniger in Ordnung.' });
  const next = fitOpen(tm, tm).filter(x => !x.it.opt), hot = next.some(x => DAY_TOUGH.includes(x.it.kind)), bed = dayBed(d);
  if (next.length && !sick) out.push({ ic: 'calendar', t: 'Morgen: ' + next.map(dayName).join(' und '), s: hot || short ? bed || '' : '' });
  else if (short && bed) out.push({ ic: 'moon', t: 'Heute Abend', s: bed });
  return out;
}
function dayCard() {
  const td = today(), d = dayDoc(td), c = todayCheckin(), hr = new Date().getHours();
  if (dayLocked(td)) return h('button', { class: 'recap fitcard daycard', 'aria-label': 'Check-in, danach dein Tag', onclick: () => show('checkin') }, h('span', { class: 'badge-ic sm night' }, icon('heart')), h('div', { class: 'grow' }, h('strong', {}, 'Dein Tag'), h('div', { class: 'small muted' }, 'Kurz einchecken, dann siehst du ihn')), icon('right', 'faint'));
  if (!d && (!c || hr >= 15)) return null;
  const ad = dayAdvice(d, c)[0], f = d && d.f[0];
  return h('button', { class: 'recap fitcard daycard', 'data-vt': 'day', 'aria-label': 'Dein Tag: ' + (d ? d.t : ad.t), onclick: () => openDay(td, 'home') }, d ? nightMini(d.r) : h('span', { class: 'badge-ic sm night' }, icon('moon')),
    h('div', { class: 'grow' }, h('div', { class: 'kicker' }, 'Dein Tag'), h('strong', { class: 'day-t' }, d ? d.t : ad.t), h('div', { class: 'small muted clamp2' }, f ? f[3] : d ? ad.t : 'Die Nacht kommt noch von der Uhr')), icon('right', 'faint'));
}
function dayRow(ic, cls, t, s, foot) { return h('div', { class: 'dayf ' + (cls || '') }, h('span', { class: 'dayf-i' }, icon(ICONS[ic] || SPORT[ic] ? ic : 'info')), h('div', { class: 'grow' }, t ? h('strong', {}, t) : null, s ? h('div', {}, s) : null, foot ? h('div', { class: 'small muted src' }, foot) : null)); }
function viewDay() {
  const k = dayKey, td = today(), isT = k === td, d = dayDoc(k), c = isT ? todayCheckin() : null, own = isT ? store.get(LS.cis, {})[td] : null, past = !isT ? ((appdata && appdata.daily) || {})[k] : null;
  const sl = daySlide && motionOn() ? ' slide-' + daySlide : ''; daySlide = '';
  const top = h('div', { class: 'row spread' }, iconBtn('left', 'Zurück', closeDay, 'bare'), h('div', { class: 'row daynav' }, h('button', { class: 'ib bare', 'aria-label': 'Tag zurück', disabled: !dayCan(-1), onclick: () => dayGo(-1) }, icon('left')),
    h('span', { class: 'small muted' }, isT ? 'Heute' : weekday(k) + ' ' + shortDate(k)), h('button', { class: 'ib bare', 'aria-label': 'Tag vor', disabled: !dayCan(1), onclick: () => dayGo(1) }, icon('right'))));
  if (dayLocked(k)) return h('div', { class: 'page', 'data-vt': 'day' }, top, h('div', { class: 'swipebox' + sl }, h('h1', {}, 'Dein Tag'), h('p', { class: 'muted' }, 'Erst sagst du, wie du dich fühlst, dann kommt die Uhr dazu.'), h('button', { class: 'primary', onclick: () => show('checkin') }, icon('heart'), 'Check-in')));
  const en = c ? c.energy : past && past[0], so = c ? c.soreness : past && past[2], r = d ? d.r : null, ad = isT ? dayAdvice(d, c) : [], easy = ad.find(x => x.easy);
  const prev = [6, 5, 4, 3, 2, 1].map(i => dayDoc(addDays(k, -i))).filter(Boolean).map(q => q.r), later = () => { saveCheckin(own); clearTimeout(ciTimer); ciTimer = setTimeout(flush, 1500); };
  const bar = (l, key, unit, tap) => { const [v, lo, hi] = r[key], val = key === 'h' ? hm(Math.round((own && own.sleep_own ? own.sleep_h : v) * 60)) + ' h' : Math.round(v) + ' ' + unit;
    const inner = [h('div', { class: 'row spread' }, h('span', {}, l, tap ? icon('sliders', 'faint') : null), h('strong', {}, val)), nbar(v, lo, hi, r.odd && key !== 'h', prev.map(q => q[key][0]))];
    return tap ? h('button', { class: 'nrow', 'aria-label': l + ' ändern', onclick: tap }, inner) : h('div', { class: 'nrow' }, inner); };
  const set = (v) => { own.sleep_h = Math.max(0, Math.min(14, Math.round(v * 10) / 10)); own.sleep_own = true; later(); render(); };
  const oq = own && r && r.odd && !fitSick() ? askPool('odd_night') : null, st = { night: (((own && own.ask) || []).find(a => a.q === 'night') || { v: '' }).v.split('+').filter(Boolean) };
  const ill = h('div', {}), illDraw = () => ill.replaceChildren(...(st.night.includes('sick') ? [h('button', { class: 'pill wide move', onclick: () => sickPick() }, icon('thermo'), 'Krank melden')] : [])); if (oq) illDraw();
  const now = ad.length ? h('section', { class: 'daynow' }, h('div', { class: 'kicker' }, 'Heute'), ad.map(x => [dayRow(x.ic, '', x.t, x.s), x.easy ? h('button', { class: 'primary', onclick: () => tiredStart() }, icon('moon'), 'Heute leichter') : null, x.ask ? h('button', { class: 'pill wide', onclick: () => nightSheet(nightFlag()) }, icon('heart'), 'Antworten') : null])) : null;
  return h('div', { class: 'page', 'data-vt': 'day' }, top, h('div', { class: 'swipebox' + sl },
    h('div', { class: 'dayhead' }, h('span', { class: 'badge-ic ' + dayTone(d) }, icon('moon')), h('div', { class: 'grow' }, h('h1', {}, d ? d.t : 'Die Nacht fehlt noch'))),
    h('div', { class: 'metas' }, d ? chip('moon', clk(d.s) + '–' + clk(d.e)) : null, en != null ? chip('bolt', 'Energie ' + en) : null, so != null ? chip('dumbbell', 'Muskelkater ' + so) : null, isT && !d ? null : dayEntries(k).map(e => chip(typeIcon(e.t, e.s), (e.s === 'strength' && e.t ? e.t.split(/ [(+]/)[0] : (SPORT[e.s] || SPORT.other)[1]) + (e.m != null ? ' ' + Math.round(e.m) + '′' : '')))),
    d ? null : h('p', { class: 'muted' }, 'Sie kommt von selbst, sobald deine Uhr sich mit Garmin Connect abgeglichen hat.'),
    easy ? now : null,
    r ? h('div', { class: 'nbox' }, bar('Schlaf', 'h', 'h', own ? () => { dayFix = !dayFix; render(); } : null), dayFix && own ? stepper('moon', 'Schlaf stimmt nicht?', deNum(own.sleep_h), () => set(own.sleep_h - 0.5), () => set(own.sleep_h + 0.5), (v) => { if (v != null && v >= 0 && v <= 14) set(v); }) : null, bar('Puls', 'hr', 'bpm'), bar('HRV', 'hrv', 'ms'), h('div', { class: 'small muted' }, 'Fläche: üblicher Bereich' + (prev.length ? ' · blass: Nächte davor' : ''))) : null,
    oq ? [askField(Object.assign({}, oq, { t: 'Ungewöhnlich für dich. ' + oq.t }), st, () => { own.ask = (own.ask || []).filter(a => a.q !== 'night').concat(st.night.length ? [{ q: 'night', v: st.night.join('+'), ref: '' }] : []); illDraw(); later(); }, (own.ask || []).some(a => a.q === 'alc') ? ['alc'] : []), ill] : null,
    d && d.f.length ? h('section', { class: 'dayfs' }, d.f.map(f => dayRow(f[1], f[2], null, f[3], f[4]))) : null,
    easy ? null : now,
    insDoc() ? h('button', { class: 'pill wide dayall', onclick: () => { view = 'exercises'; openIns(); insFrom = 'day'; } }, icon('chart'), 'Verläufe') : null));
}
function todayCheckin() {           // Check-in von heute: vom Gerät (mit Notiz) oder, von einem anderen Gerät gesendet, aus dem Repo
  const td = today(), loc = store.get(LS.cis, {})[td]; if (loc) return Object.assign({}, loc, { pain: ciPain(loc) });
  const a = ((appdata && appdata.daily) || {})[td]; return a ? { energy: a[0], sleep_h: a[1], soreness: a[2], pain: Object.fromEntries(compItems().map(c => [c.id, (c.h.find(x => x[0] === td && x[2] === 'm') || [])[1]]).filter(x => x[1] != null)), weight_kg: a[6], note: '' } : null;
}

// ---------- 0.9.0: Befinden, Feedback, Rückblick, Körperkarte, Scheiben, Verfügbarkeit ----------
function flash(ic, text) { const el = document.getElementById('toast'); if (!el) return; el.replaceChildren(icon(ic), text); el.classList.remove('ok', 'in'); el.classList.add('pb'); el.hidden = false; void el.offsetWidth; el.classList.add('in'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; el.classList.remove('pb'); }, 3800); }
function pbCheck(e, s) {            // Bestwert im Moment des Satzes: gegen alles vor heute und gegen die Sätze dieser Einheit
  if (timedOf(e)) {                 // Halteübung: längste Zeit bei gleicher oder höherer Last
    if (!(s.reps > 0)) return;
    const old = exHistory(e.exercise).filter(x => x.d < active.date); if (old.length < 2) return;
    const w0 = s.weight_kg || 0; let best = 0;
    for (const x of old) for (const t of x.sets) if (t[3] === 'w' && (t[0] || 0) >= w0) best = Math.max(best, t[1] || 0);
    for (const t of e.sets) if (t !== s && t.done && t.set_type === 'work' && (t.weight_kg || 0) >= w0) best = Math.max(best, t.reps || 0);
    if (best > 0 && s.reps > best) { s.pb = 1; flash('trophy', 'Längste Haltezeit: ' + s.reps + ' s'); }
    return;
  }
  if (!(s.weight_kg > 0) || !(s.reps > 0)) return;
  const hst = exHistory(e.exercise).filter(x => x.d < active.date); if (hst.length < 2) return;
  let top = 0, e1 = 0; const rep = Array(13).fill(0);
  const eat = (w, r, rir) => { if (!(w > 0) || !(r > 0)) return; top = Math.max(top, w); for (let n = 1; n <= Math.min(12, r); n++) rep[n] = Math.max(rep[n], w); if (rir != null && rir <= 3 && r <= 12) e1 = Math.max(e1, w * (1 + (r + rir) / 30)); };
  for (const x of hst) for (const t of x.sets) if (t[3] === 'w') eat(t[0], t[1], t[2]);
  const hadE = e1 > 0;
  for (const t of e.sets) if (t !== s && t.done && t.set_type === 'work') eat(t.weight_kg, t.reps, t.rir_min == null ? null : (t.rir_min + t.rir_max) / 2);
  const w = s.weight_kg, r = s.reps, rir = s.rir_min == null ? null : (s.rir_min + s.rir_max) / 2, v = rir != null && rir <= 3 && r <= 12 ? w * (1 + (r + rir) / 30) : 0;
  const msg = w > top ? 'Schwerstes Gewicht: ' + deNum(w) + ' kg' : hadE && v > e1 + 0.05 ? 'Bestwert e1RM: ' + deNum(Math.round(v * 10) / 10) + ' kg' : r <= 12 && w > rep[r] ? 'Bestwert für ' + r + ' Wdh.: ' + deNum(w) + ' kg' : '';
  if (msg) { s.pb = 1; flash('trophy', msg); }
}

/* Gerät je Übung (lernt die App, Repo: data/exercises.csv, Spalte equipment) und Scheibenplan vom Aufwärmen zur Arbeitslast:
   große Scheiben zuerst (innen) und möglichst drauf lassen, gewechselt wird außen; Aufwärmlasten dürfen dafür etwas abweichen. */
const EQUIP = { barbell: ['eq_bar', 'Langhantel', 20], ez: ['eq_ez', 'SZ-Stange', 10], plates: ['disc', 'Scheiben je Seite', 0],
  dumbbell: ['eq_db', 'Kurzhanteln'], stack: ['eq_stack', 'Steckgewichte'], bodyweight: ['eq_body', 'Körpergewicht'] };
const PLATED = ['barbell', 'ez', 'plates'];
function equipOf(name) {
  const loc = store.get(LS.equip, {})[name], meta = exMeta(name).eq || '';
  const gen = Date.parse((appdata && appdata.generated) || '') || 0, pending = outbox().some(x => x.path.includes('/catalog/'));
  if (loc && (!meta || meta === loc.v || pending || loc.at > gen)) return loc.v;
  if (meta) return meta;
  const old = store.get(LS.bars, {})[name];     // Wahl aus 0.9.0
  return old === 20 ? 'barbell' : old === 10 ? 'ez' : old === 'side' ? 'plates' : '';
}
function setEquip(name, v) {
  const all = store.get(LS.equip, {}); all[name] = { v, at: Date.now() }; store.set(LS.equip, all);
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);
  queue('inbox/app/catalog/' + stamp + '-' + rand4() + '.json', { schema: 'chad.catalog/1', at: isoLocal(new Date()), changes: [{ exercise: name, equipment: v }] });
  if (appdata) { if (appdata.exercises && appdata.exercises[name]) appdata.exercises[name].eq = v; (appdata.catalog || []).forEach(c => { if (c.n === name) c.eq = v; }); store.set(LS.appdata, appdata); }
  flush();
}
function equipSheet(name, after) {
  const cur = equipOf(name);
  sheet(name, h('div', { class: 'kicker' }, 'Gerät'),
    h('div', { class: 'tiles three eqtiles' }, Object.keys(EQUIP).map(k => h('button', { class: 'tile' + (cur === k ? ' on' : ''), 'aria-pressed': cur === k ? 'true' : 'false', 'aria-label': EQUIP[k][1],
      onclick: () => { closeSheet(); if (k !== cur) { setEquip(name, k); toast('Gemerkt: ' + EQUIP[k][1]); } if (after) after(k); else render(); } }, icon(EQUIP[k][0]), h('span', {}, EQUIP[k][1])))));
}
const PL = [25, 20, 15, 10, 5, 2.5, 1.25];
let stackCache = null;
function allStacks() {               // alle Belegungen einer Seite, groß nach klein, höchstens 6 Scheiben
  if (stackCache) return stackCache;
  const PU = PL.map(x => Math.round(x / 1.25)), out = [], cur = [];
  const rec = (i, u) => { out.push({ p: cur.slice(), u }); if (cur.length >= 6) return;
    for (let j = i; j < PU.length; j++) { if (u + PU[j] > 96) continue; if (cur.filter(x => x === j).length >= (j < 2 ? 4 : 3)) continue; cur.push(j); rec(j, u + PU[j]); cur.pop(); } };
  rec(0, 0); return (stackCache = out);
}
function lcp(a, b) { let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; }
function swaps(a, b) { const k = lcp(a, b); return a.length - k + b.length - k; }
/* tg: [{ u: Ziel je Seite in 1,25-kg-Schritten, tol, inc }] → Belegungen mit wenigsten Wechseln (Abweichung kostet etwas). */
function stackPlan(tg) {
  const S = allStacks();
  let layer = [{ s: { p: [], u: -1 }, c: 0, back: null }];
  for (const t of tg) {
    let cands = S.filter(s => Math.abs(s.u - t.u) <= t.tol);
    if (!cands.length) { const best = Math.min(...S.map(s => Math.abs(s.u - t.u))); cands = S.filter(s => Math.abs(s.u - t.u) === best); }
    const next = [];
    for (const s of cands) {
      let bc = Infinity, bb = null; const d = s.u - t.u, dev = d > 0 ? 0.9 * d : -0.5 * d;      // schwerer aufwärmen kostet mehr als leichter
      for (const o of layer) { if (t.inc && s.u <= o.s.u) continue; const c = o.c + swaps(o.s.p, s.p) + dev + 0.05 * s.p.length; if (c < bc) { bc = c; bb = o; } }
      if (bb) next.push({ s, c: bc, back: bb });
    }
    if (!next.length) return null;
    layer = next;
  }
  layer.forEach(o => { o.c += 0.5 * o.s.p.length; });  // Abräumen nach der Übung zählt halb: ohne Zeitdruck, Wechsel in der Pause zählen voll
  let end = layer.reduce((a, b) => b.c < a.c ? b : a); const out = [];
  while (end && end.back) { out.unshift(end.s); end = end.back; }
  return out;
}
function greedyStack(u) { const PU = PL.map(x => Math.round(x / 1.25)), p = []; let r = Math.round(u); PU.forEach((v, j) => { while (r >= v) { p.push(j); r -= v; } }); return p; }
function plateSheet(e) {
  const eq = equipOf(e.exercise);
  if (!PLATED.includes(eq)) { equipSheet(e.exercise, (v) => { if (PLATED.includes(v)) plateSheet(e); else render(); }); return; }
  const bar = EQUIP[eq][2], toU = (w) => Math.max(0, (eq === 'plates' ? w : (w - bar) / 2) / 1.25), toW = (u) => Math.round((eq === 'plates' ? u * 1.25 : bar + 2 * u * 1.25) * 100) / 100;
  const work = e.sets.find(x => x.set_type === 'work' && !x.done) || [...e.sets].reverse().find(x => x.set_type === 'work');
  const W = work ? work.weight_kg || 0 : 0;
  let tg = e.sets.map((x, i) => ({ x, i })).filter(o => o.x.set_type === 'warmup' && (o.x.weight_kg || 0) < W).map(o => ({ w: o.x.weight_kg || 0, r: o.x.reps, i: o.i, done: !!o.x.done }));
  if (!tg.length && W) {             // ohne Aufwärmsätze im Plan: rules/strength.md VIII
    const lo = e.repsLo || (work && work.reps) || 10;
    tg = (lo <= 8 ? [[0.4, 10], [0.6, 5], [0.8, 3]] : [[0.5, 8], [0.75, 4]]).map(([f, r]) => ({ w: W * f, r, i: null, done: false }));
  }
  tg = tg.concat(work ? [{ w: W, r: work.reps, i: e.sets.indexOf(work), done: false, work: true }] : []);
  const T = tg.map(t => ({ u: toU(t.w), tol: t.work || t.done ? 0 : Math.max(2, Math.round(toU(t.w) * 0.12)), inc: true }));
  const plan = stackPlan(T) || stackPlan(T.map(t => Object.assign({}, t, { inc: false }))) || T.map(t => ({ p: greedyStack(t.u), u: Math.round(t.u) }));
  let n = 0, prev = [], base = 0, gprev = [];
  tg.forEach((t, k) => { base += swaps(gprev, greedyStack(T[k].u)); gprev = greedyStack(T[k].u); });
  const chipKg = (j, cls) => h('i', { class: 'pchg ' + cls }, (cls === 'add' ? '+' : '−') + deNum(PL[j]));
  const rows = tg.map((t, k) => {
    const s = plan[k], kk = lcp(prev, s.p), rem = prev.slice(kk).reverse(), add = s.p.slice(kk), w = toW(s.u), moved = Math.abs(w - t.w) > 0.01;
    n += rem.length + add.length; prev = s.p;
    return h('div', { class: 'prow2 stk' + (t.done ? ' done' : '') },
      h('div', { class: 'pw' }, t.work ? icon('dumbbell', 'pwi') : null, deNum(w), h('i', {}, ' × ' + (t.r == null ? '–' : t.r)), moved ? h('s', { class: 'was' }, deNum(t.w)) : null),
      h('div', { class: 'grow' }, h('div', { class: 'stack' }, h('i', { class: 'sleeve' }), s.p.length ? s.p.map((j, q) => h('i', { class: 'plate p' + String(PL[j]).replace('.', '_') + (q >= kk ? ' new' : '') }, deNum(PL[j]))) : h('span', { class: 'small muted' }, eq === 'plates' ? 'leer' : 'nur Stange')),
        rem.length || add.length ? h('div', { class: 'chg' }, rem.map(j => chipKg(j, 'rem')), add.map(j => chipKg(j, 'add'))) : h('div', { class: 'chg' }, h('i', { class: 'pchg same' }, '='))));
  });
  const adopt = tg.filter((t, k) => t.i != null && !t.done && !t.work && Math.abs(toW(plan[k].u) - t.w) > 0.01);
  sheet('Scheiben',
    h('div', { class: 'row spread' }, chip(EQUIP[eq][0], EQUIP[eq][1] + (bar ? ' · ' + bar + ' kg' : ''), '', () => equipSheet(e.exercise, (v) => { if (PLATED.includes(v)) plateSheet(e); else render(); })),
      h('span', { class: 'small muted' }, eq === 'plates' ? 'je Seite' : 'Scheiben je Seite')),
    h('div', { class: 'stklist' }, rows),
    h('div', { class: 'fact soft' }, icon('swap'), h('span', {}, n + ' Wechsel' + (base > n ? ' statt ' + base : ''))),
    adopt.length ? h('button', { class: 'primary', 'aria-label': 'Aufwärmlasten übernehmen', onclick: () => {
      tg.forEach((t, k) => { if (adopt.includes(t)) e.sets[t.i].weight_kg = toW(plan[k].u); });
      saveActive(); closeSheet(); render(); toast('Aufwärmlasten angepasst'); } }, icon('check'), 'Übernehmen') : null);
}

/* Check-ins: Repo (appdata.daily) plus die am Gerät gesendeten, bis das Repo nachgezogen hat. */
function dailyData() {
  const by = new Map(), rd = (appdata && appdata.daily) || {};
  for (const d of Object.keys(rd)) { const a = rd[d]; by.set(d, { d, energy: a[0], sleep: a[1], sore: a[2], ready: a[4], kg: a[6] }); }
  const loc = store.get(LS.cis, {});
  for (const d of Object.keys(loc)) { const c = loc[d]; by.set(d, { d, energy: c.energy, sleep: c.sleep_h, sore: c.soreness, kg: c.weight_kg == null ? null : c.weight_kg,
    ready: readyOf(c) }); }
  return [...by.values()].sort((a, b) => a.d < b.d ? -1 : 1);
}
function lastWeight() { const a = dailyData().filter(x => x.kg != null); return a.length ? a[a.length - 1].kg : null; }
const WELL = [['ready', 'Readiness', '', 'gauge'], ['sleep', 'Schlaf', 'h', 'moon'], ['energy', 'Energie', '', 'bolt'], ['sore', 'Muskelkater', '', 'dumbbell'], ['kg', 'Gewicht', 'kg', 'weight']];
function progWell() {
  const all = dailyData(), head = h('div', { class: 'row', 'data-vt': 'prog:well' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; wellPick = null; nav('prog:well'); }, 'bare'), h('span', { class: 'badge-ic sm well' }, icon('heart')), h('h1', { class: 'exname grow' }, 'Befinden'));
  if (!all.length) return h('div', { class: 'page' }, head, h('p', { class: 'muted' }, 'Noch kein Check-in.'), complaintList());
  const have = WELL.filter(m => all.some(x => x[m[0]] != null)), m = have.find(x => x[0] === wellMetric) || have[0], k = m[0];
  const pts = all.filter(x => x[k] != null).slice(-60).map(x => ({ d: x.d, v: x[k], x })), fmt = (v) => deNum(Math.round(v * 10) / 10);
  const avg = (n) => { const a = pts.filter(p => p.d > addDays(today(), -n)); return a.length ? fmt(a.reduce((s, p) => s + p.v, 0) / a.length) : '–'; };
  const picked = wellPick ? pts.find(p => p.d === wellPick) : null, last = pts[pts.length - 1];
  return h('div', { class: 'page' }, head,
    h('div', { class: 'chips scroll' }, have.map(x => h('button', { class: 'gchip' + (x === m ? ' on' : ''), 'aria-pressed': x === m ? 'true' : 'false', 'aria-label': x[1], onclick: () => { wellMetric = x[0]; wellPick = null; render(); } }, icon(x[3]), x[1]))),
    h('div', { class: 'tcards n3' }, targetCard(m[3], 'other', last ? fmt(last.v) : '–', m[2], null), targetCard('calendar', 'other', avg(7), m[2], null), targetCard('chart', 'other', avg(28), m[2], null)),
    h('div', { class: 'row spread small muted tcl n3' }, h('span', {}, 'zuletzt'), h('span', {}, 'Ø 7 Tage'), h('span', {}, 'Ø 28 Tage')),
    pts.length > 1 ? lineChart(pts, wellPick, (p) => { wellPick = wellPick === p.d ? null : p.d; render(); }, fmt, m[2]) : h('p', { class: 'muted small' }, 'Ab dem zweiten Check-in gibt es einen Verlauf.'),
    picked ? h('div', { class: 'pcard' }, h('strong', {}, weekday(picked.d) + ' ' + shortDate(picked.d)),
      h('div', { class: 'metas' }, WELL.filter(x => picked.x[x[0]] != null).map(x => chip(x[3], fmt(picked.x[x[0]]) + (x[2] ? ' ' + x[2] : '')))),
      h('div', { class: 'metas tight' }, dayEntries(picked.d).map(x => chip(typeIcon(x.t, x.s), x.t || (SPORT[x.s] || SPORT.other)[1])))) : null,
    complaintList());
}

/* Chads Rückmeldung zur Einheit (reviews/sessions im Repo): Abschnitte als aufklappbare Zeilen. */
function mdInline(t) { return t.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map(p => p.startsWith('**') ? h('strong', {}, p.slice(2, -2)) : p.startsWith('`') ? p.slice(1, -1).replace(/^.*\//, '') : p); }
function mdBlocks(md) {
  const out = []; let list = null;
  for (const raw of md.split('\n')) { const ln = raw.trim(); if (!ln) { list = null; continue; }
    const li = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(ln);
    if (li) { if (!list) { list = h('ul', { class: 'mdl' }); out.push(list); } list.appendChild(h('li', {}, mdInline(li[1]))); continue; }
    list = null; if (!ln.startsWith('|')) out.push(h('p', {}, mdInline(ln.replace(/^#+\s*/, '')))); }
  return out;
}
function fbIcon(l) { const t = l.toLowerCase(); return /einordnung/.test(t) ? 'calendar' : /highlight/.test(t) ? 'trophy' : /soll/.test(t) ? 'gauge' : /technik|cue/.test(t) ? 'info' : /beschwerd|schmerz|knie|schulter/.test(t) ? 'pulse' : /ableit|nächste/.test(t) ? 'flag' : 'note'; }
function feedbackFor(ses) { const all = (appdata && appdata.feedback) || []; return all.find(f => f.id === ses.id) || all.find(f => !f.id && f.d === ses.date && (f.t === ses.title || labelMatch(f.t, ses.title))) || null; }
function feedbackCard(f, hide) {      // hide: Abschnitte, die in der Einheit als Grafik stehen
  const secs = []; let cur = null;
  for (const ln of f.md.split('\n')) { const m = /^\*\*([^*:]{2,40}):\*\*\s*(.*)$/.exec(ln.trim());
    if (m) { cur = { l: m[1], t: [m[2]] }; secs.push(cur); } else if (cur) cur.t.push(ln); else { cur = { l: 'Rückmeldung', t: [ln] }; secs.push(cur); } }
  const open = secs.findIndex(s => /highlight/i.test(s.l));
  return h('div', { class: 'fbcard' }, h('div', { class: 'kicker sep' }, icon('note'), 'Chads Feedback'),
    h('div', { class: 'folds' }, secs.filter(s => s.t.join('').trim() && !(hide && hide.test(s.l))).map((s, i) => fold(fbIcon(s.l), s.l, mdBlocks(s.t.join('\n')), '', i === (open < 0 ? 0 : open)))));
}

/* Wochenrückblick: was in der Woche gelaufen ist, aus den Tagen der App. */
function weekBests(from, to) {
  const out = [];
  for (const n of exNames()) { const hst = exHistory(n).filter(x => x.e != null); let best = 0, i = 0;
    for (const x of hst) { if (x.d >= from && x.d <= to && i >= 3 && x.e > best) out.push({ n, v: x.e, d: x.d }); best = Math.max(best, x.e); i++; } }
  const last = new Map(); out.forEach(x => last.set(x.n, x));
  return [...last.values()].sort((a, b) => b.d.localeCompare(a.d));
}
function weekRecap(wk) {
  const from = wk.w.from, ent = [];
  for (let i = 0; i < 7; i++) dayEntries(addDays(from, i)).forEach(x => ent.push(x));
  if (!ent.length) return null;
  const n = (s) => ent.filter(x => x.s === s).length, sum = (f) => ent.reduce((a, x) => a + (f(x) || 0), 0);
  const plan = wk.planned ? wk.items.filter(x => !x.opt && !x.extra && !x.info) : [];
  const dl = dailyData().filter(x => x.d >= from && x.d <= wk.w.to && x.sleep != null);
  return { strength: n('strength'), runs: n('run'), rides: n('ride'), km: sum(x => x.s === 'run' ? x.k : 0), min: sum(x => x.m), load: sum(x => x.m && x.r ? x.m * x.r : 0),
    plan: plan.length, done: plan.filter(x => x.done).length, bests: weekBests(from, wk.w.to), sleep: dl.length ? dl.reduce((a, x) => a + x.sleep, 0) / dl.length : null };
}
function hm(min) { const m = Math.round(min); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
function recapCard(wk) {
  const r = weekRecap(wk); if (!r) return null;
  return h('button', { class: 'recap', 'aria-label': 'Wochenrückblick ansehen', onclick: () => recapSheet(wk, r) },
    h('div', { class: 'kicker' }, 'Rückblick · KW ' + isoWeek(wk.w.from)),
    h('div', { class: 'metas' }, r.plan ? chip('check', r.done + '/' + r.plan, r.done >= r.plan ? 'ok' : '') : null, r.strength ? chip('dumbbell', String(r.strength)) : null, r.km ? chip('run', deNum(Math.round(r.km * 10) / 10) + ' km') : null, r.rides ? chip('bike', String(r.rides)) : null, r.min ? chip('clock', hm(r.min) + ' h') : null, r.bests.length ? chip('trophy', String(r.bests.length), 'gold') : null),
    icon('right', 'faint rc-go'));
}
function recapSheet(wk, r) {
  const prev = weekRecap(weekData(homeOff - 1)), tr = (a, b) => b ? icon(a > b * 1.05 ? 'up' : a < b * 0.95 ? 'dn' : 'flat', 'tr flat') : null;
  const tc = (ic, v, u, t) => h('div', { class: 'tcard other' }, h('span', { class: 'tc-ic' }, icon(ic)), h('div', { class: 'tc-v' }, v, h('span', { class: 'tc-u' }, u), t));
  const fz = appdata && appdata.fz && appdata.fz[wk.w.id];      // Wochenfazit aus dem Wochenplan
  sheet('KW ' + isoWeek(wk.w.from), fz ? h('p', { class: 'lead' }, fz) : null,
    h('div', { class: 'tcards n3' }, tc('clock', hm(r.min), 'h', prev ? tr(r.min, prev.min) : null), tc('flame', String(Math.round(r.load)), '', prev ? tr(r.load, prev.load) : null), tc('moon', r.sleep == null ? '–' : deNum(Math.round(r.sleep * 10) / 10), 'h', null)),
    h('div', { class: 'row spread small muted tcl n3' }, h('span', {}, 'Dauer'), h('span', {}, 'Last'), h('span', {}, 'Ø Schlaf')),
    r.plan ? h('div', { class: 'fact' }, icon('check'), h('span', {}, r.done + ' von ' + r.plan + ' geplanten Einheiten')) : null,
    r.bests.length ? [h('div', { class: 'kicker sep' }, icon('trophy'), 'Bestwerte'), h('div', { class: 'plist' }, r.bests.map(x => h('div', { class: 'prow' }, h('span', { class: 'grow' }, x.n), h('strong', {}, deNum(x.v)), h('span', { class: 'small muted' }, ' kg'))))] : null,
    volumeCard(wk.w.id));
}

/* Körperkarte mit zwei Ansichten: Sätze der Woche je Muskel gegen den Zielbereich, oder geschätzte Erholung
   (scripts/recovery.py im Repo, appdata.rec). Die Erholung ist nur Anzeige (John 23.12.), die Planung nutzt sie nicht.
   Das Repo nennt das Ende je Muskel; wie lange es noch dauert, rechnet die App aus der Uhrzeit, auch ohne Netz.
   Kräftig heißt: noch mehr als ein Tag. */
let bodyMode = 'vol';
const BPARTS = [{ delt: 'shoulders', chest: 'chest', biceps: 'biceps', fore: 'forearms', abs: 'core', obl: 'core', quads: 'quads', calf: 'calves' }, { delt: 'rear', trap: 'back', lats: 'back', tri: 'triceps', fore: 'forearms', glutes: 'glutes', hams: 'hams', calf: 'calves' }];
const BMUS = { shoulders: [['side_delts', 'front_delts'], 'Schulter'], chest: [['chest'], 'Brust'], biceps: [['biceps'], 'Bizeps'], forearms: [['forearms'], 'Unterarme'], core: [['core'], 'Core'], quads: [['quads'], 'Quads'], calves: [['calves'], 'Waden'],
  rear: [['rear_delts'], 'Hintere Schulter'], back: [['back', 'upper_back', 'lower_back'], 'Rücken'], triceps: [['triceps'], 'Trizeps'], glutes: [['glutes'], 'Glutes'], hams: [['hamstrings'], 'Hamstrings'] };
/* Vorn und hinten nebeneinander: cls(Fläche) nennt die Farbklasse, say(Fläche) die Zeile darunter. */
function bodyFigs(cls, say, aria) {
  const info = h('div', { class: 'bm-info small muted', 'aria-live': 'polite' }, 'Muskel antippen');
  const fig = (vi) => { const c = bodyCanvas(vi), put = (pick) => c.tint.replaceChildren(...Object.entries(BPARTS[vi]).flatMap(([n, k]) => { const l = cls(k); return (l || k === pick) ? c.shape(n, -1, (l || 'l0') + (k === pick ? ' pick' : '')) : []; }));
    c.el.append(svg('g', {}, Object.entries(BPARTS[vi]).flatMap(([n, k]) => BSHAPE[c.view][n].map(d => svg('path', { d, class: 'bhit', 'data-m': k, role: 'button', 'aria-label': aria(k) })))));
    c.el.addEventListener('click', (ev) => { const k = ev.target.dataset && ev.target.dataset.m; if (!k) return; figs.forEach(f => f.put(k)); info.replaceChildren(...say(k)); });
    put(''); return { put, el: h('div', { class: 'bm-fig' }, c.el, h('div', { class: 'small muted center' }, vi ? 'hinten' : 'vorn')) }; };
  const figs = [fig(0), fig(1)];
  return { row: h('div', { class: 'bm-row' }, figs.map(f => f.el)), info };
}
function bodyVol(doc, targets) {
  const vol = doc.vol || {}, tg = (k) => targets.find(t => t.k === k) || {}, v = (...ks) => ks.reduce((a, k) => a + (vol[k] || 0), 0);
  const lvl = (val, lo) => { const ref = lo || 8; return val <= 0 ? '' : val >= ref ? 'l3' : val >= ref / 2 ? 'l2' : 'l1'; };
  const R = {}; for (const [k, [ks, label]] of Object.entries(BMUS)) R[k] = [k === 'shoulders' ? v('side_delts') : k === 'back' ? v('back', 'upper_back') : v(ks[0]), tg(ks[0]).lo, k === 'shoulders' ? 'Side Delts' : k === 'rear' ? 'Rear Delts' : label];
  const f = bodyFigs(k => lvl(R[k][0], R[k][1]), k => [h('strong', {}, R[k][2]), ' ' + deNum(R[k][0]) + ' Sätze' + (R[k][1] ? ' · Ziel ab ' + R[k][1] : '')], k => R[k][2] + ' ' + deNum(R[k][0]) + ' Sätze');
  return [f.row, h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'bmk l1' }), 'wenig'), h('span', {}, h('i', { class: 'bmk l2' }), 'halb'), h('span', {}, h('i', { class: 'bmk l3' }), 'im Ziel')), f.info];
}
function recOf(k, now) {            // Stand einer Fläche: die Muskelgruppe, die am längsten braucht
  const r = (appdata && appdata.rec) || {}, ks = BMUS[k][0], best = ks.map(x => (r.m || {})[x]).filter(x => x && Date.parse(x.z) > now).sort((a, b) => Date.parse(b.z) - Date.parse(a.z))[0] || null;
  const sk = ks.find(x => (r.short || {})[x]);
  return { m: best, left: best ? (Date.parse(best.z) - now) / 3600000 : 0, short: sk ? r.short[sk] : null };
}
function freshAt(z) {               // grob, denn genauer ist die Schätzung nicht: „heute Abend“, „Mo früh“
  const d = new Date(z), hr = d.getHours(); if (hr >= 22) { d.setDate(d.getDate() + 1); d.setHours(6); }
  const iso = d.toLocaleDateString('sv-SE'), h2 = d.getHours(), n = dayDiff(today(), iso), part = h2 < 11 ? 'früh' : h2 < 14 ? 'Mittag' : h2 < 18 ? 'Nachmittag' : 'Abend';
  return (n <= 0 ? 'heute' : n === 1 ? 'morgen' : weekday(iso)) + ' ' + part;
}
function bodyRec() {
  const now = Date.now(), S = {}; for (const k of Object.keys(BMUS)) S[k] = recOf(k, now);
  const cls = (k) => S[k].m ? (S[k].left > 24 ? 'r2' : 'r1') : S[k].short ? 'rs' : 'r0', any = Object.values(S).some(x => x.short);
  const word = (k) => S[k].m ? 'erholt sich, frisch etwa ' + freshAt(S[k].m.z) : S[k].short ? 'kam zu kurz' : 'frisch';
  const f = bodyFigs(cls, k => { const { m, short } = S[k], src = m ? m.src.map(([sp, ti, d]) => (ti || (SPORT[sp] || ['', 'Einheit'])[1]) + ' ' + weekday(d)).join(', ') : '';
    return [h('strong', {}, BMUS[k][1]), ' ' + word(k) + (src ? ' · ' + src : ''), short ? h('div', {}, (m ? 'Kam zu kurz: ' : '') + short.map(([w, v, g]) => w.replace('KW', 'KW ') + ' ' + deNum(v) + ' von ' + deNum(g)).join(' · ') + ' Sätze') : null].filter(Boolean); }, k => BMUS[k][1] + ' ' + word(k));
  return [f.row, h('div', { class: 'legend' }, h('span', {}, h('i', { class: 'bmk r2' }), 'über 1 Tag'), h('span', {}, h('i', { class: 'bmk r1' }), 'unter 1 Tag'), h('span', {}, h('i', { class: 'bmk r0' }), 'frisch'), any ? h('span', {}, h('i', { class: 'bmk rs' }), 'kam zu kurz') : null), f.info];
}
function recInfo() {
  sheet('Erholung', h('p', {}, 'Eine grobe Schätzung aus deinen letzten Einheiten. Sie ändert nichts an deinem Plan; wie du dich fühlst, zählt mehr.'),
    h('p', {}, 'Orange heißt: Der Muskel erholt sich noch. Kräftiges Orange dauert länger als einen Tag.'),
    h('p', {}, 'Je mehr Sätze ein Muskel hatte und je näher sie am Limit waren, desto länger braucht er. Vier harte Sätze sind etwa 48 Stunden, mehr als drei Tage werden es nie. Nebenmuskeln zählen halb.'),
    h('p', {}, 'Läufe und Radfahrten zählen für Waden, Oberschenkel und Gesäß mit, je nach Dauer und Puls.'),
    h('p', {}, '„Kam zu kurz“ heißt: zwei Wochen nacheinander weniger als die Hälfte der geplanten Sätze. Wochen mit Urlaub, Krankheit oder wenig Zeit zählen nicht.'));
}
function bodyCard(doc, targets) {
  return h('div', { class: 'bodycard' }, redrawable(draw => { const has = !!(appdata && appdata.rec), rec = has && bodyMode === 'rec';
    return [h('div', { class: 'row spread bm-head' }, h('div', { class: 'kicker' }, rec ? 'Erholung · geschätzt' : 'Körperkarte · ' + (doc.id || '').replace(/^\d{4}-KW/, 'KW ')), rec ? iconBtn('info', 'Erholung: Erklärung', recInfo, 'bare sm') : null),
      has ? h('div', { class: 'seg' }, [['vol', 'Sätze'], ['rec', 'Erholung']].map(([k, l]) => h('button', { class: 'segb' + ((rec ? 'rec' : 'vol') === k ? ' on' : ''), 'aria-pressed': (rec ? 'rec' : 'vol') === k ? 'true' : 'false', onclick: () => { bodyMode = k; draw(); } }, l))) : null,
      rec ? bodyRec() : bodyVol(doc, targets)]; }));
}

/* Verfügbarkeit je Tag: Repo (Wochenplan, Entwurfsbuch) plus der eigene Entwurf. full · short · one · none */
const AVAIL = { full: ['', 'frei'], short: ['clock', 'kurz'], one: ['minus', '1 Einheit'], none: ['x', 'keine Zeit'] };
function availMap(w) {
  const book = ((appdata && appdata.drafts && appdata.drafts[w.id]) || {}).avail || {}, loc = draftOf(w.id).avail, out = [];
  for (let i = 0; i < 7; i++) { const iso = addDays(w.from, i), rp = ((w.days || []).find(x => x.d === iso) || {}).avail; out.push((loc ? loc[iso] : book[iso]) || (rp && rp !== 'full' ? rp : 'full')); }
  return out;
}

// ---------- Zurück-Taste (Android) ----------
/* Der Verlauf des Browsers bekommt so viele Einträge, wie die App Ebenen tief ist. Angelegt werden sie beim Tippen
   (Chrome überspringt Einträge, die ohne Berührung entstehen). Zurück schließt erst das Blatt, geht dann eine Ebene
   zurück; auf der Startseite verlässt es die App. */
let hDepth = (history.state && history.state.chad) || 0, hSkip = 0;
function navDepth() {
  const sh = document.getElementById('sheet'), d = sh && !sh.hidden ? 1 : 0;
  if (!cfg || view === 'connect') return d;
  if (view === 'home') return d + (homeOff || (homeDay && homeDay !== today()) ? 1 : 0);
  if (view === 'exercises') return d + 1 + ({ ins: 1, all: 1, strength: 1, sport: 1, well: 1, group: 2, times: 2, goals: 1, medals: 1, goal: 2, gear: 1, gearitem: 2 }[prog.lvl] || 0);
  if (view === 'calendar') return d + 1 + (monKey || calSport ? 1 : 0);
  if (view === 'day') return d + (dayFrom === 'calendar' ? 2 : 1);
  if (view === 'exercise') return d + 4;
  if (view === 'finish') return d + 3 + ((fin || (active && active.finish) || {}).step || 0);
  if (view === 'session' || view === 'done' || view === 'push') return d + 2;
  return d + 1;
}
function trimHistory() { const want = navDepth(); if (want < hDepth) { const n = hDepth - want; hDepth = want; hSkip++; history.go(-n); } return want; }
function syncHistory() {
  const want = trimHistory();
  try { while (hDepth < want) history.pushState({ chad: ++hDepth }, ''); } catch (e) { /* ohne Verlauf bleibt es beim Schließen */ }
}
function goBack() {
  const sh = document.getElementById('sheet'); if (sh && !sh.hidden) { closeSheet(); return true; }
  const b = document.querySelector('#app [aria-label="Zurück"], #app [aria-label="Zur Übersicht"]');
  if (b && !b.disabled) { b.click(); return true; }
  if (view === 'year') { closeYear(); return true; }
  if (view === 'cheer') { cheer = null; homeOff = 0; homeDay = null; show('home'); return true; }
  if (view === 'session') { leaveSession(); return true; }
  if (view === 'home') { if (homeOff || (homeDay && homeDay !== today())) { homeOff = 0; homeDay = null; render(); return true; } return false; }
  if (view === 'connect') return false;
  show('home'); return true;
}
window.addEventListener('popstate', () => {
  if (hSkip) { hSkip--; return; }
  hDepth = Math.max(0, hDepth - 1);
  if (!goBack()) toast('Nochmal zurück schließt die App');
  syncHistory();
});
document.addEventListener('keydown', (ev) => {        // Tastatur am PC: Pfeile blättern Woche, Monat, Tag und Rückblick, Esc schließt oder geht zurück
  if (ev.defaultPrevented || ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey || document.getElementById('stage')) return;
  const sh = !document.getElementById('sheet').hidden, typing = /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target || {}).tagName);
  if (ev.key === 'Escape' && isPc()) { if (sh) closeSheet(); else if (!typing && navDepth()) goBack(); setTimeout(syncHistory, 0); return; }
  const dir = ev.key === 'ArrowLeft' ? 0 : ev.key === 'ArrowRight' ? 1 : -1; if (dir < 0 || sh || typing || view === 'session') return;
  const two = [...document.querySelectorAll('#app .monsw')], b = view === 'year' ? null : monKey || calSport ? two.find(x => x.querySelector('.ic') === (dir ? x.lastElementChild : x.firstElementChild)) : document.querySelector('#app [aria-label="' + ({ home: ['Vorige Woche', 'Nächste Woche'], calendar: ['Monat zurück', 'Monat vor'], day: ['Tag zurück', 'Tag vor'] }[view] || [])[dir] + '"]');
  if (view === 'year') yearGo(dir ? 1 : -1); else if (b && !b.disabled) b.click(); else return;
  ev.preventDefault();
});
document.addEventListener('click', () => setTimeout(syncHistory, 0));
document.addEventListener('touchend', () => setTimeout(syncHistory, 0), { passive: true });

// ---------- Jahresrückblick: ein Thema je Seite, die Zahlen rechnet scripts/year_review.py ----------
/* Tippen oder wischen blättert, links zurück. Auf der Startseite steht er vom 15. Dezember bis Ende Januar, bis er
   einmal offen war (nach dem 1. Januar noch einmal in der fertigen Fassung); danach unter Fortschritt. */
let yrI = 0, yrFrom = 'home', yrDir = '';
const MON1 = 'JFMAMJJASOND'.split(''), WDAY = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
function yearDoc() { const y = appdata && appdata.year; return y && y.kraft ? y : null; }
function big(x) { return Math.round(x).toLocaleString('de-DE'); }
function yearKey(y) { return y.y + (y.final ? ' fertig' : ''); }
function openYear(from) { const y = yearDoc(); if (!y) return; yrFrom = from; yrI = 0; yrDir = ''; opts.yearSeen = yearKey(y); store.set(LS.opts, opts); show('year', 'year'); }
function closeYear() { yrDir = ''; if (yrFrom === 'exercises') prog.lvl = 'hub'; show(yrFrom, 'year'); }
function yearCan(d) { const n = yearPages(yearDoc()).length; return d > 0 ? yrI < n - 1 : yrI > 0; }
function yearGo(d) { if (!yearCan(d)) { if (d > 0) closeYear(); return; } yrI += d; yrDir = d > 0 ? 'l' : 'r'; render(); window.scrollTo(0, 0); }
function yearHomeTile() {
  const y = yearDoc(), td = today(); if (!y || opts.yearSeen === yearKey(y) || td < y.y + '-12-15' || td > (y.y + 1) + '-01-31') return null;
  return h('button', { class: 'yrtile', 'data-vt': 'year', 'aria-label': 'Jahresrückblick ' + y.y + ' ansehen', onclick: () => openYear('home') }, yearDots(y, true),
    h('div', { class: 'yr-tt' }, h('div', { class: 'kicker' }, 'Rückblick'), h('div', { class: 'big' }, 'Dein ' + y.y)), h('span', { class: 'go' }, icon('right')));
}
function yearHubTile() {
  const y = yearDoc(); if (!y) return null;
  return [h('button', { class: 'ptile', 'data-vt': 'year', 'aria-label': 'Jahresrückblick ' + y.y + ' ansehen', onclick: () => openYear('exercises') },
    h('span', { class: 'badge-ic' }, icon('star')), h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, 'Dein ' + y.y), h('div', { class: 'pt-v' }, String(y.act), h('span', { class: 'tc-u' }, 'aktive Tage'))), miniBars(y.kraft.mon), icon('right', 'faint'))];
}
function yearDots(y, mini) {        // jeder Tag ein Punkt, jeder Monat eine Zeile; Kraft und Ausdauer am selben Tag teilen sich den Punkt
  const S = 10, R = 3.6, X0 = mini ? 0 : 14, kids = [], days = (appdata && appdata.days) || {};
  for (let m = 0; m < 12; m++) {
    if (!mini) kids.push(svg('text', { x: 4, y: m * S + 8.2, class: 'yd-m' }, MON1[m]));
    const n = new Date(y.y, m + 1, 0).getDate();
    for (let d = 1; d <= n; d++) {
      const iso = y.y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'), sp = [...new Set((iso <= y.asof ? days[iso] || [] : []).map(x => SPORT[x.s] ? x.s : 'other'))].sort((a, b) => ['strength', 'run', 'ride', 'other'].indexOf(a) - ['strength', 'run', 'ride', 'other'].indexOf(b));
      const cx = X0 + (d - 1) * S + 5, cy = m * S + 5, st = mini ? null : 'animation-delay:' + (m * 45 + d * 6) + 'ms';
      if (sp.length > 1) kids.push(svg('path', { d: 'M' + cx + ' ' + (cy - R) + 'a' + R + ' ' + R + ' 0 0 0 0 ' + 2 * R + 'z', class: 'yd ' + sp[0], style: st }), svg('path', { d: 'M' + cx + ' ' + (cy - R) + 'a' + R + ' ' + R + ' 0 0 1 0 ' + 2 * R + 'z', class: 'yd ' + sp[1], style: st }));
      else kids.push(svg('circle', { cx, cy, r: sp.length ? R : 1.5, class: 'yd ' + (sp[0] || 'off'), style: sp.length ? st : null }));
    }
  }
  return svg('svg', { viewBox: '0 0 ' + (X0 + 310) + ' 120', class: 'yrdots' + (mini ? ' mini' : ''), 'aria-hidden': 'true' }, kids);
}
function yearBars(cap, vals, labels, cls, from) {      // Säulen je Monat oder Wochentag, die höchste hervorgehoben; nicht erfasste Monate bleiben leer
  const top = Math.max(...vals, 1e-9), hi = vals.indexOf(Math.max(...vals));
  return [h('div', { class: 'kicker yr-cap' }, cap), h('div', { class: 'yrbars ' + (cls || '') }, vals.map((v, i) => { const bar = h('i', { class: i === hi ? 'hi' : '' }); bar.style.height = (from && i + 1 < from ? 0 : Math.max(3, v / top * 100)).toFixed(1) + '%'; bar.style.animationDelay = i * 35 + 'ms';
    return h('div', { class: 'yb' }, h('span', { class: 'yb-v' }, i === hi ? big(v) : ''), h('div', { class: 'yb-t' }, bar), h('span', { class: 'yb-l' }, labels[i])); }))];
}
function yearHead(ic, cls, num, unit, sub) {
  const el = h('span', { class: 'yr-num' + (num.length > 6 ? ' long' : ''), 'aria-label': num + ' ' + unit }, num);
  const m = /^([\d.]+)$/.exec(num), end = m ? Number(num.replace(/\./g, '')) : null;
  if (end > 30 && motionOn()) { const t0 = performance.now(), f = (t) => { if (!el.isConnected && t - t0 > 60) return; const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? big(end * e) : num; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  return [h('span', { class: 'badge-ic yr-ic ' + cls }, icon(ic)), h('div', { class: 'yr-big' }, el, unit ? h('span', { class: 'yr-u' }, unit) : null), sub ? h('p', { class: 'yr-sub' }, sub) : null];
}
function yearFacts(...xs) { return h('div', { class: 'yr-facts' }, xs.filter(Boolean).map(([v, l]) => h('div', {}, h('strong', {}, v), h('span', {}, l)))); }
function dayMonth(iso) { return new Date(iso + 'T12:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'long' }); }
function monthName(m) { return new Date(2026, m - 1, 15).toLocaleDateString('de-DE', { month: 'long' }); }
function yearPages(y) {
  if (!y) return [];
  const k = y.kraft, out = [], note = (t) => h('p', { class: 'yr-note' }, t);
  out.push(() => [h('div', { class: 'kicker' }, 'Dein Jahr'), h('div', { class: 'yr-title' }, String(y.y)), yearDots(y),
    h('div', { class: 'yr-legend' }, [['strength', 'Kraft'], ['run', 'Lauf'], ['ride', 'Rad']].map(([c, l]) => h('span', {}, h('i', { class: c }), l))),
    h('p', { class: 'yr-sub' }, h('strong', {}, y.act), ' aktive Tage'), y.final ? null : note('Stand ' + dayMonth(y.asof) + ', wächst bis Silvester mit')]);
  out.push(() => [yearHead('dumbbell', '', big(k.t), 't', 'hast du mindestens bewegt'), yearBars('Krafttage je Monat', k.mon, MON1, 'strength'),
    yearFacts([big(k.n), 'Krafttage'], [big(k.sets), 'Sätze'], [big(k.reps), 'Wdh.'])]);
  if ((y.lifts || []).length) out.push(() => [h('span', { class: 'badge-ic yr-ic' }, icon('up')), h('h1', { class: 'yr-h' }, 'Stärker geworden'),
    h('div', { class: 'yr-lifts' }, y.lifts.map((x, i) => { const a = h('i', { class: 'a' }), b = h('i', { class: 'b' }), t = Math.max(...y.lifts.map(l => l.w[1] / l.w[0])); a.style.width = (100 / t).toFixed(1) + '%'; b.style.width = ((x.w[1] / x.w[0]) / t * 100).toFixed(1) + '%'; b.style.animationDelay = 120 + i * 110 + 'ms';
      return h('div', { class: 'yr-lift' }, h('div', { class: 'row spread' }, h('span', { class: 'grow' }, x.n), h('span', { class: 'nowrap' }, h('span', { class: 'muted' }, deNum(x.w[0]) + ' → '), h('strong', {}, deNum(x.w[1])), h('span', { class: 'small muted' }, ' kg'))), h('div', { class: 'yl-bar' }, b, a)); })),
    note('Schwerstes Gewicht mit mindestens ' + y.lifts[0].r + ' Wdh.: Jahresanfang gegen Bestwert')]);
  if (y.ride) out.push(() => [yearHead('bike', 'ride', big(y.ride.km), 'km', y.ride.like ? 'Hamburg – ' + y.ride.like[0] + (y.ride.like[1] === 2 ? ' und zurück' : '') + ', Luftlinie' : null), yearBars('Kilometer je Monat', y.ride.mon, MON1, 'ride', y.ride.from),
    yearFacts([big(y.ride.n), 'Fahrten'], [big(y.ride.min / 60), 'Stunden'], [big(y.ride.long[0]) + ' km', 'am ' + dayMonth(y.ride.long[1])]), y.ride.from > 1 ? note('Aufgezeichnet seit ' + monthName(y.ride.from)) : null]);
  if (y.run) out.push(() => [yearHead('run', 'run', big(y.run.km), 'km', y.run.q4 >= y.run.n * 0.55 ? y.run.q4 + ' von ' + y.run.n + ' Läufen seit Oktober' : null), yearBars('Kilometer je Monat', y.run.mon, MON1, 'run', y.run.from),
    yearFacts([big(y.run.n), 'Läufe'], [big(y.run.min / 60), 'Stunden'], [deNum(y.run.long[0]) + ' km', 'am ' + dayMonth(y.run.long[1])]), y.run.from > 1 ? note('Aufgezeichnet seit ' + monthName(y.run.from)) : null]);
  out.push(() => { const top = Math.max(...y.weeks.per.map(w => w[1]), 1);
    return [yearHead('flame', '', y.weeks.ok + ' von ' + y.weeks.n, '', 'verfügbaren Wochen mit 3 oder mehr Krafteinheiten'),
      h('div', { class: 'yr-weeks', 'aria-hidden': 'true' }, y.weeks.per.map(([kw, n, free], i) => { const col = h('span', { class: free ? 'free' : n >= 3 ? 'ok' : '' }); for (let j = 0; j < top; j++) col.append(h('i', { class: j < n ? 'on' : '' })); col.style.animationDelay = i * 12 + 'ms'; return col; })),
      yearFacts([y.weeks.best, 'Wochen am Stück']), note('Eine Spalte je Woche. Grau: Urlaub, Krankheit oder geplante Pause')]; });
  out.push(() => { const wi = y.wd.indexOf(Math.max(...y.wd));
    return [h('span', { class: 'badge-ic yr-ic' }, icon('heart')), h('h1', { class: 'yr-h' }, WDAY[wi] + ' ist dein Tag'), yearBars('Aktive Tage', y.wd, ['M', 'D', 'M', 'D', 'F', 'S', 'S'], 'strength'),
      h('div', { class: 'kicker sep' }, 'Am häufigsten'), h('div', { class: 'yr-top' }, k.top.map(([n, t], i) => h('div', { class: 'row' }, h('span', { class: 'yr-rank' }, String(i + 1)), h('span', { class: 'grow' }, n), h('span', { class: 'nowrap' }, h('strong', {}, String(t)), h('span', { class: 'small muted' }, ' Tage')))))]; });
  const g = goalsDoc(); if (g && g.year === y.y + 1) out.push(() => [h('div', { class: 'kicker' }, 'Als Nächstes'), h('div', { class: 'yr-title' }, String(g.year)),
    h('div', { class: 'yr-goals' }, g.paths.filter(p => !p.ph && p.typ !== 'kraft_serie').slice(0, 5).map(p => { const m = p.ms.filter(x => !x.st).pop(), l = m && m.l !== p.t && !/\d/.test(p.t) ? m.l : ''; return h('div', { class: 'row' }, h('span', { class: 'badge-ic sm ' + (p.sport === 'strength' ? '' : p.sport) }, icon(p.icon)), h('span', { class: 'grow' }, p.t), h('strong', { class: 'nowrap' }, l)); })),
    h('button', { class: 'primary', 'aria-label': 'Ziele ansehen', onclick: () => { view = 'exercises'; openGoals(); } }, icon('target'), 'Zu den Zielen')]);
  return out;
}
function viewYear() {
  const pages = yearPages(yearDoc()), n = pages.length; yrI = Math.max(0, Math.min(n - 1, yrI));
  const dir = yrDir; yrDir = '';
  const body = h('div', { class: 'swipebox yrbody' + (dir && motionOn() ? ' slide-' + dir : '') }, pages[yrI]());
  if (yrI === n - 1 && dir === 'l' && motionOn()) setTimeout(() => { if (view === 'year') confetti(50); }, 150);
  return h('div', { class: 'page yrpage', onclick: (ev) => { if (!ev.target.closest('button')) yearGo(ev.clientX < window.innerWidth * 0.3 ? -1 : 1); } },
    h('div', { class: 'yr-prog', 'aria-hidden': 'true' }, pages.map((_, i) => h('i', { class: i <= yrI ? 'on' : '' }))),
    h('div', { class: 'row spread' }, h('span', { class: 'small muted' }, (yrI + 1) + ' / ' + n), iconBtn('x', 'Rückblick schließen', closeYear, 'bare')), body,
    h('div', { class: 'yr-nav' }, yrI ? iconBtn('left', 'Vorige Seite', () => yearGo(-1), 'bare') : h('span', { class: 'ib bare ghost' }), yrI < n - 1 ? iconBtn('right', 'Weiter', () => yearGo(1), 'accent') : iconBtn('check', 'Fertig', closeYear, 'accent')));
}

// ---------- Ausrüstung: Schuhe, Rotation, Verschleiß am Rad ----------
/* Stammdaten, Grenzwerte und Wartungen stehen im Repo (data/gear.json, data/gear_log.csv, in data/app.json als „gear“).
   Gerechnet wird hier nach denselben Regeln wie in scripts/gear.py; Änderungen gehen nach inbox/app/gear/ und gelten
   auf dem Gerät sofort, bis das Repo sie als übernommen meldet („seen“). */
const EST_KMH = 27;                // Fahrt ohne Distanz (Rolle): Schätzung wie in scripts/gear.py
const CONDS = [['dry', 'sun', 'Trocken'], ['wet', 'drop', 'Nass'], ['indoor', 'home', 'Rolle']];
const GEAR_COLORS = { blue: ['#2f74e0', '#a9ccff', 'Blau'], brown: ['#6e4b35', '#c39a77', 'Braun'], silver: ['#aab4be', '#e6ebef', 'Silber'], white: ['#eef1f3', '#ffffff', 'Weiß'],
  atlantic: ['#2b5672', '#8fb9d3', 'Blaugrün'], champagne: ['#cbb594', '#efe2cb', 'Champagner'], black: ['#454e57', '#c2ccd5', 'Schwarz'], green: ['#2f8f6b', '#a5e3cb', 'Grün'], red: ['#d9483f', '#ffb3ac', 'Rot'] };
const GEAR_ART = {                 // gezeichnete Typen mit Material und Schatten, keine Markenzeichen: c Farbe, l helle Farbe, k eindeutige Kennung für Verläufe
  road: (c, l, k) => { const U = 'M27 108C20 96 20 84 23 71c1-6-3-10-1-15 3-5 11-2 17 4 10 9 24 10 36 3 8-5 12-12 18-17 4-4 10-3 13 1 10 13 31 24 55 30 27 7 56 6 65 29l-14 6z';
    return `<defs><linearGradient id="${k}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>
<linearGradient id="${k}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#edf1f5"/><stop offset="1" stop-color="#aeb9c5"/></linearGradient>
<pattern id="${k}p" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><circle cx="1.2" cy="1.2" r=".8" fill="#000" fill-opacity=".26"/><circle cx="3.2" cy="3.2" r=".6" fill="#fff" fill-opacity=".15"/></pattern>
<clipPath id="${k}c"><path d="${U}"/></clipPath></defs>
<ellipse cx="122" cy="135" rx="104" ry="3.6" fill="#000" fill-opacity=".5"/>
<path d="M33 58c10-14 38-18 62-13L78 66 44 70z" fill="#0e1319"/><path d="M35 57c13-10 34-14 56-11" fill="none" stroke="${c}" stroke-opacity=".75" stroke-width="3.2"/>
<path d="M80 60c2-12 9-26 18-29 8-2 12 4 11 12l11 20-20 10z" fill="${c}"/><path d="M80 60c2-12 9-26 18-29 8-2 12 4 11 12l11 20-20 10z" fill="#000" fill-opacity=".28"/><path d="M87 49c3-7 7-13 12-14" stroke="${l}" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="${U}" fill="${c}"/><g clip-path="url(#${k}c)"><path d="M16 40h214v80H16z" fill="url(#${k}p)"/>
<path d="M16 50h22c2 22 10 40 30 60H16z" fill="#000" fill-opacity=".28"/><path d="M39 60c3 20 11 34 29 48" fill="none" stroke="${l}" stroke-opacity=".6" stroke-width="1.1" stroke-dasharray="2.6 1.8"/>
<path d="M184 82c12 5 17 14 18 28h30V80z" fill="#000" fill-opacity=".2"/><path d="M184 83c11 5 16 13 17 25" fill="none" stroke="${l}" stroke-opacity=".5" stroke-width="1.1" stroke-dasharray="2.6 1.8"/>

<path d="M66 72c4 14 14 26 28 34M86 78c6 11 15 20 28 27M108 90c6 7 14 12 24 16" fill="none" stroke="${l}" stroke-opacity=".32" stroke-width="3" stroke-linecap="round"/>
<path d="M16 40h214v80H16z" fill="url(#${k}u)"/><path d="M165 79c22 4 42 7 51 18" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3" stroke-linecap="round"/></g>
<path d="M23 57c3-4 10-1 16 5 10 9 24 10 36 3 8-5 12-12 18-17" fill="none" stroke="${l}" stroke-opacity=".8" stroke-width="2.4" stroke-linecap="round"/>
<path d="M108.7 48L110.4 49.8L112.2 51.6L114.2 53.4L116.4 55.1L118.6 56.9L121 58.5L123.6 60.2L126.2 61.8L129 63.3L131.8 64.8L134.8 66.2L137.8 67.6L141 68.9L144.2 70.2L147.5 71.4L150.9 72.5L154.3 73.6L157.8 74.6" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M108.7 48L110.4 49.8L112.2 51.6L114.2 53.4L116.4 55.1L118.6 56.9L121 58.5L123.6 60.2L126.2 61.8L129 63.3L131.8 64.8L134.8 66.2L137.8 67.6L141 68.9L144.2 70.2L147.5 71.4L150.9 72.5L154.3 73.6L157.8 74.6" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="6" stroke-linecap="round"/><path d="M103 52.9L105 55L107.1 57.1L109.3 59.1L111.7 61L114.2 62.9L116.9 64.8L119.6 66.5L122.4 68.3L125.4 69.9L128.5 71.5L131.6 73L134.8 74.5L138.2 75.9L141.6 77.2L145 78.5L148.6 79.7L152.2 80.8L155.8 81.8" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="8" stroke-linecap="round"/><path d="M99.6 55.8L101.8 58.1L104 60.4L106.4 62.5L108.9 64.6L111.6 66.6L114.3 68.5L117.2 70.4L120.2 72.1L123.3 73.9L126.4 75.5L129.7 77.1L133 78.6L136.5 80.1L140 81.4L143.6 82.7L147.2 84L150.9 85.1L154.6 86.2" fill="none" stroke="${l}" stroke-opacity=".6" stroke-width="1"/><circle cx="104.6" cy="55.3" r="1.7" fill="#0c1218"/><circle cx="111.4" cy="61.4" r="1.7" fill="#0c1218"/><circle cx="119.3" cy="67" r="1.7" fill="#0c1218"/><circle cx="128.2" cy="71.9" r="1.7" fill="#0c1218"/><circle cx="138" cy="76.4" r="1.7" fill="#0c1218"/><circle cx="148.4" cy="80.2" r="1.7" fill="#0c1218"/><g fill="none" stroke-linecap="round"><path d="M113.8 49.6L115.5 54.5M119.9 54.7L122.5 59.5M127.2 59.4L130.7 64.2M135.6 63.8L139.7 68.4M144.8 67.7L149.5 72.1" stroke="#b9c6d3" stroke-width="2.6"/><path d="M104.6 55.3Q109.9 51.4 113.6 49.1M111.4 61.4Q116.1 56.9 119.6 54.2M119.3 67Q123.6 61.9 126.8 59M128.2 71.9Q132 66.6 135.1 63.4M138 76.4Q141.4 70.7 144.2 67.3M148.4 80.2Q151.5 74.3 154.1 70.7" stroke="#05080c" stroke-opacity=".55" stroke-width="5"/><path d="M104.6 55.3Q109.9 51.4 113.6 49.1M111.4 61.4Q116.1 56.9 119.6 54.2M119.3 67Q123.6 61.9 126.8 59M128.2 71.9Q132 66.6 135.1 63.4M138 76.4Q141.4 70.7 144.2 67.3M148.4 80.2Q151.5 74.3 154.1 70.7" stroke="#f7fafc" stroke-width="3.4"/><path d="M110.8 45C115.8 37 127.8 39 128.8 46C125.8 51 116.8 50 110.8 45C106.8 36 95.8 35 93.8 41C96.8 47 104.8 48 110.8 45M110.8 45C115.8 49 119.8 54 125.8 56M110.8 45C107.8 49 104.8 52 99.8 53" stroke="#05080c" stroke-opacity=".5" stroke-width="4"/><path d="M110.8 45C115.8 37 127.8 39 128.8 46C125.8 51 116.8 50 110.8 45C106.8 36 95.8 35 93.8 41C96.8 47 104.8 48 110.8 45M110.8 45C115.8 49 119.8 54 125.8 56M110.8 45C107.8 49 104.8 52 99.8 53" stroke="#f7fafc" stroke-width="2.4" stroke-linejoin="round"/><path d="M109.2 44L112.6 46" stroke="#f7fafc" stroke-width="4.6"/></g>
<path d="M18 97c-6 9-8 23-2 30 3 3 7 4 12 4h140c28 0 47-7 58-19 5-6 2-11-5-11-32 5-64 6-96 3-36-3-70-12-107-7z" fill="url(#${k}m)"/>
<path d="M19 98c36-4 70 4 106 8 32 3 64 2 96-3" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M14 116c36-8 72 5 110 2 38-3 68-1 101-9" fill="none" stroke="${c}" stroke-opacity=".55" stroke-width="2"/><path d="M20 107c22-4 42 0 62 4M150 113c22 1 42 0 62-5" fill="none" stroke="#9aa7b4" stroke-width="1.3" stroke-linecap="round"/>
<path d="M15 125c3 5 8 6 13 6h36l4-5H27c-5 0-9 0-12-1zM72 131h40l4-5H76zM120 131h30l5-5h-31zM159 131h9c28 0 47-7 58-19l-3-1c-14 10-34 15-59 15z" fill="#26303a"/>`; },
  trail: (c, l, k) => { const U = 'M29 104C21 92 21 80 24 67c1-6-1-10 0-15 3-5 10-3 16 3 10 9 24 10 36 3 8-5 12-12 18-17 4-4 10-3 13 1 10 13 31 25 55 31 27 7 54 7 63 30l-14 6z';
    return `<defs><linearGradient id="${k}u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".48" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
<linearGradient id="${k}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient>
<pattern id="${k}p" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h4.6M0 0v4.6" stroke="#000" stroke-opacity=".3" stroke-width="1"/><path d="M0 1.1h4.6" stroke="#fff" stroke-opacity=".1" stroke-width=".7"/></pattern>
<clipPath id="${k}c"><path d="${U}"/></clipPath></defs>
<ellipse cx="120" cy="141" rx="98" ry="3.6" fill="#000" fill-opacity=".5"/>
<path d="M34 54c10-15 38-19 62-13L79 62 45 66z" fill="#130d09"/><path d="M36 53c13-11 34-15 56-12" fill="none" stroke="${c}" stroke-width="3.4"/>
<path d="M25 56c-6-6-9-13-6-18 3-3 7-1 8 3l3 11" fill="none" stroke="${l}" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M81 56c2-13 9-27 18-30 8-2 12 4 11 12l11 21-20 10z" fill="${c}"/><path d="M81 56c2-13 9-27 18-30 8-2 12 4 11 12l11 21-20 10z" fill="#000" fill-opacity=".32"/>
<path d="${U}" fill="${c}"/><g clip-path="url(#${k}c)"><path d="M16 34h214v82H16z" fill="url(#${k}p)"/>
<path d="M16 46h24c2 22 10 40 30 60H16z" fill="#000" fill-opacity=".34"/><path d="M40 55c3 20 11 36 29 50" fill="none" stroke="${l}" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="2.6 1.8"/>
<path d="M176 76c7 7 8 16 6 30h50V70z" fill="#000" fill-opacity=".4"/><path d="M176 77c7 7 8 16 6 28" fill="none" stroke="${l}" stroke-opacity=".5" stroke-width="1.2"/>

<path d="M62 68l42 34M84 70l38 32" fill="none" stroke="${l}" stroke-opacity=".3" stroke-width="3.2" stroke-linecap="round"/>
<path d="M16 34h214v82H16z" fill="url(#${k}u)"/><path d="M186 80c12 2 22 5 28 12" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="3" stroke-linecap="round"/></g>
<path d="M25 53c3-4 10-2 16 4 10 9 24 10 36 3 8-5 12-12 18-17" fill="none" stroke="${l}" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round"/>
<path d="M109.7 44L111.4 45.8L113.3 47.7L115.2 49.5L117.4 51.3L119.7 53.1L122.1 54.8L124.6 56.5L127.2 58.2L130 59.8L132.9 61.4L135.8 62.9L138.9 64.3L142 65.7L145.2 67.1L148.5 68.3L151.9 69.5L155.3 70.6L158.8 71.6" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/><path d="M109.7 44L111.4 45.8L113.3 47.7L115.2 49.5L117.4 51.3L119.7 53.1L122.1 54.8L124.6 56.5L127.2 58.2L130 59.8L132.9 61.4L135.8 62.9L138.9 64.3L142 65.7L145.2 67.1L148.5 68.3L151.9 69.5L155.3 70.6L158.8 71.6" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="6" stroke-linecap="round"/><path d="M104 48.9L106 51L108.1 53.1L110.3 55.1L112.7 57.1L115.1 59.1L117.8 61L120.5 62.8L123.3 64.6L126.3 66.3L129.4 68L132.5 69.6L135.7 71.2L139.1 72.6L142.5 74L146 75.4L149.5 76.6L153.1 77.8L156.8 78.8" fill="none" stroke="#000" stroke-opacity=".34" stroke-width="8" stroke-linecap="round"/><path d="M100.6 51.8L102.7 54.1L104.9 56.3L107.3 58.5L109.8 60.6L112.4 62.7L115.2 64.7L118 66.6L121 68.5L124.1 70.3L127.3 72L130.5 73.7L133.9 75.3L137.3 76.8L140.8 78.2L144.4 79.6L148.1 80.9L151.8 82.1L155.6 83.2" fill="none" stroke="${l}" stroke-opacity=".6" stroke-width="1"/><circle cx="105.6" cy="51.3" r="1.7" fill="#120c08"/><circle cx="112.3" cy="57.5" r="1.7" fill="#120c08"/><circle cx="120.2" cy="63.2" r="1.7" fill="#120c08"/><circle cx="129.1" cy="68.5" r="1.7" fill="#120c08"/><circle cx="138.9" cy="73.1" r="1.7" fill="#120c08"/><circle cx="149.4" cy="77.1" r="1.7" fill="#120c08"/><g fill="none" stroke-linecap="round"><path d="M114.8 45.7L116.5 50.6M120.9 50.9L123.6 55.9M128.3 55.9L131.7 60.8M136.6 60.5L140.7 65.2M145.8 64.6L150.6 69" stroke="#7d5d44" stroke-width="2.6"/><path d="M105.6 51.3Q110.9 47.4 114.6 45.2M112.3 57.5Q117.1 53 120.6 50.4M120.2 63.2Q124.6 58.3 127.8 55.4M129.1 68.5Q133 63.2 136.1 60M138.9 73.1Q142.4 67.5 145.3 64.2M149.4 77.1Q152.5 71.3 155.1 67.7" stroke="#05080c" stroke-opacity=".55" stroke-width="5"/><path d="M105.6 51.3Q110.9 47.4 114.6 45.2M112.3 57.5Q117.1 53 120.6 50.4M120.2 63.2Q124.6 58.3 127.8 55.4M129.1 68.5Q133 63.2 136.1 60M138.9 73.1Q142.4 67.5 145.3 64.2M149.4 77.1Q152.5 71.3 155.1 67.7" stroke="${l}" stroke-width="3.4"/><path d="M111.8 41C116.8 33 128.8 35 129.8 42C126.8 47 117.8 46 111.8 41C107.8 32 96.8 31 94.8 37C97.8 43 105.8 44 111.8 41M111.8 41C116.8 45 120.8 50 126.8 52M111.8 41C108.8 45 105.8 48 100.8 49" stroke="#05080c" stroke-opacity=".5" stroke-width="4"/><path d="M111.8 41C116.8 33 128.8 35 129.8 42C126.8 47 117.8 46 111.8 41C107.8 32 96.8 31 94.8 37C97.8 43 105.8 44 111.8 41M111.8 41C116.8 45 120.8 50 126.8 52M111.8 41C108.8 45 105.8 48 100.8 49" stroke="${l}" stroke-width="2.4" stroke-linejoin="round"/><path d="M110.2 40L113.6 42" stroke="${l}" stroke-width="4.6"/></g>
<path d="M30 131l2 8h11l3-8zM51 132l2 7h11l3-7zM73 132l2 7h11l3-7zM95 132l2 7h11l3-7zM117 132l2 7h11l3-7zM139 132l2 7h11l3-7zM161 131l3 7 11-1 2-8zM183 128l5 6 10-4v-8zM203 119l6 5 8-7-3-6z" fill="#2a1e16"/>
<path d="M17 90C6 101 4 121 14 130c4 4 9 5 16 5h128c34 0 55-9 66-25 4-7 0-12-7-12-32 5-62 5-94 2-36-3-70-16-106-10z" fill="${l}"/><path d="M17 90C6 101 4 121 14 130c4 4 9 5 16 5h128c34 0 55-9 66-25 4-7 0-12-7-12-32 5-62 5-94 2-36-3-70-16-106-10z" fill="url(#${k}m)"/>
<path d="M18 91c36-5 70 7 105 11 32 3 62 3 94-2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/><path d="M10 115c36-11 68 6 106 4 40-2 70-2 106-13" fill="none" stroke="${c}" stroke-opacity=".6" stroke-width="2.2"/><path d="M18 103c22-5 42 0 64 5M146 111c24 1 44 0 66-5" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="1.5" stroke-linecap="round"/>
<path d="M12 126c4 8 10 9 18 9h128c34 0 55-9 66-25-16 13-36 18-66 18H31c-8 0-14 0-19-2z" fill="#35261c"/>`; },
  roadbike: (c, l, k) => {
    const W = (x, y) => { let s = ''; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, b = a + (i % 2 ? .5 : -.5), f = (n) => n.toFixed(1); s += `M${f(x + 4 * Math.cos(b))} ${f(y + 4 * Math.sin(b))}L${f(x + 35 * Math.cos(a))} ${f(y + 35 * Math.sin(a))}`; }
      return `<circle cx="${x}" cy="${y}" r="45" fill="none" stroke="#30363d" stroke-width="4.6"/><circle cx="${x}" cy="${y}" r="46.6" fill="none" stroke="#98a3ad" stroke-opacity=".9" stroke-width="1.3"/><circle cx="${x}" cy="${y}" r="38.8" fill="none" stroke="url(#${k}r)" stroke-width="8"/><circle cx="${x}" cy="${y}" r="42.7" fill="none" stroke="#8a949e" stroke-opacity=".55" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="34.8" fill="none" stroke="#97a1ab" stroke-opacity=".6" stroke-width=".7"/><path d="${s}" stroke="#aeb8c2" stroke-opacity=".6" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="10" fill="none" stroke="#aab4be" stroke-width="2.2" stroke-dasharray="3.4 1"/><circle cx="${x}" cy="${y}" r="3.6" fill="#444d56" stroke="#c9d1d8" stroke-width="1"/>`; };
    const T = (d, w, o) => `<path d="${d}" stroke="#05070a" stroke-width="${w + 1.6}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/><path d="${d}" stroke="${l}" stroke-opacity=".75" stroke-width="${(w * .26).toFixed(1)}" transform="translate(0 ${-(o || w * .24).toFixed(1)})"/>`;
    return `<defs><linearGradient id="${k}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#59636d"/><stop offset=".45" stop-color="#1d2227"/><stop offset="1" stop-color="#3f4851"/></linearGradient></defs>
<ellipse cx="121" cy="145.5" rx="104" ry="2.6" fill="#000" fill-opacity=".5"/>${W(52, 97)}${W(190, 97)}
<g fill="none" stroke-linecap="round" stroke-linejoin="round">${T('M52 97L92 58', 2.6)}${T('M52 97L107 107', 4)}
<path d="M88 44L80 15" stroke="#05070a" stroke-width="5.6"/><path d="M88 44L80 15" stroke="#454e57" stroke-width="4"/><path d="M87 42L79.5 15" stroke="#aab4be" stroke-opacity=".6" stroke-width=".9"/>
${T('M107 107L88 43', 5.4, .6)}${T('M89 46L161 31', 4.6)}${T('M107 107L164 43', 8)}
<path d="M161 26L166.5 46" stroke="#05070a" stroke-width="9"/><path d="M161 26L166.5 46" stroke="${c}" stroke-width="7.4"/><path d="M163 26.5L168 45" stroke="${l}" stroke-opacity=".7" stroke-width="1.5"/>
<path d="M167 48C172 64 180 84 190 97" stroke="#05070a" stroke-width="6.2"/><path d="M167 48C172 64 180 84 190 97" stroke="${c}" stroke-width="4.6"/><path d="M168.5 49C174 65 182 84 190.5 96" stroke="${l}" stroke-opacity=".7" stroke-width="1.1"/>
<path d="M160 23L174 19" stroke="#2f363d" stroke-width="5.5"/><path d="M160 21.5L174 17.5" stroke="#8d97a1" stroke-width="1"/>
<path d="M173 19c6-1 11-1 15 1 9 5 9 20 0 23-4 1-9 1-14 0" stroke="#05070a" stroke-width="6"/><path d="M173 19c6-1 11-1 15 1 9 5 9 20 0 23-4 1-9 1-14 0" stroke="#3a424a" stroke-width="4.4"/><path d="M175 17.7c5-1 10-.5 13 1.5 6 4 7 12 4 17" stroke="#a5afb9" stroke-opacity=".65" stroke-width="1"/>
<path d="M183 20c3-5 6-9 10-9 4 1 4 6 1 10z" fill="#4a535c" stroke="#8d97a1" stroke-width=".8"/><path d="M193 19c6 5 7 13 4 21" stroke="#b9c2ca" stroke-width="2"/></g>
<path d="M58 11c8-3 14 0 22 0 8 0 15-2 23 0 2 1 1 3-2 3-9 1-15 2-22 4-8 1-16 0-20-3-2-1-3-3-1-4z" fill="#3b434b"/><path d="M59 11c8-2.5 13 0 21 0 8 0 14-2 22 0" fill="none" stroke="#aeb8c2" stroke-width="1.2" stroke-linecap="round"/>
<g fill="none"><path d="M54 90.5L106 94M53 104.5L58 116M61 121L108 120.5" stroke="#c9b27a" stroke-width="1.5"/><circle cx="52" cy="97" r="6.6" stroke="#c3ccd4" stroke-width="2.6" stroke-dasharray="1.3 .8"/><path d="M53 101l5 9 1 10" stroke="#59636d" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="58" cy="110" r="2.6" stroke="#c3ccd4" stroke-width="1.3"/><circle cx="60" cy="121" r="2.6" stroke="#c3ccd4" stroke-width="1.3"/>
<circle cx="107" cy="107" r="13.3" stroke="#d3dae0" stroke-width="2" stroke-dasharray="1.7 .9"/><circle cx="107" cy="107" r="10.6" stroke="#59636d" stroke-width="2.6"/><path d="M107 107l8 7M107 107l-9 5M107 107l1-11M107 107l-6-8" stroke="#59636d" stroke-width="3"/><path d="M107 107l12 20" stroke="#05070a" stroke-width="6" stroke-linecap="round"/><path d="M107 107l12 20" stroke="#6b757f" stroke-width="4.4" stroke-linecap="round"/><path d="M108 106l11.5 19.5" stroke="#dfe5ea" stroke-opacity=".7" stroke-width="1" stroke-linecap="round"/><path d="M113 129h14" stroke="#8d97a1" stroke-width="3.6" stroke-linecap="round"/></g><circle cx="107" cy="107" r="3.2" fill="#dfe5ea"/>`; },
};
let artNo = 0;
let gearPhotos = store.get(LS.gphoto, {});     // eigene Fotos: Kennung → { h: Prüfsumme im Repo, data }
function gearArt(it, cls) {
  const ph = it.photo && gearPhotos[it.id];
  if (ph) return h('img', { class: 'gart' + (cls ? ' ' + cls : ''), src: ph.data, alt: '' });
  const c = GEAR_COLORS[it.color] || GEAR_COLORS.silver, inner = (GEAR_ART[it.art] || GEAR_ART.road)(c[0], c[1], 'ga' + (++artNo));
  const el = document.importNode(new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 244 152">' + inner + '</svg>', 'image/svg+xml').documentElement, true);
  el.setAttribute('class', 'gart' + (cls ? ' ' + cls : '')); el.setAttribute('aria-hidden', 'true'); return el;
}

let gearPend = store.get(LS.gear, []);          // noch nicht übernommene Änderungen: { file, changes }
function gearOpen() { const seen = new Set(((appdata && appdata.gear) || {}).seen || []); return gearPend.filter(x => !seen.has(x.file)); }
let gearTimer = null;
function gearFlush() { clearTimeout(gearTimer); gearTimer = setTimeout(() => flush(), 3000); }     // mehrere Tipps hintereinander gehen als eine Datei hinaus
function sendGear(changes) {
  const last = gearPend[gearPend.length - 1], same = (a, b) => a.type === b.type && a.type !== 'service' && a.type !== 'unservice' && a.type !== 'set' && a.item === b.item && a.part === b.part && (a.act || '') === (b.act || '') && a.date === b.date && a.min === b.min;
  if (last && !flushing && outbox().some(x => x.path.endsWith('/' + last.file))) {        // noch nicht unterwegs: dort anhängen
    last.changes = last.changes.filter(c => !changes.some(n => same(c, n))).concat(changes); store.set(LS.gear, gearPend);
    queue('inbox/app/gear/' + last.file, { schema: 'chad.gear/1', at: isoLocal(new Date()), changes: last.changes, app: { version: APP_VERSION } }); gearFlush(); return;
  }
  const file = new Date().toISOString().replace(/[-:.]/g, '').slice(0, 18) + '-' + rand4() + '.json';
  gearPend = gearOpen().concat([{ file, changes }]); store.set(LS.gear, gearPend);
  queue('inbox/app/gear/' + file, { schema: 'chad.gear/1', at: isoLocal(new Date()), changes, app: { version: APP_VERSION } }); gearFlush();
}
function gearAssigns(date) { return gearPend.length ? [].concat(...gearOpen().map(x => x.changes)).filter(c => c.type === 'assign' && c.date === date) : []; }
function gearDoc() {
  const g = appdata && appdata.gear; if (!g || !g.items) return { items: [], log: [] };
  const items = g.items.map(i => Object.assign({}, i, i.parts ? { parts: i.parts.map(x => Object.assign({}, x)) } : {})); let log = g.log.map(e => e.slice());
  for (const x of gearOpen()) for (const c of x.changes) {
    const it = items.find(i => i.id === c.item);
    if (c.type === 'set' && it) ['odo_km', 'odo_date', 'color', 'retired'].forEach(k => { if (k in c) it[k] = c[k]; });
    else if (c.type === 'photo' && it) it.photo = c.data ? 'lokal' : null;
    else if (c.type === 'every' && it) { const pt = it.parts.find(q => q.id === c.part); if (pt && c.act) pt.every_by = Object.assign({}, pt.every_by, { [c.act]: c.every_km }); else if (pt) pt.every_km = c.every_km; }
    else if (c.type === 'service' || c.type === 'unservice') {
      log = log.filter(e => !(e[0] === c.date && e[1] === c.item && e[2] === c.part && e[3] === c.act));
      if (c.type === 'service') log.push([c.date, c.item, c.part, c.act, c.after_ride ? 1 : 0]);
    }
  }
  return { items, log };
}
function actName(pt, act) { return (pt.acts.find(a => a[0] === act) || ['', 'Erledigt'])[1]; }
function gearItems(sport) { return gearDoc().items.filter(i => !i.retired && (!sport || i.sport === sport)); }
function gearById(id) { return id ? gearDoc().items.find(i => i.id === id) || null : null; }
function gearDefault(sport) { const it = gearItems(sport).find(i => i.default); return it ? it.id : null; }
function gearEntries() {           // alle Läufe und Fahrten mit ihrem Stück; der Tagesverlauf wird nur einmal gelesen
  const gone = new Set(goneList().map(g => g.id)), days = (appdata && appdata.days) || {}, mine = new Set(localSessions().map(s => s.date)), defs = { run: gearDefault('run'), ride: gearDefault('ride') };
  gearOpen().forEach(x => x.changes.forEach(c => { if (c.type === 'assign') mine.add(c.date); }));
  const out = [];
  for (const d of allDates()) for (const x of (mine.has(d) ? dayEntries(d) : (days[d] || []).filter(e => !e.id || !gone.has(e.id))))
    if (x.s === 'run' || x.s === 'ride') out.push({ d, s: x.s, id: x.id, t: x.t, m: x.m, k: x.k, g: x.g || defs[x.s] || null, c: x.c || '', km: x.k > 0 ? x.k : x.s === 'ride' ? (x.m || 0) / 60 * EST_KMH : 0 });
  return out;
}
function gearStats() {
  const doc = gearDoc(), all = gearEntries(), first = all.length ? all[0].d : today(), sum = (a) => a.reduce((s, u) => s + u.km, 0);
  const items = doc.items.map(it => {
    const use = all.filter(u => u.g === it.id), km = it.odo_km != null ? it.odo_km + sum(use.filter(u => u.d > (it.odo_date || ''))) : sum(use);
    const parts = (it.parts || []).map(pt => {
      const log = doc.log.filter(e => e[1] === it.id && e[2] === pt.id && pt.resets.includes(e[3])).reverse().sort((a, b) => b[0].localeCompare(a[0])), last = log.find(e => pt.resets.includes(e[3]));
      if (!last) return { pt, log, last: null, km: null, frac: 0, due: false, wet: false, every: pt.every_km };
      const every = pt.every_km;
      const since = use.filter(u => u.d > last[0] || (u.d === last[0] && !last[4])), k = sum(since.filter(u => pt.indoor || u.c !== 'indoor')), wet = !!pt.wet && since.some(u => u.c === 'wet');
      if (pt.cycle) return Object.assign({ pt, log, last, every, wet, km: k, least: last[0] < first }, waxNext(pt, log, use, k, wet));
      return { pt, log, last, every, km: k, frac: k / every, due: wet || k >= every, wet, least: last[0] < first };
    });
    return { it, use, km, parts, last: use.length ? use[use.length - 1].d : null };
  });
  return { items, all, first };
}
function kmAfter(use, e) { return use.filter(u => u.d > e[0] || (u.d === e[0] && !e[4])).reduce((s, u) => s + u.km, 0); }
function waxNext(pt, log, use, km, wet) {      // eine Runde: alle … km Flüssigwachs, nach … km Heißwachs; Regel wie wax_state in scripts/gear.py
  const D = pt.every_by.drip, H = pt.every_by.hot, hot = log.find(e => e[3] === 'hot'), b = hot ? kmAfter(use, hot) : null, leftHot = hot ? H - b : null;
  let left = D - km, next = 'drip';
  if (hot && leftHot - Math.max(left, 0) < D / 2) { next = 'hot'; left = Math.min(left, leftHot); }
  const plan = []; if (hot) for (let p = b + (wet ? 0 : Math.max(D - km, 0)); p < H - D / 2; p += D) plan.push(p);
  return { next, left: wet ? 0 : left, leftHot, hot, sinceHot: b, plan, done: hot ? log.filter(e => e[3] === 'drip' && (e[0] > hot[0] || e[0] === hot[0])).map(e => b - kmAfter(use, e)).filter(p => p > 0) : [], frac: km / D, due: wet || left <= 0 };
}
function ridesFor(x, km) { const l = x.use.filter(u => u.km > 0).slice(-10); if (!l.length) return 0; return Math.max(1, Math.ceil(km / (l.reduce((a, u) => a + u.km, 0) / l.length))); }
function countTxt(n, one, many) { return 'etwa ' + n + ' ' + (n === 1 ? one : many); }
function gearDue(st) {
  const out = [];
  st.items.filter(x => !x.it.retired).forEach(x => {
    if (x.it.kind === 'shoe' && x.km >= x.it.max_km) out.push({ id: x.it.id, t: x.it.name + ' ersetzen', sub: Math.round(x.km) + ' km', it: x.it });
    x.parts.filter(q => q.due).forEach(q => out.push(q.pt.cycle ? { id: x.it.id, t: actName(q.pt, q.next) + ' fällig', sub: q.wet ? 'nass gefahren' : Math.round(q.km) + ' km seit dem letzten Wachsen', ic: q.next === 'hot' ? 'flame' : 'drop' }
      : { id: x.it.id, t: q.pt.name + (/(wachsen|prüfen)$/.test(q.pt.name) ? '' : ' prüfen'), sub: q.wet ? 'nass gefahren' : Math.round(q.km) + ' km', ic: q.pt.icon }));
  });
  return out;
}
function gearNext(st) {            // Rotation: das Paar, das am längsten nicht dran war; erst, wenn überhaupt ein Lauf zugeordnet ist
  const sh = st.items.filter(x => x.it.kind === 'shoe' && !x.it.retired);
  if (sh.length < 2 || !sh.some(x => x.last)) return null;
  return sh.reduce((a, x) => (x.last || '') < (a.last || '') ? x : a).it;
}
function gearOfSes(ses) { const e = dayEntries(ses.date).find(x => x.id === ses.id); return ses.gear || (e && e.g) || gearDefault(ses.sport); }
function gearPicker(sport, d) {    // d.gear, d.cond; „other“ = nicht aus der Liste, zählt nirgends mit
  const items = gearItems(sport); if (!items.length) return null;
  const st = gearStats(), next = sport === 'run' ? gearNext(st) : null, box = h('div', { class: 'field gpick' });
  const pick = (id) => { d.gear = d.gear === id ? 'other' : id; draw(); document.querySelectorAll('#app p.err').forEach(p => { p.textContent = ''; }); };
  const draw = () => box.replaceChildren(h('div', {}, h('div', { class: 'slabel' }, icon(sport === 'run' ? 'shoe' : 'bike'), sport === 'run' ? 'Schuh' : 'Rad'),
    h('div', { class: 'gchoice n' + Math.min(items.length, 2) }, items.map(it => { const x = st.items.find(q => q.it.id === it.id), on = d.gear === it.id;
      return h('button', { class: 'gopt' + (on ? ' on' : ''), 'aria-pressed': on ? 'true' : 'false', 'aria-label': it.brand + ' ' + it.name, onclick: () => pick(it.id) }, gearArt(it), h('strong', {}, it.name),
        x.km > 0 ? h('span', { class: 'small muted' }, Math.round(x.km) + ' km') : null, next && next.id === it.id ? h('span', { class: 'tag same' }, 'dran') : null); })),
    sport === 'run' ? h('button', { class: 'link gother' + (d.gear === 'other' ? ' on' : ''), 'aria-pressed': d.gear === 'other' ? 'true' : 'false', onclick: () => { d.gear = 'other'; draw(); } }, d.gear === 'other' ? icon('check') : null, 'anderes Paar') : null,
    sport === 'ride' ? h('div', { class: 'seg cond' }, CONDS.map(([k, ic, l]) => h('button', { class: 'segb' + (d.cond === k ? ' on' : ''), 'aria-pressed': d.cond === k ? 'true' : 'false', onclick: () => { d.cond = k; draw(); } }, icon(ic), l))) : null));
  draw(); return box;
}
function openGear(id) { prog = { lvl: id ? 'gearitem' : 'gear', g: '', sport: prog.sport, goal: '', gear: id || '' }; view = 'exercises'; render(); window.scrollTo(0, 0); }
function gearHomeTile() {          // auf der Startseite nur, wenn etwas fällig ist
  const st = gearStats(), due = gearDue(st); if (!due.length) return null;
  const x = due[0];
  return h('button', { class: 'tile wide gdue', 'aria-label': x.t + ', ' + x.sub, onclick: () => openGear(due.length > 1 ? '' : x.id) }, h('span', { class: 'badge-ic sm warnb' }, icon(x.ic || 'shoe')),
    h('div', { class: 'grow' }, h('div', {}, x.t), h('div', { class: 'small muted' }, x.sub)), due.length > 1 ? h('span', { class: 'tag' }, '+' + (due.length - 1)) : null, icon('right', 'faint'));
}
function gearHubTile() {
  const items = gearItems(); if (!items.length) return null;
  const n = gearDue(gearStats()).length;
  return [h('div', { class: 'kicker sep' }, 'Ausrüstung'), h('button', { class: 'ptile', 'aria-label': 'Ausrüstung ansehen', onclick: () => openGear() },
    h('div', { class: 'garts grow' }, items.slice(0, 3).map(i => gearArt(i))), n ? h('span', { class: 'tag due' }, n + ' fällig') : null, icon('right', 'faint'))];
}
function shoeBar(x) {              // zwei Abschnitte: bis zum Check, danach bis zum Ersetzen
  const a = x.it.check_km, b = x.it.max_km, seg = (cls, from, to) => { const el = h('div', { class: 'gbar' }, pbar('gbar-f ' + cls, Math.max(0, Math.min(1, (x.km - from) / (to - from))) * 100)); el.style.flexGrow = String(to - from); return el; };
  return h('div', { class: 'shoebar' }, seg('run', 0, a), seg(x.km >= b ? 'bad' : 'warn', a, b));
}
function shoeState(x) {
  const a = x.it.check_km, b = x.it.max_km, avg = x.use.length ? x.use.reduce((s, u) => s + u.km, 0) / x.use.length : 0, runs = (km) => avg ? countTxt(Math.max(1, Math.ceil(km / avg)), 'Lauf', 'Läufe') : '';
  if (x.km >= b) return { cls: 'gbad', t: 'Ersetzen', short: 'ersetzen', sub: '' };
  if (x.km >= a) return { cls: 'gwarn', t: 'Sohle prüfen', short: 'Sohle prüfen', sub: 'noch ' + Math.round(b - x.km) + ' km bis zum Ersetzen' };
  return { cls: '', t: 'Noch ' + Math.round(a - x.km) + ' km bis zum Check', short: 'Check in ' + Math.round(a - x.km) + ' km', sub: runs(a - x.km) };
}
function shoeInfo(it) {
  const row = (c, t, s) => h('div', { class: 'prow' }, h('i', { class: 'leg ' + c }), h('div', { class: 'grow' }, h('div', {}, t), h('div', { class: 'small muted' }, s)));
  sheet('Was heißt der Balken?', h('div', { class: 'plist' }, row('run', '0 bis ' + it.check_km + ' km', 'Alles gut, einfach laufen.'),
    row('warn', it.check_km + ' bis ' + it.max_km + ' km', 'Weiterlaufen ist in Ordnung. Ab und zu nachsehen: Profil glatt? Sohle schief? Fühlt er sich platt an?'),
    row('bad', 'ab ' + it.max_km + ' km', 'Neues Paar besorgen.')), h('p', { class: 'small muted' }, 'Richtwerte: Brooks nennt 300 bis 500 Meilen, also etwa 480 bis 800 km.'));
}
function rotationCard(st) {
  const sh = st.items.filter(x => x.it.kind === 'shoe' && !x.it.retired); if (sh.length < 2) return null;
  const ids = sh.map(x => x.it.id), last = st.all.filter(u => u.s === 'run' && ids.includes(u.g)).slice(-10), next = gearNext(st);
  if (!last.length) return null;
  return [h('div', { class: 'row spread kicker sep' }, h('span', {}, 'Rotation · letzte ' + last.length + (last.length === 1 ? ' Lauf' : ' Läufe')), iconBtn('info', 'Warum rotieren?', rotationInfo, 'bare sm')),
    h('div', { class: 'rotdots', role: 'img', 'aria-label': sh.map(x => x.it.name + ' ' + last.filter(u => u.g === x.it.id).length).join(', ') }, last.map(u => gearArt(sh.find(x => x.it.id === u.g).it, 'xs'))),
    next ? h('div', { class: 'fact' }, icon('swap'), h('span', {}, 'Als Nächstes dran: ', h('strong', {}, next.name))) : null];
}
function rotationInfo() {
  sheet('Rotation', h('p', {}, 'Wer mehrere Paare im Wechsel lief, verletzte sich in einer Studie mit 264 Freizeitläufern seltener (Hazard Ratio 0,61; Malisoux et al. 2015). Das ist ein Zusammenhang, kein Beweis: Vermutet wird, dass die Belastung dadurch wechselt.'),
    h('p', {}, '„Dran“ heißt nur: das Paar, das am längsten nicht im Einsatz war. Wetter und Untergrund gehen vor.'), h('p', { class: 'small muted' }, 'Verschleiß: 500 bis 800 km sind der übliche Rahmen der Hersteller.'));
}
function progGear() {
  const st = gearStats(), act = st.items.filter(x => !x.it.retired), old = st.items.filter(x => x.it.retired), free = st.all.filter(u => u.s === 'run' && !u.g).reverse();
  const shoe = (x) => h('button', { class: 'gcard gear', 'aria-label': x.it.brand + ' ' + x.it.name + ', ' + Math.round(x.km) + ' km', onclick: () => openGear(x.it.id) }, gearArt(x.it),
    h('div', { class: 'grow' }, h('div', { class: 'gc-t' }, x.it.brand), h('div', { class: 'gc-n' }, h('strong', {}, x.it.name), h('span', { class: 'small muted' }, Math.round(x.km) + ' km')), shoeBar(x), h('div', { class: 'small gsub ' + (shoeState(x).cls || 'muted') }, shoeState(x).short)), icon('right', 'faint'));
  const bike = (x) => { const w = x.parts.find(q => q.pt.cycle), due = x.parts.filter(q => q.due && !q.pt.cycle).length;
    return h('button', { class: 'gcard gear', 'aria-label': x.it.brand + ' ' + x.it.name, onclick: () => openGear(x.it.id) }, gearArt(x.it),
      h('div', { class: 'grow' }, h('div', { class: 'gc-t' }, x.it.brand), h('div', { class: 'gc-n wrap' }, h('strong', {}, x.it.name)), w ? h('div', { class: 'small gsub ' + (w.due ? 'gwarn' : 'muted') }, waxShort(w)) : null, due ? h('div', { class: 'small gsub gwarn' }, due + (due === 1 ? ' Teil prüfen' : ' Teile prüfen')) : null), icon('right', 'faint')); };
  return h('div', { class: 'page' }, h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; render(); }, 'bare'), h('h1', { class: 'exname grow' }, 'Ausrüstung')),
    act.filter(x => x.it.kind === 'shoe').map(shoe), rotationCard(st),
    free.length && act.some(x => x.it.kind === 'shoe') ? h('button', { class: 'rowbtn', onclick: assignSheet }, icon('shoe'), h('span', { class: 'grow' }, 'Läufe zuordnen'), h('span', { class: 'tag' }, String(free.length)), icon('right', 'faint')) : null,
    h('div', { class: 'kicker sep' }, 'Rad'), act.filter(x => x.it.kind === 'bike').map(bike),
    old.length ? [h('div', { class: 'kicker sep' }, 'Ausgemustert'), old.map(x => x.it.kind === 'shoe' ? shoe(x) : bike(x))] : null);
}
function assignSheet() {           // frühere Läufe ohne Schuh: je Zeile ein Tipp auf das Paar
  const draw = () => { const shoes = gearItems('run'), free = gearEntries().filter(u => u.s === 'run' && !u.g).reverse().slice(0, 30);
    sheet('Läufe zuordnen', free.length ? h('div', { class: 'plist' }, free.map(u => h('div', { class: 'prow assign' }, h('span', { class: 'grow' }, weekday(u.d) + ' ' + shortDate(u.d), h('span', { class: 'small muted' }, ' · ' + (u.k ? deNum(Math.round(u.k * 10) / 10) + ' km' : Math.round(u.m || 0) + '′'))),
      shoes.map(it => h('button', { class: 'gmini', 'aria-label': it.name + ' am ' + shortDate(u.d), onclick: () => { setGear(u, it.id); draw(); } }, gearArt(it)))))) : h('div', { class: 'fact' }, icon('check'), h('span', {}, 'Alle Läufe haben einen Schuh'))); };
  draw(); const el = document.getElementById('sheet'), mo = new MutationObserver(() => { if (el.hidden) { mo.disconnect(); if (view === 'exercises') render(); } }); mo.observe(el, { attributes: true, attributeFilter: ['hidden'] });
}
function setGear(u, id) {
  const ses = u.id && findLocal(u.id);
  if (ses) { ses.gear = id; ses.edited_at = isoLocal(new Date()); saveLocal(ses); queue('inbox/app/sessions/' + ses.id + '.json', ses); gearFlush(); return; }
  sendGear([{ type: 'assign', date: u.d, sport: u.s, min: u.m != null ? Math.round(u.m * 10) / 10 : null, gear: id }]);
}
function shoeTicks(it) { const a = h('span', {}, it.check_km + ' prüfen'), b = h('span', {}, it.max_km + ' ersetzen'); a.style.width = (it.check_km / it.max_km * 100) + '%'; return h('div', { class: 'shoeticks small muted' }, a, b); }
function waxShort(q) { return !q.last ? 'Wann zuletzt gewachst?' : actName(q.pt, q.next) + (q.due ? ' fällig' : ' in ' + Math.ceil(q.left) + ' km'); }
function waxCard(x, q) {           // eine Anzeige: was als Nächstes dran ist, wann, und wo in der Runde die Kette steht
  const open = () => partSheet(x.it.id, q.pt.id);
  if (!q.last) return h('button', { class: 'tile wide', onclick: open }, h('span', { class: 'badge-ic ride' }, icon('drop')), h('div', { class: 'grow' }, h('div', {}, q.pt.name), h('div', { class: 'small muted' }, 'Wann zuletzt?')), icon('right', 'faint'));
  const H = q.pt.every_by.hot, at = (cls, km, ic) => { const el = h('i', { class: 'wmark ' + cls }, icon(ic)); el.style.left = Math.max(3, Math.min(97, km / H * 100)) + '%'; return el; };
  return h('button', { class: 'waxcard' + (q.due ? ' due' : ''), 'aria-label': waxShort(q) + ', eintragen', onclick: open },
    h('div', { class: 'row' }, h('span', { class: 'badge-ic ' + (q.due ? 'warnb' : 'ride') }, icon(q.next === 'hot' ? 'flame' : 'drop')), h('div', { class: 'grow' }, h('div', { class: 'kicker' }, 'Nächstes Wachsen'), h('div', { class: 'wx-t' }, actName(q.pt, q.next))),
      h('div', { class: 'wx-n' }, q.due ? h('strong', { class: 'gwarn' }, 'jetzt') : [h('strong', {}, String(Math.ceil(q.left))), ' km'], h('div', { class: 'small muted' }, q.due ? (q.wet ? 'nass gefahren' : Math.round(-q.left) + ' km drüber') : countTxt(ridesFor(x, q.left), 'Fahrt', 'Fahrten')))),
    q.hot ? [h('div', { class: 'wxbar' }, pbar('wxfill', Math.min(1, q.sinceHot / H) * 100), q.done.map(p => at('done', p, 'drop')), q.plan.map((p, i) => at(i || q.next === 'hot' ? '' : 'nx', p, 'drop')), at(q.next === 'hot' ? 'nx hot' : 'hot', H, 'flame')),
      h('div', { class: 'row spread small muted' }, h('span', {}, 'Heißwachs ' + shortDate(q.hot[0])), h('span', {}, q.leftHot > 0 ? 'Heißwachs in ' + Math.round(q.leftHot) + ' km' : 'Heißwachs fällig'))]
      : h('div', { class: 'small muted' }, 'Heißwachs noch nicht eingetragen'));
}
function progGearItem() {
  const st = gearStats(), x = st.items.find(q => q.it.id === prog.gear);
  if (!x) { prog.lvl = 'gear'; return progGear(); }
  const it = x.it, shoe = it.kind === 'shoe';
  const head = [h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'gear'; render(); }, 'bare'), h('span', { class: 'grow' }), iconBtn('sliders', 'Einstellen', () => gearSheet(x), 'bare')),
    h('div', { class: 'ghero' }, gearArt(it), h('div', { class: 'kicker' }, it.brand), h('h1', { class: 'exname' }, it.name), it.use ? h('div', { class: 'small muted' }, it.use) : null)];
  if (shoe) return h('div', { class: 'page' }, head,
    h('div', { class: 'stat center' }, h('span', { class: 'num' }, String(Math.round(x.km))), h('span', { class: 'unit' }, 'km')), shoeBar(x), shoeTicks(it),
    h('button', { class: 'tile wide gstate', 'aria-label': shoeState(x).t + ', Erklärung', onclick: () => shoeInfo(it) }, h('div', { class: 'grow' }, h('div', { class: shoeState(x).cls }, shoeState(x).t), shoeState(x).sub ? h('div', { class: 'small muted' }, shoeState(x).sub) : null), icon('info', 'faint')),
    it.odo_km == null ? h('button', { class: 'pill wide mto', onclick: () => gearSheet(x) }, icon('note'), 'Bisherige km eintragen') : null,
    x.use.length ? [h('div', { class: 'metas center' }, chip('run', x.use.length + (x.use.length === 1 ? ' Lauf' : ' Läufe')), chip('route', 'Ø ' + deNum(Math.round(x.use.reduce((a, u) => a + u.km, 0) / x.use.length * 10) / 10) + ' km')),
      h('div', { class: 'kicker sep' }, 'Zuletzt'), h('div', { class: 'plist' }, x.use.slice(-6).reverse().map(u => h('button', { class: 'prow', onclick: () => openEntry(u, u.d) }, h('span', { class: 'grow' }, weekday(u.d) + ' ' + shortDate(u.d)), h('span', { class: 'small muted' }, deNum(Math.round(u.km * 10) / 10) + ' km'), icon('right', 'faint'))))] : null);
  return h('div', { class: 'page' }, head, h('div', { class: 'metas center' }, chip('route', (it.odo_km == null ? '≥ ' : '') + Math.round(x.km) + ' km')),
    x.parts.filter(q => q.pt.cycle).map(q => waxCard(x, q)),
    h('div', { class: 'plist' }, x.parts.filter(q => !q.pt.cycle).map(q => h('button', { class: 'prow part', 'aria-label': q.pt.name + (q.last ? ', ' + Math.round(q.km) + ' von ' + q.every + ' km' : ', Stand unbekannt'), onclick: () => partSheet(it.id, q.pt.id) },
      miniRing(q.wet ? 1 : q.frac, icon(q.pt.icon), !q.last ? 'none' : q.due ? 'due' : 'ride'), h('div', { class: 'grow' }, h('div', {}, q.pt.name, q.pt.sub ? h('span', { class: 'muted' }, ' · ' + q.pt.sub) : null), h('div', { class: 'small ' + (q.due ? 'gwarn' : 'muted') }, !q.last ? 'Wann zuletzt?' : q.wet ? 'nass gefahren' : (q.least ? '≥ ' : '') + Math.round(q.km) + ' / ' + q.every + ' km')), icon('right', 'faint')))));
}
function gearSheet(x) {            // Kilometerstand, Farbe, ausmustern
  const it = x.it, d = { km: Math.round(x.km), color: it.color }, box = h('div', {});
  const draw = () => box.replaceChildren(h('div', {}, h('div', { class: 'ghero sm' }, gearArt(Object.assign({}, it, { color: d.color }))),
    stepper('route', 'km gesamt bis heute', String(d.km), () => { d.km = Math.max(0, d.km - 10); draw(); }, () => { d.km += 10; draw(); }, (v) => { if (v != null && v >= 0) d.km = Math.round(v); draw(); }),
    h('div', { class: 'row gphoto' }, photoButton(it), it.photo ? h('button', { class: 'pill', onclick: () => { closeSheet(); sendGear([{ type: 'photo', item: it.id, data: null }]); render(); } }, icon('trash'), 'Foto weg') : null),
    it.photo ? null : h('div', { class: 'swatches', role: 'group', 'aria-label': 'Farbe' }, Object.keys(GEAR_COLORS).map(k => { const b = h('button', { class: 'swatch' + (d.color === k ? ' on' : ''), 'aria-label': GEAR_COLORS[k][2], 'aria-pressed': d.color === k ? 'true' : 'false', onclick: () => { d.color = k; draw(); } }); b.style.background = GEAR_COLORS[k][0]; return b; })),
    h('button', { class: 'primary', 'aria-label': 'Speichern', onclick: () => { const c = { type: 'set', item: it.id }; if (d.km !== Math.round(x.km)) { c.odo_km = d.km; c.odo_date = today(); } if (d.color !== it.color) c.color = d.color;
      closeSheet(); if (Object.keys(c).length > 2) { sendGear([c]); toast('Gemerkt'); } render(); } }, icon('check')),
    h('p', { class: 'center' }, h('button', { class: 'link' + (it.retired ? '' : ' danger'), onclick: (ev) => { const b = ev.currentTarget; if (!it.retired && !b.dataset.sure) { b.dataset.sure = '1'; b.replaceChildren('Wirklich ausmustern?'); return; }
      closeSheet(); sendGear([{ type: 'set', item: it.id, retired: it.retired ? null : today() }]); render(); } }, it.retired ? 'Wieder benutzen' : 'Ausmustern'))));
  draw(); sheet(it.name, box);
}
function photoButton(it) {
  const inp = h('input', { type: 'file', accept: 'image/*', class: 'hidefile', 'aria-label': 'Eigenes Foto wählen' });
  inp.addEventListener('change', async () => { const f = inp.files && inp.files[0]; if (!f) return; try { photoSheet(it, await createImageBitmap(f)); } catch (e) { toast('Dieses Bild kann ich nicht öffnen'); } });
  return h('label', { class: 'pill wide' }, icon('camera'), it.photo ? 'Neues Foto' : 'Eigenes Foto', inp);
}
async function syncPhotos() {      // Fotos liegen einzeln im Repo und werden nur geladen, wenn sich die Prüfsumme ändert
  const items = ((appdata && appdata.gear) || {}).items || [], busy = new Set([].concat(...gearOpen().map(x => x.changes)).filter(c => c.type === 'photo').map(c => c.item)); let dirty = false;
  for (const it of items) {
    if (busy.has(it.id)) continue;
    if (!it.photo) { if (gearPhotos[it.id]) { delete gearPhotos[it.id]; dirty = true; } continue; }
    if (gearPhotos[it.id] && gearPhotos[it.id].h === it.photo) continue;
    try { gearPhotos[it.id] = { h: it.photo, data: (await getJson('data/gear_photos/' + it.id + '.json')).data }; dirty = true; } catch (e) { /* beim nächsten Abgleich wieder */ }
  }
  if (dirty) { store.set(LS.gphoto, gearPhotos); if (view === 'exercises' && document.getElementById('sheet').hidden) render(); }
}
/* Freistellen auf dem Gerät: vom Rand aus wird alles entfernt, was dem Hintergrund ähnelt; das größte Stück bleibt stehen.
   Beim Rad verschwinden auch eingeschlossene Flächen (Rahmendreieck, zwischen den Speichen). */
function cutout(bmp, o) {
  const s = Math.min(1, 720 / Math.max(bmp.width, bmp.height)), W = Math.max(1, Math.round(bmp.width * s)), H = Math.max(1, Math.round(bmp.height * s)), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }); if (o.flip) { g.translate(W, 0); g.scale(-1, 1); } g.drawImage(bmp, 0, 0, W, H); g.setTransform(1, 0, 0, 1, 0, 0);
  let x0 = 0, y0 = 0, x1 = W - 1, y1 = H - 1;
  if (o.cut) {
    const im = g.getImageData(0, 0, W, H), a = im.data, n = W * H, bg = new Uint8Array(n), st = new Int32Array(n), far = 14 + o.tol * 11, near = 5 + o.tol * 1.6;
    const rim = []; for (let x = 0; x < W; x += 3) rim.push(x, (H - 1) * W + x); for (let y = 0; y < H; y += 3) rim.push(y * W, y * W + W - 1);
    const med = [0, 1, 2].map(k => { const v = rim.map(i => a[i * 4 + k]).sort((p, q) => p - q); return v[v.length >> 1]; });
    const dm = (i) => Math.hypot(a[i * 4] - med[0], a[i * 4 + 1] - med[1], a[i * 4 + 2] - med[2]), dn = (i, j) => Math.hypot(a[i * 4] - a[j * 4], a[i * 4 + 1] - a[j * 4 + 1], a[i * 4 + 2] - a[j * 4 + 2]);
    let top = 0; const grow = (lim) => { while (top) { const i = st[--top], x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !bg[j] && dm(j) < lim && dn(i, j) < near * 2) { bg[j] = 1; st[top++] = j; } } };
    rim.forEach(i => { if (!bg[i] && dm(i) < far * 1.5) { bg[i] = 1; st[top++] = i; } }); grow(far);
    if (o.holes) for (let i = 0; i < n; i++) if (!bg[i] && dm(i) < far * 0.6) { bg[i] = 1; st[top++] = i; grow(far * 0.6); }
    const lab = new Int32Array(n); let best = 0, bestN = 0, id = 0;
    for (let i = 0; i < n; i++) if (!bg[i] && !lab[i]) { id++; let cnt = 0; lab[i] = id; st[top++] = i; while (top) { const k = st[--top], x = k % W; cnt++; for (const j of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) if (j >= 0 && j < n && !bg[j] && !lab[j]) { lab[j] = id; st[top++] = j; } } if (cnt > bestN) { bestN = cnt; best = id; } }
    if (bestN < n * 0.01) return null;
    x0 = W; y0 = H; x1 = 0; y1 = 0; const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && lab[y * W + x] === best ? 1 : 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = on(x, y); if (k) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      a[(y * W + x) * 4 + 3] = k ? Math.round(255 * Math.min(1, (on(x - 1, y) + on(x + 1, y) + on(x, y - 1) + on(x, y + 1) + 1) / 5)) : 0; }      // Kante einen Pixel weich
    g.putImageData(im, 0, 0);
  }
  const out = document.createElement('canvas'); out.width = 488; out.height = 304; const q = out.getContext('2d'), w = x1 - x0 + 1, hh = y1 - y0 + 1, pad = o.cut ? 8 : 0, z = (o.cut ? Math.min : Math.max)((488 - 2 * pad) / w, (304 - 2 * pad) / hh);
  q.imageSmoothingQuality = 'high'; if (!o.cut) { q.beginPath(); q.roundRect(0, 0, 488, 304, 40); q.clip(); } q.drawImage(c, x0, y0, w, hh, (488 - w * z) / 2, o.cut ? 304 - pad - hh * z : (304 - hh * z) / 2, w * z, hh * z);
  return out;
}
function photoSheet(it, bmp) {
  const d = { cut: true, tol: 4, flip: false, holes: it.kind === 'bike' }, box = h('div', {});
  const draw = () => { const out = cutout(bmp, d); if (out) out.className = 'photoprev';
    box.replaceChildren(h('div', {}, h('div', { class: 'ghero' }, out || h('p', { class: 'muted' }, 'Nichts übrig. Stärke verringern.')),
      h('div', { class: 'seg mto' }, [[true, 'Freigestellt'], [false, 'Ganzes Bild']].map(([v, l]) => h('button', { class: 'segb' + (d.cut === v ? ' on' : ''), 'aria-pressed': d.cut === v ? 'true' : 'false', onclick: () => { d.cut = v; draw(); } }, l))),
      d.cut ? stepper('sliders', 'Hintergrund entfernen', String(d.tol), () => { d.tol = Math.max(1, d.tol - 1); draw(); }, () => { d.tol = Math.min(12, d.tol + 1); draw(); }, (v) => { if (v) d.tol = Math.max(1, Math.min(12, Math.round(v))); draw(); }) : null,
      h('button', { class: 'pill wide', onclick: () => { d.flip = !d.flip; draw(); } }, icon('swap'), 'Spiegeln'),
      h('button', { class: 'primary', disabled: !out, onclick: () => { let data = out.toDataURL('image/webp', 0.86); if (!/^data:image\/webp/.test(data)) data = out.toDataURL('image/png'); if (data.length > 390000) { toast('Bild zu groß'); return; }
        gearPhotos[it.id] = { h: null, data }; store.set(LS.gphoto, gearPhotos); sendGear([{ type: 'photo', item: it.id, data }]); closeSheet(); render(); flash('check', 'Foto gespeichert'); } }, icon('check'), 'Übernehmen'),
      h('p', { class: 'small muted center' }, 'Am besten von der Seite, vor hellem, leerem Hintergrund.'))); };
  draw(); sheet(it.name, box);
}
function partSheet(id, pid) {      // Wartung eintragen: Tag, vor oder nach der Fahrt, was gemacht wurde
  const get = () => { const st = gearStats(), x = st.items.find(q => q.it.id === id); return { x, q: x.parts.find(r => r.pt.id === pid) }; };
  const d = { date: today(), after: null, more: false }, box = h('div', {});
  const draw = () => { const { x, q } = get(), pt = q.pt, ride = x.use.some(u => u.d === d.date), after = ride && d.after !== false;
    const inp = h('input', { type: 'date', max: today(), value: d.date, 'aria-label': 'Datum' }); inp.addEventListener('change', () => { if (inp.value && inp.value <= today()) { d.date = inp.value; d.after = null; } draw(); });
    const service = (act, label) => { sendGear([{ type: 'service', item: id, part: pt.id, act, date: d.date, after_ride: after }]); closeSheet(); render(); flash('check', label); };
    const every = (n, act) => { const c = { type: 'every', item: id, part: pid, every_km: Math.max(50, Math.min(50000, n)) }; if (act) c.act = act; sendGear([c]); draw(); };
    const steps = (label, km, act) => stepper('repeat', label, String(km), () => every(km - 50, act), () => every(km + 50, act), (v) => { if (v) every(Math.round(v), act); else draw(); });
    box.replaceChildren(h('div', {}, h('div', { class: 'fact soft' }, icon('info'), h('span', {}, pt.hint)),
      h('div', { class: 'seg mto' }, [[today(), 'Heute'], [addDays(today(), -1), 'Gestern']].map(([v, l]) => h('button', { class: 'segb' + (d.date === v ? ' on' : ''), 'aria-pressed': d.date === v ? 'true' : 'false', onclick: () => { d.date = v; d.after = null; draw(); } }, l))), inp,
      ride ? h('div', { class: 'seg mto' }, [[true, 'nach der Fahrt'], [false, 'vor der Fahrt']].map(([v, l]) => h('button', { class: 'segb' + (after === v ? ' on' : ''), 'aria-pressed': after === v ? 'true' : 'false', onclick: () => { d.after = v; draw(); } }, l))) : null,
      pt.cycle && q.last ? h('div', { class: 'kicker sep' }, q.due ? 'Jetzt dran: ' + actName(pt, q.next) : 'Was hast du gemacht?') : null,
      h('div', { class: pt.cycle ? 'waxacts' : '' }, pt.acts.map(([a, l, ic], i) => h('button', { class: 'primary' + ((pt.cycle ? q.last && q.next !== a : i) ? ' quiet' : ''), onclick: () => service(a, l) }, icon(ic || (i ? 'refresh' : 'check')), l))),
      !d.more ? h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { d.more = true; draw(); } }, 'Intervall ändern')) : pt.cycle ? [steps('Flüssigwachs alle (km)', pt.every_by.drip, 'drip'), steps('Heißwachs nach (km)', pt.every_by.hot, 'hot')] : steps('Intervall in km', pt.every_km),
      q.log.length ? [h('div', { class: 'kicker sep' }, 'Bisher'), h('div', { class: 'plist' }, q.log.slice(0, 6).map(e => h('div', { class: 'prow' }, h('span', { class: 'grow' }, actName(pt, e[3])), h('span', { class: 'small muted' }, shortDate(e[0]) + e[0].slice(2, 4)),
        iconBtn('trash', 'Eintrag löschen', (ev) => { const b = ev.currentTarget; if (!b.dataset.sure) { b.dataset.sure = '1'; b.classList.add('sure'); toast('Nochmal tippen zum Löschen'); return; } sendGear([{ type: 'unservice', item: id, part: pt.id, act: e[3], date: e[0] }]); draw(); }, 'bare sm'))))] : null)); };
  draw(); sheet(get().q.pt.name, box);
}

// ---------- Kalender ----------
/* Oben der Monat, darunter der gewählte Tag als Liste (Nacht, Einheiten, Auswertung, Geplantes), darunter der Monatsrückblick
   (John 27.12.). Die Zahlen über dem Kalender öffnen den Monat einer Sportart. */
let calDay = null, calSport = null, calBackY = null;      // gewählter Tag, gewählte Sportart, Stelle in der Liste für den Rückweg
function calPick() {               // ohne eigene Wahl: heute, in anderen Monaten der letzte Tag mit Training
  if (calDay && calDay.slice(0, 7) === calYM) return calDay;
  return calYM === today().slice(0, 7) ? today() : allDates().filter(d => d.slice(0, 7) === calYM && dayEntries(d).length).pop() || null;
}
function calGo(fn) { return () => { if (view === 'calendar') calBackY = window.scrollY; fn(); }; }
function sportKey(s) { return SPORT[s] ? s : 'other'; }
function entFeedback(x, iso) { const f = feedbackFor({ id: x.id || '-', date: iso, title: x.t }); return f && (f.id || x.t) ? f : ((appdata && appdata.feedback) || []).find(q => q.d === iso && !q.id && sportGuess(q.t) === sportKey(x.s)) || f; }
function sportGuess(t) { return /lauf/i.test(t || '') ? 'run' : /rad|rolle|ftp/i.test(t || '') ? 'ride' : 'strength'; }
function fbTeaser(f) { const m = /\*\*Highlight:\*\*\s*([^\n]+)/i.exec(f.md) || /\*\*[^*]+:\*\*\s*([^\n]+)/.exec(f.md); return (m ? m[1] : f.md.split('\n')[0]).replace(/\*\*/g, ''); }
function entName(x, f) { return x.t ? nameOf(x.t.replace(/\s*\([^)]*$/, '').replace(/,\s*Start\b.*$/, ''))[0] : f ? nameOf(f.t)[0] : (SPORT[x.s] || SPORT.other)[1]; }
function unitRow(ic, cls, title, sub, side, go, label) {
  return h(go ? 'button' : 'div', { class: 'urow', 'aria-label': go ? label || title + ' ansehen' : null, onclick: go ? calGo(go) : null }, h('span', { class: 'badge-ic sm ' + (cls || '') }, icon(ic)), h('div', { class: 'grow' }, h('strong', {}, title), sub ? h('div', { class: 'small muted' }, sub) : null), side || null, go ? icon('right', 'faint') : null);
}
function entryCard(x, iso, dated) {      // eine Einheit; darunter, wenn es sie gibt, Chads Auswertung
  const f = entFeedback(x, iso), name = entName(x, f), sub = [dated ? weekday(iso) + ' ' + shortDate(iso) : '', x.m != null ? durText(x.m) : '', x.k != null ? deNum(x.k) + ' km' : '', !dated && x.r != null ? 'Härte ' + deNum(x.r) : ''].filter(Boolean).join(' · ');
  const go = x.id ? () => openDone(x.id) : x.tr ? () => routeSheet(x, iso) : x.s === 'strength' && exercisesOn(iso).length ? () => logSheet(iso, name) : null;
  return h('div', { class: 'ucard' }, unitRow(typeIcon(x.t, x.s), sportKey(x.s), name, sub, [x.local ? icon('cloud', 'warnc') : null, routeLine(x.tl, x.s)], go),
    f && !dated ? h('button', { class: 'urep', 'aria-label': 'Auswertung zu ' + name + ' lesen', onclick: () => sheet(name, feedbackCard(f)) }, icon(/\*\*Highlight/i.test(f.md) ? 'trophy' : 'note'), h('span', { class: 'clamp2' }, fbTeaser(f))) : null);
}
function logSheet(iso, title) {     // Krafteinheit von vor der App: Übungen mit ihren Arbeitssätzen
  const line = (n) => { const d = exHistory(n).find(q => q.d === iso), by = []; for (const q of d ? d.sets.filter(q => q[3] === 'w') : []) { const l = by[by.length - 1]; if (l && l[0] === q[0]) l[1].push(q[1]); else by.push([q[0], [q[1]]]); } return by.map(q => (q[0] ? deNum(q[0]) + ' kg × ' : '') + q[1].join('/')).join(' · '); };
  sheet(title + ', ' + shortDate(iso), h('div', { class: 'plist' }, exercisesOn(iso).map(n => h('button', { class: 'prow', onclick: calGo(() => { exName = n; backTo = 'calendar'; closeSheet(); show('exercise'); }) }, gIcon(groupOf(n), 'xs c-' + groupOf(n)), h('span', { class: 'grow' }, n, h('div', { class: 'small muted' }, line(n))), icon('right', 'faint')))));
}
function dayPlan(iso) { return iso < today() ? [] : fitOpen(iso, iso); }
function dayList(iso) {
  const ent = dayEntries(iso), nd = dayLocked(iso) ? null : dayDoc(iso), wk = weekItems();
  const plan = iso < today() ? (wk && iso >= wk.w.from ? wk.items.filter(x => !x.done && !x.info && !x.extra && placeDay(x, wk.today) === dayDiff(wk.w.from, iso)).map(x => ({ label: x.label, sport: x.sport, it: x, date: iso })) : []) : dayPlan(iso);
  const loose = ((appdata && appdata.feedback) || []).filter(f => f.d === iso && !ent.some(x => entFeedback(x, iso) === f));
  const rows = [nd ? h('div', { class: 'ucard' }, unitRow('moon', dayTone(nd) || 'calm', nd.t, hm(Math.round(nd.r.h[0] * 60)) + ' h Schlaf · Puls ' + Math.round(nd.r.hr[0]), nightMini(nd.r), () => { closeSheet(); openDay(iso, 'calendar'); }, 'Nacht: ' + nd.t)) : null,
    ent.map(x => entryCard(x, iso)),
    plan.map(x => h('div', { class: 'ucard open' }, unitRow(typeIcon(x.label, x.sport), 'other', x.label, [x.it.km ? deNum(x.it.km[0]) + '–' + deNum(x.it.km[1]) + ' km' : '', x.it.opt ? 'optional' : iso < today() ? 'offen geblieben' : 'geplant'].filter(Boolean).join(' · '), null, iso < today() ? null : () => { closeSheet(); homeDay = iso === today() ? null : iso; homeOff = weekOff(iso); show('home'); }, x.label + ': Plan ansehen'))),
    loose.map(f => h('div', { class: 'ucard' }, unitRow('note', 'other', nameOf(f.t)[0], 'Auswertung', null, () => sheet(nameOf(f.t)[0], feedbackCard(f)))))].flat().filter(Boolean);
  return rows.length ? rows : [h('p', { class: 'muted' }, iso > today() ? 'Noch nichts geplant.' : 'Kein Training.')];
}
function dayTitle(iso) { return new Date(iso + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }); }
function viewCalendar() {
  if (monKey && appdata && appdata.mon && appdata.mon[monKey]) return progMon();
  if (!calYM) calYM = today().slice(0, 7);
  if (calSport) return calSportPage();
  const [y, m] = calYM.split('-').map(Number), first = new Date(y, m - 1, 1), n = new Date(y, m, 0).getDate();
  const lead = (first.getDay() + 6) % 7, td = today(), sel = calPick(), planned = calYM >= td.slice(0, 7) ? fitOpen(td, calYM + '-31') : [];
  const shift = calShift, sl = calSlide && motionOn() ? ' slide-' + calSlide : ''; calSlide = '';
  const cells = [], count = {};
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'cell off' }));
  for (let d = 1; d <= n; d++) {
    const iso = calYM + '-' + String(d).padStart(2, '0'), ent = dayEntries(iso), nd = dayLocked(iso) ? null : dayDoc(iso), oddN = nd && (nd.sig || []).some(x => x === 'odd' || x === 'flag'), pl = planned.filter(x => x.date === iso);
    ent.forEach(x => { const k = sportKey(x.s); count[k] = (count[k] || 0) + 1; });
    cells.push(h('button', { class: 'cell' + (iso === td ? ' today' : '') + (ent.length ? ' has' : '') + (iso === sel ? ' sel' : ''), 'aria-pressed': iso === sel ? 'true' : 'false', 'aria-label': dayTitle(iso) + (ent.length ? ', ' + fitWord(ent.length) : pl.length ? ', geplant' : ''), onclick: () => { calDay = iso; render(); } },
      h('span', { class: 'dn' }, String(d)), h('span', { class: 'marks' }, ent.slice(0, 3).map(x => h('i', { class: 'm ' + x.s })), pl.slice(0, 3 - Math.min(3, ent.length)).map(x => h('i', { class: 'm plan ' + x.sport })), oddN ? h('i', { class: 'm night' }) : null)));
  }
  const left = [
    h('div', { class: 'row spread' }, iconBtn('left', 'Monat zurück', () => shift(-1), 'bare'), h('h1', { class: 'month' }, first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' })), iconBtn('right', 'Monat vor', () => shift(1), 'bare')),
    h('div', { class: 'metas center' }, Object.keys(SPORT).filter(k => count[k]).map(k => h('button', { class: 'meta calcount ' + k, 'data-vt': 'cs:' + k, 'aria-label': SPORT[k][1] + ': ' + fitWord(count[k]) + ' ansehen', onclick: () => openSport(k) }, icon(SPORT[k][0]), String(count[k]), icon('right', 'faint')))),
    h('div', { class: 'cal head' }, ['M', 'D', 'M', 'D', 'F', 'S', 'S'].map(x => h('span', {}, x))),
    h('div', { class: 'cal swipebox' + sl }, cells)];
  const right = [sel ? h('section', { class: 'calday', 'aria-live': 'polite' }, h('div', { class: 'kicker sep' }, dayTitle(sel)), dayList(sel)) : null, monCalTile(calYM)];
  return h('div', { class: 'page' + (desk() ? ' pg2' : '') }, desk() ? [h('div', { class: 'col' }, left), h('div', { class: 'col side' }, right)] : [left, right]);
}
function showDay(iso) { sheet(dayTitle(iso), dayList(iso)); }

/* Ein Monat einer Sportart: Zahlen, Verlauf und Einheiten; ist der Monat vorbei, dazu Highlights und Erkenntnisse aus dem Repo
   (scripts/month_sports.py, `msp`). Was im nächsten Monat anders werden soll, steht im Monatsrückblick. */
function openSport(k) { calSport = k; calBackY = null; show('calendar', 'cs:' + k); }
function closeSport() { const k = calSport; calSport = null; calBackY = null; show('calendar', 'cs:' + k); }
function sportMonth(k, ym) { const [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate(), out = []; for (let d = 1; d <= n; d++) { const iso = ym + '-' + String(d).padStart(2, '0'); dayEntries(iso).forEach(x => { if (sportKey(x.s) === k) out.push({ iso, d, x }); }); } return out; }
function sportBars(k, ym, list, bars) {      // je Einheit ein Balken an ihrem Tag; Lauf und Rad nach Zonen, Kraft nach Beinen und Oberkörper
  const [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate(), W = 340, H = 112, B = 16, T = 14, cw = W / n, top = Math.max(1, ...bars.map(b => b[1])), yy = (v) => v / top * (H - B - T), bw = 8;
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg spbars', role: 'img', 'aria-label': 'Einheiten im Monat, ' + (k === 'strength' ? 'Arbeitssätze' : 'Minuten') + ' je Tag' }, svg('line', { x1: 0, x2: W, y1: H - B + 0.5, y2: H - B + 0.5, class: 'grid' }),
    [1, 8, 15, 22, 29].filter(d => d <= n).map(d => svg('text', { x: ((d - 0.5) * cw).toFixed(1), y: H - 3, class: 'ax mid' }, d + '.')),
    bars.map(b => { const parts = k === 'strength' ? [[b[1] - b[2], 'k-up'], [b[2], 'k-leg']] : b.length === 5 ? [[b[2], 'z1'], [b[3], 'z2'], [b[4], 'z3']] : [[b[1], 'none']], sum = parts.reduce((q, p) => q + p[0], 0) || 1, x = (b[0] - 0.5) * cw - bw / 2; let at = H - B;
      return [parts.filter(p => p[0] / sum >= 0.02).map(([v, c]) => { const hh = Math.max(1.5, yy(b[1] * v / sum)); at -= hh; return svg('rect', { x: x.toFixed(1), y: at.toFixed(1), width: bw, height: Math.max(1, hh - 1).toFixed(1), rx: 2, class: c }); }), b[1] === top ? svg('text', { x: Math.max(16, Math.min(W - 16, x + bw / 2)).toFixed(1), y: (at - 4).toFixed(1), class: 'ax mid on' }, k === 'strength' ? String(b[1]) : durText(b[1])) : null]; }));
  el.addEventListener('click', (ev) => { const q = el.getBoundingClientRect(), d = (ev.clientX - q.left) / q.width * n + 0.5, near = list.slice().sort((a, b) => Math.abs(a.d - d) - Math.abs(b.d - d))[0]; if (near && Math.abs(near.d - d) <= 1.5) { const c = document.querySelector('[data-u="' + near.iso + '"]'); if (c) { c.scrollIntoView({ block: 'center', behavior: motionOn() ? 'smooth' : 'auto' }); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } } });
  return el;
}
function liftBars(list) {           // Veränderung je Übung um die Mitte; grün und gelb erst ab 4 %
  const top = Math.max(10, ...list.map(x => Math.min(30, Math.abs(x[1]))));
  return h('div', { class: 'lbars' }, list.map(([n, v]) => { const w = Math.min(30, Math.abs(v)) / top * 50, r = svg('rect', { x: (v < 0 ? 50 - w : 50).toFixed(1), y: 1, width: Math.max(0.8, w).toFixed(1), height: 8, rx: 1.5, class: v >= 4 ? 'ok' : v <= -4 ? 'low' : 'mid' });
    return h('button', { class: 'lbar', 'aria-label': n + ': ' + deNum(v) + ' Prozent', onclick: calGo(() => { exName = n; backTo = 'calendar'; show('exercise'); }) }, h('span', { class: 'lb-n' }, n), svg('svg', { viewBox: '0 0 100 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('line', { x1: 50, x2: 50, y1: 0, y2: 10, class: 'mid0' }), r), h('span', { class: 'lb-v' }, (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(Math.round(v)) + ' %')); }));
}
let liftAll = false;
function calSportPage() {
  const k = calSport, ym = calYM, final = ym < today().slice(0, 7), all = (appdata && appdata.msp) || {}, md = all[ym] || {}, d = md[k] || {}, list = sportMonth(k, ym), pm = addDays(ym + '-01', -1).slice(0, 7), old = final && pm >= calRange()[0] ? sportMonth(k, pm) : [];
  const sum = (l, f) => l.reduce((a, q) => a + (f(q.x) || 0), 0), sets = (q) => q && q.bars ? q.bars.reduce((a, b) => a + b[1], 0) : 0, long = (l) => Math.max(0, ...l.map(q => q.x.k || 0)), sl = calSlide && motionOn() ? ' slide-' + calSlide : ''; calSlide = '';
  const cmp = (now, was, u, f) => { if (!old.length || !final) return null; const q = now - was; return Math.abs(q) < (f === 'km' ? 0.5 : 1) ? null : h('div', { class: 'small muted' }, (q > 0 ? '+' : '−') + (f === 'h' ? hm(Math.abs(q)) : deNum(Math.round(Math.abs(q) * (f === 'km' ? 10 : 1)) / (f === 'km' ? 10 : 1))) + (u || '') + ' zu ' + MONS[Number(pm.slice(5)) - 1]); };
  const num = (v, l, c) => h('div', {}, h('strong', {}, v), h('span', { class: 'small muted' }, l), c), min = [sum(list, x => x.m), sum(old, x => x.m)], km = [sum(list, x => x.k), sum(old, x => x.k)], r1 = (v) => deNum(Math.round(v * 10) / 10);
  const nums = k === 'strength' ? [num(String(list.length), list.length === 1 ? 'Einheit' : 'Einheiten', cmp(list.length, old.length)), sets(d) ? num(String(sets(d)), 'Arbeitssätze', cmp(sets(d), sets((all[pm] || {})[k]))) : null, min[0] ? num(hm(min[0]) + ' h', 'Training', min[1] ? cmp(min[0], min[1], ' h', 'h') : null) : null]
    : k === 'run' ? [num(r1(km[0]) + ' km', 'gelaufen', cmp(km[0], km[1], ' km', 'km')), num(String(list.length), list.length === 1 ? 'Lauf' : 'Läufe', cmp(list.length, old.length)), num(deNum(long(list)) + ' km', 'längster', cmp(long(list), long(old), ' km', 'km'))]
    : k === 'ride' ? [num(hm(min[0]) + ' h', 'im Sattel', cmp(min[0], min[1], ' h', 'h')), num(r1(km[0]) + ' km', 'gefahren', cmp(km[0], km[1], ' km', 'km')), num(String(list.length), list.length === 1 ? 'Fahrt' : 'Fahrten', cmp(list.length, old.length))] : [num(String(list.length), 'Aktivitäten'), min[0] ? num(hm(min[0]) + ' h', 'Dauer') : null];
  const [lo, hi] = calRange(), pill = (n) => { const q = new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)) - 1 + n, 1), id = q.getFullYear() + '-' + String(q.getMonth() + 1).padStart(2, '0'); return id < lo || id > today().slice(0, 7) ? null : h('button', { class: 'pill monsw', 'aria-label': monthName(q.getMonth() + 1), onclick: () => { liftAll = false; calShift(n); window.scrollTo(0, 0); } }, n < 0 ? icon('left') : null, MONS[q.getMonth()], n > 0 ? icon('right') : null); };
  const zones = (d.bars || []).some(b => b.length === 5), plain = k !== 'strength' && (d.bars || []).some(b => b.length !== 5), lifts = d.lift || [], shown = liftAll || lifts.length <= 8 ? lifts : lifts.slice(0, 4).concat(lifts.slice(-4)), back = final && appdata && appdata.mon && appdata.mon[ym];
  return h('div', { class: 'page' }, h('div', { class: 'row' }, iconBtn('left', 'Zurück', closeSport, 'bare'), h('div', { class: 'grow', 'data-vt': 'cs:' + k }, h('h1', { class: 'exname' }, SPORT[k][1]), h('div', { class: 'small muted' }, monthName(Number(ym.slice(5))) + ' ' + ym.slice(0, 4))), pill(-1), pill(1)),
    h('div', { class: 'swipebox' + sl }, !list.length ? h('p', { class: 'muted' }, 'In diesem Monat nichts.') : [
      h('section', { class: 'allcard' }, h('div', { class: 'spnums' }, nums), md.off ? h('div', { class: 'metas' }, chip('flag', md.off + (md.off === 1 ? ' Tag' : ' Tage') + ' weg, krank oder reduziert')) : null,
        (d.bars || []).length > 1 ? [sportBars(k, ym, list, d.bars), h('div', { class: 'hmleg' }, (k === 'strength' ? [['k-up', 'Oberkörper'], ['k-leg', 'Beine']] : (zones ? [['z1', 'locker'], ['z2', 'mittel'], ['z3', 'hart']] : []).concat(plain ? [['none', 'ohne Zonen']] : [])).map(([c, l]) => h('span', {}, h('i', { class: c }), l)), h('span', {}, k === 'strength' ? 'Arbeitssätze' : 'Dauer'))] : null),
      (d.hi || []).length ? h('section', { class: 'allcard' }, h('h2', {}, 'Highlights'), d.hi.map(x => h('div', { class: 'monhi' }, h('span', { class: 'hl-ic sm ' + (k === 'strength' ? '' : k) }, icon(x[0])), h('span', { class: 'grow' }, x[1], h('div', { class: 'small muted' }, x[2])), h('strong', {}, x[3])))) : null,
      (d.f || []).length ? h('section', { class: 'allcard' }, h('h2', {}, 'Erkenntnisse'), h('div', { class: 'spf' }, d.f.map(f => dayRow(f[0], f[1], null, f[2])))) : null,
      lifts.length ? allCard('Übungen gegen vorher', ['Bestes e1RM des Monats gegen den letzten Monat davor mit dieser Übung. Gezählt sind Übungen, die an mindestens zwei Tagen dran waren.', 'Farbig ab 4 %. Selbst ein echter Maximalkrafttest streut in Studien um rund 4 %.'], liftBars(shown), shown.length < lifts.length ? h('p', { class: 'center' }, h('button', { class: 'link', onclick: () => { liftAll = true; const at = window.scrollY; render(); window.scrollTo(0, at); } }, 'Alle ' + lifts.length + ' zeigen')) : null) : null,
      h('div', { class: 'kicker sep' }, k === 'run' ? 'Läufe' : k === 'ride' ? 'Fahrten' : k === 'other' ? 'Aktivitäten' : 'Einheiten'), list.slice().reverse().map(q => { const c = entryCard(q.x, q.iso, true); c.dataset.u = q.iso; return c; }),
      back ? monCalTile(ym) : null]));
}

// ---------- Verlauf ----------
function trendOf(hst) {            // laufen beide Bereiche nebeneinander, zählt nur der letzte: schwere Sätze ergeben ein anderes e1RM als leichte
  let a = hst.filter(s => s.e != null).slice(-6); const b = a.length ? bandOfDay(a[a.length - 1]) : null, own = a.filter(s => bandOfDay(s) === b); if (own.length >= 3) a = own;
  const p = a; if (p.length < 2) return null; const d = p[p.length - 1].e - p[0].e; return { pts: p.map(s => s.e), dir: d > 0.5 ? 'up' : d < -0.5 ? 'dn' : 'flat' }; }
function spark(vals) {
  const W = 56, H = 22, lo = Math.min(...vals), hi = Math.max(...vals), sp = hi - lo || 1;
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'spark', 'aria-hidden': 'true' }, svg('polyline', { points: vals.map((v, i) => (2 + i * (W - 4) / (vals.length - 1)).toFixed(1) + ',' + (H - 3 - (v - lo) / sp * (H - 6)).toFixed(1)).join(' ') }));
}
function pbar(cls, w, l) { const el = h('i', { class: cls }); el.style.width = Math.max(0, Math.min(100, w)).toFixed(1) + '%'; if (l != null) el.style.left = Math.max(0, Math.min(100, l)).toFixed(1) + '%'; return el; }     // Breite über das Element setzen, nicht als style-Attribut (CSP)
function gIcon(g, cls) { return h('span', { class: 'gic ' + (cls || '') }, icon('g_' + (GROUPS[g] ? g : 'other'))); }
function weekSums(sport, n, pick) {      // Summen der letzten n Wochen (Mo–So), älteste zuerst
  const mon = mondayOf(today()), out = [];
  for (let i = n - 1; i >= 0; i--) { let v = 0; for (let d = 0; d < 7; d++) dayEntries(addDays(mon, -7 * i + d)).forEach(x => { if (x.s === sport) v += pick(x) || 0; }); out.push(v); }
  return out;
}
function recentBests() {           // e1RM-Höchstwerte der letzten 30 Tage, neueste zuerst
  const since = addDays(today(), -30), out = [];
  for (const n of exNames()) { const hst = exHistory(n).filter(x => x.e != null); if (hst.length < 4) continue;
    let best = hst[0]; for (const x of hst) if (x.e > best.e) best = x;
    if (best.d >= since && best !== hst[0]) out.push({ n, v: best.e, d: best.d }); }
  return out.sort((a, b) => b.d.localeCompare(a.d)).slice(0, 5);
}
function progHub() {
  const k4 = weekSums('strength', 8, () => 1), r4 = weekSums('run', 8, x => x.k), b4 = weekSums('ride', 8, x => x.m), sum4 = (a) => a.slice(-4).reduce((x, y) => x + y, 0);
  const tile = (ic, cls, title, val, unit, vals, go, key) => h('button', { class: 'ptile', 'aria-label': title + ' ansehen', 'data-vt': key, onclick: go },
    h('span', { class: 'badge-ic ' + cls }, icon(ic)),
    h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, title), h('div', { class: 'pt-v' }, val, h('span', { class: 'tc-u' }, unit))),
    vals.some(v => v > 0) ? miniBars(vals) : null, icon('right', 'faint'));
  const bests = recentBests();
  return h('div', { class: 'page' }, h('h1', {}, 'Fortschritt'),
    insHubTile(),
    allHubTile(),
    goalsTile(),
    medalTile(),
    h('div', { class: 'kicker sep' }, 'Letzte 4 Wochen'),
    tile('dumbbell', '', 'Kraft', String(sum4(k4)), 'Einheiten', k4, () => { prog = { lvl: 'strength', g: '', sport: prog.sport }; nav('prog:strength'); }, 'prog:strength'),
    tile('run', 'run', 'Lauf', deNum(Math.round(sum4(r4) * 10) / 10), 'km', r4, () => { prog = { lvl: 'sport', g: '', sport: 'run' }; spMetric = ''; spPick = null; fcOn = false; nav('prog:run'); }, 'prog:run'),
    tile('bike', 'ride', 'Rad', deNum(Math.round(sum4(b4) / 6) / 10), 'h', b4, () => { prog = { lvl: 'sport', g: '', sport: 'ride' }; spMetric = ''; spPick = null; nav('prog:ride'); }, 'prog:ride'),
    (() => { const dd = dailyData().filter(x => x.ready != null), l = dd[dd.length - 1]; return dd.length ? tile('heart', 'well', 'Befinden', String(l.ready), 'Readiness', dd.slice(-8).map(x => x.ready), () => { prog = { lvl: 'well', g: '', sport: prog.sport }; wellPick = null; nav('prog:well'); }, 'prog:well') : null; })(),
    desk() && yearDoc() ? [h('div', { class: 'hubcol' }, gearHubTile()), h('div', { class: 'hubcol' }, h('div', { class: 'kicker sep' }, 'Rückblick'), yearHubTile())]
      : [gearHubTile(), yearDoc() ? h('div', { class: 'kicker sep' }, 'Rückblick') : null, yearHubTile()],
    bests.length ? [h('div', { class: 'kicker sep' }, 'Neue Bestwerte'), h('div', { class: 'plist' }, bests.map(x => h('button', { class: 'prow', 'aria-label': 'Bestwert ' + x.n, onclick: () => { exName = x.n; backTo = 'exercises'; exPick = x.d; exMetric = 'e1rm'; exRange = 0; show('exercise'); } },
      h('span', { class: 'hl-ic sm' }, icon('trophy')), h('span', { class: 'grow' }, x.n), h('span', { class: 'nowrap' }, h('strong', {}, deNum(x.v)), h('span', { class: 'small muted' }, ' kg · ' + shortDate(x.d))))))] : null);
}
function miniBars(vals) {
  const W = 64, H = 30, hi = Math.max(...vals, 1e-9), bw = W / vals.length;
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'minibars', 'aria-hidden': 'true' }, vals.map((v, i) => svg('rect', { x: (i * bw + 1.5).toFixed(1), y: (H - Math.max(2, v / hi * H)).toFixed(1), width: (bw - 3).toFixed(1), height: Math.max(2, v / hi * H).toFixed(1), rx: 2, class: i === vals.length - 1 ? 'cur' : '' })));
}
function volumeCard(weekId, withBody) {            // Sätze je Muskel aus dem Repo (scripts/volume.py, Sekundärmuskel halb), gegen den Zielbereich
  const data = (cockpit && cockpit.data) || {}, meta = data['cockpit/meta'], targets = (data['cockpit/strength'] || {}).targets || [];
  const ids = Object.keys(data).filter(k => k.startsWith('weeks/')).sort(), curId = weekId ? 'weeks/' + weekId : meta ? 'weeks/' + meta.currentWeek : ids[ids.length - 1];
  let doc = data[curId]; const ci = ids.indexOf(curId);
  if (!weekId && (!doc || !doc.hardSets) && ci > 0) doc = data[ids[ci - 1]];
  if (!doc || !doc.vol || !targets.length) return null;
  const rows = targets.filter(t => t.lo != null || doc.vol[t.k]).map(t => ({ t, v: doc.vol[t.k] || 0 })), top = Math.max(...rows.map(r => Math.max(r.v, r.t.hi || r.t.lo || 0)), 1);
  return h('div', {}, withBody ? bodyCard(doc, targets) : null, h('div', { class: 'volcard' }, h('div', { class: 'kicker' }, 'Sätze je Muskel · ' + (doc.id || '').replace(/^\d{4}-KW/, 'KW ') + (doc === data[curId] ? '' : ' (letzte Woche)')),
    rows.map(({ t, v }) => { const ok = t.lo == null ? '' : v >= t.lo ? ' ok' : ' low';
      return h('div', { class: 'volrow' }, h('span', { class: 'vol-l' }, t.label), h('span', { class: 'vol-bar' },
        t.lo != null ? pbar('vol-goal', ((t.hi || top) - t.lo) / top * 100, t.lo / top * 100) : null,
        pbar('vol-fill' + ok, v / top * 100)), h('span', { class: 'vol-v' }, deNum(v))); }),
    h('div', { class: 'small muted vol-n' }, 'Hell hinterlegt: Zielbereich je Woche.')));
}
function exRow(x, zones) {
  const tr = trendOf(exHistory(x.n)), z = zoneOf(x.n);
  return h('div', { class: 'prow', 'data-vt': 'ex:' + x.n },
    h('button', { class: 'grow rowmain', onclick: () => { exName = x.n; backTo = 'exercises'; exPick = null; show('exercise', 'ex:' + x.n); } }, x.n),
    tr ? [spark(tr.pts), stallOf(x.n) ? h('span', { class: 'stkr', role: 'img', 'aria-label': 'Stockt' }, icon('flat')) : icon(tr.dir, 'tr ' + tr.dir)] : null,
    zones.length ? h('button', { class: 'tag ztag' + (z ? '' : ' none'), 'aria-label': 'Bereich von ' + x.n + (z ? ': ' + z : ' festlegen'), onclick: () => placeSheet(x.n) }, z || '+') : null);
}
function progStrength() {
  const items = exNames().map(n => ({ n, last: lastSession(n), g: groupOf(n) })).filter(x => x.last), zones = ((appdata && appdata.places) || {})[gymNow()] || [];
  const body = h('div', {}), q = h('input', { type: 'search', placeholder: 'Übung suchen', 'aria-label': 'Übung suchen', value: exQuery, autocomplete: 'off' });
  const draw = () => {
    exQuery = q.value; const t = q.value.trim().toLowerCase();
    if (t) { body.replaceChildren(h('div', { class: 'plist' }, items.filter(x => x.n.toLowerCase().includes(t)).sort((a, b) => b.last.d.localeCompare(a.last.d)).map(x => exRow(x, zones)))); return; }
    body.replaceChildren(h('div', {}, volumeCard(null, true), timeTile(), h('div', { class: 'kicker sep' }, 'Muskelgruppen'),
      h('div', { class: 'gtiles' }, Object.keys(GROUPS).filter(g => items.some(x => x.g === g)).map(g => { const its = items.filter(x => x.g === g), trs = its.map(x => trendOf(exHistory(x.n))).filter(Boolean), up = trs.filter(x => x.dir === 'up').length, dn = trs.filter(x => x.dir === 'dn').length;
        return h('button', { class: 'gtile', 'aria-label': GROUPS[g] + ', ' + its.length + ' Übungen', 'data-vt': 'grp:' + g, onclick: () => { prog = { lvl: 'group', g, sport: prog.sport }; exZone = ''; nav('grp:' + g); } },
          gIcon(g, 'lg'), h('div', { class: 'gt-t' }, GROUPS[g]), h('div', { class: 'small muted' }, its.length + ' Übungen'),
          h('div', { class: 'gt-tr' }, up ? h('span', { class: 'up' }, icon('up'), String(up)) : null, dn ? h('span', { class: 'dn' }, icon('dn'), String(dn)) : null)); }))));
  };
  q.addEventListener('input', draw); draw();
  return h('div', { class: 'page' }, h('div', { class: 'row', 'data-vt': 'prog:strength' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; exQuery = ''; nav('prog:strength'); }, 'bare'), h('h1', { class: 'exname grow' }, 'Kraft')),
    items.length ? q : h('p', { class: 'muted' }, 'Noch kein Verlauf.'), body);
}
function progGroup() {
  const g = prog.g, zones = ((appdata && appdata.places) || {})[gymNow()] || [];
  const items = exNames().map(n => ({ n, last: lastSession(n), g: groupOf(n) })).filter(x => x.last && x.g === g).sort((a, b) => b.last.d.localeCompare(a.last.d));
  const shown = items.filter(x => !exZone || (exZone === '?' ? !zoneOf(x.n) : zoneOf(x.n) === exZone));
  return h('div', { class: 'page' }, h('div', { class: 'row', 'data-vt': 'grp:' + g }, iconBtn('left', 'Zurück', () => { prog.lvl = 'strength'; nav('grp:' + g); }, 'bare'), gIcon(g), h('h1', { class: 'exname grow' }, GROUPS[g] || 'Übungen')),
    zones.length ? h('div', { class: 'gfilter' }, zones.concat(['?']).map(z => h('button', { class: 'gchip' + (exZone === z ? ' on' : ''), 'aria-label': z === '?' ? 'Ohne Bereich' : 'Bereich ' + z, 'aria-pressed': exZone === z ? 'true' : 'false', onclick: () => { exZone = exZone === z ? '' : z; render(); } }, icon('pin'), z))) : null,
    h('div', { class: 'plist' }, shown.map(x => exRow(x, zones))));
}
function durText(min) { min = Math.round(min); return min > 90 ? Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0') + ' h' : min + '′'; }
function paceText2(minPerKm) { const sec = Math.round(minPerKm * 60); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
function barChart(vals, labels, fmt) {
  const W = 320, H = 130, T = 18, B = 20, n = vals.length, hi = Math.max(...vals, 1e-9), bw = W / n, y = (v) => T + (1 - v / hi) * (H - T - B);
  const imax = vals.indexOf(Math.max(...vals));
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart bars' + (fresh('bc:' + vals.length + (labels ? labels[0] : '')) ? ' rv-x' : ''), role: 'img', 'aria-label': 'Wochenwerte, zuletzt ' + fmt(vals[n - 1]) },
    vals.map((v, i) => svg('rect', { x: (i * bw + 3).toFixed(1), y: (v > 0 ? y(v) : H - B - 2).toFixed(1), width: (bw - 6).toFixed(1), height: (v > 0 ? H - B - y(v) : 2).toFixed(1), rx: 3, class: 'bar' + (i === n - 1 ? ' cur' : '') })),
    [...new Set([imax, n - 1])].filter(i => vals[i] > 0).map(i => svg('text', { x: (i * bw + bw / 2).toFixed(1), y: (y(vals[i]) - 4).toFixed(1), class: 'lbl mid' }, fmt(vals[i]))),
    svg('text', { x: 3, y: H - 4, class: 'lbl' }, labels[0]), svg('text', { x: W - 3, y: H - 4, class: 'lbl end' }, labels[n - 1]));
}
function sportSessions(sport) {    // Messwerte je Einheit aus dem Repo (cockpit/endurance), sonst aus dem Tagesverlauf
  const en = (cockpit && cockpit.data && cockpit.data['cockpit/endurance']) || {}, out = [];
  if (sport === 'run' && en.runs) en.runs.forEach(r => out.push({ d: r[0], km: r[1], min: r[2], hr: r[3] || null, limit: r[4] }));
  else if (sport === 'ride' && en.rides) en.rides.forEach(r => out.push({ d: r[0], km: r[1], min: r[2], hr: r[3] || null, w: r[4] || null }));
  const have = new Set(out.map(x => x.d));
  for (const d of allDates()) if (!have.has(d)) dayEntries(d).forEach(x => { if (x.s === sport && (x.m || x.k)) out.push({ d, km: x.k != null ? x.k : null, min: x.m != null ? x.m : null, hr: null }); });
  if (sport === 'run') out.forEach(x => { const e = dayEntries(x.d).find(y => y.s === 'run' && y.fo); if (e) x.fo = 3600 / e.fo; });
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
/* Laufform und Halbmarathon (scripts/run_form.py im Repo, appdata.run): Das Urteil vergleicht die letzten sechs Wochen mit den
   sechs davor und sagt nur dann „schneller“ oder „langsamer“, wenn der Unterschied größer ist als die Streuung der Läufe.
   Die Halbmarathon-Spanne gibt es erst nach einem 30-min-Lauftest und nur zwölf Wochen lang (Vorschlag im Projektplan, noch nicht von John bestätigt). */
function runDoc() { return (appdata && appdata.run) || {}; }
function clock5(min) { return Math.floor(min / 60) + ':' + String(min % 60).padStart(2, '0'); }
function formCard() {
  const f = runDoc().form; if (!f) return h('p', { class: 'muted small center' }, 'Pace bei Puls 138 · Linie: Schnitt über 6 Wochen');
  const V = { up: ['up', 'schneller', 'up'], down: ['dn', 'langsamer', 'dn'], same: ['flat', 'gleich', ''] }[f.v];
  return h('button', { class: 'pcard formcard', 'aria-label': 'Laufform ' + paceText2(f.now / 60) + ' pro Kilometer bei Puls 138' + (V ? ', ' + V[1] : '') + ', Erklärung', onclick: () => sheet('Laufform',
      h('p', {}, 'So schnell läufst du im Schnitt bei Puls 138, aus ' + f.n + ' lockeren Läufen der letzten sechs Wochen.'),
      f.was ? h('p', {}, 'Die sechs Wochen davor: ' + paceText2(f.was / 60) + ' aus ' + f.m + ' Läufen. ' + (f.v === 'same' ? 'Der Unterschied ist kleiner als die normale Streuung (± ' + f.err + ' s), also noch kein Trend.' : 'Der Unterschied von ' + Math.abs(f.diff) + ' s ist größer als die normale Streuung (± ' + f.err + ' s).')) : h('p', {}, 'Für einen Vergleich fehlen noch Läufe aus den sechs Wochen davor.'),
      h('p', {}, 'Jeder Punkt ist ein Lauf ohne die ersten zehn Minuten und ohne Pausen. Harte Läufe zählen nicht mit. Wetter, Untergrund und Müdigkeit verschieben einzelne Punkte.')) },
    h('div', { class: 'row spread' }, h('div', {}, h('div', { class: 'iv' }, paceText2(f.now / 60), h('i', {}, '/km bei Puls 138')), h('div', { class: 'small muted' }, 'Schnitt über 6 Wochen' + (f.was ? ' · davor ' + paceText2(f.was / 60) : ''))),
      V ? h('span', { class: 'delta ' + V[2] }, icon(V[0]), V[1]) : icon('info', 'faint')));
}
function hmCard(short) {            // short: auf der Zielseite steht der längste Lauf schon im Graphen
  const r = runDoc(), m = r.hm, l = r.long; if (!m || !r.test || m.until < today()) return null;
  const t = r.test, dt = shortDate(t.d) + t.d.slice(2, 4);
  return [h('div', { class: 'kicker sep' }, short ? 'Prognose' : 'Halbmarathon'), h('button', { class: 'pcard formcard', 'aria-label': 'Halbmarathon etwa ' + clock5(m.lo) + ' bis ' + clock5(m.hi) + ' Stunden, Faustformel, Erklärung', onclick: () => sheet('Halbmarathon',
      h('p', {}, 'Lauftest am ' + dt + ': ' + deNum(Math.round(t.m / 10) / 100) + ' km in ' + Math.round(t.s / 60) + ' Minuten. Daraus rechnet eine Faustformel (Riegel) die Zeit für 21,1 km hoch.'),
      h('p', {}, 'Es ist eine Spanne, weil die Formel an Läufern mit mehr Wochenkilometern geprüft wurde. Mit wenig Umfang verliert man auf der langen Strecke meist mehr Zeit.'),
      h('p', {}, 'Sie sagt nichts darüber, ob deine Beine die Distanz tragen. Das zeigt der längste Lauf. Nach zwölf Wochen ohne neuen Test verschwindet die Prognose.')) },
    h('div', { class: 'row spread' }, h('div', { class: 'iv' }, clock5(m.lo) + '–' + clock5(m.hi), h('i', {}, 'h')), h('span', { class: 'tag' }, 'Faustformel')),
    l && !short ? [h('div', { class: 'gbar' }, pbar('gbar-f run', Math.min(100, l[0] / 21.1 * 100))), h('div', { class: 'row spread small muted' }, h('span', {}, 'Längster Lauf ' + deNum(Math.round(l[0] * 10) / 10) + ' km'), h('span', {}, '21,1 km'))] : null)];
}
/* Schwelle und FTP aus den eigenen Tests (scripts/thresholds.py im Repo, appdata.thr): Werte, Fälligkeit und Zonenvorschlag
   kommen fertig von dort. Schätzungen der Uhr stehen hier nicht; ohne Test sagt die Karte, dass die Zonen geschätzt sind. */
function thrCard(sport) {
  const o = appdata && appdata.thr && appdata.thr[sport]; if (!o) return null;
  const run = sport === 'run', ts = o.t || [], last = ts[ts.length - 1], due = !!last && !!o.due && o.due <= today(), unit = run ? 'bpm' : 'W', nx = o.next && !(o.next.d && o.next.d < today()) ? o.next : null;
  const when = nx ? (nx.d ? dayWord(nx.d) : 'KW ' + Number(nx.w.slice(-2))) : '', pace = (x) => paceText2(x.s / 60);
  const info = () => sheet(run ? 'Schwelle' : 'FTP', h('div', { class: 'facts' }, [
    ['gauge', run ? 'Der Puls, den du etwa eine Stunde lang hart durchhältst. Er trennt Zone 2 von Zone 3.' : 'Die Leistung, die du etwa eine Stunde lang hart durchhältst. Sie trennt Zone 2 von Zone 3.'],
    ['timer', run ? 'Gemessen im 30-min-Lauftest: der Schnitt der letzten 20 Minuten. Die Schätzung der Uhr zählt hier nicht.' : 'Gerechnet aus dem FTP-Test: 95 % deiner besten 20 Minuten.'],
    ['calendar', 'Nach zwölf Wochen ist ein neuer Test fällig.'], ['check', 'Neue Zonen gelten erst, wenn du zugestimmt hast.']].map(([ic, t]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, t)))));
  const W = 340, a = 150, b = 262, z = (c, x0, x1, l) => [svg('rect', { class: c, x: x0, y: 0, width: x1 - x0 - 2, height: 18, rx: 4 }), svg('text', { class: 'zl', x: (x0 + x1) / 2 - 1, y: 13 }, l)];
  const note = !last ? 'Zonen geschätzt' : o.sug ? 'Vorschlag aus dem Test: ' + o.sug[0] + ' und ' + o.sug[1] + ' ' + unit + '. Gilt, sobald du zustimmst.' : 'Zonen aus dem Test';
  const tag = !last ? (when ? ['calendar', 'Test ' + when, ''] : ['calendar', 'Test offen', '']) : due ? ['info', 'Test fällig' + (when ? ': ' + when : ''), 'warn'] : ['check', 'gemessen', 'up'];
  return [h('div', { class: 'kicker sep' }, run ? 'Schwelle' : 'FTP'), h('button', { class: 'pcard formcard thrcard', 'aria-label': (run ? 'Schwelle ' : 'FTP ') + (last ? (run ? last.hr : last.w) + ' ' + unit : 'noch nicht gemessen') + ', ' + tag[1] + ', Erklärung', onclick: info },
    h('div', { class: 'row spread' }, h('div', {}, h('div', { class: 'iv' }, last ? [String(run ? last.hr : last.w), h('i', {}, unit)] : 'Noch kein Test'), last ? h('div', { class: 'small muted' }, (run ? pace(last) + ' /km im Test' : last.p20 ? 'beste 20 min ' + last.p20 + ' W' : 'FTP-Test') + ' · ' + shortDate(last.d) + last.d.slice(2, 4)) : null), h('span', { class: 'delta ' + tag[2] }, icon(tag[0]), tag[1])),
    ts.length > 1 ? thrLine(ts, run) : null,
    svg('svg', { viewBox: '0 0 ' + W + ' 34', class: 'chart thrz', role: 'img', 'aria-label': 'Z1 bis ' + o.zn[0] + ', Z2 bis ' + o.zn[1] + ' ' + unit }, z('z1', 0, a, 'Z1'), z('z2', a, b, 'Z2'), z('z3', b, W + 2, 'Z3'), svg('text', { class: 'lbl mid', x: a - 1, y: 32 }, String(o.zn[0])), svg('text', { class: 'lbl mid', x: b - 1, y: 32 }, o.zn[1] + ' ' + unit)),
    h('div', { class: 'small muted' }, note))];
}
function thrLine(ts, run) {         // Verlauf über alle Tests: höher = schneller bzw. mehr Watt
  const v = ts.map(x => run ? 1000 / x.s : x.w), t = ts.map(x => Date.parse(x.d + 'T12:00')), W = 340, H = 74, lo = Math.min(...v), hi = Math.max(...v), sp = hi - lo || 1, sx = t[t.length - 1] - t[0] || 1;
  const X = (i) => (30 + (t[i] - t[0]) / sx * (W - 60)).toFixed(1), Y = (i) => (46 - (v[i] - lo) / sp * 24).toFixed(1), every = ts.length > 5 ? 2 : 1, show = (i) => (ts.length - 1 - i) % every === 0;
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart thrl ' + (run ? 'run' : 'ride'), role: 'img', 'aria-label': ts.map(x => shortDate(x.d) + ' ' + (run ? paceText2(x.s / 60) : x.w + ' W')).join(', ') },
    svg('polyline', { points: v.map((_, i) => X(i) + ',' + Y(i)).join(' ') }), ts.map((x, i) => [svg('circle', { cx: X(i), cy: Y(i), r: i === ts.length - 1 ? 5 : 3.5 }), show(i) ? svg('text', { class: 'lbl mid v', x: X(i), y: (+Y(i) - 9).toFixed(1) }, run ? paceText2(x.s / 60) : String(x.w)) : null, show(i) ? svg('text', { class: 'lbl mid', x: X(i), y: H - 4 }, shortDate(x.d)) : null]));
}
/* Technik-Wächter (scripts/run_style.py im Repo, appdata.run.style): Dort stehen Regeln, Grenzen und die Texte der Meldungen.
   Gemeldet werden nur Balance und Kadenz, erst nach zwei lockeren Läufen in Folge unter der Grenze. Die übrigen Werte hängen
   am Tempo und stehen deshalb nur gegen den Bereich, der bei diesem Tempo üblich ist; außerhalb ist weder gut noch schlecht. */
const STYLE = { cad: ['repeat', 'Kadenz', '', 0], bal: ['swap', 'Balance', '%', 1], gct: ['timer', 'Bodenkontakt', 'ms', 0], sl: ['route', 'Schrittlänge', 'cm', 0], vo: ['pulse', 'Vertikal', 'cm', 1] };
function styleDoc() { const s = runDoc().style; return s && s.m && s.runs ? s : null; }
function styleFmt(k, v) { const n = STYLE[k][3]; return n ? v.toFixed(n).replace('.', ',') : String(Math.round(v)); }
function styleAlert() { const s = styleDoc(), a = (s && s.alert) || []; return a.length && dayDiff(a[0].d, today()) <= 14 ? a : []; }
function styleInfo() {
  const s = styleDoc(), l = (s && s.lim) || {};
  sheet('Laufstil', h('div', { class: 'facts' }, [['gauge', 'Das Band ist dein üblicher Bereich bei diesem Tempo, aus den lockeren Läufen der sechs Wochen davor. Außerhalb heißt nur: anders als sonst.'],
    ['swap', 'Balance: Anteil des linken Fußes am Bodenkontakt. Bei 50 % stehen beide Füße gleich lang.'], ['timer', 'Bodenkontakt: So lange steht der Fuß je Schritt am Boden. Wird mit dem Tempo kürzer.'],
    ['route', 'Schrittlänge: Wächst mit dem Tempo. Kürzere Schritte sind nur bei gleichem Tempo ein Ziel, und das zeigt die Kadenz.'], ['pulse', 'Vertikal: So weit geht der Körper je Schritt auf und ab.'],
    l.cad && l.bal ? ['info', 'Gemeldet wird nur eine Balance unter ' + deNum(l.bal) + ' % oder eine Kadenz unter ' + l.cad + ', und erst nach zwei lockeren Läufen in Folge.'] : null].filter(Boolean).map(([ic, t]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, t)))));
}
function styleRow(k, [v, lo, hi], lim) {      // Band = üblich bei diesem Tempo, Strich = Grenze der Meldung, Punkt = dieser Lauf
  const [ic, l, unit] = STYLE[k], has = lo != null, W = 150, out = has && (v < lo || v > hi), low = lim != null && v < lim;
  const span = has ? hi - lo : 1, a = has ? Math.min(lo, v, lim != null ? lim : lo) - span * 0.25 : 0, b = has ? Math.max(hi, v) + span * 0.25 : 1, px = (z) => ((z - a) / (b - a) * W).toFixed(1);
  return h('div', { class: 'grow2', role: 'img', 'aria-label': l + ' ' + styleFmt(k, v) + ' ' + unit + (has ? ', üblich ' + styleFmt(k, lo) + ' bis ' + styleFmt(k, hi) : '') }, icon(ic), h('span', { class: 'gl' }, l),
    has ? svg('svg', { viewBox: '0 0 ' + W + ' 26', class: 'sibar', 'aria-hidden': 'true' }, svg('rect', { class: 'tr', x: 0, y: 7, width: W, height: 6, rx: 3 }), svg('rect', { class: 'bd', x: px(lo), y: 7, width: (px(hi) - px(lo)).toFixed(1), height: 6, rx: 3 }),
      lim != null ? svg('line', { class: 'mx', x1: px(lim), x2: px(lim), y1: 4, y2: 16 }) : null,
      svg('text', { x: px(lo), y: 24 }, styleFmt(k, lo)), svg('text', { x: px(hi), y: 24, class: 'e' }, styleFmt(k, hi)), svg('circle', { class: 'sdot' + (low ? ' low' : out ? ' out' : ''), cx: px(v), cy: 10, r: 5.5 })) : h('span', { class: 'grow' }),
    h('span', { class: 'gv' }, styleFmt(k, v), h('i', {}, ' ' + unit)));
}
function styleNote(a) { return h('div', { class: 'fact stylewarn' }, icon('info'), h('span', {}, h('strong', {}, a.t), h('br'), a.tip)); }
function recStyle(doc) {            // in der erledigten Einheit
  const s = styleDoc(), r = s && doc.sport === 'run' && s.runs[doc.id]; if (!r) return null;
  const ks = ['bal', 'gct', 'sl', 'vo'].filter(k => r[k]), cmp = ks.some(k => r[k].length > 1), al = styleAlert().filter(a => a.d === doc.date);
  return h('div', { class: 'pcard recgoal stylec' }, h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, 'Laufstil'), h('div', { class: 'row' }, h('span', { class: 'small muted' }, !r.bal ? 'ohne Brustgurt' : cmp ? 'üblich bei diesem Tempo' : 'ohne Vergleich'), iconBtn('info', 'Laufstil erklären', styleInfo, 'bare sm'))),
    al.map(styleNote), ks.map(k => styleRow(k, r[k], k === 'bal' && r[k].length > 1 ? s.lim.bal : null)));
}
function styleCard() {              // Fortschritt → Lauf: sechs Wochen gegen die sechs davor, umgerechnet auf ein Tempo
  const s = styleDoc(); if (!s || !s.m.length) return null; const al = styleAlert();
  const W = { up: ['up', 'mehr als davor'], down: ['dn', 'weniger als davor'], same: ['flat', 'kein klarer Unterschied'] };
  return [h('div', { class: 'kicker sep' }, 'Laufstil'), h('div', { class: 'pcard recgoal stylec' },
    h('div', { class: 'row spread' }, h('span', { class: 'small muted' }, 'Ø 6 Wochen bei ' + paceText2(s.ref / 60) + ' /km'), h('div', { class: 'row' }, h('span', { class: 'delta ' + (al.length ? 'warn' : 'up') }, icon(al.length ? 'info' : 'check'), al.length ? 'auffällig' : 'unauffällig'), iconBtn('info', 'Laufstil erklären', styleInfo, 'bare sm'))),
    al.map(styleNote),
    s.m.map(m => { const [ic, l, unit] = STYLE[m.k], w = W[m.v]; return h('div', { class: 'grow2', role: 'img', 'aria-label': l + ' ' + styleFmt(m.k, m.now) + ' ' + unit + (w ? ', ' + w[1] + ' (' + styleFmt(m.k, m.was) + ')' : '') }, icon(ic), h('span', { class: 'gl' }, l),
      h('span', { class: 'grow stylesp' }, m.s.length > 2 ? spark(m.s) : null), h('span', { class: 'gv' }, styleFmt(m.k, m.now), unit ? h('i', {}, ' ' + unit) : null, m.was != null ? h('small', {}, 'davor ' + styleFmt(m.k, m.was)) : null), icon(w ? w[0] : 'flat', 'gs')); }))];
}
function styleHint() {              // Startseite: nur bei einer Meldung, bis sie bestätigt ist
  const al = styleAlert(); if (!al.length) return null; const id = al.map(a => a.k + a.d).join(); if (store.get(LS.styleok, '') === id) return null;
  const vals = (a) => a.v.map(x => deNum(x)).join(' und ') + (a.k === 'bal' ? ' %' : '');
  return h('button', { class: 'recap fitcard stylehint', 'aria-label': 'Laufstil auffällig, mehr dazu', onclick: () => sheet('Laufstil', al.map(a => [styleNote(a), h('p', { class: 'small muted' }, 'Letzte zwei lockere Läufe: ' + vals(a))]),
      h('div', { class: 'cfoot' }, h('button', { class: 'pill', onclick: () => { closeSheet(); view = 'exercises'; prog = { lvl: 'sport', g: '', sport: 'run' }; spMetric = ''; spPick = null; fcOn = false; nav('prog:run'); } }, icon('chart'), 'Verlauf'), h('button', { class: 'primary', 'aria-label': 'Verstanden', onclick: () => { store.set(LS.styleok, id); closeSheet(); render(); } }, icon('check')))) },
    h('span', { class: 'badge-ic sm run' }, icon('run')), h('div', { class: 'grow' }, h('strong', {}, al.length > 1 ? 'Laufstil auffällig' : al[0].t), h('div', { class: 'small muted' }, al.length > 1 ? 'Balance und Kadenz, zwei Läufe in Folge' : 'Zuletzt ' + vals(al[0]))), icon('right', 'faint'));
}
/* Ausblick Laufen (scripts/run_forecast.py im Repo, appdata.run.fc): Dort stehen die Regeln, die Prognose und alle Termine,
   auch die der „Was wäre, wenn“-Fälle; hier wird nur gewählt und gezeichnet. fcSkip = so viele lange Läufe fallen als Nächstes
   aus, fcRuns = wirklich gelaufene Läufe je Woche ('2', '2.5' = 2–3, '3'), fcRide = mit Rad, fcAt = im Graphen gewählte
   Woche (ihr Sonntag). fx.c[„Läufe|Ausfälle“]: md mittlerer Verlauf, lo und hi die Spanne für 8 von 10 Verläufen (km × 10). */
let fcOn = false, fcSkip = 0, fcRuns = '2.5', fcRide = 1, fcAt = '';
function fcDoc() { const f = runDoc().fc; return f && f.fx && f.fx.c && f.ms && f.ms.length ? f : null; }
function fcReset() { fcSkip = 0; fcRuns = '2.5'; fcRide = 1; fcAt = ''; }
function openForecast() { view = 'exercises'; prog = { lvl: 'sport', g: '', sport: 'run' }; spMetric = ''; spPick = null; fcOn = true; fcReset(); nav('prog:run'); }
function fcCase(f) { return f.fx.c[fcRuns + '|' + fcSkip] || f.fx.c['2.5|0']; }
function fcSun(iso) { return addDays(mondayOf(iso), 6); }
const FC_MON = ['Jan.', 'Feb.', 'März', 'April', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];
function fcWhen(iso) {             // grob, weil die Prognose nicht genauer ist: „Mitte März“
  if (!iso) return 'offen';
  const d = +iso.slice(8, 10); return (d <= 10 ? 'Anfang ' : d <= 20 ? 'Mitte ' : 'Ende ') + FC_MON[+iso.slice(5, 7) - 1] + (iso.slice(0, 4) > addDays(today(), 330).slice(0, 4) ? ' ' + iso.slice(2, 4) : '');
}
function fcWeeks(a, b) { return Math.round(dayDiff(a, b) / 7); }
function fcWo(n) { return n === 1 ? '1 Woche' : n + ' Wochen'; }
function fcSoll(f, iso) {          // Soll-Linie an diesem Tag, vor ihrem Anfang keine
  const l = f.line; if (iso < l[0][0]) return null;
  for (let i = 1; i < l.length; i++) if (iso <= l[i][0]) return l[i - 1][1] + (l[i][1] - l[i - 1][1]) * dayDiff(l[i - 1][0], iso) / Math.max(1, dayDiff(l[i - 1][0], l[i][0]));
  return l[l.length - 1][1];
}
function fcAhead(f, sun) {         // Prognose für eine Woche: längster Lauf (Mitte, von, bis) in km
  const c = fcCase(f), i = Math.round(dayDiff(f.fx.w0, sun) / 7); if (i < 0) return { md: f.cur[0], lo: f.cur[0], hi: f.cur[0] };
  const j = Math.min(i, c.md.length - 1); return { md: c.md[j] / 10, lo: c.lo[j] / 10, hi: c.hi[j] / 10 };
}
function fcGate(f) { return f.gate.open || fcCase(f).g[fcRide ? 0 : 1]; }
/* Laufstadien: Grundlage bis zum Gate, danach Tempo; ab 15 km Halbmarathon-Aufbau (Ausnahme der Spike-Regel möglich,
   rules/endurance.md 5), ab 19,2 km liegen 21,1 km innerhalb der 10-%-Grenze. */
const FC_STAGE = [['layers', 'Grundlage', 'Alles locker. Erst Häufigkeit und Länge, dann Tempo.'], ['bolt', 'Tempo dazu', 'Jede zweite Woche ein harter Lauf, der Rest bleibt locker.'], ['route', 'HM-Aufbau', 'Der lange Lauf führt. Tempo kommt aus Schwelle und Progression.'], ['flag', 'HM-bereit', 'Der Halbmarathon liegt innerhalb der 10-%-Grenze.']];
function fcStage(f, sun, km) { const g = fcGate(f); return km >= 19.2 ? 3 : km >= 15 ? 2 : g && g <= sun ? 1 : 0; }
function fcTypical(f, km, sun) {   // typische Woche bei diesem längsten Lauf: [Kennung, km, Minuten, Anteil der Wochen]
  const w = f.wk, r = runDoc().form, pace = (r && r.now ? r.now : 420) / 60, r1 = (v) => Math.round(v * 10) / 10, st = fcStage(f, sun, km), g = fcGate(f), hard = g && g <= sun ? (st >= 2 ? 'thr' : 'fart') : '';
  const second = r1(Math.min(w.cap, km * w.second)), third = r1(w.third / pace), out = [['long', km, km * pace, 1]], n = fcRuns === '3' ? 1 : fcRuns === '2.5' ? 0.5 : 0;
  // Der harte Lauf kommt jede zweite Woche: bei drei Läufen statt des kurzen dritten, bei zweien statt des zweiten (endurance.md 5)
  out.push(['easy', second, second * pace, hard && !n ? 0.5 : 1]); if (n && !(hard && n < 1)) out.push(['easy', third, w.third, hard ? 0.5 : n]);
  if (hard) out.push([hard, 0, 45, 0.5]); if (fcRide) out.push(['ride', 0, w.ride, 1]);
  return { list: out, km: out.reduce((a, x) => a + (x[1] || (x[0] === 'ride' ? 0 : x[2] / pace)) * x[3], 0), min: out.reduce((a, x) => a + x[2] * x[3], 0) };
}
function fcHours(min) { return deNum(Math.round(min / 6) / 10) + ' h'; }
/* Freischalten gibt es nur bei den Intervallen: Stufe 1 (Fahrtspiel) mit dem Gate, Stufe 2 nach dem ersten gelaufenen Fahrtspiel */
function fcOpen(f, s) { return !s.gate || !!f.gate.open && (s.gate < 2 || (f.ses || []).some(x => x.gate === 1 && x.n > 0)); }
function fcState(f, s) { const g = fcGate(f); return fcOpen(f, s) ? (s.n ? s.n + '× gelaufen' : 'frei') : f.gate.open ? 'nach dem Fahrtspiel' : s.gate < 2 ? 'als Erstes' : 'danach'; }
function fcSes(f, k) { return (f.ses || []).find(s => s.k === k); }
function fcProfile(s, cls) {       // Profil einer Einheit: Breite = Zeit, Höhe und Farbe = Belastung
  const W = 120, H = 36, n = s.b.length, gap = n > 8 ? 0.8 : 1.4, sum = s.b.reduce((a, x) => a + x[0], 0), hh = [5, 13, 24, 34]; let x = 0;
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'fcprof ' + (cls || ''), preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s.b.map(([w, l]) => { const ww = w / sum * (W - gap * (n - 1)), el = svg('rect', { x: x.toFixed(2), y: H - hh[l], width: Math.max(0.6, ww).toFixed(2), height: hh[l], rx: 1.2, class: 'l' + l }); x += ww + gap; return el; }));
}
function fcSesSheet(f, k) {
  const s = fcSes(f, k); if (!s) return;
  const g = fcGate(f), lock = !fcOpen(f, s), plan = (f.plan || []).find(x => x.k === k), wann = lock ? (f.gate.open ? 'Nach dem ersten Fahrtspiel' : !g ? 'Bleibt so zu' : s.gate < 2 ? 'Frei etwa ' + fcWhen(g) : 'Nach dem Fahrtspiel, ab ' + fcWhen(g)) : s.gate && s.n ? s.n + '× gelaufen' : plan && !plan.done && plan.d >= today() ? (plan.a === 'ab' ? 'Ab KW ' : 'Geplant in KW ') + isoWeek(plan.d) : plan && plan.done ? 'Erledigt am ' + shortDate(plan.done) : s.gate ? 'Freigeschaltet' : 'Jetzt dran';
  sheet(s.l, fcProfile(s, 'big' + (s.b.every(x => x[1] <= 1) ? ' low' : '')),
    h('div', { class: 'metas' }, chip(lock ? 'lock' : /KW/.test(wann) ? 'calendar' : 'check', wann), chip('clock', s.dur), chip('heart', s.hr), s.max ? chip('limit', s.max) : null, chip('repeat', s.freq)),
    h('p', { class: 'fcwhy' }, s.why),
    h('ol', { class: 'fcdo' }, s.do.map(x => h('li', {}, x))),
    h('div', { class: 'fccue' }, '„' + s.cue + '“'),
    k === 'easy' && fcSes(f, 'str') ? h('button', { class: 'prow', onclick: () => fcSesSheet(f, 'str') }, h('span', { class: 'badge-ic sm run' }, icon('bolt')), h('span', { class: 'grow' }, 'Dazu: Steigerungen'), fcProfile(fcSes(f, 'str'), 'row'), icon('right', 'faint')) : null,
    k === 'long' ? [h('div', { class: 'kicker sep' }, 'Nächste Grenzen, wenn jeder klappt'), fcSteps(fcPath(f).slice(0, 8))] : null,
    s.care ? h('div', { class: 'fact' }, icon('bell'), h('span', {}, s.care)) : null,
    lock && !f.gate.open ? h('button', { class: 'prow', onclick: () => fcGateSheet(f) }, h('span', { class: 'grow' }, 'Was fehlt noch?'), icon('right', 'faint')) : null,
    h('div', { class: 'fact soft fcnote' }, 'Vorläufig. Die Pulswerte werden nach dem Lauftest neu gesetzt.' + (s.prov ? ' Noch grob gesetzt: ' + s.prov + '.' : '')));
}
const FC_MS = { 8: 'Der nächste Schritt auf dem Weg zu 10 km.', 10: 'Mit 10 km am Stück ist die wichtigste Bedingung für Intervalle erfüllt.', 12: 'Das Ende der Spanne, die du ohne Mühe laufen wolltest.', 15: 'Ab hier wäre ein Halbmarathon mit einem einmaligen Sprung möglich, wenn du dich bewusst dafür entscheidest.', 18: 'Von hier sind es noch ein bis zwei lange Läufe bis zur vollen Distanz.' };
function fcPath(f) {               // schnellster erlaubter Weg: [Tag, km, verlängert den längsten]
  const out = []; let mx = f.cur[0]; for (const [day, km] of (f.skip[fcSkip] || f.skip[0]).p) if (km) { out.push([day, km, km > mx]); mx = Math.max(mx, km); } return out;
}
function fcSteps(list) {
  const top = Math.max(...list.map(x => x[1]), 1);
  return h('div', { class: 'fcsteps' }, list.map(([day, km, up]) => h('div', { class: up ? '' : 'light' }, h('b', {}, deNum(km)), svg('svg', { viewBox: '0 0 10 60', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('rect', { x: 0, width: 10, y: (60 - km / top * 60).toFixed(1), height: (km / top * 60).toFixed(1), rx: 1 })), h('span', {}, shortDate(day)))));
}
function fcMsSheet(f, i) {
  const m = f.ms[i], c = fcCase(f), d = c.d[i], last = i === f.ms.length - 1, sk = f.skip[fcSkip] || f.skip[0], e = sk.e[i], r = runDoc().form, pace = (r && r.now ? r.now : 420) / 60, run = Math.round(m[1] * pace);
  const all = fcPath(f), hit = all.findIndex(x => x[1] >= m[1] - 0.05), steps = hit < 0 ? all : all.slice(0, hit + 1), show = steps.slice(-9);
  const line = (l, v, sub, cls) => h('div', { class: 'prow' }, h('span', { class: 'grow' }, l), sub ? h('span', { class: 'small muted nowrap' }, sub) : null, h('span', { class: 'fc-p ' + (cls || '') }, v));
  sheet(m[0],
    h('p', { class: 'fcwhy' }, last ? 'Im heutigen lockeren Tempo wärst du etwa ' + durText(run) + ' unterwegs.' + (runDoc().hm ? '' : ' Eine Zielzeit gibt es nach dem Lauftest.') : (FC_MS[m[1]] || 'Ein Meilenstein auf dem Weg zum Halbmarathon.') + ' Im heutigen lockeren Tempo dauert das etwa ' + durText(run) + '.'),
    h('div', { class: 'plist' }, line('Prognose', fcWhen(d[1]), d[0] ? fcWhen(d[0]) + (d[2] ? ' bis ' + fcWhen(d[2]) : ' oder später') : ''), line('Frühestens', e ? shortDate(e) : 'offen', 'jeder lange Lauf klappt', e && e > m[2] ? 'gwarn' : ''), line('Plan', shortDate(m[2]))),
    show.length > 1 ? [h('div', { class: 'kicker sep' }, steps.length > show.length ? 'Die letzten Stufen dahin' : 'Schnellster erlaubter Weg'),
      fcSteps(show)] : null,
    h('div', { class: 'fact soft fcnote' }, 'Graue Balken sind leichtere Wochen. Der Weg ist die Obergrenze, kein Soll.'));
}
function fcGateSheet(f) {
  const g = f.gate, legs = { knee: 'Knie', achilles: 'Achillessehne' }, e = fcGate(f);
  sheet('Intervalle',
    h('p', { class: 'fcwhy' }, g.open ? 'Freigeschaltet seit ' + shortDate(g.open) + ' Harte Läufe wechseln sich mit dem Rad ab.' : (e ? 'Nach der Prognose frei: ' + fcWhen(e) + '. ' : 'Mit dieser Woche bleiben sie zu: Es fehlt das Rad oder der dritte Lauf. ') + 'Bis dahin alles easy, weil Sehnen und Knochen länger brauchen als die Ausdauer.'),
    h('div', { class: 'plist' },
      h('div', { class: 'prow' }, icon(g.km[0] >= g.km[1] ? 'check' : 'x', g.km[0] >= g.km[1] ? 'okc' : 'faint'), h('span', { class: 'grow' }, '10 km am Stück'), h('span', { class: 'small muted nowrap' }, deNum(g.km[0]) + ' km in 30 Tagen')),
      h('div', { class: 'prow' }, icon(g.n >= g.need ? 'check' : 'x', g.n >= g.need ? 'okc' : 'faint'), h('span', { class: 'grow' }, '4 von 5 Wochen voll'), h('span', { class: 'small muted nowrap' }, 'bisher ' + g.n)),
      h('div', { class: 'prow' }, icon(g.ok ? 'check' : 'x', g.ok ? 'okc' : 'faint'), h('span', { class: 'grow' }, 'Beine ruhig'), h('span', { class: 'small muted nowrap' }, g.legs.length ? g.legs.map(x => (legs[x[0]] || 'Beine') + ' ' + deNum(x[1])).join(' · ') : 'nichts offen'))),
    h('div', { class: 'kicker sep' }, 'Die letzten Wochen'),
    h('div', { class: 'fcwk' }, g.wk.map(w => h('div', { class: w[1] === 1 ? 'on' : '' }, icon(w[1] === 1 ? 'check' : 'x'), h('b', {}, 'KW ' + isoWeek(w[0])), h('span', {}, w[2] + (w[2] === 1 ? ' Lauf' : ' Läufe')), h('span', {}, w[3] ? w[3] + '× Rad' : 'kein Rad')))),
    h('div', { class: 'fact soft fcnote' }, 'Voll: 3 Läufe, oder 2 Läufe und Rad ab 45 min. Urlaub und Krankheit pausieren.'),
    h('div', { class: 'kicker sep' }, 'Danach im Wechsel'),
    h('div', { class: 'plist' }, (f.ses || []).filter(s => s.gate).map(s => h('button', { class: 'prow', onclick: () => fcSesSheet(f, s.k) }, h('span', { class: 'badge-ic sm run' }, icon(s.ic)), h('span', { class: 'grow' }, s.l, h('div', { class: 'small muted' }, fcState(f, s))), fcProfile(s, 'row'), icon('right', 'faint')))));
}
function fcInfo(f) {
  const x = f.fx, up = x.log[0], n = x.log[1];
  sheet('So rechnet der Ausblick',
    h('p', {}, h('strong', {}, 'Prognose: '), 'In ' + up + ' von ' + n + ' Wochen wurde dein längster Lauf länger. Daraus folgt eine Chance von ' + Math.round(x.r * 100) + ' % je Lauf. Mit mehr Läufen pro Woche klappt es öfter. Die App spielt das 1.000-mal durch und zeigt die Mitte.'),
    h('p', {}, h('strong', {}, 'Spanne: '), '8 von 10 Verläufen liegen in der Fläche.'),
    h('p', {}, h('strong', {}, 'Schnellstens: '), 'jeder lange Lauf klappt und geht bis an die 10-%-Grenze. Bis zum Halbmarathon bleiben dann ' + (f.skip[0].r[f.ms.length - 1] >= 0 ? fcWo(f.skip[0].r[f.ms.length - 1]) + ' Reserve.' : 'keine Reserven.')),
    h('p', {}, h('strong', {}, 'Soll: '), 'die Linie durch deine Meilensteine.'),
    h('p', { class: 'muted small' }, 'Drei Läufe pro Woche gab es im Log noch nicht, dieser Fall ist hochgerechnet. Künftiger Urlaub zählt nur, wenn er eingetragen ist. Mit jedem neuen längsten Lauf rückt die Prognose nach vorn.'));
}
function fcStatus(f) {             // Prognose gegen den Termin; gewarnt wird erst, wenn auch der schnellste Weg eng wird
  const i = f.ms.length - 1, d = fcCase(f).d[i][1], rest = (f.skip[fcSkip] || f.skip[0]).r[i], w = d ? fcWeeks(d, f.ms[i][2]) : null, warn = rest == null || rest < 4 ? 'dn' : '';
  if (f.st === 'done') return ['check', 'geschafft', 'up'];
  if (rest == null || rest < 0) return ['x', 'Termin nicht drin', 'dn'];
  if (w == null) return ['clock', 'weit nach Plan', warn];
  return w >= 1 ? ['up', fcWo(w) + ' vor Plan', 'up'] : w === 0 ? ['check', 'im Plan', 'up'] : ['clock', fcWo(-w) + ' nach Plan', warn];
}
function fcCard(f, sun) {          // Karte unter dem Graphen: die gewählte Woche
  const mon = addDays(sun, -6), past = sun < f.fx.w0, kw = 'KW ' + isoWeek(mon), range = shortDate(mon) + '–' + shortDate(sun), now = mon <= f.asof && f.asof <= sun;
  if (past) {
    const ses = sportSessions('run').filter(x => x.km && x.d >= mon && x.d <= sun), rides = sportSessions('ride').filter(x => x.d >= mon && x.d <= sun).length, before = Math.max(0, ...sportSessions('run').filter(x => x.km && x.d < mon && x.d >= (f.ab || f.line[0][0])).map(x => x.km)), best = Math.max(0, ...ses.map(x => x.km)), up = best > before + 0.05;
    return [h('div', { class: 'row spread' }, h('strong', {}, now ? 'Diese Woche' : kw), h('span', { class: 'tag' + (up ? ' on' : '') }, up ? 'länger als zuvor' : ses.length ? 'gelaufen' : now ? 'noch offen' : 'Pause')),
      h('div', { class: 'fcbig' }, ses.length ? [h('b', {}, deNum(Math.round(best * 10) / 10)), h('span', {}, 'km längster Lauf')] : h('span', {}, 'kein Lauf')),
      h('div', { class: 'small muted' }, range + (ses.length ? ' · ' + deNum(Math.round(ses.reduce((a, x) => a + x.km, 0) * 10) / 10) + ' km gesamt' : '') + (rides ? ' · ' + rides + '× Rad' : '')),
      h('div', { class: 'metas' }, ses.map(x => h('button', { class: 'meta', onclick: () => openEntry(dayEntries(x.d).find(e => e.s === 'run') || {}, x.d) }, icon('run'), weekday(x.d) + ' ' + deNum(Math.round(x.km * 10) / 10) + ' km', icon('right', 'faint'))))];
  }
  const p = fcAhead(f, sun), st = FC_STAGE[fcStage(f, sun, p.md)], t = fcTypical(f, p.md, sun), so = fcSoll(f, sun), df = so == null ? 0 : Math.round((p.md - so) * 10) / 10;
  return [h('div', { class: 'row spread' }, h('strong', {}, fcWhen(addDays(sun, -3))), h('span', { class: 'tag fcst' }, icon(st[0]), st[1])),
    h('div', { class: 'fcbig' }, h('b', {}, deNum(p.md)), h('span', {}, 'km längster Lauf'), Math.abs(df) >= 0.1 ? h('i', { class: df > 0 ? 'up' : '' }, deNum(Math.abs(df)) + ' km ' + (df > 0 ? 'über' : 'unter') + ' Soll') : h('i', { class: 'up' }, 'im Soll')),
    h('div', { class: 'small muted' }, kw + ' · ' + (p.lo === p.hi ? '' : 'Spanne ' + deNum(p.lo) + '–' + deNum(p.hi) + ' km · ') + st[2]),
    h('div', { class: 'metas' }, t.list.map(x => { const s = fcSes(f, x[0]) || { ic: 'run', l: '' }; return h('button', { class: 'meta' + (x[3] < 1 ? ' dim' : ''), 'aria-label': s.l + ', mehr dazu', onclick: () => fcSesSheet(f, x[0]) }, icon(s.ic), (s.s || s.l) + ' ' + (x[1] ? deNum(x[1]) + ' km' : x[2] + '′')); })),
    h('div', { class: 'small muted' }, 'Typische Woche: ' + Math.round(t.km) + ' km, ' + fcHours(t.min) + (t.list.some(x => x[3] < 1) ? ' · blass: nicht jede Woche' : ''))];
}
function fcChart(f, onPick) {      // Ist, Prognose mit Spanne, Soll-Linie, Laufstadien; Tippen oder Ziehen wählt eine Woche
  const W = 320, H = 216, L = 4, R = 10, T = 20, B = 34, ts = (d) => Date.parse(d + 'T12:00'), now = ts(f.asof), last = f.ms.length - 1, goal = f.ms[last], c = fcCase(f), cur = f.cur[0], f1 = (n) => n.toFixed(1);
  const runs = sportSessions('run').filter(x => x.km && x.d <= f.asof && x.d >= addDays(f.asof, -84));
  const sunAt = (i) => addDays(f.fx.w0, 7 * i), ends = ['2', '2.5', '3'].map(q => (f.fx.c[q + '|0'] || c).d[last][1]).filter(Boolean), far = [goal[2], ...ends].sort().pop(), cap = addDays(goal[2], 77), endIso = fcSun(far < cap ? far : cap);
  const n = Math.min(c.md.length, Math.round(dayDiff(f.fx.w0, endIso) / 7) + 1), d0 = runs.length && runs[0].d < addDays(f.asof, -28) ? runs[0].d : addDays(f.asof, -84), t0 = ts(d0), t1 = ts(sunAt(n - 1)), s0 = fcSoll(f, d0), lo = Math.max(0, Math.min(cur, s0 == null ? cur : s0, ...runs.map(x => x.km)) - 1), hi = goal[1];
  const soll = (s0 == null ? [] : [[t0, s0]]).concat(f.line.map(a => [ts(a[0]), a[1]]).filter(a => a[0] > t0));
  const x = (t) => L + (t - t0) / (t1 - t0) * (W - L - R), y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B), xy = (t, v) => f1(x(t)) + ',' + f1(y(v)), str = (a) => a.map(q => xy(q[0], q[1])).join(' ');
  const ser = (k) => [[now, cur]].concat(c[k].slice(0, n).map((v, i) => [ts(sunAt(i)), v / 10])), md = ser('md'), ist = []; let mx = 0;
  runs.forEach(q => { if (q.km > mx) { if (mx) ist.push(xy(ts(q.d), mx)); mx = q.km; ist.push(xy(ts(q.d), mx)); } }); if (mx && mx !== cur) ist.push(xy(now, mx)); ist.push(xy(now, cur));
  const months = [], m0 = new Date(t0); for (let d = new Date(m0.getFullYear(), m0.getMonth() + 1, 1, 12); d <= t1; d.setMonth(d.getMonth() + 1)) months.push(new Date(d));
  const step = Math.ceil(months.length / 6), next = f.ms.findIndex(m => !m[3]), g10 = f.gate.km[1], stages = [];
  for (let i = 0; i < n; i++) { const s = fcStage(f, sunAt(i), c.md[i] / 10), a = stages[stages.length - 1]; if (a && a.s === s) a.b = i; else stages.push({ s, a: i, b: i }); }
  const bx = (i) => i < 0 ? x(now) : x(ts(sunAt(i))), band = stages.map(q => { const xa = bx(q.a - 1), xb = bx(q.b), w = Math.max(1, xb - xa - 1.5); return svg('rect', { x: f1(xa), y: H - B + 7, width: f1(w), height: 5, rx: 2.5, class: 'st' }); });
  const hair = svg('line', { class: 'hair', y1: T - 4, y2: H - B + 4 }), dot = svg('circle', { class: 'hdot', r: 5.5 });
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart fc' + (fresh('fc') ? ' rv-x' : ''), role: 'slider', tabindex: '0', 'aria-label': 'Woche im Ausblick wählen' },
    [[goal[1], deNum(goal[1]) + ' km'], cur < g10 ? [g10, deNum(g10) + ' km'] : null].filter(Boolean).map(([v, l]) => [svg('line', { x1: L, x2: W - R, y1: f1(y(v)), y2: f1(y(v)), class: 'grid' }), svg('text', { x: L, y: f1(y(v) - 5), class: 'lbl' }, l)]),
    svg('polygon', { points: str(ser('hi')) + ' ' + str(ser('lo').reverse()), class: 'cone' }),
    svg('line', { x1: f1(x(now)), x2: f1(x(now)), y1: f1(y(hi * 0.9)), y2: H - B, class: 'now' }), svg('text', { x: f1(x(now) - 5), y: f1(y(hi * 0.9) + 8), class: 'lbl end' }, 'heute'),
    svg('polyline', { points: str(soll), class: 'soll' }),
    f.ms.map((m, i) => ts(m[2]) < t0 ? null : svg('circle', { cx: f1(x(ts(m[2]))), cy: f1(y(m[1])), r: i === next ? 4 : 3, class: 'ms' + (m[3] ? ' done' : '') })),
    svg('polyline', { points: str(md), class: 'prog' }), svg('polyline', { points: ist.join(' '), class: 'line' }), svg('circle', { cx: f1(x(now)), cy: f1(y(cur)), r: 4, class: 'pt last' }),
    band, months.filter((d, i) => i % step === 0).map(d => svg('text', { x: f1(Math.max(L + 8, Math.min(W - R - 8, x(d.getTime())))), y: H - 6, class: 'lbl mid' }, MONS[d.getMonth()])), hair, dot);
  const first = fcSun(d0), lastSun = sunAt(n - 1);
  const show = (sun) => {
    sun = sun < first ? first : sun > lastSun ? lastSun : sun; const t = Math.max(t0, Math.min(t1, ts(sun) > now && sun < f.fx.w0 ? now : ts(sun))), past = runs.filter(q => q.d <= sun), v = sun < f.fx.w0 ? (past.length ? Math.max(...past.map(q => q.km)) : lo) : fcAhead(f, sun).md;
    hair.setAttribute('x1', f1(x(t))); hair.setAttribute('x2', f1(x(t))); dot.setAttribute('cx', f1(x(t))); dot.setAttribute('cy', f1(y(v)));
    el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', fcWeeks(first, lastSun)); el.setAttribute('aria-valuenow', fcWeeks(first, sun)); el.setAttribute('aria-valuetext', 'KW ' + isoWeek(sun) + ', längster Lauf ' + deNum(Math.round(v * 10) / 10) + ' km');
    const wi = Math.round(dayDiff(f.fx.w0, sun) / 7); band.forEach((e, i) => e.classList.toggle('on', wi >= stages[i].a && wi <= stages[i].b));
    if (sun !== fcAt || !el.dataset.on) { fcAt = sun; el.dataset.on = '1'; onPick(sun); } };
  const at = (ev) => { const r = el.getBoundingClientRect(), t = t0 + ((ev.clientX - r.left) / r.width * W - L) / (W - L - R) * (t1 - t0), d = new Date(Math.max(t0, Math.min(t1, t)) - 3.5 * 864e5).toLocaleDateString('sv-SE'); show(fcSun(addDays(d, 3))); };
  el.addEventListener('pointerdown', (ev) => { try { el.setPointerCapture(ev.pointerId); } catch (e) { /* alte Browser */ } at(ev); });
  el.addEventListener('pointermove', (ev) => { if (ev.buttons || ev.pressure > 0) at(ev); });
  el.addEventListener('keydown', (ev) => { const d = { ArrowLeft: -7, ArrowDown: -7, ArrowRight: 7, ArrowUp: 7 }[ev.key]; if (d) { ev.preventDefault(); show(addDays(fcAt, d)); } });
  show(fcAt || f.fx.w0);
  return el;
}
function fcRows(f) {               // Termine: fest geplante Punkte, die nächsten zwei Meilensteine, das Ziel und die Intervalle
  const s = f.skip[fcSkip] || f.skip[0], c = fcCase(f), td = today(), g = f.gate, last = f.ms.length - 1, open = f.ms.map((m, i) => i).filter(i => !f.ms[i][3]), rows = [];
  for (const x of f.plan || []) if (x.a === 'bis' ? !x.done && addDays(x.d, 14) >= td : addDays(x.d, 14) >= td) rows.push({ d: x.d, ic: (fcSes(f, x.k) || {}).ic || 'bolt', l: x.l, plan: (x.a === 'ab' ? 'ab ' : '') + 'KW ' + isoWeek(x.d), go: () => fcSesSheet(f, x.k) });
  for (const i of [...new Set([...open.slice(0, 2), last])]) if (!f.ms[i][3]) rows.push({ d: f.ms[i][2], ic: i === last ? 'flag' : 'route', l: f.ms[i][0], e: fcWhen(c.d[i][1]), plan: shortDate(f.ms[i][2]), late: !s.e[i] || s.e[i] > f.ms[i][2], go: () => fcMsSheet(f, i) });
  const e = fcGate(f); rows.push(g.open ? { d: g.open, ic: 'repeat', l: 'Intervalle', ok: 1, go: () => fcGateSheet(f) } : { d: g.by || '9999', ic: 'repeat', l: 'Intervalle', e: e ? fcWhen(e) : 'bleiben zu', plan: g.by ? shortDate(g.by) : '', late: !e, go: () => fcGateSheet(f) });
  return rows.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0).map(x => h('button', { class: 'prow fcrow', onclick: x.go },
    h('span', { class: 'badge-ic sm run' }, icon(x.ok ? 'check' : x.ic)), h('span', { class: 'grow' }, x.l),
    x.ok ? h('span', { class: 'small muted' }, 'frei seit ' + shortDate(x.d)) : [x.e ? h('span', { class: 'fc-e small ' + (x.late ? 'gwarn' : 'muted') }, x.e) : null, h('span', { class: 'fc-p' }, x.plan)], icon('right', 'faint')));
}
function fcEffects(f) {            // was die Wahl bewirkt, gegen den Ausgangsfall 2–3 Läufe mit Rad
  const c = fcCase(f), b = f.fx.c['2.5|0'], same = fcRuns === '2.5' && !fcSkip, last = f.ms.length - 1, i = Math.min(last, Math.max(0, f.ms.findIndex((m, j) => !m[3] && (m[1] >= 10 || j === last)))), out = [];
  const diff = (a, z, plan) => { if (!a || !z) return null; if (same) return plan ? h('i', {}, 'Plan ' + shortDate(plan)) : null; const n = fcWeeks(a, z); return n ? h('i', { class: n > 0 ? 'up' : 'dn' }, icon(n > 0 ? 'up' : 'dn'), Math.abs(n) + ' Wo. ' + (n > 0 ? 'früher' : 'später')) : h('i', {}, 'unverändert'); };
  const tile = (ic, l, v, d, go) => h('button', { class: 'fcx', onclick: go }, h('span', { class: 'small muted' }, icon(ic), l), h('b', {}, v), d);
  out.push(tile('route', f.ms[i][0], fcWhen(c.d[i][1]), diff(c.d[i][1], b.d[i][1], f.ms[i][2]), () => fcMsSheet(f, i)));
  if (i !== last) out.push(tile('flag', f.ms[last][0], fcWhen(c.d[last][1]), diff(c.d[last][1], b.d[last][1], f.ms[last][2]), () => fcMsSheet(f, last)));
  const g = fcGate(f); if (!f.gate.open) out.push(tile('repeat', 'Intervalle', g ? fcWhen(g) : 'bleiben zu', g ? diff(g, b.g[0], f.gate.by) : h('i', { class: 'dn' }, icon('lock'), fcRuns === '2' ? 'Rad oder 3. Lauf fehlt' : 'Rad fehlt'), () => fcGateSheet(f)));
  const t = fcTypical(f, f.cur[0], f.asof), miss = f.wk.base - t.min; out.push(tile('clock', 'Zeit pro Woche', fcHours(t.min), h('i', { class: miss > 9 ? 'dn' : 'up' }, icon(miss > 9 ? 'dn' : 'check'), miss > 9 ? fcHours(miss) + ' unter 3 h' : '3 h erreicht'), () => fcSesSheet(f, 'ride')));
  return h('div', { class: 'fcxs' }, out);
}
function progForecast(f) {
  const last = f.ms.length - 1, st = fcStatus(f), done = f.st === 'done', set = (fn) => () => { fn(); render(); }, d = fcCase(f).d[last][1], fast = (f.skip[fcSkip] || f.skip[0]).e[last];
  const seg = (label, list, cur, pick, cls) => h('div', { class: 'fcq ' + (cls || '') }, h('span', { class: 'small muted' }, label), h('div', { class: 'seg' }, list.map(([k, l, a]) => h('button', { class: 'segb' + (cur === k ? ' on' : ''), 'aria-pressed': cur === k ? 'true' : 'false', 'aria-label': a || l, onclick: set(() => pick(k)) }, l))));
  const card = h('div', { class: 'pcard fccard', 'aria-live': 'polite' }), chart = fcChart(f, (sun) => card.replaceChildren(...h('div', {}, fcCard(f, sun)).childNodes));
  return [
    h('button', { class: 'fchead', 'aria-label': 'Prognose zum Ziel, so wird gerechnet', onclick: () => fcInfo(f) },
      h('div', { class: 'small muted' }, done ? 'Längster Lauf' : f.ms[last][0], icon('info')),
      h('div', { class: 'stat' }, h('span', { class: 'num' }, done ? deNum(Math.round(f.cur[0] * 10) / 10) + ' km' : fcWhen(d)), h('span', { class: 'delta ' + st[2] }, icon(st[0]), st[1])),
      done ? null : h('div', { class: 'small muted' }, 'Frühestens ' + (fast ? shortDate(fast) : 'offen') + ' · heute ' + deNum(Math.round(f.cur[0] * 10) / 10) + ' km, Soll ' + deNum(f.soll))),
    chart,
    h('div', { class: 'gleg small muted' }, h('span', {}, h('i', { class: 'gl-ist run' }), 'Ist'), h('span', {}, h('i', { class: 'gl-prog' }), 'Prognose'), h('span', {}, h('i', { class: 'gl-soll' }), 'Soll'), h('span', {}, h('i', { class: 'gl-cone' }), 'Spanne')),
    card,
    done ? null : h('div', { class: 'kicker sep' }, 'Was wäre, wenn'),
    done ? null : h('div', { class: 'pcard fcwhat' },
      h('div', { class: 'fcpair' }, seg('Läufe pro Woche', [['2', '2'], ['2.5', '2–3', '2 bis 3'], ['3', '3']], fcRuns, (k) => { fcRuns = k; }), seg('Rad', [[1, '1×', 'einmal pro Woche'], [0, 'ohne', 'ohne Rad']], fcRide, (k) => { fcRide = k; })),
      seg('Die nächsten langen Läufe fallen aus', f.skip.map((x, i) => [i, i ? i + '×' : 'keiner', i ? 'Die nächsten ' + i + ' langen Läufe fallen aus' : 'Kein langer Lauf fällt aus']), fcSkip, (k) => { fcSkip = k; }),
      fcEffects(f)),
    h('div', { class: 'kicker sep fckick' }, h('span', { class: 'grow' }, 'Termine'), h('span', { class: 'fc-e' }, 'Prognose'), h('span', { class: 'fc-p' }, 'Plan'), h('i', {})),
    h('div', { class: 'plist' }, fcRows(f)),
    h('div', { class: 'kicker sep' }, 'Einheiten'), fcUnits(f)];
}
function fcUnits(f) {              // drei Gruppen: Easy, Long Run und die Intervalle, die man freischaltet
  const g = f.gate, easy = fcSes(f, 'easy'), long = fcSes(f, 'long'), str = (f.plan || []).find(x => x.k === 'str'), next = fcPath(f)[0], ints = (f.ses || []).filter(s => s.cat === 'int'), e = fcGate(f);
  const card = (s, v, sub) => h('button', { class: 'pcard fcunit', 'aria-label': s.l + ', mehr dazu', onclick: () => fcSesSheet(f, s.k) }, h('span', { class: 'row' }, h('span', { class: 'badge-ic sm run' }, icon(s.ic)), h('strong', {}, s.l)), fcProfile(s, 'low'), h('b', {}, v), h('span', { class: 'small muted' }, sub));
  const ring = (frac, ic, val, of, label, ok) => h('button', { class: 'gm', 'aria-label': label + ': ' + val + (of ? ' von ' + of : ''), onclick: () => fcGateSheet(f) }, miniRing(frac, icon(ok ? 'check' : ic), 'lg ' + (ok ? 'full strength' : 'run')), h('div', { class: 'gm-v' }, val, of ? h('span', { class: 'tc-u' }, '/ ' + of) : null), h('div', { class: 'small muted' }, label));
  return h('div', { class: 'fcunits' },
    h('div', { class: 'fcduo' }, easy ? card(easy, easy.dur, str && str.d > today() ? '+ Steigerungen ab KW ' + isoWeek(str.d) : '+ Steigerungen') : null, long ? card(long, long.dur, next ? 'nächster in KW ' + isoWeek(next[0]) : '1× pro Woche') : null),
    h('div', { class: 'pcard fcint' + (g.open ? ' open' : '') },
      h('div', { class: 'row' }, h('span', { class: 'badge-ic sm run' }, icon('repeat')), h('strong', { class: 'grow' }, 'Intervalle'), h('button', { class: 'tag fcst', onclick: () => fcGateSheet(f) }, icon(g.open ? 'check' : 'lock'), g.open ? 'frei' : e ? 'frei etwa ' + fcWhen(e) : 'bleiben so zu')),
      g.open ? null : h('div', { class: 'gmonth n3' }, ring(g.km[0] / g.km[1], 'route', deNum(g.km[0]), deNum(g.km[1]), 'km am Stück', g.km[0] >= g.km[1]), ring(g.n / g.need, 'calendar', String(g.n), String(g.need), 'volle Wochen', g.n >= g.need), ring(g.ok ? 1 : 0.5, 'heart', g.ok ? 'ruhig' : 'gereizt', '', 'Beine', g.ok)),
      h('div', { class: 'fctypes' }, ints.map(s => { const lock = !fcOpen(f, s); return h('button', { class: 'fctype' + (lock ? ' lock' : ''), 'aria-label': s.l + ', ' + fcState(f, s) + ', mehr dazu', onclick: () => fcSesSheet(f, s.k) }, fcProfile(s), h('span', {}, s.l, lock ? icon('lock') : null), h('i', {}, fcState(f, s))); }))));
}
function progSport() {
  const sport = prog.sport, run = sport === 'run', ses = sportSessions(sport), mon = mondayOf(today()), en = (cockpit && cockpit.data && cockpit.data['cockpit/endurance']) || {};
  const head = h('div', { class: 'row', 'data-vt': 'prog:' + sport }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; spPick = null; nav('prog:' + sport); }, 'bare'), h('span', { class: 'badge-ic sm ' + sport }, icon(SPORT[sport][0])), h('h1', { class: 'exname grow' }, SPORT[sport][1]));
  if (!ses.length) return h('div', { class: 'page' }, head, h('p', { class: 'muted' }, 'Noch keine Einheiten.'));
  const fc = run ? fcDoc() : null, tabs = fc ? h('div', { class: 'seg fctabs' }, [[false, 'Verlauf'], [true, 'Ausblick']].map(([k, l]) => h('button', { class: 'segb' + (fcOn === k ? ' on' : ''), 'aria-pressed': fcOn === k ? 'true' : 'false', onclick: () => { fcOn = k; fcReset(); render(); window.scrollTo(0, 0); } }, l))) : null;
  if (fc && fcOn) return h('div', { class: 'page' }, head, tabs, progForecast(fc));
  const wk = [], lab = [];
  for (let i = 11; i >= 0; i--) { const from = addDays(mon, -7 * i), to = addDays(from, 6); wk.push(ses.filter(x => x.d >= from && x.d <= to).reduce((a, x) => a + (run ? (x.km || 0) : (x.min || 0) / 60), 0)); lab.push('KW ' + isoWeek(from)); }
  const wfmt = (v) => deNum(Math.round(v * 10) / 10) + (run ? ' km' : ' h'), avg4 = wk.slice(-5, -1).reduce((a, b) => a + b, 0) / 4;
  const metrics = run ? [['fo', 'Form'], ['pace', 'Pace'], ['hr', 'Puls'], ['km', 'Distanz']] : [['w', 'Leistung'], ['hr', 'Puls'], ['min', 'Dauer']];
  if (run && ses.filter(x => x.fo).length < 2) metrics.push(metrics.shift());      // noch keine Aufzeichnungen: Pace zuerst
  const m = metrics.some(x => x[0] === spMetric) ? spMetric : metrics[0][0];
  const val = (x) => m === 'pace' ? (x.km >= 1 && x.min ? x.km / x.min * 60 : null) : x[m];
  const fmt = (v) => m === 'pace' || m === 'fo' ? paceText2(60 / v) : m === 'km' ? deNum(Math.round(v * 10) / 10) : String(Math.round(v));
  const unit = { pace: 'min/km', fo: 'min/km bei Puls 138', hr: 'bpm', km: 'km', w: 'W', min: 'min' }[m];
  const pts = ses.filter(x => val(x) != null && val(x) > 0).slice(-30).map(x => ({ d: x.d, v: val(x), x }));
  const picked = spPick ? pts.find(p => p.d === spPick) : null;
  const long = ses.filter(x => x.km).reduce((a, x) => !a || x.km > a.km ? x : a, null), longT = ses.filter(x => x.min).reduce((a, x) => !a || x.min > a.min ? x : a, null);
  const fast = run ? ses.filter(x => x.km >= 3 && x.min).reduce((a, x) => !a || x.min / x.km < a.min / a.km ? x : a, null) : null;
  const pow = !run ? ses.filter(x => x.w && x.min >= 30).reduce((a, x) => !a || x.w > a.w ? x : a, null) : null;
  const rec = (ic, t, v, x) => x ? h('button', { class: 'rec', 'aria-label': t + ' ' + v, onclick: () => openEntry(dayEntries(x.d).find(e => e.s === sport) || {}, x.d) }, h('span', { class: 'hl-ic sm' }, icon(ic)), h('div', { class: 'grow' }, h('div', { class: 'small muted' }, t), h('div', { class: 'rec-v' }, v)), h('span', { class: 'small muted nowrap' }, shortDate(x.d) + x.d.slice(2, 4))) : null;
  const z = (en.z || []).slice(-4).filter(Boolean).reduce((a, w) => [a[0] + w[0], a[1] + w[1], a[2] + w[2]], [0, 0, 0]), zs = z[0] + z[1] + z[2];
  const lim = run && ses.length ? ses[ses.length - 1].limit : null;
  return h('div', { class: 'page' }, head, tabs,
    h('div', { class: 'tcards' }, targetCard(run ? 'route' : 'clock', sport, deNum(Math.round(wk[11] * 10) / 10), run ? 'km' : 'h', null), targetCard('chart', 'other', deNum(Math.round(avg4 * 10) / 10), run ? 'km' : 'h', null)),
    h('div', { class: 'row spread small muted tcl' }, h('span', {}, 'diese Woche'), h('span', {}, 'Ø letzte 4 Wochen')),
    h('div', { class: 'kicker sep' }, (run ? 'Kilometer' : 'Stunden') + ' je Woche'), barChart(wk, lab, wfmt),
    h('div', { class: 'kicker sep' }, 'Je Einheit'),
    h('div', { class: 'seg' }, metrics.map(([k, l]) => h('button', { class: 'segb' + (m === k ? ' on' : ''), 'aria-pressed': m === k ? 'true' : 'false', onclick: () => { spMetric = k; spPick = null; render(); } }, l))),
    pts.length > 1 ? lineChart(pts, spPick, (p) => { spPick = spPick === p.d ? null : p.d; render(); }, fmt, unit, m === 'fo' ? pts.map(p => formMean(pts, p.d, 42)) : null) : h('p', { class: 'muted small' }, 'Noch zu wenig Daten.'),
    m === 'fo' && !picked ? formCard() : null,
    picked ? h('div', { class: 'pcard' }, h('div', { class: 'row spread' }, h('strong', {}, weekday(picked.d) + ' ' + shortDate(picked.d) + picked.d.slice(2, 4)), chip('chart', fmt(picked.v) + ' ' + unit)),
      h('div', { class: 'metas' }, picked.x.km ? chip('route', deNum(picked.x.km) + ' km') : null, picked.x.min ? chip('clock', Math.round(picked.x.min) + '′') : null, run && picked.x.km >= 1 && picked.x.min ? chip('gauge', paceText2(picked.x.min / picked.x.km) + ' /km') : null, picked.x.hr ? chip('heart', String(picked.x.hr)) : null, picked.x.w ? chip('bolt', picked.x.w + ' W') : null)) : null,
    thrCard(sport),
    run ? hmCard() : null,
    run ? styleCard() : null,
    h('div', { class: 'kicker sep' }, 'Bestwerte'),
    h('div', { class: 'recs' }, rec('route', run ? 'Längster Lauf' : 'Längste Ausfahrt', long ? deNum(long.km) + ' km' : '', long), fast ? rec('gauge', 'Schnellster Schnitt (ab 3 km)', paceText2(fast.min / fast.km) + ' /km', fast) : null,
      pow ? rec('bolt', 'Höchste Ø-Leistung (ab 30 min)', pow.w + ' W', pow) : null, rec('clock', 'Längste Dauer', longT ? durText(longT.min) : '', longT)),
    lim ? h('div', { class: 'facts' }, h('div', { class: 'fact' }, icon('limit'), h('span', {}, 'Grenze nächster Lauf: ' + deNum(Math.round(lim * 10) / 10) + ' km'))) : null,
    zs > 0 ? [h('div', { class: 'kicker sep' }, 'Zonen · 4 Wochen, alle Ausdauer'), h('div', { class: 'zbar' }, z.map((v, i) => v > 0 ? pbar('z' + (i + 1), v / zs * 100) : null)),
      h('div', { class: 'row spread small muted' }, z.map((v, i) => h('span', {}, h('i', { class: 'zdot z' + (i + 1) }), 'Z' + (i + 1) + ' ' + Math.round(v / zs * 100) + ' %')))] : null,
    h('div', { class: 'kicker sep' }, 'Letzte Einheiten'),
    h('div', { class: 'plist' }, ses.slice(-6).reverse().map(x => { const en = dayEntries(x.d).find(e => e.s === sport) || {}; return h('button', { class: 'prow', onclick: () => openEntry(en, x.d) },
      h('span', { class: 'grow' }, weekday(x.d) + ' ' + shortDate(x.d)), h('span', { class: 'small muted nowrap' }, [x.km ? deNum(Math.round(x.km * 10) / 10) + ' km' : '', x.min ? Math.round(x.min) + '′' : '', run && x.km >= 1 && x.min ? paceText2(x.min / x.km) : '', x.hr ? '♥ ' + x.hr : '', x.w ? x.w + ' W' : ''].filter(Boolean).join(' · ')), routeLine(en.tl, sport), icon('right', 'faint')); })));
}
// ---------- Route: GPS-Spur auf eigener Karte ----------
/* Die Spur kommt aus dem Daten-Repo (data/tracks/<tr>.json, scripts/build_tracks.py), die Karte aus map/ in diesem Repo
   (tools/build_basemap.py): Hamburg und Umgebung als eigene, schlichte Kacheln, ohne Kartendienst. Nur für Strecken
   außerhalb der Region kommen Kacheln von OpenStreetMap, abgedunkelt. Leaflet (vendor/leaflet) wird erst geladen,
   wenn eine Karte aufgeht. Die kleine Linie auf den Kacheln (tl) steht schon in data/app.json. */
const MAP_STYLE = { land: '#0d1013', green: '#101b17', water: '#14232f', road: ['#48525d', '#39424b', '#2c333b', '#242a30', '#1f2429'], base: [2.6, 2, 1.4, 0.9, 0.6] };
const OSM_CREDIT = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
let leafletReady = null, mapIndexP = null, mapPlacesP = null, routeMaps = [];
const mapTiles = new Map();
function decodeInts(s) {           // Zickzack-Varint, je Zeichen 5 Bit plus 63 (wie „Encoded Polyline“)
  const out = []; let i = 0;
  while (i < s.length) { let shift = 0, res = 0, b; do { b = s.charCodeAt(i++) - 63; res |= (b & 31) << shift; shift += 5; } while (b >= 32); out.push(res & 1 ? ~(res >> 1) : res >> 1); }
  return out;
}
function decodeLine(s) { const a = decodeInts(s), out = []; let la = 0, lo = 0; for (let i = 0; i + 1 < a.length; i += 2) { la += a[i]; lo += a[i + 1]; out.push([la / 1e5, lo / 1e5]); } return out; }
function routeLine(tl, sport, cls) {      // kleine Routenlinie aus [x, y, x, y, …] im Feld 0 bis 100
  if (!tl || tl.length < 4) return null;
  let d = ''; for (let i = 0; i + 1 < tl.length; i += 2) d += (i ? 'L' : 'M') + tl[i] + ' ' + tl[i + 1];
  return svg('svg', { viewBox: '-8 -8 116 116', class: 'rline ' + (SPORT[sport] ? sport : 'other') + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, svg('path', { d }));
}
const TRACK_SCHEMA = 'chad.track/2';
async function loadTrack(id) {     // Aufzeichnung aus dem Daten-Repo; die letzten 40 bleiben am Gerät
  const c = store.get(LS.tracks, {});
  for (const k of Object.keys(c)) if (!c[k].doc || c[k].doc.schema !== TRACK_SCHEMA) delete c[k];       // Fassung früherer App-Versionen
  if (c[id]) return c[id].doc;
  const doc = await getJson('data/tracks/' + id + '.json');
  c[id] = { doc, at: Date.now() };
  const keys = Object.keys(c).sort((a, b) => c[a].at - c[b].at); while (keys.length > 40) delete c[keys.shift()];
  try { localStorage.setItem(LS.tracks, JSON.stringify(c)); } catch (e) { /* Speicher voll: dann ohne Merken */ }
  return doc;
}
function loadLeaflet() {
  if (!leafletReady) leafletReady = new Promise((ok, fail) => {
    const css = h('link', { rel: 'stylesheet', href: 'vendor/leaflet/leaflet.css' }), js = h('script', { src: 'vendor/leaflet/leaflet.js' });
    js.onload = () => ok(window.L); js.onerror = () => { leafletReady = null; css.remove(); js.remove(); fail(new TypeError('Leaflet')); };
    document.head.append(css, js);
  });
  return leafletReady;
}
function mapIndex() {              // Stand und Kachelliste der eigenen Karte; ohne sie gibt es nur die Online-Karte
  if (!mapIndexP) mapIndexP = fetch('map/index.json').then(r => r.ok ? r.json() : null).catch(() => null).then(x => {
    if (!x || !x.tiles || !x.bbox) { mapIndexP = null; return null; }
    x.has = {}; for (const z of Object.keys(x.tiles)) x.has[z] = new Set(x.tiles[z]);
    return x;
  });
  return mapIndexP;
}
function mapPlaces(idx) { if (!mapPlacesP) mapPlacesP = fetch('map/places.json?v=' + idx.v).then(r => r.ok ? r.json() : null).catch(() => null).then(x => { if (!x) mapPlacesP = null; return x; }); return mapPlacesP; }
function mapTile(idx, z, x, y) {
  const k = z + '/' + x + '/' + y;
  if (!idx.has[z] || !idx.has[z].has(x + '/' + y)) return null;
  let p = mapTiles.get(k);
  if (p) { mapTiles.delete(k); mapTiles.set(k, p); return p; }
  p = fetch('map/' + k + '.json?v=' + idx.v).then(r => r.ok ? r.json() : null).then(t => t ? { g: decodeInts(t.g), w: decodeInts(t.w), l: decodeInts(t.l), r: t.r.map(decodeInts) } : null).catch(() => { mapTiles.delete(k); return null; });
  mapTiles.set(k, p);
  if (mapTiles.size > 90) mapTiles.delete(mapTiles.keys().next().value);
  return p;
}
function tracePaths(ctx, a) { for (let i = 0; i < a.length;) { const n = a[i++]; let x = 0, y = 0; for (let k = 0; k < n; k++) { x += a[i++]; y += a[i++]; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } } }
function fillAreas(ctx, a) {       // je Fläche: Zahl der Ringe, außen zuerst, Löcher danach
  for (let i = 0; i < a.length;) {
    const rings = a[i++]; ctx.beginPath();
    for (let r = 0; r < rings; r++) { const n = a[i++]; let x = 0, y = 0; for (let k = 0; k < n; k++) { x += a[i++]; y += a[i++]; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.closePath(); }
    ctx.fill('evenodd');
  }
}
/* Eine Kachel der Anzeige (c.z, c.x, c.y) aus den gespeicherten Stufen: ab einem Zoom unter der nahen Stufe diese,
   sonst die Region. Eine gespeicherte Kachel deckt mehrere der Anzeige (hineingezoomt) oder umgekehrt. */
async function drawMapTile(cv, idx, c, size) {
  const dpr = Math.min(3, window.devicePixelRatio || 1), ext = idx.extent || 4096, lv = idx.levels, near = lv[lv.length - 1];
  const z = c.z, lz = z >= near - 1 ? near : lv[0], d = z - lz, parts = [];
  if (d >= 0) { const sx = c.x >> d, sy = c.y >> d; parts.push([sx, sy, size * (1 << d) / ext, -(c.x - (sx << d)) * size, -(c.y - (sy << d)) * size]); }
  else { const n = 1 << -d; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) parts.push([(c.x << -d) + i, (c.y << -d) + j, size / n / ext, i * size / n, j * size / n]); }
  const got = await Promise.all(parts.map(p => mapTile(idx, lz, p[0], p[1])));
  cv.width = cv.height = Math.round(size * dpr);
  const ctx = cv.getContext('2d'), grow = Math.pow(1.38, z - 13);
  const each = (fn) => got.forEach((t, i) => { if (!t) return; const p = parts[i]; ctx.setTransform(dpr * p[2], 0, 0, dpr * p[2], dpr * p[3], dpr * p[4]); fn(t, p[2]); });
  ctx.fillStyle = MAP_STYLE.land; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = MAP_STYLE.green; each(t => fillAreas(ctx, t.g));
  ctx.fillStyle = MAP_STYLE.water; each(t => fillAreas(ctx, t.w));
  ctx.strokeStyle = MAP_STYLE.water; each((t, s) => { ctx.lineWidth = Math.max(0.8, 2.2 * grow) / s; ctx.beginPath(); tracePaths(ctx, t.l); ctx.stroke(); });
  for (let k = 4; k >= 0; k--) {
    if ((k === 4 && z < 13) || (k === 3 && z < 12) || (k === 2 && z < 10)) continue;       // Wege, Wohn- und Nebenstraßen erst aus der Nähe
    ctx.strokeStyle = MAP_STYLE.road[k];
    each((t, s) => { ctx.lineWidth = Math.max(k < 2 ? 0.9 : 0.5, MAP_STYLE.base[k] * grow) / s; ctx.beginPath(); tracePaths(ctx, t.r[k]); ctx.stroke(); });
  }
}
function ownTiles(L, idx) {
  const Grid = L.GridLayer.extend({ createTile(c, done) { const cv = document.createElement('canvas'); cv.className = 'leaflet-tile'; drawMapTile(cv, idx, c, 256).then(() => done(null, cv), () => done(null, cv)); return cv; } });
  return new Grid({ minZoom: 8, maxZoom: 16, keepBuffer: 1, attribution: OSM_CREDIT });
}
function mapLabels(L, map, places) {      // wenige Ortsnamen: nach Rang und Zoom, ohne Überlappung
  const group = L.layerGroup().addTo(map);
  const draw = () => {
    group.clearLayers();
    const z = map.getZoom(), b = map.getBounds(), size = map.getSize(), used = [[size.x - 120, size.y - 22, size.x, size.y]];      // unten rechts steht der Quellenhinweis
    for (const [la, lo, name, rank] of places) {
      if (rank === 0 ? z > 11.5 : rank === 1 ? (z < 9 || z > 13.5) : rank === 2 ? z < 12 : z < 11.5) continue;
      if (!b.contains([la, lo])) continue;
      const p = map.latLngToContainerPoint([la, lo]), w = name.length * (rank === 0 ? 11.5 : 6.8) + 18, box = [p.x - w / 2, p.y - 10, p.x + w / 2, p.y + 10];
      if (box[0] < 4 || box[2] > size.x - 4 || box[1] < 2 || box[3] > size.y - 2) continue;      // keine angeschnittenen Namen
      if (used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])) continue;
      used.push(box);
      const el = document.createElement('span'); el.textContent = name;
      L.marker([la, lo], { icon: L.divIcon({ className: 'maplbl r' + rank, html: el, iconSize: [0, 0] }), interactive: false, keyboard: false }).addTo(group);
    }
  };
  map.on('moveend', draw); draw();
}
async function mountRoute(box, m, sport, big, onMap) {      // m: Modell der Aufzeichnung; onMap bekommt { color(Stücke), mark(Punkt, Farbe) }
  routeMaps = routeMaps.filter(m => m.getContainer().isConnected || (m.remove(), false));
  const pts = m.pts; let L, idx;
  try { [L, idx] = await Promise.all([loadLeaflet(), mapIndex()]); }
  catch (e) { box.classList.add('off'); if (big) toast('Karte nicht geladen: kein Netz'); return; }
  if (!box.isConnected || pts.length < 2) return;
  const b = idx && idx.bbox, own = !!b && pts.every(p => p[0] >= b[0] && p[0] <= b[2] && p[1] >= b[1] && p[1] <= b[3]);
  const css = getComputedStyle(document.documentElement), col = (css.getPropertyValue(sport === 'run' ? '--run' : sport === 'ride' ? '--ride' : '--accent') || '#19e0a3').trim();
  box.replaceChildren(); box.classList.add('live');
  const map = L.map(box, { zoomControl: false, attributionControl: false, zoomSnap: 0.25, minZoom: own ? 8 : 3, maxZoom: own ? 16 : 18, dragging: big, touchZoom: big, doubleClickZoom: big, scrollWheelZoom: big,
    boxZoom: false, keyboard: false, bounceAtZoomLimits: false, maxBounds: own ? [[b[0], b[1]], [b[2], b[3]]] : undefined, maxBoundsViscosity: 1 });
  L.control.attribution({ prefix: false }).addTo(map);
  if (own) { ownTiles(L, idx).addTo(map); mapPlaces(idx).then(pl => { if (pl && box.isConnected) mapLabels(L, map, pl); }); }
  else L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'osmdim', attribution: OSM_CREDIT }).addTo(map);
  L.polyline(pts, { color: '#06080a', weight: big ? 8 : 7, opacity: 0.55, interactive: false }).addTo(map);
  const line = L.polyline(pts, { color: col, weight: big ? 4 : 3.5, interactive: false }).addTo(map), pad = big ? [30, 30] : [24, 24], tint = L.layerGroup().addTo(map);
  L.circleMarker(pts[pts.length - 1], { radius: 5, color: '#f4f5f6', weight: 2.5, fillColor: MAP_STYLE.land, fillOpacity: 1, interactive: false }).addTo(map);
  L.circleMarker(pts[0], { radius: 5, color: MAP_STYLE.land, weight: 2, fillColor: '#f4f5f6', fillOpacity: 1, interactive: false }).addTo(map);
  let pin = null;
  if (onMap) onMap({
    color(parts) { tint.clearLayers(); line.setStyle({ opacity: 0 }); parts.forEach(q => L.polyline(q.p, { color: q.c, weight: big ? 4.5 : 4, interactive: false }).addTo(tint)); },
    mark(pt, c) { if (!pt) { if (pin) { pin.remove(); pin = null; } return; } if (!pin) pin = L.circleMarker(pt, { radius: 7, color: '#f4f5f6', weight: 2.5, fillOpacity: 1, interactive: false }).addTo(map); pin.setLatLng(pt).setStyle({ fillColor: c }); },
  });
  map.fitBounds(line.getBounds(), { padding: pad, animate: false });
  routeMaps.push(map);
  setTimeout(() => { if (box.isConnected) { map.invalidateSize(false); map.fitBounds(line.getBounds(), { padding: pad, animate: false }); } }, 450);     // das Blatt fährt erst herein
}
function routeBox(x, sport, big, m, onMap) { const box = h('div', { class: 'routemap' + (big ? ' big' : '') }, routeLine(x.tl, sport, 'ph')); setTimeout(() => mountRoute(box, m, sport, big, onMap), 0); return box; }
function routeSheet(x, iso) {      // große Karte mit Kurve; ohne Einheit aus der App (x.id) steht hier auch die ganze Auswertung
  const sp = SPORT[x.s] ? x.s : 'other';
  sheet(x.t || SPORT[sp][1], h('div', { class: 'metas' }, chip('calendar', weekday(iso) + ' ' + shortDate(iso)), x.k != null ? chip('route', deNum(x.k) + ' km') : null, x.m != null ? chip('clock', durText(x.m)) : null), x.id ? null : linksDone({ sport: sp, date: iso, km: x.k, label: x.t }), recBlock(x, iso, true, !x.id));
}
// ---------- Aufzeichnung: Karte, Kurve, Soll/Ist, Kilometer (data/tracks/<tr>.json) ----------
/* Alle Zahlen (Minuten je Bereich, Splits, Drift, Form) rechnet scripts/build_tracks.py im Daten-Repo aus den Samples der
   Uhr; hier werden sie nur gezeichnet. Eine Wahl (Puls, Pace, Kadenz bzw. Leistung) färbt Karte und Kurve zugleich.
   Farben: unter dem Ziel blau, im Ziel grün, darüber gelb, über der Grenze rot; ohne Ziel die drei Zonen. Größen ohne
   Ziel (Pace, Tempo) laufen in Helligkeitsstufen der Sportfarbe: dunkel = langsam, hell = schnell. */
const REC_C = { under: '#5aa9ff', in: '#19e0a3', over: '#ffb648', limit: '#ff6b6b' };
const REC_RAMP = { run: ['#7d4517', '#a85e22', '#d47a33', '#ff9d4d', '#ffbf8a', '#ffe0c6'], ride: ['#1f4e80', '#2f72b5', '#4a96e6', '#7bbaff', '#abd3ff', '#dcecff'] };
const recPick = {};                  // zuletzt gewählte Größe je Sportart
function decodeSeries(s) { const a = decodeInts(s || ''); for (let i = 1; i < a.length; i++) a[i] += a[i - 1]; return a; }
function recPace(v) { return paceText2(1000 / v / 60); }      // m/s → min/km
function recTime(s) { return s <= 0 ? '–' : s < 60 ? Math.round(s) + '″' : durText(s / 60); }
function recModel(doc) {
  const s = doc.s || {}, m = { doc, ax: s.ax, step: s.st, n: s.n, v: {}, pts: doc.line ? decodeLine(doc.line) : null, d: doc.d ? decodeSeries(doc.d) : null };
  for (const k of ['hr', 'v', 'w', 'cad', 'alt']) if (s[k]) m.v[k] = decodeSeries(s[k]).map(x => k === 'v' ? x / 1000 : k === 'alt' ? x / 10 : x);
  m.total = m.ax === 'm' && doc.km ? doc.km * 1000 : m.n * m.step;
  const g = doc.goal || {}, run = doc.sport === 'run';
  m.keys = [m.v.hr ? 'hr' : null, !run && m.v.w ? 'w' : null, m.v.v ? 'v' : null, run && m.v.cad ? 'cad' : null].filter(Boolean);
  const rg = (k) => { const a = m.v[k].slice().sort((x, y) => x - y), q = (f) => a[Math.min(a.length - 1, Math.round(f * (a.length - 1)))]; return [q(0.04), q(0.96)]; };
  const zones = (k, z) => ({ cls: (x) => x <= z[0] ? 'in' : x <= z[1] ? 'over' : 'limit', legend: [['in', 'Z1 bis ' + z[0]], ['over', 'Z2 bis ' + z[1]], ['limit', 'Z3']], secs: k === 'w' ? doc.rngw : doc.rng && doc.rng.s, marks: [z[0], z[1]] });
  m.scale = (k) => {
    if (k === 'hr' && g.hr && doc.rng && doc.rng.by === 'goal') {
      const [lo, hi, mx] = g.hr;
      return { cls: (x) => lo && x < lo ? 'under' : x <= hi ? 'in' : x <= mx ? 'over' : 'limit', band: [lo, hi], marks: [mx], secs: doc.rng.s,
        legend: [['under', 'unter ' + lo], ['in', lo ? lo + '–' + hi : 'bis ' + hi], ['over', 'bis ' + mx], ['limit', 'über ' + mx]] };
    }
    if (k === 'hr' && doc.zn && doc.zn.hr) return zones('hr', doc.zn.hr);
    if (k === 'w' && doc.zn && doc.zn.w) return Object.assign(zones('w', doc.zn.w), g.w ? { band: [g.w[0], g.w[1]] } : {});
    if (k === 'cad' && g.cad) return { cls: (x) => x < g.cad[0] ? 'under' : 'in', band: g.cad, legend: [['under', 'unter ' + g.cad[0]], ['in', 'ab ' + g.cad[0]]] };
    const [a, b] = rg(k), ramp = REC_RAMP[run ? 'run' : 'ride'];
    return { ramp, range: [a, b], color: (x) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((x - a) / ((b - a) || 1) * ramp.length)))] };
  };
  m.colorOf = (k) => { const sc = m.scale(k); return sc.color || ((x) => REC_C[sc.cls(Math.round(x))]); };
  return m;
}
const REC_M = { hr: ['Puls', 'heart', 'bpm', (x) => String(Math.round(x))], w: ['Leistung', 'bolt', 'W', (x) => String(Math.round(x))], cad: ['Kadenz', 'repeat', '/min', (x) => String(Math.round(x))], v: ['Pace', 'gauge', '/km', recPace] };
function recMeta(k, sport) { return k === 'v' && sport !== 'run' ? ['Tempo', 'gauge', 'km/h', (x) => deNum(Math.round(x * 36) / 10)] : REC_M[k]; }
function recSegments(m, k) {        // Route in gleichfarbige Stücke teilen, genau an den Stützstellen der Kurve
  const col = m.colorOf(k), val = m.v[k], out = []; let cur = null;
  const at = (x) => col(val[Math.max(0, Math.min(m.n - 1, Math.floor(x / m.step)))]);
  const add = (c, a, b) => { if (cur && cur.c === c) cur.p.push(b); else { cur = { c, p: [a, b] }; out.push(cur); } };
  for (let i = 0; i + 1 < m.pts.length; i++) {
    const a = m.pts[i], b = m.pts[i + 1], da = m.d[i], db = m.d[i + 1];
    if (db - da < 1) { add(at(da), a, b); continue; }
    let x = da, p = a;
    while (x < db) { const nx = Math.min(db, (Math.floor(x / m.step + 1e-6) + 1) * m.step), f = (nx - da) / (db - da), q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; add(at((x + nx) / 2), p, q); x = nx; p = q; }
  }
  return out;
}
function recPoint(m, x) {           // Punkt der Route bei Distanz x
  let lo = 0, hi = m.d.length - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (m.d[mid] <= x) lo = mid; else hi = mid; }
  const a = m.pts[lo], b = m.pts[hi], f = m.d[hi] > m.d[lo] ? Math.max(0, Math.min(1, (x - m.d[lo]) / (m.d[hi] - m.d[lo]))) : 0;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
function recCurve(m, k, onAt) {     // Kurve über die Strecke; Höhe als Schattenriss, Ziel als Band, Finger zieht die Marke
  const W = 340, H = 138, L = 4, R = 4, T = 10, B = 20, val = m.v[k], sc = m.scale(k), col = m.colorOf(k), meta = recMeta(k, m.doc.sport);
  const srt = val.slice().sort((a, b) => a - b), q = (f) => srt[Math.round(f * (srt.length - 1))];
  let lo = q(k === 'hr' ? 0.02 : 0.03), hi = q(k === 'hr' ? 1 : 0.985);
  if (sc.band) { lo = Math.min(lo, sc.band[0] || lo); hi = Math.max(hi, sc.band[1]); }
  if (m.doc.rng && m.doc.rng.by === 'goal' && k === 'hr') hi = Math.max(hi, sc.marks[0]);
  const pad = (hi - lo) * 0.08 || 1; lo -= pad; hi += pad;
  const x = (i) => L + (i + 0.5) / m.n * (W - L - R), y = (v) => T + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - T - B), f1 = (n) => n.toFixed(1), el = [], top = [];      // top: Beschriftung über den Linien
  if (m.v.alt) { const a0 = Math.min(...m.v.alt), a1 = Math.max(...m.v.alt), sp = Math.max(a1 - a0, 40), base = H - B;
    el.push(svg('path', { class: 'elev', d: 'M' + f1(x(0)) + ' ' + base + m.v.alt.map((a, i) => 'L' + f1(x(i)) + ' ' + f1(base - 4 - (a - a0) / sp * 34)).join('') + 'L' + f1(x(m.n - 1)) + ' ' + base + 'Z' })); }
  if (sc.band) { const y1 = y(sc.band[1]), y0 = sc.band[0] ? y(sc.band[0]) : H - B; el.push(svg('rect', { class: 'band', x: 0, width: W, y: f1(y1), height: f1(Math.max(1, y0 - y1)), rx: 3 })); }
  (sc.marks || []).filter(v => v > lo && v < hi).forEach((v, i, a) => { el.push(svg('line', { class: 'lim' + (i === a.length - 1 && v === sc.marks[sc.marks.length - 1] ? ' hard' : ''), x1: 0, x2: W, y1: f1(y(v)), y2: f1(y(v)) })); top.push(svg('text', { class: 'lbl end', x: W - 4, y: f1(y(v) - 3) }, meta[3](v))); });
  let run = null; const lines = [];
  val.forEach((v, i) => { const c = col(v), p = f1(x(i)) + ',' + f1(y(v)); if (run && run.c === c) run.p.push(p); else { if (run) run.p.push(p); run = { c, p: [p] }; lines.push(run); } });
  lines.forEach(r => el.push(svg('polyline', { class: 'rl', points: r.p.length > 1 ? r.p.join(' ') : r.p[0] + ' ' + r.p[0], stroke: r.c })));
  const km = m.ax === 'm', tot = km ? m.total / 1000 : m.total / 60, stp = [1, 2, 5, 10, 20, 25, 50, 100].find(s => tot / s <= 8) || 200;
  const up = m.v.alt && m.doc.st && m.doc.st.up != null ? m.doc.st.up + ' hm' : '';
  for (let t = stp; t < tot * (up ? 0.86 : 0.96); t += stp) el.push(svg('text', { class: 'lbl mid', x: f1(L + t / tot * (W - L - R)), y: H - 5 }, String(t)));
  el.push(svg('text', { class: 'lbl', x: 2, y: H - 5 }, km ? 'km' : 'min'), up ? svg('text', { class: 'lbl end', x: W - 2, y: H - 5 }, up) : null);
  if (sc.ramp) { top.push(svg('text', { class: 'lbl end', x: W - 4, y: T + 2 }, meta[3](hi)), svg('text', { class: 'lbl end', x: W - 4, y: H - B - 4 }, meta[3](lo))); }
  const hair = svg('line', { class: 'hair', y1: T - 6, y2: H - B, x1: 0, x2: 0, visibility: 'hidden' }), dot = svg('circle', { class: 'hdot', r: 4.5, visibility: 'hidden' });
  const box = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart reccurve', role: 'img', 'aria-label': meta[0] + ' über die Strecke, ' + meta[3](q(0.5)) + ' ' + meta[2] + ' im Mittel' }, el, top, hair, dot);
  const show = (ev) => { const r = box.getBoundingClientRect(), i = Math.max(0, Math.min(m.n - 1, Math.floor(((ev.clientX - r.left) / r.width * W - L) / (W - L - R) * m.n)));
    for (const [e, a] of [[hair, { x1: f1(x(i)), x2: f1(x(i)) }], [dot, { cx: f1(x(i)), cy: f1(y(val[i])), fill: col(val[i]) }]]) { for (const z of Object.keys(a)) e.setAttribute(z, a[z]); e.setAttribute('visibility', 'visible'); }
    onAt(i); };
  const hide = () => { hair.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); onAt(null); };
  box.addEventListener('pointerdown', (ev) => { try { box.setPointerCapture(ev.pointerId); } catch (e) { /* alte Browser */ } show(ev); });
  box.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || ev.buttons || ev.pressure > 0) show(ev); });
  box.addEventListener('pointerup', (ev) => { if (ev.pointerType !== 'mouse') hide(); }); box.addEventListener('pointercancel', hide); box.addEventListener('pointerleave', hide);
  return box;
}
function recRange(m, k) {           // Zeit je Bereich: Balken und Legende in einem
  const sc = m.scale(k), meta = recMeta(k, m.doc.sport);
  if (sc.ramp) return h('div', { class: 'rrange' }, h('div', { class: 'rramp' }, sc.ramp.map(c => svg('svg', { viewBox: '0 0 10 10', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, svg('rect', { width: 10, height: 10, fill: c })))), h('div', { class: 'row spread small muted' }, h('span', {}, meta[3](sc.range[0])), h('span', {}, meta[3](sc.range[1]) + ' ' + meta[2])));
  const secs = sc.secs || sc.legend.map(([c]) => m.v[k].filter(x => sc.cls(Math.round(x)) === c).length), sum = secs.reduce((a, b) => a + b, 0) || 1, timed = !!sc.secs;
  const it = sc.legend.map(([c, l], i) => ({ c, l, s: secs[i] || 0 })).filter(x => x.s > 0);
  return h('div', { class: 'rrange' }, h('div', { class: 'zbar' }, it.map(x => pbar('rc-' + x.c, x.s / sum * 100))),
    h('div', { class: 'rleg' }, it.map(x => h('span', {}, h('i', { class: 'zdot rc-' + x.c }), x.l, h('b', {}, timed ? recTime(x.s) : Math.round(x.s / sum * 100) + ' %')))));
}
function recMain(doc, m, en, iso, big) {      // Karte, Wahl, Kurve, Zeit je Bereich
  const sp = doc.sport, keys = m.keys; if (!keys.length) return null;
  let k = keys.includes(recPick[sp]) ? recPick[sp] : keys[0], map = null;
  const out = h('div', { class: 'recread' }), slot = h('div', {}), rng = h('div', {}), seg = h('div', { class: 'seg recseg' });
  const st = doc.st || {}, avg = () => k === 'hr' ? [st.hr, st.mx ? 'max ' + st.mx : ''] : k === 'w' ? [st.w, st.np ? 'NP ' + st.np : ''] : k === 'cad' ? [st.cad, ''] : [null, ''];
  const read = (i) => {
    const meta = recMeta(k, sp), v = i == null ? null : m.v[k][i], mean = k === 'v' ? (doc.sp && doc.sp.length ? doc.sp.reduce((a, x) => a + x[0], 0) / doc.sp.reduce((a, x) => a + x[1], 0) : null) : avg()[0];
    out.replaceChildren(h('strong', {}, i == null ? (mean == null ? '–' : 'Ø ' + meta[3](mean)) : meta[3](v)), h('span', { class: 'u' }, meta[2]),
      h('span', { class: 'at' }, i == null ? avg()[1] : m.ax === 'm' ? 'km ' + deNum(Math.round((i + 0.5) * m.step / 100) / 10) : Math.round((i + 0.5) * m.step / 60) + ' min'));
    if (map && m.pts) map.mark(i == null ? null : recPoint(m, (i + 0.5) * m.step), v == null ? null : m.colorOf(k)(v));
  };
  const draw = () => {
    seg.replaceChildren(...keys.map(x => h('button', { class: 'segb' + (x === k ? ' on' : ''), 'aria-pressed': x === k ? 'true' : 'false', onclick: () => { if (x === k) return; k = recPick[sp] = x; draw(); } }, recMeta(x, sp)[0])));
    slot.replaceChildren(recCurve(m, k, read)); rng.replaceChildren(recRange(m, k)); if (map) map.color(recSegments(m, k)); read(null);
  };
  const mapEl = m.pts ? routeBox(en, sp, big, m, (hnd) => { map = hnd; map.color(recSegments(m, k)); }) : null;
  draw();
  return h('div', { class: 'reccard' + (big ? ' big' : '') }, mapEl ? (big ? mapEl : h('div', { class: 'routecard' }, mapEl, h('button', { class: 'rhit', 'aria-label': 'Route groß ansehen', onclick: () => routeSheet(en, iso) }, h('span', { class: 'rexp' }, icon('expand'))))) : null,
    keys.length > 1 ? seg : null, out, slot, rng);
}
function goalRow([ic, l, v, lo, hi, mx, fmt, unit, upOk]) {      // eine Zeile: Zielband, Grenze, Marke, Wert
  const tol = Math.abs(hi) * 0.003, c = lo != null && v < lo - tol ? 'under' : v <= hi + tol || upOk ? 'in' : mx != null && v <= mx + tol ? 'over' : mx != null ? 'limit' : 'over';
  const span = lo != null ? hi - lo : Math.abs(hi) * 0.06, a = Math.min(lo != null ? lo : hi - span, v) - span * 0.7, b = Math.max(hi, mx || hi, v) + span * 0.7, W = 150, px = (z) => (z - a) / (b - a) * W;
  return h('div', { class: 'grow2', role: 'img', 'aria-label': l + ' ' + fmt(v) + ' ' + unit + ', Ziel ' + (lo != null ? fmt(lo) + ' bis ' : 'bis ') + fmt(hi) }, icon(ic), h('span', { class: 'gl' }, l),
    svg('svg', { viewBox: '0 0 ' + W + ' 26', class: 'sibar', 'aria-hidden': 'true' }, svg('rect', { class: 'tr', x: 0, y: 7, width: W, height: 6, rx: 3 }), svg('rect', { class: 'bd', x: px(lo != null ? lo : a).toFixed(1), y: 7, width: Math.max(3, px(hi) - px(lo != null ? lo : a)).toFixed(1), height: 6, rx: 3 }),
      mx != null && mx > hi + tol ? svg('line', { class: 'mx', x1: px(mx).toFixed(1), x2: px(mx).toFixed(1), y1: 4, y2: 16 }) : null,
      lo != null ? svg('text', { x: px(lo).toFixed(1), y: 24 }, fmt(lo)) : null, svg('text', { x: px(hi).toFixed(1), y: 24, class: 'e' }, fmt(hi)),
      svg('circle', { cx: px(v).toFixed(1), cy: 10, r: 5.5, fill: REC_C[c] })),
    h('span', { class: 'gv' }, fmt(v), unit ? h('i', {}, ' ' + unit) : null), icon(c === 'in' ? 'check' : c === 'under' ? 'dn' : 'up', 'gs rt-' + c));
}
function recGoals(doc) {            // Soll/Ist: Zielband, Grenze und Marke je Größe
  const g = doc.goal || {}, st = doc.st || {}, rows = [], paceS = (s) => paceText2(s / 60);
  if (g.km && doc.km) rows.push(['route', 'Distanz', doc.km, g.km[0], g.km[1], g.km[2], (x) => deNum(x), 'km']);
  if (g.min && st.s) rows.push(['clock', 'Dauer', st.s / 60, g.min[0], g.min[1], g.min[2], (x) => Math.floor(x / 60) + ':' + String(Math.round(x % 60)).padStart(2, '0'), 'h']);
  if (g.hr && st.hr) rows.push(['heart', 'Puls Ø', st.hr, g.hr[0], g.hr[1], g.hr[2], (x) => String(Math.round(x)), '']);
  if (g.w && st.np) rows.push(['bolt', 'Leistung NP', st.np, g.w[0], g.w[1], g.w[2], (x) => String(Math.round(x)), 'W']);
  if (g.km1 && st.km1) rows.push(['timer', 'Erster km', -st.km1, g.km1[1] ? -g.km1[1] : null, -g.km1[0], null, (x) => paceS(-x), '']);
  if (g.cad && st.cad) rows.push(['repeat', 'Kadenz', st.cad, g.cad[0], g.cad[1], null, (x) => String(Math.round(x)), '', true]);
  if (!rows.length) return null;
  return h('div', { class: 'pcard recgoal' }, h('div', { class: 'kicker' }, 'Soll und Ist'), rows.map(goalRow));
}
function recSplits(doc) {           // je Kilometer bzw. Viertel: Abstand zum Schnitt als Balken nach oben (schneller, stärker) oder unten
  const sp = (doc.sp || []).filter(x => x[0] > 0), run = doc.sport === 'run'; if (sp.length < 2) return null;
  const byW = !run && sp.every(x => x[3] != null), val = sp.map(x => byW ? x[3] : x[0] / x[1]), fmt = byW ? (x) => Math.round(x) + ' W' : run ? recPace : (x) => deNum(Math.round(x * 36) / 10);
  const tw = sp.reduce((a, x) => a + (byW ? x[1] : x[1]), 0), mean = sp.reduce((a, x, i) => a + val[i] * x[1], 0) / tw, full = sp.map(x => x[0] >= 500 || !run);
  const dev = val.map(x => x - mean), mxd = Math.max(...dev.map(Math.abs), mean * 0.03), W = 340, n = sp.length, cw = W / n, mid = 50, amp = 24, every = n > 24 ? 4 : n > 14 ? 3 : n > 9 ? 2 : 1, best = val.reduce((b, x, i) => full[i] && (b < 0 || x > val[b]) ? i : b, -1);
  return h('div', { class: 'pcard' }, h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, run ? 'Kilometer' : 'Viertel'), h('span', { class: 'small muted' }, 'Ø ' + fmt(mean) + (run ? ' /km' : byW ? ' in Fahrt' : ' km/h'))),
    svg('svg', { viewBox: '0 0 ' + W + ' 112', class: 'chart recsp ' + doc.sport, role: 'img', 'aria-label': sp.map((x, i) => (i + 1) + ': ' + fmt(val[i]) + (x[2] ? ', Puls ' + x[2] : '')).join('; ') },
      svg('line', { class: 'base', x1: 0, x2: W, y1: mid, y2: mid }),
      sp.map((x, i) => { const hgt = Math.max(1.5, Math.abs(dev[i]) / mxd * amp), up = dev[i] >= 0, bw = Math.min(26, cw - 4) * (run && x[0] < 950 ? Math.max(0.35, x[0] / 1000) : 1), cx = (i + 0.5) * cw, lab = i % every === 0 || i === best;
        return [svg('rect', { class: 'sb' + (i === best ? ' hi' : ''), x: (cx - bw / 2).toFixed(1), y: (up ? mid - hgt : mid).toFixed(1), width: bw.toFixed(1), height: hgt.toFixed(1), rx: 3 }),
          lab ? svg('text', { class: 'lbl mid v', x: cx.toFixed(1), y: 12 }, fmt(val[i])) : null, lab ? svg('text', { class: 'lbl mid', x: cx.toFixed(1), y: 92 }, run && i === n - 1 && x[0] < 950 ? deNum(Math.round(x[0] / 100) / 10) : String(i + 1) + (run ? '' : '.')) : null,
          lab && x[2] ? svg('text', { class: 'lbl mid hr', x: cx.toFixed(1), y: 107 }, '♥ ' + x[2]) : null]; })));
}
// ---------- Krafteinheit als Grafik: Soll und Ist, Sätze je Übung, Muskeln der Woche ----------
/* Alles aus der Einheitendatei: planned (Sätze × Wdh., Last, RIR) gegen die geloggten Sätze. Farbe = Anstrengung nach RIR, wie
   beim Puls: leichter als geplant blau, im Ziel grün, härter gelb, bis zum Limit (RIR 0 oder zwei darunter) rot. Der
   Zielbereich der Wiederholungen ist das grüne Band. e1RM und Hard Sets kommen aus dem Repo. */
function strPlan(e) {               // Vorgabe der Übung als Zahlen; nach „Besetzt“ gilt sie nicht für die Ersatzübung
  const p = e.planned || {}, n = parseInt((String(p.sets || '').match(/^\s*(\d+)\s*[×x]/) || [])[1], 10) || null;
  if (e.swapped_from) return { n, reps: null, rir: parseRir(p.rir), load: null };
  const r = parseReps(p.sets), hm = HOLD_RE.exec(p.sets || ''), k = hm && /^min/i.test(hm[3]) ? 60 : 1; let load = parseLoad(p.load);
  if (load != null) { const mt = exMeta(e.exercise), [st, o] = gridOf(e.exercise), g = (load - o) / st; if ((mt.no || []).includes(load) || (Math.abs(g - Math.round(g)) > 0.01 && !(mt.ws || []).includes(load))) load = nextWeight(e.exercise, load, -1); }      // die Stufe gibt es am Gerät nicht: die nächste darunter gilt
  return { n, reps: r ? { lo: r.lo * k, hi: r.hi * k } : null, rir: parseRir(p.rir), load };
}
function strEffort(s, rir) {        // 'under' leichter, 'in' im Ziel, 'over' härter, 'limit' am Limit
  if (s.rir_min == null) return 'none';
  if (!rir) return s.rir_max === 0 ? 'limit' : 'in';
  if (s.rir_min > rir.hi) return 'under';
  if (s.rir_max >= rir.lo) return 'in';
  return s.rir_max === 0 || s.rir_max <= rir.lo - 2 ? 'limit' : 'over';
}
function strWork(e) { return e.sets.map((s, i) => ({ s, i })).filter(x => x.s.set_type !== 'warmup'); }
function strTimes(ses) {            // Minuten je Übung und Pausen: jeder Abschnitt zwischen zwei Haken gehört zur Übung des späteren Satzes
  const all = [], out = new Map();
  ses.exercises.forEach(e => { out.set(e, { min: 0, rest: [] }); e.sets.forEach(s => { const t = Date.parse(s.done_at || ''); if (t) all.push({ t, s, e }); }); });
  all.sort((a, b) => a.t - b.t);
  for (let i = 1; i < all.length; i++) { const a = all[i - 1], b = all[i], gap = (b.t - a.t) / 1000, o = out.get(b.e); if (gap > 45 * 60) continue; o.min += gap / 60;
    if (a.e === b.e && a.s.set_type === 'work' && b.s.set_type === 'work') { const r = gap - (doneTimed(b.e) ? b.s.reps : b.s.reps * 3.5); if (r >= 15) o.rest.push(r); } }       // ohne die Dauer des Satzes selbst, geschätzt mit 3,5 s je Wdh.
  return out;
}
function strRings(ses, timed) {     // timed: die Dauer steht schon in der Karte „Zeit“
  const T = { sets: [0, 0], load: [0, 0], reps: [0, 0], rir: [0, 0] }, hit = (k, ok) => { T[k][1]++; if (ok) T[k][0]++; }; let any = false, capped = 0;
  for (const e of ses.exercises) { const p = strPlan(e), w = strWork(e); if (p.n) p.n = Math.max(1, p.n - (e.cut || 0));      // bewusst gekürzte Sätze fehlen nicht
    if (p.n) { any = true; T.sets[0] += w.length; T.sets[1] += p.n; capped += Math.min(w.length, p.n); }
    for (const { s } of w) { if (p.load != null) hit('load', (s.weight_kg || 0) >= p.load); if (p.reps) hit('reps', s.reps >= p.reps.lo); if (p.rir && s.rir_min != null) hit('rir', strEffort(s, p.rir) === 'in'); } }
  const miss = (ses.skipped || []).filter(x => !x.opt && !x.cut); miss.forEach(x => { const n = parseInt(x.sets, 10); if (n) T.sets[1] += n; });
  if (!any) return null;
  const ring = (k, ic, l, tip, f) => T[k][1] ? h('div', { class: 'sring', role: 'img', 'aria-label': l + ': ' + T[k][0] + ' von ' + T[k][1] + ' ' + tip }, miniRing(f != null ? f : T[k][0] / T[k][1], icon(ic), 'strength'), h('strong', {}, String(T[k][0]), h('i', {}, '/' + T[k][1])), h('span', {}, l)) : null;
  const tm = ses.time && ses.time.plan_min, dur = !timed && tm && ses.duration_min ? goalRow(['clock', 'Dauer', ses.duration_min, null, tm, ses.time.budget_min > tm ? ses.time.budget_min : null, (x) => String(Math.round(x)) + '′', '']) : null;
  return h('div', { class: 'pcard recgoal strgoal' }, h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, 'Soll und Ist'), iconBtn('info', 'So liest du die Grafik', strInfo, 'bare sm')),
    h('div', { class: 'srings' }, ring('sets', 'layers', 'Sätze', 'geplanten Sätzen', capped / T.sets[1]), ring('load', 'weight', 'Last', 'Sätzen mit der geplanten Last'), ring('reps', 'repeat', 'Wdh.', 'Sätzen im Zielbereich oder darüber'), ring('rir', 'gauge', 'RIR', 'Sätzen im Ziel-RIR')),
    dur, (ses.skipped || []).length ? h('div', { class: 'sskip' }, ses.skipped.map(x => h('span', {}, icon('x'), x.exercise, x.opt ? h('i', {}, 'Add-on') : null))) : null,
    h('div', { class: 'rleg' }, [['under', 'leichter'], ['in', 'im Ziel'], ['over', 'härter'], ['limit', 'am Limit']].map(([c, l]) => h('span', {}, h('i', { class: 'zdot rc-' + c }), l))));
}
function strInfo() {
  sheet('So liest du die Grafik', h('div', { class: 'facts' }, [['repeat', 'Jeder Punkt ist ein Satz, die Zahl sind die Wiederholungen. Das grüne Band ist der geplante Bereich.'], ['gauge', 'Die Farbe zeigt die Anstrengung nach RIR gegen das Ziel: blau leichter, grün im Ziel, gelb härter, rot am Limit.'],
    ['undo', 'Der kleine graue Punkt links ist derselbe Satz vom letzten Mal im selben Bereich (schwer oder leicht), wenn die Last gleich war.'], ['chart', 'Oben rechts: e1RM gegen das letzte Mal im selben Bereich; der Stern steht für einen neuen Bestwert.'], ['timer', 'Die Pause ist geschätzt: Zeit zwischen zwei Haken minus 3,5 Sekunden je Wiederholung.'], ['note', 'Tipp auf einen Satz ändert ihn; die Zeile darunter klappt Aufwärmsätze und Notiz auf.']].map(([ic, t]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, t)))));
}
function strChart(ses, e, last) {   // Sätze als Punkte: Höhe = Wiederholungen, Farbe = Anstrengung, darunter Last und RIR
  const p = strPlan(e), w = strWork(e), W = 340, H = 100, R = 13, T = R + 3, B = 53, add = 34, n = w.length, cw = Math.min(76, (W - add - 8) / Math.max(1, n)), x0 = 0, timed = doneTimed(e);
  const prev = last ? last.sets.filter(s => s[3] === 'w') : [], ghost = w.map(({ s }, i) => prev[i] && prev[i][0] === (s.weight_kg || 0) ? prev[i][1] : null);
  const vals = w.map(x => x.s.reps).concat(ghost.filter(v => v != null), p.reps ? [p.reps.lo, p.reps.hi] : []); let lo = Math.min(...vals), hi = Math.max(...vals);
  const minSp = timed ? 20 : 3; if (hi - lo < minSp) { const m = (hi + lo) / 2; lo = m - minSp / 2; hi = m + minSp / 2; }
  const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (B - T), cx = (i) => x0 + (i + 0.5) * cw, f1 = (z) => z.toFixed(1), half = Math.max(5, (B - T) / (hi - lo) * 0.5);
  const act = (label, fn) => ({ role: 'button', tabindex: 0, 'aria-label': label, class: 'hit', onclick: fn, onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fn(); } } });
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart strchart', role: 'group', 'aria-label': 'Sätze ' + e.exercise },
    p.reps && n ? svg('rect', { class: 'band', x: 0, width: f1(n * cw), y: f1(y(p.reps.hi) - half), height: f1(y(p.reps.lo) - y(p.reps.hi) + 2 * half), rx: 6 }) : null,
    n > 1 ? svg('polyline', { class: 'ln', points: w.map((x, i) => f1(cx(i)) + ',' + f1(y(x.s.reps))).join(' ') }) : null,
    w.map(({ s, i: idx }, i) => { const c = strEffort(s, p.rir), kg = s.weight_kg || 0, dif = p.load != null && kg !== p.load ? (kg > p.load ? '↑' : '↓') : '', mid = s.rir_min == null ? null : (s.rir_min + s.rir_max) / 2;
      return [ghost[i] != null ? svg('circle', { class: 'gh', cx: f1(cx(i) - R - 7), cy: f1(y(ghost[i])), r: 3 }) : null,
        svg('circle', { class: 'sd e-' + c, cx: f1(cx(i)), cy: f1(y(s.reps)), r: R }), svg('text', { class: 'sr', x: f1(cx(i)), y: f1(y(s.reps) + 4.4) }, String(s.reps)),
        svg('text', { class: 'sk', x: f1(cx(i)), y: 82 }, (kg ? deNum(kg) : '–') + dif), svg('text', { class: 'lbl mid', x: f1(cx(i)), y: 96 }, mid == null ? '' : 'RIR ' + rirText(mid)),
        svg('rect', Object.assign({ x: f1(cx(i) - cw / 2), y: 0, width: f1(cw), height: H, rx: 10 }, act('Satz ' + (i + 1) + ': ' + deNum(kg) + ' kg mal ' + s.reps + (timed ? ' Sekunden' : '') + (mid == null ? '' : ', RIR ' + rirText(mid)) + ', ändern', () => setSheet(ses, e, idx))))]; }),
    svg('g', {}, svg('circle', { class: 'addc', cx: W - add / 2, cy: (T + B) / 2, r: 11 }), svg('path', { class: 'addp', d: 'M' + (W - add / 2 - 4.5) + ' ' + (T + B) / 2 + 'h9M' + (W - add / 2) + ' ' + ((T + B) / 2 - 4.5) + 'v9' }), svg('rect', Object.assign({ x: W - add, y: 0, width: add, height: H, rx: 10 }, act('Satz ergänzen bei ' + e.exercise, () => setSheet(ses, e, null))))));
}
function strExercise(ses, e, times) {
  const hst = exHistory(e.exercise), cur = hst.find(x => x.d === ses.date), before = hst.filter(x => x.d < ses.date), bd = cur && !doneTimed(e) ? bandOfDay(cur) : null, last = bd ? lastInBand(e.exercise, bd, ses.date) : before[before.length - 1], eb = before.filter(x => x.e != null), es = bd ? eb.filter(x => bandOfDay(x) === bd && dayDiff(x.d, ses.date) <= repRule().days) : eb, ev = cur && cur.e, le = es.length ? es[es.length - 1].e : null, best = eb.length ? Math.max(...eb.map(x => x.e)) : null;
  const diff = ev != null && le != null ? Math.round((ev - le) * 10) / 10 : null, pb = ev != null && best != null && eb.length > 2 && ev > best + 0.05, pl = e.planned || {}, t = times.get(e), warm = e.sets.map((s, i) => ({ s, i })).filter(x => x.s.set_type === 'warmup');
  const med = (a) => { const b = a.slice().sort((x, z) => x - z), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : null; }, rest = t ? med(t.rest) : null, trend = es.concat(ev != null ? [cur] : []).slice(-6).map(x => x.e), pMin = timePlan(ses).of(e);
  return h('div', { class: 'pcard strex' },
    h('button', { class: 'row rowmain', 'aria-label': 'Verlauf ' + e.exercise + (diff != null ? ', e1RM ' + deNum(ev) + ' kg, ' + (diff > 0 ? 'plus ' : diff < 0 ? 'minus ' : 'gleich ') + deNum(Math.abs(diff)) : ''), onclick: () => { exName = e.exercise; backTo = 'done'; exPick = null; show('exercise'); } }, gIcon(groupOf(e.exercise), 'xs c-' + groupOf(e.exercise)), h('strong', { class: 'grow' }, e.exercise),
      e.swapped_from ? h('span', { class: 'tag' }, '⇄') : null, trend.length > 2 ? spark(trend) : null, diff != null ? h('span', { class: 'sdelta ' + (diff > 0 ? 'up' : diff < 0 ? 'dn' : '') }, diff ? icon(pb ? 'star' : diff > 0 ? 'up' : 'dn') : null, diff ? deNum(Math.abs(diff)) : '=') : null),
    strWork(e).length ? strChart(ses, e, last) : null,
    h('details', { class: 'strmore' }, h('summary', { class: 'strfoot', 'aria-label': 'Aufwärmsätze und Notiz' }, icon('down', 'chev'), h('span', { class: 'grow' }, e.swapped_from ? 'statt ' + e.swapped_from : pl.sets ? [pl.sets.replace(/ (je |\/).*$/, ''), String(pl.load || '').replace(/\s*\(.*$/, '').replace(/\/(Seite|Bein)$/, ''), pl.rir ? 'RIR ' + pl.rir.replace(/\s*\(.*$/, '') : ''].filter(Boolean).join(' · ') : 'ohne Vorgabe'),
      t && t.min >= 1 ? h('i', {}, icon('clock'), Math.round(t.min) + '′' + (pMin ? '/' + Math.round(pMin) : '')) : null, rest != null ? h('i', {}, icon('timer'), upClock(Math.round(rest / 5) * 5) + (pl.rest ? '/' + upClock(pl.rest) : '')) : null),
      e.note ? h('div', { class: 'fact' }, icon('note'), h('span', {}, e.note)) : null,
      warm.length ? h('div', { class: 'row strwarm' }, icon('flame'), h('div', { class: 'tokens' }, warm.map(({ s, i }) => h('button', { class: 'tok edit warm', 'aria-label': 'Aufwärmsatz ' + deNum(s.weight_kg || 0) + ' mal ' + s.reps + ' ändern', onclick: () => setSheet(ses, e, i) }, deNum(s.weight_kg || 0) + ' × ' + s.reps)))) : null,
      !e.note && !warm.length ? h('p', { class: 'small muted' }, 'Keine Aufwärmsätze, keine Notiz.') : null));
}
// ---------- Zeit je Übung: geplant gegen gemessen ----------
/* Gemessen wird von Haken zu Haken: Jeder Abschnitt gehört zur Übung des späteren Satzes, also mit Weg, Einstellen und
   Aufwärmsätzen (strTimes). Die Einheit rechnet die App selbst, damit die Karte sofort steht. Typische Zeiten über mehrere
   Einheiten und geplante Minuten älterer Einheiten kommen aus dem Repo (scripts/exercise_times.py, appdata.time). */
function blockName(label) {         // Block im Zeitrahmen → Übungsname: „Add-on: X (OG)“ und „X: Ramp + 4 Sätze“ → „X“
  return String(label || '').replace(/^Add-on:\s*/i, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s*:.*$/, '').trim();
}
function timeDoc() { const t = appdata && appdata.time; return t && t.ex && t.ex.length ? t : null; }
function timePlan(ses) {            // geplante Minuten: aus der Einheit, sonst aus dem Repo
  const p = ses.plan || {}, r = ((appdata && appdata.time && appdata.time.ses) || {})[ses.id] || {};
  return { tot: p.min || (ses.time && ses.time.plan_min) || r.tot || null, wu: p.warm || r.wu || null, of: (e) => (e.planned && e.planned.min) || (r.p || {})[e.exercise] || null };
}
function timeOff(v, p) { const off = (appdata && appdata.time && appdata.time.off) || 2, d = p == null ? 0 : Math.round(v) - p; return Math.abs(d) < off ? '' : d > 0 ? 'over' : 'under'; }
function timeRow(o) {               // Name, Minuten, Unterschied; darunter der Balken, weißer Strich = geplant
  const v = Math.round(o.v), d = o.p == null ? null : v - o.p, c = timeOff(o.v, o.p), pc = (x) => Math.max(0, Math.min(100, x / o.mx * 100)).toFixed(1) + '%', bar = h('b', { class: c }), tick = o.p == null ? null : h('u', {});
  bar.style.width = pc(o.v); if (tick) tick.style.left = pc(o.p);
  return h(o.go ? 'button' : 'div', { class: 'tmr' + (o.one ? ' one' : ''), role: o.go ? null : 'img', onclick: o.go || null, 'aria-label': o.n + ': ' + v + ' Minuten' + (o.p == null ? '' : ', geplant ' + o.p) + (o.one ? ', einmal gemessen' : '') },
    o.ic ? icon(o.ic) : gIcon(groupOf(o.n), 'xs'), h('span', { class: 'n' }, h('span', {}, o.n), o.one ? h('small', {}, '1×') : null),
    h('span', { class: 'v' }, (v < 1 ? '<1' : v) + '′', h('i', { class: c }, d == null ? '' : d > 0 ? '+' + d : d < 0 ? '−' + -d : '=')), h('span', { class: 'tmb' }, bar, tick));
}
function timeLegend() { return h('div', { class: 'rleg tmleg' }, h('span', {}, h('i', { class: 'tmk' }), 'geplant'), [['over', 'länger'], ['in', 'passt'], ['under', 'kürzer']].map(([c, l]) => h('span', {}, h('i', { class: 'zdot rc-' + c }), l))); }
function timeCard(ses) {            // Karte in der erledigten Einheit
  const at = (e) => e.sets.map(s => Date.parse(s.done_at || '')).filter(Boolean), exs = (ses.exercises || []).map(e => ({ e, t: at(e) })).filter(x => x.t.length).sort((a, b) => Math.min(...a.t) - Math.min(...b.t)), t0 = Date.parse(ses.started_at || '');
  if (!exs.length || !t0 || exs.reduce((a, x) => a + x.t.length, 0) < 2) return null;
  const pl = timePlan(ses), times = strTimes(ses), whole = (e) => e.sets.every(s => s.done_at), wu = (Math.min(...exs[0].t) - t0) / 60000, rows = [];      // fehlt ein Zeitstempel, stimmt die Zeit nicht: ohne Vergleich zeigen
  if (wu >= 0.5 && wu < 45) rows.push({ n: 'Warm-up', ic: 'flame', v: wu, p: whole(exs[0].e) ? pl.wu : null });
  for (const { e } of exs) { const v = times.get(e).min; if (v < 0.5) continue; const n = resolveName(e.exercise).name, x = timeDoc() && timeDoc().ex.find(q => q.n === n); rows.push({ n: e.exercise.replace(/\s*\(.*$/, ''), v, p: whole(e) ? pl.of(e) : null, go: x ? () => exTimeSheet(x) : null }); }
  if (rows.length < 2) return null;
  const mx = Math.max(...rows.map(r => Math.max(r.v, r.p || 0))) * 1.04, bud = ses.time && ses.time.budget_min !== pl.tot ? ses.time.budget_min : null;
  return h('div', { class: 'pcard tmcard' }, h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, 'Zeit'), h('span', { class: 'small muted' }, [ses.duration_min ? Math.round(ses.duration_min) + '′' : '', pl.tot ? 'Plan ' + pl.tot + '′' : '', bud ? 'Budget ' + bud + '′' : ''].filter(Boolean).join(' · '))),
    h('div', { class: 'tmx' }, rows.map(r => timeRow(Object.assign(r, { mx })))), rows.some(r => r.p != null) ? timeLegend() : null);
}
function timeTile() {               // Einstieg unter Fortschritt → Kraft
  const t = timeDoc(); if (!t) return null;
  const n = t.ex.filter(x => timeOff(x.m, x.p) === 'over').length, k = t.ex.filter(x => timeOff(x.m, x.p) === 'under').length;
  return h('button', { class: 'ptile timetile', 'data-vt': 'prog:times', onclick: () => { prog.lvl = 'times'; nav('prog:times'); } }, h('span', { class: 'badge-ic' }, icon('clock')),
    h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, 'Zeit je Übung'), h('div', { class: 'small muted' }, n ? n + (n === 1 ? ' dauert' : ' dauern') + ' länger als geplant' : k ? k + (k === 1 ? ' geht' : ' gehen') + ' schneller als geplant' : 'Passt zum Plan')), icon('right', 'faint'));
}
function progTimes() {
  const t = timeDoc(); if (!t) { prog.lvl = 'strength'; return progStrength(); }
  const mx = Math.max(...t.ex.map(x => Math.max(x.m, x.p || 0))) * 1.04, by = (f) => t.ex.filter(f), row = (x) => timeRow({ n: x.n, v: x.m, p: x.p == null ? null : x.p, mx, one: x.k < 2, go: () => exTimeSheet(x) });
  const sec = (title, l) => l.length ? h('div', { class: 'tmsec' }, h('div', { class: 'kicker sep' }, title), h('div', { class: 'pcard' }, h('div', { class: 'tmx' }, l.map(row)))) : null;
  return h('div', { class: 'page' }, h('div', { class: 'row', 'data-vt': 'prog:times' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'strength'; nav('prog:times'); }, 'bare'), h('h1', { class: 'exname grow' }, 'Zeit je Übung'), iconBtn('info', 'So wird gemessen', timeInfo, 'bare sm')),
    t.sw ? h('div', { class: 'pcard tmhead' }, icon('repeat'), h('strong', {}, Math.round(t.sw) + '′'), h('span', {}, 'je Wechsel: Weg, Gerät, Aufwärmsätze')) : null,
    sec('Dauert länger als geplant', by(x => timeOff(x.m, x.p) === 'over')), sec('Geht schneller', by(x => timeOff(x.m, x.p) === 'under').reverse()), sec('Passt', by(x => x.p != null && !timeOff(x.m, x.p))), sec('Ohne eigene Planzeit', by(x => x.p == null)), timeLegend());
}
function exTimeSheet(x) {           // wo die Zeit einer Übung bleibt und womit der nächste Plan rechnet
  const m = Math.round(x.m), min = (timeDoc() || {}).min || 2, five = (s) => upClock(Math.round(s / 5) * 5), r = x.r || [], par = [['a', 'Wechsel, Aufwärmsätze', ''], ['b', 'Sätze', ''], ['c', 'Pausen', r[0] ? 'je ' + five(r[0]) + (r[1] && Math.abs(r[0] - r[1]) >= 15 ? ' statt ' + five(r[1]) : '') : '']];
  const strip = h('div', { class: 'tms', 'aria-hidden': 'true' }, par.map(([c], i) => { const el = h('i', { class: c }); el.style.flexGrow = Math.max(0.01, x.c[i]).toFixed(2); return el; }));
  sheet(x.n, h('div', { class: 'tmhead bare' }, h('strong', {}, m + '′'), h('span', {}, 'für ' + x.s + (x.s === 1 ? ' Satz' : ' Sätze') + (x.p != null ? ' · geplant waren ' + x.p + '′' : ''))), strip,
    h('div', { class: 'tml' }, par.map(([c, l, s], i) => h('div', {}, h('i', { class: c }), h('span', { class: 'grow' }, l, s ? h('small', {}, s) : null), h('b', {}, five(x.c[i] * 60))))),
    h('div', { class: 'fact soft tmnext' }, icon('calendar'), h('span', {}, x.k < min ? 'Erst einmal gemessen.' : x.p === m ? 'Passt zum Plan.' : 'Der nächste Plan rechnet mit ' + m + '′' + (x.p != null ? ' statt ' + x.p + '′.' : '.'))),
    x.k > 1 ? h('p', { class: 'small muted' }, 'Aus ' + x.k + ' Einheiten: ' + x.h.map(y => Math.round(y[1]) + '′').join(', ')) : null);
}
function timeInfo() {
  sheet('So wird gemessen', h('div', { class: 'facts' }, [['timer', 'Von Haken zu Haken. Weg, Einstellen und Aufwärmsätze zählen zur Übung, die danach kommt.'], ['layers', 'Verglichen werden nur Einheiten mit gleich vielen Sätzen. Supersätze und unterbrochene Übungen zählen nicht mit.'],
    ['chart', 'Bei mehreren Messungen gilt der mittlere Wert. Blass mit „1×“ heißt: erst einmal gemessen.'], ['calendar', 'Ab zwei Messungen rechnet der nächste Plan mit deiner Zeit.']].map(([ic, t]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, t)))));
}
function strMuscles(ses, en) {      // Beitrag der Einheit zur Woche (Hard Sets aus dem Repo) gegen das Wochenziel
  const wk = (appdata && appdata.volw && appdata.volw[isoWeekId(ses.date)]) || null, vo = en.vo; if (!wk || !vo) return null;
  const names = new Map((((cockpit && cockpit.data && cockpit.data['cockpit/strength']) || {}).targets || []).map(t => [t.k, t.label])), order = [...names.keys()], rows = Object.keys(vo).filter(k => names.has(k) && (wk.t[k] || vo[k] >= 1)).sort((a, b) => order.indexOf(a) - order.indexOf(b));
  if (!rows.length) return null;
  const top = Math.max(...rows.map(k => Math.max(wk.v[k] || 0, wk.t[k] ? wk.t[k][1] || wk.t[k][0] : 0)), 1);
  return h('div', { class: 'volcard strvol' }, h('div', { class: 'kicker' }, 'Harte Sätze · KW ' + isoWeek(ses.date)),
    rows.map(k => { const t = wk.t[k], v = wk.v[k] || 0; return h('div', { class: 'volrow', role: 'img', 'aria-label': names.get(k) + ': ' + deNum(vo[k]) + ' aus dieser Einheit, ' + deNum(v) + ' in der Woche' + (t ? ', Ziel ' + t[0] + (t[1] ? ' bis ' + t[1] : ' oder mehr') : '') },
      h('span', { class: 'vol-l' }, names.get(k)), h('span', { class: 'vol-bar' }, t ? pbar('vol-goal', ((t[1] || top) - t[0]) / top * 100 || 2, t[0] / top * 100) : null, pbar('vol-fill dimmed', v / top * 100), pbar('vol-fill ok', vo[k] / top * 100)), h('span', { class: 'vol-v' }, deNum(v))); }),
    h('div', { class: 'rleg' }, h('span', {}, h('i', { class: 'zdot rc-in' }), 'diese Einheit'), rows.some(k => (wk.v[k] || 0) > vo[k]) ? h('span', {}, h('i', { class: 'zdot rc-rest' }), 'Rest der Woche') : null, rows.some(k => wk.t[k]) ? h('span', {}, h('i', { class: 'zdot rc-goal' }), 'Wochenziel') : null));
}
function formPoints() { const out = []; for (const d of allDates()) dayEntries(d).forEach(x => { if (x.s === 'run' && x.fo) out.push({ d, v: 3600 / x.fo, x }); }); return out; }
function formMean(pts, d, days) { const a = pts.filter(p => p.d <= d && p.d > addDays(d, -days)); return a.length >= 3 ? a.reduce((s, p) => s + p.v, 0) / a.length : null; }
function recTiles(doc) {            // was über Soll/Ist hinausgeht; nur, wenn die Einheit es hergibt
  const st = doc.st || {}, run = doc.sport === 'run', out = [];
  const tile = (ic, v, u, l, viz, info) => h('button', { class: 'itile', 'aria-label': l + ': ' + v + ' ' + u + ', Erklärung', onclick: () => sheet(l, info.map(t => h('p', {}, t))) }, h('div', { class: 'row spread' }, icon(ic), icon('info', 'faint')), h('div', { class: 'iv' }, v, h('i', {}, u)), h('div', { class: 'small muted' }, l), viz);
  if (st.drift) { const [p, a, ha, b, hb] = st.drift, f = (x) => run ? paceText2(x / 60) : x + ' W', ok = p < 5;
    out.push(tile('pulse', (p > 0 ? '+' : p < 0 ? '−' : '') + deNum(Math.abs(p)), '%', 'Drift', h('div', { class: 'idrift' }, h('i', { class: 'zdot rc-' + (ok ? 'in' : 'over') }), ok ? 'stabil' : 'Puls steigt'),
      ['Erste Hälfte ' + f(a) + ' bei Puls ' + ha + ', zweite Hälfte ' + f(b) + ' bei Puls ' + hb + ' (ohne die ersten 10 Minuten).', 'Der Wert sagt, wie viel ' + (run ? 'Strecke' : 'Leistung') + ' je Herzschlag in der zweiten Hälfte fehlt. Bis 5 % gilt als Faustregel: Die Grundlage trägt die Dauer. Hitze, Wind und Höhenmeter verschieben den Wert mit.'])); }
  const rt = runDoc().test;
  if (run && st.t30 && st.t30[2] && ((doc.goal || {}).test || (rt && rt.d === doc.date))) out.push(tile('clock', deNum(Math.round(st.t30[0] / 10) / 100), 'km', 'Beste 30 min', h('div', { class: 'small muted' }, 'Puls ' + st.t30[2] + ' · ' + paceText2(st.t30[1] / st.t30[0] * 1000 / 60) + ' /km'),
    ['Dein weitester 30-Minuten-Block am Stück in diesem Lauf.', 'Der Puls ist der Schnitt der letzten 20 Minuten. War der Lauf gleichmäßig hart, liegt dort ungefähr deine obere Schwelle; daraus entstehen die neuen Zonen.']));
  if (run && st.form) { const all = formPoints().filter(p => p.d <= doc.date), last = all.slice(-10), mean = formMean(all, doc.date, 42);
    out.push(tile('chart', paceText2(st.form / 60), '/km', 'Pace bei Puls 138', last.length > 2 ? h('div', { class: 'row iform' }, spark(last.map(p => p.v)), mean ? h('span', { class: 'small muted' }, 'Ø ' + paceText2(60 / mean)) : null) : null,
      ['So schnell warst du bei Puls 138, gerechnet aus dem gleichmäßigen Teil des Laufs.', 'Ein einzelner Lauf schwankt mit Gelände, Wetter und Müdigkeit um einige Prozent. Aussagekräftig ist die Linie über Wochen: Fortschritt → Lauf → Form.'])); }
  if (!run && st.p20) out.push(tile('bolt', String(st.p20), 'W', 'Beste 20 min', st.p5 ? h('div', { class: 'small muted' }, 'Beste 5 min ' + st.p5 + ' W') : null, ['Höchste Durchschnittsleistung über 20 Minuten am Stück in dieser Fahrt; Pausen zählen als 0 W.', 'Nur eine Fahrt auf Anschlag über 20 Minuten sagt etwas über die FTP.']));
  return out.length ? h('div', { class: 'itiles' + (out.length === 1 ? ' n1' : out.length === 3 ? ' n3' : '') }, out) : null;
}
/* Kontext zum Lauf (scripts/run_context.py im Repo, appdata.run.ctx): höchstens drei Umstände, die bei gleichem Puls Tempo
   kosten können. „Mögliche Gründe“ heißt die Karte nur, wenn der Lauf langsamer war als üblich; umgerechnet wird nichts.
   Das Wetter holt die Action im Repo, die App fragt selbst keinen Dienst. Die Nennung von Open-Meteo verlangt CC BY 4.0. */
const CTX = { up: 'climb', heat: 'thermo', wind: 'wind', prev: 'layers', night: 'moon' };
function recCtx(doc) {
  const x = doc.sport === 'run' && (runDoc().ctx || {})[doc.id]; if (!x || !x.c || !x.c.length) return null;
  const has = (k) => x.c.some(c => c[0] === k), t = x.slow ? 'Mögliche Gründe' : 'Umstände', w = x.w && [String(x.w[0]).replace('-', '−') + ' °C', has('wind') ? null : 'Wind ' + x.w[1] + ' km/h', 'Wetter: Open-Meteo'].filter(Boolean).join(' · ');
  const info = () => sheet(t, h('div', { class: 'facts' }, [['info', 'Was bei gleichem Puls Tempo kosten kann: viele Höhenmeter, Hitze, Wind, Legs oder eine harte oder lange Einheit am Vortag, eine kurze Nacht.'],
    ['chart', 'Was davon gewirkt hat, lässt sich an einem Lauf nicht ablesen. Deshalb wird die Pace nicht umgerechnet.']].map(([ic, s]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, s))),
    w ? h('div', { class: 'fact' }, icon('cloud'), h('span', {}, 'Wetter am Ort des Laufs, auf einige Kilometer genau. Daten: ', h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener noreferrer' }, 'Open-Meteo.com'), ', ', h('a', { href: 'https://creativecommons.org/licenses/by/4.0/', target: '_blank', rel: 'noopener noreferrer' }, 'CC BY 4.0'), ', gemittelt.')) : null));
  return h('div', { class: 'pcard recgoal ctxc' }, h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, t), h('div', { class: 'row' }, x.slow ? h('span', { class: 'small muted' }, 'langsamer als üblich') : null, iconBtn('info', t + ' erklären', info, 'bare sm'))),
    h('div', { class: 'metas' }, x.c.map(([k, s]) => chip(CTX[k] || 'info', s))), w ? h('div', { class: 'small muted' }, w) : null);
}
/* Platzhalter, der sich füllt, sobald die Aufzeichnung geladen ist. full: auch Soll/Ist, Kilometer und Kacheln. */
function recBlock(en, iso, big, full, onDoc) {
  const box = h('div', { class: 'recx' }, en.tl ? h('div', { class: 'routecard' }, h('div', { class: 'routemap' + (big ? ' big' : '') }, routeLine(en.tl, en.s, 'ph'))) : null);
  loadTrack(en.tr).then(doc => { if (!box.isConnected) return; const m = recModel(doc); box.replaceChildren(...[recMain(doc, m, en, iso, big), full ? recGoals(doc) : null, full ? recSplits(doc) : null, full ? recStyle(doc) : null, full ? recTiles(doc) : null, full ? recCtx(doc) : null].filter(Boolean)); if (onDoc) onDoc(doc); if (full && desk()) { box.replaceWith(...box.childNodes); deskSplit(); } })
    .catch(e => { const m = box.querySelector('.routemap'); if (m) m.classList.add('off'); if (big) toast(e instanceof TypeError ? 'Kein Netz' : 'Aufzeichnung nicht gefunden'); });
  return box;
}
// ---------- Ziele: Wege mit Meilensteinen (cockpit/goals aus plans/ziele-<Jahr>.md; Haken setzt das Repo) ----------
function goalsDoc() { const g = cockpit && cockpit.data && cockpit.data['cockpit/goals']; return g && g.paths && g.paths.length ? g : null; }
function goalStat(p) {
  const main = p.ms.filter(m => !m.st), done = main.filter(m => medalDate(p, m)).length, next = p.ms.find(m => !medalDate(p, m)) || null;
  let frac = 0;
  if (next && next.v != null && p.cur && p.cur.v != null) {       // Stück vom letzten erreichten Meilenstein (oder Start) zum nächsten
    const got = p.ms.filter(m => medalDate(p, m) && m.v != null).map(m => m.v), from = got.length ? Math.max(...got) : (p.start || [0, 0])[1];
    frac = next.v > from ? (p.cur.v - from) / (next.v - from) : 0;
  }
  return { main, done, total: main.length, next, frac: Math.max(0, Math.min(1, frac)), late: !!(next && next.by && next.by < today()) };
}
function goalCls(p) { return p.sport === 'run' || p.sport === 'ride' ? p.sport : 'strength'; }
function miniRing(frac, inner, cls) {
  const R = 17, C = 2 * Math.PI * R, f = Math.max(0, Math.min(1, frac || 0));
  return h('span', { class: 'gring ' + (cls || '') }, svg('svg', { viewBox: '0 0 40 40', 'aria-hidden': 'true' }, svg('circle', { cx: 20, cy: 20, r: R, class: 'track' }),
    f > 0 ? svg('circle', { cx: 20, cy: 20, r: R, class: 'arc', 'stroke-dasharray': (C * f).toFixed(1) + ' ' + C.toFixed(1), transform: 'rotate(-90 20 20)' }) : null), h('span', { class: 'gr-in' }, inner));
}
function openGoals(id) { prog = { lvl: id ? 'goal' : 'goals', g: '', sport: prog.sport, goal: id || '' }; render(); window.scrollTo(0, 0); }
function goalsTile() {
  const g = goalsDoc(); if (!g) return null;
  const nx = g.paths.map(p => ({ p, s: goalStat(p) })).filter(x => x.s.next && x.s.next.by && !x.s.next.st && x.s.next.by >= today()).sort((a, b) => a.s.next.by < b.s.next.by ? -1 : 1)[0], st = nx && goalStep(nx.p, today());
  return [h('div', { class: 'kicker sep' }, 'Ziele ' + g.year), h('button', { class: 'ptile', 'aria-label': 'Ziele ansehen', onclick: () => openGoals() },
    miniRing(st ? st.frac : 0, icon(nx ? nx.p.icon : 'target'), nx ? goalCls(nx.p) : 'strength'),
    h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, nx ? 'Nächster Meilenstein' : 'Ziele'), h('div', { class: 'pt-v' }, nx ? nx.s.next.l : String(g.paths.length), h('span', { class: 'tc-u' }, nx ? 'bis ' + shortDate(nx.s.next.by) : 'Wege'))), icon('right', 'faint'))];
}
function progGoals() {
  const g = goalsDoc();
  const head = h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; render(); }, 'bare'), h('span', { class: 'badge-ic sm' }, icon('target')), h('h1', { class: 'exname grow' }, 'Ziele' + (g ? ' ' + g.year : '')));
  if (!g) return h('div', { class: 'page' }, head, h('p', { class: 'muted' }, 'Noch keine Ziele.'));
  const mo = g.month, moName = mo ? new Date(mo.id + '-15T12:00').toLocaleDateString('de-DE', { month: 'long' }) : '';
  const card = (p) => { const s = goalStat(p), c = goalCls(p), full = s.total > 0 && s.done === s.total;
    return h('button', { class: 'gcard', 'aria-label': p.t + ', ' + s.done + ' von ' + s.total + ' Meilensteinen', onclick: () => openGoals(p.id) },
      miniRing(s.total ? s.done / s.total : 0, icon(full ? 'check' : p.icon), c + (full ? ' full' : '')),
      h('div', { class: 'grow' }, h('div', { class: 'gc-t' }, p.t),
        s.next ? h('div', { class: 'gc-n' }, icon(s.next.st ? 'star' : 'flag'), h('strong', {}, s.next.l), s.next.by ? h('span', { class: 'small ' + (s.late ? 'gwarn' : 'muted') }, shortDate(s.next.by)) : null)
          : h('div', { class: 'gc-n' }, icon('trophy'), h('strong', {}, 'geschafft')),
        s.next ? h('div', { class: 'gbar' }, pbar('gbar-f ' + c, s.frac * 100)) : null),
      h('span', { class: 'gc-c' }, s.done + '/' + s.total), icon('right', 'faint')); };
  const mon = mondayOf(today()), ws = weekSteps(), mk = today().slice(0, 7), sk = g.stages ? (g.stages[mk] ? mk : Object.keys(g.stages).sort().find(k => k > mk)) : null, sr = sk ? g.stages[sk].map(x => stepRow(x, sk + '-01', sk === mk ? today() : sk + '-00')) : [];
  return h('div', { class: 'page' }, head,
    ws.length ? [h('div', { class: 'kicker sep' }, 'Diese Woche'), h('div', { class: 'gsteps' }, ws.map(x => stepRow(x, mon, addDays(mon, 6))))] : null,
    mo && mo.items.length ? [h('div', { class: 'kicker sep' }, moName), h('div', { class: 'gmonth n' + mo.items.length }, mo.items.map(x => { const ok = x.have >= x.goal, c = x.sport === 'run' || x.sport === 'ride' ? x.sport : 'strength';
      return h('div', { class: 'gm', role: 'img', 'aria-label': x.l + ': ' + x.have + ' von ' + x.goal }, miniRing(x.goal ? x.have / x.goal : 0, icon(ok ? 'check' : x.icon), 'lg ' + c + (ok ? ' full' : '')),
        h('div', { class: 'gm-v' }, String(x.have), h('span', { class: 'tc-u' }, '/ ' + x.goal)), h('div', { class: 'small muted' }, x.l)); }))] : null,
    sr.length ? [h('div', { class: 'kicker sep' }, 'Etappen im ' + new Date(sk + '-15T12:00').toLocaleDateString('de-DE', { month: 'long' })), h('div', { class: 'gsteps' }, sr)] : null,
    h('div', { class: 'kicker sep' }, 'Wege'), g.paths.map(card));
}
function goalChart(p) {      // Weg (gestrichelt, durch die Meilensteine) gegen Ist; Meilensteine als Punkte, heute als Linie
  const W = 320, H = 170, L = 12, R = 14, T = 20, B = 22, ms = p.ms.filter(m => m.v != null && m.by), main = ms.filter(m => !m.st);
  if (!ms.length) return null;
  const ts = (d) => Date.parse(d + 'T12:00'), td = today(), c = goalCls(p), start = p.start || [td, 0];
  const pts = (p.pts || []).map(a => ({ t: ts(a[0]), v: a[1] })), stepped = p.mode === 'max' || p.mode === 'step';
  let ist = pts;
  if (p.mode === 'max') { let mx = -Infinity; ist = pts.map(a => { mx = Math.max(mx, a.v); return { t: a.t, v: mx }; }); }
  const t0 = Math.min(ts(start[0]), ...pts.map(a => a.t)), t1 = Math.max(ts(td), ...ms.map(m => ts(m.by)));
  const vals = ms.map(m => m.v).concat(pts.map(a => a.v), [start[1]]), hi = Math.max(...vals), lo0 = Math.min(...vals), lo = p.mode === 'cum' || p.mode === 'step' ? 0 : lo0 - (hi - lo0) * 0.08;
  const x = (t) => L + (t1 === t0 ? 0.5 : (t - t0) / (t1 - t0)) * (W - L - R), y = (v) => T + (1 - (v - lo) / ((hi - lo) || 1)) * (H - T - B);
  const xy = (t, v) => x(t).toFixed(1) + ',' + y(v).toFixed(1);
  const soll = [[ts(start[0]), start[1]]].concat(main.map(m => [ts(m.by), m.v])).sort((a, b) => a[0] - b[0]);
  const path = [];
  ist.forEach((a, i) => { if (stepped && i) path.push(xy(a.t, ist[i - 1].v)); path.push(xy(a.t, a.v)); });
  if (ist.length && p.mode !== 'line' && ts(td) > ist[ist.length - 1].t) path.push(xy(ts(td), ist[ist.length - 1].v));
  const next = p.ms.find(m => !m.done), goal = main[main.length - 1] || ms[ms.length - 1], num = (v) => deNum(Math.round(v * 10) / 10);
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart goal', role: 'img', 'aria-label': 'Weg zu ' + goal.l + ', ' + p.ms.filter(m => m.done).length + ' von ' + p.ms.length + ' Meilensteinen erreicht' },
    svg('line', { x1: L, x2: W - R, y1: y(goal.v), y2: y(goal.v), class: 'grid' }), svg('text', { x: W - R, y: y(goal.v) - 5, class: 'lbl end' }, num(goal.v) + ' ' + p.unit),
    ts(td) > t0 && ts(td) < t1 ? svg('line', { x1: x(ts(td)), x2: x(ts(td)), y1: T - 6, y2: H - B, class: 'now' }) : null,
    svg('polyline', { points: soll.map(a => xy(a[0], a[1])).join(' '), class: 'soll' }),
    p.mode === 'max' ? pts.map(a => svg('circle', { cx: x(a.t).toFixed(1), cy: y(a.v).toFixed(1), r: 2, class: 'raw' })) : null,
    path.length > 1 ? svg('polyline', { points: path.join(' '), class: 'line ' + c }) : null,
    ist.length ? svg('circle', { cx: x(Math.max(ist[ist.length - 1].t, p.mode === 'line' ? 0 : ts(td))).toFixed(1), cy: y(ist[ist.length - 1].v).toFixed(1), r: 4.5, class: 'pt last ' + c }) : null,
    ms.map(m => svg('circle', { cx: x(ts(m.by)).toFixed(1), cy: y(m.v).toFixed(1), r: m === next ? 5 : 3.5, class: 'ms ' + c + (m.done ? ' done' : m === next ? ' next' : '') + (m.st ? ' st' : '') })),
    next && next !== goal && next.v != null && next.by ? svg('text', { x: Math.min(W - R - 14, Math.max(L + 14, x(ts(next.by)))).toFixed(1), y: (y(next.v) - 9).toFixed(1), class: 'lbl mid hi' }, next.l) : null,
    svg('text', { x: L, y: H - 4, class: 'lbl' }, shortDate(new Date(t0).toLocaleDateString('sv-SE'))), svg('text', { x: W - R, y: H - 4, class: 'lbl end' }, shortDate(new Date(t1).toLocaleDateString('sv-SE')) + new Date(t1).toLocaleDateString('sv-SE').slice(2, 4)));
}
function progGoal() {
  const p = allPaths().find(x => x.id === prog.goal), sum = !!p && p.typ === 'summe';
  if (!p) { prog.lvl = 'goals'; return progGoals(); }
  const s = goalStat(p), c = goalCls(p), dt = (d) => shortDate(d) + d.slice(2, 4);
  const torn = p.yr && p.cur && !p.cur.v && p.yr[1], big = sum ? sumText(p, goalVal(p, null, '', today())) : torn ? String(p.yr[0]) : p.cur ? (p.cur.l || deNum(p.cur.v)) : '–', unit = torn ? 'von ' + p.yr[1] + ' ' + p.unit : p.cur && p.cur.l ? deNum(p.cur.v) + ' ' + p.unit : p.unit;
  const rung = (m) => { const next = m === s.next, late = next && s.late, d = medalDate(p, m);
    return h('button', { class: 'grung md ' + c + (d ? ' g-done' : next ? ' g-next' : ''), 'aria-label': m.l + (d ? ', erreicht am ' + shortDate(d) : '') + ', Medaille ansehen', onclick: () => medalSheet(p, m) },
      medalPic(p, m, 60), h('span', { class: 'grow gr-l' }, m.l, m.g ? icon('trophy', 'faint') : m.st ? icon('star', 'faint') : null),
      d ? h('span', { class: 'small gr-d ok' }, dt(d)) : m.by ? h('span', { class: 'small gr-d ' + (late ? 'gwarn' : 'muted') }, dt(m.by)) : p.way ? h('span', { class: 'small gr-d muted' }, sumFmt(m.v, 0) + ' km') : null); };
  return h('div', { class: 'page' },
    h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { prog.lvl = sum ? 'medals' : 'goals'; render(); }, 'bare'), h('span', { class: 'badge-ic sm ' + (c === 'strength' ? '' : c) }, icon(p.icon)), h('h1', { class: 'exname grow' }, p.t), p.ph ? h('span', { class: 'tag' }, 'Platzhalter') : null),
    h('div', { class: 'stat gstat' + (p.cur && p.cur.l ? ' long' : '') }, h('span', { class: 'num' }, big), h('span', { class: 'unit' }, unit), h('span', { class: 'delta' }, icon('flag'), s.done + '/' + s.total)),
    sum ? (p.way ? tripMap(p) : sumChart(p)) : [goalChart(p),
    h('div', { class: 'gleg small muted' }, h('span', {}, h('i', { class: 'gl-ist ' + c }), 'Ist'), h('span', {}, h('i', { class: 'gl-soll' }), 'Weg'))],
    p.id === 'hm' ? hmCard(true) : null,
    p.id === 'hm' && fcDoc() ? h('button', { class: 'prow', onclick: openForecast }, h('span', { class: 'badge-ic sm run' }, icon('chart')), h('span', { class: 'grow' }, 'Ausblick'), icon('right', 'faint')) : null,
    p.wk ? serieBody(serieNow(null)) : (() => { const st = goalStep(p, today()); return st && p.typ !== 'messwert' ? h('div', { class: 'glinks bare' }, linkRow(p, st, goalRest(p, st))) : null; })(),
    h('div', { class: 'gladder' }, p.ms.map(rung)));
}
// ---------- Gesamt: die letzten zwölf Monate in vier Bildern ----------
/* Alle Zahlen rechnet scripts/overall.py im Daten-Repo (data/app.json, „all“): Härte je Tag, Kraft-Index, Ausdauerstunden,
   Sätze je Muskel; die Strecken liegen in data/routes.json und kommen erst beim Öffnen. Hier wird nur gezeichnet.
   Härte: ein Grünton, dunkel = leicht, hell = hart. Muskeln: im Ziel ruhiges Grün, darunter Blau, je weiter weg, desto heller. */
const MONS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
let allMon = null, allMus = null, heatSport = '';
function allDoc() { const a = appdata && appdata.all; return a && a.lv && a.m && a.m.length ? a : null; }
function openAll() { allMon = allMus = null; prog = { lvl: 'all', g: '', sport: prog.sport }; nav('prog:all'); }
function allMini(a) {                 // die letzten zwölf Wochen als kleines Muster auf der Kachel
  const mon = addDays(mondayOf(a.to), -77), kids = [];
  for (let w = 0; w < 12; w++) for (let d = 0; d < 7; d++) { const iso = addDays(mon, w * 7 + d); if (iso <= a.to) kids.push(svg('rect', { x: w * 7, y: d * 7, width: 5.6, height: 5.6, rx: 1.6, class: 'hm l' + (a.lv[iso] || 0) })); }
  return svg('svg', { viewBox: '0 0 84 49', class: 'hmini', 'aria-hidden': 'true' }, kids);
}
function allHubTile() {
  const a = allDoc(); if (!a) return null;
  return h('button', { class: 'ptile', 'data-vt': 'prog:all', 'aria-label': 'Gesamt: die letzten zwölf Monate ansehen', onclick: openAll }, h('span', { class: 'badge-ic' }, icon('chart')),
    h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, 'Gesamt'), h('div', { class: 'pt-v' }, '12', h('span', { class: 'tc-u' }, 'Monate'))), allMini(a), icon('right', 'faint'));
}
function allCard(title, info, ...kids) {
  return h('section', { class: 'allcard' }, h('div', { class: 'row spread' }, h('h2', {}, title), iconBtn('info', title + ': Erklärung', () => sheet(title, info.map(t => h('p', {}, t))), 'bare sm')), kids);
}
function heatYear(a) {                // Monat = Zeile, Tag = Spalte wie im Jahresrückblick; Farbe = Härte des Tages
  const S = 10.6, G = 1.5, X0 = 24, Y0 = 11, kids = [], away = new Set();
  for (const [v, b] of a.abs || []) for (let d = v; d <= b; d = addDays(d, 1)) away.add(d);
  [1, 10, 20, 31].forEach(d => kids.push(svg('text', { x: X0 + (d - 0.5) * S - G / 2, y: 7, class: 'ax mid' }, d)));
  a.m.forEach((ym, r) => {
    const [y, m] = ym.split('-').map(Number), n = new Date(y, m, 0).getDate(), top = Y0 + r * S;
    if (r && m === 1) kids.push(svg('line', { x1: 0, x2: X0 + 31 * S, y1: top - G / 2, y2: top - G / 2, class: 'hm-y' }));
    kids.push(svg('text', { x: 0, y: top + 7.6, class: 'ax' }, MONS[m - 1]));
    for (let d = 1; d <= n; d++) {
      const iso = ym + '-' + String(d).padStart(2, '0'), l = a.lv[iso] || 0; if (iso > a.to) continue;
      const w = S - G, off = !l && away.has(iso);
      kids.push(svg('rect', { x: (X0 + (d - 1) * S + (off ? 0.5 : 0)).toFixed(2), y: (top + (off ? 0.5 : 0)).toFixed(2), width: off ? w - 1 : w, height: off ? w - 1 : w, rx: 2.4, class: off ? 'hm away' : 'hm l' + l }));
    }
  });
  const W = X0 + 31 * S, H = Y0 + a.m.length * S, days = Object.keys(a.lv).length;
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'hmap', role: 'img', 'aria-label': days + ' Trainingstage in zwölf Monaten, je kräftiger die Farbe, desto härter der Tag' }, kids);
  el.addEventListener('click', (ev) => {
    const b = el.getBoundingClientRect(), px = ((ev.clientX - b.left) / b.width * W - X0) / S - 0.5, py = ((ev.clientY - b.top) / b.height * H - Y0) / S - 0.5; let hit = null, near = 1.3;
    for (let r = Math.max(0, Math.round(py) - 1); r <= Math.min(a.m.length - 1, Math.round(py) + 1); r++) for (let d = Math.round(px); d <= Math.round(px) + 2; d++) {      // Felder sind klein: der nächste Trainingstag zählt
      const iso = a.m[r] + '-' + String(d).padStart(2, '0'), q = Math.hypot(d - 1 - px, r - py); if (a.lv[iso] && q < near && dayEntries(iso).length) { hit = iso; near = q; } }
    if (hit) showDay(hit);
  });
  return el;
}
function redrawable(fn) { const box = h('div', {}), draw = () => box.replaceChildren(...fn(draw).flat(2).filter(Boolean)); draw(); return box; }      // nur das eine Bild neu zeichnen, Karte und Scrollstand bleiben
function allLines(a, redraw) {                // drei Bilder über derselben Monatsachse; ein Tipp wählt den Monat für alle drei
  const W = 340, L = 6, R = 6, n = a.m.length, cw = (W - L - R) / n, cx = (i) => L + (i + 0.5) * cw, lastOf = (has) => { let i = n - 1; while (i > 0 && !has(i)) i--; return i; }, pick = (has) => allMon == null ? lastOf(has) : allMon;      // ohne Wahl der jüngste Monat mit Werten
  const at = (iso) => { const i = a.m.indexOf(iso.slice(0, 7)); return L + (i + (Number(iso.slice(8)) - 0.5) / new Date(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), 0).getDate()) * cw; };
  const first = a.str.findIndex(v => v != null), signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(Math.round(v)) + ' %';
  const frame = (H, sel, cls, label, kids) => { const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg ' + cls, role: 'img', 'aria-label': label }, svg('rect', { x: L + sel * cw, y: 0, width: cw, height: H, rx: 6, class: 'selcol' }), kids);
    el.addEventListener('click', (ev) => { const b = el.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - b.left) / b.width * W - L) / cw))); allMon = i === allMon ? null : i; redraw(); }); return el; };
  const head = (ic, cls, title, val, unit) => h('div', { class: 'allhead' }, h('span', { class: 'badge-ic sm ' + cls }, icon(ic)), h('span', { class: 'grow' }, title), h('strong', {}, val, unit ? h('small', {}, unit) : null));
  // Kraft
  const HS = 76, ks = pick(i => a.str[i] != null), sv = a.str.filter(v => v != null), s0 = Math.min(100, ...sv), s1 = Math.max(...sv), sy = (v) => 8 + (1 - (v - s0) / Math.max(1, s1 - s0)) * (HS - 16);
  const sp = a.str.map((v, i) => v == null ? null : [cx(i), sy(v)]);
  const str = frame(HS, ks, 'strength', 'Kraft-Index je Monat, zuletzt ' + signed((sv[sv.length - 1] || 100) - 100), [svg('line', { x1: L, x2: W - R, y1: sy(100), y2: sy(100), class: 'base' }),
    svg('polyline', { points: sp.filter(Boolean).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '), class: 'ln' }), sp.map((p, i) => p ? svg('circle', { cx: p[0], cy: p[1].toFixed(1), r: i === ks ? 4.5 : 2.4, class: 'adot' + (i === ks ? ' on' : '') }) : null)]);
  // Laufform
  const fp = formPoints().filter(p => p.d >= a.from), HF = 76; let run = null, runVal = '–';
  if (fp.length >= 3) {
    const vs = fp.map(p => p.v), v0 = Math.min(...vs), v1 = Math.max(...vs), fy = (v) => 8 + (1 - (v - v0) / Math.max(0.05, v1 - v0)) * (HF - 16), rs = pick(i => fp.some(p => p.d.slice(0, 7) === a.m[i])), mm = fp.filter(p => p.d.slice(0, 7) === a.m[rs]);
    if (mm.length) runVal = paceText2(60 / (mm.reduce((s, p) => s + p.v, 0) / mm.length));
    run = frame(HF, rs, 'run', 'Laufform: Pace bei Puls 138 je Lauf', [fp.map(p => svg('circle', { cx: at(p.d).toFixed(1), cy: fy(p.v).toFixed(1), r: 2.2, class: 'adot dim' })),
      svg('polyline', { points: fp.map(p => { const m = formMean(fp, p.d, 42); return m == null ? '' : at(p.d).toFixed(1) + ',' + fy(m).toFixed(1); }).filter(Boolean).join(' '), class: 'ln' }),
      at(fp[0].d) > L + 2.5 * cw ? svg('text', { x: at(fp[0].d) - 8, y: HF / 2 + 3, class: 'ax end' }, 'seit ' + shortDate(fp[0].d)) : null]);
  }
  // Ausdauer
  const HE = 84, B = 16, tot = a.end.map(e => e ? e[0] + e[1] : null), top = Math.max(3.4, ...tot.map(v => v || 0)), eh = (v) => v / top * (HE - B - 6), bw = 14, es = pick(i => tot[i] != null);
  const end = frame(HE, es, 'end', 'Ausdauerstunden je Woche', [svg('line', { x1: L, x2: W - R, y1: HE - B - eh(3), y2: HE - B - eh(3), class: 'base' }), svg('text', { x: L, y: HE - B - eh(3) - 3, class: 'ax' }, '3 h'),
    a.end.map((e, i) => e ? [e[1] ? svg('rect', { x: cx(i) - bw / 2, y: HE - B - eh(e[1]), width: bw, height: eh(e[1]), rx: Math.min(3, eh(e[1]) / 2), class: 'b-ride' }) : null, e[0] ? svg('rect', { x: cx(i) - bw / 2, y: HE - B - eh(e[0] + e[1]) - (e[1] ? 1.5 : 0), width: bw, height: eh(e[0]), rx: Math.min(3, eh(e[0]) / 2), class: 'b-run' }) : null] : null),
    a.m.map((m, i) => svg('text', { x: cx(i), y: HE - 3, class: 'ax mid' + (i === es ? ' on' : '') }, MONS[Number(m.slice(5)) - 1]))]);
  const v = a.str[ks], tv = tot[es];
  return [head('dumbbell', '', 'Kraft', v == null ? '–' : signed(v - 100), v == null ? '' : 'seit ' + MONS[Number(a.m[first].slice(5)) - 1]), str,
    run ? [head('run', 'run', 'Laufform', runVal, runVal === '–' ? '' : '/km'), run] : null,
    head('pulse', 'other', 'Ausdauer', tv == null ? '–' : deNum(Math.round(tv * 10) / 10), tv == null ? '' : 'h/Woche'), end,
    h('div', { class: 'hmleg' }, h('span', {}, h('i', { class: 'run' }), 'Lauf'), h('span', {}, h('i', { class: 'ride' }), 'Rad'))];
}
function allMuscles(a, redraw) {              // Muskel = Zeile, Monat = Spalte, Farbe = Sätze je Woche gegen die untere Grenze des Ziels
  const names = new Map((((cockpit && cockpit.data && cockpit.data['cockpit/strength']) || {}).targets || []).map(t => [t.k, t.label])), order = [...names.keys()];
  const rows = Object.keys(a.mus).sort((p, q) => order.indexOf(p) - order.indexOf(q)), n = a.m.length, X0 = 78, W = 340, cw = (W - X0) / n, S = 21, kids = [];
  const lvl = (v) => v == null ? 'x' : v >= 100 ? 'ok' : v >= 75 ? 'u1' : v >= 50 ? 'u2' : 'u3', name = (k) => names.get(k) || k;
  rows.forEach((k, r) => { kids.push(svg('text', { x: 0, y: r * S + 14, class: 'mrow' + (allMus && allMus[0] === k ? ' on' : '') }, name(k)));
    a.mus[k].forEach((v, i) => kids.push(svg('rect', { x: (X0 + i * cw + 1).toFixed(1), y: r * S + 1, width: (cw - 2).toFixed(1), height: S - 2, rx: 4.5, class: 'muc ' + lvl(v) + (allMus && allMus[0] === k && allMus[1] === i ? ' on' : '') }))); });
  a.m.forEach((m, i) => kids.push(svg('text', { x: X0 + (i + 0.5) * cw, y: rows.length * S + 12, class: 'ax mid' }, MONS[Number(m.slice(5)) - 1])));
  const H = rows.length * S + 16, el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'musmap', role: 'img', 'aria-label': 'Sätze je Woche und Muskel, je Monat gegen das Ziel' }, kids);
  el.addEventListener('click', (ev) => { const b = el.getBoundingClientRect(), i = Math.floor(((ev.clientX - b.left) / b.width * W - X0) / cw), r = Math.floor((ev.clientY - b.top) / b.height * H / S);
    allMus = i < 0 || i >= n || r < 0 || r >= rows.length || (allMus && allMus[0] === rows[r] && allMus[1] === i) ? null : [rows[r], i]; redraw(); });
  const p = allMus, v = p && a.mus[p[0]][p[1]];
  return [el, h('div', { class: 'hmleg', 'aria-live': 'polite' }, p ? h('span', { class: 'hmpick' }, name(p[0]) + ', ' + MONS[Number(a.m[p[1]].slice(5)) - 1] + ': ', h('strong', {}, v == null ? '–' : deNum(Math.round(v * a.goal[p[0]] / 10) / 10)), ' Sätze je Woche, Ziel ab ' + a.goal[p[0]])
    : [h('span', {}, h('i', { class: 'ok' }), 'im Ziel'), h('span', {}, 'knapp', h('i', { class: 'u1' }), h('i', { class: 'u2' }), h('i', { class: 'u3' }), 'weit darunter')])];
}
async function loadRoutes(a) {        // Strecken aus dem Daten-Repo; ein Stand bleibt am Gerät, neu geholt nur bei neuer Kennung
  const c = store.get(LS.routes, null); if (c && c.rv === a.rv) return c.doc;
  try { const doc = await getJson('data/routes.json'); try { localStorage.setItem(LS.routes, JSON.stringify({ rv: a.rv, doc })); } catch (e) { /* Speicher voll: dann ohne Merken */ } return doc; }
  catch (e) { if (c) return c.doc; throw e; }
}
async function mountHeat(box, a, sport, bigMap) {      // alle Strecken übereinander: oft gefahrene Wege leuchten heller
  routeMaps = routeMaps.filter(m => m.getContainer().isConnected || (m.remove(), false));
  let L, idx, doc;
  try { [L, idx, doc] = await Promise.all([loadLeaflet(), mapIndex(), loadRoutes(a)]); } catch (e) { doc = null; }
  if (!box.isConnected) return;
  if (!doc || !idx) { box.classList.add('off'); box.replaceChildren(h('p', { class: 'muted small' }, 'Karte nicht geladen: kein Netz')); return; }
  const b = idx.bbox, all = doc.routes.filter(r => !sport || r.s === sport).map(r => ({ s: r.s, p: decodeLine(r.l) })), inn = all.filter(r => r.p.length > 1 && r.p.every(q => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3]));
  box.replaceChildren(); box.classList.add('live');
  const map = L.map(box, { zoomControl: false, attributionControl: false, zoomSnap: 0.25, minZoom: 8, maxZoom: 16, dragging: bigMap, touchZoom: bigMap, doubleClickZoom: bigMap, scrollWheelZoom: bigMap, boxZoom: false, keyboard: false, bounceAtZoomLimits: false, maxBounds: [[b[0], b[1]], [b[2], b[3]]], maxBoundsViscosity: 1 });
  L.control.attribution({ prefix: false }).addTo(map); ownTiles(L, idx).addTo(map); mapPlaces(idx).then(pl => { if (pl && box.isConnected) mapLabels(L, map, pl); });
  inn.forEach(r => L.polyline(r.p, { weight: bigMap ? 3 : 2.4, className: 'heatline ' + (r.s === 'run' ? 'run' : 'ride'), interactive: false }).addTo(map));
  const fit = () => map.fitBounds(inn.length ? L.latLngBounds(inn.flatMap(r => r.p)) : [[b[0], b[1]], [b[2], b[3]]], { padding: [18, 18], animate: false });
  fit(); routeMaps.push(map); setTimeout(() => { if (box.isConnected) { map.invalidateSize(false); fit(); } }, 450);
}
function heatBox(a, bigMap) { const box = h('div', { class: 'routemap' + (bigMap ? ' big' : ' heat') }); setTimeout(() => mountHeat(box, a, heatSport, bigMap), 0); return box; }
function allRoutes(a) {
  const seg = (redraw) => h('div', { class: 'seg' }, [['', 'Alle'], ['run', 'Lauf'], ['ride', 'Rad']].map(([k, l]) => h('button', { class: 'segb' + (heatSport === k ? ' on' : ''), 'aria-pressed': heatSport === k ? 'true' : 'false', onclick: () => { heatSport = k; redraw(); } }, l)));
  const wrap = h('div', {}), draw = () => wrap.replaceChildren(seg(draw), h('div', { class: 'routecard' }, heatBox(a, false), h('button', { class: 'rhit', 'aria-label': 'Karte groß öffnen', onclick: () => {
    const inner = h('div', {}), d2 = () => inner.replaceChildren(seg(d2), heatBox(a, true)); d2(); sheet('Strecken', inner); } }, h('span', { class: 'rexp' }, icon('expand')))));
  draw(); return wrap;
}
function progAll() {
  const a = allDoc(); if (!a) { prog.lvl = 'hub'; return progHub(); }
  const head = h('div', { class: 'row', 'data-vt': 'prog:all' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; nav('prog:all'); }, 'bare'), h('span', { class: 'badge-ic sm' }, icon('chart')), h('h1', { class: 'exname grow' }, 'Gesamt'));
  return h('div', { class: 'page' }, head,
    allCard(Object.keys(a.lv).length + ' Trainingstage', ['Je härter der Tag, desto heller die Farbe. Gerechnet wird Härte (sRPE) mal Minuten, alle Einheiten des Tages zusammen.', a.est ? 'Die Härte ist erst ' + (a.since ? 'seit dem ' + dayMonth(a.since) + ' ' : '') + 'durchgehend erfasst. Davor ist sie aus Dauer und Zahl der Arbeitssätze geschätzt.' : '', 'Umrandet: Urlaub oder krank. Ein Tipp auf einen Tag zeigt die Einheiten.'].filter(Boolean), heatYear(a),
      h('div', { class: 'hmleg' }, h('span', {}, 'leicht', [1, 2, 3, 4].map(i => h('i', { class: 'l' + i })), 'hart'), (a.abs || []).length ? h('span', {}, h('i', { class: 'away' }), 'weg oder krank') : null)),
    allCard('Entwicklung', ['Kraft: bestes e1RM je Monat aus ' + a.lifts.length + ' Hauptübungen, zu einem Index zusammengefasst. Übungen: ' + a.lifts.join(', ') + '.', 'Laufform: Pace bei Puls 138, je Lauf ein Punkt, die Linie ist der Schnitt über sechs Wochen. Höher ist schneller. Werte gibt es, seit die Uhr-Dateien in die App laufen.', 'Ausdauer: Stunden je Woche. Die Linie bei 3 h ist dein Sockel.', 'Ein Tipp auf einen Monat zeigt seine Werte.'], redrawable(d => allLines(a, d))),
    allCard('Muskeln', ['Arbeitssätze je Woche im Vergleich zur unteren Grenze des Ziels bei vier Einheiten pro Woche. Nebenmuskeln zählen halb, Urlaub und Krankheit sind herausgerechnet.', 'Gezählt sind alle Arbeitssätze, auch ohne RIR. Bis zum Sommer 2026 fehlt das RIR oft, die Monate davor können deshalb zu gut aussehen.', 'Bei den Beinen kommt die Last durch Rad und Lauf dazu, sie steckt hier nicht drin.'], redrawable(d => allMuscles(a, d))),
    a.routes ? allCard('Strecken', ['Alle aufgezeichneten Läufe und Ausfahrten übereinander. Wo du oft unterwegs bist, leuchtet die Linie heller.', 'Strecken außerhalb von Hamburg und Umgebung fehlen hier; du findest sie in der jeweiligen Einheit.'], allRoutes(a)) : null);
}
// ---------- Monatsrückblick ----------
/* Jede Karte stellt eine Frage und endet mit einem Satz für den nächsten Monat. Zahlen, Urteile und Sätze rechnet das Repo
   (scripts/month_review.py, `mon` in data/app.json); Chads Text kommt aus dem Monatsreview. Zu Hause sind die Rückblicke im
   Kalender, unter ihrem Monat, und bleiben dort. Auf der Startseite steht der fertige Monat nur vom 1. bis 4. oder bis er
   einmal offen war (John 25.12.). */
let monKey = null, monFrom = 'calendar';                  // monKey gesetzt: Der Kalender zeigt den Rückblick dieses Monats
function monAll() { const m = appdata && appdata.mon; return m ? Object.keys(m).sort() : []; }
function monTitle(k) { return monthName(Number(k.slice(5))); }
function monLast() { return monAll().filter(x => appdata.mon[x].final).pop(); }
function monNew(k) { return k === monLast() && !(opts.monSeen >= k) && addDays(today().slice(0, 7) + '-01', -1).slice(0, 7) === k; }
function monPick(k) { monKey = calYM = k; calDay = null; insPick = null; if (appdata.mon[k].final && !(opts.monSeen >= k)) { opts.monSeen = k; store.set(LS.opts, opts); } }
function openMon(k, from) { monPick(k); monFrom = from; show('calendar', 'mon'); window.scrollTo(0, 0); }
function closeMon() { monKey = null; const v = monFrom; monFrom = 'calendar'; if (v === 'home') calYM = null; show(v, 'mon'); window.scrollTo(0, 0); }
function monCan(d) { const all = monAll(), i = all.indexOf(monKey) + d; return i >= 0 && i < all.length; }
function monGo(d) { const all = monAll(); monPick(all[all.indexOf(monKey) + d]); calSlide = d > 0 ? 'l' : 'r'; render(); window.scrollTo(0, 0); }
function monHomeTile() {
  const k = monLast(); if (!k || !monNew(k) || Number(today().slice(8)) > 4) return null;
  const d = appdata.mon[k];
  return h('button', { class: 'recap fitcard moncard', 'data-vt': 'mon', 'aria-label': 'Monatsrückblick ' + monTitle(k) + ' ansehen', onclick: () => openMon(k, 'home') }, monMap(k, d, true),
    h('div', { class: 'grow' }, h('div', { class: 'kicker' }, 'Rückblick'), h('strong', { class: 'mon-t' }, 'Dein ' + monTitle(k)), monTop(d) ? h('div', { class: 'small muted' }, monTop(d)) : null), icon('right', 'faint'));
}
function monTop(d) { const x = (d.hi || [])[0]; return x ? (/^\d+$/.test(x.v) ? x.v + ' ' + x.t : x.t + ' ' + x.v) : ''; }
function monCalTile(k) {              // unter dem Kalenderblatt des Monats
  const d = appdata && appdata.mon && appdata.mon[k]; if (!d) return null;
  return h('button', { class: 'ptile moncal', 'data-vt': 'mon', 'aria-label': 'Monatsrückblick ' + monTitle(k) + ' ansehen', onclick: () => openMon(k, 'calendar') }, h('span', { class: 'badge-ic' }, icon('chart')),
    h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, 'Rückblick ' + monTitle(k)), h('div', { class: 'small muted' }, d.final ? monTop(d) : 'Zwischenstand, ' + shortDate(d.asof))), monNew(k) ? h('span', { class: 'tag new' }, 'neu') : null, icon('right', 'faint'));
}
function monDays(k, d) { const n = new Date(Number(k.slice(0, 4)), Number(k.slice(5)), 0).getDate(), out = []; for (let i = 1; i <= n; i++) { const iso = k + '-' + String(i).padStart(2, '0'); out.push({ iso, i, sp: iso > d.asof ? [] : [...new Set(dayEntries(iso).map(x => SPORT[x.s] ? x.s : 'other'))].sort((a, b) => ['strength', 'run', 'ride', 'other'].indexOf(a) - ['strength', 'run', 'ride', 'other'].indexOf(b)) }); } return out; }
function monCount(k, d) { const c = { strength: 0, run: 0, ride: 0, other: 0, all: 0 }; monDays(k, d).forEach(x => { if (x.iso <= d.asof) dayEntries(x.iso).forEach(e => { c[SPORT[e.s] ? e.s : 'other']++; c.all++; }); }); return c; }
function monMap(k, d, mini) {         // Kalenderblatt: ein Punkt je Tag in den Farben der Sportarten, umrandet: weg, krank oder reduziert
  const off = (new Date(k + '-01T12:00').getDay() + 6) % 7, days = monDays(k, d), S = mini ? 9 : 44, Y = mini ? 9 : 33, R = mini ? 3.6 : 13, T = mini ? 0 : 14, away = new Set(d.away || []), rows = Math.ceil((off + days.length) / 7), kids = [];
  if (!mini) ['M', 'D', 'M', 'D', 'F', 'S', 'S'].forEach((l, i) => kids.push(svg('text', { x: (i + 0.5) * S, y: 9, class: 'ax mid' }, l)));
  days.forEach(x => { const c = off + x.i - 1, cx = (c % 7 + 0.5) * S, cy = T + (Math.floor(c / 7) + 0.5) * Y, sp = x.sp;
    if (sp.length > 1) kids.push(svg('path', { d: 'M' + cx + ' ' + (cy - R) + 'a' + R + ' ' + R + ' 0 0 0 0 ' + 2 * R + 'z', class: 'yd ' + sp[0] }), svg('path', { d: 'M' + cx + ' ' + (cy - R) + 'a' + R + ' ' + R + ' 0 0 1 0 ' + 2 * R + 'z', class: 'yd ' + sp[1] }));
    else kids.push(svg('circle', { cx, cy, r: sp.length ? R : mini ? 1.4 : R, class: sp.length ? 'yd ' + sp[0] : mini ? 'yd off' : 'md' + (away.has(x.iso) ? ' away' : '') }));
    if (!mini) kids.push(svg('text', { x: cx, y: cy + 3.6, class: 'md-n' + (sp.length ? ' on' : '') }, x.i)); });
  const W = 7 * S, H = T + rows * Y, el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: mini ? 'monmini' : 'allsvg monmap', role: mini ? null : 'img', 'aria-hidden': mini ? 'true' : null, 'aria-label': mini ? null : 'Trainingstage im ' + monTitle(k) }, kids);
  if (!mini) el.addEventListener('click', (ev) => { const b = el.getBoundingClientRect(), i = Math.floor((ev.clientX - b.left) / b.width * 7) + 7 * Math.floor(((ev.clientY - b.top) / b.height * H - T) / Y) - off, x = days[i]; if (x && x.sp.length) showDay(x.iso); });
  return el;
}
function monDo(t) { return t ? h('div', { class: 'mondo' }, icon('flag'), h('span', {}, t)) : null; }
function monWeeks(d) {                // je Woche eine Säule: Kästchen = Krafteinheit, leer = geplant und offen geblieben
  const top = Math.max(4, ...d.wk.map(w => Math.max(w.k, w.full ? w.a || 0 : 0)));
  return h('div', { class: 'monwk' }, d.wk.map(w => h('div', { class: 'mw' + (w.full ? '' : ' off'), role: 'img', 'aria-label': 'KW ' + Number(w.w.slice(-2)) + ': ' + w.k + (w.a ? ' von ' + w.a : '') + ' Krafteinheiten' }, h('div', { class: 'mw-c' }, Array.from({ length: top }, (_, i) => h('i', { class: i < w.k ? 'on' : w.full && w.a && i < w.a ? 'plan' : '' }))), h('span', {}, String(Number(w.w.slice(-2)))))));
}
function monLift(r) {
  const W = 92, H = 34, v = r.v, have = v.filter(x => x != null), lo = Math.min(...have), hi = Math.max(...have), x = (i) => 5 + i * (W - 10) / 5, y = (q) => H - 6 - (q - lo) / Math.max(0.1, hi - lo) * (H - 12);
  const w = { up: ['up', 'ok'], slow: ['up', ''], even: ['flat', ''], same: ['flat', 'warnt'], down: ['dn', 'warnt'], new: ['star', ''] }[r.r] || ['flat', ''];
  return h('div', { class: 'monlift' }, h('span', { class: 'grow' }, r.n, h('div', { class: 'small muted' }, deNum(v[5]) + ' kg e1RM')),
    svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'monsp', 'aria-hidden': 'true' }, svg('polyline', { points: v.map((q, i) => q == null ? '' : x(i).toFixed(1) + ',' + y(q).toFixed(1)).filter(Boolean).join(' ') }), v.map((q, i) => q == null ? null : svg('circle', { cx: x(i).toFixed(1), cy: y(q).toFixed(1), r: i === 5 ? 4 : 2, class: i === 5 ? 'on' : '' }))),
    h('span', { class: 'mon-d ' + w[1] }, icon(w[0]), r.d == null ? 'neu' : (r.d > 0 ? '+' : r.d < 0 ? '−' : '±') + deNum(Math.abs(Math.round(r.d))) + ' %'));
}
function monMus(d) {
  const top = Math.max(130, ...d.mus.map(m => Math.min(m[2], 150)));
  return h('div', { class: 'monmus' }, d.mus.map(([, l, p]) => h('div', { class: 'volrow', role: 'img', 'aria-label': l + ' ' + p + ' Prozent des Ziels' }, h('span', { class: 'vol-l' }, l), h('span', { class: 'vol-bar' }, pbar('vol-fill' + (p >= 100 ? ' ok' : p < 75 ? ' low' : ' near'), Math.min(p, top) / top * 100), pbar('mon-goal', 0, 100 / top * 100)), h('span', { class: 'vol-v' }, p + ' %'))));
}
function monEnd(d) {
  const W = 340, H = 104, B = 16, T = 8, n = d.wk.length, cw = W / Math.max(4, n), top = Math.max(3.6, ...d.wk.map(w => w.run + w.ride)), y = (v) => H - B - v / top * (H - B - T);
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg', role: 'img', 'aria-label': 'Ausdauerstunden je Woche gegen den Sockel von 3 Stunden' }, svg('line', { x1: 0, x2: W, y1: y(3), y2: y(3), class: 'base' }), svg('text', { x: 0, y: y(3) - 4, class: 'ax' }, '3 h'),
    d.wk.map((w, i) => { const cx = (i + 0.5) * cw, bw = 26, r = w.run, b = w.ride; return svg('g', { class: w.full ? '' : 'off' }, b ? svg('rect', { x: cx - bw / 2, y: y(b), width: bw, height: Math.max(1, H - B - y(b)), rx: Math.min(4, (H - B - y(b)) / 2), class: 'b-ride' }) : null, r ? svg('rect', { x: cx - bw / 2, y: y(b + r) - (b ? 1.5 : 0), width: bw, height: Math.max(1, y(b) - y(b + r)), rx: Math.min(4, (y(b) - y(b + r)) / 2), class: 'b-run' }) : null, svg('text', { x: cx, y: H - 3, class: 'ax mid' }, 'KW ' + Number(w.w.slice(-2)))); }));
}
function monRun(k, d) {               // längster Lauf je Monat, dahinter die nächste Etappe als leerer Balken
  const v = d.run.v, nx = d.run.next, W = 340, H = 108, B = 16, T = 16, n = nx ? 7 : 6, cw = W / n, top = Math.max(...v, nx ? nx[1] : 0, 1), y = (q) => H - B - q / top * (H - B - T), m0 = Number(k.slice(5)) - 6, bar = (i, q, cls, l, t) => [q ? svg('rect', { x: ((i + 0.5) * cw - 14).toFixed(1), y: y(q).toFixed(1), width: 28, height: (H - B - y(q)).toFixed(1), rx: 5, class: cls }) : null, svg('text', { x: (i + 0.5) * cw, y: H - 3, class: 'ax mid' + (cls === 'b-run' ? ' on' : '') }, l), q ? svg('text', { x: (i + 0.5) * cw, y: y(q) - 4, class: 'ax mid' + (cls === 'b-run dim' ? '' : ' on') }, t) : null];
  return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg monrun', role: 'img', 'aria-label': 'Längster Lauf je Monat' + (nx ? ', nächste Etappe ' + nx[0] : '') }, v.map((q, i) => bar(i, q, i === 5 ? 'b-run' : 'b-run dim', MONS[(m0 + i + 12) % 12], deNum(q))), nx ? bar(6, nx[1], 'b-next', shortDate(nx[2]), nx[0]) : null);
}
function progMon() {
  const all = monAll(), k = monKey, sl0 = calSlide && motionOn() ? ' slide-' + calSlide : ''; calSlide = '';
  const d = appdata.mon[k], c = monCount(k, d), nx = monthName(Number(k.slice(5)) % 12 + 1), nk = addDays(k + '-28', 7).slice(0, 7), i = all.indexOf(k);
  const med = (d.med || []).map(m => { const p = allPaths().find(q => q.id === m.p), s = p && p.ms.find(q => q.l === m.m); return p && s ? h('button', { class: 'monmed', 'aria-label': 'Medaille ' + medalName(p) + ' ' + s.l, onclick: () => medalSheet(p, s) }, medalPic(p, s, 64), h('span', { class: 'small muted' }, s.l)) : null; }).filter(Boolean);
  const steps = (d.next || []).map(x => { try { return stepRow(x, nk + '-01', today().slice(0, 7) >= nk ? today() : nk + '-00'); } catch (e) { return null; } }).filter(Boolean), sl = d.sl, diff = (a, b, u, min) => { const q = Math.round(a - b); return Math.abs(q) >= min ? h('span', { class: 'small muted' }, (q > 0 ? '+' : '−') + Math.abs(q) + u) : null; };
  return h('div', { class: 'page' + sl0 }, h('div', { class: 'row', 'data-vt': 'mon' }, iconBtn('left', 'Zurück', closeMon, 'bare'), h('h1', { class: 'exname grow' }, monTitle(k)),
      i > 0 ? h('button', { class: 'pill monsw', 'aria-label': 'Rückblick ' + monTitle(all[i - 1]), onclick: () => monGo(-1) }, icon('left'), MONS[Number(all[i - 1].slice(5)) - 1]) : null, i < all.length - 1 ? h('button', { class: 'pill monsw', 'aria-label': 'Rückblick ' + monTitle(all[i + 1]), onclick: () => monGo(1) }, MONS[Number(all[i + 1].slice(5)) - 1], icon('right')) : null),
    d.final ? null : h('div', { class: 'metas' }, chip('clock', 'Zwischenstand, ' + shortDate(d.asof))),
    d.note ? h('div', { class: 'insnote' }, h('div', { class: 'kicker' }, 'Chad'), mdBlocks(d.note)) : null,
    h('section', { class: 'allcard' }, monMap(k, d), h('div', { class: 'hmleg' }, [['str', 'Kraft', c.strength], ['run', 'Lauf', c.run], ['ride', 'Rad', c.ride]].map(([x, l, n]) => h('span', {}, h('i', { class: x }), l, h('strong', {}, String(n)))), (d.away || []).length ? h('span', {}, h('i', { class: 'away' }), 'weg') : null)),
    (d.hi || []).length || med.length ? h('section', { class: 'allcard' }, h('h2', {}, 'Highlights'), (d.hi || []).map(x => h('div', { class: 'monhi' }, h('span', { class: 'hl-ic sm ' + (x.c === 'run' ? 'run' : '') }, icon(x.ic)), h('span', { class: 'grow' }, x.t, h('div', { class: 'small muted' }, x.s)), h('strong', {}, x.v))), med.length ? h('div', { class: 'monmeds' }, med) : null) : null,
    allCard('War der Plan realistisch?', ['Je Woche eine Säule, jedes Kästchen eine Krafteinheit. Umrandet: geplant, aber nicht gemacht.', 'Blass: Wochen mit mindestens drei Tagen weg, krank oder reduziert, und Wochen ohne festen Plan. Sie zählen nicht mit.'], monWeeks(d), monDo(d.wkt)),
    (d.lift || []).length ? allCard('Bist du stärker geworden?', ['Bestes e1RM des Monats in den Übungen, für die du ein Ziel hast. Die Linie zeigt sechs Monate, die Zahl den Vergleich mit dem Vormonat.', 'Klar stärker oder schwächer heißt: mindestens 4 %. Selbst ein echter Maximalkrafttest streut in Studien um rund 4 %.'], d.lift.map(monLift), monDo(d.liftt)) : null,
    (d.mus || []).length ? allCard('Welcher Muskel kam zu kurz?', ['Harte Sätze je voller Woche gegen die untere Grenze deines Ziels, der Strich steht bei 100 %. Nebenmuskeln zählen halb.', 'Gelb: unter 75 %. Bei den Beinen kommt die Last durch Rad und Lauf dazu, sie steckt hier nicht drin.'], monMus(d), monDo(d.must)) : null,
    allCard('Reicht die Ausdauer?', ['Stunden Lauf und Rad je Woche. Die Linie bei 3 h ist dein Sockel. Blasse Wochen zählen im Schnitt nicht mit.'], monEnd(d), h('div', { class: 'hmleg' }, h('span', {}, h('i', { class: 'run' }), 'Lauf'), h('span', {}, h('i', { class: 'ride' }), 'Rad')), monDo(d.endt)),
    d.run ? allCard('Wie weit trägt der lange Lauf?', ['Längster Lauf je Monat, rechts die nächste Etappe zum Halbmarathon. Jeder lange Lauf darf höchstens 10 % länger sein als der längste der letzten 30 Tage.', 'Tempo bei gleichem Puls: Vergleich der letzten sechs Wochen mit den sechs davor.'], monRun(k, d), d.run.form ? h('div', { class: 'insline' }, h('span', {}, 'Tempo bei gleichem Puls'), h('strong', {}, { up: 'schneller', down: 'langsamer', same: 'unverändert' }[d.run.form])) : null, monDo(d.run.t)) : null,
    sl ? h('section', { class: 'allcard' }, h('h2', {}, 'Schlaf'), sl.nights ? redrawable(redraw => { const bars = sl.nights.map((x, q) => { const dd = addDays(k + '-01', q); return x ? { d: dd, s: x[0], e: x[1], h: x[2] } : { d: dd, gap: true }; }), pk = insPick != null && bars[insPick] && !bars[insPick].gap ? bars[insPick] : null; return [insSleepSvg(bars, pk, sl.h, redraw), pk ? insNight(pk) : null]; }) : null, h('div', { class: 'monsl' }, [[hm(sl.h * 60) + ' h', 'im Schnitt', sl.was && diff(sl.h * 60, sl.was.h * 60, '′', 10)], ['± ' + sl.sd, 'min Einschlafen', sl.was && diff(sl.sd, sl.was.sd, '', 10)], [String(sl.low), 'unter 6 h', sl.was && diff(sl.low, sl.was.low, '', 1)]].map(([v, l, x]) => h('div', {}, h('strong', {}, v), x, h('span', { class: 'small muted' }, l)))), monDo(sl.t)) : null,
    steps.length || d.goal ? h('section', { class: 'allcard' }, h('h2', {}, 'Im ' + nx), d.goal ? h('div', { class: 'monsl' }, [['strength', d.goal[0], 'Krafteinheiten'], ['run', d.goal[1], 'Läufe'], ['ride', d.goal[2], 'Radeinheiten']].filter(x => x[1]).map(([s, v, l]) => h('div', {}, h('strong', { class: 'c-' + s }, String(v)), h('span', { class: 'small muted' }, l)))) : null, steps.length ? h('div', { class: 'gsteps' }, steps) : null) : null);
}
// ---------- Insights ----------
/* Schlaf, Erholung, Belastung und was bei John wirkt. Alle Werte und Urteile rechnet das Repo (scripts/insights.py, `ins` in
   data/app.json); die App zeichnet nur. Aufgenommen ist, was eine Entscheidung ändert, keine Noten (John 25.12.). */
let insR = 28, insPick = null, insWeek = null;
function insDoc() { const n = appdata && appdata.ins; return n && n.h && n.h.length >= 14 ? n : null; }
function openIns() { insFrom = null; insPick = insWeek = null; prog = { lvl: 'ins', g: '', sport: prog.sport }; nav('prog:ins'); }
function insNights(n) { return n.h.map((v, i) => v == null ? null : { d: addDays(n.from, i), s: n.s[i], e: n.e[i], h: v, hr: n.hr[i], hrv: n.hrv[i] }); }
function insMed(a) { const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length ? (b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2) : null; }
function insAvg(a) { return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; }
function insClock(min) { const m = ((Math.round(min) % 1440) + 1440) % 1440; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }
function insBars(n) {                 // je Strich eine Nacht, im Jahr eine Woche
  const all = insNights(n); if (insR < 300) return all.slice(-insR).map((x, i, a) => x || { d: addDays(n.from, all.length - a.length + i), gap: true });
  const out = []; for (let i = all.length; i > 0; i -= 7) { const w = all.slice(Math.max(0, i - 7), i).filter(Boolean); if (w.length < 3) continue; const o = { d: w[0].d, to: w[w.length - 1].d, wk: true }; ['s', 'e', 'h'].forEach(k => { o[k] = insAvg(w.map(x => x[k])); }); ['hr', 'hrv'].forEach(k => { o[k] = insMed(w.map(x => x[k])); }); out.unshift(o); }
  return out;
}
function insName(x) { return x.wk ? shortDate(x.d) + '–' + shortDate(x.to) : weekday(x.d) + ' ' + shortDate(x.d); }
function insTap(el, W, L, R, n, redraw, key) {
  el.addEventListener('click', (ev) => { const b = el.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - b.left) / b.width * W - L) / ((W - L - R) / n)))); if (key === 'week') insWeek = insWeek === i ? null : i; else insPick = insPick === i ? null : i; redraw(); }); return el;
}
function insHubTile() {
  const n = insDoc(); if (!n) return null; const w = insNights(n).slice(-7).filter(Boolean); if (!w.length) return null;
  const lo = Math.min(...w.map(x => x.s)), hi = Math.max(...w.map(x => x.e)), k = 34 / Math.max(1, hi - lo);
  return h('button', { class: 'ptile', 'data-vt': 'prog:ins', 'aria-label': 'Insights: Schlaf, Erholung, Belastung', onclick: openIns }, h('span', { class: 'badge-ic night' }, icon('moon')),
    h('div', { class: 'grow' }, h('div', { class: 'pt-t' }, 'Insights'), h('div', { class: 'pt-v' }, hm(insAvg(w.map(x => x.h)) * 60), h('span', { class: 'tc-u' }, 'h Schlaf'))),
    svg('svg', { viewBox: '0 0 64 34', class: 'minibars tall', 'aria-hidden': 'true' }, w.map((x, i) => svg('rect', { x: i * 9.2 + 1, y: ((x.s - lo) * k).toFixed(1), width: 5.6, height: ((x.e - x.s) * k).toFixed(1), rx: 2.8, class: insCls(x.h) }))), icon('right', 'faint'));
}
function insCls(v) { return v >= 7 ? 'sl ok' : v >= 6 ? 'sl mid' : 'sl low'; }
function insNight(p) { return h('div', { class: 'insline', 'aria-live': 'polite' }, h('span', {}, insName(p)), h('strong', {}, insClock(p.s) + '–' + insClock(p.e)), h('span', {}, hm(p.h * 60) + ' h')); }
function insSleepSvg(bars, p, avg, redraw) {
  const W = 340, H = 158, L = 24, R = 2, T = 6, B = 16, on = bars.filter(x => !x.gap), cw = (W - L - R) / bars.length, lo = Math.min(-120, ...on.map(x => Math.max(-240, x.s))), hi = Math.max(540, ...on.map(x => Math.min(690, x.e))), y = (m) => T + (Math.max(lo, Math.min(hi, m)) - lo) / (hi - lo) * (H - T - B);
  const bw = Math.min(8, cw * 0.66), el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg sleep', role: 'img', 'aria-label': 'Schlafzeiten, im Schnitt ' + hm(avg * 60) + ' Stunden' },
    [-120, 0, 120, 240, 360, 480, 600].filter(m => m >= lo && m <= hi).map(m => [svg('line', { x1: L, x2: W - R, y1: y(m), y2: y(m), class: 'grid' + (m === 0 ? ' zero' : '') }), svg('text', { x: 0, y: y(m) + 3, class: 'ax' }, insClock(m).replace(':00', ' Uhr').replace(/ Uhr$/, ''))]),
    p ? svg('rect', { x: L + insPick * cw, y: 0, width: cw, height: H - B, rx: 3, class: 'selcol' }) : null,
    bars.map((x, i) => x.gap ? null : svg('rect', { x: (L + (i + 0.5) * cw - bw / 2).toFixed(1), y: y(x.s).toFixed(1), width: bw.toFixed(1), height: Math.max(2, y(x.e) - y(x.s)).toFixed(1), rx: (bw / 2).toFixed(1), class: insCls(x.h) + (p && p !== x ? ' dim' : '') })),
    svg('text', { x: L, y: H - 2, class: 'ax' }, shortDate(bars[0].d)), svg('text', { x: W - R, y: H - 2, class: 'ax end' }, shortDate(bars[bars.length - 1].to || bars[bars.length - 1].d)));
  return insTap(el, W, L, R, bars.length, redraw);
}
function insSleep(n, bars, redraw) {
  const p = insPick != null && bars[insPick] && !bars[insPick].gap ? bars[insPick] : null, src = insNights(n).slice(-insR).filter(Boolean), ms = insAvg(src.map(x => x.s)), sd = Math.sqrt(insAvg(src.map(x => (x.s - ms) ** 2))), low = src.filter(x => x.h < 6).length, avg = insAvg(src.map(x => x.h));
  return [h('div', { class: 'insbig' }, h('strong', {}, hm(avg * 60) + ' h'), h('span', {}, 'im Schnitt')), insSleepSvg(bars, p, avg, redraw),
    p ? insNight(p) : h('div', { class: 'insline', 'aria-live': 'polite' }, [h('span', {}, 'Einschlafen ', h('strong', {}, insClock(ms) + ' ± ' + Math.round(sd) + ' min')), h('span', {}, h('strong', {}, String(low)), low === 1 ? ' Nacht unter 6 h' : ' Nächte unter 6 h')])];
}
function insLine(n, bars, key, title, unit, cls, redraw) {
  const W = 340, H = 88, L = 24, R = 2, T = 6, B = 6, year = insR >= 300, b = n.base && n.base[key], vals = bars.filter(x => !x.gap).map(x => x[key]), cw = (W - L - R) / bars.length;
  const span = b && !year ? [b[0] - 3.2 * b[1], b[0] + 3.2 * b[1]] : [-1e9, 1e9], lo = Math.max(span[0], Math.min(...vals, b && !year ? b[0] - 1.4 * b[1] : 1e9)), hi = Math.min(span[1], Math.max(...vals, b && !year ? b[0] + 1.4 * b[1] : -1e9)), y = (v) => T + (1 - (Math.max(lo, Math.min(hi, v)) - lo) / Math.max(1, hi - lo)) * (H - T - B), x = (i) => L + (i + 0.5) * cw;
  const mean = bars.map((q, i) => { const w = bars.slice(Math.max(0, i - (year ? 3 : 6)), i + 1).filter(z => !z.gap).map(z => z[key]); return w.length >= 3 ? insMed(w) : null; }), p = insPick != null && bars[insPick] && !bars[insPick].gap ? bars[insPick] : null;
  const src = insNights(n).filter(Boolean).map(q => q[key]), now = insMed(src.slice(year ? -28 : -7)), diff = year && src.length > 300 ? Math.round(now - insMed(src.slice(0, 28))) : null;
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg rec ' + cls, role: 'img', 'aria-label': title + ', zuletzt ' + Math.round(now) + ' ' + unit },
    b && !year ? svg('rect', { x: L, y: y(b[0] + b[1]).toFixed(1), width: W - L - R, height: (y(b[0] - b[1]) - y(b[0] + b[1])).toFixed(1), rx: 6, class: 'norm' }) : null,
    (b && !year ? [b[0] - b[1], b[0] + b[1]] : [lo, hi]).map(v => svg('text', { x: 0, y: y(v) + 3, class: 'ax' }, Math.round(v))),
    p ? svg('rect', { x: L + insPick * cw, y: 0, width: cw, height: H, rx: 3, class: 'selcol' }) : null,
    bars.map((q, i) => q.gap ? null : svg('circle', { cx: x(i).toFixed(1), cy: y(q[key]).toFixed(1), r: p === q ? 4 : insR > 60 ? 1.7 : 2.6, class: 'adot' + (p === q ? ' on' : ' dim') })),
    svg('polyline', { points: mean.map((v, i) => v == null ? '' : x(i).toFixed(1) + ',' + y(v).toFixed(1)).filter(Boolean).join(' '), class: 'ln' }));
  return [h('div', { class: 'allhead' }, h('span', { class: 'badge-ic sm ' + cls }, icon(key === 'hr' ? 'heart' : 'pulse')), h('span', { class: 'grow' }, title), h('strong', {}, String(Math.round(p ? p[key] : now)), h('small', {}, unit + (p ? '' : diff == null ? '' : ', ' + (diff > 0 ? '+' : diff < 0 ? '−' : '±') + Math.abs(diff) + ' im Jahr')))), insTap(el, W, L, R, bars.length, redraw)];
}
function insNightCards(n) {
  return redrawable(redraw => { const bars = insBars(n), flag = appdata.night && appdata.night.flag, pick = (v) => () => { insR = v; insPick = null; redraw(); };
    return [h('div', { class: 'seg' }, [[28, '4 Wochen'], [91, '3 Monate'], [365, '1 Jahr']].map(([v, l]) => h('button', { class: 'segb' + (insR === v ? ' on' : ''), 'aria-pressed': insR === v ? 'true' : 'false', onclick: pick(v) }, l))),
      allCard('Schlaf', ['Jeder Strich ist eine Nacht vom Einschlafen bis zum Aufwachen, in der Jahresansicht der Schnitt einer Woche. Violett: 7 Stunden oder mehr, dunkel: 6 bis 7, gelb: unter 6.', 'Empfohlen sind mindestens 7 Stunden. Regelmäßige Zeiten hingen in einer Studie mit 60.000 Menschen sogar enger mit der Gesundheit zusammen als die Dauer. Deshalb steht die Streuung deiner Einschlafzeit dabei.', 'Ein Tipp auf einen Strich zeigt die Nacht.'], insSleep(n, bars, redraw)),
      allCard('Erholung', ['Puls im Schlaf und HRV sagen erst im Vergleich mit dir selbst etwas aus. Die Fläche ist dein üblicher Bereich aus den letzten zwei Monaten, die Linie der mittlere Wert über sieben Nächte.', 'Ein einzelner Ausreißer bedeutet wenig, meist war die Nacht kurz. Liegen drei Nächte hintereinander deutlich daneben, fragt die App auf der Startseite nach.', 'Eine Tagesnote gibt es absichtlich nicht: Dafür fehlen Belege.'],
        h('div', { class: 'metas' }, chip(flag ? 'info' : 'check', flag ? 'Drei Nächte auffällig' : 'Nichts Auffälliges', flag ? 'warnc' : 'okc')),
        insLine(n, bars, 'hr', 'Puls im Schlaf', 'bpm', 'hr', redraw), insLine(n, bars, 'hrv', 'HRV', 'ms', 'night', redraw))]; });
}
function insLoad(n, redraw) {
  const l = n.load, W = 340, H = 150, L = 2, R = 2, T = 14, B = 16, wk = l.weeks, cw = (W - L - R) / Math.max(8, wk.length), sum = (x) => x.s.reduce((a, b) => a + b, 0), top = Math.max(...wk.map(sum), l.band ? l.band[1] * 1.15 : 0, 1), y = (v) => H - B - v / top * (H - T - B), i = insWeek == null || !wk[insWeek] ? null : insWeek, cur = wk[wk.length - 1], sel = i == null ? cur : wk[i], bw = Math.min(18, cw * 0.66), C = ['b-str', 'b-run', 'b-ride', 'b-oth'], v = sum(sel);
  const words = sel.off >= 3 ? 'reduziert oder weg' : sel === cur && new Date(today() + 'T12:00').getDay() !== 0 ? 'läuft noch' : !l.band ? '' : v > l.band[1] ? 'mehr als üblich' : v < l.band[0] ? 'weniger als üblich' : 'wie üblich';
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg load', role: 'img', 'aria-label': 'Belastung je Woche' },
    l.band ? [svg('rect', { x: L, y: y(l.band[1]).toFixed(1), width: W - L - R, height: (y(l.band[0]) - y(l.band[1])).toFixed(1), rx: 6, class: 'norm' }), svg('text', { x: W - R - 4, y: y(l.band[1]) - 4, class: 'ax end' }, 'üblich')] : null,
    i != null ? svg('rect', { x: L + i * cw, y: 0, width: cw, height: H, rx: 6, class: 'selcol' }) : null,
    wk.map((w, k) => { let at = 0; return svg('g', { class: w.off >= 3 ? 'off' : '' }, w.s.map((q, j) => { if (!q) return null; const a = y(at + q), hh = y(at) - a; at += q; return svg('rect', { x: (L + (k + 0.5) * cw - bw / 2).toFixed(1), y: (a + (at > q ? -0.8 : 0)).toFixed(1), width: bw, height: Math.max(1.5, hh - 0.8).toFixed(1), rx: Math.min(3, hh / 2).toFixed(1), class: C[j] }); }),
      svg('text', { x: (L + (k + 0.5) * cw).toFixed(1), y: H - 3, class: 'ax mid' + (w === sel ? ' on' : '') }, w.w.slice(-2))); }));
  const m = n.mix, mt = m ? m[0] + m[1] + m[2] : 0, pc = (q) => Math.round(q / mt * 100);
  return [h('div', { class: 'allhead' }, h('span', { class: 'badge-ic sm' }, icon('layers')), h('span', { class: 'grow' }, 'KW ' + Number(sel.w.slice(-2))), h('strong', { class: 'word' }, words)), insTap(el, W, L, W - L - cw * wk.length, wk.length, redraw, 'week'),
    h('div', { class: 'hmleg' }, [['str', 'Kraft'], ['run', 'Lauf'], ['ride', 'Rad'], ['oth', 'Anderes']].filter((q, j) => j < 3 || wk.some(w => w.s[3])).map(([c, t], j) => h('span', {}, h('i', { class: c }), t, i != null ? h('strong', {}, v ? Math.round(sel.s[j] / v * 100) + ' %' : '–') : null))),
    m && mt >= 60 ? [h('div', { class: 'allhead' }, h('span', { class: 'badge-ic sm hr' }, icon('heart')), h('span', { class: 'grow' }, 'Ausdauer, 4 Wochen'), h('strong', {}, pc(m[0]) + ' %', h('small', {}, 'locker'))),
      svg('svg', { viewBox: '0 0 ' + W + ' 12', class: 'allsvg mixbar', role: 'img', 'aria-label': 'locker ' + pc(m[0]) + ' Prozent, mittel ' + pc(m[1]) + ', hart ' + pc(m[2]) }, m.map((q, j) => q ? svg('rect', { x: (m.slice(0, j).reduce((a, z) => a + z, 0) / mt * W + (j ? 1 : 0)).toFixed(1), y: 0, width: Math.max(2, q / mt * W - 1).toFixed(1), height: 12, rx: 4, class: 'z' + (j + 1) }) : null)),
      h('div', { class: 'hmleg' }, h('span', {}, h('i', { class: 'z1' }), 'locker'), h('span', {}, h('i', { class: 'z2' }), 'mittel ', h('strong', {}, pc(m[1]) + ' %')), h('span', {}, h('i', { class: 'z3' }), 'hart ', h('strong', {}, pc(m[2]) + ' %')))] : null];
}
function insBed(n) {                  // jede Nacht ein Punkt: Einschlafzeit gegen Schlafdauer
  const b = n.bed; if (!b) return null;
  const W = 340, H = 150, L = 20, R = 4, T = 6, B = 18, pts = insNights(n).filter(x => x && x.s <= 180 && x.s >= -210), x = (m) => L + (m + 210) / 390 * (W - L - R), y = (v) => T + (1 - (Math.max(3, Math.min(10.5, v)) - 3) / 7.5) * (H - T - B), ln = (m) => b.line[0] + b.line[1] * m / 60, x0 = Math.min(...pts.map(p => p.s)), x1 = Math.max(...pts.map(p => p.s));
  return [h('div', { class: 'insbig' }, h('strong', {}, '−' + Math.round(Math.abs(b.h[0])) + ' min'), h('span', {}, 'Schlaf je Stunde, die du später einschläfst')),
    svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'allsvg bed', role: 'img', 'aria-label': 'Einschlafzeit gegen Schlafdauer, ' + b.n + ' Nächte' },
      [4, 6, 8, 10].map(v => [svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }), svg('text', { x: 0, y: y(v) + 3, class: 'ax' }, v + ' h')]),
      [-180, -120, -60, 0, 60, 120, 180].map(m => svg('text', { x: x(m), y: H - 3, class: 'ax mid' }, insClock(m).replace(':00', ''))),
      pts.map(p => svg('circle', { cx: x(p.s).toFixed(1), cy: y(p.h).toFixed(1), r: 2.3, class: insCls(p.h) + ' pt' })), svg('line', { x1: x(x0), y1: y(ln(x0)), x2: x(x1), y2: y(ln(x1)), class: 'fitl' })),
    h('div', { class: 'insline' }, h('span', {}, 'Einschlafzeit in Uhr'), h('span', {}, 'Puls ', h('strong', {}, '+' + deNum(b.hr[0])), ' · HRV ', h('strong', {}, '−' + deNum(Math.abs(b.hrv[0])))))];
}
const EFF_W = [{ schlechter: 'Klar höher', besser: 'Klar niedriger', offen: 'Kein klarer Effekt', wenig: 'Noch zu wenig' }, { schlechter: 'Klar schwächer', besser: 'Klar stärker', offen: 'Kein klarer Effekt', wenig: 'Noch zu wenig' }];
const EFF_H = { schlechter: 'Klar kürzer', besser: 'Klar länger', offen: 'Kein klarer Effekt', wenig: 'Noch zu wenig' };
function effSg(v) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + deNum(Math.abs(v)); }
function effRng(c, u) { return effSg(c[0]) + ' ' + u + ' (' + effSg(c[1]) + ' bis ' + effSg(c[2]) + ')'; }
function effWhisk(c, v, lo, hi) { const W = 128, H = 26, x = (q) => 4 + (Math.max(lo, Math.min(hi, q)) - lo) / (hi - lo) * (W - 8); return svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'whisk ' + v, 'aria-hidden': 'true' }, svg('line', { x1: x(0), x2: x(0), y1: 2, y2: H - 2, class: 'zero' }), svg('line', { x1: x(c[1]), x2: x(c[2]), y1: H / 2, y2: H / 2, class: 'rng' }), svg('circle', { cx: x(c[0]), cy: H / 2, r: 5, class: 'dot' })); }
function effRow(ic, cls, t, w, v, c, lo, hi, open) { return h('button', { class: 'effrow', 'aria-label': t + ': ' + w[v], onclick: open }, h('span', { class: 'badge-ic sm ' + cls }, icon(ic)), h('span', { class: 'grow' }, t, h('div', { class: 'small ' + (v === 'schlechter' ? 'warnt' : v === 'besser' ? 'okt' : 'muted') }, w[v])), c ? effWhisk(c, v, lo, hi) : null); }
function effFacts(list, foot) { return [h('div', { class: 'facts' }, list.map(([ic, t]) => h('div', { class: 'fact' }, icon(ic), h('span', {}, t)))), h('p', { class: 'small muted' }, foot)]; }
/* Antworten aus dem Check-in (scripts/questions.py): laufende Tests nur mit Fortschritt, Ergebnis erst am Ende; Erholung nach harten Einheiten. */
function insTests() {
  const a = askDoc(); if (!a || !((a.res || []).length + (a.rec || []).length)) return null;
  const IC = { alc: 'glass', caf: 'cup', str: 'bolt' }, nn = (x) => x === 1 ? '1 Nacht' : x + ' Nächte';
  const tests = (a.res || []).map(e => {
    const sides = nn(e.n[0]) + ' ' + e.w[0] + ', ' + nn(e.n[1]) + ' ' + e.w[1];
    if (e.hr) return effRow(IC[e.id] || 'chart', 'other', e.t, e.m === 'h' ? EFF_H : EFF_W[0], e.v, e.m === 'h' ? e.h : e.hr, e.m === 'h' ? -90 : -4, e.m === 'h' ? 60 : 8, () => sheet(e.t,
      effFacts([['moon', 'Schlaf ' + effRng(e.h.map(Math.round), 'min')], ['heart', 'Puls ' + effRng(e.hr, 'bpm')], ['pulse', 'HRV ' + effRng(e.hrv, 'ms')]], sides + '. In Klammern steht, wo der wahre Unterschied wahrscheinlich liegt.' + (e.v === 'offen' ? ' „Kein klarer Effekt“ heißt nicht, dass es nichts ausmacht: Kleine Unterschiede gehen im normalen Auf und Ab unter.' : ''))));
    const lo = Math.min(...e.n), end = e.end === 'selten' ? 'Kommt bei dir kaum vor, Test beendet' : e.end ? 'Zu wenige Nächte, Test beendet' : lo + ' von ' + e.need + ' Nächten je Seite';
    return h('button', { class: 'effrow', 'aria-label': e.t + ': ' + end, onclick: () => sheet(e.t, h('p', {}, sides + '.'), e.end ? null : h('p', { class: 'muted' }, 'Das Ergebnis steht hier, wenn beide Seiten ' + e.need + ' Nächte haben. Wer vorher nachsieht, hält leicht einen Zufall für eine Wirkung.')) },
      h('span', { class: 'badge-ic sm other' }, icon(IC[e.id] || 'chart')), h('span', { class: 'grow' }, e.t, h('div', { class: 'small muted' }, end), e.end ? null : h('div', { class: 'tbar' }, pbar('', lo / e.need * 100))));
  });
  const W = 200, rec = (a.rec || []).map(e => { const line = (l, c) => { const n = c[0] + c[1] + c[2]; if (!n) return null; let x = 0; return h('div', { class: 'recd' }, h('span', { class: 'small muted' }, l), svg('svg', { viewBox: '0 0 ' + W + ' 12', class: 'mixbar', role: 'img', 'aria-label': l + ': erholt ' + c[2] + ', geht so ' + c[1] + ', platt ' + c[0] },
      [[c[2], 'z1'], [c[1], 'z2'], [c[0], 'z3']].map(([v, k]) => { if (!v) return null; const w = v / n * W, r = svg('rect', { x: (x + (x ? 1 : 0)).toFixed(1), y: 0, width: Math.max(2, w - 1).toFixed(1), height: 12, rx: 4, class: k }); x += w; return r; })), h('span', { class: 'small muted' }, c[2] + '/' + n)); };
    return h('div', { class: 'recb' }, h('div', { class: 'row spread' }, h('span', {}, e.t)), line('Tag 1', e.d1), line('Tag 2', e.d2)); });
  return allCard('Deine Tests', ['Hier landen deine Antworten aus dem Check-in, jeweils verglichen mit der Nacht danach. Gefragt wird von Dienstag bis Freitag, wenn sonst nichts ansteht.', 'Bei der Erholung zählt, wie du dich am ersten und zweiten Tag nach Legs, langen und harten Einheiten fühlst. Daraus ergibt sich, wie viel Abstand du brauchst.', 'Alles Zusammenhänge bei dir, kein Beweis.'],
    tests, rec.length ? [h('div', { class: 'kicker sep' }, 'Erholt nach harten Einheiten'), rec, h('div', { class: 'hmleg' }, [['z1', 'erholt'], ['z2', 'geht so'], ['z3', 'platt']].map(([k, l]) => h('span', {}, h('i', { class: k }), l)))] : null);
}
function insEff(n) {
  const IC = { long: ['bike', 'ride'], legs: ['dumbbell', ''], upper: ['dumbbell', ''], late: ['clock', 'other'] };
  return [h('div', { class: 'kicker sep' }, 'Puls in der Nacht danach'),
    n.eff.map(e => effRow(IC[e.k][0], IC[e.k][1], e.t, EFF_W[0], e.v, e.hr, -4, 6, () => sheet(e.t,
      e.hr ? effFacts([['heart', 'Puls ' + effRng(e.hr, 'bpm')], ['pulse', 'HRV ' + effRng(e.hrv, 'ms')], ['moon', 'Schlaf ' + effRng(e.h.map(Math.round), 'min')]], e.n[0] + ' Nächte, verglichen mit ' + e.n[1] + (e.ref === 'early' ? ' nach früherem Training' : ' nach Tagen ohne Training') + '. In Klammern steht, wo der wahre Unterschied wahrscheinlich liegt.') : h('p', { class: 'muted' }, 'Bisher ' + Math.min(...e.n) + ' von 10 nötigen Nächten.')))),
    n.str ? [h('div', { class: 'kicker sep' }, 'Kraft am Tag danach'), effRow('moon', 'night', 'Unter 6,5 h Schlaf', EFF_W[1], n.str.v, n.str.d, -5, 5, () => sheet('Kraft nach kurzer Nacht',
      n.str.d ? effFacts([['dumbbell', 'Kraft ' + effRng(n.str.d, '%')]], n.str.n[0] + ' Krafttage nach kurzen Nächten, verglichen mit ' + n.str.n[1] + ' nach mindestens 7 Stunden. In Studien kostet eine kurze Nacht im Schnitt rund 3 % Kraft; so viel kann hier noch verborgen sein.') : h('p', { class: 'muted' }, 'Bisher ' + Math.min(...n.str.n) + ' von 10 nötigen Tagen.')))] : null];
}
function progIns() {
  const n = insDoc(); if (!n) { prog.lvl = 'hub'; return progHub(); }
  return h('div', { class: 'page' }, h('div', { class: 'row', 'data-vt': 'prog:ins' }, iconBtn('left', 'Zurück', () => { prog.lvl = 'hub'; if (insFrom === 'day' && dayKey) { insFrom = null; show('day', 'day'); } else nav('prog:ins'); }, 'bare'), h('span', { class: 'badge-ic sm night' }, icon('moon')), h('h1', { class: 'exname grow' }, 'Insights')),
    n.note ? h('div', { class: 'insnote' }, h('div', { class: 'kicker' }, 'Chad · ' + shortDate(n.note.d)), mdBlocks(n.note.md)) : null,
    insNightCards(n),
    n.load && n.load.weeks.length > 1 ? allCard('Belastung', ['Härte (sRPE) mal Minuten, alle Einheiten einer Woche zusammen. Die Fläche ist die mittlere Hälfte deiner letzten acht vollen Wochen.', 'Blasse Wochen: mindestens drei Tage weg, krank oder bewusst reduziert. Sie zählen beim üblichen Bereich nicht mit.', 'Die Fläche ist keine Verletzungsgrenze. Dafür zählt der Sprung beim längsten Lauf.'], redrawable(d => insLoad(n, d))) : null,
    n.bed ? allCard('Einschlafzeit', ['Jeder Punkt ist eine Nacht. Je später du einschläfst, desto kürzer schläfst du: Aufgestanden wird trotzdem.', 'Puls und HRV: Veränderung je Stunde, die du später einschläfst. Das ist ein Zusammenhang, kein Beweis. An späten Abenden kommt oft anderes dazu, etwa Alkohol.', 'Gerechnet aus ' + n.bed.n + ' Nächten mit Einschlafen bis 3 Uhr.'], insBed(n)) : null,
    n.eff && n.eff.length ? allCard('Was bei dir wirkt', ['Der Punkt zeigt den Unterschied, der Strich, wo er wahrscheinlich liegt. Berührt der Strich die Mittellinie, ist der Unterschied nicht sicher. Rechts heißt höherer Puls oder mehr Kraft.', 'Verglichen werden Nächte nach dem Training mit Nächten nach freien Tagen, beim späten Training mit früherem Training. Jede Nacht zählt gegen die Wochen ringsum.', 'Ein höherer Puls nach langen Einheiten ist normal, keine Warnung. Er zeigt, dass der nächste Tag locker sein sollte. Ein Urteil gibt es erst ab zehn Fällen.'], insEff(n)) : null, insTests());
}
function viewExercises() { return prog.lvl === 'ins' ? progIns() : prog.lvl === 'all' ? progAll() : prog.lvl === 'gear' ? progGear() : prog.lvl === 'gearitem' ? progGearItem() : prog.lvl === 'goals' ? progGoals() : prog.lvl === 'medals' ? progMedals() : prog.lvl === 'goal' ? progGoal() : prog.lvl === 'strength' ? progStrength() : prog.lvl === 'group' ? progGroup() : prog.lvl === 'times' ? progTimes() : prog.lvl === 'sport' ? progSport() : prog.lvl === 'well' ? progWell() : progHub(); }
/* Bestwerte einer Übung aus allen Arbeitssätzen: schwerster Satz, bester Satz und beste Einheit nach Volumen, je Wiederholungszahl. */
function exRecords(name) {
  const hst = exHistory(name), rep = Array(13).fill(null); let top = null, set = null, reps = null, day = null, e = null;
  for (const s of hst) { let vol = 0;
    for (const x of s.sets) { if (x[3] !== 'w' || !(x[1] > 0)) continue; const w = x[0] || 0, r = x[1]; vol += w * r;
      if (w > 0 && (!top || w > top.w || (w === top.w && r > top.r))) top = { w, r, d: s.d };
      if (w > 0 && (!set || w * r > set.v)) set = { w, r, v: w * r, d: s.d };
      if (!reps || r > reps.r || (r === reps.r && w > reps.w)) reps = { w, r, d: s.d };
      if (w > 0) for (let n = 1; n <= Math.min(12, r); n++) if (!rep[n] || w > rep[n].w || (w === rep[n].w && rep[n].r !== n && r === n)) rep[n] = { w, r, d: s.d }; }
    if (s.e != null && (!e || s.e > e.v)) e = { v: s.e, d: s.d };
    if (vol > 0 && (!day || vol > day.v)) day = { v: vol, d: s.d }; }
  return { top, set, reps, day, e, rep };
}
function recordsSheet(name, R) {
  const dt = (d) => shortDate(d) + d.slice(2, 4), row = (l, v, d) => h('div', { class: 'recline' }, h('span', { class: 'grow' }, l), h('strong', {}, v), h('span', { class: 'small muted rd' }, dt(d)));
  sheet('Bestwerte',
    h('div', { class: 'small muted' }, name),
    h('div', { class: 'reclist' }, R.e ? row('e1RM', deNum(R.e.v) + ' kg', R.e.d) : null, R.top ? row('Schwerster Satz', deNum(R.top.w) + ' kg × ' + R.top.r, R.top.d) : null,
      R.set ? row('Bester Satz (Volumen)', deNum(R.set.w) + ' × ' + R.set.r + ' = ' + deNum(Math.round(R.set.v)) + ' kg', R.set.d) : null,
      R.day ? row('Beste Einheit (Volumen)', deNum(Math.round(R.day.v)) + ' kg', R.day.d) : null, R.reps ? row('Meiste Wdh.', R.reps.r + (R.reps.w ? ' × ' + deNum(R.reps.w) + ' kg' : ''), R.reps.d) : null),
    R.rep.some(Boolean) ? [h('div', { class: 'kicker sep' }, 'Je Wiederholungszahl'),
      h('div', { class: 'reptab' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => { const x = R.rep[n];
        return h('div', { class: 'reprow' + (x ? (x.r === n ? '' : ' der') : ' none') }, h('span', { class: 'rn' }, n + ' Wdh.'), h('strong', { class: 'grow' }, x ? deNum(x.w) + ' kg' : '–'), x && x.r !== n ? h('span', { class: 'small muted' }, 'aus ' + x.r + ' Wdh.') : null, x ? h('span', { class: 'small muted rd' }, dt(x.d)) : null); })),
      h('p', { class: 'small muted' }, 'Schwerstes Gewicht für mindestens so viele Wdh.')] : null);
}
function pointCard(p, fmt) {
  const work = p.sets.filter(s => s[3] === 'w');
  return h('div', { class: 'pcard' }, h('div', { class: 'row spread' }, h('strong', {}, weekday(p.d) + ' ' + shortDate(p.d) + p.d.slice(2, 4)), p.v == null ? null : chip('chart', (fmt || deNum)(p.v))),
    h('div', { class: 'tokens' }, work.map(s => h('span', { class: 'tok' }, deNum(s[0]) + ' × ' + s[1], s[2] != null ? h('i', {}, rirText(s[2])) : null))));
}
function lineChart(points, picked, onPick, fmt, unit, mean, from) {     // [{d, v, …}]; fmt und unit für andere Größen als e1RM
  const W = 320, H = 150, L = 10, R = 10, T = 16, B = 22;
  const t = points.map(p => Date.parse(p.d)), vs = points.map(p => p.v);
  const t0 = Math.min(...t), t1 = Math.max(...t), v0 = Math.min(...vs), v1 = Math.max(...vs), pad = Math.max((v1 - v0) * 0.15, /^min\/km/.test(unit || '') ? 0.05 : 1);
  const x = (ms) => L + (t1 === t0 ? 0.5 : (ms - t0) / (t1 - t0)) * (W - L - R), y = (v) => T + (1 - (v - (v0 - pad)) / ((v1 + pad) - (v0 - pad))) * (H - T - B);
  fmt = fmt || deNum;
  const el = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': 'Verlauf von ' + fmt(vs[0]) + ' auf ' + fmt(vs[vs.length - 1]) + ' ' + (unit || 'kg') },
    from && from < points[points.length - 1].d ? (() => { const a = x(Math.max(t0, Date.parse(from))); return svg('rect', { x: a.toFixed(1), y: T - 8, width: (W - R + 6 - a).toFixed(1), height: H - T - B + 14, rx: 6, class: 'stkband' }); })() : null,      // stockt seit
    svg('line', { x1: L, x2: W - R, y1: y(v1), y2: y(v1), class: 'grid' }), svg('text', { x: W - R, y: y(v1) - 4, class: 'lbl end' }, fmt(v1)),
    svg('polyline', { points: points.map((p, i) => mean && mean[i] == null ? '' : x(t[i]).toFixed(1) + ',' + y(mean ? mean[i] : p.v).toFixed(1)).filter(Boolean).join(' '), class: 'line' }),      // mit mean: Linie = Schnitt, Punkte = Einzelwerte
    points.map((p, i) => svg('circle', { cx: x(t[i]).toFixed(1), cy: y(p.v).toFixed(1), r: (picked === p.d || i === points.length - 1) ? 4.5 : 2.5, class: 'pt' + (i === points.length - 1 ? ' last' : '') + (picked === p.d ? ' sel' : '') + (p.v === v1 ? ' best' : '') })),
    svg('text', { x: L, y: H - 4, class: 'lbl' }, shortDate(points[0].d)), svg('text', { x: W - R, y: H - 4, class: 'lbl end' }, shortDate(points[points.length - 1].d)));
  if (onPick) el.addEventListener('click', (ev) => {       // nächstgelegenen Punkt wählen
    const r = el.getBoundingClientRect(), px = (ev.clientX - r.left) / r.width * W; let best = 0;
    points.forEach((p, i) => { if (Math.abs(x(t[i]) - px) < Math.abs(x(t[best]) - px)) best = i; });
    onPick(points[best]);
  });
  if (fresh('lc:' + (unit || '') + points.length + (points[0] ? points[0].d : ''))) el.classList.add('rv-x');
  return el;
}
let exBand = '', exBandOf = '';     // Übungsseite: Graph nur für schwere oder leichte Einheiten
function bandSets(x) {              // „80 × 8 · 8 · 6 · 6“, bei wechselnder Last „32 × 10 · 30 × 9 · 9“
  const out = []; let w = null;
  for (const s of x.sets) { if (s[3] !== 'w') continue; if (s[0] === w) out.push(String(s[1])); else { w = s[0]; out.push((w ? deNum(w) + ' × ' : '') + s[1]); } }
  return out.join(' · ');
}
function viewExercise() {
  const hst = exHistory(exName), meta = exMeta(exName), g = groupOf(exName), R = exRecords(exName), lastOf = timedName(exName, '') ? [] : ['h', 'l'].map(b => ({ b, x: hst.filter(s => bandOfDay(s) === b).pop() })).filter(o => o.x && dayDiff(o.x.d, today()) <= 365);
  if (lastOf.length < 2 || exBandOf !== exName) { exBand = ''; exBandOf = exName; }
  const since = exRange ? new Date(Date.now() - exRange * 864e5).toLocaleDateString('sv-SE') : '';
  const work = (x) => x.sets.filter(y => y[3] === 'w' && y[1] > 0);
  const val = { e1rm: (x) => x.e, top: (x) => Math.max(0, ...work(x).map(y => y[0] || 0)) || null, vol: (x) => work(x).reduce((a, y) => a + (y[0] || 0) * y[1], 0) || null }[exMetric] || ((x) => x.e);
  const unit = exMetric === 'vol' ? 'kg Volumen' : exMetric === 'top' ? 'kg Höchstlast' : 'kg e1RM', fmt = exMetric === 'vol' ? (v) => deNum(Math.round(v)) : deNum;
  const pts = hst.filter(x => x.d >= since && val(x) != null && (!exBand || bandOfDay(x) === exBand)).map(x => ({ d: x.d, v: val(x), sets: x.sets }));
  const cur = pts.length ? pts[pts.length - 1].v : null, delta = pts.length > 1 ? Math.round((cur - pts[0].v) * 10) / 10 : null;
  const picked = exPick ? pts.find(p => p.d === exPick) : null, dt = (d) => shortDate(d) + d.slice(2, 4);
  return h('div', { class: 'page' },
    h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => { exPick = null; show(backTo, 'ex:' + exName); }, 'bare')),
    h('h1', { class: 'exname', 'data-vt': 'ex:' + exName }, exName),
    h('div', { class: 'metas' }, h('span', { class: 'meta' }, gIcon(g, 'xs'), GROUPS[g]), meta.u ? chip(null, meta.u) : null,
      chip('pin', zoneOf(exName) || 'Bereich', zoneOf(exName) ? '' : 'dim', () => placeSheet(exName)),
      (() => { const q = equipOf(exName); return chip(q ? EQUIP[q][0] : 'disc', q ? EQUIP[q][1] : 'Gerät', q ? '' : 'dim', () => equipSheet(exName)); })(), chip('calendar', String(hst.length))),
    stallCard(exName),
    cur != null ? h('div', { class: 'stat' }, h('span', { class: 'num' }, fmt(cur)), h('span', { class: 'unit' }, unit),
      delta != null ? h('span', { class: 'delta ' + (delta >= 0 ? 'up' : 'dn') }, icon(delta >= 0 ? 'up' : 'dn'), fmt(Math.abs(delta))) : null) : null,
    h('div', { class: 'seg' }, [['e1rm', 'e1RM'], ['top', 'Gewicht'], ['vol', 'Volumen']].map(([k, l]) => h('button', { class: 'segb' + (exMetric === k ? ' on' : ''), 'aria-pressed': exMetric === k ? 'true' : 'false', onclick: () => { exMetric = k; exPick = null; render(); } }, l))),
    pts.length > 1 ? [lineChart(pts, exPick, (p) => { exPick = exPick === p.d ? null : p.d; render(); }, fmt, unit, null, (stallOf(exName) || {}).d),
      h('div', { class: 'seg' }, [[90, '3M'], [365, '1J'], [0, 'Alle']].map(([d, l]) => h('button', { class: 'segb' + (exRange === d ? ' on' : ''), 'aria-pressed': exRange === d ? 'true' : 'false', onclick: () => { exRange = d; exPick = null; render(); } }, l))),
      picked ? pointCard(picked, fmt) : null]
      : h('p', { class: 'muted small' }, 'Noch zu wenig Daten für einen Graphen.'),
    lastOf.length ? h('div', { class: 'recs lastof' }, lastOf.map(({ b, x }) => { const two = lastOf.length > 1, txt = bandSets(x), on = exBand === b;
      return h(two ? 'button' : 'div', { class: 'rec' + (on ? ' on' : ''), 'aria-label': 'Zuletzt ' + BAND[b] + ': ' + txt + (two ? on ? ', ganzen Verlauf zeigen' : ', nur ' + BAND[b] + ' im Graphen zeigen' : ''), 'aria-pressed': two ? (on ? 'true' : 'false') : null, onclick: two ? () => { exBand = on ? '' : b; exPick = null; render(); } : null },
        h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Zuletzt ' + BAND[b]), h('div', { class: 'rec-v' }, txt)), h('span', { class: 'small muted nowrap' }, dt(x.d)), two ? icon('chart', on ? '' : 'faint') : null); })) : null,
    R.top || R.e || R.reps ? [h('div', { class: 'kicker sep' }, 'Bestwerte'),
      h('div', { class: 'recs' },
        R.e ? h('button', { class: 'rec', 'aria-label': 'e1RM-Bestwert zeigen', onclick: () => { exMetric = 'e1rm'; exRange = 0; exPick = R.e.d; render(); window.scrollTo(0, 0); } }, h('span', { class: 'hl-ic sm' }, icon('trophy')), h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'e1RM'), h('div', { class: 'rec-v' }, deNum(R.e.v) + ' kg')), h('span', { class: 'small muted nowrap' }, dt(R.e.d))) : null,
        R.top ? h('button', { class: 'rec', 'aria-label': 'Bestwerte je Wiederholungszahl', onclick: () => recordsSheet(exName, R) }, h('span', { class: 'hl-ic sm' }, icon('weight')), h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Schwerster Satz'), h('div', { class: 'rec-v' }, deNum(R.top.w) + ' kg × ' + R.top.r)), h('span', { class: 'small muted nowrap' }, dt(R.top.d)), icon('right', 'faint'))
          : R.reps ? h('button', { class: 'rec', 'aria-label': 'Bestwerte', onclick: () => recordsSheet(exName, R) }, h('span', { class: 'hl-ic sm' }, icon('repeat')), h('div', { class: 'grow' }, h('div', { class: 'small muted' }, 'Meiste Wdh.'), h('div', { class: 'rec-v' }, String(R.reps.r))), h('span', { class: 'small muted nowrap' }, dt(R.reps.d)), icon('right', 'faint')) : null)] : null);
}

// ---------- Stockt-Hinweis ----------
/* Regel, Ursache und Vorschlag rechnet das Repo (scripts/stall.py, appdata.stall); die App zeigt nur, was gerade stockt.
   Texte bleiben kurz: Befund und Zahlen, keine allgemeinen Erklärungen (John 29.12.2026). */
const STALL = { hold: ['lock', 'Last halten'], change: ['swap', 'Reiz ändern'], swap: ['dumbbell', 'Übung tauschen?'] };
function stallOf(name) { const x = ((appdata && appdata.stall) || {})[name]; return x && STALL[x.a] && dayDiff(x.d, today()) < 183 && !exHistory(name).some(s => s.d > x.d && s.d > ((appdata.generated || '').slice(0, 10) || '9')) ? x : null; }      // eine neuere Einheit rechnet erst das Repo ein
function stallParts(x) {            // Schlaf (mit HRV), Ausdauer, Programm: Zeichen, Name, Kurzbefund, auffällig
  const k = Object.fromEntries((x.k || []).map(c => [c[0], c])), sign = (v, s) => (v > 0 ? '+' : '−') + s, out = [], sl = k.sleep, hv = k.hrv, en = k.endu;
  if (sl || hv) { const d = sl ? Math.round((sl[1] - sl[2]) * 12) * 5 : 0, low = hv && hv[3] && !(sl && sl[3]); out.push(['moon', 'Schlaf', low ? 'HRV tiefer' : Math.abs(d) < 10 ? 'wie üblich' : sign(d, Math.abs(d) + ' min'), (sl && sl[3]) || low]); }
  if (en) { const d = Math.round((en[1] - en[2]) * 2) / 2; out.push(['run', 'Ausdauer', d ? sign(d, deNum(Math.abs(d)) + ' h') : 'wie üblich', en[3]]); }
  const hit = !out.some(o => o[3]); out.push(['dumbbell', 'Programm', hit ? 'wahrscheinlich' : 'erst danach', hit]);
  return out;
}
function stallCard(name) {
  const x = stallOf(name); if (!x) return null; const a = STALL[x.a];
  return h('button', { class: 'pcard stk', onclick: () => stallSheet(x) }, h('div', { class: 'row spread' }, h('div', { class: 'kicker' }, icon('flat'), 'Stockt seit ' + shortDate(x.d)), h('span', { class: 'small muted' }, x.n + ' Einheiten')),
    h('div', { class: 'stk-c' }, stallParts(x).map(([ic, l, t, hit]) => h('div', {}, h('span', { class: 'stk-i' + (hit ? ' hit' : '') }, icon(ic), hit || t === 'erst danach' ? null : h('em', {}, icon('check'))), l, h('small', {}, t)))),
    h('div', { class: 'stk-v' }, icon(a[0]), h('div', {}, h('strong', {}, a[1]), h('span', {}, x.t))));
}
function stallSheet(x) {            // die Zahlen hinter dem Befund: seitdem gegen die vier Wochen davor
  const hm = (v) => { const m = Math.round(v * 12) * 5; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' h'; }, row = (ic, t, was, v, hit) => h('div', { class: hit ? 'hit' : '' }, icon(ic), h('div', {}, t, was ? h('small', {}, was) : null), h('b', {}, v));
  const L = { sleep: ['moon', 'Schlaf', hm], hrv: ['heart', 'HRV', (v) => Math.round(v) + ' ms'], endu: ['run', 'Ausdauer je Woche', hm] }, hit = (x.k || []).some(c => c[3]);
  sheet('Seit ' + shortDate(x.d), h('div', { class: 'stk-l' }, (x.k || []).filter(c => L[c[0]]).map(c => row(L[c[0]][0], L[c[0]][1], 'davor ' + L[c[0]][2](c[2]), L[c[0]][2](c[1]), c[3])),
    x.st ? row('dumbbell', 'Nächste Stufe ' + deNum(x.st[1]) + ' kg', 'jetzt ' + deNum(x.st[0]) + ' kg', '+' + x.st[2] + ' %', !hit && x.st[2] > 10) : null, x.r ? row('repeat', 'Wiederholungen', null, x.r[0] === x.r[1] ? String(x.r[0]) : x.r[0] + '–' + x.r[1]) : null));
}

// ---------- Einstellungen ----------
function viewSettings() {
  const n = outbox().length;
  const refresh = h('button', { class: 'rowbtn', 'aria-label': 'Plan und Verlauf laden', onclick: async () => {
    refresh.disabled = true;
    try { await fetchData(); toast('Aktualisiert'); } catch (e) { toast(e instanceof TypeError ? 'Kein Netz' : e.message); }
    render();
  } }, icon('refresh'), h('span', { class: 'grow' }, 'Aktualisieren'), h('span', { class: 'small muted' }, cockpit ? new Date(cockpit.fetchedAt).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : ''));
  return h('div', { class: 'page' }, h('h1', {}, 'Einstellungen'),
    refresh,
    h('button', { class: 'rowbtn', onclick: () => flush(true), disabled: !n }, icon('cloud'), h('span', { class: 'grow' }, n ? n + ' warten' : 'Alles übertragen')),
    h('button', { class: 'rowbtn', 'aria-pressed': opts.motion !== false ? 'true' : 'false', onclick: () => { opts.motion = opts.motion === false; store.set(LS.opts, opts); applyMotion(); render(); } }, icon('move'), h('span', { class: 'grow' }, 'Animationen'), h('span', { class: 'toggle' + (opts.motion !== false ? ' on' : '') })),
    isPc() ? null : [h('button', { class: 'rowbtn', 'aria-pressed': opts.sound !== false ? 'true' : 'false', onclick: () => { opts.sound = opts.sound === false; store.set(LS.opts, opts); if (opts.sound) playDing(); render(); } }, icon('bolt'), h('span', { class: 'grow' }, 'Ton am Pausenende'), h('span', { class: 'toggle' + (opts.sound !== false ? ' on' : '') })),
    h('button', { class: 'rowbtn', 'aria-pressed': opts.vibrate !== false ? 'true' : 'false', onclick: () => { opts.vibrate = opts.vibrate === false; store.set(LS.opts, opts); if (opts.vibrate) buzz([300, 150, 300]); render(); } }, icon('vibrate'), h('span', { class: 'grow' }, 'Vibration'), h('span', { class: 'toggle' + (opts.vibrate !== false ? ' on' : '') }))],
    h('button', { class: 'rowbtn', onclick: () => show('push') }, icon('bell'), h('span', { class: 'grow' }, 'Mitteilungen'), h('span', { class: 'small muted' }, pushOn() ? 'an' : ''), icon('right', 'faint')),
    h('button', { class: 'rowbtn', onclick: () => show('connect') }, icon('sliders'), h('span', { class: 'grow' }, 'Verbindung'), h('span', { class: 'small muted' }, cfg.repo.split('/')[1])),
    h('button', { class: 'rowbtn danger', onclick: (ev) => {
      const b = ev.currentTarget;
      if (b.dataset.sure) { store.del(LS.cfg); cfg = null; render(); }
      else { b.dataset.sure = '1'; b.querySelector('.grow').textContent = 'Wirklich? Nochmal tippen'; }
    } }, icon('trash'), h('span', { class: 'grow' }, 'Token löschen')),
    h('p', { class: 'small muted center' }, 'Chad Training ' + APP_VERSION + (shell.v ? ' · Android-App ' + shell.v : '')));
}

// ---------- Mitteilungen aufs Handy (Web-Push) ----------
/* Rechnen und verschicken macht die Action im Daten-Repo (scripts/push.py, docs/push.md), anzeigen macht sw.js. Hier stehen nur
   Anmeldung, Auswahl und die Sprungziele. Die Anmeldung liegt als inbox/app/push/<gerät>.json im privaten Daten-Repo.
   In der Android-Hülle gibt es keinen Push-Dienst: Eine WebView kann das nicht. */
const PUSHES = [
  ['day', 'moon', 'Dein Tag', 'morgens, sobald deine Nacht da ist', true],
  ['mon', 'calendar', 'Monatsrückblick', 'Zwischenstand am 20., fertig am 1.', true],
  ['medal', 'trophy', 'Medaillen', 'wenn der Lauf oder die Fahrt über die Uhr kam', true],
  ['fb', 'note', 'Chads Auswertung', 'abends nach einer Einheit', false],
  ['week', 'flag', 'Neuer Wochenplan', 'sonntagabends', false]];
function pushCan() { return !window.chadShell && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function pushOn() { return !!(opts.push && opts.push.id) && pushCan() && Notification.permission === 'granted'; }
function pushType(k) { const t = (opts.push && opts.push.types) || {}; return k in t ? !!t[k] : PUSHES.find(x => x[0] === k)[4]; }
function pushPath(id) { return 'inbox/app/push/' + id + '.json'; }
async function pushSync() {         // Anmeldung holen oder erneuern; ins Repo geht sie nur, wenn sich etwas geändert hat
  const pub = appdata && appdata.push; if (!pub) throw new Error('Noch nicht bereit, gleich nochmal versuchen');
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('App einmal schließen und neu öffnen')), 8000))]);
  let sub = await reg.pushManager.getSubscription();
  if (sub && b64u(sub.options.applicationServerKey) !== pub) { await sub.unsubscribe(); sub = null; }
  if (!sub) { try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pub }); } catch (e) { throw new Error('Googles Push-Dienst ist nicht erreichbar'); } }
  const j = sub.toJSON(), p = opts.push || {}, id = p.id || 'p' + rand4() + rand4(), types = Object.fromEntries(PUSHES.map(x => [x[0], pushType(x[0])]));
  const sent = j.endpoint.slice(-24) + '|' + PUSHES.map(x => types[x[0]] ? 1 : 0).join('');
  if (p.sent !== sent) queue(pushPath(id), { schema: 'chad.push/1', id, at: isoLocal(new Date()), app: APP_VERSION, sub: { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } }, types });
  opts.push = { id, sent, types }; store.set(LS.opts, opts); flush();
}
function b64u(buf) { return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
async function pushOff() {
  const p = opts.push || {}; if (p.id) queueDelete(pushPath(p.id));
  opts.push = { types: p.types }; store.set(LS.opts, opts); flush();
  try { const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (sub) await sub.unsubscribe(); } catch (e) { /* die Datei ist weg, das genügt */ }
}
async function pushCheck() {        // beim Start: Google tauscht Adressen gelegentlich aus, Android kann die Erlaubnis entziehen
  if (!opts.push || !opts.push.id || !pushCan() || !cfg) return;
  if (Notification.permission !== 'granted') { pushOff(); return; }
  try { await pushSync(); } catch (e) { /* beim nächsten Öffnen wieder */ }
}
function viewPush() {
  const row = (ic, t, sub, on, tap) => h('button', { class: 'rowbtn', 'aria-pressed': on ? 'true' : 'false', onclick: tap }, icon(ic), h('span', { class: 'grow' }, t, sub ? h('span', { class: 'small muted sub' }, sub) : null), h('span', { class: 'toggle' + (on ? ' on' : '') }));
  const on = pushOn(), master = row('bell', 'Mitteilungen von Chad', null, on, async () => {
    if (on) { await pushOff(); render(); return; }
    if (Notification.permission === 'denied') { toast('In den Android-Einstellungen der App erlauben'); return; }
    master.disabled = true;
    try { if (await Notification.requestPermission() === 'granted') { await pushSync(); toast('Gleich kommt eine Probe'); } else toast('Ohne Erlaubnis geht es nicht'); }
    catch (e) { toast(e.message); }
    render(); });
  return h('div', { class: 'page' }, h('div', { class: 'row' }, iconBtn('left', 'Zurück', () => show('settings'), 'bare'), h('h1', {}, 'Mitteilungen')),
    pushCan() ? master : h('p', { class: 'muted' }, window.chadShell ? 'In der Android-App gibt es bisher nur die Mitteilung zur Pause. Chads Mitteilungen kommen über die App in Chrome.' : 'Dieser Browser kann keine Mitteilungen empfangen.'),
    on ? h('div', { class: 'pushes' }, PUSHES.map(([k, ic, t, sub]) => row(ic, t, sub, pushType(k), async () => {
      const types = Object.fromEntries(PUSHES.map(x => [x[0], pushType(x[0])])); types[k] = !types[k];
      opts.push = Object.assign({}, opts.push, { types }); store.set(LS.opts, opts); render();
      try { await pushSync(); } catch (e) { toast(e.message); } }))) : null,
    h('button', { class: 'rowbtn', 'aria-pressed': canNotify() ? 'true' : 'false', onclick: async () => {
        if (shellHas('rest')) { if (shell.perms.notify === false) { shellSend('settings.open', { what: 'notify' }); return; } opts.notify = opts.notify === false; store.set(LS.opts, opts); render(); return; }
        if (!('Notification' in window)) { toast('Mitteilungen werden hier nicht unterstützt'); return; }
        if (Notification.permission === 'denied') { toast('In den Android-Einstellungen der App erlauben'); return; }
        if (Notification.permission === 'default') { await Notification.requestPermission(); opts.notify = true; } else opts.notify = opts.notify === false;
        store.set(LS.opts, opts); render();
      } }, icon('timer'), h('span', { class: 'grow' }, 'Pausenende im Training'), h('span', { class: 'toggle' + (canNotify() ? ' on' : '') })));
}
/* Antippen einer Mitteilung: sw.js nennt das Ziel (Adresse oder Nachricht). Erst die neuen Daten holen, dann dorthin; ein laufendes
   Training bleibt offen. */
let pushGoes = 0, pushTo = null;
async function pushOpen(u) {
  if (!u || !cfg || active) return;
  pushTo = { u, at: Date.now() };
  const n = ++pushGoes, t0 = Date.now(); closeSheet(); homeOff = 0; homeDay = null; monKey = null; show('home');
  while (refreshing && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 120));
  await Promise.race([refresh(true), new Promise(r => setTimeout(r, 6000))]);
  if (n !== pushGoes || view !== 'home' || active) return;      // inzwischen selbst weitergetippt
  const [k, v] = [u.split('/')[0], u.slice(u.indexOf('/') + 1)];
  if (k === 'day') { if (todayCheckin()) openDay(today(), 'home'); else show('checkin'); }
  else if (k === 'mon' && appdata && appdata.mon && appdata.mon[v]) openMon(v, 'home');
  else if (k === 'fb') { if (/^\d{4}-\d\d-\d\d$/.test(v)) { calYM = v.slice(0, 7); calDay = v; show('calendar'); } else await openDone(v); }
  else if (k === 'week') { const wp = cockpit && cockpit.data && cockpit.data['cockpit/weekplan'], w = ((wp && wp.weeks) || []).find(x => x.id === v); if (w) { homeOff = weekOff(w.from); render(); } }
  else if (k === 'medal') setTimeout(() => { if (view === 'home' && !document.getElementById('stage')) { view = 'exercises'; openMedals(); syncHistory(); } }, 900);     // sonst feiert medalInbox
  syncHistory();
}
async function clearPush(tag) { try { const reg = await navigator.serviceWorker.ready; (await reg.getNotifications({ tag })).forEach(n => n.close()); } catch (e) { /* egal */ } }

// ---------- Start ----------
pageSwipe();
applyMotion(); if (mqReduce && mqReduce.addEventListener) mqReduce.addEventListener('change', applyMotion);
window.addEventListener('online', () => flush());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { shellHello(); flush(); refresh(false).then(nudge); keepAwake(); if (!active || !active.rest) clearNotify(); clearPush('chad-day'); if (view === 'session') render(); } else if (active && active.rest) { lastSec = null; tickRest(); } });
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !reloaded) { reloaded = true; if (pushTo && Date.now() - pushTo.at < 15000) history.replaceState(history.state, '', '#' + encodeURIComponent(pushTo.u)); location.reload(); } });      // neue Fassung direkt nach dem Antippen: das Ziel behalten
  navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (ev) => { const m = ev.data || {}; if (m.type === 'skip-rest') endRest(); else if (m.type === 'open') pushOpen(m.u); else if (m.type === 'fresh') refresh(true); });
}
if (active && active.free && !anySetDone() && Date.now() - active.startedMs > 30 * 60000) discardActive(true);
if (active && active.hold) { if (!active.hold.wait && Date.now() - active.hold.t0 > 20 * 60000) active.hold = null; else if (holdCtx()) { holdLast = null; holdTick = setInterval(tickHold, 100); } }
if (active && active.rest) { if (restLeft() > 0) { clearInterval(restTick); restTick = setInterval(tickRest, 250); } else active.rest = null; }
if (window.chadShell) { window.chadShell.onmessage = shellMessage; shellHello(); }
render();
const goTo = decodeURIComponent(location.hash.slice(1)); if (goTo) history.replaceState(history.state, '', location.pathname + location.search);
if (cfg) { if (goTo && !active) pushOpen(goTo).then(pushCheck); else refresh(!appdata || !appdata.places || (pushCan() && !appdata.push)).then(nudge).then(pushCheck); }
flush();
