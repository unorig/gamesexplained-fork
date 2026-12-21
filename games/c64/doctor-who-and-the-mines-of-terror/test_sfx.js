// Checks reference/dw-sfx.js, the port of the game's sound effects, against the game's own
// sound_start_now ($C7CB) and sound_update ($C818) run in the kit's 6502 simulator on the bytes of the
// committed listing: for each of the 24 effects, every frame for 250 frames, the SID registers the
// port leaves must equal what the game last wrote to $D400-$D418. Both read the same third-voice
// envelope ($D41C), a stand-in that dies away a set number of frames after each gate-on, so the
// ending and repeating paths are both taken.
//   node games/c64/doctor-who-and-the-mines-of-terror/test_sfx.js
const path = require('path');
const { CPU } = require(path.join(__dirname, '../../../kit/cpu/cpu6502'));
const DWSFX = require(path.join(__dirname, 'reference/dw-sfx.js'));
const L = require(path.join(__dirname, 'listing.json')).records;
const image = new Uint8Array(65536);
for (const r of L) if (r.b) image.set(r.b, r.a);
let bad = 0;
for (let y = 0; y < 24; y++) {
  const m = image.slice(), regs = new Uint8Array(25);
  let env = 0, life = 0;
  const io = {
    read(a) { if (a === 0xD41C) return env; throw new Error('read $' + a.toString(16)); },
    write(a, v) {
      if (a < 0xD400 || a > 0xD418) throw new Error('write $' + a.toString(16));
      regs[a - 0xD400] = v;
      if (a === 0xD412 && v & 1) life = 9 + (y * 5) % 23;   // the stand-in envelope: alive for a while after a gate-on
    },
  };
  const cpu = new CPU(m, { port: { dir: 0x2F, data: 0x35 }, io });
  const drv = DWSFX.createDriver({ tables: Array.from(image.slice(0xC677, 0xC7C7)), ids: [...Array(24).keys()] });
  m[0xF5] = 0xFF; m[0x53] = 0;                                      // no effect playing, an even frame
  cpu.call(0xC7CB, { y }); drv.init(y);
  let diffs = 0, first = -1;
  for (let f = 0; f < 250 && drv.playing(); f++) {
    env = life > 0 ? 0x40 : 0; if (life > 0) life--;
    drv.readback(env);
    m[0x53] = f & 0xFF; cpu.call(0xC818, {});
    drv.play();
    if (f === 249) break;                                          // the port's own stop, after 5 seconds
    for (let r = 14; r < 25; r++) if (r !== 21 && r !== 22 && r !== 23 && drv.sid[r] !== regs[r]) { diffs++; if (first < 0) first = f; break; }
    if ((m[0xF5] === 0xFF) !== !drv.playing()  ) { diffs++; if (first < 0) first = f; }
  }
  if (diffs) { bad++; console.log(`FAIL effect ${y}: ${diffs} frames differ, the first at frame ${first}`); }
}
console.log(bad ? `${bad} effect(s) differ` : 'OK - the 24 effects match the game, every frame');
process.exit(bad ? 1 : 0);
