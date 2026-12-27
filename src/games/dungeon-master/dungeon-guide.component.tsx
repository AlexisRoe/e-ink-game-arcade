import "./dungeon-guide.css";
import type { CSSProperties, ReactNode } from "react";
import {
  ARENA_DAMAGE,
  BLAST,
  BOLTS,
  type Building,
  CHESTS,
  COSTS,
  FIGHTERS,
  FINDS,
  GOLD,
  GOLEM_ARMOUR,
  LIFE,
  MASTER_DAMAGE,
  type Master,
  MINE_GOLD,
  PRISON,
  ROOM_REACH,
  SCORES,
  VENT,
  WORKSHOP_DAMAGE,
} from "./dungeon.constants";
import { MASTER_RULES } from "./dungeon-masters.constants";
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
  B: "ballista",
  W: "workshop",
  P: "prison",
};

/** Signs of what is set into the rock. */
const IN_ROCK = "#XKACBWP";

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

/** Difference between a factor and 1 in per cent. */
const percent = (factor: number): number => Math.round(Math.abs(factor - 1) * 100);

/** Price of a building for one of the masters. */
const priceFor = (master: Master, kind: Building): number =>
  MASTER_RULES[master].prices[kind] ?? COSTS[kind];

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
          <b>Goal:</b> survive all waves. Do not lose all {CHESTS} chests, nor your {LIFE} life on
          the throne. Score: {SCORES.chest} per chest and {SCORES.life} per life left. An endless
          round counts the waves you beat.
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
          make it long! One way must always stay open. Dig out what you see in the rock:
        </p>
        <Legend
          items={[
            ["vein", `Diamonds: ${GOLD.vein} gold`],
            ["trap", `Old trap: spikes, level ${FINDS.trapLevel}`],
            ["scroll", "Scroll: 1 more lightning per wave"],
            ["voucher", "Voucher: next building free"],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A crossbow in the rock reaches two tiles far, spikes and tar are on the floor, and a gold chest stands on a side path"
          rows={["###X##", "E.s.a.", "#c####"]}
          reached={[7, 8, 9, 10, 11]}
        />
        <h3>3. Traps on the floor</h3>
        <p>
          Tap anything you built to see its effect or improve it. A trapdoor spares bosses and
          heroes with a chest.
        </p>
        <Legend
          items={[
            ["spikes", "Spikes: hurt all on them"],
            ["tar", "Tar: holds"],
            ["decoy", "Gold chest: lures heroes off their way until empty"],
            ["door", "Door: must be broken down"],
            ["trapdoor", "Trapdoor: back to the entrance, once per hero; rests"],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A ballista at the end of a straight way hits everybody in its line"
          rows={["######", "E.w.wB", "####.#"]}
          reached={[6, 7, 8, 9, 10]}
        />
        <h3>4. Traps in the rock</h3>
        <p>Build them beside the way.</p>
        <Legend
          items={[
            ["crossbow", `Crossbow: one hero, ${FIGHTERS.crossbow.reach} tiles far`],
            ["ballista", "Ballista: all in a straight line, up to the rock"],
            ["vent", `Flame vent: burns all beside it, rests ${VENT.rest} steps`],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A goblin and an orc block the way, a kitchen in the rock helps both"
          rows={["###K##", "Ewg.o.", "######"]}
          reached={[8, 10]}
        />
        <h3>5. Minions</h3>
        <p>They block the way and fight. Every further wizard costs more.</p>
        <Legend
          items={[
            ["goblin", "Goblin: cheap"],
            ["orc", "Orc: tough, hits hard"],
            ["imp", `Imp: ${FIGHTERS.imp.reach} tiles far, weak`],
            ["wizard", "Wizard: ice, fire, plasma"],
            ["necromancer", "Necromancer: raises skeletons"],
            ["bomber", `Bomber: ${BLAST.damage} damage to all beside it when it falls`],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A workshop in the rock helps spikes, a prison waits for a hero"
          rows={["##W#P#", "E.s.wT", "######"]}
          reached={[8]}
        />
        <h3>6. Rooms in the rock</h3>
        <p>They work up to {ROOM_REACH} tiles away.</p>
        <Legend
          items={[
            ["kitchen", "Kitchen: heals, rests"],
            ["crypt", "Crypt: revives, rests"],
            ["arena", `Arena: +${ARENA_DAMAGE} damage for minions`],
            ["workshop", `Workshop: +${WORKSHOP_DAMAGE} damage for traps`],
            ["mine", `Mine: ${MINE_GOLD.least} to ${MINE_GOLD.most} gold per wave`],
            [
              "prison",
              `Prison: holds ${PRISON.most} defeated heroes, between waves ${PRISON.ransom} gold each or ${PRISON.trade} for ${PRISON.life} life`,
            ],
            ["altar", "Altar: tap a minion beside it to turn it into lightning"],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A thief carries a chest back to the entrance"
          rows={["######", "E.tT.M", "######"]}
        />
        <h3>7. Know your enemy</h3>
        <p>Many steal a chest and carry it out. Defeat them before the exit and it returns.</p>
        <Legend
          items={[
            ["warrior", "Warrior: steals"],
            ["thief", "Thief: steals, is fast"],
            ["archer", "Archer: steals, shoots minions, also beside the way"],
            ["cleric", "Cleric: steals, heals others"],
            ["knight", "Knight: attacks you"],
            ["champion", "Champion: attacks, strong"],
            ["paladin", "Paladin: attacks, ignores ice and gold chests"],
            ["golem", `Golem, boss: every hit does ${GOLEM_ARMOUR} less`],
            ["king", "King, boss: heroes beside him take his damage"],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A bolt of lightning strikes a hero"
          rows={["##b###", "E.w.TM", "######"]}
          reached={[8]}
        />
        <h3>8. Open the gate</h3>
        <p>
          Waves follow each other, and a boss leads the last one. You can build all the time.{" "}
          <b>Close the gate</b> to keep new heroes out; on Hard only between two waves. A lost wave
          can be tried again, but not in an endless round.
        </p>
        <Legend
          items={[
            [
              "bolt",
              `Lightning: tap heroes, ${BOLTS.damage} damage to all on the tile, ${BOLTS.perWave} per wave`,
            ],
            ["throne", `You: ${MASTER_DAMAGE} damage per step to a hero beside the throne`],
          ]}
        />
      </section>
      <section>
        <Piece
          label="A fork: one branch leads to the treasure, the other one to the throne"
          rows={["#...T#", "E.##.M", "#....#"]}
        />
        <h3>9. Your choice</h3>
        <p>
          <b>Dungeon:</b> a corridor, a fork with two branches, or a cavern that you fill. The
          settings also offer 8 waves, 12 or no end.
        </p>
        <p>
          <b>Scenarios</b> teach one idea each. They have their own goal and buildings.
        </p>
        <Legend
          items={[
            [
              "skeleton",
              `Necromancer: Necro ${priceFor("necromancer", "necromancer")} and Crypt ${priceFor("necromancer", "crypt")} gold, but lightning only from an altar`,
            ],
            [
              "orc",
              `Warlord: minions have ${percent(MASTER_RULES.warlord.minionHealth)} % more health, traps cost ${percent(MASTER_RULES.warlord.trapPrice)} % more`,
            ],
          ]}
        />
      </section>
    </div>
  );
}
