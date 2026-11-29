// Test of site/lib/tilt.js, the tilted view a Play tab may offer. Level is no transform at all; an
// angle turns the screen with perspective and shrinks it so its near edge stays in its plate; the
// sliders clamp to the largest angle, write the angle beside them as text, and the Level button puts
// both back to 0; the angles a viewer sets are stored and come back on the next page. Every Play
// page that loads tilt.js calls Tilt.attach. Runs in node, on a stand-in for the page's document.
//   node kit/scripts/test_tilt.js
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (ok, what) => { if (!ok) { failed++; console.log('FAIL ' + what); } };

const store = {};
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
function El(tag) {
  const e = { tagName: tag, style: {}, dataset: {}, attrs: {}, children: [], on: {}, textContent: '', disabled: false, value: '',
    setAttribute(k, v) { this.attrs[k] = v; }, append(...c) { this.children.push(...c); },
    addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }, fire(t) { (this.on[t] || []).forEach(f => f({ target: this })); } };
  e.ownerDocument = doc; return e;
}
const doc = { createElement: El };
require(path.join(ROOT, 'site', 'lib', 'tilt.js'));
const Tilt = globalThis.Tilt;

check(Tilt.transform(0, 0) === '', 'level is no transform');
const t = Tilt.transform(10, -16);
check(/perspective\(\d+px\) rotateX\(10deg\) rotateY\(-16deg\) scale\(0\.\d+\)/.test(t), 'an angle gives perspective, both turns and a shrink: ' + t);
const sc = a => +Tilt.transform(a, 0).match(/scale\(([\d.]+)\)/)[1];
check(sc(5) > sc(20) && sc(20) < 1, 'a larger angle shrinks the screen more');

const screen = El('div'), parent = El('div'); screen.parentElement = parent;
const all = []; const walk = n => { all.push(n); n.children.forEach(walk); };
const row = El('div');
const tilt = Tilt.attach(screen, { row, max: 20 }); walk(row);
const [lean, turn] = all.filter(n => n.tagName === 'input');
const outs = all.filter(n => n.tagName === 'output');
const level = all.find(n => n.dataset.tilt === 'level');
check(lean && turn && outs.length === 2 && level, 'the row has two sliders, two angle readouts and a Level button');
check(screen.style.transform === '' && level.disabled, 'it starts level, with Level greyed');
lean.value = '35'; lean.fire('input');
check(tilt.lean === 20 && outs[0].textContent === '+20°', 'a slider clamps to the largest angle and writes it: ' + outs[0].textContent);
turn.value = '-7'; turn.fire('input');
check(tilt.turn === -7 && outs[1].textContent === '−7°' && turn.attrs['aria-valuetext'] === '−7°', 'a negative angle reads with a minus sign');
check(/rotateX\(20deg\) rotateY\(-7deg\)/.test(screen.style.transform) && !level.disabled, 'the screen turns and Level is offered');
check(JSON.parse(store['gamesexplained.tilt']).turn === -7, 'the angles are stored');
const again = Tilt.attach(El('div'), {});
check(again.lean === 20 && again.turn === -7, 'the next page starts at the stored angles');
level.fire('click');
check(tilt.lean === 0 && tilt.turn === 0 && screen.style.transform === '' && level.disabled, 'Level puts both back to 0');

let pages = 0;
for (const plat of fs.readdirSync(path.join(ROOT, 'games'))) {
  const pd = path.join(ROOT, 'games', plat); if (!fs.statSync(pd).isDirectory()) continue;
  for (const slug of fs.readdirSync(pd)) {
    const f = path.join(pd, slug, 'play.html'); if (!fs.existsSync(f)) continue;
    const page = fs.readFileSync(f, 'utf8'); if (!page.includes('lib/tilt.js')) continue;
    pages++; check(/\bTilt\.attach\(/.test(page), plat + '/' + slug + ' loads tilt.js and calls Tilt.attach');
  }
}
if (failed) { console.log(failed + ' check(s) failed'); process.exit(1); }
console.log('tilt.js: every check passed (' + pages + ' Play page(s) with the tilted view)');
