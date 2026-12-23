#!/usr/bin/env python3
"""Kartendaten für die Routenansicht: OSM-Auszug -> map/

Aufruf:  python3 tools/build_basemap.py <region.osm.pbf> [Zielordner, Standard: map]

Läuft in der GitHub Action „Karte bauen“ (.github/workflows/basemap.yml); die holt die OSM-Auszüge
von Geofabrik, schneidet sie auf die Region zu und ruft dieses Skript auf. Braucht pyosmium.

Die App zeichnet daraus ihre eigene, schlichte Karte (app.js, Abschnitt „Route“): Wasser, Grün,
Straßen und Wege, dazu wenige Ortsnamen. Für Strecken in der Region ruft sie keinen Kartendienst auf.

Zwei Stufen, beide als Kacheln im üblichen Schema z/x/y (Web-Mercator):
- Zoom 10 „Region“: große Gewässer und Wälder, Straßen bis zur Kreisstraße. Für Radrunden im Überblick.
- Zoom 13 „Nah“: alles, auch Wohnstraßen und Wege. Für Läufe und zum Hineinzoomen.

Datei map/<z>/<x>/<y>.json:
    { "g": Grün, "w": Wasser, "l": Flüsse und Kanäle, "r": [Straßen je Klasse 0..4] }
Jeder Wert ist eine Zeichenkette aus Zahlen (Zickzack-Varint, je Zeichen 5 Bit plus 63, wie bei „Encoded Polyline“).
Linien: Punktzahl, dann x, y des ersten Punkts und die Schritte zu den folgenden. Flächen: Zahl der Ringe,
dann je Ring wie eine Linie (der erste Ring ist außen, weitere sind Löcher; gefüllt wird „evenodd“).
Koordinaten: 0..4096 über die Kachel, mit Rand bis -64 und 4160.
Straßenklassen: 0 Autobahn und Schnellstraße, 1 Bundes- und Landesstraße, 2 Kreis- und Nebenstraße,
3 Wohnstraße, 4 Weg (Fuß, Rad, Feld).

map/index.json nennt Stand, Grenzen und die vorhandenen Kacheln, map/places.json die Ortsnamen
als [Breite, Länge, Name, Rang] (0 Großstadt, 1 Stadt, 2 Stadtteil, 3 Dorf).

Kartendaten © OpenStreetMap-Mitwirkende, ODbL 1.0 (map/LICENSE.txt).
"""
import json
import math
import os
import shutil
import sys
from collections import defaultdict
from datetime import datetime, timezone

# Hamburg und Umgebung: Süd, West, Nord, Ost. Großzügig um die Stadt, damit auch lange Radrunden hineinpassen.
BBOX = (53.10, 9.40, 53.85, 10.85)
EXTENT, BUFFER = 4096, 64
WORLD_M = 40075016.686 * math.cos(math.radians((BBOX[0] + BBOX[2]) / 2))     # Meter je Welt-Einheit auf dieser Breite
LEVELS = {
    10: {"roads": 2, "tol": 12.0, "water": 20000.0, "green": 150000.0},
    13: {"roads": 4, "tol": 2.0, "water": 400.0, "green": 3000.0},
}
ROAD = {"motorway": 0, "motorway_link": 0, "trunk": 0, "trunk_link": 0,
        "primary": 1, "primary_link": 1, "secondary": 1, "secondary_link": 1,
        "tertiary": 2, "tertiary_link": 2, "unclassified": 2,
        "residential": 3, "living_street": 3, "pedestrian": 3, "road": 3,
        "footway": 4, "path": 4, "cycleway": 4, "track": 4, "bridleway": 4}
PLACE = {"city": 0, "town": 1, "suburb": 2, "village": 3}


def world(lon, lat):
    """Web-Mercator, beide Achsen 0..1 (y nach Süden)"""
    s = math.sin(math.radians(lat))
    return (lon + 180.0) / 360.0, 0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)


def kind_of_area(tags):
    if tags.get("natural") == "water" or tags.get("waterway") in ("riverbank", "dock") or tags.get("landuse") in ("basin", "reservoir"):
        return "w"
    if tags.get("leisure") == "park" or tags.get("landuse") in ("forest", "cemetery") or tags.get("natural") == "wood":
        return "g"
    return None


