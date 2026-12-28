import { describe, expect, test } from "vitest";
import { art, artManifest } from "./card-art.manifest.ts";

const manifest = artManifest([
  "bane.png",
  "bane.webp",
  "bless.jpg",
  "light.png",
  "light.overlay.webp",
]);

describe("artManifest()", () => {
  (
    [
      { label: "the WebP copy goes before its PNG", id: "bane", expected: "/art/bane.webp" },
      { label: "a JPEG is served as delivered", id: "bless", expected: "/art/bless.jpg" },
      { label: "a PNG without a copy still shows", id: "light", expected: "/art/light.png" },
      { label: "no file, no painting", id: "vex", expected: undefined },
    ] as const
  ).forEach(({ label, id, expected }) => {
    test(label, () => {
      expect(manifest.painting(id)).toBe(expected);
    });
  });

  test("only a card with an overlay file has a cutout", () => {
    expect(manifest.cutout("light")).toBe("/art/light.overlay.webp");
    expect(manifest.cutout("bane")).toBeUndefined();
  });
});

describe("art{}", () => {
  test("lists the files in public/art", () => {
    expect(art.painting("fire-bolt")).toBe("/art/fire-bolt.webp");
  });
});
