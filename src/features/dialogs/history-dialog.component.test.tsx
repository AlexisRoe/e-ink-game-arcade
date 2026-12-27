import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { HistoryEntry } from "@/stores/history.store";
import { HistoryDialog } from "./history-dialog.component";

const entry = (n: number, patch: Partial<HistoryEntry>): HistoryEntry => ({
  n,
  name: "A",
  game: "dungeon-master",
  setup: "Easy",
  result: "won",
  score: 10,
  moves: 1,
  playedMs: 1,
  end: 1,
  ...patch,
});

const ENTRIES = [
  entry(1, { score: 90 }),
  entry(2, { setup: "Endless", result: "lost", score: 17, isEndless: true }),
  entry(3, { game: "sonar", setup: "" }),
];

const choose = async (field: string, option: string) => {
  await userEvent.click(screen.getByRole("combobox", { name: field }));
  await userEvent.click(screen.getByRole("option", { name: option }));
};
const stats = () => screen.getByTestId("stats");

it("compares only rounds with the same settings", async () => {
  render(<HistoryDialog entries={ENTRIES} onAskClear={vi.fn()} onClose={vi.fn()} />);
  expect(screen.queryByRole("combobox", { name: "Settings" })).toBeNull();

  await choose("Show", "Dungeon Master");
  expect(stats()).toHaveTextContent("Won1 (100 %)");
  expect(stats()).toHaveTextContent("Best score90");

  await choose("Settings", "Endless");
  expect(stats()).toHaveTextContent("Played1");
  expect(stats()).toHaveTextContent("Won–");
  expect(stats()).toHaveTextContent("Best score17");

  // Another game starts with all of its rounds, and one kind of settings needs no filter.
  await choose("Show", "Sonar");
  expect(stats()).toHaveTextContent("Played1");
  expect(screen.queryByRole("combobox", { name: "Settings" })).toBeNull();
});
