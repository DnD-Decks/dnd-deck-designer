import type { Provenance } from "src/models/provenance/provenance.model";
import { provenance } from "src/models/provenance/provenance.model";
import { describe, expect, test } from "vitest";

describe("provenance.resolve()", () => {
  test("a card without a declared source is open SRD content", () => {
    expect(provenance.resolve()).toMatchObject({
      id: "srd-5.2.1",
      openContent: true,
      license: "CC-BY-4.0",
    });
  });

  test("a Player's Handbook page is kept, and is not open content", () => {
    expect(provenance.resolve({ source: "phb-2024", page: 95 })).toMatchObject({
      publication: "Player's Handbook (2024)",
      page: 95,
      openContent: false,
      license: null,
    });
  });

  test("an unknown source throws instead of falling back to open content", () => {
    expect(() => provenance.resolve({ source: "unknown" } as unknown as Provenance)).toThrow(
      "Unknown content source"
    );
  });
});
