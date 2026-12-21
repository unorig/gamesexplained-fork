'use strict';
// Holds the How it works tab's split widget (block gr-splits in how-it-works.html) to what the code
// sets. The raster interrupts write the playfield's mode at line 72 and the bar's at 225 (irq_phase1,
// irq_bar), and the NMIs (nmi_split) the same modes at lines 82 and 242 on an NTSC frame. On NTSC,
// every one of 50 frames has rows 3 to 20 wholly in the playfield's mode (row 21's last line or two fall
// after irq_bar's write) and row 23, the power-up
// bar, wholly in the bar's. On PAL the NMIs drift, and some frames draw playfield rows in the bar's
// mode, the bug Discoveries shows. Every page's copy of gr-splits and gr-music is the same.
const path = require('path');
const { game } = require(path.resolve(__dirname, '../../../kit/scripts/port_check.js'));
const g = game(__dirname);
g.sameBlock('gr-splits'); g.sameBlock('gr-music');
const { grSplits } = g.run('how-it-works.html', 'gr-splits', 'grSplits');
let bad = 0;
const fail = t => { console.log('FAIL ' + t); bad++; };
function rows(lines, per, frame) {
  const sp = grSplits(lines, per, frame), at = [];
  let mode = sp.first, i = 0;
  for (let line = 0; line < lines; line++) { while (i < sp.fire.length && sp.fire[i][0] <= line) mode = sp.fire[i++][1]; at[line] = mode; }
  const out = [];
  for (let r = 0; r < 25; r++) { const s = new Set(); for (let y = 51 + r * 8; y < 59 + r * 8; y++) s.add(at[y]); out.push([...s].join('')); }
  return out;
}
let palWrong = 0;
for (let f = 0; f < 50; f++) {
  const n = rows(263, 65, f);
  for (let r = 3; r <= 20; r++) if (n[r] !== 'A') fail(`NTSC frame ${f}: row ${r} is ${n[r]}, should be all playfield`);
  if (n[21][0] !== 'A') fail(`NTSC frame ${f}: row 21 should start in the playfield's mode`);   // irq_bar's write lands in its last lines
  if (n[23] !== 'B') fail(`NTSC frame ${f}: row 23 is ${n[23]}, should be all bar`);
  const p = rows(312, 63, f);
  if (p.slice(3, 21).some(x => x !== 'A') || p[23] !== 'B') palWrong++;
}
if (palWrong === 0) fail('PAL: every frame came out right; the NMIs should drift');
console.log(bad ? `${bad} failure(s)` : `splits: NTSC rows 3-20 playfield and row 23 bar in all 50 frames; PAL wrong in ${palWrong} of 50`);
process.exit(bad ? 1 : 0);
