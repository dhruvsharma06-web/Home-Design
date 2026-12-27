/* B4 — living room furniture from "Shade selection.pdf": three platform sofas, their lounge chairs, the drum pouf,
   plus a coffee table and a TV wall designed to match. Registers with B4Catalog; loaded after catalog.js, before build.js. */
(function () {
  const T = window.THREE, C = window.B4Catalog; if (!T || !C) return;
  const h = C.h, PI = Math.PI, DEG = PI / 180, W = { grain: 'x' }, V = { grain: 'y' }, Z = { grain: 'z' };

  /* ============================ soft shapes ============================ */
  /** closed rings of equal length → one smooth solid. c0 / c1 = centre points of the two end caps */
  function loft(rings, c0, c1) {
    const m = rings[0].length, n = rings.length, P = [], I = []; for (const r of rings) for (const p of r) P.push(p[0], p[1], p[2]);
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + ((j + 1) % m); I.push(a, b, b + m, a, b + m, a + m); }
    P.push(...c0, ...c1); const k = n * m, e = (n - 1) * m; for (let j = 0; j < m; j++) { const q = (j + 1) % m; I.push(k, q, j, k + 1, e + j, e + q); }
    return solid(P, I);
  }
  /** positions + triangles → geometry that always faces outward */
  function solid(P, I) {
    let vol = 0; for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]; vol += P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) - P[a + 1] * (P[b] * P[c + 2] - P[b + 2] * P[c]) + P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c]); }
    if (vol < 0) for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  /** round the corners of a polyline of [x, z]; R = radius or a list per corner */
  function fillet(pts, R, { n = 6, open = false } = {}) {
    const out = [], L = pts.length, u = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [x / l, y / l]; };
    pts.forEach((p, i) => { const r = Array.isArray(R) ? R[i] : R; if (!r || (open && (i === 0 || i === L - 1))) return out.push(p);
      const a = u(p, pts[(i + L - 1) % L]), b = u(p, pts[(i + 1) % L]), half = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1]))) / 2, l = r / Math.tan(half), m = u([0, 0], [a[0] + b[0], a[1] + b[1]]), c = [p[0] + (m[0] * r) / Math.sin(half), p[1] + (m[1] * r) / Math.sin(half)];
      const s = Math.atan2(p[1] + a[1] * l - c[1], p[0] + a[0] * l - c[0]); let d = Math.atan2(p[1] + b[1] * l - c[1], p[0] + b[0] * l - c[0]) - s; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI;
      for (let k = 0; k <= n; k++) out.push([c[0] + Math.cos(s + (d * k) / n) * r, c[1] + Math.sin(s + (d * k) / n) * r]); });
    return out;
  }
  /** rounded rectangle with a few extra points on the long edges, so a crowned top stays smooth */
  function rect(w, d, r, n = 5, e = 3) { const c = h.roundRect(w, d, r, n), k = n + 1, P = []; for (let q = 0; q < 4; q++) { for (let i = 0; i < k; i++) P.push(c[q * k + i]); const a = c[q * k + n], b = c[((q + 1) % 4) * k]; for (let i = 1; i <= e; i++) P.push([a[0] + ((b[0] - a[0]) * i) / (e + 1), a[1] + ((b[1] - a[1]) * i) / (e + 1)]); } return P; }
  const circle = (r, n = 56) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * PI) * r, Math.sin((i / n) * 2 * PI) * r]);

  /** upholstered block from a convex plan outline: rounded edges, slightly full sides, crowned top, piping under the top edge.
      o: r (edge radius), rb (bottom radius), crown, bulge, seam (piping radius), round (dome instead of a hip), stand (front faces +z, back at z = 0) */
  function puff(pts, hh, o = {}) {
    const r = Math.min(o.r ?? 0.045, hh / 2 - 0.002), rb = Math.min(o.rb ?? 0.025, r), cr = o.crown ?? 0.012, bl = o.bulge ?? 0.004, sm = o.seam ?? 0.0028, L = pts.length, xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, hw = Math.max(...xs) - cx, hd = Math.max(...zs) - cz;
    const N = pts.map((p, i) => { const a = pts[(i + L - 1) % L], b = pts[(i + 1) % L]; let x = b[1] - a[1], z = a[0] - b[0]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; return x * (p[0] - cx) + z * (p[1] - cz) < 0 ? [-x, -z] : [x, z]; });
    const dome = (x, z) => { const a = (x - cx) / hw, b = (z - cz) / hd; return o.round ? Math.max(0, 1 - a * a - b * b) : Math.max(0, 1 - a * a) * Math.max(0, 1 - b * b); };
    const ring = (ins, y, t = 1) => pts.map((p, i) => { const x = cx + (p[0] - N[i][0] * ins - cx) * t, z = cz + (p[1] - N[i][1] * ins - cz) * t; return [x, y + cr * dome(x, z) * Math.max(0, Math.min(1, (y - hh + r) / r)), z]; });
    const R = [0, 0.5, 1].map((k) => ring(rb * (1 - Math.sin((k * PI) / 2)), rb * (1 - Math.cos((k * PI) / 2)))), s = hh - r; R.push(ring(-bl, (rb + s) * 0.42), ring(-bl, (rb + s) * 0.62));
    if (sm) R.push(ring(0, s - sm * 2), ring(-sm, s - sm * 0.6), ring(-sm, s + sm * 0.6), ring(0.0006, s + sm * 2)); else R.push(ring(0, s));
    for (const k of [0.25, 0.5, 0.75, 1]) R.push(ring(r * (1 - Math.cos((k * PI) / 2)), s + r * Math.sin((k * PI) / 2)));
    if (cr) for (const t of [0.84, 0.62, 0.38, 0.16]) R.push(ring(r, hh, t));
    const g = loft(R, [cx, 0, cz], [cx, hh + cr, cz]); if (o.stand) { g.rotateX(PI / 2); g.translate(0, hd, 0); } return g;
  }

  /** thin round cord (piping, stems) through [x, y, z] points */
  const cord = (pts, r, o = {}) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)), !!o.closed, 'centripetal'), o.seg || pts.length * 2, r, o.sides || 5, !!o.closed);

  /** upholstered band that follows an open path [x, z]: curved backs and wrap-around ends. Ends are rounded, both faces piped */
  function band(path, t, hh, o = {}) {
    const r = o.r ?? 0.03, e = o.e ?? 0.03, D = [0]; for (let i = 1; i < path.length; i++) D.push(D[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const L = D[D.length - 1];
    const pt = (s) => { let i = 1; while (i < path.length - 1 && D[i] < s) i++; const k = (s - D[i - 1]) / (D[i] - D[i - 1]); return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k]; };
    const fr = (s) => { const p = pt(s), a = pt(Math.max(0, s - 0.004)), b = pt(Math.min(L, s + 0.004)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p, [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]]; };
    const ring = (s, q) => { const [p, n] = fr(s); return h.roundRect(t - q * 2, hh - q * 2, Math.max(0.003, r - q), 3).map(([a, y]) => [p[0] + n[0] * a, y + hh / 2, p[1] + n[1] * a]); };
    const S = [], E = [1, 0.7, 0.4, 0].map((k) => [e * (1 - Math.sin((k * PI) / 2)), e * (1 - Math.cos((k * PI) / 2))]); E.forEach(([s, q]) => S.push(ring(s, q))); const m = Math.max(4, Math.round((L - e * 2) / (o.step || 0.035))); for (let i = 1; i < m; i++) S.push(ring(e + ((L - e * 2) * i) / m, 0)); E.reverse().forEach(([s, q]) => S.push(ring(L - s, q)));
    const c = (s) => { const [p] = fr(s); return [p[0], hh / 2, p[1]]; }, out = [loft(S, c(0), c(L))], i = r * 0.29, j = e * 0.29;
    for (const sd of [-1, 1]) { const q = (s, y) => { const [p, n] = fr(s); return [p[0] + n[0] * sd * (t / 2 - i), y, p[1] + n[1] * sd * (t / 2 - i)]; }, P = [], k = Math.round(L / 0.05); for (let a = 0; a <= k; a++) P.push(q(j + ((L - 2 * j) * a) / k, hh - i)); for (const y of [0.75, 0.5, 0.25, 0]) P.push(q(L - j, i + (hh - 2 * i) * y)); for (let a = k - 1; a > 0; a--) P.push(q(j + ((L - 2 * j) * a) / k, i)); for (const y of [0, 0.25, 0.5, 0.75]) P.push(q(j, i + (hh - 2 * i) * y)); out.push(cord(P, 0.003, { closed: true, seg: P.length * 2 })); }
    return out;
  }

  /** loose pillow or pad, w × hh, t thick, standing in x/y and facing +z (flat: lying down, facing up). Corners reach out, sides pull in, cloth creases.
      o: pin, edge (half thickness left at the rim), q (fullness), lump, crease, chop, pipe, seed, stripe (→ two geometries, alternate ribs), flat */
  function pillow(w, hh, t, o = {}) {
    const st = o.stripe, sx = o.s || 14, sy = st || sx, ed = o.edge ?? 0.004, pin = o.pin ?? 0.055, q = o.q ?? 0.5, lump = o.lump ?? 0.005, cs = o.crease ?? 0.004, sd = o.seed || 1, P = [], I = [[], []];
    const u = (i, s) => Math.sin(((i / s) * 2 - 1) * PI / 2), nz = (a, b) => Math.sin(a * 3.1 + sd) * Math.cos(b * 2.7 + sd * 1.7) + 0.6 * Math.sin(a * 5.3 - b * 4.1 + sd * 2.3) + 0.4 * Math.sin(b * 7.3 + a * 2.2 + sd);
    const at = (i, j, f) => { const a = u(i, sx), b = st ? (j / sy) * 2 - 1 : u(j, sy), env = Math.pow(Math.max(0, (1 - a ** 4) * (1 - b ** 4)), q), ca = 1 - Math.abs(a), cb = 1 - Math.abs(b), k = o.chop ? Math.exp(-((a / 0.24) ** 2)) * Math.max(0, b) ** 2 : 0;
      const x = ((a * w) / 2) * (1 - pin * (1 - b * b) * a * a), y = ((b * hh) / 2) * (1 - pin * (1 - a * a) * b * b) - k * (o.chop || 0);
      const dn = o.flat && f < 0 ? 0.3 : 1; return [x, y, f * (ed + (t / 2 - ed) * dn * env * (1 - k * 0.25) + env ** 0.6 * (lump * nz(a, b * f) + cs * Math.sin(Math.atan2(cb, ca) * 9 + sd) * Math.exp(-(ca * ca + cb * cb) / 0.18) + cs * 0.55 * (Math.sin(a * 17 + sd) * b ** 6 + Math.sin(b * 15 + sd * 2) * a ** 6)) * dn + (st ? 0.0016 * env ** 0.3 * (j % 3 ? 1 : -1) : 0))]; };
    for (const f of [1, -1]) for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) P.push(...at(i, j, f));
    const id = (i, j, s) => s * (sx + 1) * (sy + 1) + j * (sx + 1) + i, face = (a, b, c, d, k) => I[k].push(a, b, c, a, c, d);
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) { const k = st && j % 3 === 2 ? 1 : 0; face(id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0), k); face(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1), k); }
    const rim = []; for (let i = 0; i < sx; i++) rim.push([i, 0]); for (let j = 0; j < sy; j++) rim.push([sx, j]); for (let i = sx; i > 0; i--) rim.push([i, sy]); for (let j = sy; j > 0; j--) rim.push([0, j]);
    const mid = P.length / 3, M = rim.length, bul = 1 + (ed * 0.5) / (w / 2); for (const [i, j] of rim) { const p = at(i, j, 1); P.push(p[0] * bul, p[1] * bul, 0); }
    rim.forEach(([i, j], a) => { const b = (a + 1) % M, [i2, j2] = rim[b]; face(id(i, j, 0), mid + a, mid + b, id(i2, j2, 0), 0); face(mid + a, id(i, j, 1), id(i2, j2, 1), mid + b, 0); });
    const g = solid(P, I[0].concat(I[1])), out = [g]; if (st) { const all = g.index.array, n = I[0].length, g2 = g.clone(); g.setIndex(Array.from(all.slice(0, n))); g2.setIndex(Array.from(all.slice(n))); out.push(g2); }
    if (o.pipe) out.push(cord(rim.map(([i, j]) => { const p = at(i, j, 1); return [p[0] * bul, p[1] * bul, 0]; }), o.pipe, { closed: true, seg: M }));
    for (const x of out) if (o.flat) { x.rotateX(-PI / 2); x.translate(0, ed + (t / 2 - ed) * 0.3, 0); } else x.translate(0, hh / 2, 0); return out;
  }

  /** place geometry: turned by `ry`, leaning back by `lean`, rolled by `roll` (radians). Leans about its own bottom edge */
  function put(geo, mat, x, y, z, o = {}) { const L = (Array.isArray(geo) ? geo : [geo]).map((g, i) => { const m = h.mesh(g, Array.isArray(mat) ? mat[i % mat.length] : mat, x, y, z, { grain: o.grain }); m.rotation.order = 'YXZ'; m.rotation.set(-(o.lean || 0), o.ry || 0, o.roll || 0); return m; }); return L; }

  /* ============================ small props ============================ */
  function book(M, x, y, z, w, d, t, ry, cover) { const g = new T.Group(); g.add(h.box(w, 0.003, d, cover, 0, 0, 0), h.box(w, 0.003, d, cover, 0, t - 0.003, 0), h.box(0.003, t, d, cover, -w / 2 + 0.0015, 0, 0), h.box(w - 0.01, t - 0.006, d - 0.012, M.ceramic, -0.002, 0.003, 0)); g.position.set(x, y, z); g.rotation.y = ry; return g; }
  /** vase with stems; `top` = total height. kind 'eu' = eucalyptus, 'bud' = white buds */
  function vase(M, x, y, z, s, top, kind) {
    const g = new T.Group(), H = 0.17 * s, leaf = (r, mat, p, rot, k) => { const q = new T.SphereGeometry(r, 7, 5); q.scale(...k); return h.mesh(q, mat, ...p, { rot }); };
    g.add(h.lathe([[0, 0], [0.032, 0], [0.047, 0.018], [0.056, 0.06], [0.052, 0.1], [0.034, 0.128], [0.021, 0.14], [0.02, 0.156], [0.027, 0.17], [0.022, 0.169], [0.015, 0.152], [0, 0.146]].map(([a, b]) => [a * s, b * s]), M.pot, 0, 0, 0, { seg: 28 }));
    const S = kind === 'eu' ? [[0.3, 0.52, 0.86], [1.5, 0.22, 1], [2.9, 0.6, 0.78], [4.2, 0.35, 0.66], [5.5, 0.42, 0.95], [3.5, 0.2, 0.9], [2.4, 0.75, 0.6]] : [[0.3, 0.5, 0.85], [1.5, 0.3, 1], [2.7, 0.6, 0.8], [3.9, 0.35, 0.95], [5.2, 0.5, 0.75]], len = top - H;
    S.forEach(([a, sp, k], i) => { const at = (t) => { const r = len * k * sp * t ** 1.5; return [Math.cos(a) * r, H - 0.02 + (len * k + 0.012) * t * (1 - 0.06 * sp * t), Math.sin(a) * r]; }; g.add(h.mesh(cord([0, 0.25, 0.5, 0.75, 1].map(at), 0.0016, { seg: 8, sides: 4 }), M.leaf, 0, 0, 0));
      const n = kind === 'eu' ? 9 : 6; for (let j = 0; j < n; j++) { const t = 0.3 + (0.7 * j) / (n - 1), p = at(t), sd = j % 2 ? 1 : -1, b = a + (sd * PI) / 2 + i, r = kind === 'eu' ? 0.0165 * (1.2 - t * 0.6) : 0.011 * s, off = j === n - 1 ? 0 : r * 1.15; g.add(leaf(r, kind === 'eu' || j < 3 ? M.leaf : M.ceramic, [p[0] + Math.cos(b) * off, p[1] + 0.004, p[2] + Math.sin(b) * off], [1.05 * sd, -b, 0.5], kind === 'eu' || j < 3 ? [1.2, 0.16, 0.85] : [0.6, 0.75, 0.6])); } });
    g.position.set(x, y, z); return g;
  }
  const dish = (r, t, mat, x, y, z) => h.lathe([[0, 0], [r * 0.9, 0], [r, t * 0.6], [r, t], [r - 0.004, t], [r * 0.88, t * 0.45], [0, t * 0.4]], mat, x, y, z, { seg: 40 });

  /* ============================ sofa 1: round end, three seats, side ledge ============================ */
  /** circle of radius R that runs into a straight platform through a concave neck of radius rf */
  function neck(cx, R, zf, rf, xr) { const k = R + rf, dz = zf + rf, dx = Math.sqrt(k * k - dz * dz), a = Math.atan2(dz, dx), P = []; for (let i = 0; i <= 56; i++) { const t = -PI / 2 - ((1.5 * PI - a) * i) / 56; P.push([cx + Math.cos(t) * R, Math.sin(t) * R]); }
    for (let i = 1; i <= 12; i++) { const t = PI + a + ((PI / 2 - a) * i) / 12; P.push([cx + dx + Math.cos(t) * rf, dz + Math.sin(t) * rf]); } P.push([xr, zf], [xr, -R]); return P; }
  C.register({ id: 'sofa-1', t: 'sofa', label: 'Round-end sofa', group: 'Sofas', order: 10, w: 3.3, d: 1.2, h: 0.72, flips: true, uses: ['wood', 'fabric', 'accent', 'accent2'], names: { fabric: 'Upholstery', accent: 'Back shell', accent2: 'Rust pillows' }, defaults: { fabric: 'oat', accent: 'sage', accent2: 'rust' },
    build({ mat, M, lite, add }) {
      const F = mat.fabric, A = mat.accent, B = mat.accent2, cx = -1.05, y0 = 0.118, sh = 0.274, ys = y0 + sh;
      add(h.slab(neck(cx, 0.47, 0.14, 0.35, 1.52), 0.064, M.dark), h.slab(neck(cx, 0.6, 0.27, 0.22, 1.65), 0.055, mat.wood, 0, 0.062, 0, { ...W, bevel: 0.005 }));
      // round seat with its wrapped back, turned a little towards the other seats
      const f = 24 * DEG, dir = [Math.sin(f), Math.cos(f)], out = (r, s) => [cx - dir[0] * r + dir[1] * s, -dir[1] * r - dir[0] * s], arc = Array.from({ length: 41 }, (_, i) => { const a = PI * 1.5 - f + (i / 40 - 0.5) * 134 * DEG; return [cx + Math.cos(a) * 0.506, Math.sin(a) * 0.506]; });
      add(...put(puff(circle(0.566), sh, { r: 0.05, crown: 0.016, round: true }), F, cx, y0, 0), ...put(band(arc, 0.1, 0.305, { r: 0.034, e: 0.034 }), A, 0, ys - 0.006, 0));
      const [bx, bz] = out(0.322, 0), [px, pz] = out(0.1, 0.05); add(...put(puff(rect(0.62, 0.315, 0.04), 0.16, { r: 0.032, rb: 0.02, crown: 0.022, stand: true }), F, bx, ys, bz, { ry: f, lean: 9 * DEG }), ...put(pillow(0.4, 0.185, 0.12, { seed: 2, pin: 0.05 }), B, px, ys + 0.006, pz, { ry: f, lean: 20 * DEG }));
      // three seats
      const x0 = -0.44, x1 = 1.312, sw = (x1 - x0) / 3; for (let i = 0; i < 3; i++) add(...put(puff(rect(sw - 0.003, 0.835, 0.05), sh, { r: 0.045, crown: 0.014 }), F, x0 + sw * (i + 0.5), y0, -0.172));
      add(...put(band(fillet([[x0 + 0.05, -0.33], [x0 + 0.05, -0.54], [x1 - 0.05, -0.54], [x1 - 0.05, -0.33]], 0.085, { open: true, n: 8 }), 0.088, 0.292, { r: 0.034, e: 0.034 }), A, 0, ys - 0.006, 0));
      const b0 = x0 + 0.093, bw = (x1 - x0 - 0.186) / 3; for (let i = 0; i < 3; i++) add(...put(puff(rect(bw - 0.003, 0.315, 0.036), 0.165, { r: 0.03, rb: 0.02, crown: 0.02, stand: true }), F, b0 + bw * (i + 0.5), ys, -0.487, { lean: 6 * DEG }));
      const pz2 = -0.232; add(...put(pillow(0.33, 0.225, 0.12, { seed: 3 }), A, b0 + bw * 0.5 + 0.02, ys + 0.004, pz2, { lean: 20 * DEG, ry: 0.05 }), ...put(pillow(0.5, 0.185, 0.12, { seed: 5, pin: 0.045 }), B, b0 + bw * 1.5, ys + 0.006, pz2, { lean: 20 * DEG, ry: -0.03 }), ...put(pillow(0.33, 0.225, 0.12, { seed: 7 }), A, b0 + bw * 2.5 - 0.01, ys + 0.004, pz2, { lean: 20 * DEG, ry: -0.05 }));
      // side ledge: a second oak slab lying on the platform with a shadow line between
      add(h.box(0.3, 0.008, 0.83, M.dark, 1.484, 0.1165, -0.165), h.rbox(0.332, 0.058, 0.87, 0.005, mat.wood, 1.484, 0.124, -0.165, W));
      if (!lite) add(vase(M, 1.46, 0.182, -0.36, 1.1, 0.535, 'eu'), book(M, 1.49, 0.182, -0.08, 0.2, 0.15, 0.022, 0.12, M.pot), book(M, 1.485, 0.204, -0.08, 0.17, 0.125, 0.018, 0.2, M.pot));
    } });

  /* ============================ sofa 2: L with chaise ============================ */
  /** throw blanket: follows a path [x, y] seen from the side, gathers over the edge and falls */
  function throwCloth(path, width, z0) {
    const nv = 22, ns = path.length, R = [], th = 0.004; for (let i = 0; i < ns; i++) { const a = path[Math.max(0, i - 1)], b = path[Math.min(ns - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], s = i / (ns - 1), wd = width(s), up = [], dn = [];
      for (let j = 0; j <= nv; j++) { const v = j / nv - 0.5, bun = Math.max(0, 1 - s * 3.2), fold = 0.013 * (1 + Math.sin(v * 25 + Math.sin(s * 5 + v * 2) * 2.2)) * (0.6 + 0.55 * s) + 0.007 * (1 + Math.sin(v * 41 + s * 11 + 1)) + bun * (0.017 * (1 + Math.sin(s * 42 + v * 7)) + 0.012 * (1 + Math.sin(v * 17 - s * 25))), skew = Math.sin(v * 8 + 1) * 0.045 + Math.sin(v * 21) * 0.012, z = z0(s) + v * wd + 0.01 * Math.sin(v * 25 + s * 7), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = (i === 0 ? -1 : i === ns - 1 ? 1 : 0) * skew;
        up.push([path[i][0] + n[0] * (fold + th) + t[0] * k, path[i][1] + n[1] * (fold + th) + t[1] * k, z]); dn.push([path[i][0] + n[0] * (fold - th) + t[0] * k, path[i][1] + n[1] * (fold - th) + t[1] * k, z]); }
      R.push(up.concat(dn.reverse())); }
    const mid = (r) => { const p = r[nv >> 1], q = r[r.length - 1 - (nv >> 1)]; return p.map((v, i) => (v + q[i]) / 2); }; return loft(R, mid(R[0]), mid(R[ns - 1]));
  }
  C.register({ id: 'sofa-2', t: 'sofa', label: 'L sofa with chaise', group: 'Sofas', order: 11, w: 2.6, d: 1.65, h: 0.72, flips: true, foot: [[-1.3, -0.825, 1.3, 0.07], [0.36, 0.07, 1.3, 0.825]], uses: ['wood', 'fabric', 'accent', 'accent2'], names: { fabric: 'Upholstery', accent: 'Pillow', accent2: 'Pillow and throw' }, defaults: { fabric: 'stone', accent: 'sage', accent2: 'linen' },
    build({ mat, M, lite, add }) {
      const F = mat.fabric, wd = mat.wood, y0 = 0.116, ys = 0.4, L = (g) => fillet([[-1.3 + g, -0.825 + g], [1.3 - g, -0.825 + g], [1.3 - g, 0.825 - g], [0.36 + g, 0.825 - g], [0.36 + g, 0.07 - g], [-1.3 + g, 0.07 - g]], 0.006, { n: 2 });
      add(h.slab(L(0.055), 0.062, wd, 0, 0, 0, W), h.slab(L(0), 0.055, wd, 0, 0.061, 0, { ...W, bevel: 0.004 }));
      // two flat seats
      add(...put(puff(rect(1.296, 0.7, 0.045), ys - y0, { r: 0.036, crown: 0.008 }), F, -0.272, y0, -0.312), ...put(puff(rect(0.872, 1.445, 0.05), ys - y0, { r: 0.036, crown: 0.008 }), F, 0.816, y0, 0.0625));
      // slim back along the wall and the short return, in an oak frame
      add(h.rbox(2.232, 0.592, 0.028, 0.003, wd, 0.184, y0, -0.811, W), h.rbox(0.028, 0.592, 0.775, 0.003, wd, 1.286, y0, -0.4375, Z));
      const bk = (w, d, x, z) => add(...put(puff(rect(w, d, 0.03, 4), 0.583, { r: 0.024, crown: 0.003, bulge: 0.002 }), F, x, y0, z)); bk(1.31, 0.138, -0.272, -0.726); bk(0.886, 0.138, 0.827, -0.726); bk(0.138, 0.602, 1.201, -0.355);
      // side ledge
      add(h.box(0.35, 0.006, 0.87, wd, -1.114, 0.115, -0.3775), h.rbox(0.372, 0.056, 0.895, 0.004, wd, -1.114, 0.121, -0.3775, Z));
      add(...put(pillow(0.4, 0.375, 0.13, { seed: 4, chop: 0.045, pin: 0.07 }), mat.accent, 0.95, ys + 0.002, -0.47, { ry: -0.62, lean: 25 * DEG }), ...put(pillow(0.4, 0.375, 0.13, { seed: 9, chop: 0.045, pin: 0.07 }), mat.accent2, 0.6, ys + 0.002, -0.5, { ry: 0.16, lean: 25 * DEG }));
      const P = fillet([[1.03, ys + 0.007], [0.374, ys + 0.001], [0.345, 0.062]], [0, 0.05, 0], { n: 8, open: true }), D = []; P.forEach((p, i) => { const q = P[i + 1]; D.push(p); if (q) { const n = Math.floor(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.03); for (let k = 1; k < n; k++) D.push([p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); } });
      add(...put(throwCloth(D, (s) => 0.21 + 0.2 * Math.max(0, 1 - s * 2.4) ** 1.3 + 0.16 * Math.max(0, s - 0.55), (s) => 0.2 + 0.2 * s + 0.025 * Math.sin(s * 7)), mat.accent2, 0, 0, 0));
      if (lite) return;
      add(vase(M, -1.17, 0.177, -0.62, 0.95, 0.42, 'bud'), book(M, -1.12, 0.177, -0.36, 0.23, 0.17, 0.026, 0.1, M.pot), book(M, -1.115, 0.203, -0.36, 0.215, 0.16, 0.022, 0.16, M.pot), dish(0.075, 0.012, M.pot, -1.1, 0.177, -0.1));
      add(h.cyl(0.03, 0.062, M.brass, -1.085, 0.183, -0.1), h.cyl(0.0255, 0.002, M.ceramic, -1.085, 0.2445, -0.1));
      const tx = -0.42, tz = -0.24; add(dish(0.15, 0.016, M.pot, tx, ys + 0.007, tz), dish(0.075, 0.01, M.ceramic, tx, ys + 0.014, tz), h.lathe([[0, 0], [0.034, 0], [0.042, 0.012], [0.043, 0.075], [0.039, 0.075], [0.038, 0.058], [0, 0.057]], M.ceramic, tx, ys + 0.018, tz), h.mesh(new T.TorusGeometry(0.022, 0.005, 8, 20), M.ceramic, tx + 0.05, ys + 0.055, tz));
    } });

  /* ============================ sofa 3: two low modules, one arm, side ledge ============================ */
  C.register({ id: 'sofa-3', t: 'sofa', label: 'Low two-part sofa', group: 'Sofas', order: 12, w: 3.0, d: 0.98, h: 0.72, flips: true, uses: ['wood', 'fabric', 'accent', 'accent2'], names: { fabric: 'Upholstery', accent: 'Loose pillows', accent2: 'Striped pillow' }, defaults: { fabric: 'linen', accent: 'ivory', accent2: 'charcoal' },
    build({ mat, M, lite, add }) {
      const F = mat.fabric, y0 = 0.113, ys = 0.392, H = 0.672;
      for (const [a, b] of [[-1.5, -0.119], [-0.107, 1.5]]) add(h.box(b - a - 0.26, 0.056, 0.76, M.dark, (a + b) / 2, 0, 0), ...put(puff(rect(b - a, 0.98, 0.03, 4, 0), 0.058, { r: 0.024, rb: 0.024, crown: 0, seam: 0, bulge: 0 }), mat.wood, (a + b) / 2, 0.055, 0, W));
      const seat = (x, w) => add(...put(puff(rect(w, 0.745, 0.075, 6), ys - y0, { r: 0.066, rb: 0.03, crown: 0.026, bulge: 0.01, seam: 0.0034 }), F, x, y0, 0.09)), block = (x, z, w, d) => add(...put(puff(rect(w, d, 0.032, 4), H - y0, { r: 0.03, crown: 0.004, bulge: 0.003, seam: 0.003 }), F, x, y0, z));
      seat(-0.704, 1.166); seat(0.442, 1.094); block(-0.704, -0.373, 1.17, 0.21); block(0.442, -0.373, 1.094, 0.21); block(-1.39, 0, 0.194, 0.955);
      add(h.box(0.47, 0.008, 0.9, M.dark, 1.242, 0.111, 0), h.rbox(0.504, 0.092, 0.972, 0.006, mat.wood, 1.246, 0.119, 0, W));
      const p = (x, z, ry, m, o) => add(...put(pillow(0.42, 0.36, 0.14, { pin: 0.04, lump: 0.007, crease: 0.006, ...o }), m, x, ys + 0.012, z, { ry, lean: 26 * DEG, roll: o.roll }));
      p(-0.93, -0.11, 0.08, mat.accent, { seed: 3 }); p(-0.57, -0.03, -0.16, [mat.accent2, F], { seed: 6, stripe: 48, s: 12, lump: 0.003, crease: 0, roll: -0.09 }); p(0.42, -0.11, -0.06, mat.accent, { seed: 8 });
      if (!lite) add(book(M, 1.2, 0.211, -0.12, 0.3, 0.21, 0.036, 0.06, M.dark), book(M, 1.25, 0.211, 0.1, 0.27, 0.19, 0.03, -0.05, M.ceramic), book(M, 1.245, 0.241, 0.1, 0.26, 0.185, 0.026, 0.03, M.ceramic));
    } });

  /* ============================ lounge chairs of models 2 and 3 ============================ */
  function chair({ mat, M, add }, o) {
    const wd = mat.wood, F = mat.fabric, yt = o.plinth + o.tray, w = 0.95, d = 0.9, pw = 0.71, px = w / 2 - pw / 2 - 0.02, py = yt + 0.002;
    add(h.slab(fillet([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], o.r, { n: 8 }), o.tray, wd, 0, o.plinth, 0, { ...Z, bevel: o.bevel }));
    const g = o.inset; add(h.rbox(w - g * 2, o.plinth, 0.02, 0.002, wd, 0, 0, d / 2 - g - 0.01, W), h.rbox(w - g * 2, o.plinth, 0.02, 0.002, wd, 0, 0, -d / 2 + g + 0.01, W), h.rbox(0.02, o.plinth, d - g * 2 - 0.043, 0.002, wd, -w / 2 + g + 0.01, 0, 0, Z), h.rbox(0.02, o.plinth, d - g * 2 - 0.043, 0.002, wd, w / 2 - g - 0.01, 0, 0, Z), h.box(w - g * 2 - 0.01, 0.004, d - g * 2 - 0.01, M.dark, 0, o.plinth - 0.006, 0));
    add(h.rbox(o.bw, 0.655 - yt, o.bt, o.br, wd, px, yt - 0.001, -d / 2 + 0.03 + o.bt / 2, V)); const zb = -d / 2 + 0.03 + o.bt;
    add(...put(pillow(pw, 0.79, 0.222, { flat: true, edge: 0.034, pin: 0.022, q: o.q, lump: o.lump, crease: 0.013, seed: o.seed, s: 20, pipe: 0.0036 }), F, px, py, d / 2 - 0.412));
    add(...put(pillow(0.64, 0.42, 0.17, { pin: 0.045, q: 0.42, seed: o.seed + 3, lump: o.lump * 0.8, crease: 0.009, chop: o.chop, s: 18, pipe: 0.004 }), F, px - 0.005, 0.372, zb + 0.09, { lean: 13 * DEG }));
    add(...put(pillow(0.5, 0.21, 0.13, { pin: 0.045, seed: o.seed + 6, lump: o.lump * 0.6, crease: 0.006, s: 16, pipe: 0.0036 }), o.lumbar ? mat.accent : F, px + o.lx, 0.39, zb + 0.215, { lean: 22 * DEG, ry: o.lry }));
  }
  C.register({ id: 'lounge-2', t: 'armchair', label: 'Platform chair, crisp tray', group: 'Lounge chairs', order: 13, w: 0.95, d: 0.9, h: 0.78, flips: true, uses: ['wood', 'fabric'], names: { fabric: 'Upholstery' }, defaults: { fabric: 'oat' },
    build(c) { chair(c, { plinth: 0.168, tray: 0.052, r: 0.012, bevel: 0.003, inset: 0.075, bt: 0.058, br: 0.003, bw: 0.7, q: 0.2, lump: 0.012, seed: 2, chop: 0.02, lx: 0.03, lry: -0.1 }); } });
  C.register({ id: 'lounge-3', t: 'armchair', label: 'Platform chair, soft tray', group: 'Lounge chairs', order: 14, w: 0.95, d: 0.9, h: 0.78, flips: true, uses: ['wood', 'fabric'], names: { fabric: 'Upholstery' }, defaults: { fabric: 'linen' },
    build(c) { chair(c, { plinth: 0.176, tray: 0.044, r: 0.05, bevel: 0.011, inset: 0.055, bt: 0.046, br: 0.008, bw: 0.68, q: 0.25, lump: 0.0085, seed: 5, chop: 0.008, lx: 0.02, lry: -0.06 }); } });

  /* ============================ pouf, coffee table, TV wall ============================ */
  C.register({ id: 'pouf-1', t: 'pouf', label: 'Drum pouf', group: 'Living pieces', order: 20, w: 0.6, d: 0.6, h: 0.38, uses: ['wood', 'fabric', 'accent'], names: { fabric: 'Side', accent: 'Top' }, defaults: { fabric: 'oat', accent: 'sage' },
    build({ mat, M, add }) {
      add(h.cyl(0.262, 0.014, M.dark), h.slab(circle(0.3, 72), 0.032, mat.wood, 0, 0.013, 0, { ...W, bevel: 0.005 }), h.cyl(0.276, 0.006, M.dark, 0, 0.044, 0));
      add(...put(puff(circle(0.286, 64), 0.21, { r: 0.008, rb: 0.012, crown: 0, bulge: 0.003, seam: 0 }), mat.fabric, 0, 0.049, 0), ...put(puff(circle(0.289, 64), 0.107, { r: 0.056, rb: 0.004, crown: 0.022, round: true, bulge: 0.001, seam: 0 }), mat.accent, 0, 0.253, 0), h.mesh(cord(circle(0.2885, 32).map(([x, z]) => [x, 0, z]), 0.0032, { closed: true, seg: 72 }), mat.accent, 0, 0.256, 0));
    } });
  C.register({ id: 'coffee-1', t: 'coffee', label: 'Marble coffee table', group: 'Living pieces', order: 21, w: 1.1, d: 0.6, h: 0.34, uses: ['wood'],
    build({ mat, M, w, d, lite, add }) {
      // top as on dining model 1: a long oval with an undercut edge; legs: two D-shaped oak columns
      const o = h.roundRect(w, d, Math.min(w, d) / 2 - 0.004, 20), H = 0.34, u = (k) => o.map(([x, z]) => { const l = Math.hypot(x, z); return [x * (1 - k / l), z * (1 - k / l)]; });
      add(h.slab(u(0), 0.02, M.marble, 0, H - 0.02, 0, { bevel: 0.004 }), ...put(loft([u(0.032), u(0.031), u(0.003), u(0.002)].map((r, i) => r.map(([x, z]) => [x, [0, 0.0005, 0.0165, 0.018][i], z])), [0, 0, 0], [0, 0.018, 0]), M.marble, 0, H - 0.036, 0));
      const lw = 0.15, ld = d * 0.62, xi = w * 0.2; for (const s of [-1, 1]) { const D = [[0, -ld / 2]]; for (let i = 0; i <= 40; i++) { const a = -PI / 2 + (PI * i) / 40; D.push([lw * 0.35 + Math.cos(a) * lw * 0.65, Math.sin(a) * (ld / 2)]); } D.push([0, ld / 2]); const P = (k) => { const c = lw / 2; return D.map(([x, z]) => [s * (xi + c + (x - c) * k), z * k]); }; add(h.slab(P(0.93), 0.012, M.dark), h.slab(P(1), H - 0.036 - 0.011, mat.wood, 0, 0.011, 0, { ...V, bevel: 0.003 })); }
      if (!lite) { const x = -w * 0.16, z = 0.02; add(dish(0.135, 0.014, mat.wood, x, H, z), h.lathe([[0, 0], [0.026, 0], [0.05, 0.01], [0.062, 0.022], [0.058, 0.022], [0.045, 0.011], [0, 0.006]], M.ceramic, x - 0.03, H + 0.006, z + 0.01), h.cyl(0.021, 0.022, M.pot, x + 0.068, H + 0.006, z - 0.03), book(M, w * 0.17, H, -0.02, 0.24, 0.17, 0.022, 0.25, M.pot)); }
    } });
  C.register({ id: 'tv-wall', t: 'tv', label: 'Oak TV wall', group: 'Living pieces', order: 22, w: 2.1, d: 0.42, h: 2.6, uses: ['wood'],
    build({ mat, M, w, d, lite, add, g }) {
      const wd = mat.wood, zb = -d / 2, H = 2.6, n = Math.max(5, Math.round(w / 0.3)), pw = w / n, zf = zb + 0.034, top = 2.44, off = { cast: false };
      add(h.box(w - 0.008, H - 0.01, 0.012, M.dark, 0, 0.005, zb + 0.006)); for (let i = 0; i < n; i++) add(h.rbox(pw - 0.005, top - 0.03, 0.022, 0.002, wd, -w / 2 + pw * (i + 0.5), 0.03, zb + 0.023, V));
      // light slot under the top rail, washing down the oak
      add(h.box(w - 0.012, 0.024, 0.006, M.glow, 0, top + 0.002, zb + 0.016, off), h.rbox(w - 0.005, H - top - 0.028, 0.034, 0.003, wd, 0, top + 0.028, zb + 0.029, W));
      // floating console: three fronts, finger gap, marble top
      const y0 = 0.26, ch = 0.215, cd = d / 2 - zf, k = w > 2.3 ? 4 : 3, fw = w / k; add(h.box(w - 0.02, ch - 0.004, cd - 0.03, M.dark, 0, y0 + 0.004, zf + (cd - 0.03) / 2), h.rbox(w, 0.018, cd - 0.008, 0.003, wd, 0, y0, zf + (cd - 0.008) / 2, W)); for (const s of [-1, 1]) add(h.rbox(0.018, ch, cd - 0.008, 0.003, wd, s * (w / 2 - 0.009), y0, zf + (cd - 0.008) / 2, Z));
      for (let i = 0; i < k; i++) { const a = i === 0 ? 0.021 : 0.002, b = i === k - 1 ? 0.021 : 0.002; add(h.rbox(fw - a - b, ch - 0.036, 0.018, 0.002, wd, -w / 2 + fw * i + a + (fw - a - b) / 2, y0 + 0.021, d / 2 - 0.018, { grain: 'x', off: [(i * fw) / 1.2, 0.3] })); }
      add(h.rbox(w + 0.004, 0.022, cd, 0.004, M.marble, 0, y0 + ch, zf + cd / 2), h.box(w - 0.24, 0.006, 0.016, M.glow, 0, y0 - 0.006, zf + 0.03, off));
      // thin black screen on a short bracket, with a soft halo behind
      const sw = Math.min(1.35, w - 0.3), sh = sw * 0.5625 + 0.008, sy = 0.86; add(h.box(sw * 0.6, sh * 0.5, 0.03, M.dark, 0, sy + sh * 0.25, zf + 0.015), h.rbox(sw, sh, 0.024, 0.004, M.dark, 0, sy, zf + 0.042), h.box(sw - 0.012, sh - 0.016, 0.002, M.carGlass, 0, sy + 0.01, zf + 0.0545, off));
      if (!lite) add(vase(M, -w / 2 + 0.17, y0 + ch + 0.022, 0.03, 0.95, 0.4, 'eu'), book(M, w / 2 - 0.24, y0 + ch + 0.022, 0.02, 0.25, 0.18, 0.028, 0.08, M.pot), book(M, w / 2 - 0.235, y0 + ch + 0.05, 0.02, 0.22, 0.16, 0.02, -0.06, M.ceramic));
      g.userData.light = { y: 2.35, z: d / 2 + 0.35, color: '#FFD6A0', i: 0.5 };   // soft wash from the light slot
    } });
})();
