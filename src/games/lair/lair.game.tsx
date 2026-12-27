import "./lair.css";
import { defineGame } from "@/arcade/game.types";
import { apply, GIFTS, type Hero, isAction, type LairState, outcome, start } from "./lair.utils";
import { LairBoard } from "./lair-board.component";
import { create, isPuzzle, type Level } from "./lair-create.utils";

/** Says how the adventure ended. */
function headline(state: LairState): string | null {
  const result = outcome(state);

  if (!result) return null;

  return result === "won" ? "The dragon is dead!" : "No way on: too weak for every fight";
}

/** Rules of Lair. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> slay the dragon. You see the whole dungeon from the start; what matters is the
        order in which you clear it.
      </p>
      <ul>
        <li>
          You can enter every room next to a cleared one. A framed room can be entered now, and a
          fight shows <b>how much life it will cost</b>. There is no luck.
        </li>
        <li>
          Each of your blows takes your attack from the monster’s health. After every blow but the
          last it strikes back with its strength, less your armour.
        </li>
        <li>You need at least 1 life after a fight. Without a possible room, you have lost.</li>
        <li>
          Swords give +1 attack, shields +1 armour, potions life. A key opens one locked room. The
          shrine lets you choose: +{GIFTS.attack} attack, +{GIFTS.armour} armour or +{GIFTS.life}{" "}
          life.
        </li>
        <li>You do not have to kill every monster. Undo takes back as many steps as you like.</li>
      </ul>
      <h3>A hint</h3>
      <p>
        Fights get cheaper with every sword and shield. So ask of each fight what it leads to, and
        leave the ones that lead nowhere for later, or for ever.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "level",
      legend: "Difficulty",
      choices: [
        { value: "easy", label: "Easy" },
        { value: "normal", label: "Normal" },
        { value: "hard", label: "Hard" },
      ],
      initial: "easy",
    },
    {
      id: "hero",
      legend: "Hero",
      choices: [
        { value: "warrior", label: "Warrior: stronger attack" },
        { value: "knight", label: "Knight: starts with armour" },
        { value: "healer", label: "Healer: potions work twice" },
      ],
      initial: "knight",
    },
  ],
  create: ({ level, hero }, randomInt) => create(hero as Hero, level as Level, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  canUndo: () => true,
  retryActions: () => [],
  moves: ({ cleared }) => cleared.length - 1,
  figures: ({ life, attack, armour }) => [
    { label: "Life", value: life },
    { label: "Attack", value: attack },
    { label: "Armour", value: armour },
  ],
  Board: LairBoard,
  Rules,
});
