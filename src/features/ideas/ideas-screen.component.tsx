import "./ideas.css";
import { BEST_RATING, DEPLOYED, IDEAS } from "./ideas.constants";

/** Names of the ratings in the order of `ratings`. */
const RATINGS = ["Replayability", "Variants", "Difficulty range"] as const;

/** Props of {@link IdeasScreen}. */
interface IdeasScreenProps {
  /** Goes back to the choice of games. */
  onBack: () => void;
}

/** Cards with sister apps, and with games that could be built. Loaded when it is opened, hence the default export. */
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
        {DEPLOYED.map(({ name, kind, play, variants, host }) => (
          <section key={name} className="mode" aria-label={name}>
            <div className="title">
              <h2>{name}</h2>
              <span className="badge">Deployed</span>
            </div>
            <p>
              <b>{kind}.</b> {play}
            </p>
            <p>
              <b>Variants:</b> {variants}
            </p>
            <a className="open" href={`https://${host}`} target="_blank" rel="noopener noreferrer">
              Play at {host}
            </a>
          </section>
        ))}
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
