# Gradius — TODO

Current tier and what is missing for the next one. Coverage gaps from
`coverage.py`. Article ideas.

## Tier

Gold: Euan's page-by-page pass over every page, 9 and 10 November 2026.

## Recommended: a full audit of the listing

The checker sample (seed 1109, 60 comments) found 14 with a wrong detail,
23 % (95 % interval 14 % to 35 %), over the mark. All 14 were corrected,
with every comment that shared the same belief, but the rest of the
listing has not been audited (`kit/CHECKING.md`).

## For Platinum

- Play tab: not started.

## Awaiting the steward's pass

- How it works, section 02: the pictures above the power-up table, added
  15 November 2026 at Aaron's request, with their captions. The table and
  the text around it are unchanged.

## Ideas

- Discoveries could take two finds from the power-up pictures: the shield's
  pods vanish whenever the ship tilts, and with two Options the exhaust
  flame never shows (`facts.md`, Graphics).
- The listing's comments on `draw_options` ($6F7E) and `trail_x` ($53B7)
  give the second Option as fourteen places back; it is drawn fifteen back
  and fires from fourteen (`facts.md`, Graphics). Correct them at the next
  pass over the listing, which needs the snapshot.

- A section on how a frame is built (the four interrupt phases and the two
  NMI splits).
- Compare with a Nemesis disk, if one turns up: which bytes differ, and
  whether its music links are the two cut here.
- Read the 1987 reviews themselves; only their scores are on the page.

## Open questions

- Whether the American release's music was cut on purpose.
- What "NEM" in the file name OBJNEMMAIN3 stands for, and whether "STU" on
  the loading screen is Stu Jackson.

From the reader review of 21 December 2026 (left for a later pass):

- How it works 04 "The screen splits": the NTSC view at frame 0 marks rows 3 and 23 (the power-up bar) "wrong for this row", while the text says the timing fits NTSC exactly. Check the line-to-row mapping in the widget against `irq_bar` and the live capture.
- How it works 04 and Discoveries 03: show the PAL bug as a player sees it (stage 1's screen with the rows in bar mode), and make the row labels readable on a phone.
- Discoveries: pictures for the cheat, the hatch and stage 6, and Play buttons for the two unused tunes; fold the "Tried in VICE" evidence rows into the prose or facts.md.
- Graphics 01: assemble multi-part figures (Big Core from its six parts, the brain, the hatch floor and ceiling) and give cards plain names before the code labels.
- How it works 03: a strip of the Big Core with walls gone, and how long its time-out runs.
- Discoveries: the shield pods vanishing on tilt, the missing flame with two Options, and power-ups only on right SHIFT (TODO items above already propose some).
- Overview 01: "three lives" and the red enemy / sixth flier capsule rule are not in facts.md; trace them or cite.
