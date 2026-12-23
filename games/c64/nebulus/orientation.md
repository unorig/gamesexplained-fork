# Nebulus — orientation

How to get from the contributor's own copy to the analysed state. Someone
else must be able to follow this exactly.

## The image

`nebulus[hewson_1987](pal).g64`, a G64 of Hewson's original PAL disk
(SHA-256 in `media.json`). The directory lists two files, `AS` and `GM1`;
everything else is in sector chains the directory does not name. A
second copy, a cracked D64 with a trainer menu (`Disk1.d64`), was set
aside and not used for anything in the listing.

## From power-on to play

1. Attach the G64 to drive 8 and autostart it in VICE with the drive's
   own processor running (VICE's defaults do this; `kit/skills/c64/tool-vice-mcp`).
2. `AS` loads `GM1`, the fast loader, which prints the machine's
   standard (PAL or NTSC) and LOADING NEBULUS, shows the loading picture
   and reads the rest of the disk.
3. The loader ends `JMP $8000` at `$075D`. `work/entry.vsf` is the machine
   stopped on that jump: the whole game is in memory.
4. The title alternates the credits page and the HIGH SCORERS table.
   F1 and F3 choose one or two players, F5 and F7 sound on or off, and
   fire on the joystick in port 2 starts. `work/title.vsf` is the title.
5. After the GAME ON screen, `work/play-tower1.vsf` is play on the first
   tower, Tower of Eyes. The listing is built from this snapshot.

To start on another tower, poke the tower number (0-7) into `start_tower`
(`$8016`) at the title, then press fire. The bonus stage can be reached
from the title by stopping at `$805E` in `next_turn` after fire and
setting bit 7 of `$1704`.

## Steady state

The KERNAL and BASIC ROMs are switched out (`$01` = `$76` or `$75`); the
game owns `$FFFA-$FFFF`. NMI points at an RTI (`nmi_return`), so RESTORE
does nothing. A raster interrupt chain (`irq_bottom`, `irq_top`,
`irq_text`, `irq_play_top`, `irq_tower_colours`, `irq_water`) splits the
screen into the panel, the tower view and the sea. The VIC-II looks at
bank 1 (`$4000-$7FFF`): sprites from `$4000`, screens at `$7000` and
`$7400` (drawn alternately), the tower's brick characters at `$7800`.
Nothing is loaded from disk once the game is running.

## The loader, in a paragraph

`AS` is a BASIC line that moves itself to `$02A7`, clears colour memory
and loads `GM1` at `$0334` with the KERNAL. `GM1` uploads its own code to
the drive and reads four chains of sectors: a small program at `$C800`,
the loading picture with the program that shows it at `$1800`, the
bonus-stage graphics, title logo and sound driver at `$E000-$FDFF`, and
the main game at `$2000-$CFFE`, stored on tracks 19 to 28 with every byte
EORed with `$C9`. Not annotated further, by policy.
