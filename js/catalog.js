/* B4 — the furniture catalogue. Every design from the PDF registers itself here (js/furn-*.js), and only these can be added to the house.
   A design is drawn "canonically": centred on the origin, back against -z, front facing +z, standing on y = 0, metres.
   Exposes window.B4Catalog. Needs finishes.js; loaded before the furn-*.js files and build.js. */
(function () {
  const T = window.THREE, AD = window.ADDONS || {}; if (!T) return;
  const ROT = { n: 0, s: Math.PI, e: -Math.PI / 2, w: Math.PI / 2 }, CEIL = 2.9;
  const DEFS = {}, FIRST = {};

  /* ============================ UVs ============================
     Textures are drawn with the grain along U. `grain` names the local axis ('x' | 'y' | 'z') the grain should follow. */
  const hash = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
  function projUV(geo, tile = 1, grain = 'x', off = [0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), A = { x: 0, y: 1, z: 2 }, gi = A[grain];
    for (let i = 0; i < n; i += 3) {
      const v = [0, 1, 2].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)]), a = v[1].map((q, k) => q - v[0][k]), b = v[2].map((q, k) => q - v[0][k]);
      const nn = [Math.abs(a[1] * b[2] - a[2] * b[1]), Math.abs(a[2] * b[0] - a[0] * b[2]), Math.abs(a[0] * b[1] - a[1] * b[0])], ax = nn[0] > nn[1] ? (nn[0] > nn[2] ? 0 : 2) : nn[1] > nn[2] ? 1 : 2;
      const u = ax === gi ? (gi + 1) % 3 : gi, w = [0, 1, 2].find((k) => k !== ax && k !== u);
      for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = v[k][u] / tile + off[0]; uv[(i + k) * 2 + 1] = v[k][w] / tile + off[1]; }
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
  }
  function mesh(geo, mat, x, y, z, o = {}) {
    const tile = (mat.userData && mat.userData.tile) || 1, off = o.off || [hash(x, y, z), hash(z, x, y)];
    const m = new T.Mesh(projUV(geo, tile, o.grain || 'x', off), mat); m.position.set(x, y, z);
    if (o.rot) m.rotation.set(...o.rot); m.castShadow = o.cast !== false; m.receiveShadow = true; return m;
  }

  /* ============================ shapes ============================  y is always the BOTTOM of the part */
  const h = {
    projUV, mesh, hash,
    /** plain box. o: {grain, cast, rot:[x,y,z], off:[u,v]} */
    box: (w, hh, d, mat, x = 0, y = 0, z = 0, o) => mesh(new T.BoxGeometry(w, hh, d), mat, x, y + hh / 2, z, o),
    /** box with softened edges, radius r (default 4 mm: catches the light like a real edge) */
    rbox: (w, hh, d, r, mat, x = 0, y = 0, z = 0, o) => mesh(AD.RoundedBoxGeometry ? new AD.RoundedBoxGeometry(w, hh, d, 3, Math.max(0.0015, Math.min(r || 0.004, w / 2 - 0.001, hh / 2 - 0.001, d / 2 - 0.001))) : new T.BoxGeometry(w, hh, d), mat, x, y + hh / 2, z, o),
    /** cylinder / cone. o.r2 = top radius, o.seg, o.open */
    cyl: (r, hh, mat, x = 0, y = 0, z = 0, o = {}) => mesh(new T.CylinderGeometry(o.r2 ?? r, r, hh, o.seg || 32, 1, !!o.open), mat, x, y + hh / 2, z, { grain: 'y', ...o }),
    sphere: (r, mat, x = 0, y = 0, z = 0, o = {}) => { const m = mesh(new T.SphereGeometry(r, o.seg || 28, 18), mat, x, y, z, o); if (o.scale) m.scale.set(...o.scale); return m; },
    /** outline helpers: arrays of [x, z] */
    roundRect: (w, d, r, n = 8) => { const P = [], c = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, 1], [-w / 2 + r, -d / 2 + r, 2], [w / 2 - r, -d / 2 + r, 3]]; for (const [cx, cz, q] of c) for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2; P.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return P; },
    stadium: (w, d, n = 24) => h.roundRect(w, d, Math.min(w, d) / 2 - 0.0005, n),
    /** smooth closed curve through control points [x, z] */
    curve: (pts, n = 96, tension = 0.5) => new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'catmullrom', tension).getPoints(n).slice(0, -1).map((v) => [v.x, v.z]),
    shape: (pts, holes) => { const mk = (C, P) => { const s = new C(); P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; }; const s = mk(T.Shape, T.ShapeUtils.isClockWise(pts.map(([x, y]) => ({ x, y }))) ? pts.slice().reverse() : pts);   /* outline must run anticlockwise, or three.js leaves the hole walls inside out */ (holes || []).forEach((q) => s.holes.push(mk(T.Path, q))); return s; },
    /** a plan outline [x, z] raised by `hh` (table tops, plinths, round platforms). o: {bevel, holes, grain} */
    slab: (pts, hh, mat, x = 0, y = 0, z = 0, o = {}) => { const b = Math.min(o.bevel ?? 0.004, hh / 2 - 0.0005), g = new T.ExtrudeGeometry(h.shape(pts.map(([a, c]) => [a, -c]), o.holes && o.holes.map((q) => q.map(([a, c]) => [a, -c]))), { depth: hh - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, b); g.rotateX(-Math.PI / 2); return mesh(g, mat, x, y, z, o); },
    /** an elevation outline [x, y] given thickness `t` along z (centred). Good for X legs, loops, U shapes. o: {bevel, holes, grain} */
    panel: (pts, t, mat, x = 0, y = 0, z = 0, o = {}) => { const b = Math.min(o.bevel ?? 0.004, t / 2 - 0.0005), g = new T.ExtrudeGeometry(h.shape(pts, o.holes), { depth: t - b * 2, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 24 }); g.translate(0, 0, b - t / 2); return mesh(g, mat, x, y, z, o); },
    /** upholstered block: soft edges and a crowned top. o.n = firmness (6 soft … 14 firm), o.crown = extra height in the middle (m) */
    cushion: (w, hh, d, mat, x = 0, y = 0, z = 0, o = {}) => { const n = o.n || 9, s = 14, g = new T.BoxGeometry(2, 2, 2, s, 8, s), p = g.attributes.position, cr = o.crown ?? 0.015;
      for (let i = 0; i < p.count; i++) { let a = p.getX(i), b = p.getY(i), c = p.getZ(i); const k = 1 / Math.pow(Math.abs(a) ** n + Math.abs(b) ** n + Math.abs(c) ** n, 1 / n); a *= k; b *= k; c *= k; const top = b > 0 ? cr * (1 - a * a) * (1 - c * c) : 0; p.setXYZ(i, (a * w) / 2, (b * hh) / 2 + top, (c * d) / 2); }
      const q = AD.BufferGeometryUtils ? AD.BufferGeometryUtils.mergeVertices((g.deleteAttribute('uv'), g.deleteAttribute('normal'), g)) : g; q.computeVertexNormals(); return mesh(q, mat, x, y + hh / 2, z, o); },
    /** loose scatter pillow, w × hh, t thick, corners pinched. Stands in the x/y plane, faces +z; lean it with o.rot */
    pillow: (w, hh, t, mat, x = 0, y = 0, z = 0, o = {}) => { const s = 18, g = new T.BoxGeometry(2, 2, 2, s, s, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), f = p.getZ(i) > 0 ? 1 : -1, e = Math.pow(Math.max(0, 1 - a ** 4), 0.55) * Math.pow(Math.max(0, 1 - b ** 4), 0.55), pin = 1 - 0.07 * (1 - Math.abs(a * b)) * Math.max(Math.abs(a), Math.abs(b)) ** 6; p.setXYZ(i, (a * pin * w) / 2, (b * pin * hh) / 2, (f * (e * t)) / 2); }
      const q = AD.BufferGeometryUtils ? AD.BufferGeometryUtils.mergeVertices((g.deleteAttribute('uv'), g.deleteAttribute('normal'), g)) : g; q.computeVertexNormals(); return mesh(q, mat, x, y + hh / 2, z, o); },
    /** round tube along points [[x,y,z],…] */
    tube: (pts, r, mat, o = {}) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)), !!o.closed), o.seg || 48, r, 10, !!o.closed), mat, 0, 0, 0, o),
    /** surface of revolution from [[r, y],…] (vases, lamp shades) */
    lathe: (pts, mat, x = 0, y = 0, z = 0, o = {}) => mesh(new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), o.seg || 40), mat, x, y, z, o),
  };

  /** mirror a finished design left ↔ right, winding and normals included, so it can still be merged */
  function mirror(root) { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), F = new T.Matrix4().makeScale(-1, 1, 1);
    root.traverse((o) => { if (o.isMesh) { const M = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); o.userData.M = F.clone().multiply(M).multiply(F); } else if (o.isLight) o.position.x *= -1; });
    root.traverse((o) => { if (!o.isMesh) return; const g = o.geometry; g.applyMatrix4(F); const flip = (at) => { const s = at.itemSize, a = at.array; for (let i = 0; i < a.length; i += s * 3) for (let k = 0; k < s; k++) { const t = a[i + s + k]; a[i + s + k] = a[i + 2 * s + k]; a[i + 2 * s + k] = t; } }; if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } } else for (const k in g.attributes) flip(g.attributes[k]); g.applyMatrix4(o.userData.M); });
    root.traverse((o) => { if (o !== root) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); } }); return root; }

  /** one mesh per material: a sofa of 40 parts becomes 4 draw calls */
  function merge(root) { const U = AD.BufferGeometryUtils; if (!U) return root; root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), B = new Map(), rm = [];
    root.traverse((o) => { if (!o.isMesh || o.userData.keep) return; for (let p = o.parent; p && p !== root; p = p.parent) if (p.userData.keep) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const key = o.material.uuid + o.castShadow; if (!B.has(key)) B.set(key, { m: o.material, c: o.castShadow, g: [] }); B.get(key).g.push(g); rm.push(o); });
    rm.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); }); for (const b of B.values()) { const g = U.mergeGeometries(b.g, false); if (!g) continue; const m = new T.Mesh(g, b.m); m.castShadow = b.c; m.receiveShadow = true; root.add(m); } return root; }

  /* ============================ registry ============================ */
  /** def: { id, t, label, group, w, d, h, build(ctx), order?, fixed?, flips?, foot?: [[x1,z1,x2,z2],…], defaults?: {fabric, accent, accent2}, uses?: ['wood','fabric','accent','accent2'], names?: {accent:'Cushions'} } */
  function register(def) { if (DEFS[def.id]) console.warn('B4: design registered twice', def.id); DEFS[def.id] = { order: 99, uses: [], defaults: {}, ...def }; if (!def.fixed && !FIRST[def.t]) FIRST[def.t] = def.id; }
  const get = (id) => DEFS[id] || null;
  /** the design an item is built from, or null for the plain objects still drawn in build.js */
  const defFor = (f) => DEFS[f.design] || (f.design ? DEFS[FIRST[f.t]] || null : null);
  const list = (all) => Object.values(DEFS).filter((d) => all || !d.fixed).sort((a, b) => a.order - b.order);

  /** collision rectangles of an item in plan metres: [{x1,y1,x2,y2},…]. An L-shaped sofa leaves its corner free. */
  function footprint(f) { const def = defFor(f), cx = f.x + f.w / 2, cy = f.y + f.d / 2; if (!def || !def.foot) return [{ x1: f.x, y1: f.y, x2: f.x + f.w, y2: f.y + f.d }];
    const face = f.face || 'n'; return def.foot.map(([a, b, c, d]) => { if (f.flip) [a, c] = [-c, -a]; const q = (x, z) => (face === 'n' ? [x, z] : face === 's' ? [-x, -z] : face === 'e' ? [-z, x] : [z, -x]), [p, r] = [q(a, b), q(c, d)]; return { x1: cx + Math.min(p[0], r[0]), y1: cy + Math.min(p[1], r[1]), x2: cx + Math.max(p[0], r[0]), y2: cy + Math.max(p[1], r[1]) }; }); }

  /** build an item. M = the floor's material set. Item overrides: f.wood (WOODS key), f.fabric / f.accent / f.accent2 (hex or FABRICS key), f.flip */
  function build(f, { M, floorId = 'f1', lite = false } = {}) {
    const def = defFor(f); if (!def) return null; const F = window.B4F, D = def.defaults || {}, S = F.slots(floorId), g = new T.Group(), ceil = new T.Group(); ceil.userData.ceilPart = true; ceil.userData.keep = true;
    const swap = f.face === 'e' || f.face === 'w', mat = { wood: f.wood && F.WOODS[f.wood] ? F.woodMat(f.wood) : S[f.slot] || S.oak, kWood: S.kWood, kGlass: S.kGlass, fabric: F.fabricMat(f.fabric || D.fabric || 'oat'), accent: F.fabricMat(f.accent || D.accent || 'sage'), accent2: F.fabricMat(f.accent2 || D.accent2 || 'rust') };
    def.build({ T, h, f, def, lite, M, mat, g, ceil, H: CEIL, w: swap ? f.d : f.w, d: swap ? f.w : f.d, fabric: F.fabricMat, add: (...m) => { m.forEach((x) => x && g.add(x)); return m[0]; }, addCeil: (...m) => m.forEach((x) => x && ceil.add(x)) });
    if (f.flip) { mirror(g); mirror(ceil); } merge(g); if (ceil.children.length) { merge(ceil); g.add(ceil); }
    g.rotation.y = ROT[f.face || 'n']; g.position.set(f.x + f.w / 2, f.base || 0, f.y + f.d / 2); return g;
  }
  window.B4Catalog = { register, get, list, defFor, footprint, build, h, ROT, CEIL };
})();
