import "./dungeon-guide.css";
import type { CSSProperties, ReactNode } from "react";
import { ARENA_DAMAGE, BOLTS, CHESTS, LIFE, MINE_GOLD, WAVES } from "./dungeon.constants";
import { Picture, type PictureName } from "./dungeon-pictures.component";

/** Signs with which the small dungeons are written: `#` is rock, `.` the way, a space free floor. */
const SIGNS: Readonly<Record<string, PictureName>> = {
  E: "entrance",
  T: "treasure",
  M: "throne",
  w: "warrior",
  t: "thief",
  k: "knight",
  s: "spikes",
  a: "tar",
  c: "decoy",
  g: "goblin",
  o: "orc",
  b: "bolt",
  X: "crossbow",
  K: "kitchen",
  A: "arena",
  C: "crypt",
};

/** Signs of what is set into the rock. */
const IN_ROCK = "#XKAC";

/** Props of {@link Piece}. */
interface PieceProps {
  /** What it shows, for screen readers. */
  label: string;
  /** One text of {@link SIGNS} per row. */
  rows: readonly string[];
  /** Tiles with a dashed frame, counted row by row. */
  reached?: readonly number[];
}

/** A small piece of a dungeon that looks like the real one. */
function Piece({ label, rows, reached = [] }: PieceProps) {
  const signs = [...rows.join("")];

  return (
    <div
      className="piece"
      role="img"
      aria-label={label}
      style={{ "--cols": rows[0]?.length } as CSSProperties}
    >
      {signs.map((sign, tile) => {
        const picture = SIGNS[sign];
        const classes = [IN_ROCK.includes(sign) && "rock", reached.includes(tile) && "reached"];

        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: a tile is its position
          <span key={tile} className={classes.filter(Boolean).join(" ")}>
            {picture ? <Picture name={picture} /> : sign === "." && "•"}
          </span>
        );
      })}
    </div>
  );
}

/** Pictures with a few words each. */
function Legend({ items }: { items: readonly (readonly [PictureName, ReactNode])[] }) {
  return (
    <ul className="legend">
      {items.map(([name, text]) => (
        <li key={name}>
          <Picture name={name} />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

/** Rules of Dungeon Master, mostly in pictures. */
export function DungeonGuide() {
  return (
    <div className="guide">
      <section>
        <Piece
          label="Heroes walk from the entrance to the treasure and to you"
          rows={["######", "Ew.kTM", "######"]}
        />
        <h3>1. You are the master</h3>
        <p>
          <b>Goal:</b> survive {WAVES} waves. Do not lose all {CHESTS} chests, nor your {LIFE} life
          on the throne.
        </p>
      </section>
      <section>
        <Piece
          label="Filling the straight way with rock sends the heroes on a detour"
          rows={["##...#", "E..#.T", "######"]}
          reached={[2, 3, 4, 9]}
        />
        <h3>2. Dig and fill</h3>
        <p>
          Tap rock to dig, tap free floor to fill it. Heroes take the <b>shortest way</b> (dots):
          make it long! One way must always stay open.
        </p>
      </section>
      <section>
        <Piece
          label="A crossbow in the rock reaches two tiles far, spikes and tar are on the floor, and a gold chest stands on a side path"
          rows={["###X##", "E.s.a.", "#c####"]}
          reached={[7, 8, 9, 10, 11]}
        />
        <h3>3. Set traps</h3>
        <p>
          Spikes hurt, tar holds, a crossbow shoots. A <b>gold chest</b> lures heroes off their way
          until it is empty. Tap anything you built to see its effect or improve it.
        </p>
      </section>
      <section>
        <Piece
          label="A goblin and an orc block the way, a kitchen in the rock helps both"
          rows={["###K##", "Ewg.o.", "######"]}
          reached={[8, 10]}
        />
        <h3>4. Minions and rooms</h3>
        <p>Minions block the way and fight. Rooms in the rock help all up to two tiles away:</p>
        <Legend
          items={[
            ["wizard", "Wizard: ice, fire, plasma"],
            ["necromancer", "Necromancer: raises skeletons"],
            ["kitchen", "Kitchen: heals, rests"],
            ["arena", `Arena: +${ARENA_DAMAGE} damage`],
            ["crypt", "Crypt: revives, rests"],
            ["mine", `Mine: ${MINE_GOLD.least} to ${MINE_GOLD.most} gold per wave`],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A thief carries a chest back to the entrance"
          rows={["######", "E.tT.M", "######"]}
        />
        <h3>5. Know your enemy</h3>
        <p>Most steal a chest and carry it out. Defeat them before the exit and it returns.</p>
        <Legend
          items={[
            ["warrior", "Warrior: steals"],
            ["thief", "Thief: steals, is fast"],
            ["cleric", "Cleric: steals, heals others"],
            ["knight", "Knight: attacks you"],
            ["champion", "Champion: attacks, strong"],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A bolt of lightning strikes a hero"
          rows={["##b###", "E.w.TM", "######"]}
          reached={[8]}
        />
        <h3>6. Open the gate</h3>
        <p>
          Waves follow each other, and you can build all the time. <b>Close the gate</b> to keep new
          heroes out. Tap heroes for lightning: {BOLTS.damage} damage, {BOLTS.perWave} times per
          wave. A lost wave can be tried again.
        </p>
        <p>Score: 10 per chest and 5 per life left.</p>
      </section>
    </div>
  );
}
