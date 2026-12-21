// Doctor Who and the Mines of Terror's sound effects, ported to JavaScript for the site's SID player
// (../../lib/sid.js). The game keeps 24 effects in tables of 24 bytes, one byte an effect, at $C677-$C7C6, starts
// one on voice 3 with sound_start_now ($C7CB) and updates it with sound_update ($C818), which the main
// loop calls every frame and which works on even frames only. An effect ends, or starts again when its
// table says so (sfx_repeat), once its time runs out or the third voice's envelope ($D41C) reads 0
// after three updates; the player gives the envelope back through readback(). createDriver refers to
// nothing outside itself: the player runs its source text in an AudioWorklet.
// Checked against the game's own code run in kit/cpu/cpu6502.js (test_sfx.js).
const DWSFX = {
  createDriver: function (data) {
    // data.tables: the bytes of $C677-$C7C6; data.ids: the effect number each button starts
    // each table's offset from $C677; the 24 bytes after sfx_freq_hi ($C6A7) are all 0 and nothing reads them
    const T = (table, y) => data.tables[table + y];
    const FLO = 0x00, FHI = 0x18, LIMIT = 0x48, SWLO = 0x60, SWHI = 0x78, PWLO = 0x90, PWHI = 0xA8, WAVE = 0xC0, AD = 0xD8, SR = 0xF0, LENLO = 0x108, LENHI = 0x120, REPEAT = 0x138;
    const FRAMES = 250;                                        // the longest a button plays, 5 seconds
    const sid = new Uint8Array(25), writes = [];
    let cur = 0xFF, delay = 0, tlo = 0, thi = 0, flo = 0, fhi = 0, env = 0, frame = 0, odd = false;
    const w = (r, v) => { sid[r] = v; writes.push(r, v); };
    function start(y) {                                        // sound_start_now, $C7CB
      cur = y; w(18, 0); w(24, 0x0F);
      w(16, T(PWLO, y)); w(17, T(PWHI, y)); w(19, T(AD, y)); w(20, T(SR, y));
      flo = T(FLO, y); w(14, flo); fhi = T(FHI, y); w(15, fhi);
      w(18, T(WAVE, y)); tlo = T(LENLO, y); thi = T(LENHI, y); delay = 3;
    }
    function end(y) { if (T(REPEAT, y)) start(y); else cur = 0xFF; }
    function update() {                                        // sound_update, $C818, on an even frame
      const y = cur;
      if (y & 0x80) return;
      if (delay) delay--;
      else if (!env) return end(y);
      tlo = (tlo - 1) & 0xFF; if (tlo === 0xFF) thi = (thi - 1) & 0xFF;
      if (!tlo && !thi) { w(18, 0); return end(y); }
      const lo = flo + T(SWLO, y); flo = lo & 0xFF; w(14, flo);
      fhi = (fhi + T(SWHI, y) + (lo >> 8)) & 0xFF; w(15, fhi);
      const down = T(SWHI, y) & 0x80;
      if (down ? fhi < T(LIMIT, y) : fhi >= T(LIMIT, y)) { flo = T(FLO, y); fhi = T(FHI, y); }
    }
    return {
      sid, writes,
      init(i) { writes.length = 0; frame = 0; odd = false; env = 0; start(data.ids[i]); },
      stop() { cur = 0xFF; w(18, 0x0C); },                     // sound_stop, $C88E
      readback(env3) { env = env3; },
      play() {
        writes.length = 0;
        if (cur & 0x80) return;
        if (!odd) update();
        odd = !odd;
        if (++frame >= FRAMES && !(cur & 0x80)) { cur = 0xFF; w(18, 0x0C); }
      },
      playing() { return !(cur & 0x80); },
    };
  },
};
if (typeof module === 'object' && module.exports) module.exports = DWSFX;
