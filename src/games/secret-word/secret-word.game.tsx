import "./secret-word.css";
import { defineGame } from "@/arcade/game.types";
import {
  apply,
  create,
  GUESS_COUNT,
  isPuzzle,
  isWord,
  outcome,
  start,
  WORD_LENGTH,
} from "./secret-word.utils";
import { SecretWordBoard } from "./secret-word-board.component";

/** Value of the option that makes found letters binding. */
const STRICT = "strict";

/** Rules of Secret Word. */
function Rules() {
  return (
    <>
      <p>
        <b>Goal:</b> find the secret English word with {WORD_LENGTH} letters in at most{" "}
        {GUESS_COUNT} guesses.
      </p>
      <ul>
        <li>Type a word with the letter keys and tap “Guess”. It must be a real word.</li>
        <li>
          <b>Black box:</b> the letter is in the right place.
        </li>
        <li>
          <b>Ring:</b> the letter is in the word, but in another place.
        </li>
        <li>
          <b>Line through the box:</b> the letter is not in the word.
        </li>
        <li>
          Letters can occur twice. If you guess a letter more often than the word has it, the
          surplus ones get a line.
        </li>
        <li>The keys show the best hint for each letter so far.</li>
      </ul>
      <p>
        <b>Example:</b> the word is APPLE and you guess PAPER. The second P is black, the first P,
        the A and the E get a ring, and the R gets a line.
      </p>
      <h3>Found letters</h3>
      <p>
        By default every word is allowed. With “Must be used again” each guess has to contain all
        letters found so far, and black ones have to stay in their place.
      </p>
    </>
  );
}

export default defineGame({
  options: [
    {
      id: "found",
      legend: "Found letters",
      choices: [
        { value: "free", label: "May be left out" },
        { value: STRICT, label: "Must be used again" },
      ],
      initial: "free",
    },
  ],
  create: ({ found }, randomInt) => create(found === STRICT, randomInt),
  isPuzzle,
  isAction: isWord,
  start,
  apply,
  outcome,
  moves: ({ guesses }) => guesses.length,
  figures: ({ guesses }) => [{ label: "Guesses", value: `${guesses.length} of ${GUESS_COUNT}` }],
  headline: (state) =>
    outcome(state) === "lost" ? `The word was ${state.word.toUpperCase()}` : null,
  Board: SecretWordBoard,
  Rules,
});
