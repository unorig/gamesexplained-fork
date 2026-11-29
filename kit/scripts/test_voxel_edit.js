// Test of site/lib/voxel-edit.js, the shape editor of a Play tab's 3D view. The presets shape only
// the pixels an item draws, within the depths allowed; apply writes depth and z for every pixel of a
// shaped item wherever it is drawn, leaves the rest to the layer, and takes a hollow pixel out;
// painting on the grid sets one pixel's depth or its move forward, Alt takes a pixel's value, and
// Reset this item forgets the item's shape; the shapes are kept in the browser under the page's key,
// come back on the next visit, and load from a file the editor wrote. Every Play page that loads
// voxel-edit.js calls VoxelEdit.attach. Runs in node, on a stand-in for the page's document.
//   node kit/scripts/test_voxel_edit.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (ok, what) => { if (!ok) { failed++; console.log('FAIL ' + what); } };

const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
function El(tag) {
  const e = { tagName: tag.toUpperCase(), style: {}, dataset: {}, attrs: {}, children: [], on: {}, textContent: '', hidden: false, value: '', width: 0, height: 0,
    setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); },
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); },
    fire(t, ev) { (this.on[t] || []).forEach(f => f(Object.assign({ target: this, preventDefault() {} }, ev))); },
    getBoundingClientRect() { return { left: 0, top: 0, width: parseFloat(this.style.width) || 100, height: parseFloat(this.style.height) || 100 }; },
    getContext() { return new Proxy({}, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } }); } };
  e.ownerDocument = doc; return e;
}
const doc = { createElement: El }; doc.body = El('body');
require(path.join(ROOT, 'site', 'lib', 'voxel-edit.js'));
const VE = globalThis.VoxelEdit;
const layers = [{ z: -3, depth: 3 }, { z: 0, depth: 8 }];
const pal = [[0, 0, 0], [255, 255, 255]];

// a 4 x 4 item: a 2 x 2 block in the middle, the rest empty
const colours = Uint8Array.from([255, 255, 255, 255,  255, 1, 1, 255,  255, 1, 1, 255,  255, 255, 255, 255]);
const info = { item: 7, key: 't7', label: 'Tile 7', w: 4, h: 4, colours, layer: 2, count: 3, wide: 1 };
for (const p of VE.PRESETS) {
  const sh = VE.preset(p, info, layers[1]);
  const set = sh.d.map((v, i) => [v, colours[i]]);
  check(set.every(([v, c]) => (c === 255) === (v === null)), p + ' shapes only the pixels the item draws');
  check(set.every(([v]) => v === null || (v >= 1 && v <= 24)), p + ' keeps every depth from 1 to 24');
}
check(VE.preset('flat', info, layers[1]).d[5] === 8 && VE.preset('pillar', info, layers[1]).d[5] === 16 && VE.preset('thin', info, layers[1]).d[5] === 2, 'flat, pillar and thin are the layer, twice it and 2');
const wedge = VE.preset('wedge', { ...info, colours: new Uint8Array(16).fill(1) }, layers[1]);
check(wedge.d[0] < wedge.d[12], 'a wedge deepens from top to bottom');

// apply: a picture of 3 pixels of item 7 (cells 5, 6 and 10) and one of item 9
const panel = El('div'); let changes = 0;
const ed = VE.attach({ panel, store: 'test.voxel', layers, palette: pal, keyOf: i => 't' + i, onChange() { changes++; } });
const pass = () => ({ colour: new Uint8Array(4).fill(1), layer: Uint8Array.from([2, 2, 2, 2]), item: Int32Array.from([7, 7, 7, 9]), cell: Int16Array.from([5, 6, 10, 5]) });
let p0 = ed.apply(pass());
check(p0.depth.every(v => v !== v), 'with no shapes every pixel keeps the layer’s own depth');
ed.set('t7', { d: [null, null, null, null, null, 12, 0, null, null, null, 4, null, null, null, null, null], s: new Array(16).fill(0).map((v, i) => (i === 10 ? 3 : 0)), off: 1 });
p0 = ed.apply(pass());
check(p0.depth[0] === 12 && p0.z[0] === 0 + (8 - 12) / 2 + 1, 'a set depth is centred on the layer and moved with the whole item: z ' + p0.z[0]);
check(p0.layer[1] === 0, 'a depth of 0 leaves the pixel hollow');
check(p0.depth[2] === 4 && p0.z[2] === 2 + 3 + 1, 'a pixel moved forward adds to the whole item’s move: z ' + p0.z[2]);
check(p0.depth[3] !== p0.depth[3], 'another item keeps the layer’s own depth');
check(JSON.parse(store['test.voxel']).shapes.t7.d[5] === 12, 'the shapes are kept under the page’s key');