def road_class(tags):
    c = ROAD.get(tags.get("highway"))
    if c is None or tags.get("area") == "yes":
        return None
    if c == 4 and tags.get("footway") in ("sidewalk", "crossing"):      # Gehwege neben der Straße: nur Gewirr
        return None
    if c == 4 and tags.get("cycleway") == "crossing":
        return None
    return c


def simplify(pts, tol):
    """Douglas-Peucker ohne Rekursion"""
    n = len(pts)
    if n < 3:
        return pts
    keep = [False] * n
    keep[0] = keep[-1] = True
    stack = [(0, n - 1)]
    t2 = tol * tol
    while stack:
        a, b = stack.pop()
        if b - a < 2:
            continue
        ax, ay = pts[a]
        bx, by = pts[b]
        dx, dy = bx - ax, by - ay
        ln2 = dx * dx + dy * dy
        best, far = -1.0, -1
        for i in range(a + 1, b):
            px, py = pts[i]
            if ln2 == 0:
                d = (px - ax) ** 2 + (py - ay) ** 2
            else:
                t = ((px - ax) * dx + (py - ay) * dy) / ln2
                t = 0.0 if t < 0 else 1.0 if t > 1 else t
                d = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2
            if d > best:
                best, far = d, i
        if best > t2:
            keep[far] = True
            stack.append((a, far))
            stack.append((far, b))
    return [p for p, k in zip(pts, keep) if k]


def ring_area(pts):
    a = 0.0
    for i in range(len(pts)):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % len(pts)]
        a += x1 * y2 - x2 * y1
    return abs(a) / 2


def clip_line(pts, x0, y0, x1, y1):
    """Linie am Rechteck schneiden (Liang-Barsky je Abschnitt) -> Liste von Teilstücken"""
    out, cur = [], []
    for i in range(len(pts) - 1):
        ax, ay = pts[i]
        bx, by = pts[i + 1]
        dx, dy = bx - ax, by - ay
        t0, t1, ok = 0.0, 1.0, True
        for p, q in ((-dx, ax - x0), (dx, x1 - ax), (-dy, ay - y0), (dy, y1 - ay)):
            if p == 0:
                if q < 0:
                    ok = False
                    break
            else:
                r = q / p
                if p < 0:
                    if r > t1:
                        ok = False
                        break
                    if r > t0:
                        t0 = r
                else:
                    if r < t0:
                        ok = False
                        break
                    if r < t1:
                        t1 = r
        if not ok:
            if len(cur) > 1:
                out.append(cur)
            cur = []
            continue
        s = (ax + t0 * dx, ay + t0 * dy)
        e = (ax + t1 * dx, ay + t1 * dy)
        if not cur:
            cur = [s]
        elif t0 > 0:
            if len(cur) > 1:
                out.append(cur)
            cur = [s]
        cur.append(e)
        if t1 < 1:
            if len(cur) > 1:
                out.append(cur)
            cur = []
    if len(cur) > 1:
        out.append(cur)
    return out


def clip_ring(pts, x0, y0, x1, y1):
    """Ring am Rechteck schneiden (Sutherland-Hodgman)"""
    def cut(ring, inside, cross):
        res = []
        for i in range(len(ring)):
            a, b = ring[i - 1], ring[i]
            ia, ib = inside(a), inside(b)
            if ia != ib:
                res.append(cross(a, b))
            if ib:
                res.append(b)
        return res

    def at_x(x):
        return lambda a, b: (x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]))

    def at_y(y):
        return lambda a, b: (a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]), y)

    for inside, cross in ((lambda p: p[0] >= x0, at_x(x0)), (lambda p: p[0] <= x1, at_x(x1)),
                          (lambda p: p[1] >= y0, at_y(y0)), (lambda p: p[1] <= y1, at_y(y1))):
        pts = cut(pts, inside, cross)
        if len(pts) < 3:
            return []
    return pts


def enc(vals):
    out = []
    for v in vals:
        v = ~(v << 1) if v < 0 else v << 1
        while v >= 0x20:
            out.append(chr((0x20 | (v & 0x1F)) + 63))
            v >>= 5
        out.append(chr(v + 63))
    return "".join(out)


