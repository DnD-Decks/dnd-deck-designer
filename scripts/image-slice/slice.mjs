#!/usr/bin/env node
// Cuts the subject out of a card painting, for the layer that comes out over the frame.
// Run: pnpm image:slice public/art/weapon-greatsword.png
// macOS 14+ with the Xcode command line tools: the Vision framework finds the subject.
// The cutout is WebP, about six times lighter than PNG; cwebp comes from `brew install webp`.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SOURCE = path.join(HERE, "cut.swift");
const CACHE = path.join(HERE, "../../node_modules/.cache/image-slice");

const USAGE = `Usage: pnpm image:slice <image> [options]

  --out <path>  where to write the cutout (default: <image>.overlay.webp, beside the image)
  --clean <px>  drop strands thinner than this, such as light trails (default: 0, keep all)
  --preview     also write the cutout on bright pink, to check its edges
  --force       overwrite an existing cutout
  --help        show this help`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function readArgs() {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        out: { type: "string" },
        clean: { type: "string", default: "0" },
        preview: { type: "boolean", default: false },
        force: { type: "boolean", default: false },
        help: { type: "boolean", default: false },
      },
    });
  } catch (error) {
    return fail(`${error.message}\n\n${USAGE}`);
  }
}

// compiling takes far longer than cutting, so the binary is kept until cut.swift changes
function cutter() {
  const hash = createHash("sha256").update(readFileSync(SOURCE)).digest("hex").slice(0, 12);
  const binary = path.join(CACHE, `cut-${hash}`);
  if (existsSync(binary)) return binary;

  console.log("Compiling cut.swift (first run only, under a minute)…");
  mkdirSync(CACHE, { recursive: true });
  const building = `${binary}.${process.pid}`;
  try {
    execFileSync("swiftc", ["-O", SOURCE, "-o", building], { stdio: ["ignore", "ignore", "pipe"] });
  } catch (error) {
    fail(
      error.code === "ENOENT"
        ? "swiftc not found. Install the Xcode command line tools: xcode-select --install"
        : `cut.swift did not compile:\n${error.stderr}`
    );
  }
  renameSync(building, binary);
  return binary;
}

// sharp_yuv keeps thin coloured lines crisp; the transparency is lossless
function toWebp({ png, webp }) {
  const options = ["-quiet", "-q", "90", "-alpha_q", "100", "-sharp_yuv", "-m", "6"];
  try {
    execFileSync("cwebp", [...options, png, "-o", webp], {
      stdio: ["ignore", "ignore", "inherit"],
    });
  } catch (error) {
    if (error.code === "ENOENT") console.error("cwebp not found. Install it: brew install webp");
    throw error;
  }
}

const { values, positionals } = readArgs();
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}
if (positionals.length !== 1) fail(USAGE);
if (process.platform !== "darwin") fail("image:slice only runs on macOS.");

const [input] = positionals;
if (!existsSync(input)) fail(`No such image: ${input}`);

const { dir, name } = path.parse(input);
const out = values.out ?? path.join(dir, `${name}.overlay.webp`);
if (path.extname(out) !== ".webp") fail("--out must end in .webp.");
if (path.resolve(out) === path.resolve(input)) fail("--out is the painting itself.");
if (existsSync(out) && !values.force) fail(`${out} already exists. Use --force to overwrite it.`);

const clean = Number(values.clean);
if (!(clean >= 0 && clean <= 100)) fail("--clean must be a number of pixels, 0 to 100.");

const preview = path.join(tmpdir(), `${name}.preview.png`);
const png = path.join(tmpdir(), `${name}.${process.pid}.cutout.png`);
try {
  const size = execFileSync(
    cutter(),
    [input, png, String(clean), ...(values.preview ? [preview] : [])],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "inherit"],
    }
  );
  toWebp({ png, webp: out });
  console.log(`${out} (${size.trim()})`);
  if (values.preview) console.log(`preview: ${preview}`);
} catch {
  process.exitCode = 1;
} finally {
  rmSync(png, { force: true });
}
