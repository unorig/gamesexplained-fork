// Test of site/lib/voxel.js, the 3D view a Play tab may offer: the picture rebuilt as blocks and seen
// through a camera the viewer swings. A row's pixels of one colour and layer join into one block, a
// pixel of layer 0 makes none; without WebGL2 the view says it cannot draw (ok false) and the page
// hides its button; the Turn and Tilt sliders clamp, write their angles as text, and Face on puts the
// camera square on again. Every Play page that loads voxel.js calls Voxel.attach and hides its 3D
// button where the view cannot draw. Runs in node, on a stand-in for the page's document.
//   node kit/scripts/test_voxel.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (ok, what) => { if (!ok) { failed++; console.log('FAIL ' + what); } };

function El(tag) {
  const e = { tagName: tag, style: {}, dataset: {}, attrs: {}, children: [], on: {}, textContent: '', disabled: false, value: '',
    setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); },
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }, fire(t, ev) { (this.on[t] || []).forEach(f => f(Object.assign({ target: this, preventDefault() {} }, ev))); } };
  e.ownerDocument = doc; return e;
}
const doc = { createElement: El };
require(path.join(ROOT, 'site', 'lib', 'voxel.js'));
const Voxel = globalThis.Voxel;

// runs: 4 x 2 picture
const colour = Uint8Array.from([1, 1, 2, 2,  3, 3, 3, 3]);
const layer = Uint8Array.from([1, 1, 1, 0,  2, 2, 1, 1]);
const r = Voxel.runs({ colour, layer }, 4, 2);
const N = NaN, blk = (...a) => a;
check(JSON.stringify(r) === JSON.stringify([...blk(0, 0, 2, 1, 1, 0, -1, N, N), ...blk(2, 0, 1, 1, 2, 0, -1, N, N), ...blk(0, 1, 2, 2, 3, 0, -1, N, N), ...blk(2, 1, 2, 1, 3, 0, -1, N, N)]),
  'runs join equal pixels in a row and skip layer 0: ' + JSON.stringify(r));
// inner: a 5 x 5 square of layer 1 is 1 on its edge, 2 a step in and 3 at its centre
const sq = new Uint8Array(49); for (let y = 1; y < 6; y++) for (let x = 1; x < 6; x++) sq[y * 7 + x] = 1;
const d = Voxel.inner(sq, 7, 7, 9);
check(d[1 * 7 + 1] === 1 && d[2 * 7 + 2] === 2 && d[3 * 7 + 3] === 3 && d[0] === 0, 'inner counts the steps in from the edge: ' + [d[8], d[16], d[24], d[0]]);
check(Voxel.inner(sq, 7, 7, 2)[3 * 7 + 3] === 2, 'inner stops at its cap');
// with the distances, a run breaks where the depth changes
const r2 = Voxel.runs({ colour: new Uint8Array(49).fill(4), layer: sq }, 7, 7, d);
check(r2.length / 9 === 1 + 3 + 5 + 3 + 1, 'runs split at a change of distance (rows of 1, 3, 5, 3 and 1 runs): ' + r2.length / 9);
// an item or a hand-set depth breaks a run too, and NaN (the layer's own) joins with NaN
const it = Int32Array.from([5, 5, 6, 6]), dp = Float32Array.from([NaN, NaN, 3, 4]);
const r3 = Voxel.runs({ colour: new Uint8Array(4).fill(1), layer: new Uint8Array(4).fill(1), item: it, depth: dp }, 4, 1);
check(r3.length / 9 === 3 && r3[6] === 5 && r3[9 + 6] === 6 && r3[9 + 8] === 3, 'runs split at a change of item or depth: ' + r3.length / 9);

// no WebGL2 here: the view cannot draw, and the controls still work
const cv = El('canvas'); cv.width = 384; cv.height = 272; cv.getContext = () => null;
const row = El('div'); let changed = 0;
const v = Voxel.attach(cv, { palette: [[0, 0, 0], [255, 0, 0], [0, 255, 0], [0, 0, 255]], width: 4, height: 2, layers: [{ z: 0, depth: 1 }, { z: 1, depth: 1 }], controls: row, onChange() { changed++; } });
check(v.ok === false, 'without WebGL2 the view says it cannot draw');
v.draw({ colour, layer });
v.focus(5); v.focus(null);
check(v.pick(0, 0) === null, 'without WebGL2 nothing can be picked');
const all = []; const walk = n => { all.push(n); n.children.forEach(walk); }; walk(row);
const [yaw, pitch] = all.filter(n => n.tagName === 'input'), outs = all.filter(n => n.tagName === 'output');
const face = all.find(n => n.dataset.vox === 'reset'), angled = all.find(n => n.dataset.vox === 'default');
check(yaw && pitch && outs.length === 2 && face && angled, 'the row has Turn and Tilt sliders, their angles, Face on and Angled');
check(v.view.yaw === Voxel.VIEW0.yaw && outs[0].textContent === '−22°' && !face.disabled, 'it starts angled, the angle written as text: ' + outs[0].textContent);
yaw.value = '99'; yaw.fire('input');
check(v.view.yaw === 70 && outs[0].textContent === '+70°' && yaw.attrs['aria-valuetext'] === '+70°', 'Turn clamps to 70° and writes it');
pitch.value = '-40'; pitch.fire('input');
check(v.view.pitch === -10, 'Tilt clamps to −10°');
cv.fire('pointerdown', { clientX: 0, clientY: 0, pointerId: 1 }); cv.fire('pointermove', { clientX: -100, clientY: 100 }); cv.fire('pointerup', {});
check(v.view.yaw === 40 && v.view.pitch === 20, 'dragging swings and raises the camera: ' + v.view.yaw + ', ' + v.view.pitch);
face.fire('click');
check(v.view.yaw === 0 && v.view.pitch === 0 && face.disabled, 'Face on puts the camera square on');
angled.fire('click');
check(v.view.yaw === Voxel.VIEW0.yaw && v.view.pitch === Voxel.VIEW0.pitch, 'Angled goes back to the starting view');
check(changed > 4, 'each move tells the page');

let pages = 0;
for (const plat of fs.readdirSync(path.join(ROOT, 'games'))) {
  const pd = path.join(ROOT, 'games', plat); if (!fs.statSync(pd).isDirectory()) continue;
  for (const slug of fs.readdirSync(pd)) {
    const f = path.join(pd, slug, 'play.html'); if (!fs.existsSync(f)) continue;
    const page = fs.readFileSync(f, 'utf8'); if (!page.includes('lib/voxel.js')) continue;
    pages++;
    check(/\bVoxel\.attach\(/.test(page), plat + '/' + slug + ' loads voxel.js and calls Voxel.attach');
    check(/\.ok\b/.test(page), plat + '/' + slug + ' checks the view can draw before offering it');
  }
}
if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
console.log('voxel.js: every check passed (' + pages + ' Play page(s) with the 3D view)');
