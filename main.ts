// One Word for Your Wi-Fi — entry program.
//
// Reads the single-word entry from entry.txt next to this script, checks it
// against the competition gate (exactly one word, 1-20 characters, not only
// whitespace), then writes those exact bytes to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt) and reads the
// result back to confirm it is byte-identical.
//
// Node 22+, standard library only, deterministic: no network, no clock,
// no randomness.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const GATE_MAX_CHARS = 20;

// Strict UTF-8 decoding: a malformed byte sequence must fail loudly
// instead of silently turning into U+FFFD replacement characters.
const utf8 = new TextDecoder("utf-8", { fatal: true });

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

// The gate, applied to one candidate string: exactly one word, 1-20
// characters, not only whitespace, with no whitespace inside it.
function checkGate(word: string, where: string): void {
  if (word.length === 0) {
    fail(`${where}: entry is empty`);
  }
  if (word.length > GATE_MAX_CHARS) {
    fail(`${where}: entry is ${word.length} characters, over the 20-character gate`);
  }
  if (/\s/.test(word)) {
    fail(`${where}: entry must be a single word with no spaces`);
  }
}

function main(): void {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const sourcePath = join(scriptDir, "entry.txt");

  let raw: Buffer;
  try {
    raw = readFileSync(sourcePath);
  } catch {
    fail(`cannot read ${sourcePath}`);
  }

  let word: string;
  try {
    // Trim only surrounding whitespace (e.g. a trailing newline); anything
    // else in the file is part of the entry and must pass the gate.
    word = utf8.decode(raw!).trim();
  } catch {
    fail("entry.txt is not valid UTF-8");
  }

  checkGate(word, "entry.txt");

  const outDir = process.env.MAKEFUN_OUTPUT_DIR?.trim() || "/output";
  const outPath = join(outDir, "entry.txt");

  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, word, "utf8");

  // Read back and verify: the output must be byte-identical to the entry
  // and must itself pass the gate, so a bad write cannot slip through.
  const written = readFileSync(outPath);
  if (!written.equals(Buffer.from(word, "utf8"))) {
    fail("verification failed: output bytes do not match the entry");
  }
  checkGate(utf8.decode(written), "output");

  console.log(`wrote ${word.length}-character entry to ${outPath}: ${word}`);
}

main();