// the panel: open the item, paint, take a value, reset
ed.open(info);
const all = []; const walk = n => { all.push(n); n.children.forEach(walk); }; walk(panel);
const grid = all.find(n => n.className === 've-grid'), by = k => all.find(n => n.dataset.ve === k);
check(grid && /Tile 7, drawn 3 times/.test(all.find(n => n.className === 've-head').textContent), 'opening an item names it and says how often it is drawn');
grid.style.width = '100px'; grid.style.height = '100px';
by('plus').fire('click'); by('plus').fire('click');                  // value 6 -> 8
grid.fire('pointerdown', { clientX: 60, clientY: 60, pointerId: 1 }); grid.fire('pointerup', {});
check(ed.shape('t7').d[10] === 8, 'painting sets a pixel’s depth: ' + ed.shape('t7').d[10]);
grid.fire('pointerdown', { clientX: 5, clientY: 5, pointerId: 1 }); grid.fire('pointerup', {});
check(ed.shape('t7').d[0] === null, 'a pixel the item does not draw cannot be painted');
by('mode-s').fire('click');
grid.fire('pointerdown', { clientX: 60, clientY: 30, pointerId: 1 }); grid.fire('pointerup', {});
check(ed.shape('t7').s[6] === 8 && ed.shape('t7').d[6] === 0, 'Forward / back paints a pixel’s move and leaves its depth');
by('mode-d').fire('click');
grid.fire('pointerdown', { clientX: 30, clientY: 30, pointerId: 1, altKey: true }); grid.fire('pointerup', {});
grid.fire('pointerdown', { clientX: 60, clientY: 60, pointerId: 1 }); grid.fire('pointerup', {});
check(ed.shape('t7').d[10] === 12, 'Alt-click takes a pixel’s value to paint with: ' + ed.shape('t7').d[10]);
by('preset-dome').fire('click');
check(ed.shape('t7').off === 1, 'a preset keeps the whole item’s move');
const off = all.find(n => n.dataset.ve === 'off'); off.value = '-5'; off.fire('input');
check(ed.shape('t7').off === -5, 'the Whole item slider moves the item');
check(changes >= 5, 'each edit tells the page');
const saved = ed.json();
by('reset').fire('click');
check(ed.shape('t7') === null, 'Reset this item forgets its shape');

// the next visit, and a file
const ed2 = VE.attach({ panel: null, store: 'test.voxel', layers, palette: pal, keyOf: i => 't' + i });
check(ed2.shape('t7') === null, 'the reset is kept');
ed2.load(saved);
check(ed2.shape('t7').off === -5, 'a file the editor wrote loads back');
let threw = false; try { ed2.load('{"nope":1}'); } catch (e) { threw = true; }
check(threw, 'a file that is not a shapes file is refused');
const shipped = VE.attach({ panel: null, store: 'other.voxel', layers, palette: pal, keyOf: i => 't' + i, shapes: { t9: VE.preset('thin', info, layers[1]) } });
check(shipped.shape('t9') && shipped.shape('t9').d[5] === 2, 'shapes the page ships with apply until the viewer changes them');

let pages = 0;
for (const plat of fs.readdirSync(path.join(ROOT, 'games'))) {
  const pd = path.join(ROOT, 'games', plat); if (!fs.statSync(pd).isDirectory()) continue;
  for (const slug of fs.readdirSync(pd)) {
    const f = path.join(pd, slug, 'play.html'); if (!fs.existsSync(f)) continue;
    const page = fs.readFileSync(f, 'utf8'); if (!page.includes('lib/voxel-edit.js')) continue;
    pages++; check(/\bVoxelEdit\.attach\(/.test(page), plat + '/' + slug + ' loads voxel-edit.js and calls VoxelEdit.attach');
  }
}
if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
console.log('voxel-edit.js: every check passed (' + pages + ' Play page(s) with the shape editor)');
