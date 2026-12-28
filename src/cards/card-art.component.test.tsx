import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { CardArt } from "./card-art.component.tsx";

// alt="" makes the painting presentational: the card heading already names the card
const painting = () => screen.queryByRole("presentation", { hidden: true });

describe("<CardArt />", () => {
  test("paints the card's art as a decorative image", () => {
    render(<CardArt assetId="fire-bolt" />);

    expect(painting()?.getAttribute("src")).toBe("/art/fire-bolt.webp");
  });

  test("a card without art asks for no image", () => {
    render(<CardArt assetId="not-painted-yet" />);

    expect(painting()).toBeNull();
  });

  test("a painting that fails to load goes away, and the next card still gets its own", () => {
    const view = render(<CardArt assetId="fire-bolt" />);
    fireEvent.error(screen.getByRole("presentation", { hidden: true }));

    expect(painting()).toBeNull();

    view.rerender(<CardArt assetId="blade-ward" />);

    expect(painting()?.getAttribute("src")).toBe("/art/blade-ward.webp");
  });
});
