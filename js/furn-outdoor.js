/* B4 — terrace pieces: the flush plunge pool, the architect's pergola. All fixed designs.
   Canonical: centred, back at -z. Needs finishes.js and catalog.js. */
(function () {
  const T = window.THREE, C = window.B4Catalog, F = window.B4F; if (!T || !C || !F) return;
  let MOSAIC = null, WATER = null;

  /** blue-green glass mosaic, 25 mm tiles with fine grout: one 16 x 16 patch (0.4 m) repeated */
  function mosaic(hash) {
    if (MOSAIC) return MOSAIC;
    const n = 16, px = 32, c = document.createElement('canvas'); c.width = c.height = n * px; const x = c.getContext('2d');
    const tones = ['#2F8E96', '#3BA3A6', '#27788A', '#56B4AE', '#1F6E80', '#45A8B4', '#6CC0B8', '#2C8490'];
    x.fillStyle = '#C9D6D2'; x.fillRect(0, 0, c.width, c.height);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = tones[Math.floor(hash(i + 1, j + 3, 7) * tones.length)]; x.fillRect(i * px + 1, j * px + 1, px - 2, px - 2); }
    const map = new T.CanvasTexture(c); map.wrapS = map.wrapT = T.RepeatWrapping; map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    MOSAIC = new T.MeshStandardMaterial({ map, roughness: 0.22, metalness: 0.05 }); MOSAIC.userData.tile = 0.4; return MOSAIC;
  }
  function water() {
    if (WATER) return WATER;
    WATER = new T.MeshPhysicalMaterial({ color: '#8FD6DA', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0, envMapIntensity: 1.3, depthWrite: false });
    WATER.userData.tile = 1.6; WATER.normalScale.set(0.16, 0.16); F.setMap(WATER, 'normalMap', 'stone_n.jpg', false, 2); return WATER;
  }
  const still = (m) => { m.userData.keep = true; m.castShadow = false; return m; };

  C.register({
    id: 'pool-flush', t: 'poolflush', label: 'Flush plunge pool', group: 'Outdoor', order: 80, w: 3.35, d: 3.35, h: 1.82, fixed: true,
    build({ h, M, add, g, lite }) {
      // the exterior view stacks the floors, and walls below reach the slab's underside (-0.3): keep that basin inside the slab
      const mo = mosaic(h.hash), hw = 1.675, co = 0.22, iw = hw - co, floor = lite ? -0.27 : -0.9, top = -0.044;
      // Spanish Beige coping, a hair above the grass
      for (const s of [-1, 1]) {
        add(h.rbox(hw * 2, 0.05, co, 0.008, M.marble, 0, top, s * (hw - co / 2)));
        add(h.rbox(co, 0.05, iw * 2, 0.008, M.marble, s * (hw - co / 2), top, 0, { grain: 'z' }));
      }
      // open basin: mosaic lining, then a plain shell behind it (sides and bottom only)
      add(h.box(iw * 2, 0.05, iw * 2, mo, 0, floor - (lite ? 0.02 : 0.05), 0, { cast: false }));
      if (!lite) add(h.box(iw * 2 + 0.14, 0.04, iw * 2 + 0.14, M.wall, 0, floor - 0.09, 0));
      for (const s of [-1, 1]) {
        add(h.box(iw * 2 + 0.1, top - floor, 0.05, mo, 0, floor, s * (iw + 0.025), { cast: false }), h.box(0.05, top - floor, iw * 2, mo, s * (iw + 0.025), floor, 0, { cast: false }));
        if (!lite) add(h.box(iw * 2 + 0.14, top - floor + 0.05, 0.02, M.wall, 0, floor - 0.05, s * (iw + 0.06)), h.box(0.02, top - floor + 0.05, iw * 2 + 0.1, M.wall, s * (iw + 0.06), floor - 0.05, 0));
      }
      if (!lite) {
        // bench along the west side
        add(h.box(0.45, 0.45, iw * 2, mo, -iw + 0.225, floor, 0, { cast: false }), h.rbox(0.05, 0.012, iw * 2, 0.004, M.marble, -iw + 0.427, floor + 0.45, 0));
        // two entry steps at the north-east, from the lawn down to the floor
        for (const [i, tread] of [[0, -0.3], [1, -0.6]]) {
          const z = -iw + 0.15 + i * 0.3;
          add(h.box(iw, tread - floor, 0.3, mo, iw / 2, floor, z, { cast: false }), h.rbox(iw, 0.012, 0.05, 0.004, M.marble, iw / 2, tread, z + 0.127));
        }
        // slim stainless handrail beside the steps
        const rx = 0.07;
        add(h.tube([[rx, 0, -1.57], [rx, 0.6, -1.56], [rx, 0.8, -1.42], [rx, 0.6, -1.2], [rx, 0.12, -0.9], [rx, -0.2, -0.82], [rx, -0.6, -0.8]], 0.021, M.steel, { seg: 64 }));
        add(h.cyl(0.05, 0.012, M.steel, rx, 0.006, -1.57), h.cyl(0.05, 0.012, M.steel, rx, -0.6, -0.8));
        // warm underwater lights on the south and east walls
        for (const x of [-0.6, 0.6]) add(h.cyl(0.07, 0.014, M.steel, x, -0.427, iw - 0.006, { rot: [Math.PI / 2, 0, 0] }), h.cyl(0.052, 0.012, M.glow, x, -0.426, iw - 0.012, { rot: [Math.PI / 2, 0, 0] }));
        add(h.cyl(0.07, 0.014, M.steel, iw - 0.006, -0.427, 0.3, { rot: [0, 0, Math.PI / 2] }), h.cyl(0.052, 0.012, M.glow, iw - 0.012, -0.426, 0.3, { rot: [0, 0, Math.PI / 2] }));
      }
      const wt = new T.PlaneGeometry(iw * 2, iw * 2); wt.rotateX(-Math.PI / 2); add(still(h.mesh(wt, water(), 0, -0.05, 0)));
      g.userData.light = { y: -0.35, x: 0.2, z: 0.6, color: '#FFD9A6', i: 2.5 };
    },
  });

  C.register({
    id: 'pergola', t: 'pergola3', label: "Architect's pergola", group: 'Outdoor', order: 81, w: 6.51, d: 2.73, h: 3.2, fixed: true,
    build({ h, M, add, g, w, d }) {
      const yb = 2.9, bw = 0.25, hw = w / 2, hd = d / 2;
      for (const s of [-1, 1]) {
        add(h.rbox(bw, yb, d, 0.012, M.wall, s * (hw - bw / 2), 0, 0));                                   // blade column
        add(h.rbox(w, 0.3, bw, 0.012, M.wall, 0, yb, s * (hd - bw / 2)));                                 // long beams
        add(h.rbox(bw, 0.3, d - bw * 2, 0.012, M.wall, s * (hw - bw / 2), yb, 0));                        // end beams
        add(h.box(w - bw * 2, 0.018, 0.012, M.glow, 0, yb + 0.02, s * (hd - bw - 0.006), { cast: false })); // LED line inside the frame
        add(h.box(0.012, 0.018, d - bw * 2, M.glow, s * (hw - bw - 0.006), yb + 0.02, 0, { cast: false }));
      }
      for (let x = -hw + 0.4; x < hw - 0.25; x += 0.2) add(h.rbox(0.05, 0.2, d - bw * 2, 0.014, M.fins, x, yb + 0.05, 0, { grain: 'z' }));
      g.userData.light = { y: 2.7, color: '#FFD6A0', i: 3 };
    },
  });
})();
