# Nebulus — verified technical facts

Current truth for this game. The workflow lives in `kit/skills/`; how this
understanding developed lives in `agent-history.md`. Every fact names
the routine or table it comes from. Unless marked *live*, a fact comes
from reading the code in the snapshot named in `orientation.md`
(`work/play-tower1.vsf`).

## Build

- The loader hands over with `JMP $8000` (*live*: `work/entry.vsf` stops
  on it). `$8000` is `LDA #$01`, and its operand `$8001` (`build_flag`)
  says which machine the build is for: non-zero for the C64, zero for the
  Commodore 128 code paths that write the 128's MMU at `$FF00`
  (`ram_only`, `io_on`, `start_interrupts`, `key_restart_checks`,
  `exit_to_c128`).
- Leftover assembler source text at `$CF00-$CFFF` (`source_text`), in
  `&`-hex syntax: `pz_vars equ &60`, `dbase equ &1800 ;4K current
  database`, `dsource equ &2800 ;compressed database`, `no_of_towers equ
  4`, `tower_addr equ dsource+1 ;4 * address`. The game has eight towers,
  so the text is older than the finished game.
- The disk holds the main game EORed with `$C9` on tracks 19-28
  (`media.json`).

## Memory layout

| Thing | Where |
|---|---|
| Tower map, unpacked per tower: one page per column (16), one byte per row | `$0200-$11FF` (`unpack_tower`) |
| Mirror and angle tables built at start | `$1200-$15FF` |
| Panel font parked while tower 1's enemies use its place; enemy sets 1-3 | `$1800-$1FFF` (`parked_font`, `enemy_set_1`-`3`) |
| Packed tower maps: two flag bytes a row, then a cell list per tower | `$2000-$2FFF`, `$3000-$34xx` (`tower_1_flags`, `tower_cells_lo`, `tower_1_cells`) |
| Title-tune player and its three voice streams | `$3900-$3FFF` (`tune_voice_1`-`3`) |
| Pogo's sprite frames (left-facing copies made at start at `$5280`) | `$4000-$64FF` (`pogo_frames`, `mirror_sprites`) |
| Snowball frames, enemy frames | `$6580-$6FFF` (`snowball_frames`, `enemy_set_0`, `enemy_frames`) |
| Two screens drawn alternately, brick characters built at start | `$7000`, `$7400`, `$7800-$7FFF` (`build_tower_charset`) |
| Main program | `$8000-$C6C0` |
| Tower drawing tables, shading strips, unread table | `$C800-$CFFF` |
| Bonus-stage characters (under the I/O chips), bonus sprites, title logo | `$D000-$D7FF`, `$E000-$EDFF`, `$EE00` |
| Sound-effect driver and 42 effect records | `$F000-$F54F`, `$F800-$FD3F` (`sfx_00`-`sfx_29`) |

## Timing

- Everything runs from the raster interrupt chain, once a frame (PAL, 50
  frames a second). `frame_count` (`$1707`) steps in `irq_bottom`, and
  `wait_frame` waits for it to change.
- The clock counts down one tenth every 5 frames (a tenth of a second on
  PAL). It starts at 100.0 on the first tower and 20 more on each tower
  after: 100, 120, 140, 160, 180, 200, 220 and 240 (`tower_times`).
  *Live*: the start values were seen on all eight towers.
- A lift waits 125 frames at the top before it returns (`lift_start`).
- A rolling ball hit by a snowball is stunned for 75 frames (`move_snowball`).

## Controls

- Joystick in port 2 (`read_joystick`). Left and right walk round the
  tower; fire with a direction jumps; fire alone throws a snowball; up at
  a doorway goes in; up or down on a lift rides it (`pogo_walk`).
- Title: F1 one player, F3 two players, F5 sound on, F7 sound off, fire
  starts (`title_screen`). *Live*.
- In play: P pauses and fire carries on; RUN/STOP goes back to the title
  (`key_restart_checks`).
- Cheat: hold left-arrow, J and up-arrow together to set `cheat_flag`:
  no lives are lost (`lose_life`), and keys 1-8 restart the game on that
  tower. SPACE turns it off (`key_restart_checks`).

## Graphics

