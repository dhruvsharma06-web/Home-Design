/* B4 — the live 3D world: exterior (landing), dollhouse, walk-inside, placing and editing furniture, day / evening. */
(function () {
  const B = window.B4; if (!B) return;
  const T = B.T, AD = window.ADDONS || {}, HOUSE = window.HOUSE, EYE = 1.6, F4 = window.B4F, CAT = window.B4Catalog;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  /* the only plain objects that can still be added; everything else comes from the catalogue */
  const ACC = { plant: { label: 'Plant', w: 0.5, d: 0.5 }, floorlamp: { label: 'Floor lamp', w: 0.35, d: 0.35 }, rug: { label: 'Rug', w: 2.4, d: 1.7 }, sidetable: { label: 'Side table', w: 0.42, d: 0.42 } };
  const NAMES = { tv: 'television', nightstand: 'bedside table', chair: 'chair', stool: 'stool', desk: 'desk', bench: 'bench', lounge: 'chair', lounger: 'lounger', aasan: 'prayer mat', boulder: 'boulder', verna: 'car', wardrobe: 'wardrobe', counter: 'kitchen', island: 'kitchen island', tall: 'crockery unit', fridge: 'fridge', wc: 'WC', basin: 'basin', washer: 'washing machine', liftcar: 'lift', mandir: 'Mandir', onyx: 'marble wall', marblewall: 'marble wall', poolflush: 'pool', jacuzzi: 'jacuzzi', fountain2: 'fountain', gatepillar: 'gate', gate2: 'gate', pitbench: 'pit seating', pittable: 'pit table' };
  const FACES = ['n', 'e', 's', 'w'], LOOK = ['wood', 'fabric', 'accent', 'accent2'], BACKED = new Set(['sofa', 'bed', 'armchair', 'tv', 'lounge', 'desk', 'wardrobe', 'bench']), SPARE = 2, LAMPS = 12, UNDO = 60, ADDED = 150, SNAP = 0.35;
  /* ---- plan helpers: an item is { x, y, w, d, face }; w runs along x, d along y ---- */
  const swapped = (face) => face === 'e' || face === 'w', has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
  const sizeOf = (f) => (swapped(f.face) ? [f.d, f.w] : [f.w, f.d]);
  const mid = (f) => [f.x + f.w / 2, f.y + f.d / 2];
  const posed = (f, face, cx, cy, size = sizeOf(f)) => { const [w, d] = swapped(face) ? [size[1], size[0]] : size; return { ...f, face, w, d, x: cx - w / 2, y: cy - d / 2 }; };
  const design = (id) => (typeof id === 'string' && CAT.list().find((d) => d.id === id)) || null;
  const labelOf = (f) => { const d = CAT.defFor(f); return d ? d.label : (ACC[f.t] && ACC[f.t].label) || (NAMES[f.t] ? NAMES[f.t][0].toUpperCase() + NAMES[f.t].slice(1) : f.t); };
  const colourOK = (c) => typeof c === 'string' && (has(F4.FABRICS, c) || /^#[0-9a-f]{6}$/i.test(c));
  /** saved furniture of one level, checked field by field: anything unknown, moved out of the house or out of date is ignored */
  function clean(floor, raw) {
    const s = { m: {}, del: {}, add: [] }, num = (v, b) => typeof v === 'number' && isFinite(v) && v > -1 && v < b, obj = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}); raw = obj(raw);
    const at = (r) => num(r.x, floor.w) && num(r.y, floor.h) && FACES.includes(r.face);
    const look = (r, o) => { if (has(F4.WOODS, r.wood) || r.wood === null) o.wood = r.wood; for (const k of LOOK.slice(1)) if (colourOK(r[k]) || r[k] === null) o[k] = r[k]; if (typeof r.flip === 'boolean') o.flip = r.flip; return o; };
    const own = (i, t) => { const f = /^\d+$/.test(i) && floor.furn[i]; return f && f.t === t && B.isMovable(f) ? f : null; };
    for (const [i, t] of Object.entries(obj(raw.del))) if (own(i, t)) s.del[i] = t;
    for (const [i, r] of Object.entries(obj(raw.m))) { const f = r && own(i, r.t); if (!f || !at(r) || (f.design && !r.design)) continue; const d = design(r.design); if (r.design && !(d && d.t === f.t) && r.design !== f.design) continue; s.m[i] = look(r, { t: f.t, x: r.x, y: r.y, face: r.face, design: r.design || null }); }
    const ids = new Set(); for (const r of (Array.isArray(raw.add) ? raw.add : []).slice(0, ADDED)) { if (!r || typeof r !== 'object' || !Number.isInteger(r.id) || ids.has(r.id) || !at(r)) continue; const d = design(r.design); if (d ? d.t !== r.t : r.design || !has(ACC, r.t)) continue; ids.add(r.id); s.add.push(look(r, { id: r.id, t: r.t, x: r.x, y: r.y, face: r.face, design: d ? d.id : null })); }
    return s;
  }
  /* the ghost has its own light-free shader, so showing it never recompiles the lit materials */
  const GHOST = { vertexShader: 'varying vec3 vN; void main(){ vN = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: ['uniform vec3 base; uniform vec3 tint; varying vec3 vN;', 'void main(){ float l = 0.62 + 0.38 * dot(normalize(vN), normalize(vec3(0.35, 0.85, 0.4))); gl_FragColor = vec4(mix(base, tint, 0.6) * l, 0.66);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n') };
  const LOOKS = {
    day: { sun: 2.1, sunC: '#FFF1DE', hemi: 0.55, env: 0.5, exp: 0.92, bg: 1, lights: 0.3, accent: 0.4, onyx: 0.4, shade: 0.4, bloom: 0.08, fog: '#C9D6DA', sunPos: [22, 20, 15] },
    evening: { sun: 0.35, sunC: '#9FB6E8', hemi: 0.34, env: 0.2, exp: 0.95, bg: 0.035, lights: 0.65, accent: 0.6, onyx: 0.65, shade: 0.8, bloom: 0.2, fog: '#0B0F16', sunPos: [-18, 14, 12] },
    dusk: { sun: 0.75, sunC: '#FFB98A', hemi: 0.2, env: 0.32, exp: 0.98, bg: 0.42, lights: 1.25, accent: 1.2, onyx: 1.0, shade: 1.2, bloom: 0.36, fog: '#4A5568', sunPos: [-26, 9, 14] },
  };
  /* rooms are lit by soft, neutral indoor light (not by the hills photo, which turned ceilings brown and marble white), with real sun through the windows */
  const INDOOR = {
    day: { sun: 1.9, hemi: 0.6, env: 0.62, exp: 0.95, lights: 0.22, accent: 0.42, bloom: 0.06, ceil: 0.34 },
    evening: { sun: 0.14, hemi: 0.2, env: 0.2, exp: 1.0, lights: 0.62, accent: 0.75, bloom: 0.16, ceil: 0.05 },
  };

  class World {
    constructor(el, cb = {}) {
      this.el = el; this.cb = cb;
      const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
      this.mobile = matchMedia('(hover: none)').matches || innerWidth < 800;
      this.quality = 'auto';                                                                // full quality where the machine can hold it, lighter where it cannot
      const r = this.renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.pr = this._cap(); r.setPixelRatio(this.pr); r.setSize(w, h);
      r.toneMapping = T.ACESFilmicToneMapping; r.outputColorSpace = T.SRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;           // redrawn only when something moves, see _shade()
      B.setAniso(r.capabilities.getMaxAnisotropy());
      el.appendChild(r.domElement); r.domElement.style.touchAction = 'none';
      this.scene = new T.Scene(); this.scene.background = new T.Color('#0c0f14'); this.scene.fog = new T.Fog('#C9D6DA', 90, 520);
      this.camera = new T.PerspectiveCamera(40, w / h, 0.05, 1200);
      this.sun = new T.DirectionalLight('#FFE7C8', 2.3); this.sun.castShadow = true;
      const sm = this.mobile ? 2048 : 4096; this.sun.shadow.mapSize.set(sm, sm);
      Object.assign(this.sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 110 }); this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
      this.scene.add(this.sun, this.sun.target);
      this.fill = new T.HemisphereLight('#F4F2EC', '#CDBFA6', 0.75); this.scene.add(this.fill);
      this.pool = Array.from({ length: this.mobile ? 8 : LAMPS }, () => { const l = new T.PointLight('#FFD3A0', 0, 7, 1.8); l.userData.k = 0; this.scene.add(l); return l; });
      this._envInit(); this._composer(w, h);
      this.mode = 'ext'; this.look = 'day'; this.night = false; this.lights = []; this.items = []; this.roomMeshes = []; this.col = []; this.boxes = []; this.zones = []; this.walls = []; this.lamps = []; this.extDirty = new Set();
      const mq = matchMedia('(prefers-reduced-motion: reduce)'); this.calm = mq.matches; mq.addEventListener && mq.addEventListener('change', () => { this.calm = mq.matches; });
      this.orbit = { theta: -0.5, phi: 1.25, radius: 40, target: new T.Vector3(0, 6.2, 1.25) }; this.goal = { theta: -0.5, phi: 1.25, radius: 40, target: new T.Vector3(0, 6.2, 1.25) };
      this.home = { theta: -0.5, phi: 1.25, radius: 40 };
      this.player = { x: 0, y: 0, yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, vx: 0, vy: 0, eye: EYE }; this.keys = {}; this.joy = { x: 0, y: 0 }; this.walkTo = null; this.o = new T.Vector3();
      this.ray = new T.Raycaster(); this.ptr = new T.Vector2(); this.hot = false; this.touch = false; this.ft = [];
      this._backdrop();
      this._bind(); new ResizeObserver(() => this.resize()).observe(el);
      this._t = performance.now(); this._loop = this._loop.bind(this); requestAnimationFrame(this._loop);
    }
    _cap() { const d = devicePixelRatio || 1; return this.quality === 'ultra' ? Math.min(d, 3) : this.quality === 'high' ? Math.min(d, 2) : this.quality === 'auto' ? Math.min(d, this.mobile ? 1.5 : 2, this.prMax || 9) : this.quality === 'med' ? Math.min(d, 1.5) : 1; }

    _envInit() {
      const pm = new T.PMREMGenerator(this.renderer);
      // indoors: a calm off-white room with soft daylight on two sides. The stock studio room has lamps so bright that polished marble mirrored them as white
      const rm = new T.Scene(), pan = (w, h, c, k, x, y, z, rx = 0, ry = 0) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide, toneMapped: false })); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); rm.add(p); };
      const H2 = Math.PI / 2; pan(10, 10, '#F6F1E8', 1.15, 0, 3, 0, H2); pan(10, 10, '#C9B8A2', 0.55, 0, -2, 0, H2); for (const [x, z, ry] of [[5, 0, H2], [-5, 0, H2], [0, 5, 0], [0, -5, 0]]) pan(10, 5, '#E9E1D4', 0.62, x, 0.5, z, 0, ry);
      pan(5, 2.4, '#F3F6F8', 2.1, 4.95, 0.9, 0.5, 0, H2); pan(3.4, 2.6, '#F3F6F8', 1.8, 0.5, 0.8, 4.95); pan(1.6, 1.2, '#FFE9CC', 1.7, -1.5, 2.95, -1, H2);
      this.scene.environment = this.envIn = pm.fromScene(rm, 0.05).texture; rm.children.forEach((q) => { q.geometry.dispose(); q.material.dispose(); });
      if (AD.RGBELoader) new AD.RGBELoader().load('assets/env/hills_1k.hdr', (hdr) => { hdr.mapping = T.EquirectangularReflectionMapping; this.envOut = pm.fromEquirectangular(hdr).texture; hdr.dispose(); this._applyLook(); }, undefined, () => {});
      new T.TextureLoader().load('assets/env/hills.jpg', (t) => { t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace; this.sky = t; this._bg(); }, undefined, () => {});
    }
    _backdrop() {
      // gradient sky dome (day / evening); the photo backdrop is no longer used
      const mat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: new T.Color('#6F9BC8') }, hor: { value: new T.Color('#D3DDE1') }, sun: { value: new T.Vector3(0.6, 0.35, 0.7).normalize() }, glow: { value: new T.Color('#FFF1D6') } },
        vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 sun; uniform vec3 glow; varying vec3 vP; void main(){ float h = clamp(vP.y, 0.0, 1.0); vec3 c = mix(hor, top, pow(h, 0.5)); float s = max(dot(normalize(vP), sun), 0.0); c += glow * pow(s, 24.0) * 0.35; gl_FragColor = vec4(c, 1.0);' + String.fromCharCode(10) + '#include <tonemapping_fragment>' + String.fromCharCode(10) + '#include <colorspace_fragment>' + String.fromCharCode(10) + '}' });
      this.sky3d = new T.Mesh(new T.SphereGeometry(1000, 48, 24), mat); this.sky3d.renderOrder = -3; this.scene.add(this.sky3d);
      this.skyLook = { day: ['#6F9BC8', '#D3DDE1', '#C9D4D8'], evening: ['#060A14', '#232C40', '#1B2232'], dusk: ['#2C3A5A', '#C79A7E', '#5B5560'] };
    }
    _bg() {
      const L = LOOKS[this.look];
      const out = this.mode !== 'doll', SL = this.skyLook[this.look] || this.skyLook.day; if (this.sky3d) { this.sky3d.visible = out; this.sky3d.material.uniforms.top.value.set(SL[0]); this.sky3d.material.uniforms.hor.value.set(SL[1]); this.sky3d.material.uniforms.glow.value.set(this.look === 'day' ? '#FFF1D6' : '#000000'); } if (false && this.backdrop) { this.backdrop.visible = false; const tx = this.bdTex[this.look === 'day' ? 'day' : 'evening']; this.bdParts[0].material.map = tx[0]; this.bdParts[1].material.map = tx[1]; if (this.site && this.site.groundMat) this.site.groundMat.color.set(this.look === 'day' ? '#98AA6C' : '#3C4636'); this.backdrop.position.y = 30.5 + (this.mode === 'walk' && this.o ? this.o.y * 0.0 : 0); }
      if (out) { this.scene.background = new T.Color(SL[1]); this.scene.backgroundIntensity = 1; }
      else { this.scene.background = new T.Color(this.mode === 'doll' ? '#0b0d11' : L.fog); this.scene.backgroundIntensity = 1; }
      this.scene.fog.color.set(SL[2]); this.scene.fog.near = this.mode === 'doll' ? 3000 : 45; this.scene.fog.far = this.mode === 'doll' ? 4000 : 1050;
    }
    _composer(w, h) {
      this.composer = null; this.ao = null; this.bloom = null;
      if (this.quality === 'low' || !AD.EffectComposer) return;
      const c = this.composer = new AD.EffectComposer(this.renderer, new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }));
      c.setPixelRatio(this.pr); c.addPass(new AD.RenderPass(this.scene, this.camera));
      if ((this.quality === 'high' || this.quality === 'ultra' || (this.quality === 'auto' && !this.mobile && !this.slow)) && AD.GTAOPass) { try { const ao = new AD.GTAOPass(this.scene, this.camera, w, h); ao.blendIntensity = 0.85; ao.updateGtaoMaterial && ao.updateGtaoMaterial({ radius: 0.4, distanceExponent: 1.4, thickness: 1, scale: 1.05, samples: this.quality === 'ultra' ? 16 : 10 }); c.addPass(ao); this.ao = ao; } catch (e) { console.warn('AO off', e); } }
      this.bloom = new AD.UnrealBloomPass(new T.Vector2(w, h), 0.18, 0.7, 0.93); this.bloom.enabled = this.slow !== 2; c.addPass(this.bloom); c.addPass(new AD.OutputPass());
    }
    setQuality(q) { this.quality = q; this.slow = false; this.prMax = 0; this.ft = []; this.pr = this._cap(); this.renderer.setPixelRatio(this.pr); const s = q === 'ultra' || ((q === 'high' || q === 'auto') && !this.mobile) ? 4096 : 2048; if (this.sun.shadow.mapSize.x !== s) { this.sun.shadow.mapSize.set(s, s); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } } if (this.composer) { this.composer.passes.forEach((p) => p.dispose && p.dispose()); this.composer.dispose(); } this._composer(this.el.clientWidth, this.el.clientHeight); this._applyLook(); }
    resize() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.renderer.setSize(w, h); if (this.composer) this.composer.setSize(w, h); this.camera.aspect = w / h; this._offset(); this.camera.updateProjectionMatrix(); this._fit(); }
    /** keep the model clear of the panels: px = shift to the right, py = shift up, cw / ch = width and height hidden by panels */
    setOffset(px, py = 0, cw = 0, ch = 0) { this.offPx = px; this.offPy = py; this.offW = cw; this.offH = ch; this._offset(); this.camera.updateProjectionMatrix(); this._fit(); }
    _offset() { const w = this.el.clientWidth, h = this.el.clientHeight; if ((this.offPx || this.offPy) && this.mode === 'doll') this.camera.setViewOffset(w, h, -(this.offPx || 0), this.offPy || 0, w, h); else this.camera.clearViewOffset(); }
    /** camera distance at which a sphere of radius R always fits the free part of the window, whatever its shape */
    _fitR(R, fov) { const d = this.mode === 'doll', w = this.el.clientWidth - (d ? this.offW || 0 : 0), h = this.el.clientHeight || 1, fh = Math.max(h * 0.25, h - (d ? this.offH || 0 : 0)), t = Math.tan((fov * Math.PI) / 360); return R / Math.sin(Math.min(Math.atan((t * fh) / h), Math.atan(t * Math.max(0.3, w / h)))); }
    _fit() { const R = this.mode === 'ext' ? this._fitR(11.5, 40) : this.mode === 'doll' && this.floor ? this._fitR(Math.hypot(this.floor.w, this.floor.h) / 2 + 1.2, 38) : 0; if (!R) return; const zoom = this.goal.radius / this.home.radius || 1; this.home.radius = R; this.goal.radius = R * zoom; }

    /* ---------------- site + exterior ---------------- */
    _site() { if (!this.site) { this.site = B.buildSite(); this.scene.add(this.site.group); } return this.site; }
    /** one storey of the exterior, furnished the way the visitor left it */
    _extLevel(f) {
      const old = this.extLv[f.id]; if (old) { this.ext.remove(old.group); this._dispose(old.group); }
      const lv = (this.extLv[f.id] = B.buildLevel(f, { shell: true, furn: this._layout(f) })); lv.group.position.set(f.id === 'g' ? -4.875 : -3.375, HOUSE.elev[f.id], f.id === 'g' ? -9.5 : -6.5); this.ext.add(lv.group);
      this.extDirty.delete(f.id); this.extLights = Object.values(this.extLv).flatMap((l) => l.lights);
    }
    _extSync() { if (!this.ext || !this.extDirty.size) return; for (const f of window.FLOORS) if (this.extDirty.has(f.id)) this._extLevel(f); if (this.mode === 'ext') { this.lights = this.extLights; this._applyLook(); } }
    showExterior() {
      this._quit(); this._site();
      if (!this.ext) {
        const g = this.ext = new T.Group(); this.extPick = []; this.extLv = {};
        for (const f of window.FLOORS) {
          this._extLevel(f); const e = HOUSE.elev[f.id];
          const hh = f.id === 'g' ? 3.3 : f.id === 't' ? 3.4 : 3.2, pk = new T.Mesh(new T.BoxGeometry(7.9, hh, 16.6), new T.MeshBasicMaterial({ color: '#FFE2B0', transparent: true, opacity: 0, depthWrite: false }));
          pk.position.set(0, e + hh / 2 - 0.3, 1.25); pk.userData.floorId = f.id; pk.renderOrder = 5; g.add(pk); this.extPick.push(pk);
          const ed = new T.LineSegments(new T.EdgesGeometry(pk.geometry), new T.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 })); pk.add(ed); pk.userData.edge = ed;
        }
        this.scene.add(g);
      } else this._extSync();
      if (this.level) this.level.group.visible = false;
      this.ext.visible = true; this.site.group.visible = true; this.site.plotLite.visible = false;
      this.mode = 'ext'; this.look = this.night ? 'evening' : 'day'; this.lights = this.extLights; this.camera.fov = 40; this._offset(); this.camera.updateProjectionMatrix();
      this.home = { theta: 3.1416, phi: 1.36, radius: this._fitR(11.5, 40) }; this.goal.target.set(0, 6.4, 1.25); Object.assign(this.goal, this.home);
      if (!this._extSeen) { this._extSeen = true; Object.assign(this.orbit, { theta: 2.45, phi: 1.18, radius: this.home.radius * 1.5 }); this.orbit.target.set(0, 6.4, 1.25); }
      if (this.calm) { Object.assign(this.orbit, this.home); this.orbit.target.copy(this.goal.target); }
      this.tween = null; this.diving = null; this.hoverId = null; this._applyLook(); this._bg(); this.renderer.domElement.style.cursor = 'grab'; this.idle = 0;
    }
    /** screen position (px) beside a level, for the hover card */
    levelAnchor(id) { const e = HOUSE.elev[id], v = new T.Vector3(0, e + 1.5, 1.25).project(this.camera), r = this.el.getBoundingClientRect(); return { x: (v.x * 0.5 + 0.5) * r.width, y: (-v.y * 0.5 + 0.5) * r.height }; }
    hoverLevel(id) { this.extHover = id; (this.extPick || []).forEach((p) => { const on = p.userData.floorId === id; p.material.opacity = on ? 0.1 : 0; p.userData.edge.material.opacity = on ? 0.9 : 0; }); }
    /** fly toward a level, then hand over */
    diveTo(id, done) { this.hoverLevel(null); if (this.calm) { done && done(); return; } const e = HOUSE.elev[id]; this.goal.target.set(0, e + 1.4, 1.25); this.goal.radius = 15; this.goal.phi = 1.05; this.diving = { t: 0, start: performance.now(), done }; }
    /** resolves once no camera move is running */
    settle() { const t0 = performance.now(); return new Promise((r) => { const go = () => ((this.tween || this.diving) && performance.now() - t0 < 3000 ? setTimeout(go, 40) : r()); go(); }); }

    /* ---------------- one level, in detail ---------------- */
    _dispose(root) { root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isLight && o.dispose) o.dispose(); if (o.userData.roomId && o.material) o.material.dispose(); }); }   // only the room highlights own their material, everything else is shared
    /** let go of everything that belongs to the level on screen */
    _quit() { if (this._letGo) this._letGo(); this._endGhost(); this._endDrag(false); this._select(null); this.walkTo = null; this.keys = {}; }
    load(floor) {
      this._quit(); if (this.level) { this.scene.remove(this.level.group); this._dispose(this.level.group); }
      this._site(); this.floor = floor;
      // through a hole in the floor you look down on the rooms below, as the visitor furnished them
      const below = floor.voidR && window.FLOORS.find((q) => q.level === floor.level - 1), plain = below && below.furn; let lv;
      try { if (below) below.furn = this._layout(below, plain); lv = this.level = B.buildLevel(floor, { furn: this._layout(floor) }); } finally { if (below) below.furn = plain; }
      this.o.set(floor.id === 'g' ? -4.875 : -3.375, HOUSE.elev[floor.id], floor.id === 'g' ? -9.5 : -6.5); lv.group.position.copy(this.o);
      this.scene.add(lv.group); this.col = lv.col; this.boxes = lv.boxes; this.roomMeshes = lv.roomMeshes; this.items = lv.items; this.lights = lv.lights; this.ceil = lv.ceil;
      this._lampPool(); this._bounds();
      if (this.ext) this.ext.visible = false;
      this.centre = new T.Vector3(this.o.x + floor.w / 2, this.o.y + 0.5, this.o.z + floor.h / 2);
      const v = floor.orbit || {}; this.mode = 'doll'; this.hoverId = null;
      this.home = { theta: v.theta ?? 2.52, phi: v.phi ?? 0.86, radius: this._fitR(Math.hypot(floor.w, floor.h) / 2 + 1.2, 38) };
      this.goal.target.copy(this.centre); Object.assign(this.goal, this.home);
      Object.assign(this.orbit, this.calm ? this.home : { theta: this.home.theta + 0.5, phi: Math.max(0.05, this.home.phi - 0.22), radius: this.home.radius * 1.35 }); this.orbit.target.copy(this.centre);
      this.tween = null; this.diving = null;
      this.look = this.night ? 'evening' : 'day'; this.setMode('doll', true); this._applyLook(); this._later();
      if (this.cb.onHistory) this.cb.onHistory(this._past().length);
    }
    /** models that arrive late (plants, lamps) get the light settings too */
    _later() { this.freshUntil = performance.now() + 30000; clearTimeout(this._lt); this._lt = setTimeout(() => this._applyLook(), 2500); }
    setMode(mode, silent) {
      this.mode = mode; const inside = mode === 'walk';
      if (this.ceil) this.ceil.visible = inside; if (this.site) { this.site.group.visible = inside || mode === 'ext'; this.site.plotLite.visible = inside && this.floor && this.floor.id !== 'g'; }
      if (this.level) this._overhead(this.level.group);
      this._bg(); this._offset(); this.camera.fov = mode === 'walk' ? 68 : 38; this.camera.updateProjectionMatrix();
      this._cursor(); if (!silent && this.cb.onMode) this.cb.onMode(mode);
    }
    _cursor(c) { this.renderer.domElement.style.cursor = c || (this.ghost ? 'copy' : this.mode === 'walk' ? 'crosshair' : 'grab'); }
    /** canopies and pendants hang from the ceiling: shown only while walking, and only where there is a ceiling */
    _overhead(root) { root.traverse((o) => { if (!o.userData.ceilPart) return; let p = o; while (p && !p.userData.f) p = p.parent; o.visible = this.mode === 'walk' && (!p || this._roofed(...mid(p.userData.f))); }); }
    _roofed(x, y) { const F = this.floor, inR = (r) => x > r[0] && x < r[2] && y > r[1] && y < r[3]; return F.openAir ? !!F.roof && inR(F.roof) : !(F.dbl && inR(F.dbl)); }
    overview() { if (this.mode === 'ext') return; if (this.mode !== 'walk') { Object.assign(this.goal, this.home); this.goal.target.copy(this.centre); return; }
      const from = this._pose(); this.walkTo = null; this.setMode('doll'); this.home.radius = this._fitR(Math.hypot(this.floor.w, this.floor.h) / 2 + 1.2, 38); Object.assign(this.orbit, this.home); Object.assign(this.goal, this.home); this.orbit.target.copy(this.centre); this.goal.target.copy(this.centre); this._orbitCam(); this._fly(from, this._pose(), 1.4); }
    _pose() { return { p: this.camera.position.clone(), q: this.camera.quaternion.clone(), fov: this.camera.fov }; }
    _fly(from, to, dur, done) { this.tween = { from, to, t: 0, dur: this.calm ? 0.01 : dur, done }; }
    /** stand at plan point `a`, looking toward plan point `b` */
    enter(a, b, dur = 1.9) {
      const from = this._pose(), p = this.player; from.fov = this.mode === 'walk' ? this.camera.fov : 38;
      p.x = a[0]; p.y = a[1]; p.vx = p.vy = 0; this._unstick(0.05); const dx = b[0] - p.x, dy = b[1] - p.y, dh = (b[2] ?? 1.2) - (a[2] ?? EYE);
      p.yaw = p.tyaw = Math.atan2(-dx, -dy); p.pitch = p.tpitch = Math.atan2(dh, Math.hypot(dx, dy)); p.eye = EYE + this._floorY(p.x, p.y);
      this.setMode('walk'); this._walkCam(); this._fly(from, this._pose(), dur);
    }
    enterRoom(id) { if (!this.floor) return false; const r = this.floor.rooms.find((x) => x.id === id); if (!r) return false; const c = r.cam || this._autoCam(r); this.enter(c.from, c.to); if (this.cb.onRoom) this.cb.onRoom(id); return true; }
    enterSpawn() { if (!this.floor) return; const a = this.floor.spawn.to, yaw = (a[2] * Math.PI) / 180; this.enter([a[0], a[1], EYE], [a[0] + Math.sin(yaw) * 3, a[1] - Math.cos(yaw) * 3, 1.3]); }
    standAt(pt, yawDeg) { const yaw = (yawDeg * Math.PI) / 180; this.enter([pt[0], pt[1], EYE], [pt[0] + Math.sin(yaw) * 3, pt[1] - Math.cos(yaw) * 3, 1.4], 0.01); }
    liftPose() { const id = this.floor.id; return id === 'g' ? { at: [3.3, 9.65], yaw: 90 } : id === 't' ? { at: [1.0, 7.7], yaw: 90 } : { at: [2.0, 7.62], yaw: 90 }; }
    _autoCam(r) { const [a, b, c, d] = B.bbox(B.roomPts(r)), long = (d - b) > (c - a); return { from: long ? [(a + c) / 2, d - 0.45, 1.5] : [c - 0.45, (b + d) / 2, 1.5], to: [(a + c) / 2 - (long ? 0 : 0.6), (b + d) / 2 - (long ? 0.6 : 0), 1.0] }; }
    state() {
      const w = this.where(), F = this.floor, inn = this.mode !== 'ext' && F, r = this.mode === 'walk' && F ? this.roomAt(w.x, w.y) : null, room = (f) => (this.roomAt(...mid(f)) || {}).id;
      return { view: this.mode === 'ext' ? 'exterior' : this.mode === 'doll' ? 'dollhouse' : 'walking', level: inn ? F.id : null, room: r && r.id, time: this.night ? 'evening' : 'day', house: B.THEME(), finishes: Object.fromEntries(['f1', 'f2', 'f3'].map((id) => [id, F4.get(id)])),
        furniture: inn ? this.items.map((g) => { const f = g.userData.f, o = { type: f.t, room: room(f) }; for (const k of ['design', ...LOOK]) if (f[k]) o[k] = f[k]; return o; }) : [], selected: this.selected ? this.selected.userData.f.design || this.selected.userData.f.t : null };
    }

    /* ---------------- light ---------------- */
    setNight(n) { this.night = n; this.look = n ? 'evening' : 'day'; this._applyLook(); this._bg(); }
    _applyLook() {
      const inside = this.mode !== 'ext' && !(this.floor && this.floor.openAir), L = inside && INDOOR[this.look] ? { ...LOOKS[this.look], ...INDOOR[this.look] } : LOOKS[this.look], m = B.mats();
      this.scene.environment = (inside ? this.envIn : this.envOut) || this.envIn || null; this.fill.color.set(inside ? '#F8F4ED' : '#F4F2EC'); this.fill.groundColor.set(inside ? '#EDE3D4' : '#CDBFA6'); m.ceiling.emissive.copy(m.ceiling.color); m.ceiling.emissiveIntensity = L.ceil || 0;
      this.sun.intensity = L.sun; this.sun.color.set(L.sunC); this.fill.intensity = L.hemi; this.renderer.toneMappingExposure = L.exp;
      const c = this.mode === 'ext' ? new T.Vector3(0, 4, 1) : this.centre || new T.Vector3(), sp = this.mode === 'ext' && this.look === 'day' ? [16, 24, -18] : L.sunPos; this.sun.target.position.copy(c); this.sun.position.set(c.x + sp[0], c.y + sp[1], c.z + sp[2]);
      if (this.mode === 'ext' && this.look !== 'day') this.fill.intensity = 0.24;
      const dim = (mt) => { if (mt && !Array.isArray(mt) && 'envMapIntensity' in mt) mt.envMapIntensity = L.env * ((mt.userData && mt.userData.baseEnv) ?? 1); }; for (const k in m) dim(m[k]); this.scene.traverse((o) => dim(o.material));
      const boost = this.mode === 'ext' && this.look !== 'day' ? 2.6 : 1; (this.lights || []).forEach((l) => { l.visible = false; l.intensity = l.userData.base * (l.userData.accent ? L.accent : L.lights) * boost; }); this._shade(1500);
      m.onyx.emissiveIntensity = L.onyx; m.villaGlass.emissiveIntensity = this.look === 'day' ? 0 : 0.16; m.shade.emissiveIntensity = L.shade; if (this.bloom) this.bloom.strength = L.bloom;
    }
    /** redraw the sun's shadows for the next `ms`; the rest of the time they are reused */
    _shade(ms = 500) { this.shadeT = Math.max(this.shadeT || 0, performance.now() + ms); }
    /** The house has 20 to 40 lamps, but only a dozen real lights exist. They follow the visitor to the lamps that matter most and fade
        over when that changes, so a level can hold any number of lamps and three.js never recompiles its materials. */
    _follow(dt) {
      const L = this.lights || [], fresh = L !== this._fl || this.mode !== this._fm; this._ft = (this._ft || 0) - dt;
      if (fresh || this._ft <= 0) {
        this._ft = 0.25; this._fl = L; this._fm = this.mode; const v = new T.Vector3(), walk = this.mode === 'walk', c = this.camera.position, room = walk && this.floor ? this.roomAt(this.player.x, this.player.y) : null, held = new Set(this.pool.map((p) => p.userData.src));
        const rate = (l) => { l.getWorldPosition(v); if (!walk) return -l.userData.base * (l.userData.accent ? 0.5 : 1); const q = room && this.roomAt(v.x - this.o.x, v.z - this.o.z); return v.distanceTo(c) - (q && q === room ? 4 : 0) - (held.has(l) ? 0.8 : 0) - (l.userData.accent ? 0 : 0.6); };
        this._want = new Set(L.filter((l) => l.userData.base > 0 && l.intensity > 0).map((l) => [rate(l), l]).sort((a, b) => a[0] - b[0]).slice(0, this.pool.length).map((x) => x[1]));
      }
      const free = [...this._want].filter((l) => !this.pool.some((p) => p.userData.src === l));
      for (const p of this.pool) { const u = p.userData; if (fresh && !this._want.has(u.src)) { u.src = null; u.k = 0; }
        if (!u.src && free.length) { u.src = free.shift(); u.k = fresh ? 1 : 0; }
        const on = u.src && this._want.has(u.src); u.k = Math.max(0, Math.min(1, u.k + (on ? dt : -dt) / 0.35)); if (u.src) { u.src.getWorldPosition(p.position); p.color.copy(u.src.color); p.distance = u.src.distance; p.decay = u.src.decay; p.intensity = u.src.intensity * u.k; if (!on && u.k === 0) u.src = null; } else p.intensity = 0; }
    }
    setTheme(th) { B.applyTheme(th); }

    /* ---------------- input ---------------- */
    /** is the visitor typing? (colour pickers do not count, so undo still works right after one) */
    static typing(t) { return !!(t && t.matches && t.matches('textarea, select, [contenteditable], input:not([type=color]):not([type=radio]):not([type=checkbox])')); }
    _bind() {
      const el = this.renderer.domElement, on = (k, f, o) => el.addEventListener(k, f, o), fingers = new Map(); let down = null, moved = 0, pinch = null; this._letGo = () => { down = null; };
      const pos = (e) => { const r = el.getBoundingClientRect(); this.ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); this.touch = e.pointerType === 'touch'; };
      const spread = () => { const [a, b] = [...fingers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
      const pan = (dx, dy) => { const k = this.orbit.radius * 0.0016, t = this.goal.target, c = this.centre, th = this.orbit.theta; t.x = Math.min(c.x + 9, Math.max(c.x - 9, t.x - (Math.cos(th) * dx + Math.sin(th) * dy) * k)); t.z = Math.min(c.z + 12, Math.max(c.z - 12, t.z - (-Math.sin(th) * dx + Math.cos(th) * dy) * k)); };
      const zoom = (k) => { const ext = this.mode === 'ext'; this.idle = 0; if (this.mode !== 'walk') this.goal.radius = Math.min(ext ? 90 : 60, Math.max(ext ? 16 : 4, this.goal.radius * k)); else { this.camera.fov = Math.min(85, Math.max(35, this.camera.fov * k)); this.camera.updateProjectionMatrix(); } };
      on('pointerdown', (e) => {
        if (this.tween || this.diving) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch (err) {}
        this.idle = 0; this.walkTo = null; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
        if (fingers.size > 1) { this._endDrag(false); down = null; pinch = fingers.size === 2 ? spread() : null; return; }        // two fingers zoom and pan; they never click or drag
        pos(e); moved = 0; down = { id: e.pointerId, x: e.clientX, y: e.clientY, btn: e.button, item: null, off: null }; if (this.mode === 'ext') return;
        if (this.ghost) { const p = this.touch && this._aim(true); if (p) down.off = [this.ghost.at[0] - p[0], this.ghost.at[1] - p[1]]; return; }
        const hit = e.button === 0 && this._pick(); if (hit && hit.item && (!this.touch || hit.item === this.selected)) down.item = hit.item;        // on touch a piece is tapped first, then dragged, so looking around never moves the sofa
      });
      on('pointermove', (e) => {
        if (fingers.has(e.pointerId)) fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (fingers.size > 1) { if (fingers.size === 2) { const s = spread(); if (pinch && s.d) { zoom(pinch.d / s.d); if (this.mode === 'doll') pan(s.x - pinch.x, s.y - pinch.y); } pinch = s; } return; }
        if (!down) { pos(e); this.hot = !this.touch; return; } if (e.pointerId !== down.id) return;
        pos(e); const dx = e.clientX - down.x, dy = e.clientY - down.y; down.x = e.clientX; down.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        if (this.ghost && this.touch) { const p = moved > 6 && down.off && this._aim(true); if (p) this._ghostTo([p[0] + down.off[0], p[1] + down.off[1]]); return; }
        if (down.item) { if (!this.drag && moved < 5) return; if (!this.drag) this._startDrag(down.item); this._dragTo(); return; }
        if (this.mode !== 'walk') {
          if ((down.btn === 2 || e.shiftKey) && this.mode === 'doll') pan(dx, dy);
          else { this.goal.theta -= dx * 0.006; this.goal.phi = Math.min(this.mode === 'ext' ? 1.5 : 1.45, Math.max(this.mode === 'ext' ? 0.5 : 0.04, this.goal.phi - dy * 0.005)); }
        } else { this.player.tyaw += dx * 0.0042; this.player.tpitch = Math.max(-1.2, Math.min(1.2, this.player.tpitch + dy * 0.0036)); }
      });
      on('pointerup', (e) => {
        fingers.delete(e.pointerId); if (!down || e.pointerId !== down.id) return; const d = down; down = null;
        if (this.drag) { this._endDrag(true); return; } if (moved > 8 || this.tween || this.diving || d.btn !== 0) return; pos(e);
        if (this.mode === 'ext') { const id = this._pickLevel(); if (id && this.cb.onLevel) this.cb.onLevel(id); return; }
        if (this.ghost) { this._ghostClick(); return; }
        const hit = this._pick(), had = this.selected; if (this.cb.onDoor) this.cb.onDoor((hit && hit.door && hit.door.userData.door.key) || null); if (hit && hit.item) { this._select(hit.item); return; } if (hit && hit.door) { this.toggleDoor(hit.door); return; }
        if (had) this._select(null);
        if (this.mode === 'doll') { const id = !had && this._pickRoom(); if (id) this.enterRoom(id); }                                               // with a piece selected, a click elsewhere only lets go of it
        else { const p = this._aim(false, 0.4); if (p) this.walkTo = { x: p[0], y: p[1], t: 0 }; }
      });
      on('pointercancel', (e) => { fingers.delete(e.pointerId); if (down && e.pointerId === down.id) down = null; this._endDrag(false); });
      on('pointerleave', () => { if (down) return; this.hot = false; if (this.mode === 'ext') { this.hoverLevel(null); this.cb.onLevelHover && this.cb.onLevelHover(null); } else if (this.hoverId) this._hoverRoom(null); });
      on('contextmenu', (e) => e.preventDefault());
      on('wheel', (e) => { e.preventDefault(); if (e.deltaY) zoom(1 + Math.sign(e.deltaY) * (this.mode === 'walk' ? 0.05 : 0.09)); }, { passive: false });
      addEventListener('keydown', (e) => {
        if (World.typing(e.target) || this.paused || this.mode === 'ext') return; const k = (e.key || '').toLowerCase(), sel = this.selected;
        if (e.ctrlKey || e.metaKey) { if (k === 'z' && !e.shiftKey) { e.preventDefault(); if (this.ghost) this.cancelPlace(); else if (this.cb.onUndo) this.cb.onUndo(); else this.undo(); } return; } if (e.altKey) return;
        const arrow = { arrowup: [0, 1], arrowdown: [0, -1], arrowleft: [-1, 0], arrowright: [1, 0] }[k], free = !e.target.closest || !e.target.closest('button, a, input, [role=radiogroup]');
        if (arrow && this.mode === 'doll') { if (sel && free) { e.preventDefault(); this._nudge(...arrow, e.shiftKey ? 0.25 : 0.05); } return; }
        this.keys[e.code] = true;
        if (k === 'r') this.ghost ? this.rotateGhost() : sel && this.rotateSelected(); else if (k === 'f') this.ghost ? this.flipGhost() : sel && this.flipSelected();
        else if (k === 'enter' && this.ghost && free) this.dropGhost(); else if ((k === 'delete' || k === 'backspace') && sel) { e.preventDefault(); this.deleteSelected(); }
      });
      addEventListener('keyup', (e) => { this.keys[e.code] = false; }); addEventListener('blur', () => { this.keys = {}; fingers.clear(); down = null; this._endDrag(false); });
    }
    pause(on) { this.paused = on; }

    /* ---------------- what is under the pointer ---------------- */
    _shown(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
    _hits(list, far) { this.ray.setFromCamera(this.ptr, this.camera); this.ray.far = far; const h = this.ray.intersectObjects(list, true).find((x) => this._shown(x.object)); this.ray.far = Infinity; return h || null; }
    /** walls, fixed joinery, floor and (while walking) ceilings: everything you cannot see through */
    _solids() { const out = [], skip = new Set([...this.items, ...this.level.doors, this.ghost && this.ghost.g]); const go = (o) => { if (!o.visible || skip.has(o) || o.userData.roomId) return; if (o.isMesh && !(o.material.transparent && o.material.opacity < 0.6)) out.push(o); o.children.forEach(go); }; go(this.level.group); return out; }
    /** nearest piece of furniture or door, unless the building is in front of it */
    _pick() {
      if (!this.level) return null; const walk = this.mode === 'walk', a = this._hits(this.items, walk ? 9 : 400), b = this._hits(this.level.doors, walk ? 4 : 400), h = a && b ? (a.distance < b.distance ? a : b) : a || b;
      if (!h || this._hits(this._solids(), h.distance - 0.01)) return null; if (h === a) { const g = h.object.userData.item; return g && g.userData.movable ? { item: g } : null; }
      let d = h.object; while (d && !d.userData.door) d = d.parent; return d ? { door: d } : null;
    }
    toggleDoor(d, alone) { const s = d.userData.door; if (s.pair && !alone) { s.pair.forEach((q) => this.toggleDoor(q, true)); return; } s.open = !s.open; s.target = s.slide ? (s.open ? s.openX : s.shutX) : s.open ? s.openA : 0; if (!s.seg) return; const i = this.col.indexOf(s.seg); if (!s.open && i < 0) this.col.push(s.seg); if (s.open && i >= 0) this.col.splice(i, 1); this._unstick(); }
    _doors(dt) { const ds = (this.level && this.level.doors) || []; const k = 1 - Math.exp(-dt * 6); for (const d of ds) { const s = d.userData.door; const [o, a] = s.slide ? [d.position, 'x'] : [d.rotation, 'y'], q = s.target - o[a]; if (Math.abs(q) > 0.002) this._shade(80); o[a] += q * k; } }
    _pickLevel() { this.ray.setFromCamera(this.ptr, this.camera); const h = this.ray.intersectObjects(this.extPick || [], false)[0]; return h ? h.object.userData.floorId : null; }
    _pickRoom() { const h = this._hits(this.roomMeshes, 400); return h ? h.object.userData.roomId : null; }
    _floorPoint(y = 0) { this.ray.setFromCamera(this.ptr, this.camera); const p = new T.Vector3(); return this.ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), p) ? p : null; }
    /** plan point under the pointer: the floor, or the foot of the wall in front of it. `flat` ignores walls; `back` stays that far off a wall */
    _aim(flat, back = 0.03) {
      const eye = this.camera.position, reach = this.mode === 'walk' ? 9 : 400, p = this._floorPoint(this.o.y); let x, z, dist = p ? p.distanceTo(eye) : Infinity;
      if (p) { x = p.x; z = p.z; }
      if (!flat) { const h = this._hits(this._solids(), Math.min(dist, 400)); if (h && h.point.y > this.o.y + 0.04) { const n = h.face ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : new T.Vector3(); if (n.y < -0.5) return null; x = h.point.x + n.x * back; z = h.point.z + n.z * back; dist = 0; } }
      if (x === undefined) return null; if (dist !== 0 && this.mode === 'walk') { const l = Math.hypot(x - eye.x, z - eye.z); if (l > reach) { x = eye.x + ((x - eye.x) / l) * reach; z = eye.z + ((z - eye.z) / l) * reach; } }
      return [x - this.o.x, z - this.o.z];
    }
    _hoverRoom(id) { this.hoverId = id; this.highlight(id); this.cb.onHover && this.cb.onHover(id); }
    _hover() {
      if (this.drag || this.tween || this.diving || this.ghost) return;
      if (this.mode === 'ext') { const id = this._pickLevel(); if (id !== this.extHover) { this.hoverLevel(id); this.cb.onLevelHover && this.cb.onLevelHover(id); } this._cursor(id ? 'pointer' : 'grab'); return; }
      const hit = this._pick(), id = this.mode === 'doll' && !hit && !this.selected ? this._pickRoom() : null;
      this._cursor(hit ? (hit.item ? 'grab' : 'pointer') : id ? 'pointer' : ''); if (id !== this.hoverId) this._hoverRoom(id);
    }
    highlight(id) { (this.roomMeshes || []).forEach((r) => { r.material.opacity = r.userData.roomId === id ? 0.2 : 0; }); }

    /* ---------------- what the visitor changed: one plain record per level, saved on this device ---------------- */
    _key(id = this.floor.id) { return 'b4-layout6-' + id; }
    _store(floor = this.floor) { const L = (this.layouts = this.layouts || {}); if (!L[floor.id]) { let raw = null; try { raw = JSON.parse(localStorage.getItem(this._key(floor.id)) || 'null'); } catch (e) {} L[floor.id] = clean(floor, raw); } return L[floor.id]; }
    _put(floor = this.floor) { try { localStorage.setItem(this._key(floor.id), JSON.stringify(this._store(floor))); } catch (e) { if (!this.noSave) { this.noSave = true; this._hint('This browser is not saving changes. They last until you close the page'); } } this.extDirty.add(floor.id); }
    _past() { const P = (this.past = this.past || {}); return P[this.floor.id] || (P[this.floor.id] = []); }
    /** the level's furniture list with those changes applied */
    _layout(floor, base = floor.furn) {
      const st = this._store(floor), out = [], full = (r, was) => { const d = CAT.get(r.design), size = was && (was.design || null) === (r.design || null) ? sizeOf(was) : d ? [d.w, d.d] : ACC[r.t] ? [ACC[r.t].w, ACC[r.t].d] : sizeOf(was); [r.w, r.d] = swapped(r.face) ? [size[1], size[0]] : size; for (const k of [...LOOK, 'design']) if (r[k] == null) delete r[k]; return r; };
      base.forEach((f, i) => { if (st.del[i]) return; const r = st.m[i]; out.push(r ? full({ ...f, ...r, idx: i }, f) : { ...f, idx: i }); });
      st.add.forEach(({ id, ...r }) => out.push(full({ ...r, idx: 'a' + id, added: true }))); return out;
    }
    _state(f) { const r = { t: f.t, x: +f.x.toFixed(3), y: +f.y.toFixed(3), face: f.face || 'n', design: f.design || null, flip: !!f.flip }; for (const k of LOOK) r[k] = f[k] || null; return r; }
    _record(st, f, floor = this.floor) {
      const r = this._state(f); if (f.added) { const a = st.add.find((x) => 'a' + x.id === f.idx); if (a) Object.assign(a, r); return; }
      const was = floor.furn[f.idx]; if (was && JSON.stringify(this._state(was)) === JSON.stringify(r)) delete st.m[f.idx]; else st.m[f.idx] = r;
    }
    /** every edit goes through here, so every edit can be undone. Quick repeats with the same key count as one step */
    _change(key, fn) {
      const st = this._store(), was = JSON.stringify(st); fn(st); if (JSON.stringify(st) === was) return false; const P = this._past(), last = P[P.length - 1], now = performance.now();
      if (key && last && last.key === key && now - last.t < 1200) last.t = now; else P.push({ key, t: now, was }); if (P.length > UNDO) P.shift();
      this._put(); if (this.cb.onHistory) this.cb.onHistory(P.length); return true;
    }
    _save(g, key) { return this._change(key && key + g.userData.idx, (st) => this._record(st, g.userData.f)); }
    /** when the last furniture edit on this level was made (0 = nothing to undo) */
    lastEdit() { if (!this.floor || this.mode === 'ext') return 0; if (this.pv) return performance.now(); const P = this._past(); return P.length ? P[P.length - 1].t : 0; }
    undo() {
      if (!this.floor || this.mode === 'ext') return false; this._endDrag(false);
      if (this.pv) { const g = this.pv.g; this._endPreview(false); this._rebuild(g, { ...g.userData.f }); this._applyLook(); return true; }                                              // an unfinished colour is the last step
      const s = this._past().pop(); if (!s) return false;
      this.layouts[this.floor.id] = JSON.parse(s.was); this._put(); this._sync(); if (this.cb.onHistory) this.cb.onHistory(this._past().length); return true;
    }
    resetLayout() { if (!this.floor) return; this._endGhost(); this._change('', (st) => { st.m = {}; st.del = {}; st.add = []; }); this._select(null); this._sync(); }
    /** bring the pieces on screen in line with the record, touching only what differs; the camera stays where it is */
    _sync() {
      const want = new Map(this._layout(this.floor).filter(B.isMovable).map((f) => [String(f.idx), f])), sel = this.selected && String(this.selected.userData.idx); this._select(null);
      const same = (a, b) => ['t', 'design', 'flip', ...LOOK].every((k) => (a[k] || null) === (b[k] || null)) && sizeOf(a).join() === sizeOf(b).join();
      for (const g of [...this.items]) { const k = String(g.userData.idx), f = want.get(k); want.delete(k); if (!f) this._unmount(g); else if (same(g.userData.f, f)) { Object.assign(g.userData.f, f); this._seat(g); } else this._rebuild(g, f); }
      for (const f of want.values()) this._mount(this._make(f));
      this._applyLook(); this._unstick(); const back = this.items.find((g) => String(g.userData.idx) === sel); if (back) this._select(back);
    }

    /* ---------------- shaders: compiled in parallel behind the veil, so entering a level never freezes the page ---------------- */
    /** draw nothing until every material on screen is ready; call it straight after load() or showExterior() */
    warm(limit = 20000) {
      const r = this.renderer, was = r.getRenderTarget(), t0 = performance.now(), tick = (this.hold = {}); let left; if (this.composer) r.setRenderTarget(this.composer.renderTarget1);
      try { left = r.compile(this.scene, this.camera); } catch (e) { console.warn(e); left = new Set(); } r.setRenderTarget(was);
      return this._compiled(left, t0 + limit).then(() => { if (this.hold === tick) this.hold = null; });
    }
    _compiled(left, until) { const P = this.renderer.properties; return new Promise((done) => { const go = () => { for (const m of [...left]) { const p = P.get(m).currentProgram; if (!p || p.isReady()) left.delete(m); } if (left.size && performance.now() < until) setTimeout(go, 30); else done(); }; go(); }); }
    /** models that arrive after the level did are compiled first and shown once ready, instead of freezing the view */
    _late() {
      if (!this.level || this.mode === 'ext' || performance.now() > (this.freshUntil || 0)) return; const r = this.renderer, P = r.properties, fresh = [];
      this.level.group.traverse((o) => { if (o.isMesh && o.visible && !Array.isArray(o.material) && !P.get(o.material).currentProgram) fresh.push(o); }); if (!fresh.length) return;
      const was = r.getRenderTarget(), left = new Set(); if (this.composer) r.setRenderTarget(this.composer.renderTarget1);
      try { for (const o of fresh) for (const m of r.compile(o, this.camera, this.scene)) left.add(m); } catch (e) { console.warn(e); } r.setRenderTarget(was);
      if ([...left].every((m) => { const p = P.get(m).currentProgram; return !p || p.isReady(); })) return; fresh.forEach((o) => { o.visible = false; }); this._compiled(left, performance.now() + 8000).then(() => fresh.forEach((o) => { o.visible = true; }));
    }
    /** while the visitor looks at the house, get the interior versions of its materials ready */
    prewarm() {
      if (!this.ext || this.level || this.mode !== 'ext') return; const r = this.renderer, was = r.getRenderTarget();
      this.ext.visible = false; if (this.composer) r.setRenderTarget(this.composer.renderTarget1);
      try { for (const o of [this.ext, this.site.group]) r.compile(o, this.camera, this.scene); } catch (e) { console.warn(e); } r.setRenderTarget(was); this.ext.visible = true;
    }

    /* ---------------- lamps: where each one hangs. They are records only; _follow() decides which of them the real lights stand in for ---------------- */
    _lampPool() {
      for (const g of this.items) for (const l of g.children.filter((c) => c.isPointLight)) { g.remove(l); l.dispose(); this.lights = this.lights.filter((x) => x !== l); }
      const n = this.items.filter((g) => g.userData.light).length + SPARE; this.lamps = Array.from({ length: n }, () => { const l = new T.PointLight('#FFD3A0', 0, 7, 1.8); Object.assign(l.userData, { base: 0, accent: true, of: null }); this.level.group.add(l); return l; });
      this.lights.push(...this.lamps); this.level.lights = this.lights; this.items.forEach((g) => this._lamp(g));
    }
    _lamp(g, off) {
      const L = g.userData.light; let l = g.userData.lamp; if (off || !L) { if (l) { l.userData.of = null; l.userData.base = l.intensity = 0; g.userData.lamp = null; } return; }
      if (!l) { l = this.lamps.find((p) => !p.userData.of); if (!l) { l = new T.PointLight('#FFD3A0', 0, 7, 1.8); l.visible = false; this.level.group.add(l); this.lamps.push(l); this.lights.push(l); } l.userData.of = g; l.userData.base = L.i; l.color.set(L.color); g.userData.lamp = l; }
      g.updateMatrix(); l.position.set((g.userData.f.flip ? -1 : 1) * (L.x || 0), L.y, L.z || 0).applyMatrix4(g.matrix);
    }

    /* ---------------- pieces on screen ---------------- */
    _make(f) { const g = B.buildFurn(f, { floorId: this.floor.id }); Object.assign(g.userData, { f, idx: f.idx, movable: true, keep: true }); g.traverse((o) => { o.userData.item = g; }); return g; }
    _mount(g, i = this.items.length) { const f = g.userData.f; this.level.group.add(g); this.items.splice(i, 0, g); if (!B.NOCOLLIDE.has(f.t)) { g.userData.boxes = B.footprint(f).map((r) => ({ ...r, item: g, t: f.t })); this.boxes.push(...g.userData.boxes); } this._seat(g); this._overhead(g); this._later(); return g; }
    _unmount(g) { if (this.selected === g) this._select(null); this._lamp(g, true); this._shade(); this.level.group.remove(g); const i = this.items.indexOf(g); if (i >= 0) this.items.splice(i, 1); this.boxes = this.level.boxes = this.boxes.filter((b) => b.item !== g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); return i; }
    _rebuild(g, f, quiet) { const n = this._make(f), sel = this.selected === g; if (sel) { this._ring(null); this.selected = null; } this._mount(n, Math.max(0, this._unmount(g))); if (sel && quiet) { this.selected = n; this._ring(n); } else if (sel) this._select(n); return n; }
    /** stand a piece where its record says: position, turn, collision boxes, lamp */
    _seat(g) { const f = g.userData.f, R = g.userData.boxes; g.position.set(f.x + f.w / 2, g.position.y, f.y + f.d / 2); g.rotation.y = B.ROT[f.face || 'n']; g.updateMatrixWorld(true); if (R) B.footprint(f).forEach((r, i) => R[i] && Object.assign(R[i], r)); this._lamp(g); this._shade(); if (this.mode === 'walk') this._overhead(g); }
    _ring(g) {
      if (this.selBox) { this.selBox.parent && this.selBox.parent.remove(this.selBox); this.selBox.geometry.dispose(); this.selBox.material.dispose(); this.selBox = null; } if (!g) return;
      g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), b = new T.Box3(), go = (o) => { if (o.userData.ceilPart) return; if (o.isMesh) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))); } o.children.forEach(go); }; go(g); if (b.isEmpty()) return;
      const s = b.getSize(new T.Vector3()), box = new T.BoxGeometry(s.x + 0.06, s.y + 0.04, s.z + 0.06); this.selBox = new T.LineSegments(new T.EdgesGeometry(box), new T.LineBasicMaterial({ color: '#FFD9A0' })); box.dispose();
      b.getCenter(this.selBox.position); this.selBox.raycast = () => {}; g.add(this.selBox);                                                          // a child of the piece: it moves, turns and disappears with it
    }
    _select(g) { if (this.pv && this.pv.g !== g) this._endPreview(true); this._ring(g); this.selected = g || null; if (this.cb.onSelect) this.cb.onSelect(g ? this.info(g) : null); }
    /** everything the edit card needs to know about a piece */
    info(g) {
      const f = g.userData.f, def = CAT.defFor(f), uses = (def && def.uses) || [], D = (def && def.defaults) || {}, names = { fabric: 'Upholstery', accent: 'Accent', accent2: 'Second accent', ...((def && def.names) || {}) }, base = { fabric: 'oat', accent: 'sage', accent2: 'rust' };
      const was = !f.added && this.floor.furn[f.idx];
      return { id: String(f.idx), name: labelOf(f), group: def ? def.group : 'Accessories', design: f.design || null, designs: def ? CAT.list().filter((d) => d.t === f.t).map((d) => ({ id: d.id, label: d.label })) : [], wood: uses.includes('wood') ? f.wood || F4.get(this.floor.id)[f.slot || 'oak'] : null,
        colours: LOOK.slice(1).filter((k) => uses.includes(k)).map((k) => ({ key: k, label: names[k], value: f[k] || D[k] || base[k], own: !!f[k] })), flips: !!(def && def.flips), copy: !!(def ? !def.fixed : ACC[f.t]), recoloured: LOOK.some((k) => (f[k] || null) !== ((was && was[k]) || null)) };
    }
    _hint(t) { if (this.cb.onHint) this.cb.onHint(t); return false; }

    /* ---------------- does it fit? ---------------- */
    /** everything besides walls and furniture that a piece cannot stand on, plus the wall faces it can snap to */
    _bounds() {
      const F = this.floor, Z = (this.zones = []), W = (this.walls = []), rect = (r, why) => Z.push({ x1: r[0], y1: r[1], x2: r[2], y2: r[3], why });
      for (const r of F.rooms) { const why = r.kind === 'void' ? 'There is no floor there' : r.kind === 'stair' ? 'That is the staircase' : r.kind === 'pool' ? 'That is the pool' : r.kind === 'pit' ? 'The conversation pit has its own seats' : /lift$/.test(r.id) ? 'That is the lift' : ''; if (why) rect(r.stairR || r.r, why); }
      for (const f of F.furn) { const R = [f.x, f.y, f.x + f.w, f.y + f.d]; if (f.t === 'skylight') rect(R, 'That is the skylight');
        if (f.t === 'pergola3') for (const x of [f.x, f.x + f.w - 0.25]) this.boxes.push({ x1: x, y1: f.y, x2: x + 0.25, y2: f.y + f.d, fixed: true });                      // its two blade columns
        if (f.t === 'marblewall') W.push(f.w < f.d ? { v: true, p: f.x + f.w / 2, a: f.y, b: f.y + f.d, h: f.w / 2 } : { v: false, p: f.y + f.d / 2, a: f.x, b: f.x + f.w, h: f.d / 2 }); }
      for (const [x1, y1, x2, y2, t] of F.walls) if (/^(d|dd|jd)$/.test(t || '')) Z.push({ x1: Math.min(x1, x2) - 0.06, y1: Math.min(y1, y2) - 0.06, x2: Math.max(x1, x2) + 0.06, y2: Math.max(y1, y2) + 0.06, why: 'That would block a doorway', door: true });
      const st = F.rooms.find((r) => r.kind === 'stair'), sy = st && (st.stairR || st.r)[3] - 0.05;                                                           // the line across the foot of the stairs is not a wall
      for (const s of this.col) { const v = Math.abs(s.x1 - s.x2) < 1e-3, h = Math.abs(s.y1 - s.y2) < 1e-3; if (v === h || (h && st && Math.abs(s.y1 - sy) < 1e-3)) continue; W.push(v ? { v, p: s.x1, a: Math.min(s.y1, s.y2), b: Math.max(s.y1, s.y2), h: s.r - 0.02 } : { v, p: s.y1, a: Math.min(s.x1, s.x2), b: Math.max(s.x1, s.x2), h: s.r - 0.02 }); }
    }
    /** calls cb(obstacle, overlap, reason) for everything in the way of item f; stops when cb returns true */
    _clashes(f, self, cb) {
      const e = 0.025, F = this.floor, flat = B.NOCOLLIDE.has(f.t), edge = (this.edge = this.edge || {});
      for (const r of B.footprint(f)) {
        const a = r.x1 + e, b = r.y1 + e, c = r.x2 - e, d = r.y2 - e, out = Math.max(-a, -b, c - F.w, d - F.h); if (out > 0 && cb(edge, out, 'That is outside the house')) return;
        const over = (X1, Y1, X2, Y2) => Math.min(X2 - a, c - X1, Y2 - b, d - Y1);
        for (const z of this.zones) { if (z.door && flat) continue; const p = over(z.x1, z.y1, z.x2, z.y2); if (p > 0 && cb(z, p, z.why)) return; }
        for (const s of this.col) { const p = over(Math.min(s.x1, s.x2) - s.r, Math.min(s.y1, s.y2) - s.r, Math.max(s.x1, s.x2) + s.r, Math.max(s.y1, s.y2) + s.r); if (p > 0 && cb(s, p, 'A wall is in the way')) return; }
        if (!flat) for (const o of this.boxes) { if ((self && o.item === self) || (o.t && B.NOCOLLIDE.has(o.t))) continue; const p = over(o.x1, o.y1, o.x2, o.y2); if (p > 0 && cb(o, p, o.item ? 'The ' + labelOf(o.item.userData.f).replace(/^[A-Z](?=[a-z])/, (m) => m.toLowerCase()) + ' is in the way' : 'A column is in the way')) return; }
      }
    }
    /** why item f cannot stand where it is, or null. `grace` = overlaps it already had, which may shrink but not grow */
    _why(f, self, grace) { let why = null; this._clashes(f, self, (o, p, w) => { if (grace && p <= (grace.get(o) ?? -1) + 0.004) return false; why = w; return true; }); return why; }
    _grace(f, self) { const m = new Map(); this._clashes(f, self, (o, p) => { m.set(o, Math.max(p, m.get(o) || 0)); }); return m; }
    /** no wall between two plan points? */
    _open(a, b) { const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return !this.col.some((s) => { const c = [s.x1, s.y1], d = [s.x2, s.y2]; return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0; }); }
    /** the nearest free spot around f, or null */
    _near(f, reach, self, ok) { for (let r = 0; r <= reach; r += 0.1) { const n = r ? Math.max(8, Math.round((6.283 * r) / 0.16)) : 1; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, q = { ...f, x: f.x + Math.cos(a) * r, y: f.y + Math.sin(a) * r }; if ((!ok || ok(q)) && !this._why(q, self)) return q; } } return null; }
    /** a good place for f in a room: back against a wall when it has a back, as close to the middle of that room as possible */
    _spot(f, room, self) {
      const b = B.bbox(B.roomPts(room)), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], [cw, cd] = sizeOf(f), inside = (q) => (this.roomAt(...mid(q)) || {}).id === room.id; let best = null, score = 1e9;
      if (BACKED.has(f.t)) for (const s of this.walls) for (const side of [-1, 1]) { const back = s.p + side * (s.h + 0.005 + cd / 2), face = s.v ? (side > 0 ? 'w' : 'e') : side > 0 ? 'n' : 's'; for (let al = Math.max(s.a, s.v ? b[1] : b[0]); al <= Math.min(s.b, s.v ? b[3] : b[2]); al += 0.1) { const q = posed(f, face, s.v ? back : al, s.v ? al : back, [cw, cd]), m = mid(q), k = Math.hypot(m[0] - c[0], m[1] - c[1]); if (k < score && inside(q) && !this._why(q, self)) { best = q; score = k; } } }
      return best || this._near(posed(f, f.face, ...c), 3, self, inside);
    }

    /* ---------------- placing: a ghost of the real design follows the pointer ---------------- */
    _fresh(spec, look = {}) { const def = design(spec) || CAT.list().find((d) => d.t === spec), a = !def && has(ACC, spec) && ACC[spec]; if (!def && !a) return null; return { ...look, t: def ? def.t : spec, ...(def ? { design: def.id } : {}), x: 0, y: 0, w: def ? def.w : a.w, d: def ? def.d : a.d, face: 'n', added: true, idx: 'ghost' }; }
    startPlace(spec, look) {
      if (!this.floor || this.mode === 'ext') return false; const f = this._fresh(spec, look); if (!f) return false; this._quit(); this.ghost = { f, g: null, ok: false, why: '', lock: false, live: false, at: [0, 0], sig: '' }; this._ghostBuild();
      const walk = this.mode === 'walk', keep = this.ptr.clone(), p = this.player; this.ptr.set(0, 0); let at = this._aim(walk); this.ptr.copy(keep);
      if (walk && (!at || Math.hypot(at[0] - p.x, at[1] - p.y) > 4)) at = [p.x - Math.sin(p.yaw) * 2.4, p.y - Math.cos(p.yaw) * 2.4]; if (!at) at = [this.floor.w / 2, this.floor.h / 2];
      this._ghostTo(at); if (!this.ghost.ok) { const q = this._near(posed(this.ghost.f, this.ghost.f.face, ...at), 5, null, walk && ((s) => this._open([p.x, p.y], mid(s)))); if (q) this._ghostTo(mid(q)); }
      this._cursor(); return true;
    }
    _ghostBuild() {
      const G = this.ghost; if (G.g) { this.level.group.remove(G.g); G.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); }
      const g = (G.g = B.buildFurn({ ...G.f, x: -G.f.w / 2, y: -G.f.d / 2 }, { floorId: this.floor.id })), [w, d] = sizeOf(G.f); G.mats = G.mats || new Map(); G.tint = G.tint || { value: new T.Color() }; g.userData.f = G.f;
      const line = new T.LineLoop(new T.BufferGeometry().setFromPoints([[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => new T.Vector3(x / 2, 0.02, z / 2))), G.line || (G.line = new T.LineBasicMaterial())); g.add(line); this.level.group.add(g); this._ghostSkin(); this._overhead(g);
    }
    _ghostSkin() { const G = this.ghost; G.g.traverse((o) => { if (o.isLight) o.visible = false; if (!o.isMesh || o.material.userData.ghost) return; const src = o.material; if (!G.mats.has(src)) { const W = src.userData && F4.WOODS[src.userData.wood], m = new T.ShaderMaterial({ ...GHOST, transparent: true, side: src.side, uniforms: { base: { value: new T.Color(W ? W.color : src.color || '#cccccc') }, tint: G.tint } }); m.userData.ghost = true; G.mats.set(src, m); } o.material = G.mats.get(src); o.castShadow = o.receiveShadow = false; }); }
    /** where f would go for a pointer at (px, py): back flush to a wall within reach, else free on the floor */
    _snap(f, px, py, lock) {
      const size = sizeOf(f), cd = size[1], c = [], here = posed(f, f.face, px, py);
      if (BACKED.has(f.t)) for (const s of this.walls) for (const side of [-1, 1]) {
        const face = s.v ? (side > 0 ? 'w' : 'e') : side > 0 ? 'n' : 's', al = s.v ? py : px, out = ((s.v ? px : py) - s.p) * side - s.h; if (lock && face !== f.face) continue;
        if (al < s.a - 0.1 || al > s.b + 0.1 || out < -s.h - 0.02 || out - cd / 2 > SNAP) continue; c.push({ s, face, al, back: s.p + side * (s.h + 0.005 + cd / 2), k: Math.abs(out) + (face === f.face ? 0 : 0.02) });
      }
      c.sort((a, b) => a.k - b.k); const at = (k, off) => (k.s.v ? posed(f, k.face, k.back, k.al + off, size) : posed(f, k.face, k.al + off, k.back, size));
      for (const k of c.slice(0, 4)) for (let i = 0; i <= 12; i++) for (const sg of i ? [1, -1] : [1]) { const q = at(k, sg * i * 0.05); if (!this._why(q)) return q; }
      if (!this._why(here)) return here; return this._near(here, 0.7, null, (q) => this._open([px, py], mid(q))) || (c[0] ? at(c[0], 0) : here);
    }
    _ghostTo(at) {
      const G = this.ghost, F = this.floor; at = [Math.min(F.w, Math.max(0, at[0])), Math.min(F.h, Math.max(0, at[1]))]; G.at = at; const q = this._snap(G.f, at[0], at[1], G.lock); Object.assign(G.f, { x: q.x, y: q.y, w: q.w, d: q.d, face: q.face }); G.why = this._why(G.f) || ''; G.ok = !G.why;
      G.g.position.set(q.x + q.w / 2, 0, q.y + q.d / 2); G.g.rotation.y = B.ROT[q.face]; G.tint.value.set(G.ok ? '#5FBF7A' : '#D8503F'); G.line.color.set(G.ok ? '#8FE3A4' : '#FF8A78'); this._ghostSkin(); this._overhead(G.g); this._ghostSay();
    }
    _ghostSay() { const G = this.ghost, def = G && CAT.defFor(G.f); if (this.cb.onPlace) this.cb.onPlace(G ? { name: labelOf(G.f), ok: G.ok, why: G.why, flips: !!(def && def.flips) } : null); }
    _ghostTick() { const G = this.ghost; if (this.hot) { G.live = true; this.hot = false; } if (!G.live || this.touch) return; const c = this.camera, sig = [this.ptr.x, this.ptr.y, ...c.position.toArray(), ...c.quaternion.toArray()].map((v) => v.toFixed(4)).join(); if (sig === G.sig) return; G.sig = sig; const p = this._aim(); if (p) this._ghostTo(p); }
    _ghostClick() { const G = this.ghost; if (!this.touch) { const p = this._aim(); if (p) this._ghostTo(p); this.dropGhost(); return; } if (this._hits([G.g], 400)) this.dropGhost(); else { const p = this._aim(); if (p) this._ghostTo(p); } }
    rotateGhost() { const G = this.ghost; if (!G) return; G.lock = true; Object.assign(G.f, posed(G.f, FACES[(FACES.indexOf(G.f.face) + 1) % 4], ...mid(G.f))); this._ghostTo(G.at); }
    flipGhost() { const G = this.ghost, def = G && CAT.defFor(G.f); if (!def || !def.flips) return; G.f.flip = !G.f.flip; this._ghostBuild(); this._ghostTo(G.at); }
    dropGhost() { const G = this.ghost; if (!G) return null; if (!G.ok) { this._hint(G.why); return null; } const f = G.f; this._endGhost(); return this._add(f); }
    cancelPlace() { if (!this.ghost) return false; this._endGhost(); return true; }
    _endGhost() { const G = this.ghost; if (!G) return; this.ghost = null; G.g.parent && G.g.parent.remove(G.g); G.g.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); G.mats.forEach((m) => m.dispose()); G.line.dispose(); this._cursor(); this._ghostSay(); }
    _add(f) { const st = this._store(); if (st.add.length >= ADDED) { this._hint('This level is full. Remove something first'); return null; } const id = st.add.reduce((m, r) => Math.max(m, r.id), 0) + 1; f = { ...f, idx: 'a' + id, added: true }; this._change('', (s) => s.add.push({ id, ...this._state(f) })); const g = this._mount(this._make(f)); this._applyLook(); this._unstick(); this._select(g); return g; }
    /** add straight away (used by the AI guide): `spec` = design id, type or accessory; `near` = room id */
    addItem(spec, near, look) {
      if (!this.floor || this.mode === 'ext') return null; const f = this._fresh(spec, look), p = this.player; if (!f) return null; this._endGhost();
      const room = this.floor.rooms.find((r) => r.id === near) || (this.mode === 'walk' && this.roomAt(p.x, p.y)) || this.floor.rooms.find((r) => r.id === 'living') || this.floor.rooms[0], q = this._spot(f, room); return q ? this._add(q) : null;
    }

    /* ---------------- editing a piece ---------------- */
    _startDrag(g) { g = this._live(g); if (this.selected !== g) this._select(g); const f = g.userData.f, p = this._floorPoint(this.o.y + (f.base || 0)), c = mid(f); this.drag = { g, x: f.x, y: f.y, off: p ? [c[0] + this.o.x - p.x, c[1] + this.o.z - p.z] : null, grace: this._grace(f, g) }; this._cursor('grabbing'); }
    _dragTo() { const D = this.drag, f = D.g.userData.f, p = this._floorPoint(this.o.y + (f.base || 0)); if (!p) return; if (!D.off) { const c = mid(f); D.off = [c[0] + this.o.x - p.x, c[1] + this.o.z - p.z]; } this._slide(D.g, p.x + D.off[0] - this.o.x - f.w / 2, p.z + D.off[1] - this.o.z - f.d / 2, D.grace); }
    /** keep the new place, or put the piece back; a click without a move writes nothing */
    _endDrag(keep) { const D = this.drag; if (!D) return; this.drag = null; const f = D.g.userData.f; if (!keep) { this._letGo(); f.x = D.x; f.y = D.y; this._seat(D.g); } else if (f.x !== D.x || f.y !== D.y) { this._save(D.g); this._unstick(); } this._cursor(); }
    /** move toward (x, y): settles on a wall it comes close to, slides along whatever blocks it */
    _slide(g, x, y, grace) {
      const f = g.userData.f, fits = (a, b) => !this._why({ ...f, x: a, y: b }, g, grace), v = swapped(f.face), sg = f.face === 'w' || f.face === 'n' ? 1 : -1, put = (a, b) => { f.x = a; f.y = b; this._seat(g); return true; };
      if (BACKED.has(f.t)) { const back = v ? (sg > 0 ? x : x + f.w) : sg > 0 ? y : y + f.d, a = v ? y : x, b = a + (v ? f.d : f.w); for (const s of this.walls) { if (s.v !== v || b < s.a || a > s.b) continue; const line = s.p + sg * (s.h + 0.005); if (Math.abs(back - line) > 0.12) continue; const nx = v ? x + line - back : x, ny = v ? y : y + line - back; if (fits(nx, ny)) return put(nx, ny); } }
      if (fits(x, y)) return put(x, y); const x0 = f.x, y0 = f.y;
      const reach = (at) => { if (at(1)) return 1; let lo = 0, hi = 1; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (at(m)) lo = m; else hi = m; } return lo; };
      const kx = reach((k) => fits(x0 + (x - x0) * k, y0)), nx = x0 + (x - x0) * kx, ky = reach((k) => fits(nx, y0 + (y - y0) * k)); return put(nx, y0 + (y - y0) * ky);
    }
    /** arrow keys in the dollhouse: right / up as seen on screen */
    _nudge(r, u, step) { const g = this._live(), f = g.userData.f, t = this.orbit.theta, vx = Math.cos(t) * r - Math.sin(t) * u, vy = -Math.sin(t) * r - Math.cos(t) * u, [dx, dy] = Math.abs(vx) > Math.abs(vy) ? [Math.sign(vx) * step, 0] : [0, Math.sign(vy) * step], n = { ...f, x: f.x + dx, y: f.y + dy }, why = this._why(n, g, this._grace(f, g)); if (why) return this._hint(why); f.x = n.x; f.y = n.y; this._seat(g); this._save(g, 'nudge'); this._unstick(); return true; }
    /** put a changed record on screen if it fits (nearby counts too); returns the piece or null */
    _try(g, f, reach, fail) {
      const old = g.userData.f, c = mid(old), fit = this._why(f, g, this._grace(old, g)) ? this._near(f, reach, g, (q) => this._open(c, mid(q))) : f; if (!fit) { this._hint(fail); return null; }
      const moved = Math.hypot(mid(fit)[0] - c[0], mid(fit)[1] - c[1]) > 0.6; const n = this._rebuild(g, fit); this._applyLook(); this._save(n); this._unstick(); if (moved) this._hint('Moved a little to make it fit'); return n;
    }
    rotateSelected() { const g = this._live(); if (!g) return false; const f = g.userData.f, q = posed(f, FACES[(FACES.indexOf(f.face || 'n') + 1) % 4], ...mid(f)); return !!this._try(g, q, Math.abs(f.w - f.d) / 2 + 0.7, 'There is no room to turn it here'); }
    flipSelected() { const g = this._live(), def = g && CAT.defFor(g.userData.f); if (!def || !def.flips) return false; return !!this._try(g, { ...g.userData.f, flip: !g.userData.f.flip }, 0.8, 'There is no room to flip it here'); }
    /** the same piece in another design, its back staying on the same line */
    _redesign(f, id) { const def = design(id); if (!def || def.t !== f.t) return null; const [w, d] = swapped(f.face) ? [def.d, def.w] : [def.w, def.d], [cx, cy] = mid(f), face = f.face || 'n', q = { ...f, face, design: id, w, d, x: face === 'w' ? f.x : face === 'e' ? f.x + f.w - w : cx - w / 2, y: face === 'n' ? f.y : face === 's' ? f.y + f.d - d : cy - d / 2 }; if (!def.flips) delete q.flip; return q; }
    setDesign(id, on) { const g = this._live(on), q = g && this._redesign(g.userData.f, id); if (!q || id === g.userData.f.design) return false; return !!this._try(g, q, 2.5, design(id).label + ' does not fit here. Make some space first'); }
    /** recolour: { wood, fabric, accent, accent2 }; null goes back to the design's own */
    setLook(patch, g = this.selected) { if (!g) return false; this._endPreview(false); const f = { ...g.userData.f }; for (const k of LOOK) if (has(patch, k)) { if (patch[k] && (k === 'wood' ? has(F4.WOODS, patch[k]) : colourOK(patch[k]))) f[k] = patch[k]; else delete f[k]; } const n = this._rebuild(g, f); this._applyLook(); this._save(n); return true; }
    resetLook() { const g = this.selected; if (!g) return false; const f = g.userData.f, was = (!f.added && this.floor.furn[f.idx]) || {}; return this.setLook(Object.fromEntries(LOOK.map((k) => [k, was[k] || null]))); }
    /** while a colour picker is open: one private material changes colour, nothing is rebuilt or saved */
    previewLook(key, hex) {
      const g = this.selected; if (!g || !colourOK(hex)) return; if (!this.pv || this.pv.key !== key || this.pv.g !== g) {
        this._endPreview(true); const probe = '#010203', cur = this.selected, n = this._rebuild(cur, { ...cur.userData.f, [key]: probe }, true), src = F4.fabricMat(probe), mat = src.clone(); n.userData.f = cur.userData.f; n.traverse((o) => { if (o.isMesh && o.material === src) o.material = mat; }); this.pv = { g: n, key, mat, hex }; this._applyLook(); }
      this.pv.hex = hex; this.pv.mat.color.set(hex);
    }
    /** the piece to work on, once an open colour preview has been settled (settling it rebuilds the piece) */
    _live(g = this.selected) { if (this.pv) { const mine = this.pv.g === g; this._endPreview(true); if (mine) g = this.selected; } return g; }
    _endPreview(keep) { const P = this.pv; if (!P) return; this.pv = null; if (keep) { const f = { ...P.g.userData.f, [P.key]: P.hex }, n = this._rebuild(P.g, f); this._applyLook(); this._save(n); } P.mat.dispose(); }
    duplicateSelected() { const g = this._live(); if (!g || !this.info(g).copy) return false; const { idx, slot, ...f } = g.userData.f; if (slot && !f.wood) f.wood = this.info(g).wood; const c = mid(f), q = this._near(f, 3, null, (s) => this._open(c, mid(s))); if (q) return !!this._add(q); const look = Object.fromEntries([...LOOK, 'flip'].filter((k) => f[k]).map((k) => [k, f[k]])); this.startPlace(f.design || f.t, look); return this._hint('No free space beside it. Choose a spot for the copy'); }
    deleteSelected() { const g = this.selected; if (!g) return false; this._remove([g]); return true; }
    _remove(list) { this._endPreview(false); this._change('', (st) => list.forEach((g) => { const f = g.userData.f; if (f.added) st.add = st.add.filter((x) => 'a' + x.id !== f.idx); else { st.del[f.idx] = f.t; delete st.m[f.idx]; } })); list.forEach((g) => this._unmount(g)); this._select(null); }
    /** move a piece: to a room, or by dx / dy metres (dx = east, dy = south) */
    moveItem(g, opt) {
      g = this._live(g);
      const f = g.userData.f, r = opt.room && this.floor.rooms.find((x) => x.id === opt.room); if (opt.room && !r) return false;
      const q = r ? this._spot(f, r, g) : this._near({ ...f, x: f.x + (+opt.dx || 0), y: f.y + (+opt.dy || 0) }, 1, g); if (!q || Math.hypot(q.x - f.x, q.y - f.y) < 0.02) return false; const n = this._rebuild(g, q); this._applyLook(); this._save(n); this._unstick(); return true;
    }
    /** pieces by type or design id, optionally within a room */
    find(type, roomId) { return this.items.filter((g) => { const f = g.userData.f; return (!type || f.t === type || f.design === type) && (!roomId || (this.roomAt(...mid(f)) || {}).id === roomId); }); }
    removeItems(type, roomId) { const l = this.find(type, roomId); if (l.length) this._remove(l); return l.length; }
    /** one dining design for the whole house; returns the levels where it did not fit */
    setDiningAll(id) {
      if (!design(id) || design(id).t !== 'dining') return []; this._live(); const missed = [];
      for (const F of window.FLOORS.filter((x) => /^f\d$/.test(x.id))) { if (!this._layout(F).some((f) => f.t === 'dining')) { missed.push(F.id); continue; }      // its table was removed: say so
        if (this.floor === F && this.mode !== 'ext') { const sel = this.selected; for (const g of this.find('dining')) { const q = this._redesign(g.userData.f, id); if (q.design === g.userData.f.design) continue; const n = this._try(g, q, 2.5, 'The dining table does not fit on this floor'); if (!n) missed.push(F.id); } if (sel && !this.selected) this._select(null); continue; }
        const st = this._store(F), was = JSON.stringify(st); this._layout(F).filter((f) => f.t === 'dining').forEach((f) => { const q = this._redesign(f, id); if (q) this._record(st, q, F); }); if (JSON.stringify(st) !== was) { const P = (this.past = this.past || {}); (P[F.id] = P[F.id] || []).push({ key: '', t: 0, was }); this._put(F); }
      }
      if (this.mode === 'ext') this._extSync(); return missed;
    }
    diningOf(floor = this.floor) { const f = floor && this._layout(floor).find((x) => x.t === 'dining'); return f ? f.design : null; }

    /* ---------------- walking ---------------- */
    _floorY(x, y) { const p = this.floor.rooms.find((r) => r.kind === 'pit'); if (!p) return 0; const [a, b, c, d] = p.r, e = Math.min(x - a, c - x, y - b, d - y); return e <= 0 ? 0 : -0.45 * Math.min(1, e / 0.5); }
    /** nearest standing room within reach if the player is inside something, on the same side of the walls when possible */
    _clear(x, y, R) {
      const F = this.floor; if (x < 0.3 || y < 0.3 || x > F.w - 0.3 || y > F.h - 0.3) return false;
      for (const z of this.zones) if (!z.door && /floor|lift|stair/.test(z.why) && x > z.x1 && x < z.x2 && y > z.y1 && y < z.y2) return false;
      for (const s of this.col) { const vx = s.x2 - s.x1, vy = s.y2 - s.y1, L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((x - s.x1) * vx + (y - s.y1) * vy) / L)) : 0; if (Math.hypot(x - s.x1 - vx * t, y - s.y1 - vy * t) < R + s.r - 0.01) return false; }
      for (const b of this.boxes) if (b.t !== 'pitbench' && Math.hypot(x - Math.max(b.x1, Math.min(x, b.x2)), y - Math.max(b.y1, Math.min(y, b.y2))) < R - 0.01) return false; return true;
    }
    _unstick(R = 0.22) {
      const p = this.player; if (!this.floor || (R === 0.22 && this.mode !== 'walk') || this._blockFree(p.x, p.y, R)) return; let far = null;
      for (let r = 0.05; r < 5; r += 0.07) for (let i = 0, n = Math.max(12, Math.round(r * 40)); i < n; i++) { const a = (i / n) * 6.283, x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (!this._clear(x, y, 0.22)) continue; if (this._open([p.x, p.y], [x, y])) { p.x = x; p.y = y; p.vx = p.vy = 0; this.walkTo = null; return; } far = far || [x, y]; }
      if (far) { [p.x, p.y] = far; p.vx = p.vy = 0; this.walkTo = null; }
    }
    /** only furniture and doors can trap someone; standing on the stairs or by the pool is fine */
    _blockFree(x, y, R) { for (const b of this.boxes) if (b.t !== 'pitbench' && Math.hypot(x - Math.max(b.x1, Math.min(x, b.x2)), y - Math.max(b.y1, Math.min(y, b.y2))) < R - 0.01) return false; return !this.col.some((s) => { const vx = s.x2 - s.x1, vy = s.y2 - s.y1, L = vx * vx + vy * vy, t = L ? Math.max(0, Math.min(1, ((x - s.x1) * vx + (y - s.y1) * vy) / L)) : 0; return Math.hypot(x - s.x1 - vx * t, y - s.y1 - vy * t) < Math.min(R, 0.1) + s.r - 0.01; }); }
    _collide(px, py) {
      const R = 0.22;
      for (let it = 0; it < 3; it++) {
        for (const s of this.col) { const vx = s.x2 - s.x1, vy = s.y2 - s.y1, L = vx * vx + vy * vy; let t = L ? ((px - s.x1) * vx + (py - s.y1) * vy) / L : 0; t = Math.max(0, Math.min(1, t)); const cx = s.x1 + vx * t, cy = s.y1 + vy * t; let dx = px - cx, dy = py - cy, dist = Math.hypot(dx, dy), min = R + s.r; if (dist < min) { if (dist < 1e-5) { dx = 1; dy = 0; dist = 1; } px = cx + (dx / dist) * min; py = cy + (dy / dist) * min; } }
        for (const b of this.boxes) { if (b.t === 'pitbench') continue; const cx = Math.max(b.x1, Math.min(px, b.x2)), cy = Math.max(b.y1, Math.min(py, b.y2)); let dx = px - cx, dy = py - cy, dist = Math.hypot(dx, dy); if (dist < R) { if (dist < 1e-5) { const l = px - b.x1, r = b.x2 - px, u = py - b.y1, dn = b.y2 - py, mn = Math.min(l, r, u, dn); if (mn === l) px = b.x1 - R; else if (mn === r) px = b.x2 + R; else if (mn === u) py = b.y1 - R; else py = b.y2 + R; } else { px = cx + (dx / dist) * R; py = cy + (dy / dist) * R; } } }
        px = Math.max(0.3, Math.min(this.floor.w - 0.3, px)); py = Math.max(0.3, Math.min(this.floor.h - 0.3, py));
      }
      return [px, py];
    }
    _walk(dt) {
      const p = this.player, k = this.keys; let f = 0, s = 0;
      if (k.KeyW || k.ArrowUp) f += 1; if (k.KeyS || k.ArrowDown) f -= 1; if (k.KeyD) s += 1; if (k.KeyA) s -= 1;
      if (k.ArrowLeft || k.KeyQ) p.tyaw += dt * 1.8; if (k.ArrowRight || k.KeyE) p.tyaw -= dt * 1.8;
      f += -this.joy.y; s += this.joy.x;
      const kl = 1 - Math.exp(-dt * 16); p.yaw += (p.tyaw - p.yaw) * kl; p.pitch += (p.tpitch - p.pitch) * kl;       // smoothed look
      let tx = 0, ty = 0; const sp = k.ShiftLeft || k.ShiftRight ? 3.4 : 1.9;
      if (f || s) { this.walkTo = null; const l = Math.max(1, Math.hypot(f, s)); f /= l; s /= l; tx = (-Math.sin(p.yaw) * f + Math.cos(p.yaw) * s) * sp; ty = (-Math.cos(p.yaw) * f - Math.sin(p.yaw) * s) * sp; }
      else if (this.walkTo) { const dx = this.walkTo.x - p.x, dy = this.walkTo.y - p.y, dist = Math.hypot(dx, dy); this.walkTo.t += dt; if (dist < 0.3 || this.walkTo.t > 8) this.walkTo = null; else { const v = Math.min(2.4, 0.5 + dist * 1.3); tx = (dx / dist) * v; ty = (dy / dist) * v; } }
      const ka = 1 - Math.exp(-dt * (tx || ty ? 7 : 9)); p.vx += (tx - p.vx) * ka; p.vy += (ty - p.vy) * ka;                 // eased acceleration
      if (Math.abs(p.vx) + Math.abs(p.vy) > 0.004) { const [nx, ny] = this._collide(p.x + p.vx * dt, p.y + p.vy * dt); if (this.walkTo && Math.hypot(nx - p.x, ny - p.y) < 0.003) this.walkTo.t += dt * 5; p.x = nx; p.y = ny; }
      p.eye += (EYE + this._floorY(p.x, p.y) - p.eye) * (1 - Math.exp(-dt * 8)); this._walkCam();
    }
    _walkCam() { const p = this.player; this.camera.position.set(p.x + this.o.x, p.eye + this.o.y, p.y + this.o.z); this.camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ'); }
    _orbitCam() { const o = this.orbit, sp = Math.sin(o.phi); this.camera.position.set(o.target.x + o.radius * sp * Math.sin(o.theta), o.target.y + o.radius * Math.cos(o.phi), o.target.z + o.radius * sp * Math.cos(o.theta)); this.camera.lookAt(o.target); }
    where() { return { x: this.player.x, y: this.player.y, yaw: (-this.player.yaw * 180) / Math.PI }; }
    roomAt(x, y) { const inside = (pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
      let best = null, area = 1e9; for (const r of this.floor.rooms) { const pts = B.roomPts(r); if (!inside(pts)) continue; const b = B.bbox(pts), A = (b[2] - b[0]) * (b[3] - b[1]); if (A < area) { area = A; best = r; } } return best; }

    _loop(now) {
      const raw = (now - this._t) / 1000, dt = Math.min(0.05, raw); this._t = now;
      if (this.el.isConnected && !this.paused && !this.hold) {
        this._late(); this._doors(dt); if (this.ghost) this._ghostTick(); else if (this.hot) { this.hot = false; this._hover(); }      // at most one pointer test per frame
        if (this.tween) {
          const tw = this.tween; tw.t += Math.min(0.25, raw) / tw.dur; const e = ease(Math.min(1, tw.t));
          this.camera.position.lerpVectors(tw.from.p, tw.to.p, e); this.camera.quaternion.slerpQuaternions(tw.from.q, tw.to.q, e); this.camera.fov = tw.from.fov + (tw.to.fov - tw.from.fov) * e; this.camera.updateProjectionMatrix();
          if (tw.t >= 1) { this.tween = null; tw.done && tw.done(); }
        } else if (this.mode !== 'walk') {
          const o = this.orbit, g = this.goal, k = 1 - Math.pow(0.004, dt);
          if (this.mode === 'ext' && !this.diving) { this.idle = (this.idle || 0) + dt; if (this.idle > 2.5 && !this.extHover && !this.calm) g.theta += dt * 0.035; }
          while (g.theta - o.theta > Math.PI) g.theta -= Math.PI * 2; while (o.theta - g.theta > Math.PI) g.theta += Math.PI * 2;
          o.theta += (g.theta - o.theta) * k; o.phi += (g.phi - o.phi) * k; o.radius += (g.radius - o.radius) * k; o.target.lerp(g.target, k); this._orbitCam();
          if (this.diving) { this.diving.t += dt; if (this.diving.t > 0.75 || performance.now() - this.diving.start > 800) { const d = this.diving; this.diving = null; d.done && d.done(); } }
          if (this.mode === 'ext' && this.extHover && this.cb.onLevelHover) this.cb.onLevelHover(this.extHover);
        } else {
          this._walk(dt);
          if (this.cb.onWhere && (this._wt = (this._wt || 0) + dt) > 0.12) { this._wt = 0; this.cb.onWhere(this.where()); }
        }
        const m = B.mats(); if (m.water.normalMap) { m.water.normalMap.offset.x += dt * 0.02; m.water.normalMap.offset.y += dt * 0.012; }
        this._follow(dt); for (const f of window.B4Catalog.ticks || []) f(dt); if (now < (this.shadeT || 0) || this.drag || (now < (this.freshUntil || 0) && now - (this._sh || 0) > 1000)) { this.renderer.shadowMap.needsUpdate = true; this._sh = now; }
        if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
        // keep it smooth: if frames run long, first drop the contact shading, then the glow, then ease the resolution down; come back up when there is headroom
        if (this.quality === 'auto' && !this.tween && now > (this.calmT || 0)) { this.ft.push(raw); if (this.ft.length >= 25) { const avg = this.ft.sort((a, b) => a - b)[12], cap = this._cap(); this.ft = [];   /* the typical frame, so one hiccup changes nothing */ let pr = this.pr;
          if (avg > 0.028 && this.ao && this.ao.enabled) { this.ao.enabled = false; this.slow = 1; this.calmT = now + 500; } else if (avg > 0.022 && this.slow === 1 && this.bloom) { this.bloom.enabled = false; this.slow = 2; this.calmT = now + 500; } else if (avg > 0.034 && pr > 0.75) { this.prMax = Math.max(0.75, pr - 0.1); pr = Math.max(0.75, pr - 0.2); } else if (avg < 0.018 && pr < cap) pr = Math.min(cap, pr + 0.1);
          if (pr !== this.pr) { this.pr = pr; this.renderer.setPixelRatio(pr); if (this.composer) this.composer.setPixelRatio(pr); this.calmT = now + 1500; } } }
      }
      requestAnimationFrame(this._loop);
    }
  }
  World.ACC = ACC; window.World = World;
})();
