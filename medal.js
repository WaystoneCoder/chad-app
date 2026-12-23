/* Medaillen: ein Körper aus Metall und Emaille, im Fragment-Shader gezeichnet (WebGL2, keine Bibliothek).
 * Form, Muster, Farbe und Prägung kommen aus der Beschreibung (spec); die Prägung ist eine kleine Textur aus Canvas-2D.
 *   spec = { key, shape, pat, tone, color, icon: [Pfade 24×24], big, small, pip: [erreicht, alle], locked, back: [Zeilen] }
 *   shape 'round' | 'hex' | 'gear' | 'petal' · pat 'track' | 'knurl' | 'spokes' | 'rosette' | 'pulse' · tone 'steel' | 'gold' | 'copper' | 'iris'
 *   Medal.draw(canvas, spec)          stehendes Bild (Sammlung)
 *   Medal.live(canvas, spec, opts)    drehbar: ziehen, antippen wendet, Neigung des Handys bewegt das Licht
 * Ohne WebGL2 zeichnet Medal.draw eine flache Fassung; live fällt darauf zurück. */
'use strict';
const Medal = (() => {
  const SHAPES = { round: 0, hex: 1, gear: 2, petal: 3 }, PATS = { track: 0, knurl: 1, spokes: 2, rosette: 3, pulse: 4 };
  const METAL = { steel: [0.90, 0.92, 0.96], gold: [1.0, 0.64, 0.22], iris: [0.62, 0.62, 0.68], copper: [0.93, 0.56, 0.38] };
  const VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
  const FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform mat3 R; uniform int shape, pat, AA; uniform sampler2D F, B; uniform vec3 metal, enam; uniform float lock, iri, sweep, px, glow; uniform vec2 tilt;
const float H = .095, BV = .034, PI = 3.14159265;
float hexa(vec2 p, float r) { const vec3 k = vec3(-.8660254, .5, .5773503); p = abs(p); p -= 2. * min(dot(k.xy, p), 0.) * k.xy; p -= vec2(clamp(p.x, -k.z * r, k.z * r), r); return length(p) * sign(p.y); }
float sil(vec2 p) {
  if (shape == 1) return hexa(p, .80) - .115;
  float r = length(p), a = atan(p.y, p.x);
  if (shape == 2) { float t = cos(a * 22.); return (r - .945 - .034 * smoothstep(-.55, .55, t)) * .82; }
  if (shape == 3) return (r - .955 - .030 * cos(a * 12.)) * .94;
  return r - .985;
}
float map(vec3 p) { vec2 w = vec2(sil(p.xy) + BV, abs(p.z) - H + BV); return min(max(w.x, w.y), 0.) + length(max(w, 0.)) - BV; }
float tri(float x) { return abs(fract(x) - .5) * 2.; }
float pattern(vec2 p) {
  float r = length(p), a = atan(p.y, p.x);
  if (pat == 0) return .5 + .5 * smoothstep(.06, .26, r) * sin(88. * (r + .030 * sin(a * 3. + 1.2) * r + .018 * sin(a * 7. - r * 6.)));
  if (pat == 1) { vec2 q = mat2(.7071, .7071, -.7071, .7071) * p * 19.; return min(tri(q.x), tri(q.y)) * 1.5; }
  if (pat == 2) return (.5 + .5 * cos(a * 54. + 5. * r)) * smoothstep(.05, .5, r);
  if (pat == 3) return .5 + .5 * sin(46. * r + 3.2 * sin(a * 12.)) * sin(46. * r - 3.2 * sin(a * 12.));
  float w = p.x * 1.0, e = exp(-pow((abs(p.x) - .52) * 5., 2.)) ; return .5 + .5 * sin(70. * (p.y + .10 * e * sin(p.x * 26.)));
}
float box(vec3 d, vec3 c, vec2 s, float b) { vec3 r = normalize(cross(vec3(0., 1., .001), c)), u = cross(c, r); float z = dot(d, c); if (z <= 0.) return 0.; vec2 q = abs(vec2(dot(d, r), dot(d, u)) / z) - s; return (1. - smoothstep(-b, b, q.x)) * (1. - smoothstep(-b, b, q.y)); }
vec3 env(vec3 d, float b) {
  d = normalize(d + vec3(tilt, 0.));
  vec3 c = mix(vec3(.012, .014, .018), vec3(.26, .28, .31), smoothstep(-.5, .9, d.y));
  c += vec3(1.35, 1.36, 1.38) * smoothstep(.70, 1., d.z) * clamp(.55 + 1.9 * d.y - 1.3 * d.x, .08, 1.6);
  c += vec3(4.6, 4.45, 4.2) * box(d, normalize(vec3(-.55, .62, .62)), vec2(.42, .26), .05 + b);
  c += vec3(2.3, 2.5, 2.8) * box(d, normalize(vec3(.92, .12, .42)), vec2(.10, .95), .05 + b);
  c += vec3(1.2, 1.12, 1.05) * box(d, normalize(vec3(.12, -.86, .5)), vec2(.75, .10), .07 + b);
  c += vec3(4.6, 4.5, 4.3) * glow * box(d, normalize(vec3(sweep, .18, .72)), vec2(.055, 2.), .05 + b);
  return c;
}
float relief(vec2 p, bool front, out vec4 t) { vec2 q = front ? p : vec2(-p.x, p.y); vec2 uv = q * .5 + .5; t = front ? texture(F, uv) : texture(B, uv); float s = sil(p); float w = clamp((s + .148) / .118, 0., 1.); float rim = smoothstep(0., .10, w) * (.55 + 1.15 * sqrt(max(0., 1. - pow(2. * w - 1.05, 2.)))); float lip = smoothstep(-.182, -.176, s) * (1. - smoothstep(-.166, -.160, s)); return rim * 1.25 + lip * .35 + (front ? t.r : -t.r * .75); }
vec4 shade(vec2 sc) {
  vec3 ro = vec3(0., 0., 6.), rd = normalize(vec3(sc * 1.10, -5.4));
  ro = ro * R; rd = rd * R;
  float t = 4.6, m = 1e3; bool hit = false;
  for (int i = 0; i < 70; i++) { float d = map(ro + rd * t); m = min(m, d); if (d < .0008) { hit = true; break; } t += d * .92; if (t > 7.6) break; }
  if (!hit) return vec4(0., 0., 0., 1. - smoothstep(0., px * 1.4, m));
  vec3 p = ro + rd * t; vec2 e = vec2(.0025, 0.);
  vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
  bool front = p.z > 0.; float face = smoothstep(.90, .99, abs(n.z)); vec4 tx = vec4(0.), tq; float mask = 1., pt = 0., ao = 1.; vec3 np = n;
  if (face > 0.) {
    float k = .0055, h0 = relief(p.xy, front, tx), hx = relief(p.xy + vec2(k, 0.), front, tq), hy = relief(p.xy + vec2(0., k), front, tq);
    vec2 g = vec2(hx - h0, hy - h0) / k * .052; float sg = front ? 1. : -1., s = sil(p.xy), rim = max(smoothstep(-.149, -.143, s), smoothstep(-.183, -.179, s) * (1. - smoothstep(-.164, -.160, s)));
    n = normalize(mix(n, normalize(vec3(-g, sg)), face)); mask = max(rim, front ? tx.b : 1.); if (!front) mask = 1.;
    if (front) { pt = pattern(p.xy); vec2 gp = vec2(pattern(p.xy + vec2(k, 0.)) - pt, pattern(p.xy + vec2(0., k)) - pt) / k; np = normalize(vec3(-gp * (pat == 1 ? .0058 : .0075) - g * .35, 1.)); ao = 1. - .55 * tx.r * (1. - tx.b) - .45 * smoothstep(-.26, -.15, s) * (1. - rim); }
    else { float a = atan(p.y, p.x); n = normalize(n + .05 * vec3(-sin(a), cos(a), 0.) * sin(a * 180. + sin(length(p.xy) * 90.)) * (1. - rim)); ao = 1. - .82 * smoothstep(.2, .9, tx.r); }
  } else { float a = atan(p.y, p.x); if (shape == 0) n = normalize(n + .30 * vec3(-sin(a), cos(a), 0.) * sin(a * 110.) * (1. - abs(n.z))); }
  vec3 V = -rd, nw = R * n, vw = R * V, r = reflect(-vw, nw); float nv = max(dot(nw, vw), 0.), fr = pow(1. - nv, 5.);
  vec3 mt = metal; if (iri > 0.) { float ph = nv * 1.6 + p.x * .22 + p.y * .30 + n.x * .8; mt = mix(metal, .52 + .48 * cos(6.2832 * (ph + vec3(.02, .36, .66))), iri * .85); }
  vec3 cm = env(r, .03) * (mt + (1. - mt) * fr) + mt * .035;
  if (front && face > 0.) cm += mt * .20 * tx.b * (1. - .5 * lock);
  vec3 col = cm * mix(1., ao, .8);
  if (mask < 1.) {
    vec3 nq = normalize(R * np), r2 = reflect(-vw, nq), under = env(r2, .10); float df = max(dot(nq, normalize(vec3(-.45, .65, .62))), 0.);
    float vg = mix(1.12, .30, smoothstep(.0, .92, length(p.xy - vec2(-.12, .16)))); vec3 en = enam * vg * (.10 + .55 * df * df + .08 * pt) + enam * vg * under * .80; vec3 coat = env(reflect(-vw, normalize(R * normalize(vec3(p.xy * .10, 1.)))), .02) * (.035 + .5 * fr);
    col = mix(en * ao + coat, col, mask);
  }
  col *= mix(1., .50, lock); col = col * 1.12 / (1. + col * .26); col = pow(max(col, 0.), vec3(.4545));
  if (lock > 0.) { float l = dot(col, vec3(.3, .59, .11)); col = mix(col, vec3(l) * vec3(.93, .97, 1.03), .85 * lock); }
  return vec4(col, 1.);
}
void main() {
  vec4 c = vec4(0.); float n = float(AA);
  for (int i = 0; i < AA; i++) for (int j = 0; j < AA; j++) { vec4 s = shade(v + (vec2(float(i), float(j)) + .5 - n * .5) / n * px * 2.); c += vec4(s.rgb * s.a, s.a); }
  o = c / (n * n);
}`;

  // ---------- Prägung ----------
  const U = 512; let N = U;            // gezeichnet wird in 512 Einheiten, N ist die Auflösung der Textur
  const fnt = (w, px) => w + ' ' + px + 'px Inter, Roboto, system-ui, sans-serif';
  function sheet() { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, N, N); x.scale(N / U, N / U); x.fillStyle = x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineCap = x.lineJoin = 'round'; return [c, x]; }
  function fit(x, w, text, max, width) { let s = max; x.font = fnt(w, s); const m = x.measureText(text).width; if (m > width) { s = Math.floor(s * width / m); x.font = fnt(w, s); } return s; }
  function put(x, text, cy) { const m = x.measureText('0'); x.fillText(text, U / 2, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); }
  const thin = (t) => String(t).replace(/ ?([×x]) ?/g, '\u2009$1\u2009');
  function frontArt(spec) {              // zwei Ebenen: die Zahl bekommt runde Kanten, feine Teile bleiben scharf
    const [c, x] = sheet(), [d, y] = sheet(), big = thin(spec.big), n0 = String(spec.big).replace(/\s/g, '').length, k = 4.5;
    x.textBaseline = y.textBaseline = 'alphabetic';
    fit(x, 800, big, n0 <= 2 ? 204 : n0 <= 3 ? 180 : 150, 326); put(x, big, 262);
    if (spec.mini) { const [e, z] = sheet(); z.textBaseline = 'alphabetic'; fit(z, 800, big, n0 <= 2 ? 270 : n0 <= 3 ? 220 : 176, 352); put(z, big, 262); return [[e, 7]]; }
    if (spec.icon) { y.save(); y.translate(U / 2 - 12 * k, 122 - 12 * k); y.scale(k, k); y.lineWidth = 2.3; spec.icon.forEach(q => y.stroke(new Path2D(q))); y.restore(); }
    if (spec.small) { try { y.letterSpacing = '3px'; } catch (e) { /* egal */ } fit(y, 800, spec.small, 44, 236); put(y, spec.small, 376); }
    const [i, n] = spec.pip || [0, 0];
    if (n > 1 && n <= 12) for (let q = 0; q < n; q++) { const px = U / 2 + (q - (n - 1) / 2) * 27, py = 425 - Math.abs(q - (n - 1) / 2) * 0.8; y.beginPath(); y.arc(px, py, q < i ? 9.5 : 6.5, 0, 7); if (q < i) y.fill(); else { y.lineWidth = 3; y.stroke(); } }
    return [[c, 5], [d, 2]];
  }
  function backArt(spec) {
    const [c, x] = sheet(), L = (spec.back || []).filter(Boolean).map(thin), step = 60, y0 = U / 2 - (L.length - 1) * step / 2; x.textBaseline = 'alphabetic';
    L.forEach((t, i) => { const big = i === 1; fit(x, big ? 800 : 600, t, big ? 74 : 33, big ? 320 : 290); put(x, t, y0 + i * step + (i > 1 ? 10 : i < 1 ? -10 : 0)); });
    return [[c, 1]];
  }
  function blur(src, r) {               // dreimal Kasten statt Canvas-Filter: ohne Stufen (Fließkomma) und in jedem Browser gleich
    let a = src, b = new Float32Array(src.length); const w = Math.round(r); if (w < 1) return src.slice(); const n = 2 * w + 1;
    for (let k = 0; k < 6; k++) {
      const st = k % 2 ? N : 1, ln = k % 2 ? 1 : N;
      for (let q = 0; q < N; q++) { let sum = 0; const o = q * ln; for (let i = -w; i <= w; i++) sum += a[o + Math.max(0, Math.min(N - 1, i)) * st];
        for (let i = 0; i < N; i++) { b[o + i * st] = sum / n; sum += a[o + Math.min(N - 1, i + w + 1) * st] - a[o + Math.max(0, i - w) * st]; } }
      const t = a === src ? new Float32Array(src.length) : a; a = b; b = t;
    }
    return a;
  }
  function pack(layers) {              // R = weiche Höhe (gerundete Kanten), B = scharfe Maske; Zeile 0 ist unten
    const d = new Float32Array(N * N * 4);
    for (const [art, r] of layers) {
      const px = art.getContext('2d').getImageData(0, 0, N, N).data, m = new Float32Array(N * N); for (let i = 0; i < m.length; i++) m[i] = px[i * 4] / 255;
      const s = blur(m, r * N / U), e = blur(m, N / U);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, o = ((N - 1 - y) * N + x) * 4; d[o] = Math.max(d[o], s[i] * 0.72 + e[i] * 0.28); d[o + 2] = Math.max(d[o + 2], m[i]); d[o + 3] = 1; }
    }
    return d;
  }

  // ---------- Zeichnen ----------
  function make(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); if (!gl) return null;
    const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q) || 'Shader'); return q; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr) || 'Programm');
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const loc = {}, u = (n) => (n in loc ? loc[n] : (loc[n] = gl.getUniformLocation(pr, n)));
    const tex = [0, 1].map(i => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); return t; });
    gl.uniform1i(u('F'), 0); gl.uniform1i(u('B'), 1);
    let cur = null;
    function use(spec, small) {
      const ck = spec.key + (small ? '|s' : ''); if (cur === ck) return; cur = ck; N = small ? 256 : U;
      [pack(frontArt(spec)), small ? null : pack(backArt(spec))].forEach((img, i) => { if (!img) return; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, N, N, 0, gl.RGBA, gl.FLOAT, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
      N = U;
      gl.uniform1i(u('shape'), SHAPES[spec.shape] || 0); gl.uniform1i(u('pat'), PATS[spec.pat] || 0);
      gl.uniform3fv(u('metal'), METAL[spec.tone] || METAL.steel); gl.uniform1f(u('iri'), spec.tone === 'iris' && !spec.locked ? 1 : 0); gl.uniform1f(u('lock'), spec.locked ? 1 : 0);
      gl.uniform3fv(u('enam'), (spec.locked ? [22, 25, 28] : spec.color || [25, 224, 163]).map(c => Math.pow(c / 255, 2.2)));
    }
    function frame(s) {                 // s: rx, ry, rz (Bogenmaß), sweep, glow, tilt, aa
      const W = canvas.width, cy = Math.cos(s.ry), sy = Math.sin(s.ry), cx = Math.cos(s.rx), sx = Math.sin(s.rx), cz = Math.cos(s.rz || 0), sz = Math.sin(s.rz || 0);
      const Y = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], X = [1, 0, 0, 0, cx, -sx, 0, sx, cx], Z = [cz, -sz, 0, sz, cz, 0, 0, 0, 1];      // Zeilen
      const mul = (A, C) => { const O = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) O.push(A[i * 3] * C[j] + A[i * 3 + 1] * C[3 + j] + A[i * 3 + 2] * C[6 + j]); return O; };
      gl.viewport(0, 0, W, canvas.height); gl.uniformMatrix3fv(u('R'), true, mul(X, mul(Y, Z)));
      gl.uniform1f(u('px'), 1.1 / W); gl.uniform1i(u('AA'), s.aa || 1); gl.uniform1f(u('sweep'), s.sweep == null ? 9 : s.sweep); gl.uniform1f(u('glow'), s.glow || 0); gl.uniform2fv(u('tilt'), s.tilt || [0, 0]);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return { use, frame, gl };
  }
  let studio, stage;                    // ein Kontext für alle stehenden Bilder
  const memo = new Map();
  function flat(canvas, spec) {
    const x = canvas.getContext('2d'), W = canvas.width, c = spec.locked ? '#262b31' : spec.tone === 'gold' ? '#e2a93b' : spec.tone === 'copper' ? '#c98a63' : 'rgb(' + (spec.color || [25, 224, 163]).join(',') + ')';
    x.save(); x.scale(W / U, W / U); x.fillStyle = c; x.beginPath(); x.arc(U / 2, U / 2, 246, 0, 7); x.fill(); x.fillStyle = '#101417'; x.beginPath(); x.arc(U / 2, U / 2, 212, 0, 7); x.fill();
    x.globalCompositeOperation = 'lighter'; x.beginPath(); x.arc(U / 2, U / 2, 206, 0, 7); x.clip(); x.globalAlpha = spec.locked ? 0.35 : 1; frontArt(spec).forEach(l => x.drawImage(l[0], 0, 0, U, U)); x.restore();
  }
  function draw(canvas, spec, view) {
    const W = canvas.width, key = spec.key + '|' + W; let im = view ? null : memo.get(key);
    if (!im) {
      try {
        if (studio && studio.gl.isContextLost()) studio = undefined;      // nach langem Hintergrund räumt der Browser den Kontext ab
        if (studio === undefined) { stage = document.createElement('canvas'); studio = make(stage); }
        if (!studio) { flat(canvas, spec); return; }
        if (stage.width !== W) stage.width = stage.height = W;
        studio.use(spec, !view && W <= 420); studio.frame(Object.assign({ rx: 0.16, ry: -0.30, aa: 2 }, view || {}));
        im = document.createElement('canvas'); im.width = im.height = W; im.getContext('2d').drawImage(stage, 0, 0); if (!view) { memo.set(key, im); if (memo.size > 120) memo.delete(memo.keys().next().value); }
      } catch (e) { studio = null; flat(canvas, spec); return; }
    }
    const x = canvas.getContext('2d'); x.clearRect(0, 0, W, W); x.drawImage(im, 0, 0);
  }

  const ease = (t) => 1 - Math.pow(1 - t, 4), clamp = (t) => Math.max(0, Math.min(1, t));
  function live(canvas, spec, opts) {
    opts = opts || {}; let g = null; try { g = make(canvas); } catch (e) { g = null; }
    if (!g) { const c2 = canvas.cloneNode(false); canvas.replaceWith(c2); draw(c2, spec); if (opts.landed) setTimeout(opts.landed, 60); return { stop() {}, el: c2 }; }
    g.use(spec);
    let ry = 0, rx = 0, vy = 0, vx = 0, home = 0, drag = null, raf = 0, last = 0, t0 = 0, sweepAt = -9, landed = !opts.intro, dead = false, base = null; const tilt = [0, 0], want = [0, 0], still = !!opts.still, spin = opts.spin || 2.5; let slow = 16, fine = 0, W0 = canvas.width;      // slow: geglättete Bildzeit in ms
    const onTilt = (e) => { if (e.gamma == null || e.beta == null) return; if (!base) base = [e.gamma, e.beta]; base[0] += (e.gamma - base[0]) * 0.004; base[1] += (e.beta - base[1]) * 0.004; want[0] = Math.max(-0.5, Math.min(0.5, (e.gamma - base[0]) / 40)); want[1] = Math.max(-0.5, Math.min(0.5, (e.beta - base[1]) / 40)); };
    const tick = (now) => {
      if (dead) return; if (!canvas.isConnected && now - t0 > 500 && t0) { stop(); return; }
      if (!t0) t0 = last = now; const dt = Math.min(0.05, (now - last) / 1000), T = (now - t0) / 1000; last = now;
      slow += (Math.min(120, dt * 1000) - slow) * 0.08;               // erst glatt laufen, dann glatte Kanten; zu langsam: gröber rechnen
      if (T > 0.5 && slow > 34 && canvas.width > W0 * 0.6) { canvas.width = canvas.height = Math.round(canvas.width * 0.8); slow = 16; if (fine === 2) fine = -1; }
      if (landed && fine === 0 && slow < 19) fine = 2; if (fine === 2 && slow > 24) { fine = -1; slow = 16; }
      tilt[0] += (want[0] - tilt[0]) * 0.08; tilt[1] += (want[1] - tilt[1]) * 0.08;
      let sy = ry, sx = rx, scale = 1;
      if (!landed) { const q = clamp(T / 2.1), e = ease(q); sy = (1 - e) * -Math.PI * spin + 0; sx = 0.22 * (1 - e); scale = 0.55 + 0.45 * ease(clamp(T / 1.2)); if (q >= 0.72 && sweepAt < 0) { sweepAt = T; if (opts.landed) opts.landed(); } if (q >= 1) { landed = true; ry = 0; rx = 0; } }
      else if (!drag) {                 // Feder zur nächsten Seite, dazu ein ruhiges Pendeln
        const k = 26, c = 6.2; vy += (-(ry - home) * k - vy * c) * dt; vx += (-rx * k - vx * c) * dt; ry += vy * dt; rx += vx * dt;
        const w = Math.min(1, (T - 2) / 2.5) > 0 ? Math.min(1, (T - 2) / 2.5) : opts.intro ? 0 : 1; sy = ry + 0.20 * w * Math.sin(T * 0.9); sx = rx + 0.07 * w * Math.sin(T * 0.63 + 1);
      }
      const st = T - sweepAt, sw = sweepAt >= 0 && st < 1.15 ? st / 1.15 : null;
      canvas.style.transform = scale < 1 ? 'scale(' + scale.toFixed(4) + ')' : '';
      g.frame({ rx: sx - tilt[1] * 0.35, ry: sy + tilt[0] * 0.45, tilt: [tilt[0] * 0.5, -tilt[1] * 0.5], sweep: sw == null ? 9 : -1.5 + 3 * sw, glow: sw == null ? 0 : Math.sin(Math.PI * sw), aa: opts.aa || Math.max(1, fine) });
      raf = requestAnimationFrame(tick);
    };
    const pos = (e) => [e.clientX, e.clientY, e.timeStamp];
    const down = (e) => { if (!landed) return; drag = { p: pos(e), s: pos(e) }; try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* egal */ } };
    const move = (e) => { if (!drag) return; const q = pos(e), dt = Math.max(8, q[2] - drag.p[2]) / 1000, k = 3.4 / canvas.clientWidth, dx = (q[0] - drag.p[0]) * k, dy = (q[1] - drag.p[1]) * k; ry += dx; rx = Math.max(-0.9, Math.min(0.9, rx + dy)); vy = dx / dt; vx = dy / dt; drag.p = q; };
    const up = (e) => { if (!drag) return; const s = drag.s, tap = Math.hypot(e.clientX - s[0], e.clientY - s[1]) < 8 && e.timeStamp - s[2] < 350; drag = null; if (tap) { home += Math.PI; vy = 3; sweepAt = (performance.now() - t0) / 1000 + 0.25; } else { vy = Math.max(-14, Math.min(14, vy)); home = Math.round((ry + vy * 0.18) / Math.PI) * Math.PI; } };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; });
    function stop() { if (dead) return; dead = true; cancelAnimationFrame(raf); window.removeEventListener('deviceorientation', onTilt); const x = g.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    if (still) { g.frame({ rx: 0.12, ry: -0.24, aa: 2 }); if (opts.landed) setTimeout(opts.landed, 60); landed = true; canvas.addEventListener('pointerup', () => { home = home ? 0 : Math.PI; if (!dead) g.frame({ rx: 0.12, ry: home - 0.24, aa: 2 }); }); return { stop, el: canvas }; }
    window.addEventListener('deviceorientation', onTilt); raf = requestAnimationFrame(tick);
    return { stop, el: canvas };
  }
  return { draw, live };
})();
