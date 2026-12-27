import { fireEvent, render, screen, within } from "@testing-library/react";
import { apply, type SecretWordState, start } from "./secret-word.utils";
import { SecretWordBoard } from "./secret-word-board.component";

const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

const type = (word: string) => {
  for (const letter of word.toUpperCase()) tap(new RegExp(`^${letter}(:|$)`));
};

const show = (state: SecretWordState, over = false) => {
  const onAction = vi.fn();
  const board = (shown: SecretWordState, isOver: boolean) => (
    <SecretWordBoard state={shown} options={{}} over={isOver} onAction={onAction} />
  );
  const { rerender } = render(board(state, over));

  return { onAction, update: (next: SecretWordState) => rerender(board(next, false)) };
};

describe("SecretWordBoard", () => {
  const begin = start({ word: "crane", isStrict: false });

  it("guesses the typed word and shows its hints", () => {
    const { onAction, update } = show(begin);
    expect(screen.getByRole("button", { name: "Guess" })).toBeDisabled();

    type("breadx");
    tap("Guess");
    expect(onAction).toHaveBeenCalledExactlyOnceWith("bread");

    update(apply(begin, "bread") as SecretWordState);
    const row = within(screen.getByRole("group", { name: "Guess 1" }));
    expect(row.getByLabelText("R: right place")).toBeVisible();
    expect(row.getByLabelText("E: in the word, but elsewhere")).toBeVisible();
    expect(screen.getByRole("button", { name: "B: not in the word" })).toBeVisible();
  });

  it("explains why a word is refused, until it is changed", () => {
    const { onAction } = show(begin);
    type("abcde");
    tap("Guess");
    expect(screen.getByRole("status")).toHaveTextContent("ABCDE is not in the word list.");

    tap("Delete");
    expect(screen.getByRole("status")).toHaveTextContent("Find the word");
    expect(onAction).not.toHaveBeenCalled();
  });

  it("starts a new word with an empty row", () => {
    const { update } = show(begin);
    type("bre");
    update(start({ word: "apple", isStrict: false }));

    expect(screen.getAllByLabelText("empty")).toHaveLength(30);
  });

  it("reveals the word at the end", () => {
    show(begin, true);

    expect(screen.getByRole("status")).toHaveTextContent("The word was CRANE.");
  });
});
