# Terminator 2 — features

Read this before annotating code. What the game is documented to do, with
verification status against the binary. Statuses: **open** (documented,
not found yet), **traced** (in the code, could not be exercised; say what
was tried), **confirmed** (in the code, consistent with the emulator),
**live** (observed directly), **differs** (the code does something else).
"Absent" is not a status.

Sources:

- The contributor's scan of the English manual (Ocean, 1991, six folded pages: story, loading, controls per level, status and scoring, gameplay per level, hints, credits), read 23 December 2026
- Zzap!64 issue 78, October 1991, pages 14 to 16, Stuart Wynne's review and the Megatape 22 demo page, archive.org `zzapp_64_issue_078_600dpi` (OCR text), read 23 December 2026
- C64-Wiki, https://c64-wiki.com/wiki/Terminator_2, read 23 December 2026
- Wikipedia, https://en.wikipedia.org/wiki/Terminator_2_(computer_game), read 23 December 2026
- The game's own screens, on the contributor's original two-sided disk

## Features

| Feature | Status | Where |
|---|---|---|
| Nine levels in film order, each loaded from disk on its own; levels 5 to 9 on side 2 | live | loader table at `$0477`; story part's level tables at `$10B9` and `$10CB` |
| A story screen before each level: a picture and typed text, "LEVEL n" first | live | story part, pictures loaded to `$8000` |
| Language choice, English or German, at the start | live | story part |
| Joystick in port 2 only; RUN/STOP pauses | open | |
| Levels 1, 5 and 9: fist fight with the T-1000; eleven moves from stick and fire (punch, block, high kick, low kick, uppercut, head butt, knee, crouch punch) | open | |
| Level 1: defeat the T-1000 so John can escape; losing ends the game | open | |
| Level 2: Harley-Davidson with John, overhead vertical scroll, the T-1000's lorry behind; hitting objects costs the T-800 energy, the lorry costs John's; water disables the controls; jumps avoid it | open | |
| Level 2: the course wraps around five times (Zzap!64) | open | |
| Level 3: sliding swap puzzle on the T-800's arm wires; fire selects a block, the stick swaps it; timed (sixty seconds, Zzap!64); 100 % gives back all energy; tune speeds up as time runs out; the hand twitches | open | |
| Level 4: Sarah Connor with a broom handle escapes the hospital's corridors and lifts; up enters a lift, down crouches, fire strikes | open | |
| Level 5: second fight, T-800 holds off the T-1000 so Sarah and John reach the lift | open | |
| Level 6: sliding puzzle of the T-800's face; timed; 100 % gives full energy | open | |
| Level 7: the T-800 shoots his way out of Cyberdyne past a SWAT team; up enters a lift, down ducks, fire shoots | open | |
| Level 8: SWAT van chase; Sarah fires at the T-1000's helicopter with a sight that sways with the van; hits disable the helicopter for a while | open | |
| Level 9: final fight; drain the T-1000's energy and force him into the molten steel | open | |
| Scoring: fight moves 100 to 1000 points; puzzles 100 x time remaining; driving 100 per obstacle avoided, 500 per jump, 200 per car avoided, 250 per helicopter hit; 5000 per level completed | open | |
| Energy carried from level to level; no extra lives or continues (Zzap!64) | open | |
| Status panel: the faces of the characters in play and their energy | live | |
| Pictures and text after the last level show the film's ending (Zzap!64) | open | |

## Beyond the documentation

Found in the code, not in the manual.

## Open questions

- Which of the screens the review counts (23 bitmaps) are on the disk: the story part loads fifteen pictures, P1 to PF.
