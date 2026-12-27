import "./beamline.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  isAction,
  isPuzzle,
  type LevelId,
  lightOf,
  outcome,
  partsLeft,
  start,
} from "./beamline.utils";
import { BeamlineBoard } from "./beamline-board.component";
import { create } from "./beamline-create.utils";

/** Rules of Beamline. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> lead the light from its sources to <b>every detector</b>. Plan in the dark,
        then switch the light on.
      </p>
      <ul>
        <li>
          <b>Mirrors</b> turn light by a right angle.
        </li>
        <li>
          <b>Splitters</b> do the same with one half of the light and let the other half go straight
          on.
        </li>
        <li>
          <b>Prisms</b> split white light, a double line, into three: solid light goes straight on,
          dashed light turns left and dotted light turns right, as seen along the light. Light that
          is already split bends in the same way.
        </li>
        <li>
          A detector needs the light that is drawn on it: white, solid, dashed or dotted. It turns
          black when it gets it.
        </li>
        <li>Walls, sources and detectors stop light. Beams can cross each other.</li>
        <li>Parts with marked corners were there from the start and cannot be changed.</li>
        <li>
          Every grid can be solved, but <b>only with all your parts</b>. Some have more than one
          solution.
        </li>
      </ul>
      <h3>Playing here</h3>
      <p>
        Choose a part at the side and tap an empty cell. Tap a mirror or a splitter once to turn it
        and once more to take it back. A prism is taken back at once. If the light misses a
        detector, go back to planning: your parts stay where they are. You cannot lose, but try to
        need the light only once.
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
        { value: "easy", label: "Easy: mirrors" },
        { value: "normal", label: "Normal: with a splitter" },
        { value: "hard", label: "Hard: with a prism" },
        { value: "expert", label: "Expert: two sources" },
      ],
      initial: "easy",
    },
  ],
  create: ({ level }, randomInt) => create(level as LevelId, randomInt),
  isPuzzle,
  isAction,
  start,
  apply,
  outcome,
  headline: (state) => (outcome(state) && state.tries === 1 ? "Solved at the first light" : null),
  canUndo: ({ isLit, changes }) => !isLit && changes > 0,
  moves: ({ moves }) => moves,
  figures: (state) => [
    {
      label: "Detectors",
      value: state.isLit
        ? `${lightOf(state).reached.length} of ${state.detectors.length}`
        : state.detectors.length,
    },
    { label: "Parts left", value: Object.values(partsLeft(state)).reduce((a, b) => a + b, 0) },
    { label: "Tries", value: state.tries },
  ],
  Board: BeamlineBoard,
  Rules,
});
