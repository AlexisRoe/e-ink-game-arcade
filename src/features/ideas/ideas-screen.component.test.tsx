import { render, screen, within } from "@testing-library/react";
import { CATALOG } from "@/arcade/catalog.constants";
import { IDEAS } from "./ideas.constants";
import IdeasScreen from "./ideas-screen.component";

describe("IdeasScreen", () => {
  it("shows a card with ratings for every idea", () => {
    render(<IdeasScreen onBack={() => {}} />);

    for (const { name } of IDEAS) {
      const card = screen.getByRole("region", { name });
      expect(within(card).getAllByText(/^[1-5] of 5$/)).toHaveLength(3);
    }
  });

  it("has no card for a game that exists", () => {
    const built = Object.values(CATALOG).map(({ name }) => name);

    expect(IDEAS.filter(({ name }) => built.includes(name))).toEqual([]);
  });
});
