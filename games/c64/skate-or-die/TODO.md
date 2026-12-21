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

From the reader review of 21 December 2026, still open:

- Discoveries: a button for the title tune's unreached pattern `$11` (needs the title driver steered to it). Freestyle's phrases 12-15 need none: they are phrase 11's notes over a copy of phrases 8-11's drums.
- Graphics: the race's falls and the Jam's animations are drawn in place; the movement across the course (`fall_slide`, the Jam's camera) is left out.
- Joust listing: the comments of `place_sprite_part` and `sprite_part_plain`/`sprite_part_mirrored` disagree on which facing bit 7 means (facts.md, "Figures").
- Race action 7 has three frames (`$3D66`) but its board offsets (`$3E75`/`$3E77`) are two bytes each; frame 2 reads `$3E77`/`$3E79`. Whether that frame shows in play is untested.
