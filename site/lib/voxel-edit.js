// The shape editor for a Play tab's 3D view (site/lib/voxel.js): the viewer picks a block, and the
// tile or sprite frame it was drawn from opens as a grid of its pixels, each with its depth written
// in it. Painting changes the depth of that pixel wherever the item is drawn, so one tile changes
// every tree built from it. Depth 0 leaves a pixel hollow; a pixel can also be moved forward or
// back, and the whole item with it. Presets shape a whole item at once. The shapes are only
// numbers: they hold nothing of the game. No dependencies. Exposes VoxelEdit (window.VoxelEdit on
// a page; globalThis.VoxelEdit in node, for tests).
//
//   const ed = VoxelEdit.attach({ panel, store, layers, shapes, keyOf, palette, onChange })
//     panel     an element to fill with the editor; it shows a line asking for a pick until one
//     store     the localStorage key for the viewer's shapes (one per game)
//     layers    the 3D view's layers, for each item's starting depth
//     shapes    shapes the page ships with ({ key: shape }), under the viewer's own
//     keyOf     item number -> its key ('c42', 's200'), as the page numbers its items
//     palette   [[r, g, b], ...], to colour the grid
//     onChange  called after every edit, so the page draws again
//   ed.open(info)    show an item: { item, key, label, w, h, colours, layer, count, wide }: colours
//                    is a colour index per pixel of the item, 255 where it draws nothing; wide is
//                    how many screen pixels across one of its pixels is (2 in multicolour)
//   ed.apply(pass)   for a 3D view pass with item and cell (the pixel's place in its item, -1 for
//                    none): writes z and depth for every pixel of an item with a shape, and layer
//                    0 where a pixel is hollow
//   ed.shape(key), ed.set(key, shape), ed.all(), ed.load(json), ed.json()
//   VoxelEdit.preset(name, info, layer)   a shape for one of the presets
// A shape is { d: [depth per pixel], s: [forward per pixel], off }: depth 0 to 24 in the picture's
// pixels (null for the layer's own), forward −16 to 16, and off moves the whole item.
(function (root) {
  'use strict';
  const MAXD = 24, MAXS = 16;
  const PRESETS = ['flat', 'cushion', 'dome', 'wedge', 'pillar', 'thin'];
  const PRESET_TITLES = {
    flat: 'Every pixel as deep as the layer',
    cushion: 'Deep inside, thinner towards the edge',
    dome: 'Deepest at the middle, rounding off to every side',
    wedge: 'Thin at the top, deep at the bottom',
    pillar: 'Every pixel twice the layer’s depth',
    thin: 'Every pixel a thin sheet',
  };

  // how far each solid pixel of an item is inside its shape (1 on the edge), up to cap
  function inside(info, cap) {
    const { w, h, colours } = info, d = new Array(w * h).fill(0);
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && colours[y * w + x] !== 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!solid(x, y)) continue;
      let m = cap;
      for (let r = 1; r < cap; r++) {
        let edge = false;
        for (let dy = -r; dy <= r && !edge; dy++) for (let dx = -r; dx <= r; dx++) if (!solid(x + dx, y + dy)) { edge = true; break; }
        if (edge) { m = r; break; }
      }
      d[y * w + x] = m;
    }
    return d;
  }
  function preset(name, info, layer) {
    const { w, h, colours } = info, L = layer.depth, d = new Array(w * h).fill(null), wide = info.wide || 1;
    const inn = name === 'cushion' ? inside(info, 3) : null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x; if (colours[o] === 255) continue;
      let v;
      if (name === 'flat') v = L;
      else if (name === 'cushion') { const t = inn[o] / 3; v = L * Math.sqrt(1 - (1 - t) * (1 - t)); }
      else if (name === 'dome') {
        const cx = (x + 0.5) * wide - w * wide / 2, cy = y + 0.5 - h / 2, R = Math.max(w * wide, h) / 2;
        v = L * 1.6 * Math.sqrt(Math.max(0, 1 - (cx * cx + cy * cy) / (R * R)));
      } else if (name === 'wedge') v = 1 + L * 1.5 * (h > 1 ? y / (h - 1) : 1);
      else if (name === 'pillar') v = L * 2;
      else v = 2;
      d[o] = Math.max(1, Math.min(MAXD, Math.round(v)));
    }
    return { d, s: new Array(w * h).fill(0), off: 0 };
  }

  function attach(opts) {
    const panel = opts.panel, doc = panel && panel.ownerDocument;
    const pal = opts.palette, layers = opts.layers;
    const base = opts.shapes || {};
    let mine = {};
    try { const v = JSON.parse(localStorage.getItem(opts.store)); if (v && v.shapes) mine = v.shapes; } catch (e) { /* storage off */ }
    const save = () => { try { localStorage.setItem(opts.store, json()); } catch (e) { /* storage off */ } };
    const shape = key => mine[key] || base[key] || null;
    function set(key, sh) { if (sh) mine[key] = sh; else delete mine[key]; save(); }
    function all() { return Object.assign({}, base, mine); }
    function json() { return JSON.stringify({ format: 'gamesexplained voxel shapes', version: 1, shapes: mine }); }
    function load(text) {
      const v = typeof text === 'string' ? JSON.parse(text) : text;
      if (!v || typeof v.shapes !== 'object') throw new Error('not a shapes file');
      for (const [k, sh] of Object.entries(v.shapes)) if (sh && Array.isArray(sh.d)) mine[k] = sh;
      save();
    }

    // the shapes into a 3D view pass
    function apply(pass) {
      const n = pass.layer.length, it = pass.item, cell = pass.cell;
      if (!it || !cell) return pass;
      const z = pass.z && pass.z.length === n ? pass.z : (pass.z = new Float32Array(n));
      const dep = pass.depth && pass.depth.length === n ? pass.depth : (pass.depth = new Float32Array(n));
      z.fill(NaN); dep.fill(NaN);
      const cache = new Map();
      for (let o = 0; o < n; o++) {
        const i = it[o], c = cell[o], Ln = pass.layer[o];
        if (i < 0 || c < 0 || !Ln) continue;
        let sh = cache.get(i);
        if (sh === undefined) { sh = shape(opts.keyOf(i)); cache.set(i, sh); }
        if (!sh) continue;
        const L = layers[Ln - 1], dv = sh.d[c], sv = (sh.s && sh.s[c]) || 0;
        const dd = dv === null || dv === undefined ? L.depth : dv;
        if (dd <= 0) { pass.layer[o] = 0; continue; }
        dep[o] = dd; z[o] = L.z + (L.depth - dd) / 2 + sv + (sh.off || 0);
      }
      return pass;
    }

    // --- the panel
    let cur = null, mode = 'd', value = 6, painting = false;
    const el = (tag, cls, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
    const btn = (text, title, fn, data) => { const b = el('button', null, text); b.type = 'button'; if (title) b.title = title; if (data) b.dataset.ve = data; b.addEventListener('click', fn); return b; };
    let head, gridCv, valOut, offIn, offOut, modeBtns = {}, body, note;
    if (panel) {
      head = el('p', 've-head', 'Click a block in the 3D view to shape the tile or sprite frame it belongs to.');
      body = el('div', 've-body'); body.hidden = true;
      gridCv = el('canvas', 've-grid'); gridCv.setAttribute('role', 'img');
      gridCv.style.touchAction = 'none';
      const tools = el('div', 've-tools');
      const modeRow = el('div', 've-row'); modeRow.append(el('span', null, 'Paint'));
      for (const [m, label, title] of [['d', 'Depth', 'How far a pixel stands out; 0 leaves it hollow'], ['s', 'Forward / back', 'Moves a pixel towards you (+) or away (−)']]) {
        const b = btn(label, title, () => setMode(m), 'mode-' + m); b.setAttribute('aria-pressed', 'false'); modeBtns[m] = b; modeRow.append(b);
      }
      const valRow = el('div', 've-row'); valRow.append(el('span', null, 'Value'));
      valOut = el('output', 've-val');
      valRow.append(btn('−', 'One less', () => setValue(value - 1), 'minus'), valOut, btn('+', 'One more', () => setValue(value + 1), 'plus'));
      valRow.append(el('span', 've-hint', 'Click or drag on the grid to paint; Alt-click a pixel to take its value; keys 0 to 9 set the value.'));
      const preRow = el('div', 've-row'); preRow.append(el('span', null, 'Shape'));
      for (const p of PRESETS) preRow.append(btn(p[0].toUpperCase() + p.slice(1), PRESET_TITLES[p], () => { if (!cur) return; const sh = preset(p, cur, layers[cur.layer - 1]); const old = shape(cur.key); if (old) { sh.off = old.off || 0; } set(cur.key, sh); changed(); }, 'preset-' + p));
      const offRow = el('label', 've-row');
      offRow.append(el('span', null, 'Whole item'));
      offIn = el('input'); offIn.type = 'range'; offIn.min = -MAXS; offIn.max = MAXS; offIn.step = 1; offIn.dataset.ve = 'off';
      offIn.setAttribute('aria-label', 'Moves the whole item towards you or away');
      offOut = el('output', 've-val');
      offIn.addEventListener('input', () => { if (!cur) return; const sh = own(); sh.off = +offIn.value; set(cur.key, sh); changed(); });
      offRow.append(offIn, offOut);
      const fileRow = el('div', 've-row');
      const imp = el('input'); imp.type = 'file'; imp.accept = '.json,application/json'; imp.hidden = true;
      imp.addEventListener('change', () => {
        const f = imp.files && imp.files[0]; if (!f) return;
        f.text().then(t => { try { load(t); note.textContent = 'Loaded ' + f.name + '.'; changed(); } catch (e) { note.textContent = f.name + ' is not a shapes file.'; } imp.value = ''; });
      });
      fileRow.append(
        btn('Reset this item', 'Back to the 3D view’s own depth for this item', () => { if (cur) { set(cur.key, null); changed(); } }, 'reset'),
        btn('Reset all', 'Forget every shape you have made for this game', () => { mine = {}; save(); changed(); }, 'reset-all'),
        btn('Export', 'Save your shapes as a file', exportFile, 'export'),
        btn('Import', 'Load shapes from a file', () => imp.click(), 'import'), imp);
      note = el('p', 've-note'); note.setAttribute('aria-live', 'polite');
      tools.append(modeRow, valRow, preRow, offRow, fileRow, note);
      body.append(gridCv, tools);
      panel.append(head, body);
      gridCv.addEventListener('pointerdown', e => { painting = true; gridCv.setPointerCapture && gridCv.setPointerCapture(e.pointerId); paintAt(e); });
      gridCv.addEventListener('pointermove', e => { if (painting) paintAt(e); });
      const stop = () => { painting = false; };
      gridCv.addEventListener('pointerup', stop); gridCv.addEventListener('pointercancel', stop);
      panel.addEventListener('keydown', e => { if (/^[0-9]$/.test(e.key) && e.target.tagName !== 'INPUT') { setValue(mode === 'd' ? +e.key : +e.key * (value < 0 ? -1 : 1)); e.preventDefault(); } });
      setMode('d');
    }
    function exportFile() {
      const blob = new Blob([json()], { type: 'application/json' }), a = el('a');
      a.href = URL.createObjectURL(blob); a.download = (opts.store || 'voxel').replace(/[^a-z0-9.-]+/gi, '-') + '.json';
      doc.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      note.textContent = 'Saved ' + a.download + '.';
    }
    function own() {
      const old = shape(cur.key), n = cur.w * cur.h;
      return old ? { d: old.d.slice(), s: (old.s || new Array(n).fill(0)).slice(), off: old.off || 0 } : { d: new Array(n).fill(null), s: new Array(n).fill(0), off: 0 };
    }
    function setMode(m) {
      mode = m; for (const k in modeBtns) modeBtns[k].setAttribute('aria-pressed', String(k === m));
      setValue(m === 'd' ? Math.max(0, value) : value);
    }
    function setValue(v) {
      value = mode === 'd' ? Math.max(0, Math.min(MAXD, v)) : Math.max(-MAXS, Math.min(MAXS, v));
      if (valOut) valOut.textContent = mode === 'd' ? String(value) : (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(value);
      draw();
    }
    function paintAt(e) {
      if (!cur) return;
      const r = gridCv.getBoundingClientRect(), cw = r.width / cur.w, chh = r.height / cur.h;
      const x = Math.floor((e.clientX - r.left) / cw), y = Math.floor((e.clientY - r.top) / chh);
      if (x < 0 || y < 0 || x >= cur.w || y >= cur.h) return;
      const o = y * cur.w + x; if (cur.colours[o] === 255) return;
      const sh = own(), L = layers[cur.layer - 1];
      if (e.altKey) { setValue(mode === 'd' ? (sh.d[o] === null ? L.depth : sh.d[o]) : sh.s[o]); painting = false; return; }
      if (mode === 'd') { if (sh.d[o] === value) return; sh.d[o] = value; }
      else { if (sh.s[o] === value) return; sh.s[o] = value; }
      set(cur.key, sh); changed();
    }
    function changed() { draw(); if (opts.onChange) opts.onChange(); }

    // the grid: each pixel in its colour with its value written in it; a pixel that draws
    // nothing is hatched, and a hollow one shows an empty square
    function draw() {
      if (!panel || !cur) return;
      const sh = shape(cur.key), L = layers[cur.layer - 1], wide = cur.wide || 1;
      const unit = Math.max(10, Math.min(28, Math.floor(360 / (cur.w * wide)), Math.floor(380 / cur.h)));
      const cw = unit * wide, chh = unit, dpr = (root.devicePixelRatio || 1);
      gridCv.width = cur.w * cw * dpr; gridCv.height = cur.h * chh * dpr;
      gridCv.style.width = cur.w * cw + 'px'; gridCv.style.height = cur.h * chh + 'px';
      const g = gridCv.getContext('2d'); if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.font = 'bold ' + Math.max(8, Math.floor(chh * 0.5)) + 'px ui-monospace, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let y = 0; y < cur.h; y++) for (let x = 0; x < cur.w; x++) {
        const o = y * cur.w + x, k = cur.colours[o], X = x * cw, Y = y * chh;
        if (k === 255) {
          g.fillStyle = '#26282f'; g.fillRect(X, Y, cw, chh);
          g.strokeStyle = '#3a3d47'; g.beginPath(); g.moveTo(X, Y + chh); g.lineTo(X + cw, Y); g.stroke();
          continue;
        }
        const dv = sh && sh.d[o] !== null && sh.d[o] !== undefined ? sh.d[o] : null;
        const sv = sh && sh.s ? sh.s[o] || 0 : 0;
        const c = pal[k];
        if (dv === 0) { g.fillStyle = '#000'; g.fillRect(X, Y, cw, chh); g.strokeStyle = 'rgb(' + c.join(',') + ')'; g.strokeRect(X + 2.5, Y + 2.5, cw - 5, chh - 5); }
        else { g.fillStyle = 'rgb(' + c.join(',') + ')'; g.fillRect(X, Y, cw, chh); }
        const t = mode === 'd' ? (dv === null ? String(L.depth) : String(dv)) : (sv > 0 ? '+' + sv : sv < 0 ? '−' + -sv : '0');
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(t, X + cw / 2, Y + chh / 2 + 1);
        g.fillStyle = mode === 'd' && dv === null ? '#c9ccd6' : '#fff'; g.fillText(t, X + cw / 2, Y + chh / 2 + 1);
        g.lineWidth = 1;
      }
      g.strokeStyle = 'rgba(0,0,0,.5)';
      for (let x = 0; x <= cur.w; x++) { g.beginPath(); g.moveTo(x * cw + 0.5, 0); g.lineTo(x * cw + 0.5, cur.h * chh); g.stroke(); }
      for (let y = 0; y <= cur.h; y++) { g.beginPath(); g.moveTo(0, y * chh + 0.5); g.lineTo(cur.w * cw, y * chh + 0.5); g.stroke(); }
      head.textContent = cur.label + (cur.count ? ', drawn ' + cur.count + (cur.count === 1 ? ' time' : ' times') + ' on this screen' : '') + '. ' + (sh ? 'Shaped by hand: a white number is one you set, a grey one the layer’s own depth.' : 'The 3D view’s own depth, in grey; paint or pick a shape to change it.');
      const off = sh ? sh.off || 0 : 0;
      offIn.value = off; offOut.textContent = (off > 0 ? '+' : off < 0 ? '−' : '') + Math.abs(off);
      gridCv.setAttribute('aria-label', cur.label + ': ' + cur.w + ' by ' + cur.h + ' pixels, each showing its ' + (mode === 'd' ? 'depth' : 'move forward or back'));
    }
    function open(info) {
      cur = info;
      if (!panel) return;
      body.hidden = false; note.textContent = '';
      draw();
    }
    return { open, apply, shape, set, all, load, json, get current() { return cur; } };
  }

  root.VoxelEdit = { attach, preset, PRESETS };
})(typeof window !== 'undefined' ? window : globalThis);
