# Rastan — features

Read this before annotating code. What the game is documented to do, with
verification status against the binary. Statuses: **open** (documented,
not found yet), **traced** (in the code, could not be exercised; say what
was tried), **confirmed** (in the code, consistent with the emulator),
**live** (observed directly), **differs** (the code does something else).
"Absent" is not a status.

Sources:

- Imagine's UK manual (one folded sheet), the contributor's scan, read 23 December 2026 (`reference/manual-imagine.jpg`)
- Taito America's US manual (four pages), the contributor's scan, read 23 December 2026
- ZZAP! 64 issue 35 (March 1988), review, 42 %: https://archive.org/details/zzapp_64_issue_035_600dpi, read 23 December 2026
- ZZAP! 64 issue 41 (September 1988), Rastan map and a type-in cheat for the tape: https://archive.org/details/zzapp_64_issue_041_600dpi, read 23 December 2026
- ZZAP! 64 issue 66 (October 1990), Hit Squad re-release review, 51 %: https://archive.org/details/zzapp_64_issue_066_600dpi, read 23 December 2026
- Games That Weren't, "Rastan v1" (an earlier, unreleased C64 build): https://www.gamesthatwerent.com/gtw64/rastan-v1, read 23 December 2026
- MobyGames, C64 release information: https://www.mobygames.com/game/c64/rastan/release-info, read 23 December 2026
- Wikipedia, "Rastan (video game)": https://en.wikipedia.org/wiki/Rastan_Saga, read 23 December 2026 (the arcade game)
- The game's own credits screen (`reference/title-credits.png`)

## Features

| Feature | Status | Where |
|---|---|---|
| Joystick in port 2 | open | |
| On the ground: up jumps, diagonals jump left or right, left/right walk, down and down-diagonals crouch | open | |
| Fire swings the current weapon in the facing direction; fire with up is a high jump | open | |
| Jumping or falling: up with fire thrusts the sword up, down with fire points it down; left/right turn | open | |
| On a rope: up-diagonals jump off, left/right turn or move on the rope, down descends | open | |
| Space bar on the title page chooses music or sound effects | open | |
| Space bar pauses during play (US manual only) | open | |
| Six levels, loaded separately, each with a guardian at the end | open | |
| Pick-ups: shield (less damage), mantle (half damage from energy loss), armour (no damage for a while), medicine (energy back), poison (energy lost), ram's head (all energy back), jewels (bonus points), ring (faster weapon), necklace (double points), rod (mystery: fire-bolts from the sword, ZZAP! 66) | open | |
| Weapons: sword, plus mace and axe found on the way (ZZAP! 35) | open | |
| Energy gauge and a beating heart that beats faster as energy falls | open | |
| Status icons for abilities gained | open | |
| Lava and water kill outright | open | |
| Ropes over lava; "the rope swings further every fifth time" (ZZAP! 66, quoting issue 41's tips) | open | |
| Continue: after losing all lives, start again from that level, offered three times | open | |
| Bonus lives at 30,000 points and every 70,000 after | open | |
| Enemies: winged man, chimera, bats, fish, snake, gigas, many-armed bug, serpent lady, wizards, skeleton; special enemies worth 10,000 to 50,000 | open | |
| Hall of Fame: name entered with the joystick (US manual) | open | |
| Loading picture, then a credits page, and a title page | live | `reference/title-credits.png` |

## Beyond the documentation

Found in the code, not in the manual.

## Open questions

- The disk holds no level-1 files (no OL11, OL12, BLK1, SPR1, CHS1), though the level loader builds those names. What does "restart the whole game" after the last continue do when level 1 is no longer in memory?
