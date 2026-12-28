import { fireEvent, screen, within } from "@testing-library/react";
import { renderAt } from "src/app/app.fixture";
import { brunhilde } from "src/characters/character.fixture";
import { characters } from "src/characters/character.model";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { seedBrunhildeOnGrid, sharedCode, stubClipboard } from "./character-page.fixture.tsx";

beforeEach(seedBrunhildeOnGrid);

describe("<CharacterPage />", () => {
  describe("share{}", () => {
    test("Share copies an import link that decodes back to the build", async () => {
      const writeText = vi.fn().mockResolvedValue(undefined);
      stubClipboard(writeText);
      renderAt("/character/f1");

      fireEvent.click(screen.getByRole("button", { name: "Share" }));

      const status = await screen.findByText(/link copied/i);
      const menu = within(screen.getByRole("navigation", { name: "Character menu" }));
      expect(menu.getByRole("status")).toBe(status);

      const imported = characters.fromShareCode(sharedCode(writeText.mock.calls[0]?.[0]));

      expect(imported).toEqual({ ...brunhilde(), id: expect.any(String) });
    });

    test("when the clipboard refuses, the link is shown to copy by hand", async () => {
      stubClipboard(() => Promise.reject(new Error("denied")));
      renderAt("/character/f1");

      fireEvent.click(screen.getByRole("button", { name: "Share" }));

      const field = await screen.findByRole<HTMLInputElement>("textbox", { name: "Share link" });
      const imported = characters.fromShareCode(sharedCode(field.value));

      expect(imported).toEqual({ ...brunhilde(), id: expect.any(String) });
    });
  });
});
