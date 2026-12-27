import { CATALOG, GAME_IDS, type GameId } from "@/arcade/catalog.constants";
import { GameArt } from "./game-art.component";

/** Props of {@link StartScreen}. */
interface StartScreenProps {
  /** Games with an open round. */
  savedIds: readonly GameId[];
  /** Goes to a game. */
  onPlay: (id: GameId) => void;
  /** Opens the rules of a game. */
  onRules: (id: GameId) => void;
  /** Opens the rule settings of a game. */
  onOptions: (id: GameId) => void;
  /** Opens the ideas for further games. */
  onIdeas: () => void;
  /** Opens the settings of the arcade. */
  onSettings: () => void;
  /** Opens the history. */
  onHistory: () => void;
}

/** Choice of a game. No code of any game is loaded here (ADR 0002). */
export function StartScreen({
  savedIds,
  onPlay,
  onRules,
  onOptions,
  onIdeas,
  onSettings,
  onHistory,
}: StartScreenProps) {
  return (
    <main className="start">
      <header>
        <h1>Game Arcade</h1>
        <button type="button" onClick={onIdeas}>
          Ideas
        </button>
        <button type="button" onClick={onHistory}>
          History
        </button>
        <button type="button" onClick={onSettings}>
          Settings
        </button>
      </header>
      <div className="modes">
        {GAME_IDS.map((id) => (
          <section key={id} className="mode" aria-label={CATALOG[id].name}>
            <GameArt id={id} />
            <h2>{CATALOG[id].name}</h2>
            <p>{CATALOG[id].description}</p>
            <button type="button" className="pri" onClick={() => onPlay(id)}>
              {savedIds.includes(id) ? "Continue" : "Play"}
            </button>
            <div className="row">
              <button type="button" className="sm" onClick={() => onRules(id)}>
                Rules
              </button>
              <button type="button" className="sm" onClick={() => onOptions(id)}>
                Options
              </button>
            </div>
          </section>
        ))}
      </div>
    </main>
  );
}
