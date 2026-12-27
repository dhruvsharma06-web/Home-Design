/* B4 bedroom wardrobes and open walk-in modules. */
(function () {
  const T = window.THREE, C = window.B4Catalog, AD = window.ADDONS || {};
  if (!T || !C) return;
  const h = C.h, t = .018, vertical = { grain: 'y' }, horizontal = { grain: 'x' };
  let glass;

  /** a hanging piece of cloth: flat oval sections with soft folds that deepen towards the hem */
  function loft(rows, ph, n = 12) {
    const P = [], I = [], R = rows.length, top = rows[0][0], len = top - rows[R - 1][0];
    rows.forEach(([y, cx, half, th]) => { const f = Math.min(1, (top - y) / len * 1.6);
      for (let k = 0; k < n; k++) { const q = k / n * Math.PI * 2, u = Math.cos(q), s = Math.sin(q);
        P.push(cx + u * half, y - .006 * f * Math.sin(u * 7 + ph),
          Math.sign(s) * Math.pow(Math.abs(s), .7) * th / 2 + .011 * f * Math.sin(u * 6.5 + ph) * Math.min(1, half / .08)); } });
    for (let j = 0; j < R - 1; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
    for (let k = 1; k < n - 1; k++) { const e = (R - 1) * n; I.push(0, k + 1, k, e, e + k, e + k + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }

  function shutters(c, span, H) {
    const { w, d, M, mat, add } = c, count = w >= 1.9 ? 3 : 2;
    const overlap = .026, pitch = (span - overlap) / count, width = pitch + overlap;
    glass ||= new T.MeshPhysicalMaterial({ color: 0x222425, roughness: .16, clearcoat: 1, clearcoatRoughness: .06 });
    for (const y of [.07, H - t - .014])
      add(h.box(span, .014, .056, M.dark, 0, y, d / 2 - .028));
    for (let i = 0; i < count; i++) {
      const group = new c.T.Group(), shutX = (i - (count - 1) / 2) * pitch;
      // Leave clearance at the far shutter on the same track.
      const travel = count === 3 && i !== 1 ? pitch - overlap - .002 : pitch;
      const openX = shutX + (i === 0 ? travel : -travel);
      group.userData.keep = true;
      group.userData.door = { open: false, slide: true, shutX, openX, target: shutX };
      group.position.x = shutX;
      const z = d / 2 - (i % 2 ? .013 : .040), top = H - t - .015;
      const parts = [
        h.box(width, .965, t, mat.wood, 0, .085, z, vertical),
        h.box(width, .15, t, glass, 0, 1.05, z),
        h.box(width, top - 1.20, t, mat.wood, 0, 1.20, z, vertical)
      ];
      for (const s of [-1, 1]) {
        const x = s * (width / 2 - .006);
        parts.push(h.box(.012, top - .085, .002, M.dark, x, .085, z + .010),
          h.box(.003, top - .085, .002, M.dark, x - s * .004, .085, z + .012));
      }
      const batches = new Map();
      for (const part of parts) {
        part.updateMatrix();
        const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
        g.applyMatrix4(part.matrix);
        for (const key of Object.keys(g.attributes))
          if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
        if (!batches.has(part.material)) batches.set(part.material, []);
        batches.get(part.material).push(g);
      }
      for (const [material, geos] of batches) {
        const mesh = new T.Mesh(AD.BufferGeometryUtils.mergeGeometries(geos, false), material);
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
      add(group);
    }
  }

  function build(c) {
    const { w, d, M, mat, add, lite, def } = c, H = def.h, sliding = H > 2.1;
    const inner = w - 2 * t, n = sliding ? Math.max(2, Math.round(inner / .8)) : 1;
    const bay = (inner - (n - 1) * t) / n, back = -d / 2 + t, front = d / 2 - .06;
    const depth = front - back, mid = (front + back) / 2;
    const cloth = lite ? [] : ['#EAE2D6', '#CDBFAF', '#8A8F72', '#788996', '#AA6046'].map(hex => c.fabric(hex));
    for (const s of [-1, 1]) add(h.box(t, H, d, mat.wood, s * (w - t) / 2, 0, 0, vertical));
    add(h.box(inner, H - .07 - t, t, M.lacquer, 0, .07, back - t / 2),
      h.box(inner, t, d, mat.wood, 0, H - t, 0, horizontal),
      h.box(inner, .07, d - .024, mat.wood, 0, 0, -.012, horizontal));

    // Shelf elevations refer to the finished upper face.
    function shelf(x, span, y) {
      add(h.box(span, t, depth - .006, M.lacquer, x, y - t, mid - .003),
        h.box(span, t, .006, mat.wood, x, y - t, front - .003, horizontal));
    }
    function led(x, span, y) {
      add(h.box(span - .012, .01, .018, M.glow, x, y - .01, front - .016));
    }
    function drawers(x, count, top) {
      const step = (top - t - .29) / count;
      shelf(x, bay, top);
      for (let j = 0; j < count; j++) {
        const y = .29 + j * step;
        add(h.box(bay - .008, step - .005, depth - .026, M.lacquer, x, y + .002, mid - .005),
          h.box(bay - .008, .005, t, mat.wood, x, y + step - .008, front - .026, horizontal),
          h.box(.15, .014, .017, M.dark, x, y + step - .041, front - .009));
      }
    }
    function oval(x, y, z, a, b, r, material) {
      const m = h.mesh(new T.SphereGeometry(1, 8, 5), material, x, y, z);
      m.scale.set(a, b, r); add(m);
    }
    function bin(x, y, width, height) {
      if (lite) return;
      add(h.box(width - .012, height - .025, .29, cloth[1], x, y, mid),
        h.box(width, .025, .302, cloth[0], x, y + height - .025, mid));
      oval(x, y + height * .57, mid + .145, .042, .012, .002, M.dark);
    }
    function stack(x, y, width, count, bedding = false) {
      if (lite) return;
      for (let j = 0; j < count; j++) {
        const u = h.hash(x, y, j), height = bedding ? .106 : .043 + .009 * u;
        const pillow = bedding && j === count - 1;
        const g = new AD.RoundedBoxGeometry(width * (.94 + .05 * u), height, bedding ? .30 : .26,
          1, pillow ? .051 : height * .34);
        add(h.mesh(g, cloth[bedding ? j % 2 : Math.floor(h.hash(y, j, x) * 4)],
          x + .014 * (u - .5), y + height / 2, mid, { rot: [0, .09 * (u - .5), 0] }));
        y += height;
      }
    }
    function shoes(x) {
      if (lite) return;
      const pairs = Math.min(4, Math.floor(bay / .24));
      for (let i = 0; i < pairs; i++) for (const s of [-1, 1]) {
        const a = x + (i - (pairs - 1) / 2) * .24 + s * .055, m = i % 2 ? cloth[1] : M.dark;
        oval(a, .101, mid, .051, .013, .141, i % 2 ? M.dark : cloth[1]);
        oval(a, .122, mid + .042, .049, .033, .098, m);
        oval(a, .143, mid - .054, .046, .049, .081, m);
        oval(a, .185, mid - .073, .031, .009, .043, M.dark);
      }
    }

    function rail(x, y, long, seed) {
      add(h.cyl(.012, bay, M.dark, x, y - bay / 2, mid, { seg: 12, rot: [0, 0, Math.PI / 2] }));
      if (lite) return;
      const count = Math.floor((bay - .25) / .08) + 1;
      for (let j = 0; j < count; j++) {
        const u = h.hash(seed, j, y), v = h.hash(y, seed, j);
        const a = x + (j - (count - 1) / 2) * .08 + .009 * (u - .5);
        const yaw = Math.PI / 2 - (.46 + .19 * v), rot = { rot: [0, yaw, 0] };
        const pants = j % 4 === 2, dress = long && j % 2 === 1;
        const L = dress ? 1.04 + .21 * u : .57 + .13 * v, sleeve = .32 + .16 * u;
        // Garment coordinates descend from the rail. Limit the half-span
        // including bevel and the projected thickness in shallow modules.
        const r = Math.min(.17 + .009 * u, (depth / 2 - .016) / Math.sin(yaw));
        const color = !seed && j === 1 ? 4 : (j + seed) % 4, m = cloth[color], ph = u * 6.3;
        // Rows are [y, centre x, half width, thickness], top to bottom.
        const part = rows => { const g = loft(rows, ph); add(h.mesh(g, m, a, y, mid, rot)); };
        if (pants) {
          part([[-.128, 0, .112, .018], [-.15, 0, .122, .044], [-.27, 0, .126, .046], [-.31, 0, .12, .036]]);
          for (const s of [-1, 1]) part([[-.29, s * .062, .06, .036], [-.5, s * .064, .056, .042], [-L + .02, s * .066, .046, .028], [-L, s * .067, .045, .012]]);
        } else {
          const waist = .098 + .016 * v, hem = dress ? r * (.92 + .08 * u) : waist + .022;
          part([[-.082, 0, .034, .008], [-.098, 0, .07, .026], [-.122, 0, r * .8, .036], [-.16, 0, r * .84, .042],
            [-.24, 0, r * .7, .052], [-.4, 0, waist, .046], [-.4 - (L - .4) * .5, 0, (waist + hem) / 2, .05], [-L + .025, 0, hem, .038], [-L, 0, hem * .97, .008]]);
          const cuff = j % 5 === 3 ? .27 : sleeve + .1;
          for (const s of [-1, 1]) part([[-.108, s * (r * .66), .026, .012], [-.14, s * (r * .83), .036, .03], [-.24, s * (r * .9), .033, .036],
            [-cuff + .02, s * (r * .88), .024, .026], [-cuff, s * (r * .87), .022, .01]]);
        }
        const wire = pts => {
          const path = new T.CatmullRomCurve3(pts.map(([p, q]) => new T.Vector3(p, q, 0)));
          add(h.mesh(new T.TubeGeometry(path, 9, .0025, 4, false), M.dark, a, y, mid, rot));
        };
        wire([[-.018,-.005],[-.015,.013],[0,.017],[.017,.007],[.014,-.014],[0,-.032],[0,-.065]]);
        wire([[-.144,-.123],[0,-.062],[.144,-.123],[.13,-.144],[-.13,-.144],[-.144,-.123]]);
      }
    }

    shelf(0, inner, .088);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (bay + t);
      if (i) {
        const a = x - (bay + t) / 2, height = H - t - .088;
        add(h.box(t, height, depth - .006, M.lacquer, a, .088, mid - .003),
          h.box(t, height, .006, mat.wood, a, .088, front - .003, vertical));
      }
      led(x, bay, H - t);
      for (const e of [-1, 1]) add(h.box(.008, H - t - .11, .01, M.glow, x + e * (bay / 2 - .004), .095, front - .012));
      shelf(x, bay, .29);
      shoes(x);
      if (sliding) {
        shelf(x, bay, 2.25);
        led(x, bay, 2.25 - t);
        stack(x - bay / 4, 2.25, bay * .45, 4, true);
        for (const y of [2.25, 2.46]) bin(x + bay / 4, y, bay * .42, .21);
      }
      if (sliding && i % 2 === 0) {
        rail(x, 2.1, true, i);
        for (const s of [-1, 1]) bin(x + s * bay / 4, .29, bay * .43, .24);
      } else if (def.id === 'walkin-hang') {
        drawers(x, 2, .61);
        rail(x, 1.97, true, i);
      } else {
        if (!sliding) {
          shelf(x, bay, 1.81);
          for (const s of [-1, 1]) bin(x + s * bay / 4, 1.81, bay * .43, .215);
          led(x, bay, 1.81 - t);
        }
        rail(x, sliding ? 2.1 : 1.69, false, i);
        drawers(x, 3, .71);
        const levels = sliding ? [.71, .99] : [.71];
        for (const y of levels) {
          if (y > .71) shelf(x, bay, y);
          for (const s of [-1, 1]) stack(x + s * bay / 4, y, Math.min(.32, bay * .42), s < 0 ? 4 : 3);
        }
      }
    }
    if (sliding) shutters(c, inner, H);
  }

  const register = (id, label, w, d, height, order = 99) => C.register({
    id, label, w, d, h: height, order, t: 'wardrobe', group: 'Wardrobes', fixed: true, uses: ['wood'], build
  });
  register('wardrobe-nw', 'Sliding wardrobe, north-west', 1.65, .45, 2.88, 3);
  register('wardrobe-sw', 'Sliding wardrobe, south-west', 1.65, .45, 2.88, 4);
  register('walkin-shelves', 'Walk-in shelf module', .92, .42, 2.10);
  register('walkin-hang', 'Walk-in hanging module', .78, .42, 2.10);
})();
