import "./beamline.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  type BeamlineState,
  isAction,
  isPuzzle,
  type Mode,
  outcome,
  start,
} from "./beamline.utils";
import { BeamlineBoard } from "./beamline-board.component";
import { create } from "./beamline-create.utils";
import {
  DarkPicture,
  DetectorPicture,
  PiecePicture,
  PortalPicture,
} from "./beamline-pictures.component";

/** Names of single rounds above the board. */
const MODE_NAMES: Readonly<Record<Mode, string>> = {
  journey: "Journey",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
};

/** Rules of Beamline. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> lead the light from its sources to <b>every detector</b>, and to no dark
        sensor. Plan in the dark, then switch the light on.
      </p>
      <h3>Your parts</h3>
      <ul className="beam-key">
        <li>
          <PiecePicture piece="mirror-up" />
          <span>
            <b>Mirror:</b> turns light by a right angle.
          </span>
        </li>
        <li>
          <PiecePicture piece="splitter-up" />
          <span>
            <b>Splitter:</b> turns one half of the light and lets the other half go straight on.
          </span>
        </li>
        <li>
          <PiecePicture piece="prism" />
          <span>
            <b>Prism:</b> splits white light, a double line, into three. Solid light goes straight
            on, dashed light turns left and dotted light turns right, as seen along the light. Light
            that is already split bends in the same way.
          </span>
        </li>
        <li>
          <PiecePicture piece="filter-dashed" />
          <span>
            <b>Filter:</b> lets only the light through that is drawn on it. White light contains all
            three kinds, so only that kind is left of it.
          </span>
        </li>
      </ul>
      <h3>On the grid</h3>
      <ul className="beam-key">
        <li>
          <DetectorPicture kind="solid" isReached={false} />
          <span>
            <b>Detector:</b> needs the light that is drawn on it, and turns black when it gets it.
          </span>
        </li>
        <li>
          <DarkPicture isTouched={false} />
          <span>
            <b>Dark sensor:</b> no light may touch it.
          </span>
        </li>
        <li>
          <PortalPicture />
          <span>
            <b>Portals:</b> light that enters one leaves the other in the same direction.
          </span>
        </li>
        <li>
          <PiecePicture piece="mirror-down" isFixed />
          <span>
            <b>Marked corners:</b> this part was there from the start and stays.
          </span>
        </li>
      </ul>
      <p>
        Walls, sources, detectors and dark sensors stop light. Beams can cross each other. Every
        grid can be solved, and you need all your parts for it.
      </p>
      <h3>The journey</h3>
      <p>
        Every stage you win leads to the next one. The first ten bring one new part at a time, then
        the grids get harder, and there is no last stage. Under Options you can also choose single
        rounds; your stage is kept.
      </p>
      <h3>Playing here</h3>
      <p>
        Choose a part at the side and tap an empty cell. Tap a mirror or a splitter once to turn it
        and once more to take it back; other parts are taken back at once. If the light goes wrong,
        go back to planning: your parts stay where they are. A hint puts one part where it belongs.
        Show solution ends the round, and the next grid is of the same stage.
      </p>
    </>
  );
}

/** Heading for a perfect round and for a shown solution. */
function headline(state: BeamlineState): string | null {
  if (state.isSolved) return "This is the solution";

  return outcome(state) && state.tries === 1 && state.hints === 0
    ? "Solved at the first light"
    : null;
}

export default defineGame({
  options: [
    {
      id: "mode",
      legend: "Play",
      choices: [
        { value: "journey", label: "Journey: harder with every stage" },
        { value: "medium", label: "Single rounds: medium" },
        { value: "hard", label: "Single rounds: hard" },
        { value: "expert", label: "Single rounds: expert" },
      ],
      initial: "journey",
    },
  ],
  create: ({ mode }, randomInt, stage) => create(mode as Mode, stage, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline,
  hasHelp: true,
  nextStage: ({ mode, stage }) => (mode === "journey" ? stage + 1 : null),
  canUndo: ({ isLit, changes }) => !isLit && changes > 0,
  moves: ({ moves, hints, tries }) => moves + hints + tries,
  figures: (state) => [
    state.mode === "journey"
      ? { label: "Stage", value: state.stage }
      : { label: "Level", value: MODE_NAMES[state.mode] },
    { label: "Detectors", value: state.detectors.length },
    { label: "Tries", value: state.tries },
    { label: "Hints", value: state.hints },
  ],
  Board: BeamlineBoard,
  Rules,
});
