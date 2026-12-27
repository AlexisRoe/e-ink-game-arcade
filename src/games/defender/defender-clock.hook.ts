import { useEffect, useState } from "react";
import { type Command, PACES, type Pace } from "./defender.constants";

/** Keys of a keyboard, for tablets that have one. */
const KEYS: Readonly<Record<string, Command>> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "slower",
  ArrowRight: "faster",
  " ": "fire",
  b: "bomb",
  h: "jump",
};

/** What {@link useDefenderClock} needs to know. */
interface ClockInput {
  /** Pace of the game. */
  pace: Pace;
  /** Steps played; each one starts the next wait. */
  step: number;
  /** Nothing can be played: the round is over or a dialog is open. */
  isBlocked: boolean;
  /** Plays a step. */
  onCommand: (command: Command) => void;
}

/**
 * Lets the time pass: without a command the world moves on by itself. It starts with the first
 * command, so that an opened round waits for the player, and stops with a pause or a dialog.
 */
export function useDefenderClock({ pace, step, isBlocked, onCommand }: ClockInput) {
  const [isRunning, setIsRunning] = useState(false);
  const interval = PACES[pace];
  const isFlowing = isRunning && !isBlocked && interval !== null;

  if (isBlocked && isRunning) setIsRunning(false);

  /** Plays a command and sets the time in motion. */
  const command = (next: Command) => {
    if (isBlocked) return;

    setIsRunning(true);
    onCommand(next);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: every step starts the next timer
  useEffect(() => {
    if (!isFlowing) return;

    const timer = setTimeout(() => onCommand("wait"), interval);

    return () => clearTimeout(timer);
  }, [isFlowing, interval, step, onCommand]);

  useEffect(() => {
    /** Plays the command of a key; a held key counts once, so it cannot speed up the time. */
    const onKeyDown = (event: KeyboardEvent) => {
      const next = KEYS[event.key];

      if (!next || isBlocked) return;

      event.preventDefault();

      if (!event.repeat) command(next);
    };
    /** Keeps space from also pressing the button that was tapped last. */
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key in KEYS && !isBlocked) event.preventDefault();
    };
    /** Stops when the app goes to the background. */
    const onHide = () => {
      if (document.visibilityState === "hidden") setIsRunning(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onHide);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onHide);
    };
  });

  return { isFlowing, command, pause: () => setIsRunning(false) };
}
