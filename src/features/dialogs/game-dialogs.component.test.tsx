import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { AnyGame, GameOptions } from "@/arcade/game.types";
import { isRetryable, optionsText } from "@/arcade/options.utils";
import { GAMES } from "@/test/games.utils";
import { OptionFields } from "./game-dialogs.component";

const choices = (...labels: string[]) =>
  labels.map((label) => ({ value: label.toLowerCase(), label }));

const GAME: AnyGame = {
  ...GAMES.watershed,
  options: [
    { id: "level", legend: "Level", choices: choices("Easy", "Hard"), initial: "easy" },
    {
      id: "map",
      legend: "Map",
      choices: choices("Lake", "Sea"),
      initial: "lake",
      isDropdown: true,
    },
    {
      id: "scenario",
      legend: "Scenario",
      choices: choices("None", "Flood"),
      initial: "none",
      isDropdown: true,
      isExclusive: true,
    },
  ],
};

function Example() {
  const [value, setValue] = useState<GameOptions>({});

  return (
    <>
      <OptionFields game={GAME} value={value} onChange={setValue} />
      <output>{optionsText(GAME, value)}</output>
    </>
  );
}

const choose = async (field: string, option: string) => {
  await userEvent.click(screen.getByRole("combobox", { name: field }));
  await userEvent.click(screen.getByRole("option", { name: option }));
};

it("disables all other fields while an exclusive choice is made, and keeps their values", async () => {
  const { container } = render(<Example />);
  const text = () => container.querySelector("output")?.textContent;
  await userEvent.click(screen.getByRole("radio", { name: "Hard" }));
  await choose("Map", "Sea");
  expect(text()).toBe("Hard, Sea");

  await choose("Scenario", "Flood");
  expect(screen.getByRole("radio", { name: "Easy" })).toBeDisabled();
  expect(screen.getByRole("combobox", { name: "Map" })).toBeDisabled();
  expect(screen.getByText("Scenario sets everything else.")).toBeVisible();
  expect(text()).toBe("Flood");

  await choose("Scenario", "None");
  expect(screen.getByRole("radio", { name: "Hard" })).toBeEnabled();
  expect(text()).toBe("Hard, Sea");
});

it("allows another try unless the game says no", () => {
  expect(isRetryable(GAME, {})).toBe(true);
  expect(
    isRetryable({ ...GAME, canRetry: ({ level }) => level !== "hard" }, { level: "hard" }),
  ).toBe(false);
  expect(isRetryable(GAMES.sonar, {})).toBe(false);
});
