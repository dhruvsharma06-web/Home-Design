/* B4 — the kitchens from the owner's three photo-real images. One design, three finishes: mat.kGlass (wall units) and mat.kWood (base units) follow the floor.
   Registers kitchen-run, kitchen-return, kitchen-island, kitchen-tall. Needs catalog.js. */
(function () {
  const T = window.THREE, C = window.B4Catalog; if (!T || !C) return;
  const h = C.h;

  /* ============================ heights (m), read off the images ============================ */
  const TOP = 0.88, TH = 0.04, PL = 0.1, DT = 0.815;                       // worktop top + thickness, plinth, top of the shutters (dark shadow line above)
  const DRAWERS = [[0.684, DT], [0.509, 0.643], [PL, 0.471]];              // three drawers, 4 cm black gola channels between them
  const WB = 1.45, WS = 1.735, WT = 2.25, PR = 0.034, WD = 0.34;           // wall units: bottom, bottom of the short ones, top, black bottom profile, depth

  /* ============================ one small atlas for everything that is not laminate, glass or marble ============================
     Blacks are "metal" with a very dark colour and carry their own occlusion, so they stay black instead of mirroring the sky indoors.
     Flat swatches [colour, roughness, metalness, occlusion = 1] and a few drawn faces, so a whole kitchen of props is a single draw call. */
  const SW = { joint: ['#0c0b0b', 0.9, 0.9, 0], black: ['#2a2827', 0.5, 0.85, 0.45], glassK: ['#1d1d1f', 0.12, 1, 0.28], iron: ['#2a2a2b', 0.6, 0.8, 0.6], chrome: ['#dfe0e1', 0.16, 0.82], steel: ['#cfd1d3', 0.3, 0.75], steelD: ['#909395', 0.42, 0.7], brass: ['#c5a259', 0.32, 0.9], white: ['#f4f2ed', 0.28, 0], soil: ['#34271c', 1, 0], oak: ['#b67c45', 0.6, 0], oak2: ['#9a6433', 0.65, 0], oil: ['#c08d0c', 0.12, 0],
    g1: ['#3d7319', 0.5, 0], g2: ['#548c22', 0.5, 0], g3: ['#275213', 0.55, 0], g4: ['#74a332', 0.5, 0], stem: ['#5e7f35', 0.8, 0], frame: ['#544d48', 0.55, 0.3, 0.6], rubber: ['#141414', 0.8, 0], plate: ['#ebe6dc', 0.22, 0], clay: ['#a89a88', 0.6, 0] };
  const KEYS = Object.keys(SW), AW = 1024, AH = 512;
  const TX = { board: [0, 40, 128, 256, 0.55, 0], flue: [136, 40, 128, 256, 0.34, 0.45], mw: [272, 40, 512, 320, 0.16, 0.25, 0.45], nutA: [792, 40, 128, 128, 0.8, 0], nutB: [792, 176, 128, 128, 0.8, 0], hood: [272, 368, 512, 48, 0.12, 0.3, 0.45], bowl: [792, 312, 64, 128, 0.38, 0.5, 0.5] };
  const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
  let ATLAS = null, HALO = null;
  function canvas(w, hh) { const c = document.createElement('canvas'); c.width = w; c.height = hh; return [c, c.getContext('2d')]; }
  function atlas() {
    if (ATLAS) return ATLAS; const [c, g] = canvas(AW, AH), [c2, q] = canvas(AW, AH), r = rng(7), orm = (ro, me, ao = 1) => `rgb(${[ao, ro, me].map((v) => Math.round(v * 255))})`;
    const R = (k) => { const t = TX[k]; q.fillStyle = orm(t[4], t[5], t[6]); q.fillRect(t[0] - 4, t[1] - 4, t[2] + 8, t[3] + 8); return t; }, fill = (s, ...a) => { g.fillStyle = s; g.fillRect(...a); };
    KEYS.forEach((k, i) => { const [col, ro, me, ao] = SW[k]; fill(col, i * 32, 0, 32, 32); q.fillStyle = orm(ro, me, ao); q.fillRect(i * 32, 0, 32, 32); });
    { const [x, y, w, d] = R('board'); ['#c08a50', '#b0763d', '#c79259', '#b88148'].forEach((s, i) => fill(s, x + (i * w) / 4, y, w / 4, d)); for (let i = 0; i < 150; i++) { g.globalAlpha = 0.05 + r() * 0.13; fill(r() > 0.4 ? '#7a4a1e' : '#e0b27a', x + r() * w, y, 0.6 + r() * 1.6, d); } g.globalAlpha = 1; for (let i = 1; i < 4; i++) fill('rgba(90,52,20,.55)', x + (i * w) / 4 - 0.5, y, 1, d); }
    { const [x, y, w, d] = R('flue'), l = g.createLinearGradient(x, 0, x + w, 0); [[0, '#8f9193'], [0.16, '#b9bbbd'], [0.5, '#d2d4d6'], [0.72, '#eceded'], [1, '#a3a5a7']].forEach(([a, s]) => l.addColorStop(a, s)); fill(l, x, y, w, d); g.globalAlpha = 0.06; for (let i = 0; i < d; i += 1) fill(r() > 0.5 ? '#ffffff' : '#606366', x, y + i, w, 1); g.globalAlpha = 1; fill('#7c7e80', x + 54, y + d * 0.8, 20, 2); }
    { const [x, y, w, d] = R('mw'); fill('#161617', x, y, w, d); fill('#0c0c0d', x + 10, y + 12, 352, d - 24); fill('#2b2c2e', x + 62, y + 70, 250, 172); fill('#383a3c', x + 70, y + 78, 234, 156); fill('#0f0f10', x + 396, y + 12, 106, d - 24); fill('#241a08', x + 416, y + 28, 66, 26); g.fillStyle = '#ffb54a'; g.font = 'bold 19px monospace'; g.fillText('12:30', x + 421, y + 48); g.fillStyle = '#a9abad'; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) g.fillRect(x + 420 + j * 25, y + 76 + i * 23, 10, 4); for (const j of [0, 1]) { g.beginPath(); g.arc(x + 432 + j * 36, y + 262, 11, 0, 7); g.fillStyle = '#c9cbcd'; g.fill(); } fill('#8a8c8e', x + 168, y + 286, 40, 4); }
    for (const [k, base, cols] of [['nutA', '#b99a6c', ['#e2cda4', '#d3b583', '#efdfbf', '#a98452']], ['nutB', '#8a5220', ['#c98a3c', '#a8682a', '#dba657', '#7c4517']]]) { const [x, y, w, d] = R(k); fill(base, x, y, w, d); g.save(); g.beginPath(); g.rect(x, y, w, d); g.clip(); for (let i = 0; i < 420; i++) { g.fillStyle = cols[i % 4]; g.beginPath(); g.ellipse(x + r() * w, y + r() * d, 6, 3.4, r() * 3.1, 0, 7); g.fill(); g.strokeStyle = 'rgba(60,34,12,.4)'; g.lineWidth = 0.8; g.stroke(); } g.restore(); }
    { const [x, y, w, d] = R('hood'); fill('#0b0b0c', x, y, w, d); g.fillStyle = '#eef2f4'; for (let i = 0; i < 5; i++) g.fillRect(x + w / 2 - 34 + i * 15, y + 22, 7, 5); }
    { const [x, y, w, d] = R('bowl'), l = g.createLinearGradient(0, y, 0, y + d); [[0, '#c9cbcd'], [0.12, '#8d9092'], [0.75, '#6f7274'], [1, '#85888a']].forEach(([a, s]) => l.addColorStop(a, s)); fill(l, x, y, w, d); }
    const mk = (cv, srgb) => { const t = new T.CanvasTexture(cv); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }, rm = mk(c2);
    return (ATLAS = new T.MeshStandardMaterial({ map: mk(c, true), aoMap: rm, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1 }));
  }
  /** point a part's UVs at an atlas swatch, or stretch a drawn face over its x/y extent */
  function px(m, n) {
    const uv = m.geometry.attributes.uv, t = TX[n];
    if (!t) { const u = (KEYS.indexOf(n) * 32 + 16) / AW, v = 1 - 16 / AH; for (let i = 0; i < uv.count; i++) uv.setXY(i, u, v); return m; }
    m.geometry.computeBoundingBox(); const { min: a, max: b } = m.geometry.boundingBox, p = m.geometry.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (t[0] + 1 + ((p.getX(i) - a.x) / (b.x - a.x)) * (t[2] - 2)) / AW, 1 - (t[1] + 1 + (1 - (p.getY(i) - a.y) / (b.y - a.y)) * (t[3] - 2)) / AH); return m;
  }

  /* LED wash: multiplies what is behind it (light x marble), so the veins stay visible by day and night. Left half of the map = strip, right half = spot. */
  function haloMat() {
    if (HALO) return HALO; const [c, g] = canvas(256, 128), im = g.createImageData(256, 128);
    for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) { const t = y / 127, i = (y * 256 + x) * 4; let f; if (x < 128) { const e = Math.min(1, x / 120); f = (0.52 * Math.exp(-t * 13) + 0.48 * Math.exp(-t * 2)) * (1 - t) ** 1.8 * (e * e * (3 - 2 * e)) ** 2; } else { const dx = (x - 192) / 63.5; f = Math.exp(-dx * dx * 2.2) * Math.exp(-t * 1.1) * (1 - t) ** 2 * Math.max(0, 1 - dx * dx) ** 2; } im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.round(255 * (f <= 0.0031308 ? 12.92 * f : 1.055 * f ** (1 / 2.4) - 0.055)); im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
    const HDR = new T.Color(6.6, 4.7, 2.7), LDR = new T.Color(0.62, 0.43, 0.22);
    HALO = new T.MeshBasicMaterial({ map: t, color: HDR.clone(), transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
    HALO.onBeforeRender = (r) => HALO.color.copy(r.getRenderTarget() ? HDR : LDR); return HALO;      // without post-processing the blend happens in sRGB, where the same factor would burn out
  }
  /** wash on a vertical face: from yTop downwards. fade: 1 = left end spills out softly, 2 = right end; dim: skip the bright start */
  function halo(x0, x1, yTop, hh, z, spot, fade = 0, dim = 0) { const E = Math.min(0.16, (x1 - x0) / 2 - 0.001), g = new T.PlaneGeometry(1, hh, spot ? 1 : 3, 1), p = g.attributes.position, uv = g.attributes.uv, X = spot ? [x0, x1] : [x0 - (fade & 1 ? E * 0.6 : 0), x0 + E, x1 - E, x1 + (fade & 2 ? E * 0.6 : 0)]; for (let i = 0; i < p.count; i++) { const k = i % X.length; p.setX(i, X[k]); uv.setX(i, spot ? 0.502 + k * 0.496 : (k === 0 && fade & 1) || (k === 3 && fade & 2) ? 0.002 : 0.49); if (uv.getY(i) > 0.5) uv.setY(i, 1 - dim); } const m = new T.Mesh(g, haloMat()); m.position.set(0, yTop - hh / 2, z); m.castShadow = false; return m; }

  /* ============================ geometry of the small things ============================ */
  /** skin through outlines [[x, z], …] from the rim down, closed at the bottom, faces inwards: bowls */
  function loft(rings, mat, x, y, z) { const n = rings[0][0].length, P = [], I = []; rings.forEach(([o, yy]) => o.forEach(([a, b]) => P.push(a, yy, b))); for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j, c = a + n, d = b + n; I.push(a, c, b, b, c, d); }
    const l = rings.length - 1, ct = P.length / 3; P.push(0, rings[l][1] - 0.004, 0); for (let i = 0; i < n; i++) I.push(l * n + i, ct, l * n + ((i + 1) % n)); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return h.mesh(g, mat, x, y, z); }
  /** all the leaves of a plant in one mesh. L: [{ p, d (direction), n (face normal), l, w, c }] folded along the midrib, both sides drawn */
  function leaves(L) { const P = [], N = [], U = [], V = (a) => new T.Vector3(...a), tri = (a, b, c, u) => { const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); for (const [s, t] of [[1, [a, b, c]], [-1, [a, c, b]]]) t.forEach((v) => { P.push(v.x, v.y, v.z); N.push(n.x * s, n.y * s, n.z * s); U.push(u, 1 - 16 / AH); }); };
    for (const q of L) { const d = V(q.d).normalize(), s = d.clone().cross(V(q.n)).normalize(), n = s.clone().cross(d), a = V(q.p), at = (t, w, up) => a.clone().addScaledVector(d, t * q.l).addScaledVector(s, w * q.w).addScaledVector(n, up * q.w), tip = at(1, 0, -0.2), u = (KEYS.indexOf(q.c) * 32 + 16) / AW; if (q.thin) { tri(at(0, -0.5, 0), at(0, 0.5, 0), at(1, 0, 0), u); continue; } for (const k of [-1, 1]) { const e = at(0.32, k * 0.5, 0.2), f = at(0.7, k * 0.4, 0.14); tri(a, e, f, u); tri(a, f, tip, u); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); const m = new T.Mesh(g, atlas()); m.castShadow = true; m.receiveShadow = true; return m; }
  const GREENS = ['g1', 'g2', 'g3', 'g1', 'g4', 'g2'];
  /** upright kitchen herb: opposite leaves on arching stems. zMin keeps it off the backsplash */
  function herb(x, y, z, H, R, n, leaf, seed, zMin) { const r = rng(seed), L = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), len = 0.62 + 0.38 * r(), out = R * Math.sqrt((i + 0.5) / n) * 0.85, at = (t) => [x + Math.cos(a) * out * t ** 1.4, y + H * len * t * (1 - 0.18 * (out / R) * t), Math.max(zMin, z + Math.sin(a) * out * t ** 1.4)]; let p = at(0);
      for (let k = 1; k <= 7; k++) { const q = at(k / 7), d = q.map((v, j) => v - p[j]); L.push({ p, d, n: [Math.sin(a), 0.1, -Math.cos(a) + 0.01], l: Math.hypot(...d), w: 0.004, c: 'stem', thin: true }); if (k > 1) for (const s of [0, Math.PI]) { const b = k * 1.57 + a + s, up = 0.55 + 0.5 * (k / 7); L.push({ p: q, d: [Math.cos(b), up, Math.sin(b)], n: [-Math.cos(b) * 0.5, 1, -Math.sin(b) * 0.5], l: leaf * (1.1 - 0.05 * k) * (0.8 + 0.4 * r()), w: leaf * 0.52, c: GREENS[(i + k) % 6] }); } if (k === 7) L.push({ p: q, d: [r() - 0.5, 1.6, r() - 0.5], n: [1, 0.2, 0.3], l: leaf * 0.9, w: leaf * 0.42, c: 'g4' }); p = q; } }
    return leaves(L.map((q) => { const e = q.p[2] + (q.d[2] / Math.hypot(...q.d)) * q.l; if (!q.thin && e < zMin) q.d = [q.d[0], q.d[1], Math.abs(q.d[2]) * 0.3]; return q; })); }
  /** pothos: a dome of leaves over the pot and trails that fall in front of the niche */
  function trailing(x, y, z, seed) { const r = rng(seed), L = [], leaf = (p, d, s = 1) => L.push({ p, d, n: [d[0] * 0.4 + (r() - 0.5) * 0.5, 0.7, 0.8], l: (0.036 + r() * 0.016) * s, w: (0.027 + r() * 0.01) * s, c: GREENS[Math.floor(r() * 6)] });
    for (let i = 0; i < 170; i++) { const a = r() * 6.283, e = Math.asin(r() * 1.15 - 0.15), c = Math.cos(e), R = 0.075 + r() * 0.03, d = [Math.cos(a) * c, Math.sin(e), Math.sin(a) * c]; L.push({ p: [x + d[0] * R, y + 0.015 + d[1] * R * 1.35, z + Math.max(-0.032, d[2] * R)], d: [d[0] * 0.9 + (r() - 0.5) * 0.7, -0.75 + (r() - 0.5) * 0.4, Math.max(0.1, d[2]) * 0.7 + 0.1], n: [d[0], d[1] + 0.35, Math.max(0.1, d[2]) + 0.35], l: 0.036 + r() * 0.014, w: 0.028 + r() * 0.008, c: d[1] < 0.1 && r() > 0.4 ? 'g3' : GREENS[Math.floor(r() * 6)] }); }   // shingled dome
    for (let i = 0; i < 11; i++) { const a = -0.25 + (i / 10) * 3.6, len = 0.13 + 0.24 * (0.5 + 0.5 * Math.sin(i * 2.3)), o = 0.075 + r() * 0.03, bx = Math.cos(a) * o, bz = Math.max(0.055, Math.sin(a) * o * 0.8); let p = [x + bx * 0.6, y + 0.02, z + bz * 0.6]; const n = Math.round(len / 0.02); for (let k = 1; k <= n; k++) { const t = k / n, q = [x + bx * (1 - 0.25 * t) + Math.sin(k * 0.9 + i) * 0.008, y + 0.02 - len * t, z + bz + 0.01 * Math.sin(k + i)]; L.push({ p, d: q.map((v, j) => v - p[j]), n: [0, 0, 1], l: Math.hypot(...q.map((v, j) => v - p[j])), w: 0.003, c: 'stem', thin: true }); leaf(q, [(k % 2 ? 1 : -1) * 0.8, -0.7, 0.45], 1 - 0.3 * t); p = q; } }
    return leaves(L); }

  /** soft-edged box with a single chamfer: at 1 to 3 mm it reads the same as h.rbox for a fifth of the triangles */
  const soft = (w, hh, d, r, mat, x, y, z, o) => { const G = window.ADDONS && window.ADDONS.RoundedBoxGeometry; return G ? h.mesh(new G(w, hh, d, 1, Math.min(r, w / 2 - 0.001, hh / 2 - 0.001, d / 2 - 0.001)), mat, x, y + hh / 2, z, o) : h.box(w, hh, d, mat, x, y, z, o); };

  /** drawing kit bound to one item */
  function kit(ctx) {
    const { add, M, mat } = ctx, A = atlas(), K = {
      bx: (n, w, hh, d, x, y, z, o) => add(px(h.box(w, hh, d, A, x, y, z, o), n)),
      rb: (n, w, hh, d, r, x, y, z, o) => add(px(soft(w, hh, d, r, A, x, y, z, o), n)),
      cy: (n, r, hh, x, y, z, o) => add(px(h.cyl(r, hh, A, x, y, z, { seg: 20, ...o }), n)),
      la: (n, pts, x, y, z, seg = 24) => add(px(h.lathe(pts, A, x, y, z, { seg }), n)),
      tb: (n, pts, r, seg = 24, closed) => add(px(h.tube(pts, r, A, { seg, closed }), n)),
      clear: (m) => { m.castShadow = false; return add(m); },
      glow: (w, x, y, z, hh = 0.008, d = 0.012) => add(h.box(w, hh, d, M.glow, x, y, z, { cast: false })),
      /** laminate shutter between two lines, 3 mm joints, horizontal grain */
      sh: (x0, x1, y0, y1, zf) => add(h.box(x1 - x0 - 0.003, y1 - y0 - 0.003, 0.018, mat.kWood, (x0 + x1) / 2, y0 + 0.0015, zf - 0.009, { grain: 'x' })),
      /** black filler just behind the face of an upright joint, so it reads dark in any light */
      jt: (x, y0, y1, zf) => K.bx('joint', 0.004, y1 - y0, 0.016, x, y0, zf - 0.0095),
      /** back-painted glass shutter with a thin black edge */
      gl: (x0, x1, y0, y1, zf) => { K.bx('joint', x1 - x0, y1 - y0, 0.018, (x0 + x1) / 2, y0, zf - 0.0105); add(h.box(x1 - x0 - 0.007, y1 - y0 - 0.007, 0.005, mat.kGlass, (x0 + x1) / 2, y0 + 0.0035, zf - 0.0025)); },
      /** row of base fronts. mods: [[share, 'd' door | 's' three drawers | 'g' drawer line over a door | 'p' plain], …] */
      fronts: (x0, x1, zf, mods) => { const S = mods.reduce((s, m) => s + m[0], 0), X = [x0]; mods.forEach((m) => X.push(X[X.length - 1] + (m[0] / S) * (x1 - x0)));
        K.bx('black', x1 - x0 - 0.01, TOP - TH - PL, 0.004, (x0 + x1) / 2, PL, zf - 0.042);
        X.slice(1, -1).forEach((x) => K.jt(x, PL, DT, zf));
        mods.forEach(([, k], i) => { const a = X[i], b = X[i + 1]; if (k === 's') { DRAWERS.forEach(([p, q]) => K.sh(a, b, p, q, zf)); for (const y of [0.643, 0.471]) K.bx('black', b - a - 0.004, 0.003, 0.03, (a + b) / 2, y, zf - 0.022); } else if (k === 'g') { K.sh(a, b, DRAWERS[0][0], DT, zf); K.bx('black', b - a - 0.004, 0.003, 0.03, (a + b) / 2, 0.643, zf - 0.022); K.sh(a, (a + b) / 2, PL, 0.643, zf); K.sh((a + b) / 2, b, PL, 0.643, zf); K.jt((a + b) / 2, PL, 0.643, zf); } else K.sh(a, b, PL, DT, zf); }); return X; },
      /** plinth, floor and finished ends of a base unit */
      base: (x0, x1, z0, z1, ends = 3) => { const w = x1 - x0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2; K.bx('black', w - 0.03, PL, z1 - z0 - 0.05, xc, 0, zc - 0.025); K.bx('black', w - 0.02, 0.014, z1 - z0 - 0.024, xc, PL, zc - 0.01); for (const s of [-1, 1]) if (ends & (s < 0 ? 1 : 2)) add(h.box(0.018, TOP - TH - PL, z1 - z0 - 0.021, mat.kWood, s < 0 ? x0 + 0.009 : x1 - 0.009, PL, zc - 0.0105, { grain: 'z' })); },
      top: (w, d, x, z, holes) => add(h.slab(h.roundRect(w, d, 0.007, 3), TH, M.marble, x, TOP - TH, z, { bevel: 0.005, holes })),
    }; return K;
  }

  /* ============================ appliances ============================ */
  const SK = { w: 0.66, d: 0.4 };
  function sink(K, add, x, z) { const A = atlas(), R = h.roundRect, bw = 0.298, bd = 0.335, bowl = R(bw, bd, 0.035, 6);
    add(px(h.slab(R(SK.w, SK.d, 0.014, 4), 0.0035, A, x, TOP, z, { bevel: 0.0012, holes: [-1, 1].map((s) => bowl.map(([a, b]) => [a + s * 0.158, b])) }), 'steel'));
    for (const s of [-1, 1]) { const bx = x + s * 0.158; add(px(loft([[bowl, 0.003], [R(bw - 0.006, bd - 0.006, 0.033, 6), -0.006], [R(bw - 0.014, bd - 0.014, 0.032, 6), -0.145], [R(bw - 0.026, bd - 0.026, 0.03, 6), -0.168], [R(bw - 0.06, bd - 0.06, 0.025, 6), -0.178]], A, bx, TOP, z), 'bowl')); K.cy('chrome', 0.04, 0.003, bx, TOP - 0.1815, z); K.cy('iron', 0.027, 0.004, bx, TOP - 0.1812, z); } }
  function tap(K, x, z) { const y = TOP, a = 0.082, dx = -0.42, dz = 0.907, P = [[x, y + 0.1, z], [x, y + 0.2, z], [x, y + 0.315, z]]; for (let i = 1; i <= 10; i++) { const t = (i / 10) * Math.PI, o = a * (1 - Math.cos(t)); P.push([x + dx * o, y + 0.32 + Math.sin(t) * a, z + dz * o]); } const e = P[P.length - 1]; P.push([e[0], e[1] - 0.03, e[2]]);
    K.cy('chrome', 0.026, 0.006, x, y, z); K.cy('chrome', 0.0195, 0.13, x, y + 0.005, z); K.tb('chrome', P, 0.0115, 44); K.cy('chrome', 0.0135, 0.09, e[0], e[1] - 0.115, e[2], { r2: 0.0145 }); K.cy('iron', 0.0115, 0.003, e[0], e[1] - 0.118, e[2]);
    K.cy('chrome', 0.0125, 0.048, x + 0.03, y + 0.046, z, { rot: [0, 0, Math.PI / 2] }); K.rb('chrome', 0.008, 0.078, 0.01, 0.003, x + 0.047, y + 0.07, z); }
  function hob(K, x, z) { const y = TOP; K.rb('glassK', 0.58, 0.009, 0.41, 0.003, x, y, z);
    for (const [dx, dz, r] of [[-0.19, 0, 0.044], [0, -0.05, 0.03], [0.19, 0, 0.044]]) { const cx = x + dx, cz = z + dz, R = r * 1.95, t = y + 0.009;
      K.cy('steelD', r * 1.35, 0.005, cx, t, cz); K.la('steel', [[r * 1.02, 0], [r * 1.06, 0.006], [r, 0.014], [r * 0.8, 0.016]], cx, t + 0.004, cz, 28); K.cy('brass', r * 0.86, 0.005, cx, t + 0.018, cz, { seg: 28 }); K.cy('iron', r * 0.8, 0.006, cx, t + 0.022, cz, { r2: r * 0.72, seg: 28 });
      const ring = []; for (let i = 0; i < 12; i++) ring.push([cx + Math.cos(i * 0.5236) * R, t + 0.004, cz + Math.sin(i * 0.5236) * R]); K.tb('iron', ring, 0.0045, 32, true);
      for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a), o = { rot: [0, -a, 0] }; K.bx('iron', 0.008, 0.042, 0.03, cx + c * R, t, cz + s * R, o); K.bx('iron', R * 0.62, 0.012, 0.0075, cx + c * R * 0.7, t + 0.032, cz + s * R * 0.7, o); } }
    for (const k of [-1, 0, 1]) { K.cy('steelD', 0.0175, 0.003, x + k * 0.085, y + 0.009, z + 0.158); K.cy('chrome', 0.014, 0.02, x + k * 0.085, y + 0.011, z + 0.158, { r2: 0.0125 }); } }
  function hood(K, add, x, zb) { const y = WB - 0.058, d = 0.42; K.bx('steel', 0.222, WS - y - 0.04, 0.25, x, y + 0.045, zb + 0.125); add(px(h.box(0.222, WS - y - 0.045, 0.002, atlas(), x, y + 0.045, zb + 0.2515), 'flue'));
    K.rb('glassK', 0.57, 0.044, d, 0.003, x, y + 0.002, zb + d / 2); K.bx('steel', 0.55, 0.004, d - 0.03, x, y, zb + d / 2); add(px(h.box(0.566, 0.04, 0.0015, atlas(), x, y + 0.004, zb + d + 0.0006), 'hood'));
    for (const s of [-1, 1]) add(h.cyl(0.022, 0.003, K.M.glow, x + s * 0.11, y - 0.002, zb + 0.14, { seg: 20, cast: false })); for (const s of [-1, 1]) add(halo(x + s * 0.115 - 0.18, x + s * 0.115 + 0.18, y, 0.42, zb + 0.0024 + (s > 0 ? 0.0006 : 0), true)); }
  function microwave(K, add, x0, x1, y, zf) { const w = Math.min(0.47, x1 - x0 - 0.024), x = (x0 + x1) / 2, H = 0.295, d = 0.32; K.rb('black', w, H, d, 0.004, x, y + 0.006, zf - d / 2 - 0.002); K.bx('rubber', w - 0.06, 0.006, d - 0.06, x, y, zf - d / 2); add(px(h.box(w - 0.004, H - 0.004, 0.002, atlas(), x, y + 0.008, zf - 0.001), 'mw'));
    const hx = x - w / 2 + w * 0.742; K.rb('steel', 0.024, H * 0.86, 0.01, 0.003, hx, y + 0.006 + H * 0.07, zf + 0.024); for (const s of [0.14, 0.83]) K.bx('steelD', 0.012, 0.012, 0.022, hx, y + H * s, zf + 0.01); }

  /* ============================ props ============================ */
  const potPlain = (r, H) => [[0, 0], [r * 0.74, 0], [r * 0.8, 0.006], [r * 0.97, H * 0.75], [r, H], [r * 0.93, H], [r * 0.9, H - 0.012], [0, H - 0.014]];
  const potRibbed = (r, H) => { const P = [[0, 0], [r * 0.74, 0]]; for (let i = 0; i <= 13; i++) { const t = i / 13, R = r * (0.8 + 0.2 * Math.sin(t * 1.9)); P.push([R, 0.004 + t * (H - 0.012)], [R - 0.0022, 0.004 + (t + 0.04) * (H - 0.012)]); } P.push([r * 0.95, H], [r * 0.88, H], [r * 0.86, H - 0.012], [0, H - 0.014]); return P; };
  function board(K, add, x, z, lean) { const P = [], w = 0.107, H = 0.315, r = 0.022, arc = (cx, cy, R, a0, a1, n = 6) => { for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } }, Q = Math.PI / 2;
    arc(w - r, r, r, -Q, 0); arc(w - r, H - r, r, 0, Q); arc(0.047, H + 0.024, 0.024, 3 * Q, Math.PI + 0.12); arc(0, 0.424, 0.027, -0.35, Math.PI + 0.35, 14); arc(-0.047, H + 0.024, 0.024, -0.12, -Q); arc(-w + r, H - r, r, Q, 2 * Q); arc(-w + r, r, r, 2 * Q, 3 * Q);
    const hole = []; for (let i = 0; i < 14; i++) hole.push([Math.cos(-i * 0.4488) * 0.0085, 0.424 + Math.sin(-i * 0.4488) * 0.0085]); add(px(h.panel(P, 0.019, atlas(), x, TOP, z, { bevel: 0.003, holes: [hole], rot: [-lean, 0, 0] }), 'board')); }
  function jar(K, x, z, H, fill, nut, M) { K.clear(h.lathe([[0, 0.002], [0.044, 0.002], [0.05, 0.01], [0.05, H - 0.045], [0.041, H - 0.024], [0.041, H - 0.012]], M.glass, x, TOP, z, { seg: 28 })); K.clear(h.lathe([[0.0505, 0.01], [0.0508, 0.012], [0.0505, 0.014]], M.glass, x, TOP, z, { seg: 28 })); K.cy(nut, 0.046, fill, x, TOP + 0.005, z, { r2: 0.0455, seg: 24 }); K.cy('steel', 0.0445, 0.02, x, TOP + H - 0.02, z, { seg: 28 }); K.cy('steelD', 0.0425, 0.005, x, TOP + H - 0.025, z, { seg: 28 }); }
  function bottle(K, x, z, M) { K.la('oil', [[0, 0.004], [0.031, 0.004], [0.0335, 0.01], [0.0335, 0.158], [0, 0.158]], x, TOP, z); K.clear(h.lathe([[0.0336, 0.158], [0.0338, 0.178], [0.03, 0.2], [0.014, 0.222], [0.0125, 0.25]], M.glass, x, TOP, z, { seg: 24 })); K.cy('rubber', 0.0155, 0.022, x, TOP + 0.246, z); K.cy('rubber', 0.02, 0.004, x, TOP + 0.268, z); K.tb('steelD', [[x, TOP + 0.27, z], [x, TOP + 0.3, z], [x + 0.004, TOP + 0.33, z + 0.012]], 0.0042, 8); }
  function crock(K, x, z) { K.la('white', [[0, 0], [0.058, 0], [0.064, 0.008], [0.066, 0.06], [0.062, 0.15], [0.06, 0.168], [0.063, 0.178], [0.061, 0.184], [0.056, 0.182], [0.055, 0.12], [0, 0.118]], x, TOP, z, 32);
    [[-0.034, 0.006, -0.17, 0.02, 'oak'], [-0.004, -0.018, -0.02, -0.03, 'oak2'], [0.018, 0.012, 0.09, 0.05, 'oak'], [0.036, -0.004, 0.2, -0.02, 'oak2']].forEach(([dx, dz, a, b, c], i) => { const l = 0.245 + (i % 2) * 0.012, g = new T.Group(); g.position.set(x + dx * 0.55, TOP + 0.05, z + dz); g.rotation.set(b, i * 0.25 - 0.3, -a); g.add(px(h.cyl(0.0055, l - 0.03, atlas(), 0, 0, 0, { r2: 0.0045, seg: 8 }), c), px(h.sphere(0.03, atlas(), 0, l + 0.008, 0, { seg: 14, scale: [0.82, 1.35, 0.2] }), c)); K.add(g); }); }

  /* ============================ kitchen-run ============================ */
  const BASE = [[0.1487, 'd'], [0.1432, 'd'], [0.1575, 's'], [0.06, 'd'], [0.1335, 'd'], [0.1775, 's'], [0.1777, 'd']];
  const WALL = [0.1387, 0.1451, 0.1606, 0.1505, 0.2363, 0.1688];
  function run(ctx) {
    const { w, d, M, mat, g, add, addCeil, lite, H } = ctx, K = kit(ctx), hw = w / 2, B = -d / 2, F = B + 0.62, zf = F - 0.02, S = B + 0.015; K.add = add; K.M = M;
    /* base units */
    K.base(-hw + 0.01, hw - 0.01, B, zf); const X = K.fronts(-hw + 0.01, hw - 0.01, zf, BASE), hx = (X[5] + X[6]) / 2 - 0.02, sx = Math.max((X[0] + X[2]) / 2 + 0.02, -hw + 0.05 + SK.w / 2), sz = F - 0.055 - SK.d / 2;
    K.top(w, 0.62, 0, B + 0.31, [h.roundRect(SK.w - 0.02, SK.d - 0.02, 0.02, 3).map(([a, b]) => [a + sx, b + sz - (B + 0.31)])]);
    add(h.box(w, WS + 0.05 - TOP, 0.015, M.marble, 0, TOP, B + 0.0075));
    sink(K, add, sx, sz); tap(K, sx + 0.015, B + 0.092); hob(K, hx, F - 0.055 - 0.205);
    /* wall units */
    const U = [-hw + 0.005]; WALL.forEach((q) => U.push(U[U.length - 1] + q * (w - 0.01))); const zw = B + WD, body = (a, b, y) => { K.bx('black', b - a, WT - y - PR + 0.001, WD - 0.021, (a + b) / 2, y + PR, B + (WD - 0.021) / 2); K.bx('black', b - a - 0.002, PR, WD - 0.01, (a + b) / 2, y, B + (WD - 0.01) / 2); };
    [WB, WB, WS, WB, WS, WS].forEach((y, i) => { body(U[i], U[i + 1], y); K.gl(U[i], U[i + 1], y + PR, WT, zw); });
    for (const [x, y] of [[U[0], WB], [U[6], WS]]) add(h.box(0.004, WT - y - PR, WD - 0.022, mat.kWood, x + (x < 0 ? -0.002 : 0.002), y + PR, B + (WD - 0.022) / 2, { grain: 'z' }));
    /* tambour below the third door */
    { const a = U[2], b = U[3], xc = (a + b) / 2, y0 = WB + 0.002, hh = WS - y0, n = 11, p = (hh - 0.026) / n; for (const s of [a + 0.0085, b - 0.0085]) K.bx('frame', 0.013, hh, WD, s, y0, B + WD / 2); for (const y of [y0, WS - 0.013]) K.bx('frame', b - a - 0.004, 0.013, WD, xc, y, B + WD / 2); K.bx('black', b - a - 0.03, hh - 0.02, 0.2, xc, y0 + 0.01, zw - 0.12);
      add(h.box(b - a - 0.03, hh - 0.026, 0.008, mat.kWood, xc, y0 + 0.013, zw - 0.013, { grain: 'x' })); for (let i = 1; i < n; i++) K.bx('frame', b - a - 0.03, 0.001, 0.002, xc, y0 + 0.013 + i * p, zw - 0.0097); }
    /* hood, niche, microwave */
    const ux = (U[4] + U[5]) / 2 + 0.005, n0 = U[5] + 0.004, n1 = hw, nb = 1.3, nd = 0.42; hood(K, add, ux, S);
    for (const x of [n0 + 0.008, n1 - 0.008]) K.bx('frame', 0.016, WS - nb, nd - 0.015, x, nb, S + (nd - 0.015) / 2); for (const y of [nb, WS - 0.016]) K.bx('frame', n1 - n0 - 0.032, 0.016, nd - 0.015, (n0 + n1) / 2, y, S + (nd - 0.015) / 2);
    microwave(K, add, n0 + 0.016, n1 - 0.016, nb + 0.016, B + nd - 0.006);
    /* LED strips and their wash on the marble */
    const zl = S + 0.014, zh = S + 0.0012, strip = (a, b, y, hh, fade) => { K.glow(b - a - 0.02, (a + b) / 2, y - 0.008, zl); add(halo(a, b, y, hh, zh, false, fade)); };
    strip(-hw + 0.005, U[4], WB, WB - TOP, 2); strip(U[4], ux - 0.112, WS, 0.3); strip(ux + 0.112, n0, WS, 0.3); strip(n0 + 0.018, n1 - 0.018, WS - 0.016, 0.24); strip(n0, n1 - 0.004, nb, nb - TOP, 1); add(halo(U[4], n0, nb + 0.09, nb + 0.09 - TOP, zh - 0.0006, false, 3, 0.18));
    addCeil(h.box(w, H - WT, WD - 0.02, M.wall, 0, WT, B + (WD - 0.02) / 2));
    /* sits just inside the wall units, where the LED driver would be: lights splash and worktop from above without mirroring as a spot in the polished marble */
    g.userData.light = { x: U[2], y: WB + 0.1, z: B + 0.27, color: '#FFD0A0', i: 4.5 };
    if (lite) return;
    /* props */
    const q = w / 3, bz = S + 0.082; K.la('white', potRibbed(0.07, 0.155), -hw + 0.125, TOP, bz, 36); K.cy('soil', 0.058, 0.004, -hw + 0.125, TOP + 0.143, bz); add(herb(-hw + 0.125, TOP + 0.14, bz, 0.3, 0.13, 24, 0.048, 11, S + 0.008));
    board(K, add, -0.305 * q, S + 0.082, 0.16); jar(K, -0.222 * q - 0.005, S + 0.15, 0.2, 0.088, 'nutA', M); jar(K, -0.222 * q + 0.118, S + 0.14, 0.205, 0.1, 'nutB', M);
    const px2 = Math.min(0.07 * q + 0.02, hx - 0.38); K.la('white', potPlain(0.055, 0.112), px2, TOP, S + 0.1, 28); K.cy('soil', 0.046, 0.004, px2, TOP + 0.1, S + 0.1); add(herb(px2, TOP + 0.1, S + 0.1, 0.2, 0.1, 22, 0.031, 29, S + 0.008));
    crock(K, hw - 0.335, S + 0.075); bottle(K, hw - 0.175, S + 0.075, M); bottle(K, hw - 0.09, S + 0.075, M);
    const tx = Math.min(n0 + (n1 - n0) * 0.7, n1 - 0.15), tz = B + 0.381; K.la('white', potPlain(0.04, 0.066), tx, WS, tz, 20); K.cy('soil', 0.033, 0.004, tx, WS + 0.056, tz); add(trailing(tx, WS + 0.075, tz, 5));
  }

  /* ============================ kitchen-return, kitchen-island ============================ */
  function low(ctx, front, back, over) {
    const { w, d, g, add } = ctx, K = kit(ctx), hw = w / 2 - over, zf = d / 2 - 0.02;
    K.base(-hw, hw, -zf + 0.02, zf); K.top(w, d, 0, 0); K.fronts(-hw, hw, zf, front);
    const n = g.children.length; K.fronts(-hw, hw, zf, back); const r = new T.Group(); r.add(...g.children.slice(n)); r.rotation.y = Math.PI; add(r);      // the kitchen side is finished the same way
  }

  /* ============================ kitchen-tall: crockery unit ============================ */
  function tall(ctx) {
    const { w, d, M, mat, add, lite, H } = ctx, K = kit(ctx), hw = w / 2, B = -d / 2, zf = d / 2, y1 = 0.9, y2 = 2.27, top = H - 0.002, T2 = 0.018, side = (x, y, hh, o) => add(h.box(T2, hh, d - 0.021, mat.kWood, x, y, B + (d - 0.021) / 2, { grain: 'z', ...o }));
    K.bx('black', w - 0.03, PL, d - 0.05, 0, 0, -0.025); for (const s of [-1, 1]) side(s * (hw - T2 / 2), PL, top - PL);
    /* laminate cupboard, gola line, counter shelf */
    K.bx('black', w - 0.04, y1 - PL, 0.004, 0, PL, zf - 0.042); K.sh(-hw, 0, PL, y1 - 0.045, zf); K.sh(0, hw, PL, y1 - 0.045, zf); K.jt(0, PL, y1 - 0.045, zf); K.bx('black', w - 0.036, 0.003, 0.03, 0, y1 - 0.045, zf - 0.022); K.bx('black', w - 0.036, 0.016, d - 0.03, 0, y1 - 0.016, B + (d - 0.03) / 2);
    /* lit cabinet: laminate back, shelves with a strip under each */
    add(h.box(w - 0.036, y2 - y1, 0.01, mat.kWood, 0, y1, B + 0.005, { grain: 'x' })); const n = 4, p = (y2 - y1) / n, zb = B + 0.0112;
    for (let i = 1; i <= n; i++) { const y = y1 + i * p; add(h.box(w - 0.036, T2, d - 0.05, mat.kWood, 0, y - T2, B + (d - 0.05) / 2, { grain: 'x' })); K.glow(w - 0.06, 0, y - T2 - 0.007, B + 0.026, 0.007, 0.01); add(halo(-hw + T2, hw - T2, y - T2, p - T2, zb, false, 0, 0.2)); }
    /* dark-framed glass doors */
    for (const s of [-1, 1]) { const a = s < 0 ? -hw : 0, x0 = a + 0.0015, x1 = a + hw - 0.0015, f = 0.022, yy = y1 + 0.0015, hh = y2 - y1 - 0.003; for (const x of [x0 + f / 2, x1 - f / 2]) K.rb('black', f, hh, 0.02, 0.002, x, yy, zf - 0.01); for (const y of [yy, yy + hh - f]) K.bx('black', x1 - x0 - 2 * f, f, 0.019, (x0 + x1) / 2, y, zf - 0.01); K.clear(h.box(x1 - x0 - 2 * f + 0.004, hh - 2 * f + 0.004, 0.004, M.glass, (x0 + x1) / 2, yy + f - 0.002, zf - 0.01)); K.rb('steelD', 0.008, 0.22, 0.012, 0.003, -s * 0.013 * -1, y1 + 0.55, zf - 0.007); }
    /* loft in the floor's glass */
    K.bx('black', w - 0.036, top - y2, d - 0.022, 0, y2, B + (d - 0.022) / 2); K.gl(-hw, 0, y2, top, zf); K.gl(0, hw, y2, top, zf);
    if (lite) return;
    const zc = B + 0.12, Y = (i) => y1 + i * p, plate = (x, y, r, c = 'plate') => { const q = new T.Group(); q.position.set(x, y + r * 0.985, B + 0.052); q.rotation.x = Math.PI / 2 - 0.16; q.add(px(h.lathe([[0, 0.004], [r * 0.62, 0.004], [r * 0.7, 0.009], [r, 0.02], [r, 0.023], [r * 0.7, 0.013], [r * 0.6, 0.008], [0, 0.008]], atlas(), 0, 0, 0, { seg: 32 }), c)); add(q); K.bx('iron', r * 0.9, 0.012, 0.05, x, y, B + 0.06); };
    const glass = (x, y, z, r = 0.03, hh = 0.11) => K.clear(h.lathe([[0, 0.004], [r * 0.8, 0.002], [r, hh], [r * 0.93, hh], [r * 0.74, 0.01], [0, 0.01]], M.glass, x, y, z, { seg: 16 })), wine = (x, y, z) => K.clear(h.lathe([[0.03, 0], [0.004, 0.006], [0.0035, 0.08], [0.02, 0.095], [0.033, 0.125], [0.031, 0.16], [0.027, 0.185]], M.glass, x, y, z, { seg: 16 })), stack = (x, y, r, m, c, dy = 0.011) => { for (let i = 0; i < m; i++) K.la(c, [[0, 0], [r * 0.55, 0], [r * 0.95, 0.016], [r, 0.02], [r * 0.97, 0.021], [r * 0.6, 0.006], [0, 0.005]], x, y + i * dy, zc + 0.02, 24); };
    plate(-0.36, Y(0), 0.12); plate(-0.13, Y(0), 0.105, 'clay'); stack(0.15, Y(0), 0.09, 6, 'plate'); stack(0.36, Y(0), 0.07, 5, 'clay', 0.014);
    for (let i = 0; i < 4; i++) { glass(-0.42 + i * 0.09, Y(1), zc - 0.03); glass(-0.42 + i * 0.09, Y(1), zc + 0.06); } plate(0.16, Y(1), 0.11); plate(0.38, Y(1), 0.095);
    stack(-0.36, Y(2), 0.085, 7, 'plate'); K.la('clay', [[0, 0], [0.035, 0], [0.058, 0.03], [0.06, 0.08], [0.035, 0.14], [0.024, 0.17], [0.03, 0.2], [0.026, 0.2], [0.02, 0.17], [0, 0.16]], -0.13, Y(2), zc); for (let i = 0; i < 4; i++) { wine(0.12 + i * 0.095, Y(2), zc - 0.03); wine(0.12 + i * 0.095, Y(2), zc + 0.055); }
    plate(-0.34, Y(3), 0.115, 'clay'); K.la('white', [[0, 0], [0.04, 0], [0.075, 0.05], [0.09, 0.085], [0.086, 0.087], [0.07, 0.052], [0, 0.012]], -0.1, Y(3), zc + 0.01, 32); K.la('white', potPlain(0.05, 0.09), 0.36, Y(3), zc, 24); add(herb(0.36, Y(3) + 0.08, zc, 0.15, 0.075, 14, 0.026, 17, B + 0.02)); stack(0.14, Y(3), 0.08, 5, 'plate');
  }

  /* ============================ registry ============================ */
  const R = (o) => C.register({ group: 'Kitchens', fixed: true, uses: [], ...o });
  R({ id: 'kitchen-run', t: 'counter', label: 'Kitchen run', order: 1, w: 3, d: 0.62, h: 2.9, build: run });
  R({ id: 'kitchen-return', t: 'counter', label: 'Kitchen return', order: 2, w: 1.2, d: 0.5, h: 0.86, build: (c) => low(c, [[0.36, 'd'], [0.36, 'd'], [0.28, 's']], [[0.5, 'd'], [0.5, 'd']], 0.01) });
  R({ id: 'kitchen-island', t: 'island', label: 'Kitchen island', order: 3, w: 0.7, d: 0.82, h: 0.86, build: (c) => low(c, [[1, 'g']], [[1, 'g']], 0.02) });
  R({ id: 'kitchen-tall', t: 'tall', label: 'Crockery unit', order: 4, w: 1.05, d: 0.32, h: 2.9, build: tall });
})();