- The tower is drawn into character cells each frame by `draw_tower`: 16
  slices across, each taking a map column, with plotters chosen by the
  cell's kind and the slice's position (`platform_plotters`,
  `step_plotters`, `block_plotters`, `door_plotters`). The bricks are a
  built character set of 256 patterns (`build_tower_charset`); the
  shading at the tower's edges comes from `shading_strips`.
- Pogo and the enemies are sprites. Enemies in front of a ledge are
  masked row by row against the platforms (`mask_enemy`,
  `copy_masked_rows`) so they appear to go behind the tower.
- The sky's stars turn with the tower (`draw_stars`); the sea is a dither
  ramp of characters (`sea_ramp`, `draw_sea`).
- Each tower has a colour of its own in `tower_colours`: blue, red,
  purple, orange, light green, cyan, yellow and white. It colours the
  tower's bar and name on the GAME ON screen (*live*). The bricks take
  their three colours from `tower_palette`, three bytes a tower.

## Mechanics

- Map cell, one byte: bit 7 solid. For a solid cell bits 0-1 give the
  kind: 0 a block, 1 a ledge, 2 a block that can be shot away, 3 a
  doorway or tunnel (bit 6 marks the exit at the top). On a ledge, bits
  4-5 add: `$10` a step that vanishes, `$20` and `$30` slippery ledges
  that slide one way or the other. Bits 2-3 mark lifts: `$85` a lift at
  the bottom, `$89` at the top, `$8D` moving; a non-solid `$08` marks
  where a lift stops. A non-solid cell with bits 4-6 set is an enemy's
  starting place (`unpack_tower`, `hit_test`, `spawn_enemies`,
  `move_lifts`).
- Enemy starting marks: `$10` a ball that rolls round the tower; `$20`
  and `$30` the tower's own hopping creature, starting one way or the
  other; `$40` and `$50` a creature that moves up and down, slow or fast;
  `$60` and `$70` one that moves round the tower, slow or fast
  (`spawn_enemies`). Past the last mark, a flying eye crosses the screen
  at Pogo's height from alternate sides (`send_flying_eye`).
- A snowball destroys most enemies (100 points, 5 extras), stuns a rolling
  ball, and bounces off the up-and-down and round-the-tower kinds; it
  removes a breakable block (50 points, 2 extras) (`move_snowball`,
  `hit_test_snowball`).
- Climbing scores 10 points for each new step of height
  (`scroll_tower_to_target`).
- Technique starts at 100 and loses 2 each time Pogo is knocked down
  (`reset_bonus_counters`, `pogo_knocked`). Extras of 600 or more drop
  back to 500 (`add_extras`).
- At the top: time left, technique and extras each score 10 points a unit
  (`count_bonus`). *Live*.
- Every tower is followed by the submarine stage (`tower_complete` sets
  bit 7 of `bonus_turn_flag`). A fish caught scores 25, 50, 75 or 100 by
  how fast it bobs (`sub_catches_fish`). *Live*: the stage seen.
- Extra life: when the thousands digit passes 5 or 0 (every 5,000 points),
  up to 8 lives (`add_score`).
- **Bug**: `add_score` indexes the lives with the score's offset (4 for
  player two), so player two's extra life is added to `$56`, player one's
  ten-thousands byte, and that byte is then capped at 8. *Live*: run in
  VICE with player two on 4,990 and player one on 120,000, adding 10
  points left player two's lives at 3 and player one on 80,000.
- Completing the eighth tower shows CONGRATULATIONS, the player, YOU HAVE
  COMPLETED YOUR MISSION, for 100 frames, then the high-score check
  (`show_congratulations`). It depends only on the tower just finished
  being the eighth (`tower_complete`).

## Data tables

- Tower heights in rows: 47, 71, 49, 66, 96, 64, 80 and 96 (`tower_rows`).
- Tower names (`tower_names`): TOWER OF EYES, REALM OF ROBOTS, TRAP OF
  TRICKS, SLIPPERY SLIDE, BROKEN PATH, SWIMMERS DELIGHT, NASTY ONE, EDGE
  OF DOOM.
- Enemy frame sets swap into `$6A00` by tower number and 3
  (`swap_enemy_set`): glaring eye (towers 1 and 5), rolling eye (2 and 6),
  bouncing pair of balls (3 and 7), spinning cross (4 and 8).
