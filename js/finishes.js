/* B4 — finishes from "Shade selection.pdf": the approved oak laminates, back-painted glass, marble, wall paint and upholstery,
   plus which floor uses which. Colours are sampled from the photographed swatches. Smooth Leaved Elm is deliberately left out.
   Exposes window.B4F. Loaded before catalog.js and build.js. */
(function () {
  const T = window.THREE; if (!T) return;

  /* ---------------- the approved range ---------------- */
  const WOODS = {
    grey: { label: 'Grey Oak', color: '#9C897C', c: 'oak_grey_c.jpg', n: 'oak_grey_n.jpg', rough: 0.62, tile: 1.2 },
    canterbury: { label: 'Canterbury Oak', color: '#CFC0B5', c: 'oak_canterbury_c.jpg', n: 'oak_canterbury_n.jpg', rough: 0.7, tile: 0.8 },
    silver: { label: 'Silver Oak', color: '#B5A498', c: 'oak_silver_c.jpg', n: 'oak_silver_n.jpg', rough: 0.62, tile: 1.0 },
  };
  const GLASS = {
    ecru: { label: 'Ecru', color: '#D6D3C2' },
    mistry: { label: 'Mistry Grey', color: '#746C72' },
    onyx: { label: 'Onyx Grey', color: '#636668' },
  };
  const KITCHENS = {
    'ecru-grey': { label: 'Ecru + Grey Oak', glass: 'ecru', wood: 'grey' },
    'mistry-canterbury': { label: 'Mistry Grey + Canterbury Oak', glass: 'mistry', wood: 'canterbury' },
    'onyx-silver': { label: 'Onyx Grey + Silver Oak', glass: 'onyx', wood: 'silver' },
  };
  const MARBLES = {
    beige: { label: 'Spanish Beige marble', color: '#BFAE9A' },
    white: { label: 'White temple marble', color: '#F1EEE9' },
  };
  /* upholstery seen in the renders of the PDF */
  const FABRICS = { oat: ['Oat', '#CDBFAF'], stone: ['Stone grey', '#8E8375'], linen: ['Linen', '#D6CABB'], sage: ['Sage', '#8A8F72'], rust: ['Rust', '#B4532B'], mustard: ['Mustard', '#B9812F'], ivory: ['Ivory', '#EAE2D6'], charcoal: ['Charcoal', '#514B45'] };

  /* ---------------- which floor uses what ----------------
     The kitchen picks the floor's oak (doors, sofa, dining). The bedrooms take the other two, so every floor shows all three oaks and
     each bedroom looks different from floor to floor (the owner wants to compare them). */
  const DEFAULTS = {
    f1: { kitchen: 'ecru-grey', oak: 'grey', oakNW: 'canterbury', oakSW: 'silver' },
    f2: { kitchen: 'mistry-canterbury', oak: 'canterbury', oakNW: 'silver', oakSW: 'grey' },
    f3: { kitchen: 'onyx-silver', oak: 'silver', oakNW: 'grey', oakSW: 'canterbury' },
    g: { kitchen: 'onyx-silver', oak: 'silver', oakNW: 'silver', oakSW: 'silver' },
    t: { kitchen: 'onyx-silver', oak: 'silver', oakNW: 'silver', oakSW: 'silver' },
  };
  const KEY = 'b4-finish1';
  let state = {}; try { state = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { state = {}; }
  const valid = (id, k, v) => (k === 'kitchen' ? !!KITCHENS[v] : /^oak/.test(k) && !!WOODS[v]);
  const get = (id) => { const d = { ...(DEFAULTS[id] || DEFAULTS.f1) }, s = state[id] || {}; for (const k in s) if (valid(id, k, s[k])) d[k] = s[k]; return d; };

  /* ---------------- textures: shared, retried, never silently lost ---------------- */
  const TL = new T.TextureLoader(), cache = {}; let aniso = 8;
  function tex(file, srgb, rep) {
    const key = file + '|' + (srgb ? 1 : 0) + '|' + (rep || 1);
    if (!cache[key]) cache[key] = new Promise((res) => {
      const go = (n) => TL.load('assets/tex/' + file, (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = aniso; if (rep) t.repeat.set(rep, rep); res(t); }, undefined,
        () => { if (n > 0) setTimeout(() => go(n - 1), 400 * (4 - n)); else { console.warn('B4: texture missing', file); delete cache[key]; res(null); } });
      go(3);
    });
    return cache[key];
  }
  function setMap(mat, prop, file, srgb, rep) {
    const tok = ((mat.userData.tok = mat.userData.tok || {})[prop] = {});
    return tex(file, srgb, rep).then((t) => { if (t && mat.userData.tok[prop] === tok) { mat[prop] = t; mat.needsUpdate = true; } return t; });
  }

  /* ---------------- materials ---------------- */
  const paintWood = (m, key) => { const W = WOODS[key] || WOODS.silver; m.color.set(W.color); m.roughness = W.rough; m.userData.tile = 1; m.userData.wood = key;
    setMap(m, 'map', W.c, true).then((t) => { if (t && m.userData.wood === key) m.color.set('#ffffff'); }); setMap(m, 'normalMap', W.n, false); m.normalScale.set(0.6, 0.6); return m; };
  const paintGlass = (m, key) => { m.color.set((GLASS[key] || GLASS.ecru).color); m.userData.glass = key; return m; };
  const newWood = () => new T.MeshStandardMaterial({ metalness: 0 });
  const newGlass = () => new T.MeshPhysicalMaterial({ roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 });
  const woods = {}, glasses = {}, fabrics = {}, slotSets = {};
  const woodMat = (k) => woods[k] || (woods[k] = paintWood(newWood(), k));
  const glassMat = (k) => glasses[k] || (glasses[k] = paintGlass(newGlass(), k));
  /** a woven colour map (light threads, slubs, melange) that multiplies the chosen upholstery colour, so cloth reads as cloth */
  let weaveTex = null;
  function weaveMap() { if (weaveTex) return weaveTex; const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N); let a = 7; const rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
    const row = Array.from({ length: N / 4 }, () => rnd()), col = Array.from({ length: N / 4 }, () => rnd());
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i >> 2, v = j >> 2, over = (u + v) & 1, t = over ? row[v] : col[u], e = over ? Math.sin(((j & 3) + 0.5) / 4 * Math.PI) : Math.sin(((i & 3) + 0.5) / 4 * Math.PI), k = (j * N + i) * 4, l = 255 * Math.min(1, 0.7 + 0.2 * e + 0.1 * t + 0.05 * (rnd() - 0.5)); im.data[k] = l; im.data[k + 1] = l * 0.992; im.data[k + 2] = l * 0.98; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0); weaveTex = new T.CanvasTexture(c); weaveTex.wrapS = weaveTex.wrapT = T.RepeatWrapping; weaveTex.colorSpace = T.SRGBColorSpace; weaveTex.anisotropy = aniso; weaveTex.repeat.set(2, 2); return weaveTex; }
  /** upholstery in any colour; accepts a FABRICS key or a hex */
  function fabricMat(c, weave = 'fabric') { const hex = (FABRICS[c] ? FABRICS[c][1] : c || '#CDBFAF').toUpperCase(), k = weave + hex; if (fabrics[k]) return fabrics[k];
    const m = new T.MeshStandardMaterial({ color: hex, roughness: 1, map: typeof document === 'undefined' ? null : weaveMap() }); m.userData.tile = weave === 'linen' ? 0.5 : 0.35; setMap(m, 'normalMap', weave + '_n.jpg', false); m.normalScale.set(0.55, 0.55); return (fabrics[k] = m); }
  /** the live materials of one floor: change the finish and everything built with them changes too */
  function slots(id) { if (slotSets[id]) return slotSets[id]; const s = (slotSets[id] = { oak: newWood(), oakNW: newWood(), oakSW: newWood(), kWood: newWood(), kGlass: newGlass() }); sync(id); return s; }
  function sync(id) { const s = slotSets[id]; if (!s) return; const f = get(id), K = KITCHENS[f.kitchen]; paintWood(s.oak, f.oak); paintWood(s.oakNW, f.oakNW); paintWood(s.oakSW, f.oakSW); paintWood(s.kWood, K.wood); paintGlass(s.kGlass, K.glass); }

  /* ---------------- single doors: each may have its own oak, otherwise it follows the floor ---------------- */
  const DKEY = 'b4-doors1', doorMats = {}; let doors = {};
  const setDoors = (o) => { doors = {}; for (const k in o || {}) if (Object.prototype.hasOwnProperty.call(WOODS, o[k])) doors[k] = o[k]; };
  try { setDoors(JSON.parse(localStorage.getItem(DKEY) || '{}')); } catch (e) { doors = {}; }
  const doorWood = (k) => doors[k] || get(k.split('|')[0]).oak;
  const paintDoors = (id) => { for (const k in doorMats) if (!id || k.startsWith(id + '|')) { const w = doorWood(k); if (doorMats[k].userData.wood !== w) paintWood(doorMats[k], w); } };
  const doorMat = (k) => doorMats[k] || (doorMats[k] = paintWood(newWood(), doorWood(k)));
  const saveDoors = () => { paintDoors(); try { localStorage.setItem(DKEY, JSON.stringify(doors)); } catch (e) {} };
  /** wood = WOODS key, or null to follow the floor again */
  function setDoor(k, wood) { const o = { ...doors }; if (wood) o[k] = wood; else delete o[k]; setDoors(o); saveDoors(); }
  const allDoors = (o) => { if (o) { setDoors(o); saveDoors(); } return { ...doors }; };

  const subs = [], emit = (id) => subs.forEach((f) => f(id));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} };
  /** set('f1', {kitchen:'onyx-silver'}) or set('all', {...}). Changing the kitchen alone leaves the other oaks as they are. */
  function set(id, patch) { const ids = id === 'all' ? ['f1', 'f2', 'f3'] : [id]; for (const i of ids) { state[i] = state[i] || {}; for (const k in patch) if (valid(i, k, patch[k])) state[i][k] = patch[k]; sync(i); paintDoors(i); emit(i); } save(); }
  function reset(id) { const ids = id ? [id] : Object.keys(DEFAULTS); for (const i of ids) { delete state[i]; sync(i); emit(i); } save(); if (id) paintDoors(id); else allDoors({}); }

  window.B4F = { WOODS, GLASS, KITCHENS, MARBLES, FABRICS, DEFAULTS, get, set, reset, slots, doorMat, doorWood, setDoor, allDoors, woodMat, glassMat, fabricMat, tex, setMap, onChange: (f) => subs.push(f), setAniso: (a) => { aniso = a; } };
})();
