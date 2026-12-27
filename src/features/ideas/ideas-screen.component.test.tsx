import { render, screen, within } from "@testing-library/react";
import { CATALOG } from "@/arcade/catalog.constants";
import { DEPLOYED, IDEAS } from "./ideas.constants";
import IdeasScreen from "./ideas-screen.component";

describe("IdeasScreen", () => {
  it("shows a card with ratings for every idea", () => {
    render(<IdeasScreen onBack={() => {}} />);

    for (const { name } of IDEAS) {
      const card = screen.getByRole("region", { name });
      expect(within(card).getAllByText(/^[1-5] of 5$/)).toHaveLength(3);
    }
  });

  it("marks deployed games and links to them", () => {
    render(<IdeasScreen onBack={() => {}} />);

    expect(DEPLOYED.map(({ name }) => name)).toEqual(["Solitaire", "Sudoku", "Backgammon"]);
    expect(screen.getAllByText("Deployed")).toHaveLength(DEPLOYED.length);

    for (const { name, host } of DEPLOYED) {
      const card = within(screen.getByRole("region", { name }));
      expect(card.getByText("Deployed")).toBeVisible();
      expect(card.getByRole("link")).toHaveAttribute("href", `https://${host}`);
      expect(card.getByRole("link")).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  it("has no card for a game that exists", () => {
    const built = Object.values(CATALOG).map(({ name }) => name);

    expect([...IDEAS, ...DEPLOYED].filter(({ name }) => built.includes(name))).toEqual([]);
  });
});
