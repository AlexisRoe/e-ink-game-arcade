import { CATALOG, type GameId } from "@/arcade/catalog.constants";
import { GameArt } from "./game-art.component";
import { Star } from "./star.component";

/** Props of {@link GameCard}. */
interface GameCardProps {
  /** The game. */
  id: GameId;
  /** It has an open round. */
  isSaved: boolean;
  /** It is marked with a star. */
  isFavourite: boolean;
  /** Goes to the game. */
  onPlay: (id: GameId) => void;
  /** Opens its rules. */
  onRules: (id: GameId) => void;
  /** Opens its rule settings. */
  onOptions: (id: GameId) => void;
  /** Marks it, or takes the mark away. */
  onFavourite: (id: GameId) => void;
}

/** One game in the choice of games. */
export function GameCard({
  id,
  isSaved,
  isFavourite,
  onPlay,
  onRules,
  onOptions,
  onFavourite,
}: GameCardProps) {
  const { name, description } = CATALOG[id];

  return (
    <section className="mode" aria-label={name}>
      <GameArt id={id} />
      <div className="title">
        <h2>{name}</h2>
        <button
          type="button"
          className="star"
          aria-label="Favourite"
          aria-pressed={isFavourite}
          onClick={() => onFavourite(id)}
        >
          <Star isFilled={isFavourite} />
        </button>
      </div>
      <p>{description}</p>
      <button type="button" className="pri" onClick={() => onPlay(id)}>
        {isSaved ? "Continue" : "Play"}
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
  );
}
