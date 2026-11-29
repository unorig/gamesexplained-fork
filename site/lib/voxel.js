// The game drawn from another angle: a Play tab's picture rebuilt as a model, each pixel a block
// standing out of the screen by the depth of its layer (the backdrop at the back, the scenery in
// the middle, the sprites in front), and seen through a camera the viewer swings round it. The
// faces are shaded by the way they point, so the depth reads in light and dark, not in colour.
// Drawn on the GPU with WebGL2; no dependencies. Exposes Voxel (window.Voxel on a page;
// globalThis.Voxel in node, for tests).
//
//   const v = Voxel.attach(canvas, { palette, width, height, layers, controls, onChange })
//     canvas    the canvas to draw on, over the game's own
//     palette   [[r, g, b], ...] for the colour indices the page passes
//     width, height   the picture's size in pixels
//     layers    [{ z, depth, round }, ...] indexed by layer number from 1 (0 is no block): z is
//               how far in front of the screen a layer's blocks start, depth how far they stand
//               out, in the picture's pixels. With round (a number of pixels), a block is as
//               deep as the layer only that far inside its shape, and thinner towards the edge,
//               centred on the layer, so a shape bulges like a cushion rather than standing
//               flat (a pixel-art voxeliser's trick: depth from the silhouette)
//     controls  an element to fill with the camera's controls: Turn and Tilt sliders, each with
//               its angle written beside it, and a Face on button; dragging the canvas turns and
//               tilts too, and the wheel moves the camera nearer or further
//     onChange  called when the camera moves, so a paused page can draw again
//     onPick    called with { x, y, pass } when the viewer clicks a block without dragging:
//               the picture pixel it was drawn for, and which of draw's passes it came from
//   v.draw(pass, ...)   each pass is { colour, layer, item, z, depth }, each a typed array with
//               one entry per pixel, row by row: colour and layer (Uint8Array) always; item
//               (Int32Array, -1 for none) when the page names what each pixel belongs to (a
//               tile, a sprite frame), so blocks of one item can be picked out; z and depth
//               (Float32Array, NaN for the layer's own) when a pixel's block is placed by hand.
//               Later passes add their blocks too, so a backdrop can lie whole behind the
//               pixels drawn over it
//   v.focus(item)       draws every block of other items dimmer, so the item stands out (null
//                       for none)
//   v.ok                    false where the browser has no WebGL2 (the page hides its button)
//   v.view, v.set({ yaw, pitch, dist }), Voxel.runs(pass, width, height, inner)
//   Voxel.inner(layer, width, height, cap)   each pixel's distance inside its layer's shape
// Each row's pixels of one colour and layer are joined into one block, so a picture costs a few
// thousand blocks, drawn in one call.
(function (root) {
  'use strict';
  const VIEW0 = { yaw: -22, pitch: 16, dist: 1 };

  // the blocks for a picture: x, y, width, layer and colour of each run of equal pixels in a row
  // how far each pixel is inside the shape of its layer, in steps of one pixel any way (diagonals
  // too), up to cap: 1 on the edge. Two passes of a chamfer distance.
  function inner(layer, W, H, cap) {
    const d = new Uint8Array(W * H);
    const same = (o, x, y) => x >= 0 && y >= 0 && x < W && y < H && layer[y * W + x] === layer[o];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = y * W + x; if (!layer[o]) continue;
      let m = cap;
      for (const [dx, dy] of [[-1, 0], [-1, -1], [0, -1], [1, -1]]) m = Math.min(m, same(o, x + dx, y + dy) ? d[o + dy * W + dx] + 1 : 1);
      d[o] = m;
    }
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) {
      const o = y * W + x; if (!layer[o]) continue;
      let m = d[o];
      for (const [dx, dy] of [[1, 0], [1, 1], [0, 1], [-1, 1]]) m = Math.min(m, same(o, x + dx, y + dy) ? d[o + dy * W + dx] + 1 : 1);
      d[o] = m;
    }
    return d;
  }

  // the blocks for a picture: x, y, width, layer, colour, distance inside the shape, item, z
  // and depth (NaN for the layer's own) of each run of pixels alike in all of them
  function runs(pass, W, H, inn) {
    const { colour, layer, item, z, depth } = pass, out = [];
    const same = (a, b) => a === b || (a !== a && b !== b);
    for (let y = 0; y < H; y++) {
      let x = 0;
      while (x < W) {
        const o = y * W + x, L = layer[o];
        if (!L) { x++; continue; }
        const c = colour[o], k = inn ? inn[o] : 0, it = item ? item[o] : -1;
        const zz = z ? z[o] : NaN, dd = depth ? depth[o] : NaN;
        let e = x + 1;
        for (; e < W; e++) {
          const q = y * W + e;
          if (layer[q] !== L || colour[q] !== c || (inn && inn[q] !== k) || (item && item[q] !== it)) break;
          if ((z && !same(z[q], zz)) || (depth && !same(depth[q], dd))) break;
        }
        out.push(x, y, e - x, L, c, k, it, zz, dd);
        x = e;
      }
    }
    return out;
  }

  const VS = `#version 300 es
layout(location=0) in vec3 corner;     // a corner of the unit cube
layout(location=1) in vec3 normal;
layout(location=2) in vec4 box;        // x, y, width, height of the block's front, in pixels
layout(location=3) in vec2 zd;         // z of its back and its depth
layout(location=4) in vec3 rgb;
uniform mat4 mvp;
out vec3 col;
void main() {
  vec3 p = vec3(box.x + corner.x * box.z, box.y + corner.y * box.w, zd.x + corner.z * zd.y);
  gl_Position = mvp * vec4(p.x, -p.y, p.z, 1.0);
  // the front as the game draws it; the top a little darker, the sides darker, the bottom darkest
  float s = normal.z > 0.5 ? 1.0 : normal.y < -0.5 ? 0.78 : abs(normal.x) > 0.5 ? 0.6 : normal.y > 0.5 ? 0.42 : 0.35;
  col = rgb * s;
}`;
  // the picking pass: each block's number and how far along it the pixel is, as a colour
  const VSP = VS.replace('out vec3 col;', 'flat out int id; out float along;')
    .replace(/\/\/ the front as the game draws it[^]*$/, 'id = gl_InstanceID + 1; along = corner.x;\n}');
  const FSP = `#version 300 es
precision highp float;
flat in int id; in float along; out vec4 o;
void main() { o = vec4(float(id & 255), float((id >> 8) & 255), float((id >> 16) & 255), floor(clamp(along, 0.0, 0.999) * 256.0)) / 255.0; }`;
  const FS = `#version 300 es
precision mediump float;
in vec3 col; out vec4 o;
void main() { o = vec4(col, 1.0); }`;

  // the unit cube: six faces, two triangles each, with the face's normal (picture y runs down)
  function cube() {
    const f = [
      [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]],
      [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, -1]],
      [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1], [0, -1, 0]],     // the top (y = 0 is up)
      [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0], [0, 1, 0]],
      [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0], [-1, 0, 0]],
      [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 0]],
    ];
    const v = [];
    for (const [a, b, c, d, n] of f) for (const p of [a, b, c, a, c, d]) v.push(...p, ...n);
    return new Float32Array(v);
  }

  function mul(a, b) {
    const o = new Float32Array(16);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
    return o;
  }
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const trans = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
  const rotX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); };
  const rotY = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };

  function attach(canvas, opts) {
    const W = opts.width, H = opts.height, pal = opts.palette, layers = opts.layers;
    const doc = canvas.ownerDocument, view = { ...VIEW0 };
    const api = { ok: false, view, draw, set, runs, focus, pick };
    const gl = canvas.getContext && canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: false });
    let prog, pprog, ibuf, count = 0, data = new Float32Array(0), last = null, blocks = [], focused = null, fbo = null, fsz = '';
    if (gl) {
      const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
      const link = (v, f) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; };
      prog = link(VS, FS); pprog = link(VSP, FSP);
      if (prog) {
        gl.bindVertexArray(gl.createVertexArray());
        const cb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cb); gl.bufferData(gl.ARRAY_BUFFER, cube(), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        ibuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ibuf);
        const st = 9 * 4;
        [[2, 4, 0], [3, 2, 16], [4, 3, 24]].forEach(([l, n, off]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, st, off); gl.vertexAttribDivisor(l, 1); });
        gl.enable(gl.DEPTH_TEST);
        api.ok = true;
      }
    }

    // the controls: two sliders with their angles as text, and Face on
    const inputs = {}, outs = {};
    let reset = null;
    if (opts.controls) {
      const row = opts.controls;
      const slider = (key, label, min, max, hint) => {
        const l = doc.createElement('label'); l.className = 'vox-slider';
        const name = doc.createElement('span'); name.textContent = label;
        const r = doc.createElement('input'); r.type = 'range'; r.min = min; r.max = max; r.step = 1; r.dataset.vox = key;
        r.setAttribute('aria-label', label + ': ' + hint);
        const o = doc.createElement('output'); o.className = 'vox-deg';
        l.append(name, r, o); row.append(l);
        r.addEventListener('input', () => set({ [key]: +r.value }));
        inputs[key] = r; outs[key] = o;
      };
      slider('yaw', 'Turn', -70, 70, 'swings the camera round to the left or right of the screen');
      slider('pitch', 'Tilt', -10, 70, 'raises the camera to look down on the screen');
      reset = doc.createElement('button'); reset.type = 'button'; reset.dataset.vox = 'reset';
      reset.textContent = 'Face on'; reset.title = 'Look at the screen square on, as the game shows it';
      reset.addEventListener('click', () => set({ yaw: 0, pitch: 0, dist: 1 }));
      const back = doc.createElement('button'); back.type = 'button'; back.dataset.vox = 'default';
      back.textContent = 'Angled'; back.title = 'Back to the view from above and to one side';
      back.addEventListener('click', () => set(VIEW0));
      row.append(reset, back);
    }
    let drag = null;
    if (canvas.addEventListener) {
      canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, moved: false }; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => {
        if (!drag) return;
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) drag.moved = true;
        if (drag.moved) set({ yaw: drag.yaw + (e.clientX - drag.x) * 0.3, pitch: drag.pitch + (e.clientY - drag.y) * 0.3 });
      });
      canvas.addEventListener('pointerup', e => {
        const d = drag; drag = null;
        if (d && !d.moved && opts.onPick) { const hit = pick(e.clientX, e.clientY); if (hit) opts.onPick(hit); }
      });
      canvas.addEventListener('pointercancel', () => { drag = null; });
      canvas.addEventListener('wheel', e => { e.preventDefault(); set({ dist: view.dist * Math.exp(e.deltaY * 0.001) }); }, { passive: false });
    }

    const deg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '°';
    function set(v) {
      if ('yaw' in v) view.yaw = Math.round(Math.max(-70, Math.min(70, v.yaw)));
      if ('pitch' in v) view.pitch = Math.round(Math.max(-10, Math.min(70, v.pitch)));
      if ('dist' in v) view.dist = Math.max(0.5, Math.min(2.5, v.dist));
      for (const k of ['yaw', 'pitch']) {
        if (inputs[k]) { inputs[k].value = view[k]; inputs[k].setAttribute('aria-valuetext', deg(view[k])); }
        if (outs[k]) outs[k].textContent = deg(view[k]);
      }
      if (reset) reset.disabled = view.yaw === 0 && view.pitch === 0 && view.dist === 1;
      if (last) render();
      if (opts.onChange) opts.onChange(view);
    }

    // each block's base colour, and its item, kept for focus and pick
    let base = new Float32Array(0);
    function draw(...passes) {
      last = true;
      if (!api.ok) return;
      const r = [], from = [];
      const cap = Math.max(0, ...layers.map(L => L.round || 0));
      passes.forEach((ps, pi) => {
        const inn = cap ? inner(ps.layer, W, H, cap) : null;
        const q = runs(ps, W, H, inn);
        for (let i = 0; i < q.length; i++) r.push(q[i]);
        for (let i = 0; i < q.length; i += 9) from.push(pi);
      });
      const n = r.length / 9;
      if (data.length < n * 9) { data = new Float32Array(n * 9 * 2); base = new Float32Array(n * 3 * 2); }
      blocks = new Array(n);
      for (let i = 0, j = 0, b = 0; i < r.length; i += 9, j += 9, b++) {
        const L = layers[r[i + 3] - 1], c = pal[r[i + 4]];
        data[j] = r[i]; data[j + 1] = r[i + 1]; data[j + 2] = r[i + 2]; data[j + 3] = 1;
        let z = L.z, dep = L.depth;
        if (r[i + 8] === r[i + 8]) { dep = r[i + 8]; z = r[i + 7] === r[i + 7] ? r[i + 7] : L.z + (L.depth - dep) / 2; }
        else if (L.round) {                              // a quarter circle from the edge in
          const t = Math.min(r[i + 5], L.round) / L.round, f = Math.sqrt(1 - (1 - t) * (1 - t));
          dep = Math.max(1, L.depth * f); z = L.z + (L.depth - dep) / 2;
          if (r[i + 7] === r[i + 7]) z = r[i + 7];
        } else if (r[i + 7] === r[i + 7]) z = r[i + 7];
        data[j + 4] = z; data[j + 5] = dep;
        base[b * 3] = c[0] / 255; base[b * 3 + 1] = c[1] / 255; base[b * 3 + 2] = c[2] / 255;
        blocks[b] = { x: r[i], y: r[i + 1], w: r[i + 2], item: r[i + 6], pass: from[b] };
      }
      count = n;
      colours();
    }
    // the colours into the buffer: every block as the game has it, or dimmed beside a focused item
    function colours() {
      for (let b = 0; b < count; b++) {
        const k = focused === null || blocks[b].item === focused ? 1 : 0.35;
        data[b * 9 + 6] = base[b * 3] * k; data[b * 9 + 7] = base[b * 3 + 1] * k; data[b * 9 + 8] = base[b * 3 + 2] * k;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, ibuf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 9), gl.DYNAMIC_DRAW);
      render();
    }
    function focus(item) { focused = item === undefined ? null : item; if (api.ok && last) colours(); }
    // the block under a point of the page: its number and place along it, from a picking pass
    function pick(cx, cy) {
      if (!api.ok || !pprog || !count) return null;
      const rc = canvas.getBoundingClientRect();
      const px = Math.floor((cx - rc.left) / rc.width * canvas.width), py = Math.floor((1 - (cy - rc.top) / rc.height) * canvas.height);
      if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) return null;
      const key = canvas.width + 'x' + canvas.height;
      if (fsz !== key) {
        fsz = key; fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, canvas.width, canvas.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, canvas.width, canvas.height);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      render(pprog, [0, 0, 0, 0]);
      const px4 = new Uint8Array(4); gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      render();
      const id = px4[0] | (px4[1] << 8) | (px4[2] << 16);
      if (!id || id > count) return null;
      const b = blocks[id - 1];
      return { x: b.x + Math.min(b.w - 1, Math.floor(px4[3] / 256 * b.w)), y: b.y, pass: b.pass, item: b.item };
    }
    function render(p, clear) {
      if (!api.ok) return;
      p = p || prog; clear = clear || [0.02, 0.024, 0.04, 1];
      const cw = canvas.width, ch = canvas.height;
      gl.viewport(0, 0, cw, ch);
      gl.clearColor(clear[0], clear[1], clear[2], clear[3]); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // far enough that the whole picture fills the canvas face on, through a 30° lens
      const fov = Math.PI / 6, fit = Math.max(H, W * ch / cw) / 2 / Math.tan(fov / 2);
      const d = fit * view.dist * 1.04;
      let m = trans(-W / 2, H / 2, 0);
      m = mul(rotY(view.yaw * Math.PI / 180), m);
      m = mul(rotX(view.pitch * Math.PI / 180), m);
      m = mul(trans(0, 0, -d), m);
      m = mul(persp(fov, cw / ch, d * 0.1, d * 4), m);
      gl.useProgram(p);
      gl.uniformMatrix4fv(gl.getUniformLocation(p, 'mvp'), false, m);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    }
    set(view);
    return api;
  }

  root.Voxel = { attach, runs, inner, VIEW0 };
})(typeof window !== 'undefined' ? window : globalThis);
