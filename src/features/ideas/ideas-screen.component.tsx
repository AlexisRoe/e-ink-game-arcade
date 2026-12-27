import "./ideas.css";
import { BEST_RATING, IDEAS } from "./ideas.constants";

/** Names of the ratings in the order of `ratings`. */
const RATINGS = ["Replayability", "Variants", "Difficulty range"] as const;

/** Props of {@link IdeasScreen}. */
interface IdeasScreenProps {
  /** Goes back to the choice of games. */
  onBack: () => void;
}

/** Cards with games that could be built. Loaded when it is opened, hence the default export. */
export default function IdeasScreen({ onBack }: IdeasScreenProps) {
  return (
    <main className="start ideas">
      <header>
        <h1>Game ideas</h1>
        <button type="button" onClick={onBack}>
          Games
        </button>
      </header>
      <div className="modes">
        {IDEAS.map(({ name, kind, play, variants, risk, ratings }) => (
          <section key={name} className="mode" aria-label={name}>
            <h2>{name}</h2>
            <p>
              <b>{kind}.</b> {play}
            </p>
            <p>
              <b>Variants:</b> {variants}
            </p>
            <p>
              <b>Risk:</b> {risk}
            </p>
            <dl>
              {RATINGS.map((rating, index) => (
                <div key={rating} style={{ display: "contents" }}>
                  <dt>{rating}</dt>
                  <dd>
                    {ratings[index]} of {BEST_RATING}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </main>
  );
}
