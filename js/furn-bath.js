/* B4 — bathroom pieces after the owner's Kohler quote: wall-hung WC, vessel basin with back-lit mirror, showers, bathtub, whirlpool,
   washing machine niche and towel rail. Chrome and white ceramic throughout. All fixed designs.
   Canonical: centred, back at -z. Needs finishes.js and catalog.js. */
(function () {
  const T = window.THREE, C = window.B4Catalog, F = window.B4F; if (!T || !C || !F) return;
  const PI = Math.PI, rnd = (i, j = 1) => C.h.hash(i * 1.7 + 0.3, j * 2.3 + 0.7, i * j * 0.31 + 5), clamp = (v) => Math.min(1, Math.max(0, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  /* the wall tiles of a wet room reach up to 19 mm into a piece's footprint: nothing thin may sit closer to -z than that */
  const FACE = [PI / 2, 0, 0];   // turns a cylinder or lathe so that its top looks into the room (+z)

  /* ============================ materials of our own (made once) ============================ */
  const own = {}, canvas = (w, hh, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  /** what polished metal and the mirror see: a painted bathroom all around (light ceiling, stone walls, window, door, darker floor), because the house light alone leaves them flat grey.
      The chrome gets strong contrasts, the mirror a calm room */
  const around = (calm) => { const k = calm ? 'room' : 'around'; if (own[k]) return own[k]; own[k] = canvas(1024, 512, (x) => { const cool = (a) => { x.globalCompositeOperation = 'saturation'; x.globalAlpha = a; x.fillStyle = '#808080'; x.fillRect(0, 0, 1024, 512); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; };   // chrome stays neutral, not champagne
    const g = x.createLinearGradient(0, 0, 0, 512); [[0, '#FFFDF8'], [0.3, '#F7EFE2'], [0.335, '#E9DCC8'], [0.345, '#C9B599'], [0.6, '#BBA688'], [0.685, '#A38E72'], [0.7, '#6B5A48'], [0.8, '#8B7861'], [1, '#A08C73']].forEach(([a, c]) => g.addColorStop(a, c)); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    x.strokeStyle = 'rgba(90,72,54,0.35)'; x.lineWidth = 1.5; for (let i = 0; i < 1024; i += 86) { x.beginPath(); x.moveTo(i, 176); x.lineTo(i, 356); x.stroke(); } x.beginPath(); x.moveTo(0, 262); x.lineTo(1024, 262); x.stroke();
    if (calm) { for (let i = 0; i < 1024; i += 128) { const s = x.createLinearGradient(i, 0, i + 128, 0); s.addColorStop(0, 'rgba(70,52,36,0.16)'); s.addColorStop(0.5, 'rgba(255,246,230,0.14)'); s.addColorStop(1, 'rgba(70,52,36,0.16)'); x.fillStyle = s; x.fillRect(i, 172, 128, 188); } for (const a of [60, 316, 572, 828]) { x.fillStyle = '#E9E2D6'; x.fillRect(a - 3, 197, 36, 46); x.fillStyle = '#C6D2CB'; x.fillRect(a, 200, 30, 40); x.fillStyle = '#A59179'; x.fillRect(a + 110, 206, 44, 152); x.fillStyle = '#B29E86'; x.fillRect(a + 113, 209, 38, 149); } cool(0.5); x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(0, 0, 1024, 512); return; }
    for (const [a, w] of [[96, 74], [600, 92]]) { x.fillStyle = '#6E5F52'; x.fillRect(a - 7, 182, w + 14, 176); x.fillStyle = '#8E7A69'; x.fillRect(a, 188, w, 170); }                                                  // doors
    for (const [a, w, y, hh] of [[330, 96, 186, 92], [836, 110, 180, 104]]) { x.fillStyle = '#4C443C'; x.fillRect(a - 5, y - 5, w + 10, hh + 10); x.fillStyle = '#FFFFFF'; x.fillRect(a, y, w, hh); x.fillStyle = '#5C534A'; x.fillRect(a + w / 2 - 2, y, 4, hh); }   // bright windows
    for (const a of [230, 512, 760, 1000]) { x.fillStyle = '#3A322B'; x.fillRect(a, 190, 15, 168); } for (const a of [180, 470, 690, 960]) { x.fillStyle = '#FFFFFF'; x.fillRect(a, 60, 74, 34); } cool(0.88);                   // dark uprights, ceiling lights
  }); own[k].mapping = T.EquirectangularReflectionMapping; return own[k]; };
  const shiny = (k, o) => own[k] || ((own[k] = new T.MeshStandardMaterial({ metalness: 1, envMap: around(k === 'looking'), ...o })), (own[k].userData.baseEnv = o.envMapIntensity), own[k]);
  const chrome = () => shiny('chrome', { color: '#EEF0F2', roughness: 0.13, envMapIntensity: 1.5 }), looking = () => shiny('looking', { color: '#EEF4F6', roughness: 0.04, envMapIntensity: 1.6 });
  /** clear bath water with a light ripple */
  const water = () => own.water || ((own.water = new T.MeshPhysicalMaterial({ color: '#A6DDE2', transparent: true, opacity: 0.4, roughness: 0.04, metalness: 0, envMapIntensity: 1.3, depthWrite: false })), (own.water.userData.tile = 1.2), own.water.normalScale.set(0.22, 0.22), F.setMap(own.water, 'normalMap', 'stone_n.jpg', false, 2), own.water);
  const ramp = () => own.ramp || (own.ramp = canvas(4, 128, (x) => { for (let i = 0; i < 128; i++) { const k = 1 - i / 127; x.fillStyle = `rgba(255,255,255,${(0.9 * k ** 1.6).toFixed(3)})`; x.fillRect(0, 127 - i, 4, 1); } }));
  /** warm light fading away from an edge: v = 0 at the lamp, 1 where it is gone */
  const halo = () => own.halo || (own.halo = new T.MeshBasicMaterial({ color: '#FFD8A2', transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    map: ramp() }));
  /** stone darkened by water, soft at the rim */
  const wet = () => own.wet || (own.wet = new T.MeshStandardMaterial({ color: '#6E5A47', transparent: true, opacity: 0.42, roughness: 0.03, map: ramp(), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide }));
  /** falling water: fine broken streaks; the ticker at the end of this block lets them fall */
  function streak() {
    if (own.streak) return own.streak;
    const W = 256, H = 1024, map = canvas(W, H, (x) => { for (let i = 0; i < 135; i++) { const px = rnd(i, 2) * W, py = rnd(i, 3) * H, L = 70 + rnd(i, 4) * 260, a = 0.3 + rnd(i, 5) * 0.65, wd = 0.7 + rnd(i, 6) * 0.7; for (const o of [0, -H]) { const g = x.createLinearGradient(0, py + o, 0, py + o + L); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px, py + o, wd, L); } } });
    map.wrapS = map.wrapT = T.RepeatWrapping; own.streak = new T.MeshStandardMaterial({ color: '#F4FBFC', map, transparent: true, opacity: 0.66, depthWrite: false, side: T.DoubleSide, roughness: 0.25, emissive: '#A9C6CE', emissiveIntensity: 0.22 });
    (window.B4Catalog.ticks = window.B4Catalog.ticks || []).push((dt) => { const s = Math.min(dt, 0.1); map.offset.y = (map.offset.y + s * 1.7) % 1; });
    return own.streak;
  }
  /** a patch of froth: many small bubbles, dense in the middle */
  const foam = () => own.foam || (own.foam = new T.MeshStandardMaterial({ transparent: true, opacity: 0.92, depthWrite: false, roughness: 0.4, map: canvas(512, 512, (x) => { for (let i = 0; i < 1500; i++) { const a = rnd(i, 11) * 2 * PI, q = Math.pow(rnd(i, 12), 0.8), R = q * 236, r = (1.5 + rnd(i, 13) * 9) * (1.15 - q * 0.6), k = (1 - q) * 0.75 + 0.08, px = 256 + Math.cos(a) * R, py = 256 + Math.sin(a) * R; x.beginPath(); x.arc(px, py, r, 0, 2 * PI); x.fillStyle = `rgba(255,255,255,${(k * 0.55).toFixed(2)})`; x.fill(); x.lineWidth = 1; x.strokeStyle = `rgba(255,255,255,${k.toFixed(2)})`; x.stroke(); } }) }));
  /** shower glass: clearer than the windows, so the fittings behind it keep their colour */
  const pane = () => own.pane || ((own.pane = new T.MeshPhysicalMaterial({ color: '#E2EFEA', transparent: true, opacity: 0.07, roughness: 0.03, metalness: 0, envMapIntensity: 0.8, depthWrite: false, side: T.DoubleSide })), (own.pane.userData.baseEnv = 0.8), own.pane);
  /** the polished edge of a glass pane */
  const edge = () => own.edge || (own.edge = new T.MeshStandardMaterial({ color: '#A8CEC4', transparent: true, opacity: 0.65, roughness: 0.15, depthWrite: false }));
  const still = (m) => { m.userData.keep = true; m.castShadow = false; return m; };

  /* ============================ shapes ============================ */
  /** superellipse angles, spread so that both the long sides and the corners get enough points */
  const ANG = {};
  function angles(n, N) { const k = n + '|' + N; if (ANG[k]) return ANG[k]; const M = 1440, q = [0]; let px = 1, pz = 0; for (let i = 1; i <= M; i++) { const [x, z] = unit((i / M) * 2 * PI, n); q.push(q[i - 1] + Math.hypot(x - px, (z - pz) * 0.6) + 3.2 / M); px = x; pz = z; } const out = []; let j = 0; for (let i = 0; i < N; i++) { const v = (q[M] * i) / N; while (q[j + 1] < v) j++; out.push(((j + (v - q[j]) / (q[j + 1] - q[j])) / M) * 2 * PI); } return (ANG[k] = out); }
  const unit = (a, n) => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)]; };
  /** one ring of a shell at height y: half sizes hx, hz, corner firmness n (2 ellipse … 6 rounded box) */
  const ring = (hx, hz, y, n = 4.5, cx = 0, cz = 0, N = 88) => angles(n, N).map((a) => { const [x, z] = unit(a, n); return [cx + hx * x, y, cz + hz * z]; });
  /** a D-shaped ring: round front to zf, squarish back at zb */
  const dRing = (hx, zf, zb, y, nb = 5, N = 72) => { const zc = zb + 0.17; return Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * PI, front = Math.sin(a) >= 0, [x, z] = unit(a, front ? 2.25 : nb); return [hx * x, y, zc + z * (front ? zf - zc : zc - zb)]; }); };
  /** smooth skin over stacked rings. Order the rings: outside going up, over the rim, inside going down. o.cap0 / o.cap1 close the first / last ring */
  function loft(h, rings, mat, o = {}) {
    const mid = (r) => { const c = [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / r.length); return r.map(() => c); }, R = [...(o.cap0 ? [mid(rings[0])] : []), ...rings, ...(o.cap1 ? [mid(rings[rings.length - 1])] : [])], N = R[0].length, idx = [];
    for (let k = 0; k < R.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + ((i + 1) % N); if (!(o.cap0 && !k)) idx.push(a, a + N, b); if (!(o.cap1 && k === R.length - 2)) idx.push(b, a + N, b + N); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(R.flat(2), 3)); g.setIndex(idx); g.computeVertexNormals(); return h.mesh(g, mat, 0, 0, 0, o);
  }
  const place = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  /** strip between two outlines of 3D points, light fading from a to b */
  function fade(a, b, mat, v0 = 0, v1 = 1) { const p = [], u = [], n = a.length; for (let i = 0; i < n - 1; i++) for (const [q, v] of [[a[i], v0], [b[i], v1], [a[i + 1], v0], [a[i + 1], v0], [b[i], v1], [b[i + 1], v1]]) { p.push(...q); u.push(0.5, v); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); const m = new T.Mesh(g, mat || halo()); m.castShadow = false; return m; }
  const loop = (pts) => [...pts, pts[0]];
  /** cloth hung over a rail or rim. path [[z, y],…] runs from the back hem, over the top, to the front hem */
  function drape(h, path, x, width, th, mat, o = {}) {
    const NP = o.np || 40, NX = o.nx || 30, P = new T.CatmullRomCurve3(path.map(([z, y]) => new T.Vector3(0, y, z)), false, 'catmullrom', 0.35).getSpacedPoints(NP), top = Math.max(...P.map((q) => q.y)), O = [], I = [], idx = [], amp = o.amp ?? 0.006, wv = o.waves || 2.3, ph = o.ph || 0.6;
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NP; j++) { const a = P[Math.max(0, j - 1)], b = P[Math.min(NP, j + 1)], L = Math.hypot(b.y - a.y, b.z - a.z), ny = (b.z - a.z) / L, nz = -(b.y - a.y) / L, u = i / NX, f = clamp((top - P[j].y) / 0.28), s = amp * f * (0.5 + 0.5 * Math.sin(2 * PI * wv * u + ph + j * 0.012) + 0.18 * Math.sin(2 * PI * wv * 2.7 * u + ph * 3)), X = x + (u - 0.5) * width * (1 - 0.035 * f), e = Math.min(1, Math.min(u, 1 - u) * NX * 0.6 + 0.35); O.push([X, P[j].y + ny * (th * e + s), P[j].z + nz * (th * e + s)]); I.push([X, P[j].y + ny * s, P[j].z + nz * s]); }
    const K = NP + 1, n = O.length; for (let i = 0; i <= NX; i++) for (let j = 0; j <= NP; j++) { const a = i * K + j, b = a + K, c = a + 1, d = b + 1; if (i < NX && j < NP) idx.push(a, c, b, b, c, d, a + n, b + n, c + n, b + n, d + n, c + n); if (j < NP && !i) idx.push(a, a + n, c, c, a + n, c + n); if (j < NP && i === NX) idx.push(a, c, a + n, c, c + n, a + n); if (i < NX && !j) idx.push(a, b, a + n, b, b + n, a + n); if (i < NX && j === NP) idx.push(a, a + n, b, b, a + n, b + n); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([...O, ...I].flat(), 3)); g.setIndex(idx); g.computeVertexNormals(); return h.mesh(g, mat, 0, 0, 0);
  }
  /** a rolled towel lying along z, spiral end to the front; y = its bottom */
  function roll(h, x, y, z, r, len, mat) { const turns = 2.6, p = r / (turns + 0.35), n = 52, at = (i, d) => { const a = (i / n) * turns * 2 * PI + 0.9, q = r - (p * a) / (2 * PI) + (p * 0.9) / (2 * PI) - d; return [Math.cos(a) * q, Math.sin(a) * q]; }, pts = []; for (let i = 0; i <= n; i++) pts.push(at(i, 0)); for (let i = n; i >= 0; i--) pts.push(at(i, p - 0.0022)); return h.panel(pts, len, mat, x, y + r, z, { bevel: 0.0016 }); }
  /** folded towel: two soft layers, the round fold to the front */
  function folded(h, x, y, z, w, hh, d, mat, turn = 0) { const g = new T.Group(), t = hh / 2; for (const i of [0, 1]) { const m = h.panel(h.roundRect(d - i * 0.006, t - 0.0012, t / 2 - 0.0012, 5), w - i * 0.005, mat, 0, t * (i + 0.5), i * 0.001, { bevel: 0.005 }); m.rotation.y = -PI / 2; g.add(m); } g.position.set(x, y, z); g.rotation.y = turn; return g; }
  /** round bottle with a pump or a plain cap */
  const bottle = (h, x, y, z, H, r, mat, cap, pump) => [h.lathe([[0, 0], [r * 0.94, 0], [r, 0.004], [r, H * 0.68], [r * 0.9, H * 0.76], [r * 0.42, H * 0.82], [r * 0.4, H * 0.86], [0, H * 0.86]], mat, x, y, z, { seg: 24 }), h.cyl(r * 0.46, H * 0.12, cap, x, y + H * 0.82, z, { seg: 16 }), ...(pump ? [h.cyl(r * 0.12, H * 0.08, cap, x, y + H * 0.92, z, { seg: 8 }), h.rbox(r * 0.5, H * 0.045, r * 1.5, 0.002, cap, x, y + H * 0.97, z + r * 0.4)] : [])];

  /* ============================ WC ============================ */
  C.register({
    id: 'wc-1', t: 'wc', label: 'Wall-hung WC', group: 'Bathroom', order: 90, w: 0.4, d: 0.55, h: 1.12, fixed: true,
    build({ h, M, add, lite }) {
      const tile = M.kotaWall || M.kotaPol, zf = -0.155;                                               // front of the tank wall
      add(h.rbox(0.5, 1.096, 0.12, 0.004, tile, 0, 0, -0.215), h.rbox(0.51, 0.024, 0.13, 0.006, M.marble, 0, 1.096, -0.21));
      // bowl: undercut, floating 8 cm above the floor
      add(loft(h, [[0.092, 0.05, 0.08], [0.107, 0.07, 0.083], [0.115, 0.083, 0.094], [0.126, 0.112, 0.14], [0.139, 0.152, 0.2], [0.154, 0.196, 0.265], [0.167, 0.232, 0.325], [0.1745, 0.252, 0.37], [0.176, 0.257, 0.39], [0.174, 0.2545, 0.398], [0.168, 0.248, 0.4005]].map(([x, z, y]) => dRing(x, z, zf - 0.004, y, 7)), M.ceramic, { cap0: true, cap1: true }));
      // seat and lid with a fine shadow line between them
      const pad = (hx, front, y, t, crown) => loft(h, [[0.006, 0], [0.001, 0.002], [0, 0.005], [0, t - 0.005], [0.002, t - 0.0018], [0.007, t], [0.03, t + crown * 0.45], [0.08, t + crown]].map(([i, v]) => dRing(hx - i, front - i, zf + 0.034 + i, y + v, 4.6)), M.ceramic, { cap0: true, cap1: true });
      add(pad(0.177, 0.262, 0.4035, 0.012, 0), pad(0.18, 0.266, 0.4185, 0.017, 0.004));
      add(h.rbox(0.235, 0.022, 0.03, 0.008, M.ceramic, 0, 0.402, zf + 0.018)); for (const s of [-1, 1]) add(h.cyl(0.011, 0.034, chrome(), s * 0.082, 0.408, zf + 0.03, { rot: [0, 0, PI / 2], seg: 20 }));
      // Lynk faceplate: two dished rings with round buttons
      add(h.panel(h.roundRect(0.235, 0.155, 0.009), 0.01, chrome(), 0, 0.93, zf + 0.005, { bevel: 0.0025 }));
      for (const [x, r] of [[-0.047, 0.037], [0.056, 0.027]]) add(h.lathe([[r + 0.017, 0], [r + 0.017, 0.0022], [r + 0.013, 0.0034], [r + 0.002, 0.0008]], chrome(), x, 0.93, zf + 0.01, { rot: FACE }), h.lathe([[r + 0.002, 0], [r + 0.002, 0.0012], [0, 0.0012]], M.dark, x, 0.93, zf + 0.01, { rot: FACE }), h.lathe([[r, 0], [r, 0.0045], [r - 0.002, 0.006], [0, 0.0066]], chrome(), x, 0.93, zf + 0.01, { rot: FACE }));
      if (lite) return;
      // health faucet in its holder, metal hose down to the angle valve
      const x = -0.213;
      add(h.rbox(0.034, 0.052, 0.012, 0.004, chrome(), x, 0.688, zf + 0.006), h.rbox(0.026, 0.034, 0.026, 0.006, chrome(), x, 0.692, zf + 0.022));
      add(h.tube([[x, 0.672, zf + 0.026], [x, 0.74, zf + 0.03], [x, 0.8, zf + 0.037], [x, 0.828, zf + 0.044]], 0.0105, chrome(), { seg: 20 }), h.cyl(0.0175, 0.034, chrome(), x, 0.822, zf + 0.056, { rot: [1.25, 0, 0], seg: 24 }), h.cyl(0.0145, 0.003, M.dark, x, 0.8325, zf + 0.0735, { rot: [1.25, 0, 0], seg: 20 }), h.rbox(0.013, 0.058, 0.007, 0.003, M.dark, x, 0.758, zf + 0.0185, { rot: [0.12, 0, 0] }));
      add(h.tube([[x, 0.675, zf + 0.026], [x - 0.004, 0.6, zf + 0.03], [x - 0.012, 0.52, zf + 0.04], [x - 0.004, 0.462, zf + 0.045], [x + 0.014, 0.452, zf + 0.04], [x + 0.02, 0.482, zf + 0.03], [x + 0.014, 0.515, zf + 0.026]], 0.006, chrome(), { seg: 56 }));
      add(h.cyl(0.021, 0.006, chrome(), x + 0.014, 0.529, zf + 0.003, { rot: FACE, seg: 24 }), h.rbox(0.026, 0.03, 0.036, 0.004, chrome(), x + 0.014, 0.515, zf + 0.02), h.cyl(0.011, 0.018, chrome(), x + 0.014, 0.525, zf + 0.045, { rot: FACE, seg: 18 }));
      // paper holder
      add(h.cyl(0.02, 0.008, chrome(), 0.205, 0.72, zf + 0.004, { rot: FACE, seg: 24 }), h.tube([[0.205, 0.724, zf + 0.004], [0.205, 0.724, zf + 0.04], [0.203, 0.722, zf + 0.056], [0.19, 0.72, zf + 0.06], [0.105, 0.72, zf + 0.06]], 0.0065, chrome(), { seg: 36 }), h.sphere(0.009, chrome(), 0.104, 0.72, zf + 0.06));
      add(h.lathe([[0.02, -0.048], [0.046, -0.048], [0.048, -0.046], [0.048, 0.046], [0.046, 0.048], [0.02, 0.048], [0.02, -0.048]], M.linen, 0.155, 0.707, zf + 0.06, { rot: [0, 0, PI / 2] }), h.box(0.094, 0.05, 0.0015, M.linen, 0.155, 0.66, zf + 0.1075));
    },
  });

  /* ============================ basin ============================ */
  C.register({
    id: 'basin-1', t: 'basin', label: 'Vessel basin with lit mirror', group: 'Bathroom', order: 91, w: 0.55, d: 0.45, h: 2.05, fixed: true, uses: ['wood', 'fabric', 'accent'], defaults: { fabric: 'ivory', accent: 'stone' }, names: { fabric: 'Towels', accent: 'Second towel' },
    build({ h, M, mat, add, g, w, d, lite }) {
      const hw = w / 2, hd = d / 2, vb = 0.4, vt = 0.72, top = 0.76, H = vt - vb, wide = w >= 0.9, nw = wide ? 0.3 : 0, W = w - 0.01, dx0 = -W / 2 + nw, dw = W / 2 - dx0, dc = dx0 + dw / 2, cd = d - 0.036, cz = -hd + cd / 2, wood = mat.wood;
      // floating vanity: oak carcass, dark shadow recess, two drawer fronts pulled by the gap above them
      for (const s of [-1, 1]) add(h.rbox(0.018, H, cd, 0.002, wood, s * (W / 2 - 0.009), vb, cz, { grain: 'z' }));
      add(h.rbox(W - 0.036, 0.018, cd, 0.002, wood, 0, vb, cz), h.box(dw - 0.036, H - 0.018, cd - 0.004, M.dark, dc, vb + 0.018, cz - 0.002));
      const fh = (H - 0.022 - 0.014) / 2; for (const i of [0, 1]) add(h.rbox(dw, fh, 0.02, 0.003, wood, dc, vb + i * (fh + 0.014), hd - 0.026, { off: [0.13, 0.21 + i * 0.2] }));
      if (wide) { const nx = -W / 2 + nw / 2;                                                            // open oak shelf with towels
        add(h.box(nw - 0.018, H - 0.018, 0.012, wood, nx, vb + 0.018, -hd + 0.03), h.rbox(0.018, H - 0.018, cd, 0.002, wood, dx0 + 0.009, vb + 0.018, cz, { grain: 'z' }), h.rbox(nw - 0.03, 0.016, cd - 0.03, 0.002, wood, nx, vb + 0.155, cz));
        if (!lite) { add(folded(h, nx, vb + 0.02, cz + 0.02, 0.235, 0.048, d - 0.15, mat.fabric), folded(h, nx + 0.003, vb + 0.066, cz + 0.022, 0.228, 0.046, d - 0.155, mat.accent, 0.02)); for (const s of [-1, 1]) add(roll(h, nx + s * 0.056, vb + 0.172, cz + 0.03, 0.05, d - 0.16, s < 0 ? mat.fabric : mat.accent)); } }
      add(h.slab(h.roundRect(w, d, 0.008, 4), 0.04, M.marble, 0, vt, 0, { bevel: 0.009 }));
      add(h.box(w - 0.08, 0.006, 0.012, M.glow, 0, vb - 0.006, -hd + 0.05, { cast: false }));
      // white vessel, straight flared sides, thin rim, open bowl
      const bw = Math.min(0.55, w - 0.05), bd = Math.min(0.38, d - 0.095), zb = hd - 0.016 - bd / 2, Y = top + 0.0005, bx = 0;
      const R = (i, y, n = 4.4) => ring(bw / 2 - i, bd / 2 - i, Y + y, n, bx, zb);
      add(loft(h, [R(0.07, 0), R(0.062, 0.0015), R(0.055, 0.007), R(0.047, 0.02), R(0.024, 0.07), R(0.005, 0.112), R(0, 0.121), R(0.0008, 0.1255), R(0.004, 0.1285), R(0.008, 0.1285), R(0.0112, 0.1255), R(0.0135, 0.119), R(0.034, 0.075), R(0.052, 0.042), R(0.066, 0.026, 4), R(0.09, 0.0185, 3.6), R(0.125, 0.0155, 3)], M.ceramic, { cap0: true, cap1: true }));
      add(h.lathe([[0.023, 0], [0.023, 0.002], [0.019, 0.004], [0.006, 0.0025], [0, 0.0025]], chrome(), bx, Y + 0.0155, zb));
      // tall single-lever mixer: square column, flat spout, blade lever
      const mz = -hd + 0.043; add(h.rbox(0.05, 0.005, 0.048, 0.002, chrome(), bx, top, mz), h.rbox(0.041, 0.238, 0.039, 0.007, chrome(), bx, top + 0.003, mz));
      add(h.rbox(0.037, 0.024, 0.165, 0.006, chrome(), bx, top + 0.212, mz + 0.068, { rot: [0.07, 0, 0] }), h.cyl(0.0095, 0.007, M.dark, bx, top + 0.2035, mz + 0.137, { seg: 16 }));
      add(h.cyl(0.015, 0.012, chrome(), bx, top + 0.24, mz), h.rbox(0.039, 0.018, 0.038, 0.006, chrome(), bx, top + 0.2505, mz), h.rbox(0.031, 0.0085, 0.115, 0.004, chrome(), bx, top + 0.262, mz + 0.042, { rot: [-0.1, 0, 0] }));
      if (!lite) { const px = wide ? Math.min(hw - 0.07, bw / 2 + 0.075) : hw - 0.047, pz = wide ? -0.03 : -hd + 0.043; if (wide) add(h.slab(h.roundRect(0.1, 0.2, 0.02), 0.01, wood, px, top, pz - 0.005, { grain: 'z' }));
        const py = top + (wide ? 0.01 : 0), s = wide ? 1 : -1; add(...bottle(h, s * px, py, pz + (wide ? 0.045 : 0), 0.165, 0.025, wide ? M.dark : M.ceramic, chrome(), true));
        add(h.lathe([[0, 0], [0.024, 0], [0.026, 0.003], [0.029, 0.09], [0.0285, 0.092], [0.027, 0.09], [0.024, 0.006], [0, 0.006]], M.ceramic, px, py, pz - (wide ? 0.05 : 0), { seg: 28 })); for (const [a, m] of [[-0.2, wood], [0.16, chrome()]]) add(h.cyl(0.0032, 0.165, m, px + a * 0.04, py + 0.01, pz - (wide ? 0.05 : 0) + a * 0.03, { rot: [0.08, 0, -a], seg: 8 })); }
      // back-lit mirror: glass on a warm light box, glow spilling on the wall
      const mw = Math.min(w - 0.05, 1.0), y0 = 1.13, mh = 0.86, yc = y0 + mh / 2, rr = 0.1, o = (k, z) => loop(h.roundRect(mw + k * 2, mh + k * 2, rr + k, 10).map(([x, y]) => [x, yc + y, z]));
      add(h.panel(h.roundRect(mw + 0.004, mh + 0.004, rr, 10), 0.016, M.glow, 0, yc, -hd + 0.018, { bevel: 0.001, cast: false }), h.panel(h.roundRect(mw, mh, rr, 10), 0.012, looking(), 0, yc, -hd + 0.033, { bevel: 0.002 }), fade(o(-0.01, -hd + 0.0175), o(0.052, -hd + 0.0175)));
      g.userData.light = { y: 1.5, z: -hd + 0.3, color: '#FFDDB0', i: 0.9 };
    },
  });

  /* ============================ bathtub ============================ */
  C.register({
    id: 'bathtub-1', t: 'tub', label: 'Bathtub with oak tray', group: 'Bathroom', order: 94, w: 1.42, d: 0.75, h: 0.6, fixed: true, uses: ['wood', 'fabric', 'accent'], defaults: { fabric: 'ivory', accent: 'sage' }, names: { fabric: 'Towel', accent: 'Book' },
    build({ h, M, mat, add, lite }) {
      const hx = 0.71, hz = 0.375, yR = 0.535, n = 4.6, il = -hx + 0.034, ir = hx - 0.125, iz = hz - 0.034;   // the +x end keeps a deck for the filler
      const out = (i, y) => ring(hx - i, hz - i, y, n), inn = (dl, dr, dz, y, k = n) => ring((ir - dr - il - dl) / 2, iz - dz, y, k, (ir - dr + il + dl) / 2);
      add(loft(h, [out(0.1, 0), out(0.09, 0.002), out(0.084, 0.009), out(0.072, 0.07), out(0.053, 0.18), out(0.033, 0.3), out(0.015, 0.41), out(0.004, 0.485), out(0.001, 0.512), out(0, 0.522), out(0.002, 0.53), out(0.007, 0.5345), out(0.013, yR),
        inn(-0.008, -0.008, -0.008, yR), inn(-0.002, -0.002, -0.002, 0.534), inn(0.003, 0.003, 0.003, 0.53), inn(0.008, 0.006, 0.006, 0.521), inn(0.034, 0.012, 0.012, 0.46), inn(0.07, 0.019, 0.019, 0.385), inn(0.112, 0.027, 0.027, 0.305), inn(0.158, 0.036, 0.036, 0.225), inn(0.2, 0.048, 0.046, 0.165), inn(0.24, 0.066, 0.062, 0.125), inn(0.29, 0.095, 0.088, 0.101, 4.2), inn(0.36, 0.15, 0.13, 0.092, 3.6), inn(0.46, 0.25, 0.2, 0.089, 3)], M.ceramic, { cap0: true, cap1: true }));
      const wp = inn(0.03, 0.006, 0.006, 0), s = new T.ShapeGeometry(h.shape(wp.map(([x, , z]) => [x, -z]))); s.rotateX(-PI / 2); add(still(h.mesh(s, water(), 0, 0.455, 0)));
      add(h.lathe([[0.03, 0], [0.03, 0.003], [0.025, 0.006], [0, 0.007]], chrome(), 0.34, 0.09, 0), h.lathe([[0.034, 0], [0.034, 0.006], [0.028, 0.01], [0, 0.011]], chrome(), ir - 0.014, 0.4, 0, { rot: [0, 0, PI / 2] }));
      // deck-mounted filler: low waterfall spout, two round handles, hand shower in its cradle
      const fx = 0.646; add(h.rbox(0.036, 0.062, 0.066, 0.008, chrome(), fx, yR - 0.001, 0), h.rbox(0.146, 0.013, 0.066, 0.005, chrome(), fx - 0.055, yR + 0.058, 0, { rot: [0, 0, 0.05] }), h.box(0.004, 0.004, 0.052, M.dark, fx - 0.1285, yR + 0.058, 0));
      for (const z of [-0.105, -0.175]) add(h.lathe([[0.024, 0], [0.024, 0.004], [0.017, 0.006], [0.017, 0.012], [0.02, 0.015], [0.02, 0.042], [0.0185, 0.045], [0, 0.0455]], chrome(), fx, yR - 0.001, z, { seg: 28 }), h.cyl(0.0035, 0.03, chrome(), fx - 0.02, yR + 0.015, z, { rot: [0, 0, PI / 2], seg: 8 }));
      for (const z of [0.105, 0.16]) add(h.cyl(0.012, 0.004, chrome(), fx, yR - 0.001, z, { seg: 18 }), h.cyl(0.006, 0.042, chrome(), fx, yR, z, { seg: 12 }), h.rbox(0.026, 0.01, 0.012, 0.003, chrome(), fx, yR + 0.036, z));
      add(h.tube([[fx, yR + 0.054, 0.085], [fx, yR + 0.054, 0.15], [fx - 0.002, yR + 0.057, 0.2]], 0.0105, chrome(), { seg: 20 }), h.lathe([[0, 0], [0.03, 0.001], [0.033, 0.005], [0.03, 0.012], [0.012, 0.02], [0, 0.021]], chrome(), fx - 0.004, yR + 0.047, 0.226, { rot: [0.12, 0, 0.35], seg: 28 }), h.tube([[fx, yR + 0.054, 0.088], [fx + 0.004, yR + 0.048, 0.072], [fx + 0.022, yR + 0.026, 0.066], [fx + 0.034, yR + 0.008, 0.07], [fx + 0.034, yR - 0.006, 0.07]], 0.0055, chrome(), { seg: 24 }));
      if (lite) return;
      // oak tray across the tub: candle, book, small plant
      const tx = -0.13, ty = yR + 0.001, pt = ty + 0.014; add(h.rbox(0.2, 0.014, 0.735, 0.004, mat.wood, tx, ty, 0, { grain: 'z' })); for (const k of [-1, 1]) add(h.rbox(0.012, 0.011, 0.735, 0.003, mat.wood, tx + k * 0.094, pt - 0.001, 0, { grain: 'z' }), h.rbox(0.16, 0.012, 0.012, 0.003, mat.wood, tx, ty - 0.012, k * 0.325));
      add(h.lathe([[0, 0], [0.028, 0], [0.031, 0.003], [0.031, 0.046], [0.0295, 0.047], [0.028, 0.045], [0.028, 0.034], [0, 0.034]], M.ceramic, tx - 0.03, pt, 0.215, { seg: 32 }), h.cyl(0.001, 0.008, M.dark, tx - 0.03, pt + 0.034, 0.215, { seg: 6 }), h.sphere(0.0055, M.glow, tx - 0.03, pt + 0.05, 0.215, { scale: [0.8, 1.7, 0.8], seg: 12, cast: false }));
      const bz = 0.02, by = pt, rot = [0, 0.16, 0]; add(h.rbox(0.132, 0.003, 0.19, 0.001, mat.accent, tx, by, bz, { rot }), h.box(0.124, 0.016, 0.18, M.linen, tx + 0.002, by + 0.003, bz, { rot }), h.rbox(0.132, 0.003, 0.19, 0.001, mat.accent, tx, by + 0.019, bz, { rot }), h.box(0.003, 0.02, 0.19, mat.accent, tx - 0.0645, by + 0.001, bz + 0.0105, { rot }));
      const pz = -0.225; add(h.lathe([[0, 0], [0.022, 0], [0.03, 0.034], [0.028, 0.035], [0.026, 0.03], [0, 0.03]], M.pot, tx + 0.01, pt, pz, { seg: 24 })); for (let i = 0; i < 15; i++) { const a = i * 2.4, q = 0.006 + 0.019 * Math.sqrt(i / 15); add(h.sphere(0.011, M.leaf2, tx + 0.01 + Math.cos(a) * q, pt + 0.05 - q * 0.45 + rnd(i) * 0.006, pz + Math.sin(a) * q, { seg: 8, scale: [1, 0.55, 0.75], rot: [0.5 * Math.sin(a), -a, 0.5] })); }
      // towel folded over the front rim
      add(drape(h, [[0.329, 0.4], [0.334, 0.48], [0.337, 0.526], [0.344, 0.5385], [0.359, 0.5395], [0.373, 0.5375], [0.379, 0.52], [0.381, 0.44], [0.381, 0.3], [0.379, 0.19]], 0.33, 0.27, 0.0105, mat.fabric, { amp: 0.005, waves: 1.7 }));
    },
  });

  /* ============================ whirlpool ============================ */
  C.register({
    id: 'jacuzzi-2', t: 'jacuzzi', label: 'Whirlpool for two', group: 'Bathroom', order: 95, w: 1.7, d: 1.0, h: 0.62, fixed: true, uses: ['fabric', 'accent'], defaults: { fabric: 'charcoal', accent: 'ivory' }, names: { fabric: 'Headrests', accent: 'Towels' },
    build({ h, M, mat, add, g, lite }) {
      const n = 4.2, yT = 0.535, X0 = 0.722, Z0 = 0.372, yW = 0.458;
      /** the moulded inside: a foot well in the middle, a dished seat and a sloping backrest at each end */
      const deep = (X, Z) => { const t = Math.max(1e-4, (Math.abs(X / X0) ** n + Math.abs(Z / Z0) ** n) ** (1 / n)), xn = Math.abs(X / X0) / t, zn = Math.abs(Z / Z0) / t, end = ss(0.8, 1, xn) * (1 - 0.55 * ss(0.75, 1, zn)), t0 = 0.86 - 0.25 * end, k = clamp((t - t0) / (1 - t0)) ** 1.75, ax = Math.abs(X), base = 0.095 + 0.135 * ss(0.2, 0.31, ax) - 0.02 * Math.exp(-((ax - 0.42) ** 2) / 0.008 - Z * Z / 0.03) + 0.012 * ss(0.2, 0.33, Math.abs(Z)); return base + (yT - 0.012 - base) * k; };
      const lip = (i, y) => ring(X0 + 0.05 - i, Z0 + 0.05 - i, y, n, 0, 0, 120), skin = (t) => ring(X0 * t, Z0 * t, 0, n, 0, 0, 120).map(([x, , z]) => [x, deep(x, z), z]);
      add(loft(h, [lip(0, 0.522), lip(0, 0.536), lip(0.002, 0.5415), lip(0.008, 0.5445), lip(0.03, 0.5445), lip(0.039, 0.542), lip(0.045, 0.536), ...[1, 0.992, 0.98, 0.965, 0.945, 0.92, 0.89, 0.855, 0.815, 0.77, 0.72, 0.66, 0.6, 0.54, 0.48, 0.42, 0.36, 0.3, 0.22, 0.12].map(skin)], M.ceramic, { cap1: true }));
      // Spanish Beige surround: deck, aprons, recessed toe with a warm line of light at the foot
      add(h.slab(h.roundRect(1.7, 1.0, 0.02), 0.03, M.marble, 0, 0.5, 0, { holes: [ring(X0 + 0.012, Z0 + 0.012, 0, n).map(([x, , z]) => [x, z])], bevel: 0.006 }));
      add(h.rbox(1.68, 0.424, 0.03, 0.003, M.marble, 0, 0.076, 0.475), h.rbox(1.68, 0.424, 0.02, 0.003, M.marble, 0, 0.076, -0.48)); for (const s of [-1, 1]) add(h.rbox(0.03, 0.424, 0.93, 0.003, M.marble, s * 0.825, 0.076, -0.005, { grain: 'z' }));
      add(h.box(1.56, 0.08, 0.86, M.dark, 0, 0, 0), h.box(1.572, 0.02, 0.872, M.glow, 0, 0.004, 0, { cast: false }));
      const foot = (k) => loop(h.roundRect(1.58 + k * 2, 0.88 + k * 2, 0.03 + k, 6).map(([x, z]) => [x, 0.0035, z])); add(fade(foot(0), foot(0.085)));
      // chrome jets, set square to the moulded surface
      const up = new T.Vector3(0, 1, 0), jet = (x, z, r) => { const e = 0.004, y = deep(x, z), nn = new T.Vector3(-(deep(x + e, z) - deep(x - e, z)) / (2 * e), 1, -(deep(x, z + e) - deep(x, z - e)) / (2 * e)).normalize(), q = new T.Quaternion().setFromUnitVectors(up, nn);
        for (const m of [h.lathe([[r, -0.004], [r, 0.004], [r * 0.9, 0.0075], [r * 0.62, 0.0065], [r * 0.5, 0.001]], chrome(), x, y, z, { seg: 28 }), h.lathe([[r * 0.55, 0], [r * 0.5, 0.0015], [0, 0.0015]], M.dark, x, y, z, { seg: 20 }), h.sphere(r * 0.3, chrome(), x, y, z, { seg: 12 })]) { m.quaternion.copy(q); add(m); } };
      for (const s of [-1, 1]) { for (const z of [-0.12, 0.12]) { jet(s * 0.632, z, 0.029); jet(s * 0.565, z * 0.8, 0.029); } for (const x of [-0.17, 0, 0.17]) jet(x, s * 0.347, 0.024); }
      jet(0, 0, 0.034); add(h.cyl(0.03, 0.006, M.glow, 0.14, 0.093, 0, { cast: false }), h.cyl(0.03, 0.006, M.glow, -0.14, 0.093, 0, { cast: false }));
      const sh = new T.ShapeGeometry(h.shape(ring(X0 * 0.992, Z0 * 0.992, 0, n).map(([x, , z]) => [x, -z]))); sh.rotateX(-PI / 2); const wt = still(h.mesh(sh, water(), 0, yW, 0)); wt.renderOrder = 1; add(wt);
      // headrests, waterfall spout, controls
      for (const s of [-1, 1]) add(h.cushion(0.075, 0.105, 0.27, mat.fabric, s * 0.713, 0.49, 0, { n: 4, crown: 0.004, rot: [0, 0, -s * 0.42] }));
      add(h.rbox(0.2, 0.005, 0.056, 0.002, chrome(), 0, 0.53, -0.458), h.rbox(0.17, 0.05, 0.026, 0.008, chrome(), 0, 0.533, -0.46), h.rbox(0.17, 0.011, 0.125, 0.004, chrome(), 0, 0.575, -0.41, { rot: [0.05, 0, 0] }));
      const fall = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return [-0.346 + 0.05 * t, 0.575 - 0.116 * t * t]; }), fp = [], fu = []; for (let i = 0; i < 10; i++) for (const [k, s] of [[i, -1], [i + 1, -1], [i, 1], [i, 1], [i + 1, -1], [i + 1, 1]]) { fp.push(s * (0.079 - 0.0006 * k), fall[k][1], fall[k][0]); fu.push(s * 0.45, fall[k][1] * 0.9); }
      const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(fu, 2)); fg.computeVertexNormals(); const fm = still(new T.Mesh(fg, streak())); fm.renderOrder = 3; add(fm);
      add(h.slab(h.roundRect(0.17, 0.05, 0.012), 0.006, M.dark, 0.42, 0.53, 0.457, { bevel: 0.002 })); for (let i = 0; i < 4; i++) add(h.cyl(0.0055, 0.0012, i ? chrome() : M.glow, 0.36 + i * 0.026, 0.536, 0.457, { seg: 14, cast: false })); add(h.lathe([[0.017, 0], [0.017, 0.004], [0.013, 0.006], [0, 0.0062]], chrome(), 0.478, 0.5355, 0.457, { seg: 28 }));
      for (const x of [-0.36, -0.44]) add(h.lathe([[0.021, 0], [0.021, 0.004], [0.016, 0.006], [0.016, 0.02], [0.014, 0.022], [0, 0.022]], chrome(), x, 0.53, 0.457, { seg: 28 }));
      // froth over the jets
      const fz = []; for (const s of [-1, 1]) fz.push([s * 0.5, -0.13, 0.36], [s * 0.52, 0.14, 0.34], [s * 0.36, 0.02, 0.3], [s * 0.18, s * 0.25, 0.26], [s * 0.2, -s * 0.24, 0.22]); fz.push([0, -0.24, 0.32], [0.02, 0.12, 0.2]);
      const pos = [], uv = [], nor = []; fz.forEach(([x, z, q], i) => { const a = i * 1.9, P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (Math.cos(a) * u - Math.sin(a) * v) * q * 0.62, yW + 0.002 + i * 0.0005, z + (Math.sin(a) * u + Math.cos(a) * v) * q * 0.5, (u + 1) / 2, (v + 1) / 2]); for (const k of [0, 2, 1, 0, 3, 2]) { pos.push(...P[k].slice(0, 3)); uv.push(P[k][3], P[k][4]); nor.push(0, 1, 0); } });
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); bg.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); const bm = still(new T.Mesh(bg, foam())); bm.renderOrder = 2; add(bm);
      if (!lite) for (const [x, a] of [[-0.6, 0.06], [-0.32, -0.05]]) { const m = roll(h, x, 0.53, -0.452, 0.043, 0.25, mat.accent); m.rotation.y = PI / 2 + a; add(m); }
      g.userData.light = { y: 0.75, color: '#FFDDB0', i: 1.1 };
    },
  });

  /* ============================ third-floor shower system ============================ */
  C.register({
    id: 'shower-system', t: 'shower', label: 'Rain shower system', group: 'Bathroom', order: 92, w: 1.8, d: 1.04, h: 2.45, fixed: true, uses: ['wood'],
    build({ h, M, mat, add, addCeil, g, lite, H }) {
      const hw = 0.9, hd = 0.52, S = M.marble.userData.tile || 3, zW = -0.5, xW = -0.79, zG = 0.49, xG = 0.885, top = 2.45;
      /** stone on the back / side wall, the veins running on from piece to piece */
      const back = (w, hh, t, x, y, z) => h.box(w, hh, t, M.marble, x, y, z, { off: [x / S, (y + hh / 2) / S] }), side = (t, hh, d, x, y, z) => h.box(t, hh, d, M.marble, x, y, z, { grain: 'z', off: [z / S + 0.4, (y + hh / 2) / S] });
      add(back(1.8, top, 0.02, 0, 0, -0.51)); addCeil(back(1.8, H - top, 0.02, 0, top, -0.51), side(0.11, H - top, 0.98, -0.845, top, 0.01));
      // side wall, 11 cm deep, with a long lit niche
      const n0 = 1.1, n1 = 1.42, za = -0.37, zb = 0.37, zE = 0.5; add(side(0.11, n0, zE - zW, -0.845, 0, 0), side(0.11, top - n1, zE - zW, -0.845, n1, 0), side(0.11, n1 - n0, za - zW, -0.845, n0, (za + zW) / 2), side(0.11, n1 - n0, zE - zb, -0.845, n0, (zE + zb) / 2), side(0.022, n1 - n0, zb - za, -0.889, n0, 0));
      add(h.box(0.012, 0.01, zb - za - 0.02, M.glow, -0.871, n1 - 0.012, 0, { cast: false }), fade([[-0.8768, n1 - 0.01, za + 0.01], [-0.8768, n1 - 0.01, zb - 0.01]], [[-0.8768, n0 + 0.02, za + 0.01], [-0.8768, n0 + 0.02, zb - 0.01]]));
      for (const y of [n0, n1 - 0.008]) add(h.rbox(0.006, 0.008, zb - za + 0.016, 0.001, chrome(), xW + 0.002, y, 0)); for (const z of [za - 0.004, zb + 0.004]) add(h.rbox(0.006, n1 - n0, 0.008, 0.001, chrome(), xW + 0.002, n0, z));
      // slim oak trim where the bench zone ends
      add(h.rbox(0.034, top, 0.014, 0.003, mat.wood, -0.43, 0, zW + 0.006, { grain: 'y' })); addCeil(h.rbox(0.034, H - top, 0.014, 0.003, mat.wood, -0.43, top, zW + 0.006, { grain: 'y' }));
      // stone floor, linear drain
      add(h.rbox(1.8, 0.012, 1.04, 0.003, M.marble, 0, 0, 0), h.rbox(1.0, 0.004, 0.07, 0.001, chrome(), 0.2, 0.0105, -0.445), h.box(0.97, 0.0012, 0.012, M.dark, 0.2, 0.0142, -0.466), h.box(0.97, 0.0012, 0.012, M.dark, 0.2, 0.0142, -0.424));
      // floating marble bench, lit from below
      add(h.rbox(0.36, 0.055, 0.995, 0.012, M.marble, xW + 0.178, 0.42, 0, { grain: 'z' }), h.box(0.014, 0.01, 0.92, M.glow, xW + 0.03, 0.408, 0, { cast: false }), fade([[xW + 0.003, 0.415, -0.49], [xW + 0.003, 0.415, 0.49]], [[xW + 0.003, 0.06, -0.49], [xW + 0.003, 0.06, 0.49]]));
      // ceiling-hung rain panel with a warm edge and a cool inner line
      const rx = 0.14, ry = 2.24, slabR = (w, d, r, hh, m, y, o) => h.slab(h.roundRect(w, d, r, 6), hh, m, rx, y, 0, o);
      add(slabR(0.55, 0.38, 0.02, 0.011, chrome(), ry, { bevel: 0.002 }), slabR(0.556, 0.386, 0.022, 0.007, M.glow, ry + 0.011, { bevel: 0.001, cast: false }), slabR(0.55, 0.38, 0.02, 0.014, chrome(), ry + 0.018, { bevel: 0.003 }));
      add(slabR(0.47, 0.3, 0.012, 0.002, M.ledW || M.glow, ry - 0.0015, { holes: [h.roundRect(0.456, 0.286, 0.008, 6)], bevel: 0, cast: false }), h.rbox(0.3, 0.02, 0.09, 0.004, chrome(), rx, ry + 0.032, 0));
      for (const s of [-1, 1]) { add(h.cyl(0.009, top - ry - 0.05, chrome(), rx + s * 0.11, ry + 0.05, 0, { seg: 16 })); addCeil(h.cyl(0.009, H - top, chrome(), rx + s * 0.11, top, 0, { seg: 16 }), h.cyl(0.035, 0.01, chrome(), rx + s * 0.11, H - 0.01, 0, { seg: 28 })); }
      if (!lite) for (let i = 0; i < 13; i++) for (let j = 0; j < 8; j++) add(h.cyl(0.0032, 0.003, M.dark, rx + (i - 6) * 0.0335, ry - 0.0022, (j - 3.5) * 0.0335, { seg: 6 }));
      // second outlet: a waterfall blade on the back wall
      const cx = -0.27; add(h.rbox(0.3, 0.075, 0.01, 0.003, chrome(), cx, 1.985, zW + 0.005), h.rbox(0.25, 0.022, 0.17, 0.005, chrome(), cx, 2.012, zW + 0.09), h.box(0.23, 0.005, 0.004, M.dark, cx, 2.0145, zW + 0.1745));
      // six square body jets
      for (const x of [0.04, 0.27]) for (const y of [0.72, 1.06, 1.4]) { add(h.rbox(0.1, 0.1, 0.012, 0.004, chrome(), x, y - 0.05, zW + 0.006), h.lathe([[0.036, 0], [0.036, 0.004], [0.032, 0.007], [0, 0.009]], chrome(), x, y, zW + 0.012, { rot: FACE, seg: 32 }), h.lathe([[0.041, 0], [0.041, 0.0006], [0.03, 0.0006]], M.dark, x, y, zW + 0.012, { rot: FACE, seg: 32 })); if (!lite) for (let i = 0; i < 7; i++) { const a = (i * PI) / 3, q = i < 6 ? 0.019 : 0; add(h.cyl(0.0032, 0.003, M.dark, x + Math.cos(a) * q, y + Math.sin(a) * q - 0.0015, zW + 0.02, { rot: FACE, seg: 8 })); } }
      // thermostatic column: three round knobs on one plate
      add(h.panel(h.roundRect(0.105, 0.42, 0.012), 0.012, chrome(), 0.5, 1.1, zW + 0.006, { bevel: 0.003 })); for (const [i, y] of [0.97, 1.1, 1.23].entries()) add(h.lathe([[0.033, 0], [0.033, 0.003], [0.027, 0.004], [0.027, 0.03], [0.0245, 0.0335], [0, 0.034]], chrome(), 0.5, y, zW + 0.012, { rot: FACE, seg: 36 }), h.lathe([[0.037, 0], [0.037, 0.0008], [0.03, 0.0008]], M.dark, 0.5, y, zW + 0.012, { rot: FACE, seg: 36 }), h.rbox(0.003, 0.016, 0.002, 0.0008, i ? M.dark : M.glow, 0.5, y + 0.006, zW + 0.0455));
      // hand shower with metal hose
      const sx = 0.7; add(h.cyl(0.024, 0.008, chrome(), sx, 1.476, zW + 0.004, { rot: FACE, seg: 28 }), h.rbox(0.022, 0.03, 0.05, 0.005, chrome(), sx, 1.465, zW + 0.03), h.tube([[sx, 1.4, zW + 0.05], [sx, 1.5, zW + 0.058], [sx, 1.6, zW + 0.078], [sx, 1.63, zW + 0.09]], 0.0105, chrome(), { seg: 24 }), h.lathe([[0, -0.006], [0.046, -0.005], [0.05, 0], [0.048, 0.006], [0.02, 0.014], [0, 0.015]], chrome(), sx, 1.652, zW + 0.112, { rot: [-1.05, 0, 0], seg: 36 }), h.lathe([[0.04, 0], [0.038, 0.002], [0, 0.002]], M.dark, sx, 1.6475, zW + 0.1185, { rot: [PI - 1.05, 0, 0], seg: 28 }));
      add(h.cyl(0.024, 0.008, chrome(), sx - 0.03, 0.976, zW + 0.004, { rot: FACE, seg: 28 }), h.tube([[sx - 0.03, 0.98, zW + 0.004], [sx - 0.03, 0.98, zW + 0.026], [sx - 0.03, 0.968, zW + 0.036], [sx - 0.03, 0.95, zW + 0.037]], 0.009, chrome(), { seg: 16 }), h.tube([[sx - 0.03, 0.955, zW + 0.037], [sx - 0.032, 0.78, zW + 0.045], [sx - 0.02, 0.62, zW + 0.06], [sx + 0.02, 0.575, zW + 0.07], [sx + 0.055, 0.64, zW + 0.068], [sx + 0.052, 0.9, zW + 0.06], [sx + 0.022, 1.2, zW + 0.052], [sx, 1.4, zW + 0.05]], 0.0062, chrome(), { seg: 90 }));
      // frameless glass: the open end and the closed half of the front; walk in at the front right
      const gh = 2.1, xe = 0.2, gw = xe - xW, o = { cast: false }; add(h.box(gw, gh - 0.03, 0.01, pane(), xW + gw / 2, 0.022, zG, o), h.box(0.01, gh - 0.03, zG - zW, pane(), xG, 0.022, (zG + zW) / 2, o), h.box(0.004, gh - 0.03, 0.011, edge(), xe, 0.022, zG, o), h.box(0.011, gh - 0.03, 0.004, edge(), xG, 0.022, zG + 0.001, o));
      add(h.rbox(gw, 0.014, 0.022, 0.002, chrome(), xW + gw / 2, 0.0115, zG), h.rbox(0.022, 0.014, zG - zW, 0.002, chrome(), xG, 0.0115, (zG + zW) / 2, { grain: 'z' }), h.rbox(xG - xW + 0.011, 0.018, 0.022, 0.003, chrome(), (xG + xW) / 2 + 0.005, gh - 0.009, zG), h.rbox(0.022, 0.018, zG - zW - 0.011, 0.003, chrome(), xG, gh - 0.009, (zG + zW) / 2 - 0.005), h.rbox(0.014, gh - 0.02, 0.022, 0.002, chrome(), xW + 0.006, 0.012, zG), h.rbox(0.022, gh - 0.02, 0.014, 0.002, chrome(), xG, 0.012, zW + 0.006));
      g.userData.light = { x: rx, y: 2.1, z: 0.1, color: '#FFE3C0', i: 1.1 };
      if (lite) return;
      const nx = -0.835; add(...bottle(h, nx, n0, -0.28, 0.2, 0.029, M.ceramic, chrome(), true), ...bottle(h, nx, n0, -0.2, 0.17, 0.027, M.dark, chrome(), true), ...bottle(h, nx, n0, 0.02, 0.14, 0.026, M.ceramic, mat.wood), h.rbox(0.05, 0.022, 0.075, 0.009, M.ceramic, nx, n0 + 0.012, 0.13), h.rbox(0.062, 0.012, 0.095, 0.004, mat.wood, nx, n0, 0.13, { grain: 'z' }), ...bottle(h, nx, n0, 0.27, 0.21, 0.024, M.dark, mat.wood));
      // the water itself: crossed sheets of fine streaks under the panel, one curved sheet from the blade
      const p = [], u = [], quad = (a, b, y0, y1, k) => { const L = Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.5, r = rnd(k, 21), v = rnd(k, 22); for (const [q, y, s] of [[a, y0, 0], [b, y0, L], [b, y1, L], [a, y0, 0], [b, y1, L], [a, y1, 0]]) { p.push(q[0], y, q[1]); u.push(r + s, v + y / 1.15); } };
      for (let i = 0; i < 6; i++) { const z = -0.15 + i * 0.06; quad([rx - 0.23, z], [rx + 0.23, z], 0.014, ry, i); } for (let i = 0; i < 7; i++) { const x = rx - 0.225 + i * 0.075; quad([x, -0.15], [x, 0.15], 0.014, ry, i + 10); }
      for (const [k, wd] of [[30, 0.115], [31, 0.108], [32, 0.1]]) { const at = (t) => [-0.325 + 0.09 * t + (k - 30) * 0.006, 2.015 - 2.0 * t * t]; for (let i = 0; i < 14; i++) { const [z0, y0] = at(i / 14), [z1, y1] = at((i + 1) / 14), w0 = wd * (1 - 0.2 * (i / 14)), w1 = wd * (1 - 0.2 * ((i + 1) / 14)), r = rnd(k, 5); for (const [s, a, b, q] of [[-1, y0, z0, w0], [1, y0, z0, w0], [1, y1, z1, w1], [-1, y0, z0, w0], [1, y1, z1, w1], [-1, y1, z1, w1]]) { p.push(cx + s * q, a, b); u.push(r + s * 0.3, a / 1.15 + r); } } }
      const rg = new T.BufferGeometry(), nor = new Float32Array(p.length); for (let i = 1; i < nor.length; i += 3) nor[i] = 1; rg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); rg.setAttribute('normal', new T.BufferAttribute(nor, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); const rain = still(new T.Mesh(rg, streak())); rain.renderOrder = 3; add(rain);
      const pool = (k) => loop(ring(0.42 * k, 0.33 * k, 0.0128, 2.4, 0.06, -0.02)); add(fade(pool(0.01), pool(0.6), wet(), 0, 0), fade(pool(0.6), pool(1.25), wet()));
    },
  });

  /* ============================ towel rail ============================ */
  C.register({
    id: 'towel-1', t: 'towel', label: 'Chrome towel rail', group: 'Bathroom', order: 97, w: 0.55, d: 0.1, h: 1.35, fixed: true, uses: ['fabric', 'accent'], defaults: { fabric: 'ivory', accent: 'stone' }, names: { fabric: 'Bath towel', accent: 'Hand towel' },
    build({ h, M, mat, add }) {
      const A = [1.325, -0.016], B = [1.235, 0.021];   // rear and front rail: height, z
      for (const s of [-1, 1]) { const x = s * 0.258; add(h.panel(h.roundRect(0.03, 0.17, 0.0145, 8), 0.022, chrome(), x, 1.265, -0.039, { bevel: 0.002 })); for (const [y, z] of [A, B]) add(h.cyl(0.0065, z + 0.046, chrome(), x, y - (z + 0.046) / 2, (z - 0.046) / 2, { rot: FACE, seg: 16 }), h.sphere(0.0105, chrome(), x, y, z, { seg: 16 })); }
      for (const [y, z] of [A, B]) add(h.cyl(0.008, 0.52, chrome(), 0, y - 0.26, z, { rot: [0, 0, PI / 2], seg: 20 }));
      const hang = ([y, z], back, front, r = 0.009) => [[z - r - 0.002, back], [z - r - 0.001, y - 0.12], [z - r, y - 0.012], [z - r * 0.72, y + r * 0.72], [z, y + r], [z + r * 0.72, y + r * 0.72], [z + r, y - 0.012], [z + r + 0.001, y - 0.12], [z + r + 0.002, front]];
      add(drape(h, hang(A, 0.98, 0.885), -0.115, 0.27, 0.0085, mat.fabric, { amp: 0.009, waves: 2.2 }), drape(h, hang(B, 1.0, 0.94), 0.14, 0.2, 0.0085, mat.accent, { amp: 0.009, waves: 1.8, ph: 2 }));
    },
  });

  /* ============================ washing machine niche ============================ */
  C.register({
    id:'washer-1', t:'washer', label:'Washing machine niche', group:'Bathroom', order:96, w:0.60, d:0.45, h:2.05, fixed:true, uses:['wood','fabric','accent'], defaults:{fabric:'ivory',accent:'stone'}, names:{fabric:'Towels',accent:'Second towels'},
    build({ h, M, mat, add, lite }) {
      const W = M.ceramic, S = chrome(), D = M.dark, O = mat.wood, front = [Math.PI/2,0,0];
      const disc = (r,l,m,x,y,z,seg=24) => h.cyl(r,l,m,x,y-l/2,z,{rot:front,seg});
      for (const x of [-0.25,0.25]) for (const z of [-0.17,0.14]) add(h.cyl(0.025,0.02,D,x,0,z,{seg:12}));
      add(h.box(0.58,0.02,0.39,D,0,0.02,-0.02), h.rbox(0.595,0.69,0.41,0.012,W,0,0.04,-0.02));
      add(h.box(0.58,0.002,0.399,D,0,0.73,-0.02), h.rbox(0.595,0.113,0.41,0.012,W,0,0.732,-0.02));
      // Fascia
      add(h.box(0.211,0.076,0.002,D,-0.161,0.751,0.186), h.box(0.207,0.072,0.006,W,-0.161,0.753,0.19));
      add(disc(0.037,0.018,S,0,0.789,0.194), disc(0.031,0.005,W,0,0.789,0.2055));
      add(h.box(0.176,0.046,0.004,D,0.164,0.78,0.187));
      if (!lite) {
        add(h.box(0.042,0.003,0.001,M.glow,0.196,0.802,0.1895,{cast:false}), h.box(0.002,0.01,0.001,D,0,0.808,0.2085));
        for (const x of [0.11,0.164,0.218]) add(disc(0.009,0.005,S,x,0.759,0.1875,12));
        add(disc(0.047,0.002,D,0.211,0.125,0.186), disc(0.045,0.003,W,0.211,0.125,0.1885));
      }
      const door = {rot:front,seg:48};
      add(h.lathe([[0.17,0],[0.173,0.006],[0.171,0.02],[0.164,0.028],[0.144,0.031],[0.136,0.026],[0.134,0.015],[0.134,0],[0.17,0]],S,0,0.42,0.185,door));
      add(h.lathe([[0.134,0],[0.134,0.015],[0.121,0.022],[0.09,0.027],[0.05,0.03],[0,0.031]],D,0,0.42,0.185,door));
      if (!lite) add(h.rbox(0.014,0.084,0.011,0.004,S,0.15,0.378,0.2195));
      add(h.rbox(0.60,0.03,0.45,0.005,M.marble,0,0.87,0));
      // Oak cabinet
      for (const x of [-0.291,0.291]) add(h.box(0.018,0.6,0.24,O,x,1.45,-0.105,{grain:'y'}));
      add(h.box(0.564,0.6,0.02,O,0,1.45,-0.212,{grain:'y'}));
      for (const y of [1.45,1.741,2.032]) add(h.box(0.564,0.018,0.232,O,0,y,-0.101,{grain:'x'}));
      add(h.box(0.53,0.004,0.009,M.glow,0,1.446,-0.012,{cast:false}));
      if (lite) return;
      const fold = (x, y, z, w, d, m) => add(folded(h, x, y, z, w, 0.044, d, m));
      for (const s of [-1,1]) for (let i=0;i<(s<0?3:2);i++)
        fold(s*0.138,1.468+i*0.045,-0.095,0.245-i*0.006,0.194-i*0.004,(i+(s>0?1:0))%2?mat.accent:mat.fabric);
      for (const x of [-0.22,-0.115,-0.01]) add(roll(h,x,1.759,-0.096,0.05,0.19,x===-0.115?mat.accent:mat.fabric));
      add(h.box(0.19,0.123,0.17,O,0.165,1.759,-0.1), h.box(0.198,0.015,0.178,O,0.165,1.882,-0.1));
      add(...bottle(h,-0.196,0.9,-0.128,0.185,0.034,M.dark,S,true));
      fold(0.125,0.9,0.038,0.205,0.156,mat.fabric);
    },
  });

  /* ============================ walk-in shower of the small bath ============================ */
  C.register({
    id:'shower-1', t:'shower', label:'Walk-in shower', group:'Bathroom', order:93, w:1.22, d:0.74, h:2.08, fixed:true,
    build({ h, M, add, lite }) {
      const S = chrome(), B = M.marble, X = [0,0,Math.PI/2], Z = [Math.PI/2,0,0];
      const rod = (r,l,x,y,z,rot,seg=24) => h.cyl(r,l,S,x,y-l/2,z,{rot,seg});
      add(h.rbox(1.22,0.015,0.05,0.004,B,0,0,0.345), h.box(0.6,0.005,0.06,S,0,0,-0.287), h.box(0.574,0.001,0.019,M.dark,0,0.005,-0.287));
      add(h.box(0.68,1.982,0.008,pane(),-0.26,0.018,0.345,{cast:false}), h.box(0.004,1.982,0.009,edge(),0.08,0.018,0.345,{cast:false}));
      add(h.box(0.03,1.985,0.022,S,-0.595,0.015,0.345), h.box(0.68,0.003,0.016,S,-0.26,0.015,0.345));
      add(h.box(0.012,0.036,0.022,S,0.086,1.962,0.345),rod(0.008,0.51,0.347,1.98,0.345,X),rod(0.021,0.03,0.595,1.98,0.345,X));
      for (const z of [0.338,0.352]) add(h.box(0.022,0.036,0.006,S,0.069,1.962,z));
      // Mixer and wall unions
      const x = -0.12, z = -0.294;
      add(rod(0.021,0.19,x,1.05,z,X));
      for (const s of [-1,1]) {
        const u = x+s*0.075, v = x+s*0.115;
        add(rod(0.031,0.009,u,1.05,-0.3655,Z),rod(0.014,0.052,u,1.05,-0.335,Z),rod(0.023,0.04,v,1.05,z,X));
        if (!lite) for (let i=0;i<24;i++) {
          const a = i*Math.PI/12;
          add(rod(0.0014,0.03,v,1.05+0.023*Math.cos(a),z+0.023*Math.sin(a),X,5));
        }
      }
      add(h.cyl(0.01,0.904,S,x,1.066,z),rod(0.023,0.008,x,1.865,-0.366,Z),rod(0.009,0.068,x,1.865,-0.328,Z));
      add(h.tube([[x,1.97,z],[x,2.037,-0.276],[x,2.065,-0.234],[x,2.065,-0.17],[x,2.065,-0.095],[x,2.065,-0.05],[x,2.045,-0.015],[x,2.003,0],[x,1.966,0]],0.01,S,{seg:36}));
      add(h.lathe([[0,0],[0.123,0],[0.125,0.002],[0.125,0.008],[0.122,0.009],[0.025,0.013],[0.02,0.022],[0,0.022]],S,x,1.946,0,{seg:48}));
      if (!lite) for (const n of [6,12,18,24]) for (let i=0;i<n;i++) {
        const a = i*2*Math.PI/n, r = n*0.0045;
        add(h.cyl(0.002,0.002,M.dark,x+r*Math.cos(a),1.944,r*Math.sin(a),{seg:6}));
      }
      // Slider, handset and hose
      add(h.cyl(0.017,0.05,S,x,1.495,z),rod(0.009,0.09,-0.075,1.52,z,X),h.cyl(0.018,0.032,S,-0.03,1.504,z));
      add(h.cyl(0.012,0.186,S,-0.03,1.45,z,{rot:[0.25,0,0]}));
      add(rod(0.047,0.018,-0.03,1.66,-0.264,[1.82,0,0]),rod(0.042,0.003,-0.03,1.6574,-0.2538,[1.82,0,0]));
      if (!lite) add(h.tube([[-0.03,1.455,-0.317],[0.023,1.28,-0.247],[0.071,0.94,-0.192],[0.048,0.685,-0.19],[-0.027,0.62,-0.21],[-0.102,0.69,-0.247],[x,0.91,-0.284],[x,1.034,z]],0.006,S,{seg:48}));
      // Recessed light
      add(h.box(0.384,0.264,0.035,B,0.33,1.138,-0.3525));
      for (const y of [1.12,1.402]) add(h.rbox(0.42,0.018,0.08,0.003,B,0.33,y,-0.33));
      for (const u of [0.129,0.531]) add(h.rbox(0.018,0.264,0.08,0.003,B,u,1.138,-0.33));
      add(h.box(0.35,0.004,0.008,M.glow,0.33,1.397,-0.327,{cast:false}), fade([[0.14,1.4,-0.3335],[0.52,1.4,-0.3335]],[[0.14,1.15,-0.3335],[0.52,1.15,-0.3335]]));
      if (!lite) {
        add(...bottle(h,0.258,1.138,-0.303,0.19,0.029,M.ceramic,S));
        add(...bottle(h,0.345,1.138,-0.303,0.152,0.026,M.dark,S));
      }
    },
  });
})();
