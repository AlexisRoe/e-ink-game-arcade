import { useState } from "react";
import { CATALOG, GAME_IDS, type GameId } from "@/arcade/catalog.constants";
import type { HistoryEntry, Result } from "@/stores/history.store";
import { historyStats } from "@/stores/history-stats.utils";
import { formatDate, formatDuration } from "@/utils/text.utils";
import { Dropdown, type DropdownOption } from "./dropdown.component";
import { Modal } from "./modal.component";

/** Shown for a value that does not exist. */
const NO_VALUE = "–";

/** Filter value for the rounds of every game. */
const ALL = "all";

/** Choices of the filter. */
const FILTER_OPTIONS: readonly DropdownOption<GameId | typeof ALL>[] = [
  { value: ALL, label: "All games" },
  ...GAME_IDS.map((id) => ({ value: id, label: CATALOG[id].name })),
];

/** Name of the settings of a round that was recorded without any. */
const NO_SETUP = "No settings";

/** The different settings of these rounds, the ones played last first. */
const setupsOf = (entries: readonly HistoryEntry[]): string[] => [
  ...new Set(entries.map(({ setup }) => setup).toReversed()),
];

/** Results in words. */
const RESULT_NAMES: Readonly<Record<Result, string>> = {
  won: "Won",
  lost: "Lost",
  draw: "Draw",
  "given-up": "Given up",
};

/** Props of {@link HistoryDialog}. */
interface HistoryDialogProps {
  /** Recorded games, oldest first. */
  entries: readonly HistoryEntry[];
  /** Asks to confirm clearing the history. */
  onAskClear: () => void;
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * Recorded games, newest first, with statistics; both follow the chosen game and, when it was
 * played with several, its settings.
 * The dialog keeps its height, and only the list scrolls.
 */
export function HistoryDialog({ entries, onAskClear, onClose }: HistoryDialogProps) {
  const [filter, setFilter] = useState<GameId | typeof ALL>(ALL);
  const [chosenSetup, setChosenSetup] = useState(ALL);
  const ofGame = entries.filter((entry) => filter === ALL || entry.game === filter);
  const setups = filter === ALL ? [] : setupsOf(ofGame);
  const visible = ofGame.filter(({ setup }) => chosenSetup === ALL || setup === chosenSetup);
  const stats = historyStats(visible);
  const figures: [string, string | number][] = [
    ["Played", stats.played],
    [
      "Won",
      // Endless rounds alone have no share of wins.
      stats.played > 0 && stats.winnable === 0 ? NO_VALUE : `${stats.won} (${stats.winRate} %)`,
    ],
    ["Winning streak", `${stats.currentStreak}, best ${stats.longestStreak}`],
    ["Best time", stats.bestTime === null ? NO_VALUE : formatDuration(stats.bestTime)],
  ];

  // Points and moves of different games cannot be compared.
  if (filter !== ALL) {
    figures.push(["Fewest moves", stats.fewestMoves ?? NO_VALUE]);

    if (stats.bestScore !== null) figures.push(["Best score", stats.bestScore]);
  }

  return (
    <Modal
      title="History"
      onClose={onClose}
      wide
      list
      tall
      corner={
        <div className="corner">
          {setups.length > 1 && (
            <Dropdown
              label="Settings"
              options={[
                { value: ALL, label: "All settings" },
                ...setups.map((value) => ({ value, label: value || NO_SETUP })),
              ]}
              value={chosenSetup}
              onChange={setChosenSetup}
            />
          )}
          <Dropdown
            label="Show"
            options={FILTER_OPTIONS}
            value={filter}
            onChange={(next) => {
              setFilter(next);
              setChosenSetup(ALL);
            }}
          />
        </div>
      }
    >
      <dl className="result spread" data-testid="stats">
        {figures.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="scroll">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Name</th>
              <th>Game</th>
              <th>Result</th>
              <th className="n">Score</th>
              <th className="n">Moves</th>
              <th className="n">Time</th>
            </tr>
          </thead>
          <tbody>
            {visible.toReversed().map((entry) => (
              <tr key={entry.n}>
                <td>{formatDate(entry.end)}</td>
                <td>{entry.name || NO_VALUE}</td>
                <td>
                  {CATALOG[entry.game].name}
                  <small>{entry.setup}</small>
                </td>
                <td>
                  {entry.result === "won" ? <b>{RESULT_NAMES.won}</b> : RESULT_NAMES[entry.result]}
                </td>
                <td className="n">{entry.score ?? NO_VALUE}</td>
                <td className="n">{entry.moves}</td>
                <td className="n">{formatDuration(entry.playedMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <div className="empty">
            <b>
              {filter === ALL || entries.length === 0
                ? "No games yet"
                : `No games of ${CATALOG[filter].name} yet`}
            </b>
            <p>Every finished game appears here.</p>
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" disabled={entries.length === 0} onClick={onAskClear}>
          Clear history
        </button>
        <button type="button" className="pri" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}