- High scores as loaded: 42,640, 5,000, 3,000 and 1,000, every row JMP
  (`high_scores`).

## Strings

All in `game_messages` (`$84BF-$86BD`), each starting with its colour:
`>> GAME ON <<`, `PLAYER ONE`, `PLAYER TWO`, `ENTERING THE`, the eight
tower names, `CATCH SOME FISH`, `FOR BONUSES`, `>> GAME OVER <<`, `NO
LIVES LEFT`, `TOWER COMPLETED`, `BONUS POINTS`, `TIME LEFT 10*999`,
`TECHNIQUE 10*999`, `EXTRAS 10*999`, `CONGRATULATIONS`, `YOU HAVE`,
`COMPLETED`, `YOUR MISSION`, `WRITTEN BY`, `JOHN M PHILLIPS`, `@1987
HEWSON` (the @ prints as ©), `ONE PLAYER`, `TWO PLAYERS`, `SOUND ON`,
`SOUND OFF`, `TIME LIMIT UP`, `HIGH SCORERS`, `PLEASE ENTER`, `YOUR
INITIALS`. The loader adds `SYSTEM :`, `PAL`, `NTSC` and `LOADING NEBULUS`.

## Sound

- One tune, the title tune: three voice streams at `$3A36`, `$3BED` and
  `$3F4E` (the third is drums), played by `$3900` through the effects
  driver (`sfx_play_on`). Voice 2 uses instrument effect `$22`.
- 42 sound effects, 32-byte records at `$F800` (`sfx_00`-`sfx_29`), run
  by the driver at `$F000` on the three SID voices (`pick_voice`,
  `update_channels`). Known numbers: `$01` flying eye, `$04` torpedo,
  `$05` fish caught, `$06` footstep, `$07` and `$09` arrival, `$12` block
  shot, `$13` vanishing step, `$15` and `$16` submarine scene, `$19` lift
  returns, `$1E`-`$20` messages, `$27` bonus tick, `$28` the top-door
  fanfare.

## Hardware register census

| Register | What the game does with it | Routine |
|---|---|---|
| `$01` | ROMs out (`$76`), I/O in and out | `cold_start`, `ram_only`, `io_on` |
| `$D000-$D010` | sprite positions; reads back for hit boxes in the bonus stage | `place_pogo`, `place_enemy`, `bullet_hits_fish` |
| `$D011`, `$D012`, `$D019`, `$D01A` | raster interrupt chain, screen on and off | `irq_*`, `bonus_video_setup` |
| `$D015`, `$D017`, `$D01B`-`$D01D` | sprite enable, expand, priority, multicolour | `init_sprites`, `show_game_on` |
| `$D016` | fine scroll per band in the bonus stage, multicolour text | `irq_top`, `irq_bonus_*` |
| `$D018` | screen and character set per band | `irq_top`, `irq_text`, `irq_play_top` |
| `$D020`-`$D023` | border black; background and character colours per band | `reset_video`, `irq_top`, `irq_tower_colours` |
| `$D025`-`$D02E` | sprite colours | `init_sprites`, `place_enemy` |
| `$D400-$D414` | all three voices: pitch, pulse, waveform, envelope | sound driver `$F000` |
| `$D415`, `$D417`, `$D418` | filter cut-off low byte, resonance, volume | `sfx_init` |
| `$DC00-$DC03` | keyboard and joystick | `read_joystick`, `key_pressed`, `init_machine` |
| `$DC0D`, `$DC0E`, `$DD0D` | timers stopped, CIA interrupts off | `start_interrupts` |
| `$DD00` | VIC-II bank 1 (`$4000-$7FFF`) | `start_interrupts` |

Never touched: `$D416` (filter cut-off high byte), `$D024`, `$D01E` and
`$D01F` (the collision registers: every collision is worked out in
software).

## The listing's error rate

## Live tests

- All eight towers started from the title by poking `start_tower`
  (`$8016`): names, clock starts and colours as above.
- The bonus stage, reached by setting bit 7 of `$1704` at `$805E`.
- The TOWER COMPLETED bonus count, reached by poking `tower_end_state`.
- The two-player extra-life bug, by running `add_score` from a few
  bytes of code at `$CF00` on the play snapshot.
- The title's F1/F3/F5/F7 options.
