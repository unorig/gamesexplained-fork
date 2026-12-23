# Nebulus — features

Read this before annotating code. What the game is documented to do, with
verification status against the binary. Statuses: **open** (documented,
not found yet), **traced** (in the code, could not be exercised; say what
was tried), **confirmed** (in the code, consistent with the emulator),
**live** (observed directly), **differs** (the code does something else).
"Absent" is not a status.

Sources:

- The contributor's scan of the Tower Toppler manual (U.S. Gold/Epyx, 1988), read 23 December 2026
- C64-Wiki, "Nebulus", https://www.c64-wiki.com/wiki/Nebulus, read 23 December 2026
- Zzap!64 issue 32 (December 1987), pages 156-157, read 23 December 2026

## Features

| Feature | Status | Where |
|---|---|---|
| Eight towers, each to be climbed against the clock | live | `unpack_tower`, `tower_times`; all eight seen (`reference/tower-1.png` to `tower-8.png`) |
| Tower names: Tower of Eyes, Realm of Robots, Trap of Tricks, Slippery Slide, Broken Path, Swimmers Delight, Nasty One, Edge of Doom | live | `tower_names`, GAME ON screen |
| The tower turns round as Pogo walks; doorways and tunnels take him to the far side | live | `pogo_doorway`, `door_frames` |
| Lifts carry Pogo up or down and return after a wait | confirmed | `pogo_lift`, `lift_start`, `move_lifts` (125 frames) |
| Vanishing steps disappear once stood on | confirmed | `vanish_step` |
| Slippery ledges slide Pogo along | confirmed | `slide_under_pogo`, `slide_on_ice` |
| Snowballs: fire shoots; flashing blocks can be shot away for 50 points | confirmed | `launch_snowball`, `hit_test_snowball` |
| Enemies: bouncing balls, the tower's own creature, things that go up and down or along, and a flying eye that crosses the screen | live | `spawn_enemies`, `move_enemies`, `send_flying_eye` |
| 100 points for each enemy destroyed | confirmed | `move_snowball` (add_score at `$96E4`) |
| Extra life every 5,000 points | confirmed | `add_score` (every 5,000 and 10,000 crossing, up to 8 lives) |
| Falling into the sea or running out of time costs a life | confirmed | `start_drown`, `show_time_up`, `lose_life` |
| Bonus at the top: time left, technique and extras, ten points each | live | `count_bonus`, seen after ending a tower by poking `tower_end_state` |
| Submarine bonus stage between towers: catch fish for 25, 50 or 75 points | live / differs | `bonus_frame`, `sub_catches_fish`: a fish is 25, 50, 75 or 100 points by how fast it bobs |
| One or two players, taking turns | confirmed | `next_player`, `title_screen` (F1, F3) |
| Sound on or off | live | `title_screen` (F5, F7) |
| Pause | confirmed | `key_restart_checks` (P pauses, fire resumes) |
| High-score table with initials | traced | `check_high_score`, `find_score_row`; the entry screen was not reached live |
| The ending after the eighth tower | traced | `tower_complete`, `show_congratulations`: CONGRATULATIONS, the player, YOU HAVE COMPLETED YOUR MISSION; forcing the end by poking `tower_end_state` broke the topple, so the screen was not seen cleanly |
| Cheat: left-arrow, J and up-arrow together give endless lives and tower select | confirmed | `key_restart_checks`, `cheat_flag`, `lose_life` |
| Two-player bug: player two's extra lives go to player one's score | confirmed | `add_score`; run in VICE with player two at 4,990 points: player one's score gained a ten-thousand and was capped |

## Beyond the documentation

- The game was written to run on the Commodore 128 as well: `build_flag`
  (`$8001`) selects code that writes the 128's MMU and an exit to the
  128's own reset with left SHIFT (`exit_to_c128`).
- Leftover assembly source text sits at `$CF00` (`source_text`), in
  `&`-hex syntax, naming a 4K "current database" at `$1800` and a
  "compressed database" at `$2800`.
- A 1 KB table at `$CA00` (`unread_table`) is read by nothing.
- The high-score table ships with every row in the author's initials, JMP.
- Completing the eighth tower ends the game whichever towers came before:
  `tower_complete` checks only that the tower just finished was the last,
  so a player who uses the cheat to start on Edge of Doom can finish the
  game with one tower.
- The extras bonus is capped: at 600 or more it drops back to 500 (`add_extras`).

## Open questions

- What the ending screen looks like in play: it was traced, not seen.
- The high-score entry screen was not reached live.
