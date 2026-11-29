// A tilted view for a Play tab: the game's screen leant back or turned a little, as if looking
// at a monitor from off to one side. The screen element (canvas, CRT picture and anything else
// inside it) is turned with a CSS 3D transform, so the game's drawing is untouched and every
// view a page has keeps working under it. No dependencies. Exposes Tilt (window.Tilt on a page;
// globalThis.Tilt in node, for tests).
//
//   const tilt = Tilt.attach(screen, { row, max })
//     screen  the element that holds the game's picture (a Play tab's .pl-screen)
//     row     an element to fill with the controls: two labelled sliders, Lean and Turn, each
//             showing its angle in degrees as text, and a Level button that puts both back to 0
//     max     the largest angle either way, in degrees (default 20)
//   tilt.set(lean, turn), tilt.lean, tilt.turn, Tilt.transform(lean, turn)
// Lean tips the top of the screen away (positive) or towards the viewer (negative); Turn swings
// the right edge away (positive) or towards the viewer (negative). The screen is drawn a little
// smaller as it turns, so its near edge stays inside the plate round it. The viewer's angles
// hold on every page with the control (localStorage 'gamesexplained.tilt'); level is the start.
(function (root) {
  'use strict';
  const KEY = 'gamesexplained.tilt';
  const DEPTH = 1200;                                   // px from the eye to the screen

  // The transform for an angle pair. The shrink is the fraction of the screen's width that the
  // near edge gains in perspective, so a turned screen never spills past its plate.
  function transform(lean, turn) {
    const a = Math.max(Math.abs(lean), Math.abs(turn)) * Math.PI / 180;
    const s = a === 0 ? 1 : +(1 / (1 + Math.sin(a) * 0.45)).toFixed(4);
    if (lean === 0 && turn === 0) return '';
    return 'perspective(' + DEPTH + 'px) rotateX(' + lean + 'deg) rotateY(' + turn + 'deg) scale(' + s + ')';
  }

  function load() {
    try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && isFinite(v.lean) && isFinite(v.turn)) return v; } catch (e) { /* storage off */ }
    return { lean: 0, turn: 0 };
  }
  function save(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage off */ } }

  function attach(screen, opts) {
    opts = opts || {};
    const max = opts.max || 20;
    const clamp = v => Math.max(-max, Math.min(max, Math.round(+v || 0)));
    const st = load();
    let lean = clamp(st.lean), turn = clamp(st.turn);
    const doc = screen.ownerDocument;
    const parent = screen.parentElement;
    screen.style.transformOrigin = '50% 50%';
    screen.style.transition = 'transform .12s ease-out';
    if (parent) parent.style.transformStyle = 'flat';

    const inputs = {}, outs = {};
    let level = null;
    if (opts.row) {
      const row = opts.row;
      const slider = (key, label, hint) => {
        const l = doc.createElement('label'); l.className = 'tilt-slider';
        const name = doc.createElement('span'); name.textContent = label;
        const r = doc.createElement('input');
        r.type = 'range'; r.min = -max; r.max = max; r.step = 1; r.dataset.tilt = key;
        r.setAttribute('aria-label', label + ': ' + hint);
        const o = doc.createElement('output'); o.className = 'tilt-deg';
        l.append(name, r, o); row.append(l);
        r.addEventListener('input', () => set(key === 'lean' ? r.value : lean, key === 'turn' ? r.value : turn));
        inputs[key] = r; outs[key] = o;
      };
      slider('lean', 'Lean', 'tips the top of the screen away, or towards you below 0');
      slider('turn', 'Turn', 'swings the right edge away, or towards you below 0');
      level = doc.createElement('button'); level.type = 'button'; level.dataset.tilt = 'level';
      level.textContent = 'Level'; level.title = 'Face the screen square on again';
      level.addEventListener('click', () => set(0, 0));
      row.append(level);
    }

    function deg(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '°'; }
    function set(l, t) {
      lean = clamp(l); turn = clamp(t);
      screen.style.transform = transform(lean, turn);
      for (const k of ['lean', 'turn']) {
        const v = k === 'lean' ? lean : turn;
        if (inputs[k]) { inputs[k].value = v; inputs[k].setAttribute('aria-valuetext', deg(v)); }
        if (outs[k]) outs[k].textContent = deg(v);
      }
      if (level) level.disabled = lean === 0 && turn === 0;
      save({ lean, turn });
    }
    set(lean, turn);
    return { set, get lean() { return lean; }, get turn() { return turn; } };
  }

  root.Tilt = { attach, transform };
})(typeof window !== 'undefined' ? window : globalThis);
