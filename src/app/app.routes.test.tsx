import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";
import { renderAt } from "./app.fixture.tsx";

beforeEach(() => {
  localStorage.clear();
});

describe("<AppRoutes />", () => {
  test("home shows the characters page as the current one in the nav", () => {
    renderAt("/");

    screen.getByRole("heading", { name: "Build a character to bring to the table", level: 2 });
    expect(screen.getByRole("link", { name: "Your characters" }).getAttribute("aria-current")).toBe(
      "page"
    );
  });

  test("the catalog opens the class in the path", () => {
    renderAt("/catalog/fighter");

    expect(screen.getByRole("button", { name: /fighter/i }).getAttribute("aria-pressed")).toBe(
      "true"
    );
    screen.getByRole("article", { name: "Second Wind (Short Rest)" });
  });

  [
    { label: "a bare catalog", from: "/catalog", to: "/catalog/wizard" },
    { label: "an unknown class", from: "/catalog/illithid", to: "/catalog/wizard" },
    { label: "a legacy #fighter link", from: "/fighter", to: "/catalog/fighter" },
    { label: "an unknown path", from: "/illithid", to: "/" },
  ].forEach(({ label, from, to }) => {
    test(`redirects ${label} to ${to}`, () => {
      const memory = renderAt(from);

      expect(memory.history.slice(-1)).toEqual([to]);
    });
  });

  test("picking a class in the catalog moves the path", () => {
    const memory = renderAt("/catalog/wizard");

    fireEvent.click(screen.getByRole("button", { name: /druid/i }));

    expect(memory.history.slice(-1)).toEqual(["/catalog/druid"]);
  });
});
