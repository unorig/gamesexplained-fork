// The skaters of the race, the Jam, the joust and the town as lists of sprite parts for SOD.sprites, read the way
// each part's code reads them from its memory (SOD.load(part).ram). board: the skater's board colour, the byte the
// event manager keeps at $FE02. Needs sod-page.js.
const SODFIG = (function () {
  const sg = v => v > 127 ? v - 256 : v;
  const block = (M, p) => M.subarray(0x4000 + 64 * p, 0x4000 + 64 * p + 63);

  // Downhill Race, riding (place_skater_sprites $0DC3). Direction index d 0-15; crouched adds 16 to the offset
  // index and takes the second bank of each pair at $393F for body 0, body 2 and the shadow.
  function raceRide(M, d, crouch, board) {
    const i = d + (crouch ? 16 : 0), k = crouch ? 1 : 0, mc1 = 0x0F, mc2 = 0;
    return [
      { z: 0, b: block(M, M[0x393F + k] + d), x: M[0x382B + i], y: M[0x388B + i], mc: false, c: 8 },
      { z: 1, b: block(M, M[0x3941] + d), x: M[0x384B + i], y: M[0x388B + i], mc: true, c: 1, mc1, mc2 },
      { z: 2, b: block(M, M[0x3943 + k] + d), x: M[0x386B + i], y: M[0x38BB + i], mc: true, c: 6, mc1, mc2 },
      { z: 3, b: block(M, M[0x3945] + d), x: M[0x389B + i], y: M[0x38DB + i], mc: false, c: board },
      { z: 4, b: block(M, M[0x3947 + k] + d), x: M[0x389B + i], y: M[0x38BB + i], mc: false, c: 0 }];
  }
  // Downhill Race, actions and falls 1-$0E (build_pose_sprites $2760, read_pose_entry $27D9, place_action_board
  // $2AA2). Pose n of an action is four six-byte entries at its directory ($3E57) + 24n under the I/O area: the
  // shape's offset from $D568, its length - 1, x, y, colour. Entries 1 and 2 are multicolour. Action 3 is action
  // 2's directory drawn mirrored. Actions 7-$0E add the frame's y offset ($3D75) and the riding board.
  const RACE_ACTIONS = [
    [1, 'Falling forwards'], [2, 'Falling sideways'], [3, 'Falling sideways, mirrored'], [4, 'Crashing into an obstacle'],
    [5, 'Crashing, riding backwards'], [6, 'Splashing into water'], [7, 'Waiting at the start'], [8, 'Waiting, the other idle'],
    [9, 'Pushing off'], [10, 'Slowing after the finish'], [11, 'Slowing, the other way'], [12, 'Final pose, winning'],
    [13, 'Final pose, ordinary'], [14, 'Final pose, three falls or more']];
  function raceFrames(M, a) { return M[0x3D66 + a] + 1; }
  function racePose(M, a, n, frame, board) {
    const dir = M[0x3E57 + 2 * a] | M[0x3E58 + 2 * a] << 8, base = dir + 24 * n, flip = a === 3, out = [];
    const dy = a >= 7 ? sg(M[0x3D75 + M[0x3DEC + a] + frame]) : 0, mc1 = 0x0F, mc2 = 0;
    for (let k = 0; k < 4; k++) {
      const e = base + 6 * k, off = M[e] | M[e + 1] << 8, len = M[e + 2], x = sg(M[e + 3]);
      out.push({ z: k < 3 ? k : 4, b: M.subarray(0xD568 + off, 0xD568 + off + len + 1), x: flip ? -x : x, y: sg(M[e + 4]) + dy,
        mc: k === 1 || k === 2, c: M[e + 5] & 15, mc1, mc2, flip });
    }
    if (a >= 7) {
      let bx, by, p = M[0x3945] + 6;
      if (a === 7) { bx = sg(M[0x3E75 + frame]); by = sg(M[0x3E77 + frame]) + dy; }
      else if (a <= 9) { bx = sg(M[0x3E76]); by = sg(M[0x3E78]) + dy; }
      else { bx = sg(M[0x3E79]); by = sg(M[0x3E7A]); p = M[0x3945]; }
      out.push({ z: 3, b: block(M, p), x: bx, y: by, mc: false, c: board });
    }
    return out;
  }
  function raceAction(M, a, frame, board) { return racePose(M, a, M[0x3CC6 + M[0x3D57 + a] + frame], frame, board); }

  // Downhill Jam (player_pose $1068, build_sprite_shapes $121D, unpack_shape $135C). A pose record is six bytes
  // in a bank under the I/O area: the shape's offset from $BA1A, its length - 1, x, y. Body, legs and board each
  // name a record; all three are multicolour. Player 0's colours: body 7, legs 2, board $38C7.
  function jamRecord(M, bank, f) {
    const r = bank + 6 * f, off = M[r] | M[r + 1] << 8;
    return { b: M.subarray(0xBA1A + off, 0xBA1A + off + M[r + 2] + 1), x: sg(M[r + 3]), y: sg(M[r + 4]) };
  }
  function jamParts(M, bank, body, legs, board, dy) {
    const mc1 = 8, mc2 = 0, cols = [M[0x38C5], M[0x38C9], M[0x38C7]];
    return [body, legs, board].map((f, k) => { const r = jamRecord(M, bank, f);
      return { z: k, b: r.b, x: r.x, y: r.y + (k < 2 ? dy : 0), mc: true, c: cols[k], mc1, mc2 }; });
  }
  function jamRide(M, d, duck) {
    return duck ? jamParts(M, 0xD940, d, 0x30 + d, 0x40 + d, 4) : jamParts(M, 0xD940, d, 0x10 + d, 0x20 + d, 0);
  }
  // Animations 1-$16 (animate_sequence $139F): first frame $38EB, length $3902, the offset $3919 added to the body
  // and legs, frames from $395D (body), $3A23 (legs), $3AE9 (board). The attacks run on the riding bank $D940;
  // the falls and the start (states 4, 9 and 5) on the standing bank $DC40.
  const JAM_ANIMS = [
    [1, 'Attack 1'], [2, 'Attack 2'], [3, 'Attack 3'], [4, 'Attack 4'], [5, 'Attack 5'], [6, 'Attack 6'],
    [7, 'Attack 7'], [8, 'Attack 8'], [9, 'Attack 9'], [10, 'Attack 10'], [11, 'Attack 11'], [12, 'Attack 12'],
    [13, 'Fall 1'], [14, 'Fall 2'], [15, 'Fall 3'], [16, 'Fall 4'], [17, 'Fall 5'], [18, 'Fall 6'],
    [19, 'Start, standing'], [20, 'Start, getting ready'], [21, 'Wall fall 1'], [22, 'Wall fall 2']];
  function jamFrames(M, n) { return M[0x3902 + n]; }
  function jamAnim(M, n, step) {
    const f = M[0x38EB + n] + step, bank = n <= 12 ? 0xD940 : 0xDC40;
    return jamParts(M, bank, M[0x395D + f], M[0x3A23 + f], M[0x3AE9 + f], M[0x3919 + n]);
  }

  // Pool Joust (point_at_frame $0980, place_sprite_part $0D10, get_part_source $15F6). Descriptor n is 24 bytes at
  // $8000 + 24n: four parts of six bytes, sprites 0-3 of the skater. Bytes 0-1: the offset of a trimmed shape from
  // $8BA0, or, with bit 7 of byte 1 set, a ready-made sprite (block $C0 + byte 0); byte 2 the shape's last byte;
  // byte 3 x, byte 4 y; byte 5 bit 5 X-expanded, bit 4 Y-expanded. Drawn as stored (sprite_part_plain, chosen when
  // the facing byte has bit 7 set), where X = base + byte 3; the mirrored set goes at base - byte 3. All multicolour; the first skater's colours are at $2EB3.
  function joustPose(M, n) {
    const out = [], d = 0x8000 + 24 * n, mc1 = 0x0A, mc2 = 0;
    for (let k = 0; k < 4; k++) {
      const p = d + 6 * k, f = M[p + 5], xe = !!(f & 0x20), ye = !!(f & 0x10);
      const b = M[p + 1] & 0x80 ? block(M, 0xC0 + M[p]) : M.subarray(0x8BA0 + (M[p] | M[p + 1] << 8), 0x8BA0 + (M[p] | M[p + 1] << 8) + M[p + 2] + 1);
      out.push({ z: k, b, x: sg(M[p + 3]), y: sg(M[p + 4]), mc: true, c: M[0x2EB3 + k], mc1, mc2, xe, ye });
    }
    return out;
  }
  // [name, pose table, steps, frames a step]: the handlers' step times (state00_on_deck $0E61, state06_lip_trick
  // $1111, state0C_lip_turn $11BB, state0E_slide_turn $121A, state0A_knocked_off $0FF3: the flight steps every 4-8
  // frames at random, 6 here; state12_climb_out $1263, state14_waiting $1295, state10_fidget $0EF9).
  const JOUST_SEQS = [
    ['Dropping in', 0x2A7D, 8, 6], ['Dropping in with the pole', 0x2A85, 8, 6], ['Lip trick', 0x2A53, 5, 3], ['Lip turn', 0x2A5D, 8, 3],
    ['Slide turn', 0x2A8D, 9, 2], ['Knocked off, flying', 0x2A96, 4, 6], ['Tumble 1', 0x2A9A, 7, 10], ['Tumble 2', 0x2AA1, 7, 10],
    ['Tumble 3', 0x2AA8, 7, 10], ['Climbing out', 0x2AB5, 4, 6], ['Waiting on the deck', 0x2ABD, 12, 4], ['Fidget', 0x2ACA, 19, 8]];

  // The town skater (build_town_skater $13C0, build_sprite_parts): five sprites from records of six bytes at
  // $8C00 + 6 * frame (shape offset from $8DE0, length - 1, x, y); frames $00/$10 + d for the body, $20/$30/$40 + d
  // for legs, board and shadow. Colours from $2503 for sprites 0, 1, 2 and 4, the board the skater's colour (board, the event manager's byte $FE02); sprites 1 and 2 are multicolour ($269C), $D025 $0B, $D026 0.
  function townSkater(M, d, board) {
    const out = [];
    for (let k = 0; k < 5; k++) {
      const r = 0x8C00 + 6 * (0x10 * k + d), off = M[r] | M[r + 1] << 8;
      out.push({ z: k, b: M.subarray(0x8DE0 + off, 0x8DE0 + off + M[r + 2] + 1), x: sg(M[r + 3]), y: sg(M[r + 4]),
        mc: !!(M[0x269C] & (1 << k)), c: [M[0x2503], M[0x2504], M[0x2505], board, M[0x2506]][k], mc1: 0x0B, mc2: 0 });
    }
    return out;
  }
  return { raceRide, RACE_ACTIONS, raceFrames, raceAction, racePose, jamRide, JAM_ANIMS, jamFrames, jamAnim,
    joustPose, JOUST_SEQS, townSkater };
})();
