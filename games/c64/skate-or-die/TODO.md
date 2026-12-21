# Skate or Die! - TODO

The tier is Gold: all nine parts, the loader, the title, the resident
loader and event manager, the shop and town and the five events, are at
100 % coverage with facts and pages. What is missing for the next tier:

## For Platinum

- A Play tab: every routine ported to JavaScript and run in lockstep
  with the game's own code (`kit/skills/core/70-minisite/play.md`).

## Open questions

- Competition play end to end (sign-in, NEXT SKATER, the points, the
  records screen) was read from the code and simulated, not played live.
- Whether the high-score save works on this disk pair was not tested.
- Downhill Jam: ride the covered passage under the roof at rows 157-171
  (`parts/jam/facts.md`, "The secret path") live, to confirm it.
- Downhill Race: whether five water jumps without a fall are possible.
- High Jump: whether sprite 7 is meant as a shadow; what the scale value
  `$51`/`$52` does on screen.
- Boot: how the protected track 2 was mastered (only the check is known).
- High Jump: whether pressing fire a little before the top of a pass gains
  the half-foot bonus.
- The reception has one review. Zzap!64's full review (issue 33), and the
  C64 reviews in CCI, C&VG, ACE, and Commodore User, wait on sources this
  session could not read.

## Loading picture and tune

- The Electronic Arts cassette shows the same title picture the disk does
  (the Loading tab's "A picture that moves only its colours") from about 1:30 into the load,
  with sound from about 2:00 that changes the volume register as the sampled title music
  does. Worth checking that the tape plays the disk's title music and nothing of its own;
  if it has a tune of its own, it belongs on the Music tab.

From the reader review of 21 December 2026 (left for a later pass):

- Graphics: the race, Jam, Joust and town skaters are prose only; a Silver needs every moving thing's shapes drawn (race banks `$393F`, Jam `unpack_shape`, Joust `$15C9`). Only High Jump's skater is drawn.
- Discoveries #secret: a crop of Jam rows 150-175 with the covered passage outlined (entry row 156, garage door row 172); outline the same on the Levels map.
- Discoveries and Graphics: draw the unused race pose (`$D478`) and Freestyle poses 140-157; give the unplayed title pattern `$11`, ramp phrases 12-15 and High Jump's 14 unused sounds buttons.
- Discoveries: short sections for the race score bugs, the Jam attack that never lands, and Lester's disabled routine, linking to Levels.
- Missing from pages: the Jam BRK at `$82A9` (up and down on port 1 at PRESS YOUR BUTTON); `bump_check`'s unset X; the Joust odd-skater personality pick; Freestyle grab poses every frame (`$12D3`) and mirrored sprites 2 and 4 (`$1865`); race sound `$0F` reading `$DC01`; title sample loop flags; shop CANCEL row with 8 skaters; what RESTORE does in play.
- Levels #town-rodney: start with a spot chosen, outline the 13 spots, draw the line in Rodney's balloon in the game's font.
- Levels #freestyle-class: a pose in each class cell instead of made-up names.
- Music #effects: a play button per row and a table for each event's effects.
- Levels #jam-course: explain "$0D" and decimal adding with two worked cases. Discoveries "A lucky read": say what the lookup at `$1166` is for.
