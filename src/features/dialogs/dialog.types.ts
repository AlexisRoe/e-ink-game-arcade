import type { GameId } from "@/arcade/catalog.constants";

/** The open dialog. */
export type DialogState =
  | { kind: "menu" | "settings" | "history" | "askClear" | "askGiveUp" }
  | { kind: "rules" | "options"; id: GameId };
