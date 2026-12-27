import type { ReactNode } from "react";
import type { BoardProps } from "@/arcade/game.types";
import { type Command, PACES, type Pace } from "./defender.constants";
import type { DefenderState, News } from "./defender.types";
import { useDefenderClock } from "./defender-clock.hook";
import { Field, Scanner } from "./defender-field.component";

/** What happened, in words. */
const NEWS: Readonly<Record<News, string>> = {
  wave: "Wave beaten back!",
  crash: "Your ship was lost.",
  planet: "Nobody is left: all landers are mutants!",
  mutant: "A lander has become a mutant!",
  died: "A person fell to death.",
  taken: "A lander is taking a person!",
  caught: "Caught! Bring the person to the ground.",
  home: "The person is home.",
  landed: "The person has landed safely.",
};

/** Arrows of the flight buttons on a 40 × 40 area. */
const ARROWS = {
  up: "M20,6l14,18h-28z",
  down: "M20,34l14,-18h-28z",
  slower: "M6,20l18,-14v28z",
  faster: "M34,20l-18,-14v28z",
} as const;

/** The world in the middle, flying on the left and the weapons on the right. */
export function DefenderBoard({
  state,
  options,
  over,
  isPaused = false,
  onAction,
}: BoardProps<Command, DefenderState>) {
  const { news, step, bombs } = state;
  const pace: Pace = options.pace && options.pace in PACES ? (options.pace as Pace) : "slow";
  const { isFlowing, command, pause } = useDefenderClock({
    pace,
    step,
    isBlocked: over || isPaused,
    onCommand: onAction,
  });
  const button = (name: Command, label: string, content: ReactNode, isDisabled = false) => (
    <button
      type="button"
      className={name}
      aria-label={label}
      disabled={over || isDisabled}
      onClick={() => command(name)}
    >
      {content}
    </button>
  );
  const arrow = (name: keyof typeof ARROWS, label: string) =>
    button(
      name,
      label,
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path d={ARROWS[name]} fill="currentColor" />
      </svg>,
    );
  const hint = pace !== "turns" && !isFlowing && !over ? "Paused. Any button goes on." : "";

  return (
    <div className="defender">
      <div className="stick">
        {arrow("up", "Up")}
        {arrow("slower", "Slower")}
        {arrow("faster", "Faster")}
        {arrow("down", "Down")}
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a picture is not a set of form fields */}
      <div className="world" role="group" aria-label="Battlefield">
        <Scanner state={state} />
        <p role="status">{news ? NEWS[news] : hint}</p>
        <Field state={state} />
      </div>
      <div className="weapons">
        {pace === "turns" ? (
          button("wait", "Wait", "Wait")
        ) : (
          <button type="button" disabled={!isFlowing} onClick={pause}>
            Pause
          </button>
        )}
        {button("jump", "Hyperspace", "Hyperspace")}
        {button(
          "bomb",
          `Smart bomb, ${bombs} left`,
          <>
            Smart bomb<small>{bombs} left</small>
          </>,
          bombs === 0,
        )}
        {button("fire", "Fire", "Fire")}
      </div>
    </div>
  );
}
