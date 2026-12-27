import { GAME_IDS, type GameId } from "@/arcade/catalog.constants";
import type { GameOptions } from "@/arcade/game.types";
import { STORED_OPTION_MAX } from "./storage.constants";

/** A parsed JSON object whose fields are not checked yet. */
type JsonObject = Record<string, unknown>;

/** Accepts any stored value, for data that is validated field by field afterwards. */
export const isAnything = (_value: unknown): _value is unknown => true;

/** True for a plain object. */
export function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True for an integer in [min, max]. */
export function isInt(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

/** True for a non-negative safe integer, e.g. a count or a time in milliseconds. */
export function isCount(value: unknown): value is number {
  return isInt(value, 0, Number.MAX_SAFE_INTEGER);
}

/** True for a string of at most `max` characters. */
export function isStr(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

/** True when `value` is one of `choices`. */
export function isOneOf<T>(value: unknown, choices: readonly T[]): value is T {
  return (choices as readonly unknown[]).includes(value);
}

/** True for a list of different integers in [0, limit). */
export function isIndexList(value: unknown, limit: number): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((item) => isInt(item, 0, limit - 1)) &&
    new Set(value).size === value.length
  );
}

/** True for a known game. */
export const isGameId = (value: unknown): value is GameId => isOneOf(value, GAME_IDS);

/** True for a map of short texts; whether the choices exist is checked by the game. */
export function isOptions(value: unknown): value is GameOptions {
  return isObject(value) && Object.values(value).every((item) => isStr(item, STORED_OPTION_MAX));
}
