#!/usr/bin/env node
// Makes the WebP copy the browser gets from each PNG painting. The PNG stays as the original.
// Run: pnpm image:webp                              paintings without a copy yet
//      pnpm image:webp public/art/fire-bolt.png     redo these, after a painting changed
// cwebp comes from `brew install webp` (macOS) or `apt install webp` (Linux).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ART = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/art");
const OPTIONS = ["-quiet", "-q", "85", "-sharp_yuv", "-m", "6"];

const copyOf = (png) => png.replace(/\.png$/, ".webp");
const kb = (file) => `${Math.round(statSync(file).size / 1024)} kB`;

const withoutCopy = () =>
  readdirSync(ART)
    .filter((file) => file.endsWith(".png"))
    .map((file) => path.join(ART, file))
    .filter((png) => !existsSync(copyOf(png)));

const named = process.argv.slice(2);
const wrong = named.find((file) => !file.endsWith(".png") || !existsSync(file));
if (wrong) {
  console.error(`Not a PNG painting: ${wrong}`);
  process.exit(1);
}

const paintings = named.length > 0 ? named : withoutCopy();
if (paintings.length === 0) console.log("Every PNG painting already has its WebP copy.");

for (const png of paintings) {
  try {
    execFileSync("cwebp", [...OPTIONS, png, "-o", copyOf(png)], {
      stdio: ["ignore", "ignore", "inherit"],
    });
  } catch (error) {
    if (error.code === "ENOENT") console.error("cwebp not found. Install it: brew install webp");
    process.exit(1);
  }
  console.log(`${path.basename(png)}: ${kb(png)} → ${kb(copyOf(png))}`);
}
