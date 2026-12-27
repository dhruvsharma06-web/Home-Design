/* B4 — dining tables, PDF p63-65: models 1, 3 and 4 (2 is not used). Spanish Beige top, oak base, six chairs and a linear pendant.
   Canonical: long side along x, chairs tucked in along both long sides. */
(function () {
  const C = window.B4Catalog, T = window.THREE; if (!C || !T) return;
  const h = C.h, W = 1.9, D = 1.75, HT = 0.76, TD = 0.95;

  /* veneer UVs: grain (U) runs up the leg and the sheet wraps round the curve instead of switching projection */
  const upright = (m) => { const U = window.ADDONS && window.ADDONS.BufferGeometryUtils; if (U && U.toCreasedNormals) m.geometry = U.toCreasedNormals(m.geometry, 0.6);
    const g = m.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, tile = (m.material.userData && m.material.userData.tile) || 1;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getY(i) / tile, (Math.abs(n.getX(i)) > Math.abs(n.getZ(i)) ? p.getZ(i) : p.getX(i)) / tile);
    return m; };

  /* a solid lofted through horizontal sections {y, x, z, a, b, yaw} (a, b = half width and half thickness); flat ends, so it stands on the floor.
     ring = section outline in unit terms; sharp = faceted sides (blades), else smooth (turned legs) */
  const loft = (mat, secs, ring, sharp) => { const P = [], U = [], tile = (mat.userData && mat.userData.tile) || 1, n = ring.length;
    const at = (s, [u, v, du = 0, dv = 0]) => { const c = Math.cos(s.yaw || 0), q = Math.sin(s.yaw || 0), lx = u * (s.a - du) , lz = v * (s.b - dv); return [s.x + lx * c - lz * q, s.y, s.z + lx * q + lz * c]; };
    const arc = [0]; for (let i = 1; i < secs.length; i++) arc.push(arc[i - 1] + Math.hypot(secs[i].x - secs[i - 1].x, secs[i].y - secs[i - 1].y, secs[i].z - secs[i - 1].z));
    const round = [0]; for (let j = 1; j <= n; j++) { const p = at(secs[0], ring[j - 1]), q = at(secs[0], ring[j % n]); round.push(round[j - 1] + Math.hypot(q[0] - p[0], q[2] - p[2])); }
    const put = (p, u, v) => { P.push(...p); U.push(u / tile, v / tile); };
    const idx = [], quad = (i, j) => [[i, j], [i + 1, j + 1], [i, j + 1], [i, j], [i + 1, j], [i + 1, j + 1]];
    for (let j = 0; j < n; j++) for (let i = 0; i < secs.length - 1; i++) for (const [k, l] of quad(i, j)) { put(at(secs[k], ring[l % n]), arc[k], round[l]); idx.push((sharp ? j * n : 0) + (l % n)); }
    for (const [s, top] of [[secs[0], false], [secs[secs.length - 1], true]]) for (let j = 0; j < n; j++) { const v = [[s.x, s.y, s.z], at(s, ring[(j + 1) % n]), at(s, ring[j])]; if (!top) [v[1], v[2]] = [v[2], v[1]]; v.forEach((p) => { put(p, p[0], p[2]); idx.push(-1); }); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    { const N = g.attributes.normal, sum = new Map(), key = (i) => (sharp ? Math.floor(idx[i] / n) + ':' : '') + P[i * 3].toFixed(4) + P[i * 3 + 1].toFixed(4) + P[i * 3 + 2].toFixed(4), v = new T.Vector3();
      for (let i = 0; i < N.count; i++) if (idx[i] >= 0) { const k = key(i); sum.set(k, (sum.get(k) || new T.Vector3()).add(v.fromBufferAttribute(N, i))); }
      for (let i = 0; i < N.count; i++) if (idx[i] >= 0) { v.copy(sum.get(key(i))).normalize(); N.setXYZ(i, v.x, v.y, v.z); } }
    const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; };
  const CIRCLE = Array.from({ length: 10 }, (_, i) => [Math.cos((i / 10) * Math.PI * 2), Math.sin((i / 10) * Math.PI * 2)]);
  /* rectangle with a 5 mm arris on each corner */
  const BLADE = [[1, -1, 0, 0.006], [1, 1, 0, 0.006], [1, 1, 0.006, 0], [-1, 1, 0.006, 0], [-1, 1, 0, 0.006], [-1, -1, 0, 0.006], [-1, -1, 0.006, 0], [1, -1, 0.006, 0]];

  /* ---------------- the one chair: faces +z, 0.46 x 0.48 x 0.76, seat 0.45 ---------------- */
  function chair(mat) { const g = new T.Group(), W2 = 0.2;
    const leg = (x0, z0, x1, z1, y1) => g.add(loft(mat.wood, [0, 0.5, 1].map((t) => ({ y: y1 * t, x: x0 + (x1 - x0) * t, z: z0 + (z1 - z0) * t, a: 0.013 + 0.007 * t, b: 0.013 + 0.007 * t })), CIRCLE));
    for (const s of [-1, 1]) { leg(s * 0.212, 0.205, s * 0.19, 0.175, 0.4);
      g.add(loft(mat.wood, [[0, -0.218, 0.013], [0.22, -0.19, 0.018], [0.41, -0.17, 0.022], [0.53, -0.17, 0.018], [0.66, -0.175, 0.013]].map(([y, z, r]) => ({ y, x: s * (y ? 0.182 : 0.205), z, a: r, b: r })), CIRCLE)); }
    g.add(h.slab(h.roundRect(W2 * 2 + 0.02, 0.4, 0.07, 6), 0.035, mat.wood, 0, 0.375, 0.008, { bevel: 0.008 }));
    g.add(h.cushion(0.455, 0.042, 0.43, mat.fabric, 0, 0.406, 0.022, { n: 7, crown: 0.012 }));
    const out = [], inn = []; for (let i = 0; i <= 16; i++) { const u = i / 8 - 1, x = u * 0.208, z = -0.24 + 0.058 * u * u; out.push([x, z]); inn.push([x * 0.95, z + 0.042]); }
    const end = (p, q, s) => [1, 2, 3].map((k) => { const a = (k / 4) * Math.PI, m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], r = Math.hypot(p[0] - q[0], p[1] - q[1]) / 2; return [m[0] + s * Math.sin(a) * r, m[1] - s * Math.cos(a) * r]; });
    g.add(h.slab([...out, ...end(out[16], inn[16], 1), ...inn.reverse(), ...end(inn[16], out[0], -1)], 0.2, mat.fabric, 0, 0.56, 0, { bevel: 0.018 }));
    return g; }

  /* six chairs, pendant, centrepiece. `pull` draws the middle chair of a side in where the top has a waist */
  function setting({ mat, M, add, addCeil, g, lite }, pull = [0, 0]) {
    for (const s of [-1, 1]) for (const i of [-1, 0, 1]) { const c = chair(mat); c.position.set(i * 0.56, 0, s * (D / 2 - 0.24 - (i ? 0 : pull[s < 0 ? 0 : 1]))); if (s > 0) c.rotation.y = Math.PI; add(c); }
    if (!lite) add(h.lathe([[0, 0], [0.052, 0], [0.056, 0.01], [0.1, 0.032], [0.132, 0.068], [0.135, 0.074], [0.128, 0.074], [0.096, 0.04], [0.05, 0.02], [0, 0.017]], M.ceramic, 0.02, HT, 0));
    addCeil(h.rbox(1.2, 0.034, 0.066, 0.015, M.brass, 0, 1.556, 0), h.box(1.15, 0.008, 0.042, M.glow, 0, 1.55, 0, { cast: false }), h.rbox(0.92, 0.018, 0.07, 0.006, M.brass, 0, 2.882, 0));
    for (const s of [-1, 1]) addCeil(h.cyl(0.0022, 1.295, M.dark, s * 0.42, 1.59, 0, { seg: 6, cast: false }));
    g.userData.light = { y: 1.45, color: '#FFD9A8', i: 2.6 }; }

  const top = (ctx, pts, t, bevel) => ctx.add(h.slab(pts, t, ctx.M.marble, 0, HT - t, 0, { bevel }));

  const foot = [[-0.8, -D / 2, 0.8, -TD / 2], [-W / 2, -TD / 2, W / 2, TD / 2], [-0.8, TD / 2, 0.8, D / 2]];
  const reg = (id, label, order, build) => C.register({ id, t: 'dining', label, group: 'Dining tables', order, w: W, d: D, h: HT, foot, uses: ['wood', 'fabric'], names: { fabric: 'Chairs' }, defaults: { fabric: 'oat' }, build });

  /* 1: racetrack top with a soft bullnose, two pill-plan columns set across it on recessed plinths */
  reg('dining-1', 'Racetrack marble, oak columns', 30, (ctx) => { const { add, mat, M } = ctx;
    top(ctx, h.stadium(W, TD, 32), 0.036, 0.014);
    for (const s of [-1, 1]) { add(upright(h.slab(h.stadium(0.2, 0.54, 16), 0.712, mat.wood, s * 0.57, 0.012, 0, { bevel: 0.004 })));
      add(h.slab(h.stadium(0.176, 0.516, 16), 0.012, M.dark, s * 0.57, 0, 0, { bevel: 0.001 })); }
    setting(ctx); });

  /* 3: kidney top (deep waist in front, shallow behind) on two open U loops, each turned a little */
  const KIDNEY = (() => { const p = h.curve([[-0.95, 0], [-0.87, -0.31], [-0.58, -0.47], [-0.24, -0.405], [0.04, -0.35], [0.32, -0.415], [0.62, -0.475], [0.88, -0.32], [0.95, 0.01], [0.86, 0.33], [0.6, 0.47], [0.33, 0.405], [0.16, 0.22], [0, 0.17], [-0.17, 0.23], [-0.37, 0.41], [-0.63, 0.475], [-0.88, 0.32]], 144);
    const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    return p.map(([x, z]) => [((x - x0) / (x1 - x0) - 0.5) * W, ((z - z0) / (z1 - z0) - 0.5) * TD]); })();
  const LOOP = (() => { const sh = new T.Shape(); sh.moveTo(-0.262, 0.73);
    sh.bezierCurveTo(-0.305, 0.43, -0.245, 0.17, -0.155, 0.018); sh.quadraticCurveTo(-0.142, 0, -0.118, 0); sh.lineTo(0.118, 0); sh.quadraticCurveTo(0.142, 0, 0.155, 0.018);
    sh.bezierCurveTo(0.245, 0.17, 0.305, 0.43, 0.262, 0.73); sh.lineTo(0.158, 0.73);
    sh.bezierCurveTo(0.182, 0.45, 0.15, 0.22, 0.078, 0.104); sh.quadraticCurveTo(0.064, 0.084, 0.038, 0.084); sh.lineTo(-0.038, 0.084); sh.quadraticCurveTo(-0.064, 0.084, -0.078, 0.104);
    sh.bezierCurveTo(-0.15, 0.22, -0.182, 0.45, -0.158, 0.73);
    return sh.getPoints(14).map((v) => [v.x, v.y]); })();
  reg('dining-3', 'Organic marble, oak loops', 31, (ctx) => { const { add, mat } = ctx;
    top(ctx, KIDNEY, 0.036, 0.012);
    for (const s of [-1, 1]) { const m = upright(h.panel(LOOP.map(([x, y]) => [x, Math.min(y, 0.726)]), 0.086, mat.wood, s * 0.58, 0, 0, { bevel: 0.014 })); m.rotation.y = Math.PI / 2 + s * 0.24; add(m); }
    setting(ctx, [0.04, 0.13]); });

  /* 4: rounded rectangle on two crossing blades, narrow under the top, leaning and twisting out to a wide flat foot */
  reg('dining-4', 'Marble, oak X base', 32, (ctx) => { const { add, mat } = ctx;
    top(ctx, h.roundRect(W, TD, 0.085, 8), 0.038, 0.01);
    for (const s of [-1, 1]) add(loft(mat.wood, Array.from({ length: 17 }, (_, i) => { const t = i / 16, e = (1 - t) * (1 - t);
      return { y: 0.722 * t, x: s * (-0.54 + 0.98 * t), z: s * (0.2 - 0.36 * t), a: 0.108 + 0.052 * e, b: 0.038 + 0.006 * e, yaw: -0.3 + s * 0.3 * (1 - t) }; }), BLADE, true));
    setting(ctx); });
})();