def dec(s):
    """Gegenstück zu enc (für Tests)"""
    out, i = [], 0
    while i < len(s):
        shift = res = 0
        while True:
            b = ord(s[i]) - 63
            i += 1
            res |= (b & 0x1F) << shift
            shift += 5
            if b < 0x20:
                break
        out.append(~(res >> 1) if res & 1 else res >> 1)
    return out


def quant(pts, z, tx, ty, closed):
    """Welt-Koordinaten -> ganze Zahlen in der Kachel, doppelte Punkte hintereinander entfernt"""
    n = 1 << z
    out = []
    for x, y in pts:
        q = (int(round((x * n - tx) * EXTENT)), int(round((y * n - ty) * EXTENT)))
        if not out or out[-1] != q:
            out.append(q)
    if closed and len(out) > 1 and out[0] == out[-1]:
        out.pop()
    return out


def flat(q):
    vals, px, py = [len(q)], 0, 0
    for x, y in q:
        vals += [x - px, y - py]
        px, py = x, y
    return vals


class Tiles:
    def __init__(self):
        self.data = defaultdict(lambda: {"g": [], "w": [], "l": [], "r": [[] for _ in range(5)]})

    def span(self, pts, z):
        n = 1 << z
        b = BUFFER / EXTENT
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        return (range(int(math.floor(min(xs) * n - b)), int(math.floor(max(xs) * n + b)) + 1),
                range(int(math.floor(min(ys) * n - b)), int(math.floor(max(ys) * n + b)) + 1))

    def rect(self, z, tx, ty):
        n, b = 1 << z, BUFFER / EXTENT
        return (tx - b) / n, (ty - b) / n, (tx + 1 + b) / n, (ty + 1 + b) / n

    def line(self, z, layer, pts, cls=None):
        xr, yr = self.span(pts, z)
        for tx in xr:
            for ty in yr:
                if not in_region(z, tx, ty):
                    continue
                for piece in clip_line(pts, *self.rect(z, tx, ty)):
                    q = quant(piece, z, tx, ty, False)
                    if len(q) > 1:
                        t = self.data[(z, tx, ty)]
                        (t["r"][cls] if layer == "r" else t[layer]).append(enc(flat(q)))

    def area(self, z, layer, rings):
        xr, yr = self.span(rings[0], z)
        for tx in xr:
            for ty in yr:
                if not in_region(z, tx, ty):
                    continue
                r = self.rect(z, tx, ty)
                out = []
                for i, ring in enumerate(rings):
                    c = clip_ring(ring, *r)
                    q = quant(c, z, tx, ty, True) if c else []
                    if len(q) > 2:
                        out.append(q)
                    elif i == 0:
                        break                # außen liegt nicht in der Kachel: Löcher zählen nicht
                if out:
                    vals = [len(out)]
                    for q in out:
                        vals += flat(q)
                    self.data[(z, tx, ty)][layer].append(enc(vals))


_REGION = {}


def in_region(z, tx, ty):
    """nur Kacheln, die die Region berühren"""
    if z not in _REGION:
        n = 1 << z
        x0, y1 = world(BBOX[1], BBOX[0])
        x1, y0 = world(BBOX[3], BBOX[2])
        _REGION[z] = (int(x0 * n), int(y0 * n), int(x1 * n), int(y1 * n))
    a = _REGION[z]
    return a[0] <= tx <= a[2] and a[1] <= ty <= a[3]


