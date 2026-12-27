/* B4 — the bedroom set from the PDF: two cantilevered oak beds with draped linen, the sliding wardrobes and the Spanish Beige headboard wall.
   Registers bed-nw, bed-sw, wardrobe-nw, wardrobe-sw, marblewall-sw. Needs finishes.js + catalog.js. */
(function () {
  const T = window.THREE, AD = window.ADDONS || {}, C = window.B4Catalog, F = window.B4F; if (!T || !C || !F) return;
  const h = C.h, PI = Math.PI, U = AD.BufferGeometryUtils || {};
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

  /* ============================ module materials (cached) ============================ */
  const once = (fn) => { let v; return () => v || (v = fn()); };
  const canvas = (w, hh, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  /* small things (books, pots, clock, sheet, shadow joints) share one material: each part points at a swatch of this palette */
  const SW = { sheet: '#E4DCD0', page: '#EDE6D8', cream: '#D9CDBC', clay: '#A08C78', taupe: '#8B7D70', ink: '#2B2A29', joint: '#1B1918', shelf: '#2C2A29', white: '#EEEAE3', leafA: '#4F7440', leafB: '#6C8F50', leafC: '#3C5E35', stem: '#7C8A56', brass: '#A9834A', book: '#C4B6A4', slate: '#5E5B57' }, SK = Object.keys(SW);
  const props = once(() => new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide, map: canvas(256, 256, (c) => SK.forEach((k, i) => { c.fillStyle = SW[k]; c.fillRect((i % 4) * 64, (i >> 2) * 64, 64, 64); })) }));
  const tint = (m, key) => { const i = SK.indexOf(key), u = ((i % 4) + 0.5) / 4, v = 1 - ((i >> 2) + 0.5) / 4, a = m.geometry.attributes.uv; for (let k = 0; k < a.count; k++) a.setXY(k, u, v); return m; };
  const blackGlass = once(() => new T.MeshPhysicalMaterial({ color: '#1F2122', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }));
  const amber = once(() => new T.MeshPhysicalMaterial({ color: '#E9BE84', transparent: true, opacity: 0.24, roughness: 0.05, depthWrite: false, emissive: '#FFB765', emissiveIntensity: 0.12 }));
  /* warm light falling off from a cove, and the soft shade inside a deep niche */
  const fade = (rgb, stops) => canvas(64, 4, (c, w, k) => { const g = c.createLinearGradient(0, 0, w, 0); stops.forEach(([p, a]) => g.addColorStop(p, `rgba(${rgb},${a})`)); c.fillStyle = g; c.fillRect(0, 0, w, k); });
  const wash = once(() => new T.MeshBasicMaterial({ map: fade('255,206,138', [[0, 0.95], [0.12, 0.7], [0.4, 0.28], [0.75, 0.06], [1, 0]]), transparent: true, depthWrite: false }));
  const gloom = once(() => new T.MeshBasicMaterial({ map: fade('24,18,14', [[0, 0.72], [0.35, 0.5], [1, 0.4]]), transparent: true, depthWrite: false }));

  /* ---------------- the two checked throws: one 1.3 m tile each, mirrored about the middle of the bed ---------------- */
  const TILE = 1.3;
  function cloth(cols, rows, tone) { const N = 1024, px = N / TILE;
    const map = canvas(N, N, (c) => { const at = (list) => { const o = new Uint8Array(N); list.forEach(([a, w]) => { for (let i = Math.round(a * px); i < Math.min(N, (a + w) * px); i++) o[i] = 1; }); return o; }, X = at(cols), Y = at(rows), P = tone.map((q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16))), im = c.createImageData(N, N);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const p = P[X[x] * 2 + Y[y]], tw = ((x + y) % 4 < 2 ? 1.035 : 0.955) * (0.96 + 0.08 * h.hash(x, y, 3)), k = (y * N + x) * 4; for (let i = 0; i < 3; i++) im.data[k + i] = p[i] * tw; im.data[k + 3] = 255; }
      c.putImageData(im, 0, 0); });
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping; const m = new T.MeshStandardMaterial({ map, roughness: 1, side: T.DoubleSide }); F.setMap(m, 'normalMap', 'fabric_n.jpg', false, 4); m.normalScale.set(0.6, 0.6); return m; }
  /** cream wool with olive bars, almost black where the cross bands run (north-west bed) */
  const checkNW = once(() => cloth([[0.095, 0.11], [0.32, 0.12], [0.475, 0.06], [0.585, 0.085], [0.69, 0.04], [0.8, 0.045], [0.885, 0.04], [0.97, 0.09], [1.1, 0.05], [1.2, 0.06]], [[0.12, 0.022], [0.46, 0.05], [0.53, 0.014], [0.86, 0.05], [1.1, 0.05]], ['#CBBCA8', '#A3998A', '#4F4B3A', '#322F28']));
  /** brown and cream buffalo check, 9 cm squares (south-west bed) */
  const checkSW = once(() => cloth([[0.045, 0.09], [0.205, 0.09], [0.36, 0.045], [0.45, 0.09], [0.61, 0.09], [0.76, 0.045], [0.85, 0.09], [1.01, 0.09], [1.17, 0.09]], [[0, 0.09], [0.18, 0.09], [0.36, 0.09], [0.54, 0.09], [0.72, 0.09], [0.9, 0.09], [1.08, 0.09]], ['#CBBCA9', '#938473', '#897A69', '#453A31']));

  /* ============================ helpers ============================ */
  /** wood UVs per face: `top` = grain axis of the horizontal faces, edges run lengthwise ('h') or upright ('v'); pick(cx, cy) may override */
  function grain(m, top = 'x', side = 'h', pick) { const g = m.geometry, p = g.attributes.position, uv = g.attributes.uv, t = (m.material.userData || {}).tile || 1, o = h.hash(m.position.x + 1, m.position.y, m.position.z), A = new T.Vector3(), B = new T.Vector3(), D = new T.Vector3();
    for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); D.fromBufferAttribute(p, i + 2).sub(A); B.cross(D); const ax = Math.abs(B.x), ay = Math.abs(B.y), az = Math.abs(B.z), s = pick ? pick(p.getX(i) + p.getX(i + 1) + p.getX(i + 2), p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) : side;
      const [u, v] = ay > ax && ay > az ? (top === 'x' ? ['getX', 'getZ'] : ['getZ', 'getX']) : ax > az ? (s === 'h' ? ['getZ', 'getY'] : ['getY', 'getZ']) : s === 'h' ? ['getX', 'getY'] : ['getY', 'getX'];
      for (let k = i; k < i + 3; k++) uv.setXY(k, p[u](k) / t + o, p[v](k) / t + o * 7.3); } return m; }
  const smooth = (m, a = 0.7) => { if (U.toCreasedNormals) m.geometry = U.toCreasedNormals(m.geometry, a); return m; };
  /** outline [x, y] of a rectangle with its own radius per corner, order: top right, top left, bottom left, bottom right */
  const rr = (x1, y1, x2, y2, r, n = 7) => { const P = []; [[x2, y2, 0], [x1, y2, 1], [x1, y1, 2], [x2, y1, 3]].forEach(([x, y, q]) => { const k = Array.isArray(r) ? r[q] : r, sx = q === 0 || q === 3 ? -1 : 1, sy = q < 2 ? -1 : 1; for (let i = 0; i <= (k > 0.004 ? n : 0); i++) { const a = (q + i / n) * PI / 2; P.push(k > 0.004 ? [x + sx * k + Math.cos(a) * k, y + sy * k + Math.sin(a) * k] : [x, y]); } }); return P; };
  /** upholstered panel with a properly rounded, padded edge */
  function pad(pts, t, b, mat, x, y, z) { const g = new T.ExtrudeGeometry(h.shape(pts), { depth: t - b, bevelEnabled: true, bevelThickness: b, bevelSize: b * 0.8, bevelOffset: -b * 0.8, bevelSegments: 5, curveSegments: 6 }); return smooth(h.mesh(g, mat, x, y, z), 1.1); }
  /** four-sided plinth that narrows towards the floor. [half width, z back, z front] at the top and at the bottom */
  function plinth(mat, hh, [a, b, c], [a2, b2, c2]) { const g = new T.BoxGeometry(2, hh, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0, s = p.getX(i) > 0 ? 1 : -1, f = p.getZ(i) > 0; p.setXYZ(i, s * (up ? a : a2), up ? hh : 0, f ? (up ? c : c2) : up ? b : b2); } g.computeVertexNormals(); return grain(h.mesh(g, mat, 0, 0, 0), 'x', 'h'); }
  /** indexed grid from fn(u, v) → [x, y, z, U, V]; outward side is v × u */
  function grid(nu, nv, fn, mat, cast = true) { const P = [], V = [], I = [], w = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = fn(i / nu, j / nv); P.push(q[0], q[1], q[2]); V.push(q[3], q[4]); if (i < nu && j < nv) { const a = j * w + i; I.push(a, a + w, a + 1, a + w, a + w + 1, a + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(V, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; return m; }

  /* ---------------- noise for folds ---------------- */
  const rnd = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, s = 0) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (rnd(i, j, s) * (1 - u) + rnd(i + 1, j, s) * u) * (1 - v) * 2 + (rnd(i, j + 1, s) * (1 - u) + rnd(i + 1, j + 1, s) * u) * v * 2 - 1; };
  /** long soft creases: noise squeezed across the direction `a`, sharpened into ridges */
  const crease = (x, y, a, across, along, s) => { const c = Math.cos(a), d = Math.sin(a), p = c * x + d * y + 0.05 * noise(x * 3, y * 3, s + 9), q = -d * x + c * y, n = noise(p * across, q * along, s), r = 1.05 - Math.sqrt(n * n + 0.0055); return r * r * r; };

  /* ============================ bed linen ============================
     The cover is one sheet over a rounded mattress. s = distance across the bed, z = distance towards the foot; past the edge the cloth bends over
     radius R and hangs to `hem`. Everything that lies on it (turned-down top, throw) uses the same surface with extra lift. */
  function linen(o) { const { a, zf, y, hem } = o, R = o.R || 0.085, arc = R * PI / 2, hang = y - R - hem, S = a - R + arc + hang, seed = o.seed || 1;
    const edge = (s, z) => { const es = Math.max(0, Math.abs(s) - (a - R)), et = Math.max(0, z - (zf - R)), m = Math.max(es, et); return { es, et, e: m ? m * Math.pow(Math.pow(es / m, 8) + Math.pow(et / m, 8), 1 / 8) : 0, q: Math.hypot(es, et) || 1 }; };
    /** slow swells and the hanging waves: shared by every layer */
    const body = (s, z, E) => { const k = E.es / E.q, f = E.et / E.q, dn = sm(arc * 0.5, arc + hang, E.e), wob = noise(z * 4, 1.3 + Math.sign(s), seed + 4);
      let L = 0.012 * noise(s * 2.6, z * 2.4, seed) + 0.007 * noise(s * 6, z * 5, seed + 1) + 0.012 * Math.sin(PI * clamp(E.e / (arc + hang)));
      L += k * k * dn * (0.017 * Math.sin(z * 31 + wob * 2.6 + (s > 0 ? 1.1 : 0)) + 0.006); L += f * f * dn * 0.006 * Math.sin(s * 17 + 2 * noise(s * 3, 5, seed)); if (k > 0.05 && f > 0.05) L += dn * 0.016 * Math.sin(Math.atan2(E.et, E.es) * 9) * Math.min(1, k * f * 4);
      return L - 0.014 * sm(arc + hang - 0.045, arc + hang, E.e) * f; };
    const fine = (s, z, sd = 0) => { const m = sm(-0.5, 0.5, noise(s * 1.7, z * 1.7, seed + 20 + sd)), t = Math.sign(s) * sm(0, 0.5, Math.abs(s)); return 0.02 * m * crease(s, z, -0.85 * t, 9, 1.7, seed + 11 + sd) + 0.019 * (1 - m) * crease(s, z, 1.35 - 0.55 * t, 8.5, 1.6, seed + 14 + sd) + 0.01 * crease(s, z, 0.3 - 1.1 * t, 15, 3, seed + 17 + sd); };
    const at = (s, z, L) => { const E = edge(s, z), th = Math.min(E.e / R, PI / 2), r = R + L, sn = Math.sin(th); return [clamp(s, -(a - R), a - R) + r * sn * (E.es / E.q) * Math.sign(s), y - R + r * Math.cos(th) - Math.max(0, E.e - arc), Math.min(z, zf - R) + r * sn * (E.et / E.q)]; };
    return { S, zEnd: zf - R + arc + hang, arc, hang, at, edge, body, fine }; }

  /** the duvet from z0 (near the pillows) over the foot, with its top turned back by `band` */
  function duvet(add, L, mat, z0, band, lite) { const t = (mat.userData.tile || 0.35), nu = lite ? 44 : 112, nv = lite ? 26 : 74, u2 = (u) => (u * 2 - 1) * L.S;
    add(grid(nu, nv, (u, v) => { const s = u2(u), z = z0 + (L.zEnd - z0) * v, E = L.edge(s, z); return [...L.at(s, z, L.body(s, z, E) + L.fine(s, z)), s / t, z / t]; }, mat));
    const r = 0.017, len = PI * r + band; add(grid(nu, lite ? 6 : 18, (u, v) => { const s = u2(u) * 1.003, q = Math.pow(v, 0.85) * len, bow = 0.018 * noise(s * 2.2, 3, 5) + 0.01 * noise(s * 5, 4, 6), loop = q < PI * r, k = q / r, end = sm(len - 0.045, len, q), z = z0 + 0.02 + bow + (loop ? -Math.sin(k) * r * 1.4 : q - PI * r), lift = loop ? r - Math.cos(k) * r - 0.035 * (1 - sm(0, 1.1, k)) : 2 * r * Math.sqrt(1 - end * 0.96), E = L.edge(s, z), own = loop ? 0.4 : 1 - end; return [...L.at(s, z, L.body(s, z, E) + lift + L.fine(s, z) * (1 - own) + L.fine(s, z + 7, 3) * own * 0.7 + 0.004), s / t, q / t]; }, mat)); }

  /** a folded wool throw across the bed: two rolled layers at the front edge, ends hanging down with a fringe */
  function throwOver(add, L, mat, zc, wid, reach, skew, lite) { const w = wid / 2, path = [[-w + 0.014, 0], [-w, 0.008], [-w + 0.012, 0.02], [-w + 0.05, 0.023], [0, 0.023], [w - 0.06, 0.024], [w - 0.026, 0.0235], [w - 0.012, 0.017], [w - 0.02, 0.0105], [w - 0.006, 0.01], [w + 0.004, 0.003], [w - 0.006, -0.006]];
    const D = [0]; for (let i = 1; i < path.length; i++) D.push(D[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); const len = D[D.length - 1], S = L.S - L.hang + reach, nu = lite ? 40 : 100;
    const rows = []; path.forEach((p, i) => { rows.push([p[0], p[1], D[i]]); const n = path[i + 1]; if (n && !lite) { const k = Math.ceil((D[i + 1] - D[i]) / 0.055); for (let q = 1; q < k; q++) rows.push([p[0] + (n[0] - p[0]) * q / k, p[1] + (n[1] - p[1]) * q / k, D[i] + (D[i + 1] - D[i]) * q / k]); } });
    const pos = (s, r) => { const z = zc + r[0] * (1 + 0.05 * noise(s * 2, 2, 8)) + skew * s + 0.014 * noise(s * 2.4, 1, 7), E = L.edge(s, z); return [L.at(s, z, L.body(s, z, E) + 0.012 + r[1] * 1.15 + 0.007 * noise(s * 5, r[2] * 5, 21) + 0.011 * crease(s, r[2], 0.12, 5, 1.6, 23) * clamp(r[1] / 0.02)), s / TILE, r[2] / TILE]; };
    add(grid(nu, rows.length - 1, (u, v) => { const [p, a, b] = pos((u * 2 - 1) * S, rows[Math.round(v * (rows.length - 1))]); return [...p, a, b]; }, mat)); if (lite) return;
    for (const e of [-1, 1]) for (let i = 0; i < 30; i++) { const f = (i + 0.5) / 30, [p, a, b] = pos(e * S, [-w + 0.012 + f * (wid - 0.036), 0.0215, 0.03 + f * wid]), l = 0.05 + 0.02 * rnd(i, 1, e + 3), g = new T.CylinderGeometry(0.0028, 0.0045, l, 4, 1, true); g.translate(0, -l / 2, 0); const m = new T.Mesh(g, mat), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, a, b); m.position.set(p[0], p[1] + 0.006, p[2]); m.rotation.set(0.35 * (rnd(i, 2, e + 3) - 0.5), 0, e * (0.1 + 0.25 * rnd(i, 3, e + 3))); m.castShadow = false; add(m); } }

  /** bed pillow in the x/y plane facing +z, filled and creased; (x, y, z) is its centre */
  function pillow(w, hh, t, mat, x, y, z, rot, seed = 1, lite) { const k = mat.userData.tile || 0.35, g = new T.Group(), nx = lite ? 8 : 18, ny = lite ? 6 : 12;
    for (const f of [1, -1]) g.add(grid(nx, ny, (u, v) => { const a = u * 2 - 1, b = 1 - v * 2, e = Math.pow(Math.max(0, 1 - Math.abs(a) ** 3), 0.62) * Math.pow(Math.max(0, 1 - Math.abs(b) ** 3), 0.62), pin = 1 - 0.075 * Math.pow(Math.max(Math.abs(a), Math.abs(b)), 5) * (1 - a * a * b * b), rim = Math.max(Math.abs(a), Math.abs(b)); const cr = e > 0.02 ? 0.008 * crease(a * w / 2, b * hh / 2, Math.atan2(b * hh, a * w) + PI / 2, 14, 3, seed) * sm(0.2, 0.8, rim) * sm(1, 0.86, rim) + 0.006 * noise(a * 3, b * 3, seed + 2) * e : 0;
      return [f * a * pin * w / 2, b * pin * hh / 2, f * (e * t / 2 * (0.92 + 0.12 * noise(a * 1.5, b * 1.5, seed + 5)) + cr), a * w / 2 / k, b * hh / 2 / k]; }, mat));
    g.position.set(x, y, z); g.rotation.set(...rot); return g; }

  /* ============================ small props ============================ */
  const P = (m, key) => tint(m, key);
  function book(add, x, y, z, w, t, d, key, ry = 0) { const m = props(), o = { rot: [0, ry, 0] }; add(P(h.box(w, 0.003, d, m, x, y, z, o), key), P(h.box(w, 0.003, d, m, x, y + t - 0.003, z, o), key), P(h.box(w - 0.01, t - 0.006, d - 0.01, m, x, y + 0.003, z, o), 'page')); const s = P(h.box(w, t, 0.004, m, 0, 0, d / 2 - 0.002), key), g = new T.Group(); g.add(s); g.position.set(x, y, z); g.rotation.y = ry; add(g); }
  /** upright book, spine to the front, leaning by `lean` */
  function spine(add, x, y, z, t, hh, d, key, lean = 0) { const g = new T.Group(), m = props(); g.add(P(h.box(t, hh, d, m, 0, 0, 0), key), P(h.box(t * 0.55, hh * 0.12, 0.001, m, 0, hh * 0.72, d / 2 + 0.0006, { cast: false }), 'taupe')); g.position.set(x, y, z); g.rotation.z = lean; add(g); }
  function openBook(add, x, y, z) { const m = props(), g = new T.Group(); g.add(P(h.box(0.25, 0.004, 0.165, m, 0, 0, 0), 'taupe')); for (const s of [-1, 1]) g.add(P(grid(8, 1, (u, v) => { const k = s > 0 ? u : 1 - u; return [s * k * 0.12, 0.006 + 0.026 * Math.sin(PI * Math.min(1, k * 0.86 + 0.14)) * (1 - 0.35 * k), (v - 0.5) * 0.155, 0, 0]; }, m), 'page')); g.position.set(x, y, z); g.rotation.set(0.12, 0.25, 0); add(g); }
  const mug = (add, x, y, z, r, hh, key) => add(P(h.lathe([[0.001, 0], [r * 0.8, 0], [r, hh * 0.18], [r, hh], [r * 0.86, hh], [r * 0.84, hh * 0.2], [0.001, hh * 0.16]], props(), x, y, z, { seg: 20 }), key));
  function clock(add, x, y, z) { const m = props(), g = new T.Group(), R = [PI / 2, 0, 0]; g.add(P(h.cyl(0.046, 0.034, m, 0, 0.055 - 0.017, 0, { seg: 24, rot: R }), 'ink'), P(h.cyl(0.039, 0.003, m, 0, 0.055, 0.018, { seg: 24, rot: R, cast: false }), 'white'), P(h.box(0.003, 0.024, 0.002, m, 0, 0.055, 0.021, { cast: false }), 'ink'), P(h.box(0.018, 0.003, 0.002, m, 0.008, 0.054, 0.021, { cast: false }), 'ink')); for (const s of [-1, 1]) g.add(P(h.sphere(0.018, m, s * 0.027, 0.105, 0, { seg: 12, scale: [1, 0.7, 1], rot: [0, 0, -s * 0.5] }), 'ink'), P(h.cyl(0.0035, 0.018, m, s * 0.026, 0, 0, { seg: 6 }), 'ink')); g.position.set(x, y, z); add(g); }
  /** round pot with a bushy plant: folded leaves on short stems */
  function plant(add, x, y, z, k = 1) { const m = props(); add(P(h.lathe([[0.001, 0], [0.038, 0], [0.056, 0.03], [0.06, 0.06], [0.054, 0.095], [0.048, 0.1], [0.046, 0.088], [0.001, 0.086]].map((q) => q.map((e) => e * k)), m, x, y, z, { seg: 24 }), 'white'));
    for (let i = 0; i < 34; i++) { const az = i * 2.4, r = rnd(i, 1, 2), el = 0.25 + 1.15 * rnd(i, 4, 2), len = (0.05 + 0.03 * r) * k, st = (0.045 + 0.075 * r) * k, g = new T.Group(), q = grid(2, 4, (u, v) => { const wd = 0.5 * Math.sin(PI * Math.pow(v, 0.75)) * len * 0.8, c = u * 2 - 1; return [c * wd, st * 0 + 0.012 * Math.abs(c) - 0.35 * len * v * v, v * len, 0, 0]; }, m); P(q, ['leafA', 'leafB', 'leafC'][i % 3]); const dir = new T.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(st); q.rotation.x = -el * 0.45; g.add(q); g.position.set(x + dir.x, y + 0.088 * k + dir.y, z + dir.z); g.rotation.y = az; add(g); if (i % 6 === 0) add(P(h.tube([[x, y + 0.085 * k, z], [x + dir.x * 0.4, y + 0.088 * k + dir.y * 0.7, z + dir.z * 0.4], [x + dir.x, y + 0.088 * k + dir.y, z + dir.z]], 0.0016, m, { seg: 4 }), 'stem')); } }

  /** a flat strip whose U runs from the lit edge (0) outwards (1): corners [x,y,z] lit A, lit B, far B, far A */
  function strip(mat, a, b, c, d) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([a, c, b, a, d, c].flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1], 2)); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = false; return m; }

  /* ============================ north-west bed ============================ */
  /** the bed linen really is linen: same colour choice, the coarser weave */
  const weave = (c, k) => c.fabric(c.f[k] || c.def.defaults[k], 'linen');
  function bedNW(c) { const { add, addCeil, mat, M, lite } = c, w = c.w, d = c.d, W = mat.wood, X = w / 2, zb = -d / 2, zf = d / 2, UD = 0.22, zu = zb + UD, bx = 0.98, top = 0.9, H = 2.895, pz = zb + 0.19, pr = props(), A = weave(c, 'accent');
    // platform, plinth, mattress
    const pt = 0.195, len = zf - zu; add(grain(smooth(h.slab(rr(-bx, -len / 2, bx, len / 2, [0, 0, 0.055, 0.055]).map(([x, z]) => [x, -z]), 0.065, W, 0, pt - 0.065, zu + len / 2, { bevel: 0.009 })), 'x', 'h'));
    add(plinth(W, 0.131, [0.71, zu, zf - 0.27], [0.64, zu, zf - 0.33])); const mz = zb + 0.25, mf = zf - 0.05; add(P(h.rbox(1.84, 0.25, mf - mz, 0.05, pr, 0, pt, (mz + mf) / 2), 'sheet'));
    // linen
    const L = linen({ a: 0.945, zf: zf - 0.035, y: 0.468, hem: pt + 0.004, seed: 1 }), z0 = mz + 0.42; duvet(add, L, A, z0, 0.27, lite); throwOver(add, L, checkNW(), zf - 0.47, 0.5, L.hang - 0.075, 0.02, lite);
    const my = pt + 0.25; add(pillow(0.62, 0.4, 0.15, A, -0.45, my + 0.076, mz + 0.2, [-1.27, 0.08, 0.02], 1, lite), pillow(0.62, 0.4, 0.15, A, 0.45, my + 0.076, mz + 0.2, [-1.27, -0.08, -0.02], 2, lite)); if (!lite) add(pillow(0.44, 0.3, 0.13, A, -0.29, my + 0.082, mz + 0.34, [-1.24, 0.05, 0.03], 3), pillow(0.44, 0.3, 0.13, A, 0.33, my + 0.082, mz + 0.34, [-1.24, -0.1, -0.03], 4), pillow(0.3, 0.3, 0.12, A, 0.02, my + 0.112, mz + 0.36, [-1.05, 0, 0.5], 5));
    // headboard cushions
    const cw = bx - 0.008; for (const s of [-1, 1]) add(pad(rr(-cw / 2, 0, cw / 2, 0.595, 0.04), 0.085, 0.028, mat.fabric, s * (cw / 2 + 0.004), 0.25, zb + 0.162));
    // shelf unit: one long top board, a niche on each side
    add(h.rbox(w, 0.045, UD + 0.004, 0.003, W, 0, top - 0.045, zb + UD / 2 + 0.002), h.box(bx * 2 + 0.02, top - 0.045, 0.16, W, 0, 0, zb + 0.08));
    for (const s of [-1, 1]) { const x = s * (X + bx) / 2, nw = X - bx; add(h.box(0.022, top - 0.045, UD, W, s * (X - 0.011), 0, zb + UD / 2, { grain: 'y' }), h.box(0.022, top - 0.045, UD, W, s * (bx + 0.011), 0, zb + UD / 2, { grain: 'y' }), h.box(nw - 0.044, 0.08, UD - 0.006, W, x, 0, zb + UD / 2 - 0.003), h.box(nw - 0.04, top - 0.13, 0.014, W, x, 0.08, zb + 0.007, { grain: 'y' }));
      add(strip(gloom(), [x - nw / 2 + 0.022, top - 0.046, zb + 0.0155], [x + nw / 2 - 0.022, top - 0.046, zb + 0.0155], [x + nw / 2 - 0.022, 0.08, zb + 0.0155], [x - nw / 2 + 0.022, 0.08, zb + 0.0155]), P(h.box(nw - 0.042, 0.018, UD - 0.03, pr, x, 0.465, zb + UD / 2 - 0.008), 'shelf')); }
    // the oak panel that hides the column, up to the ceiling
    const n = 3, gap = 0.005, pw = (bx * 2 - gap * (n - 1)) / n; add(P(h.box(bx * 2 - 0.02, H - top, 0.16, pr, 0, top, zb + 0.085, { cast: false }), 'joint')); for (let i = 0; i < n; i++) add(h.box(pw, H - top, pz - zb, W, -bx + pw / 2 + i * (pw + gap), top, (zb + pz) / 2, { grain: 'y' }));
    // …and over the bed as a floating canopy with a cove light on three sides
    const zc = zf - 0.12, cy = 2.8, cl = zc - pz, cm = (zc + pz) / 2, rc = 0.09; addCeil(P(h.box(bx * 2 - 0.02, 0.036, cl - 0.004, pr, 0, cy + 0.0008, cm, { cast: false }), 'joint'), h.box((bx - rc) * 2, 2.9 - cy - 0.04, cl - rc, W, 0, cy + 0.038, cm - rc / 2, { cast: false }));
    for (let i = 0; i < n; i++) addCeil(h.box(pw, 0.04, cl, W, -bx + pw / 2 + i * (pw + gap), cy, cm, { grain: 'z' }));
    const g1 = 0.012, gy = cy + 0.044, q = bx - rc + g1 / 2, R = 0.34, yy = 2.8945, zi = zc - rc; addCeil(h.box(g1, 0.016, cl - rc, M.glow, -q, gy, cm - rc / 2, { cast: false }), h.box(g1, 0.016, cl - rc, M.glow, q, gy, cm - rc / 2, { cast: false }), h.box((bx - rc) * 2, 0.016, g1, M.glow, 0, gy, zi + g1 / 2, { cast: false }));
    addCeil(strip(wash(), [-bx + rc, yy, zi], [-bx + rc, yy, zb], [-bx - R, yy, zb], [-bx - R, yy, zc + R]), strip(wash(), [bx - rc, yy, zb], [bx - rc, yy, zi], [bx + R, yy, zc + R], [bx + R, yy, zb]), strip(wash(), [bx - rc, yy, zi], [-bx + rc, yy, zi], [-bx - R, yy, zc + R], [bx + R, yy, zc + R]));
    // pendants
    for (const s of [-1, 1]) { const x = s * 1.215, z = zb + 0.17, y = 1.6; add(P(h.cyl(0.0025, 2.88 - y - 0.17, pr, x, y + 0.17, z, { seg: 6, cast: false }), 'ink'), P(h.cyl(0.042, 0.02, pr, x, 2.878, z, { seg: 20, cast: false }), 'ink'), P(h.cyl(0.018, 0.085, pr, x, y + 0.085, z, { seg: 16 }), 'brass'), h.sphere(0.03, M.glow, x, y + 0.012, z, { seg: 14, cast: false, scale: [1, 1.25, 1] })); if (!lite) add(h.lathe(Array.from({ length: 13 }, (_, i) => { const a = 0.2 + (PI - 0.2) * i / 12; return [Math.max(0.0005, Math.sin(a) * 0.088), Math.cos(a) * 0.088]; }).reverse(), amber(), x, y, z, { seg: 28, cast: false })); }
    if (!lite) { const xl = -(X + bx) / 2, zn = zb + 0.115, a = pr; // left: carafe, bowl and cup, an open book, book and mug
      add(h.lathe([[0.001, 0], [0.036, 0], [0.041, 0.02], [0.038, 0.06], [0.018, 0.095], [0.016, 0.125], [0.022, 0.145]], amber(), xl - 0.08, top, zn, { seg: 24, cast: false })); mug(add, xl + 0.07, top, zn, 0.055, 0.03, 'cream'); mug(add, xl + 0.07, top + 0.028, zn, 0.034, 0.05, 'clay');
      openBook(add, xl + 0.01, 0.485, zn); book(add, xl - 0.07, 0.08, zn, 0.15, 0.028, 0.14, 'book', 0.1); mug(add, xl - 0.07, 0.108, zn, 0.03, 0.022, 'clay'); mug(add, xl + 0.09, 0.08, zn, 0.036, 0.075, 'taupe');
      const xr = -xl; plant(add, xr + 0.02, top, zn, 1.12); mug(add, xr - 0.07, 0.483, zn, 0.034, 0.062, 'white'); clock(add, xr + 0.075, 0.483, zn);
      spine(add, xr - 0.17, 0.08, zn, 0.026, 0.23, 0.15, 'book'); spine(add, xr - 0.14, 0.08, zn, 0.022, 0.21, 0.15, 'white'); spine(add, xr - 0.105, 0.08, zn, 0.03, 0.22, 0.15, 'cream', 0.12); book(add, xr + 0.08, 0.08, zn, 0.2, 0.03, 0.15, 'white', 0.04); book(add, xr + 0.08, 0.11, zn, 0.19, 0.022, 0.14, 'slate', -0.05); book(add, xr + 0.085, 0.132, zn, 0.18, 0.026, 0.135, 'cream', 0.06); }
    c.g.userData.light = { y: 1.75, x: 0, z: zb + 1.15, color: '#FFD2A0', i: 0.6 };
  }

  /* ============================ south-west bed ============================ */
  function bedSW(c) { const { add, mat, lite } = c, w = c.w, d = c.d, W = mat.wood, X = w / 2 - 0.02, zb = -d / 2, zf = d / 2, Hh = 1.15, fr = 0.036, pr = props(), bx = 0.93, ly = 0.31, lt = 0.05, A = weave(c, 'accent'), HB = weave(c, 'fabric');
    // oak frame with rounded corners; below the ledge the same back panel shows
    const up = (x, y) => (Math.abs(x) / 3 > X - fr - 0.02 && y / 3 < Hh - 0.13 ? 'v' : 'h'); add(h.panel(rr(-X + 0.004, 0, X - 0.004, Hh - 0.004, [0.1, 0.1, 0, 0]), 0.03, W, 0, 0, zb + 0.015, { bevel: 0.002 }));
    add(grain(smooth(h.panel(rr(-X, 0, X, Hh, [0.105, 0.105, 0, 0], 10), 0.04, W, 0, 0, zb + 0.05, { bevel: 0.005, holes: [rr(-X + fr, 0.05, X - fr, Hh - fr, 0.07, 10).reverse()] })), 'x', 'h', up));
    const n = 4, g = 0.005, x0 = -X + fr + 0.003, pw = (-2 * x0 - g * (n - 1)) / n, y0 = ly + lt + 0.001, ph = Hh - fr - 0.003 - y0; add(P(h.box(-2 * x0 - 0.06, ph - 0.06, 0.004, pr, 0, y0 + 0.03, zb + 0.032, { cast: false }), 'joint'));
    for (let i = 0; i < n; i++) add(pad(rr(-pw / 2, 0, pw / 2, ph, [i === n - 1 ? 0.066 : 0.007, i ? 0.007 : 0.066, 0.007, 0.007]), 0.046, 0.011, HB, x0 + pw / 2 + i * (pw + g), y0, zb + 0.031));
    // ledge left and right of the mattress
    const ld = 0.27, li = 0.845; for (const s of [-1, 1]) { const lw = w / 2 - li, P2 = rr(-lw / 2, -ld / 2, lw / 2, ld / 2, s > 0 ? [0, 0, 0, 0.055] : [0, 0, 0.055, 0]).map(([x, z]) => [x, -z]); add(grain(smooth(h.slab(P2, lt, W, s * (li + lw / 2), ly, zb + 0.03 + ld / 2, { bevel: 0.006 })), 'x', 'h')); }
    // platform on its flared plinth
    const pt = 0.255, zp = zb + 0.071, len = zf - zp; add(grain(smooth(h.slab(rr(-bx, -len / 2, bx, len / 2, [0, 0, 0.13, 0.13], 12).map(([x, z]) => [x, -z]), 0.062, W, 0, pt - 0.062, zp + len / 2, { bevel: 0.009 })), 'x', 'h'));
    add(plinth(W, 0.194, [0.72, zp, zf - 0.25], [0.59, zp, zf - 0.4])); const mz = zb + 0.085, mf = zf - 0.1; add(P(h.rbox(1.66, 0.24, mf - mz, 0.05, pr, 0, pt, (mz + mf) / 2), 'sheet'));
    const L = linen({ a: 0.855, zf: zf - 0.078, y: 0.518, hem: pt + 0.004, seed: 6 }), z0 = mz + 0.42; duvet(add, L, A, z0, 0.26, lite); throwOver(add, L, checkSW(), zf - 0.62, 0.56, L.hang - 0.02, -0.015, lite);
    const my = pt + 0.24; add(pillow(0.58, 0.4, 0.15, A, -0.4, my + 0.076, mz + 0.2, [-1.27, 0.08, 0.02], 7, lite), pillow(0.58, 0.4, 0.15, A, 0.4, my + 0.076, mz + 0.2, [-1.27, -0.08, -0.02], 8, lite)); if (!lite) add(pillow(0.44, 0.3, 0.13, A, -0.27, my + 0.082, mz + 0.34, [-1.24, 0.05, 0.03], 9), pillow(0.44, 0.3, 0.13, A, 0.31, my + 0.082, mz + 0.34, [-1.24, -0.1, -0.03], 10), pillow(0.31, 0.31, 0.12, A, 0.02, my + 0.112, mz + 0.36, [-1.05, 0, 0.62], 11));
  }

  /* ============================ sliding wardrobe: two oak shutters with one black glass band ============================ */
  function wardrobe(c) { const { add, mat, w, d } = c, W = mat.wood, Ht = 2.88, X = w / 2, z1 = d / 2, sd = 0.024, pr = props(), G = blackGlass(), fas = 0.055, base = 0.07, b1 = 1.05, b2 = 1.215, y0 = base + 0.014, y1 = Ht - fas - 0.016;
    for (const s of [-1, 1]) add(h.rbox(sd, Ht, d, 0.002, W, s * (X - sd / 2), 0, 0, { grain: 'y' })); add(h.box(w - sd * 2, fas, d - 0.004, W, 0, Ht - fas, -0.002), h.box(w - sd * 2, base, d - 0.012, W, 0, 0, -0.006), P(h.box(w - sd * 2, Ht - fas - base, d - 0.085, pr, 0, base, -0.0425), 'joint'));
    add(P(h.box(w - sd * 2, 0.012, 0.075, pr, 0, Ht - fas - 0.012, z1 - 0.046, { cast: false }), 'ink'), P(h.box(w - sd * 2, 0.008, 0.075, pr, 0, base, z1 - 0.046, { cast: false }), 'ink'));
    const iw = w - sd * 2, lap = 0.03, dw = iw / 2 + lap / 2, n = Math.max(1, Math.round(dw / 0.45)), g = 0.003, t = 0.018;
    for (const s of [-1, 1]) { const zc = z1 - 0.012 - t / 2 - (s > 0 ? 0.03 : 0), xc = s * (iw / 2 - dw / 2), e = 0.009, pw = (dw - e - g * (n - 1)) / n, x0 = xc - dw / 2 + (s > 0 ? e : 0); add(P(h.box(dw, y1 - y0, t * 0.55, pr, xc, y0, zc - t * 0.22), 'joint'), P(h.box(e - 0.002, y1 - y0, t + 0.004, pr, xc - s * (dw / 2 - e / 2), y0, zc), 'ink'));
      for (let i = 0; i < n; i++) { const x = x0 + pw / 2 + i * (pw + g); add(h.box(pw, b1 - 0.002 - y0, t, W, x, y0, zc, { grain: 'y' }), h.box(pw, y1 - b2 - 0.002, t, W, x, b2 + 0.002, zc, { grain: 'y' })); } add(h.box(dw - e, b2 - b1, t, G, x0 + (dw - e) / 2, b1, zc + 0.0005)); } }

  /* ============================ Spanish Beige slabs behind the south-west bed ============================ */
  function marblewall(c) { const { add, mat, M, w, d } = c, Ht = 2.895, sd = 0.028, iw = w - sd * 2, z = -d / 2, t = 0.036, g = 0.0035, cuts = [0, 0.297, 0.657, 1], k = (M.marble.userData || {}).tile || 3;
    add(P(h.box(iw, Ht, 0.012, props(), 0, 0, z + 0.006, { cast: false }), 'clay')); for (let i = 0; i < 3; i++) { const a = -iw / 2 + cuts[i] * iw + (i ? g / 2 : 0), b = -iw / 2 + cuts[i + 1] * iw - (i < 2 ? g / 2 : 0), geo = new T.BoxGeometry(b - a, Ht, t); geo.translate((a + b) / 2, Ht / 2, 0); const m = h.mesh(geo, M.marble, 0, 0, z + t / 2, { off: [0.5 - 0.15 / k, 0.02] }), uv = m.geometry.attributes.uv; for (let q = 0; q < uv.count; q++) uv.setX(q, -uv.getX(q)); add(m); /* mirrored: the veins climb to the right, as in the render */ }
    for (const s of [-1, 1]) add(h.rbox(sd, Ht, d, 0.002, mat.wood, s * (w / 2 - sd / 2), 0, 0, { grain: 'y' }));
    const zg = z + t + 0.0015, x = iw / 2; add(h.box(iw, 0.012, 0.01, M.glow, 0, Ht - 0.012, z + t + 0.005, { cast: false }), strip(wash(), [-x, Ht - 0.004, zg], [x, Ht - 0.004, zg], [x, Ht - 0.62, zg], [-x, Ht - 0.62, zg]));
    c.g.userData.light = { y: 2.6, x: 0, z: 0.4, color: '#FFD09A', i: 0.7 }; }

  /* ============================ register ============================ */
  const names = { fabric: 'Headboard', accent: 'Bed linen' }, uses = ['wood', 'fabric', 'accent'];
  C.register({ id: 'bed-nw', t: 'bed', label: 'Oak canopy bed', group: 'Beds', order: 1, w: 2.9, d: 2.15, h: 2.9, uses, names, defaults: { fabric: '#A8A096', accent: '#CCB8A1' }, foot: [[-1.45, -1.075, 1.45, -0.855], [-0.98, -0.855, 0.98, 1.075]], build: bedNW });
  C.register({ id: 'bed-sw', t: 'bed', label: 'Mustard panel bed', group: 'Beds', order: 2, w: 2.5, d: 2.15, h: 1.15, uses, names, defaults: { fabric: 'mustard', accent: '#CFBBA5' }, foot: [[-1.25, -1.075, 1.25, -0.775], [-0.93, -0.775, 0.93, 1.075]], build: bedSW });
  for (const [id, o, side] of [['wardrobe-nw', 3, 'north-west'], ['wardrobe-sw', 4, 'south-west']]) C.register({ id, t: 'wardrobe', label: 'Sliding wardrobe, ' + side, group: 'Beds', order: o, fixed: true, w: 1.65, d: 0.45, h: 2.9, uses: ['wood'], build: wardrobe });
  C.register({ id: 'marblewall-sw', t: 'marblewall', label: 'Marble headboard wall', group: 'Beds', order: 5, fixed: true, w: 2.9, d: 0.05, h: 2.9, uses: ['wood'], build: marblewall });
})();
