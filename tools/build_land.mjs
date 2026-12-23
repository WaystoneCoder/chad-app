/* Umrisse für die Reisekarten (Medaillen „Hamburg → Rom“, „Hamburg → Kapstadt“): Küsten und Grenzen von Europa, Afrika und
 * dem Nahen Osten aus Natural Earth 1:50 Mio. (gemeinfrei), auf 0,02° vereinfacht. Schreibt land.json.
 * Von Hand, nur wenn ein Reiseziel außerhalb des Ausschnitts liegt (REGION anpassen):
 *   npm i world-atlas topojson-client && node tools/build_land.mjs node_modules/world-atlas/countries-50m.json land.json
 * Format: { r: [West, Süd, Ost, Nord], land: [Linie], rand: [Linie] }, Linie = „Encoded Polyline“ mit Faktor 100 (lat, lon). */
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { merge, mesh } = createRequire(process.cwd() + '/x.js')('topojson-client');
const REGION = [-28, -42, 68, 73], TOL = 0.02;
const topo = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), geo = topo.objects.countries;
const enc = (v) => { let n = v < 0 ? ~(v << 1) : v << 1, s = ''; while (n >= 32) { s += String.fromCharCode((32 | (n & 31)) + 63); n >>= 5; } return s + String.fromCharCode(n + 63); };
function line(pts) { let la = 0, lo = 0, s = ''; for (const [x, y] of pts) { const a = Math.round(y * 100), b = Math.round(x * 100); s += enc(a - la) + enc(b - lo); la = a; lo = b; } return s; }
function dp(p, tol) {                  // Douglas-Peucker
  if (p.length < 3) return p; const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1; const st = [[0, p.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = 0, k = -1; const [x1, y1] = p[a], dx = p[b][0] - x1, dy = p[b][1] - y1, l = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = l ? Math.abs((p[i][0] - x1) * dy - (p[i][1] - y1) * dx) / l : Math.hypot(p[i][0] - x1, p[i][1] - y1); if (d > m) { m = d; k = i; } }
    if (m > tol) { keep[k] = 1; st.push([a, k], [k, b]); } }
  return p.filter((_, i) => keep[i]);
}
function clip(ring, [w, s, e, n]) {    // Sutherland-Hodgman am Ausschnitt
  const cut = (pts, ins, x) => { const o = []; for (let i = 0; i < pts.length; i++) { const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], ia = ins(a), ib = ins(b); if (ia !== ib) o.push(x(a, b)); if (ib) o.push(b); } return o; };
  const vx = (v) => (a, b) => [v, a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0])], hy = (v) => (a, b) => [a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1]), v];
  let p = ring; p = cut(p, (q) => q[0] >= w, vx(w)); if (p.length) p = cut(p, (q) => q[0] <= e, vx(e)); if (p.length) p = cut(p, (q) => q[1] >= s, hy(s)); if (p.length) p = cut(p, (q) => q[1] <= n, hy(n)); return p;
}
// Inselringe über die Datumsgrenze (Fidschi) liefen sonst als Strich quer durch die Karte; die Prüfung in der Schleife lässt sie weg
const area = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
const land = [], rand = [];
for (const poly of merge(topo, geo.geometries).coordinates) for (const ring of poly) { const c = clip(ring.slice(0, -1), REGION); if (c.length < 4 || area(c) < 0.02) continue; const ys = c.map((q) => q[1]), xs = c.map((q) => q[0]); if (Math.max(...ys) - Math.min(...ys) < 2 && Math.max(...xs) - Math.min(...xs) > 60) continue; c.push(c[0]); const d = dp(c, TOL); if (d.length > 3) land.push(d); }
const inR = ([x, y]) => x >= REGION[0] && x <= REGION[2] && y >= REGION[1] && y <= REGION[3];
for (const l of mesh(topo, geo, (a, b) => a !== b).coordinates) { let cur = []; const out = () => { if (cur.length > 1) rand.push(dp(cur, TOL)); cur = []; }; for (const p of l) inR(p) ? cur.push(p) : out(); out(); }
fs.writeFileSync(process.argv[3], JSON.stringify({ r: REGION, land: land.map(line), rand: rand.map(line) }));
console.log(land.length, 'Flächen', land.reduce((a, l) => a + l.length, 0), 'Punkte ·', rand.length, 'Grenzen', rand.reduce((a, l) => a + l.length, 0), 'Punkte ·', fs.statSync(process.argv[3]).size, 'Bytes');
