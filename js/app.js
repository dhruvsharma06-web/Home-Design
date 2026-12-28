/* B4 — the page around the 3D world: landing, level view, furniture and colour panels, overview, AI guide. */
(function () {
  const FLOORS = window.FLOORS, B = window.B4, F4 = window.B4F, CAT = window.B4Catalog, $ = (s) => document.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], byId = (id) => FLOORS.find((f) => f.id === id);
  const ORDER = ['t', 'f3', 'f2', 'f1', 'g'], touch = matchMedia('(hover: none)').matches, body = document.body;
  if (!window.World || !B) { $('#fatal').hidden = false; $('#veil').classList.remove('on'); return; }
  let current = null, mode = 'ext', plan = null, lastRoom = null, hT;
  const small = () => innerWidth <= 900, wait = (ms) => new Promise((r) => setTimeout(r, ms)), ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const veil = (on, t) => { if (t) $('#veilText').textContent = t; $('#veil').classList.toggle('on', on); };
  const hint = (t, ms = 9000) => { const h = $('#stageHint'); h.textContent = t; h.classList.add('on'); clearTimeout(hT); hT = setTimeout(() => h.classList.remove('on'), ms); };
  const press = (list, on) => list.forEach((b) => { const y = on(b); b.classList.toggle('on', y); b.setAttribute('aria-pressed', y); });
  touch && body.classList.add('touch');

  const world = new window.World($('#view3d'), {
    onLevelHover: (id) => { const c = $('#heroCard'); body.classList.toggle('lvl', !!id); $$('#floorRail button').forEach((b) => b.classList.toggle('on', b.dataset.id === id)); if (!id) return; const f = byId(id), a = world.levelAnchor(id); $('#hcNum').textContent = f.short; $('#hcTitle').textContent = f.title; $('#hcTag').textContent = f.tag; if (innerWidth > 900) { c.style.left = Math.min(innerWidth - 300, a.x + innerWidth * 0.14) + 'px'; c.style.top = a.y - 50 + 'px'; } },
    onLevel: (id) => toLevel(id), onMode: setMode, onRoom: showRoom,
    onHover: (id) => $$('#roomList button').forEach((b) => b.classList.toggle('hover', b.dataset.id === id)),
    onSelect: drawEdit, onPlace: drawPlace, onHint: (t) => { if (world.ghost) { const p = $('#placeBar'); p.classList.remove('no'); void p.offsetWidth; p.classList.add('no'); } else hint(t, 5000); }, onDoor: (k) => drawDoor(k), onHistory: () => drawUndo(), onUndo: () => undoAny(),
    onWhere: (w) => { if (plan) plan.setMe(w.x, w.y, w.yaw); const r = world.roomAt(w.x, w.y); if (r && r.id !== lastRoom) showRoom(r.id); $('#liftBtn').hidden = !(r && /lift|lobby|stair/.test(r.id)); },
  });
  window.b4world = world;
  if (matchMedia('(hover: none)').matches) $('.hero-hint span:last-child').textContent = 'Drag to turn the house · tap a level to step inside';

  /* ---------- moving around: one transition at a time; of the clicks made meanwhile only the last one counts ---------- */
  let moving = null, queued = null, asking = false;
  function travel(step) {
    if (moving) { queued = step; return moving.then(() => { if (queued !== step) return; queued = null; return travel(step); }); }
    moving = Promise.resolve().then(step).catch((e) => { console.error(e); body.classList.remove('busy'); $('#lift').classList.remove('shut'); veil(false); }).then(() => { moving = null; }); return moving;
  }
  /** go to a level: dive in from outside, ride the lift when walking, crossfade otherwise */
  const toLevel = (id, keep) => travel(async () => {
    const f = byId(id), L = $('#lift'), calm = world.calm; if (!f) return;
    if (mode === 'ext') { body.classList.add('busy'); body.classList.remove('lvl'); if (!keep) closeAll(); await Promise.race([new Promise((r) => landZoom(id, r)), wait(1600)]); world.pause(false); veil(true, f.title); await wait(calm ? 60 : 420); selectFloor(id); await world.warm(); veil(false); body.classList.remove('busy'); return; }
    if (current && current.id === id) return;
    if (mode === 'walk') { $('#liftNum').textContent = current.short; $('#liftTxt').textContent = 'Lift to ' + f.title; L.classList.add('shut'); await wait(calm ? 60 : 800); $('#liftNum').textContent = f.short; selectFloor(id); const p = world.liftPose(); world.standAt(p.at, p.yaw); showRoom((world.roomAt(p.at[0], p.at[1]) || {}).id); await Promise.all([world.warm(), wait(calm ? 60 : 900)]); L.classList.remove('shut'); }
    else { veil(true, f.title); await wait(calm ? 60 : 400); selectFloor(id); await world.warm(); veil(false); }
  });
  const calm = () => world.calm;
  const toHouse = (keep) => travel(async () => { if (mode === 'ext') return; body.classList.remove('inside', 'walk'); mode = 'ext'; current = null; if (!keep) closeAll(); veil(true, 'The house'); await wait(calm() ? 60 : 380); landShow(); history.replaceState(null, '', location.pathname); await world.warm(); veil(false); });
  const toDoll = () => travel(async () => { world.overview(); await world.settle(); });
  const back = () => { if (!moving) (mode === 'walk' ? toDoll() : toHouse()); };
  const step = (fn) => { if (!moving) fn(); };

  /* ---------- landing ---------- */
  ORDER.forEach((id) => { const f = byId(id);
    for (const host of ['#floorRail', '#fvRail']) { const b = document.createElement('button'); b.dataset.id = id; b.setAttribute('aria-label', f.title); b.innerHTML = `<span class="n">${f.short}</span><span class="t">${f.title}</span>`; b.addEventListener('click', () => toLevel(id));
      if (host === '#floorRail') { b.addEventListener('mouseenter', () => landHover(id)); b.addEventListener('focus', () => b.matches(':focus-visible') && landHover(id)); b.addEventListener('blur', () => landHover(null)); const li = document.createElement('li'); li.appendChild(b); $(host).appendChild(li); } else $(host).appendChild(b); } });
  $('#floorRail').addEventListener('mouseleave', () => landHover(null)); landInit();
  $('#heroCard').addEventListener('click', () => { const b = $('#floorRail button.on'); if (b) toLevel(b.dataset.id); });

  /* ---------- inside ---------- */
  function fitView() { if (!body.classList.contains('inside')) return; const p = $('#fvPanel').offsetHeight, t = $('#fvTop').offsetHeight; const l = $('#fvPanel').offsetWidth + 24, r = body.classList.contains('panel') ? 364 : 0; if (small() && innerHeight > 480) world.setOffset(0, (p - t) / 2, 0, p + t); else world.setOffset((l - r) / 2 - (r ? 0 : 20), 0, l + r + (r ? 60 : 0)); }
  addEventListener('resize', fitView);
  function selectFloor(id) {
    const f = byId(id); current = f; lastRoom = null; body.classList.add('inside');
    press($$('#fvRail button'), (b) => b.dataset.id === id);
    $('#fvNum').textContent = f.short; $('#exTitle').textContent = f.title; $('#exTag').textContent = f.tag; $('#exSummary').textContent = f.summary;
    $('#exStats').innerHTML = f.stats.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    const list = $('#roomList'); list.innerHTML = f.rooms.filter((r) => !/^(t?lobby|.*strip|westwalk|pooldeck)$/.test(r.id)).map((r) => `<li><button data-id="${r.id}"><span>${r.name}</span><span>${(r.size || '').split('·')[0]}</span></button></li>`).join('');
    $$('button', list).forEach((b) => { b.addEventListener('mouseenter', () => world.highlight(b.dataset.id)); b.addEventListener('mouseleave', () => world.highlight(null)); b.addEventListener('click', () => step(() => world.enterRoom(b.dataset.id))); });
    $('#fvPanel').scrollTop = 0; fitView(); world.load(f); setMode('doll'); drawCust();
    plan = window.Plan2D.render($('#miniPlan'), f, { onSelect: (rid) => step(() => world.enterRoom(rid)) }, { rot: false, mini: true });
    history.replaceState(null, '', `#level-${f.short.toLowerCase()}`);
  }
  function setMode(m) { mode = m; $('#doorBar').hidden = true; body.classList.toggle('walk', m === 'walk'); $('#walkBtn').textContent = m === 'walk' ? 'Dollhouse' : 'Walk inside'; $('#backLabel').textContent = m === 'walk' ? 'Dollhouse' : 'The House'; $('#fvBack').setAttribute('aria-label', m === 'walk' ? 'Back to the dollhouse view' : 'Back to the house');
    $('#mini').hidden = m !== 'walk'; $('#roomCard').hidden = m !== 'walk' || !lastRoom; $('#joy').hidden = !(m === 'walk' && touch); if (m !== 'walk') $('#liftBtn').hidden = true;
    hint(m === 'walk' ? (touch ? 'Drag to look · joystick to walk · tap the floor to go there · tap furniture to edit it' : 'Drag to look · W A S D or click the floor to walk · click furniture to edit it, drag to move it') : touch ? 'Drag to turn the model · pinch to zoom · tap a room to step inside' : 'Drag to turn the model · scroll to zoom · click a room to step inside, or a piece of furniture to edit it'); }
  function showRoom(id) { const r = current && current.rooms.find((x) => x.id === id); if (!r) return; lastRoom = id; const rc = $('#roomCard'); rc.hidden = mode !== 'walk';
    $('#rcFloor').textContent = current.title; $('#rcName').textContent = r.name; $('#rcSize').textContent = r.size || ''; $('#rcNotes').textContent = r.notes || ''; rc.classList.remove('in'); void rc.offsetWidth; rc.classList.add('in'); if (plan) plan.highlight(null, id); }
  $('#fvBack').addEventListener('click', back);
  $('#walkBtn').addEventListener('click', () => step(() => (mode === 'walk' ? toDoll() : world.enterSpawn())));
  function setTime(n) { press($$('.time button'), (x) => (x.dataset.n === '1') === n); world.setNight(n); }
  $$('.time button').forEach((b) => b.addEventListener('click', () => setTime(b.dataset.n === '1'))); press($$('.time button'), (x) => x.dataset.n === '0');
  $('#liftBtn').addEventListener('click', () => { $('#fvRail').classList.add('pulse'); hint('Lift: pick a level on the right'); setTimeout(() => $('#fvRail').classList.remove('pulse'), 4000); });
  /* ---------- undo: one button for furniture, kitchens, oaks, marble and house colours, latest change first ---------- */
  const styles = [], snap = () => JSON.stringify({ f: Object.fromEntries(ORDER.map((id) => [id, F4.get(id)])), th: B.THEME(), d: F4.allDoors() });
  function drawUndo() { const n = world.lastEdit() || styles.length; $$('.undo').forEach((b) => { b.disabled = !n; }); }
  /** run a colour or finish change so that it can be undone; quick repeats with the same key (dragging a colour picker) are one step */
  function styled(fn, key) { const was = snap(); fn(); if (snap() === was) return; const l = styles[styles.length - 1], t = performance.now(); if (key && l && l.key === key && t - l.t < 1500) l.t = t; else styles.push({ key, t, was }); if (styles.length > 60) styles.shift(); drawUndo(); }
  function undoAny() {
    if (world.ghost) { world.cancelPlace(); return true; } const l = styles[styles.length - 1], w = world.lastEdit(); if (!l && !w) return false; let ok = true;
    if (l && l.t >= w) { styles.pop(); const o = JSON.parse(l.was); for (const id in o.f) if (JSON.stringify(F4.get(id)) !== JSON.stringify(o.f[id])) F4.set(id, o.f[id]); world.setTheme(o.th); F4.allDoors(o.d); drawDoor(doorKey); } else ok = world.undo();
    if (!$('#cust').hidden) syncCust(); drawUndo(); if (ok) hint('Undone', 1600); return ok;
  }
  $$('.undo').forEach((b) => b.addEventListener('click', undoAny));

  /* ---------- one door: click it, then pick its oak ---------- */
  let doorKey = null;
  function drawDoor(k) {
    doorKey = k; const el = $('#doorBar'); el.hidden = !k; if (!k) return; const w = F4.doorWood(k);
    $('#doorSw').innerHTML = Object.entries(F4.WOODS).map(([v, W]) => `<button type="button" data-v="${v}" class="${v === w ? 'on' : ''}" aria-pressed="${v === w}"><i style="background:${W.color} url(assets/tex/${W.c}) center/120px"></i>${W.label}</button>`).join('');
  }
  $('#doorSw').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (!b || !doorKey) return; styled(() => F4.setDoor(doorKey, b.dataset.v)); drawDoor(doorKey); });
  $('#doorX').addEventListener('click', () => drawDoor(null));
  F4.onChange(() => doorKey && drawDoor(doorKey));

  /* ---------- panels ---------- */
  const PANELS = { add: '#addBtn', cust: '#custBtn', ai: '#aiBtn', dash: '#dashBtn' }; let opener = null;
  const isOpen = () => Object.keys(PANELS).find((k) => !$('#' + k).hidden);
  function closeAll(focus) { for (const k in PANELS) { $('#' + k).hidden = true; $(PANELS[k]).setAttribute('aria-expanded', 'false'); } $('#land').inert = $('#floorView').inert = false; body.classList.remove('panel'); if (focus && opener && opener.isConnected) opener.focus(); opener = null; fitView(); }
  function toggle(k, from) { const was = !$('#' + k).hidden; closeAll(); if (was) return; if (k === 'cust') drawCust(); if (small() && k !== 'dash') world._select(null);
    const el = $('#' + k); el.hidden = false; $(PANELS[k]).setAttribute('aria-expanded', 'true'); opener = from; body.classList.toggle('panel', k !== 'dash'); fitView(); if (k === 'dash') $('#land').inert = $('#floorView').inert = true; if (k === 'ai' && !touch) $('#aiIn').focus(); else el.focus({ preventScroll: true }); }
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeAll(true)));
  for (const [id, k] of [['addBtn', 'add'], ['custBtn', 'cust'], ['aiBtn', 'ai'], ['aiBtn2', 'ai'], ['dashBtn', 'dash']]) $('#' + id).addEventListener('click', (e) => toggle(k, e.currentTarget));
  $('#dash').addEventListener('click', (e) => { if (e.target.id === 'dash') closeAll(true); });
  /* Escape steps out of one thing at a time: a drag, the ghost, the overview, the selection, a panel, and only then the view */
  addEventListener('keydown', (e) => { if (e.key !== 'Escape' || e.isComposing) return; const p = isOpen();
    if (world.drag) world._endDrag(false); else if (world.cancelPlace()) return; else if (p === 'dash') closeAll(true); else if (world.selected) world._select(null); else if (p) closeAll(true); else if (body.classList.contains('inside')) back(); });

  /* ---------- swatches and cards, shared by the panels ---------- */
  const TEX = new URL('assets/tex/', document.baseURI).href, hexOf = (c) => (F4.FABRICS[c] ? F4.FABRICS[c][1] : c || '#CDBFAF'), nameOf = (c) => (F4.FABRICS[c] ? F4.FABRICS[c][0] : (Object.values(F4.FABRICS).find((x) => x[1].toLowerCase() === String(c).toLowerCase()) || [String(c).toUpperCase()])[0]);
  const sw = (v, label, color, img) => `<button type="button" class="sw${img ? ' tex' : ''}" data-v="${v}" title="${label}" aria-label="${label}" style="--c:${color}${img ? `;--i:url(${TEX}${img})` : ''}"></button>`;
  const picker = (label, v) => `<label class="sw pick" title="Any colour"><input type="color" value="${v}" aria-label="${label}: any colour"></label>`;
  const row = (set, label, inner) => `<div class="set" data-set="${set}" role="group" aria-label="${label}"><p class="set-t"><span>${label}</span><em></em></p><div class="sws">${inner}</div></div>`;
  const oaks = () => Object.entries(F4.WOODS).map(([k, W]) => sw(k, W.label, W.color, W.c)).join('');
  const cloths = (label, v) => Object.entries(F4.FABRICS).map(([k, [n, c]]) => sw(k, n, c)).join('') + picker(label, hexOf(v));
  const thumb = (id, label) => `<span class="th"><em>${label}</em><img src="assets/thumbs/${id}.webp" alt="" loading="lazy" onerror="this.remove()"></span>`;
  const m2 = (d) => `${d.w.toFixed(2)} × ${d.d.toFixed(2)} m`;
  /** show which option of a set is active; a colour outside the swatches lights the picker instead */
  function mark(set, v, label) { if (!set) return; const same = (a) => a === v || (/^#/.test(v) && hexOf(a).toLowerCase() === String(v).toLowerCase()); let hit = false; press($$('[data-v]', set), (b) => { const y = same(b.dataset.v); hit = hit || y; return y; }); const p = $$('.pick', set)[0], em = $$('.set-t em', set)[0]; if (p) { p.classList.toggle('on', !hit); if (/^#/.test(hexOf(v))) { p.style.setProperty('--c', hexOf(v)); if (document.activeElement !== p.firstElementChild) p.firstElementChild.value = hexOf(v).toLowerCase(); } } if (em) em.textContent = label ?? nameOf(v); }

  /* ---------- add furniture ---------- */
  function drawAdd() {
    const G = new Map(); for (const d of CAT.list()) { if (!G.has(d.group)) G.set(d.group, []); G.get(d.group).push(d); } G.set('Accessories', Object.entries(window.World.ACC).map(([id, a]) => ({ id, ...a })));
    $('#addList').innerHTML = [...G].map(([g, l]) => `<p class="list-title">${g}</p><div class="cards">${l.map((d) => `<button type="button" class="card" data-add="${d.id}">${thumb(d.id, d.label)}<b>${d.label}</b><small>${m2(d)}</small></button>`).join('')}</div>`).join('');
  }
  $('#addList').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (!b || moving) return; if (!world.startPlace(b.dataset.add)) return hint('Step into a level first'); if (small()) closeAll(); if (!e.detail) $('#plDrop').focus(); });
  function drawPlace(s) { const bar = $('#placeBar'), had = bar.contains(document.activeElement); bar.hidden = !s; body.classList.toggle('placing', !!s); if (!s) { if (had) setTimeout(() => ($('#edit').hidden ? (small() ? $('#addBtn') : $('#addList .card:focus-visible') || $('#addBtn')) : $('#edRot')).focus(), 0); return; } bar.classList.toggle('bad', !s.ok); $('#plDrop').setAttribute('aria-disabled', !s.ok); $('#plFlip').hidden = !s.flips;
    const t = s.ok ? s.name + ' · ' + (touch ? 'drag to position it, then Place' : 'click to set it down') : s.why; if ($('#plText').textContent !== t) $('#plText').textContent = t; }
  $('#plDrop').addEventListener('click', () => world.dropGhost()); $('#plRot').addEventListener('click', () => world.rotateGhost()); $('#plFlip').addEventListener('click', () => world.flipGhost()); $('#plCancel').addEventListener('click', () => world.cancelPlace());

  /* ---------- edit the selected piece ---------- */
  let card = '';
  function drawEdit(s) {
    const el = $('#edit'); el.hidden = !s; body.classList.toggle('editing', !!s); if (!s) { card = ''; return; } if (small() && !asking) closeAll();
    const key = s.id + '|' + s.design; if (key !== card) { card = key; el.scrollTop = 0; // the card is only redrawn for another piece or design, so focus and an open colour picker survive
      $('#edBody').innerHTML = (s.designs.length > 1 ? `<div class="set" data-set="design" role="group" aria-label="Design"><p class="set-t"><span>Design</span></p><div class="cards three">${s.designs.map((d) => `<button type="button" class="card" data-v="${d.id}">${thumb(d.id, d.label)}<b>${d.label}</b></button>`).join('')}</div></div>` : '')
        + (s.wood ? row('wood', 'Oak', oaks()) : '') + s.colours.map((c) => row(c.key, c.label, cloths(c.label, c.value))).join(''); }
    $('#edGroup').textContent = s.group; $('#edName').textContent = s.name; $('#edFlip').hidden = !s.flips; $('#edCopy').hidden = !s.copy; $('#edReset').hidden = !(s.wood || s.colours.length); $('#edReset').disabled = !s.recoloured;
    const set = (k) => $(`#edBody [data-set="${k}"]`); mark(set('design'), s.design, ''); if (s.wood) mark(set('wood'), s.wood, F4.WOODS[s.wood].label); s.colours.forEach((c) => mark(set(c.key), c.value, c.own || F4.FABRICS[c.value] ? undefined : 'As designed'));
  }
  $('#edBody').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'), k = b && b.closest('[data-set]').dataset.set; if (!b) return; if (k === 'design') world.setDesign(b.dataset.v); else world.setLook({ [k]: b.dataset.v }); });
  $('#edBody').addEventListener('input', (e) => { if (e.target.type !== 'color') return; const set = e.target.closest('[data-set]'); world.previewLook(set.dataset.set, e.target.value); mark(set, e.target.value); });
  $('#edBody').addEventListener('change', (e) => { if (e.target.type === 'color') world.setLook({ [e.target.closest('[data-set]').dataset.set]: e.target.value }); });
  $('#edRot').addEventListener('click', () => world.rotateSelected()); $('#edFlip').addEventListener('click', () => world.flipSelected()); $('#edCopy').addEventListener('click', () => world.duplicateSelected()); $('#edDel').addEventListener('click', () => world.deleteSelected()); $('#edReset').addEventListener('click', () => world.resetLook()); $('#edClose').addEventListener('click', () => world._select(null));

  /* ---------- customise ---------- */
  const WALLS = [['#F0ECE1', 'Morning Glory'], ['#F6F2EA', 'Warm white'], ['#EFE6D6', 'Soft ivory'], ['#E4DACA', 'Pale linen'], ['#ECEEEC', 'Cool white']], FRAMES = [['#8F877C', 'Champagne'], ['#8D9095', 'Shine Grey'], ['#5B4F45', 'Bronze'], ['#33343A', 'Graphite']], FINS = [['#A8774D', 'Timber'], ['#C49A6C', 'Light timber'], ['#76533A', 'Walnut'], ['#8B8178', 'Weathered grey']];
  const theme = (k) => ({ get: () => B.THEME()[k], set: (v) => world.setTheme({ [k]: v }) }), fin = (k) => ({ get: () => F4.get(current.id)[k], set: (v) => F4.set(current.id, { [k]: v }), name: (v) => F4.WOODS[v] && F4.WOODS[v].label });
  const SETS = { kitchen: { ...fin('kitchen'), name: () => '' }, oak: fin('oak'), oakNW: fin('oakNW'), oakSW: fin('oakSW'), wall: theme('wall'), floor: { ...theme('floor'), name: () => '' }, frame: theme('frame'), fins: theme('fins'),
    dining: { get: () => world.diningOf(), name: () => '', set: (v) => { const no = world.setDiningAll(v); hint(no.length ? 'Not changed on: ' + no.map((i) => byId(i).title).join(', ') + ' (no table there, or no room for this one)' : CAT.get(v).label + ' is now on floors 1, 2 and 3', 5000); } }, quality: { get: () => world.quality, name: () => '', set: (v) => { if (v === world.quality) return; world.setQuality(v); veil(true, 'Preparing the picture'); world.warm().then(() => veil(false)); } } };
  const hexRow = (k, label, list) => row(k, label, list.map(([c, n]) => sw(c, n, c)).join('') + picker(label, B.THEME()[k]));
  const NAMED = { wall: WALLS, frame: FRAMES, fins: FINS };
  function drawCust() {
    const res = current && /^f\d$/.test(current.id), dining = CAT.list().filter((d) => d.t === 'dining');
    $('#cuFloor').innerHTML = !current ? '' : `<h4>${res ? 'This floor' : 'This level'}<small>${current.title}</small></h4>` + (res ? `
      <div class="set" data-set="kitchen" role="group" aria-label="Kitchen"><p class="set-t"><span>Kitchen</span></p><div class="cards three">${Object.entries(F4.KITCHENS).map(([k, K]) => `<button type="button" class="card kit" data-v="${k}"><span class="th" style="--g:${F4.GLASS[K.glass].color};--w:${F4.WOODS[K.wood].color};--i:url(${TEX}${F4.WOODS[K.wood].c})"><i></i><i></i></span><b>${F4.GLASS[K.glass].label}</b><small>${F4.WOODS[K.wood].label}</small></button>`).join('')}</div></div>
      ${row('oak', 'Living, dining and doors', oaks())}${row('oakNW', 'North-west bedroom', oaks())}${row('oakSW', 'South-west bedroom', oaks())}
      <button type="button" class="chip wide" id="allFloors">Use on all floors</button>
      ${dining.length ? `<div class="set" data-set="dining" role="group" aria-label="Dining table on all floors"><p class="set-t"><span>Dining table on all floors</span></p><div class="cards three">${dining.map((d) => `<button type="button" class="card" data-v="${d.id}">${thumb(d.id, d.label)}<b>${d.label}</b></button>`).join('')}</div></div>` : ''}` : '') + `<button type="button" class="chip wide" id="resetBtn">Reset this level’s furniture</button>`;
    $('#cuHouse').innerHTML = `<h4>Whole house</h4>${hexRow('wall', 'Walls', WALLS)}
      <div class="set" data-set="floor" role="group" aria-label="Marble"><p class="set-t"><span>Marble</span></p><div class="cards two">${Object.entries(B.FLOORS_T).map(([k, v]) => `<button type="button" class="card" data-v="${k}"><span class="th stone" style="--c:${v.color};--i:url(${TEX}${v.c})"></span><b>${v.label}</b></button>`).join('')}</div></div>
      ${hexRow('frame', 'Window frames', FRAMES)}${hexRow('fins', 'Timber fins', FINS)}
      <button type="button" class="chip wide" id="resetCol">Reset colours</button>
      <div class="set" data-set="quality" role="group" aria-label="Rendering quality"><p class="set-t"><span>Rendering quality</span></p><div class="pills">${[['auto', 'Auto'], ['low', 'Low'], ['med', 'Medium'], ['high', 'High'], ['ultra', 'Ultra 4K']].map(([k, l]) => `<button type="button" data-v="${k}">${l}</button>`).join('')}</div></div>`;
    syncCust();
  }
  function syncCust() { $$('#cust [data-set]').forEach((s) => { const k = s.dataset.set, S = SETS[k], v = S.get(), n = NAMED[k] && NAMED[k].find(([c]) => c.toLowerCase() === String(v).toLowerCase()); mark(s, v, S.name ? S.name(v) : n ? n[1] : undefined); }); }
  $('#cust').addEventListener('click', (e) => {
    if (e.target.id === 'allFloors') { styled(() => F4.set('all', F4.get(current.id))); return hint('The kitchen and oaks of ' + current.title + ' are now on floors 1, 2 and 3', 5000); }
    if (e.target.id === 'resetBtn') { world.resetLayout(); syncCust(); return hint('Furniture reset on this level. Undo brings your changes back', 5000); }
    if (e.target.id === 'resetCol') { styled(() => { B.resetTheme(); F4.reset(); }); return syncCust(); }
    const b = e.target.closest('[data-v]'); if (!b) return; const k = b.closest('[data-set]').dataset.set, go = () => SETS[k].set(b.dataset.v); if (k === 'dining' || k === 'quality') go(); else styled(go); syncCust();
  });
  $('#cust').addEventListener('input', (e) => { if (e.target.type !== 'color') return; const s = e.target.closest('[data-set]'); styled(() => SETS[s.dataset.set].set(e.target.value), 'pick-' + s.dataset.set); mark(s, e.target.value); });
  F4.onChange(() => { if (current && !$('#cust').hidden) syncCust(); if (world.selected) drawEdit(world.info(world.selected)); });
  /* saved house colours that are not colours go back to the original */
  { const bad = {}, th = B.THEME(), now = { ...th }; for (const [k, d] of [['wall', '#F0ECE1'], ['frame', '#8F877C'], ['fins', '#A8774D'], ['joinery', '#EFEBE1']]) if (!/^#[0-9a-f]{6}$/i.test(now[k])) bad[k] = d; if (!Object.keys(B.FLOORS_T).includes(now.floor)) bad.floor = 'beige'; if (Object.keys(bad).length) B.applyTheme(bad); }
  drawAdd(); drawCust();

  /* ---------- overview dashboard ---------- */
  $('#dFacts').innerHTML = [['≈ 2,000', 'sq ft plot · 9.75 × 19 m'], ['G + 3', 'stilt, three residences, terrace'], ['6', 'bedrooms · 2BR / 4BR / 6BR stays'], ['11 × 11 ft', 'plunge pool, west side by the pergola'], ['3', 'kitchens, each in its own glass and oak'], ['2 storeys', 'white marble wall']].map(([n, l]) => `<div class="gcard"><b>${n}</b><span>${l}</span></div>`).join('');
  $('#dLevels').innerHTML = ORDER.map((id) => { const f = byId(id); return `<button class="gcard" data-id="${id}"><i>${f.short}</i><b>${f.title}</b><span>${f.tag}</span><em>Step inside</em></button>`; }).join('');
  $$('#dLevels button').forEach((b) => b.addEventListener('click', () => { closeAll(); toLevel(b.dataset.id); }));
  const mat = (l, note, c, img) => `<div class="mrow"><i style="--c:${c}${img ? `;--i:url(${TEX}${img})` : ''}"></i><span>${l}<small>${note}</small></span></div>`;
  $('#dMats').innerHTML = mat('Spanish Beige marble', 'Floors, worktops, table tops', B.FLOORS_T.beige.color, B.FLOORS_T.beige.c) + mat('Morning Glory', 'Walls and ceilings, Asian Paints', '#F0ECE1')
    + Object.entries(F4.WOODS).map(([k, W]) => mat(W.label, 'Oak laminate · kitchen on floor ' + ['f1', 'f2', 'f3'].filter((f) => F4.KITCHENS[F4.DEFAULTS[f].kitchen].wood === k).map((f) => f[1]).join(', '), W.color, W.c)).join('') + Object.entries(F4.GLASS).map(([k, G]) => mat(G.label + ' glass', 'Back-painted · kitchen on floor ' + ['f1', 'f2', 'f3'].filter((f) => F4.KITCHENS[F4.DEFAULTS[f].kitchen].glass === k).map((f) => f[1]).join(', '), G.color)).join('');
  $('#dFeat').innerHTML = ['Open-air stilt with a south garden', 'North-east arrival fountain', 'Mandir in the first-floor north-east', 'Double-height retreat on the second floor', 'Three kitchens: Ecru with Grey Oak, Mistry Grey with Canterbury Oak, Onyx Grey with Silver Oak', 'Lift and stair to every level', 'Flush plunge pool on the west side of the terrace, by the pergola'].map((x) => `<li>${x}</li>`).join('');
  $('#dTour').innerHTML = ['Turn the house, click a level', 'Dollhouse view, then walk inside', 'Add a bed, sofa, chair or table anywhere it fits', 'Change designs, oaks and upholstery piece by piece', 'Choose the kitchen and oaks of each floor', 'Day and evening lighting', 'Ask the AI guide to show you around'].map((x) => `<li>${x}</li>`).join('');

  /* ---------- joystick ---------- */
  (function () { const j = $('#joy'), k = j.firstElementChild; let id = null, cx = 0, cy = 0; const set = (x, y) => { const l = Math.hypot(x, y), m = 44; if (l > m) { x = (x / l) * m; y = (y / l) * m; } k.style.transform = `translate(${x}px,${y}px)`; world.joy = { x: x / m, y: y / m }; };
    j.addEventListener('pointerdown', (e) => { id = e.pointerId; j.setPointerCapture(id); const r = j.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX - cx, e.clientY - cy); }); j.addEventListener('pointermove', (e) => e.pointerId === id && set(e.clientX - cx, e.clientY - cy)); const end = (e) => { if (e.pointerId !== id) return; id = null; set(0, 0); }; j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end); })();

  /* ---------- AI guide (Gemini, with tools that drive the tour) ---------- */
  const log = $('#aiLog'), hist = [], RES = ['f1', 'f2', 'f3'];
  const say = (who, t) => { const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = t; log.appendChild(d); log.scrollTop = 1e6; return d; };
  say('ai', 'Hello! I can walk you through B4, explain any room, switch day and evening, change kitchens, oaks and colours, or add and rearrange furniture. Where shall we start?');
  const P = (o, req) => ({ type: 'OBJECT', properties: o, required: req || [] }), S = (d, e) => ({ type: 'STRING', description: d, ...(e && e.length ? { enum: e } : {}) }), N = (d) => ({ type: 'NUMBER', description: d });
  const IDS = [...CAT.list().map((d) => d.id), ...Object.keys(window.World.ACC)], WOOD = Object.keys(F4.WOODS), LV = S('level id', ORDER), cloth = 'one of ' + Object.keys(F4.FABRICS).join(', ') + ', or a hex colour like #8A8F72';
  const LOOKS = { wood: S('oak', WOOD), fabric: S('main upholstery: ' + cloth), accent: S('first accent: ' + cloth), accent2: S('second accent: ' + cloth) };
  const TOOLS = [{ functionDeclarations: [
    { name: 'go_to', description: 'Move the visitor. Give a level, and optionally a room id on that level to stand inside it. view "dollhouse" shows the level from above; "exterior" shows the whole house.', parameters: P({ level: LV, room: S('room id on that level'), view: S('view', ['walk', 'dollhouse', 'exterior']) }) },
    { name: 'set_time', description: 'Switch lighting', parameters: P({ time: S('time', ['day', 'evening']) }, ['time']) },
    { name: 'set_finishes', description: 'Change the kitchen (glass + oak) and the oaks of one residence floor or of all three.', parameters: P({ floor: S('floor', [...RES, 'all']), kitchen: S('kitchen', Object.keys(F4.KITCHENS)), oak: S('oak for living, dining and doors', WOOD), oakNW: S('oak for the north-west bedroom', WOOD), oakSW: S('oak for the south-west bedroom', WOOD) }, ['floor']) },
    { name: 'set_house_colours', description: 'Change the finishes shared by the whole house. Colours are hex like #F0ECE1 (Morning Glory, the original wall paint).', parameters: P({ wall: S('hex'), marble: S('floor and slab marble', Object.keys(B.FLOORS_T)), frame: S('window frames, hex'), fins: S('timber fins, hex') }) },
    { name: 'add_furniture', description: 'Add one piece. Only these designs exist. It is placed against a free wall of the room.', parameters: P({ design: S('design id', IDS), level: LV, room: S('room id'), ...LOOKS }, ['design']) },
    { name: 'edit_furniture', description: 'Change pieces that are already there. move: to_room, or dx / dy in metres (dx positive = east, dy positive = south). change_design: new_design must be of the same type. recolour: wood, fabric, accent, accent2. Acts on the first match unless all is true.', parameters: P({ action: S('action', ['remove', 'move', 'rotate', 'flip', 'change_design', 'recolour', 'reset_colours']), piece: S('type (sofa, bed, dining, armchair, tv, coffee, pouf, plant, rug, floorlamp, sidetable) or a design id'), level: LV, room: S('room id the piece is in now'), all: { type: 'BOOLEAN', description: 'every match' }, to_room: S('room id to move it into'), dx: N('metres east (+) or west (-)'), dy: N('metres south (+) or north (-)'), new_design: S('design id', CAT.list().map((d) => d.id)), ...LOOKS }, ['action', 'piece']) },
    { name: 'dining_on_all_floors', description: 'Use one dining table design on floors 1, 2 and 3.', parameters: P({ design: S('design id', CAT.list().filter((d) => d.t === 'dining').map((d) => d.id)) }, ['design']) },
    { name: 'undo', description: 'Undo the last change: furniture on the current level, or a kitchen, oak, marble or house colour.', parameters: P({}) },
  ] }];
  const sys = () => 'You are the guide and interior designer for B4, a private G+3 villa at Godrej Hillview, Khopoli. Be warm, specific and brief (2 to 4 sentences). Use the tools to take the visitor places and to make design changes, then describe what they are seeing. If a tool returns an error, say so plainly and suggest what would work. Only state facts from the data below. Vastu is a traditional design framework, not a guarantee.\nNow: ' + JSON.stringify(world.state())
    + '\nDesigns: ' + JSON.stringify(CAT.list().map((d) => ({ id: d.id, type: d.t, name: d.label, size: m2(d), can_change: d.uses }))) + '\nKitchens: ' + JSON.stringify(Object.fromEntries(Object.entries(F4.KITCHENS).map(([k, v]) => [k, v.label])))
    + '\nHouse: ' + JSON.stringify(FLOORS.map((f) => ({ id: f.id, title: f.title, summary: f.summary, rooms: f.rooms.map((r) => ({ id: r.id, name: r.name, size: r.size, notes: r.notes })) })));
  const pick = (a, keys) => Object.fromEntries(keys.filter((k) => a[k]).map((k) => [k, a[k]])), LK = ['wood', 'fabric', 'accent', 'accent2'], hexOnly = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => /^#[0-9a-f]{6}$/i.test(v)));
  const at = async (level) => { if (level && (!current || current.id !== level)) await toLevel(level, true); return current && (!level || current.id === level); };
  async function run(name, a) {
    if (name === 'go_to') { if (a.view === 'exterior') { await toHouse(true); return { ok: true }; } if (!(await at(a.level || (current && current.id) || 'f1'))) return { ok: false, error: 'the visitor went elsewhere' }; await world.settle();
      if (a.room) { if (!world.enterRoom(a.room)) return { ok: false, error: 'no such room on this level', rooms: current.rooms.map((r) => r.id) }; } else if (a.view === 'walk') world.enterSpawn(); else if (a.view === 'dollhouse') world.overview(); await world.settle(); return { ok: true, now: world.state() }; }
    if (name === 'set_time') { setTime(a.time === 'evening'); return { ok: true }; }
    if (name === 'set_finishes') { if (![...RES, 'all'].includes(a.floor)) return { ok: false, error: 'floor must be f1, f2, f3 or all' }; styled(() => F4.set(a.floor, pick(a, ['kitchen', 'oak', 'oakNW', 'oakSW']))); return { ok: true, finishes: Object.fromEntries(RES.map((f) => [f, F4.get(f)])) }; }
    if (name === 'set_house_colours') { styled(() => world.setTheme({ ...hexOnly(pick(a, ['wall', 'frame', 'fins'])), ...(B.FLOORS_T[a.marble] ? { floor: a.marble } : {}) })); if (!$('#cust').hidden) syncCust(); return { ok: true, house: B.THEME() }; }
    if (name === 'dining_on_all_floors') { const no = world.setDiningAll(a.design); return { ok: !no.length, not_changed_on: no, reason: 'the floor has no dining table, or this one does not fit' }; }
    if (name === 'undo') return { ok: undoAny() };
    if (name === 'add_furniture') { if (!(await at(a.level)) || !current) return { ok: false, error: 'say which level' }; if (!IDS.includes(a.design)) return { ok: false, error: 'unknown design', designs: IDS }; if (a.room && !current.rooms.some((r) => r.id === a.room)) return { ok: false, error: 'no such room on this level', rooms: current.rooms.map((r) => r.id) }; const g = world.addItem(a.design, a.room, pick(a, LK)); return g ? { ok: true, room: a.room } : { ok: false, error: 'no free space for it in that room' }; }
    if (name === 'edit_furniture') { if (!(await at(a.level)) || !current) return { ok: false, error: 'say which level' }; const l = world.find(a.piece, a.room), some = a.all ? l : l.slice(0, 1); if (!l.length) return { ok: false, error: 'no ' + a.piece + ' found there', furniture: world.state().furniture };
      if (a.action === 'remove') { world._remove(some); return { ok: true, removed: some.length }; } let done = 0;
      for (const g of some) { world._select(g); const c = a.action; if (c === 'move' ? world.moveItem(world.selected, { room: a.to_room, dx: a.dx, dy: a.dy }) : c === 'rotate' ? world.rotateSelected() : c === 'flip' ? world.flipSelected() : c === 'change_design' ? world.setDesign(a.new_design) : c === 'recolour' ? world.setLook(pick(a, LK)) : c === 'reset_colours' ? world.resetLook() : false) done++; }
      return done ? { ok: true, changed: done } : { ok: false, error: a.action === 'move' ? 'no free space there' : 'that did not fit or does not apply to this piece' }; }
    return { ok: false, error: 'unknown tool' };
  }
  async function askAI(payload) {
    let key = window.B4_GEMINI_KEY || '', r = null, j = null; try { key = localStorage.getItem('b4-gemini-key') || key; } catch (e) {}
    try { r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); j = await r.json().catch(() => null); } catch (e) { r = null; }
    if (r && r.ok && j && j.candidates) return j;
    if (key) { r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent', { method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); j = await r.json().catch(() => null); if (r.ok && j) return j; }
    const e = j && j.error; if (e) throw new Error(typeof e === 'string' ? e : e.message || 'error ' + r.status);
    throw new Error(!r ? 'no connection' : [404, 405, 501].includes(r.status) ? 'the guide only answers on the published site' : 'the server answered ' + r.status);
  }
  /** keep the last dozen exchanges, always starting at something the visitor typed */
  const trim = () => { while (hist.length > 24) { hist.shift(); while (hist.length && !(hist[0].role === 'user' && hist[0].parts.some((p) => p.text))) hist.shift(); } };
  $('#aiForm').addEventListener('submit', async (e) => { e.preventDefault(); const t = $('#aiIn').value.trim(); if (!t || asking) return; asking = $('#aiSend').disabled = true; $('#aiIn').value = ''; say('me', t); trim(); const keep = hist.length; hist.push({ role: 'user', parts: [{ text: t }] }); const out1 = say('ai', '…'); let text = '';
    try {
      for (let i = 0; i < 6; i++) {
        const res = await askAI({ systemInstruction: { parts: [{ text: sys() }] }, contents: hist, tools: TOOLS });
        const c = res.candidates && res.candidates[0] && res.candidates[0].content; if (!c || !c.parts) throw new Error('no reply this time, please ask again'); hist.push(c); text = c.parts.map((p) => p.text || '').join('').trim() || text;
        const calls = c.parts.filter((p) => p.functionCall); if (!calls.length) break; if (text) out1.textContent = text;
        const out = []; for (const p of calls) { let response; try { response = await run(p.functionCall.name, p.functionCall.args || {}); } catch (err) { console.error(err); response = { ok: false, error: 'that change failed' }; } out.push({ functionResponse: { name: p.functionCall.name, response } }); } hist.push({ role: 'user', parts: out });
      }
      out1.textContent = text || 'Done.'; if (hist[hist.length - 1].role === 'user') hist.push({ role: 'model', parts: [{ text: text || 'Done.' }] });
    }
    catch (err) { hist.length = keep; out1.textContent = 'The guide could not answer: ' + err.message; } asking = $('#aiSend').disabled = false; if (small()) world._select(null); log.scrollTop = 1e6; });

  /* ---------- start ---------- */
  const k = (location.hash.match(/^#level-(\w)$/) || [])[1], f0 = FLOORS.find((x) => x.short.toLowerCase() === k);
  setTimeout(() => travel(async () => { if (f0) selectFloor(f0.id); else landShow(); await Promise.all([world.warm(), wait(500)]); veil(false); if (!f0) setTimeout(() => world.prewarm(), 600); }), 60);
})();
