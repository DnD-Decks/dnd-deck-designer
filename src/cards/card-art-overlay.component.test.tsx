import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { CardArtOverlay } from "./card-art-overlay.component.tsx";

const cutout = () => screen.queryByRole("presentation", { hidden: true });

describe("<CardArtOverlay />", () => {
  test("lays the cutout of a listed card as a decorative image", () => {
    render(<CardArtOverlay assetId="weapon-greatsword" />);

    expect(cutout()?.getAttribute("src")).toBe("/art/weapon-greatsword.overlay.webp");
  });

  test("a card without a cutout asks for no image", () => {
    render(<CardArtOverlay assetId="weapon-longsword" />);

    expect(cutout()).toBeNull();
  });

  test("a cutout that fails to load goes away", () => {
    render(<CardArtOverlay assetId="weapon-greatsword" />);
    fireEvent.error(screen.getByRole("presentation", { hidden: true }));

    expect(cutout()).toBeNull();
  });
});