def build(src, dest):
    import osmium
    tiles, places = Tiles(), []
    counts = defaultdict(int)
    fp = (osmium.FileProcessor(src).with_locations().with_areas()
          .with_filter(osmium.filter.KeyFilter("highway", "waterway", "natural", "landuse", "leisure", "place")))
    for o in fp:
        tags = o.tags
        if o.is_node():
            rank = PLACE.get(tags.get("place"))
            name = tags.get("name")
            if rank is None or not name or not o.location.valid():
                continue
            if BBOX[0] <= o.location.lat <= BBOX[2] and BBOX[1] <= o.location.lon <= BBOX[3]:
                try:
                    pop = int((tags.get("population") or "0").split()[0].replace(".", ""))
                except ValueError:
                    pop = 0
                places.append((rank, -pop, name, round(o.location.lat, 4), round(o.location.lon, 4)))
        elif o.is_way():
            cls = road_class(tags)
            water = tags.get("waterway") in ("river", "canal")
            if cls is None and not water:
                continue
            pts = [world(n.lon, n.lat) for n in o.nodes if n.location.valid()]
            if len(pts) < 2:
                continue
            for z, lv in LEVELS.items():
                if cls is not None and cls > lv["roads"]:
                    continue
                s = simplify(pts, lv["tol"] / WORLD_M)
                if water:
                    tiles.line(z, "l", s)
                else:
                    tiles.line(z, "r", s, cls)
            counts["Wasserlauf" if water else "Straße " + str(cls)] += 1
        elif o.is_area():
            layer = kind_of_area(tags)
            if layer is None:
                continue
            for outer in o.outer_rings():
                ring = [world(n.lon, n.lat) for n in outer if n.location.valid()]
                if len(ring) < 4:
                    continue
                sqm = ring_area(ring) * WORLD_M * WORLD_M
                holes = [[world(n.lon, n.lat) for n in inner if n.location.valid()] for inner in o.inner_rings(outer)]
                for z, lv in LEVELS.items():
                    if sqm < lv["water" if layer == "w" else "green"]:
                        continue
                    tol = lv["tol"] / WORLD_M
                    rings = [simplify(ring[:-1] if ring[0] == ring[-1] else ring, tol)]
                    if len(rings[0]) < 3:
                        continue
                    for hole in holes:
                        if len(hole) > 3 and ring_area(hole) * WORLD_M * WORLD_M >= lv["water" if layer == "w" else "green"] / 4:
                            hs = simplify(hole[:-1] if hole[0] == hole[-1] else hole, tol)
                            if len(hs) > 2:
                                rings.append(hs)
                    tiles.area(z, layer, rings)
                counts["Wasser" if layer == "w" else "Grün"] += 1

    tmp = dest + ".neu"
    shutil.rmtree(tmp, ignore_errors=True)
    listing, total = defaultdict(list), 0
    for (z, tx, ty), t in sorted(tiles.data.items()):
        doc = {"g": "".join(t["g"]), "w": "".join(t["w"]), "l": "".join(t["l"]), "r": ["".join(x) for x in t["r"]]}
        if not (doc["g"] or doc["w"] or doc["l"] or any(doc["r"])):
            continue
        d = os.path.join(tmp, str(z), str(tx))
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, f"{ty}.json"), "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, separators=(",", ":"))
        total += os.path.getsize(os.path.join(d, f"{ty}.json"))
        listing[str(z)].append(f"{tx}/{ty}")
    places.sort()
    os.makedirs(tmp, exist_ok=True)
    with open(os.path.join(tmp, "places.json"), "w", encoding="utf-8") as f:
        json.dump([[la, lo, name, rank] for rank, _, name, la, lo in places], f, ensure_ascii=False, separators=(",", ":"))
    version = os.environ.get("BASEMAP_VERSION") or datetime.now(timezone.utc).strftime("%Y%m%d")
    with open(os.path.join(tmp, "index.json"), "w", encoding="utf-8") as f:
        json.dump({"v": version, "bbox": list(BBOX), "extent": EXTENT, "levels": sorted(LEVELS),
                   "tiles": listing, "attribution": "© OpenStreetMap"}, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(tmp, "LICENSE.txt"), "w", encoding="utf-8") as f:
        f.write("Kartendaten in diesem Ordner: © OpenStreetMap-Mitwirkende (https://www.openstreetmap.org/copyright),\n"
                "Open Data Commons Open Database License (ODbL) 1.0. Gebaut mit tools/build_basemap.py aus den Auszügen\n"
                "von Geofabrik (https://download.geofabrik.de/).\n")
    shutil.rmtree(dest, ignore_errors=True)
    os.replace(tmp, dest)
    print(f"Karte {version}: {sum(len(v) for v in listing.values())} Kacheln "
          f"({', '.join(f'Zoom {z}: {len(v)}' for z, v in sorted(listing.items()))}), "
          f"{total / 1e6:.1f} MB, {len(places)} Orte")
    print("Gelesen: " + ", ".join(f"{k} {v}" for k, v in sorted(counts.items())))
    big = sorted(((os.path.getsize(os.path.join(dest, z, t + ".json")), z + "/" + t) for z, v in listing.items() for t in v), reverse=True)[:5]
    print("Größte Kacheln: " + ", ".join(f"{name} {size // 1024} kB" for size, name in big))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    build(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "map")
