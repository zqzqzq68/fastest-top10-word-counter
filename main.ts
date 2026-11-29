// Fastest Top-10 Word Counter — main.ts
//
// Reads the single test file from /input/<id>.in and writes the 10 most
// frequent words with their counts to /output/<id>.out, one `word count`
// line each, sorted by count descending and by word ascending on ties.
//
// A word is a maximal run of ASCII letters (a-z, A-Z). Every other byte
// separates words. Words compare case-insensitively and print lower case.
//
// The harness mounts the case at /input and the answers at /output. On
// the process driver those mounts arrive as environment variables
// (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR, naming the host directories);
// in a container the same variables name /input and /output themselves.
// Optional argv overrides exist only for local testing:
// node main.ts [inputDir outputDir]. The grader runs it with no
// arguments, so it defaults to the mounts.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const inputDir =
  process.argv[2] ?? process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDir =
  process.argv[3] ?? process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The harness mounts exactly one case file in /input.
const names = readdirSync(inputDir);
let inName = "";
for (const n of names) {
  if (n.endsWith(".in")) {
    inName = n;
    break;
  }
}
if (inName === "") {
  throw new Error(`no .in file in ${inputDir}`);
}
const id = inName.slice(0, -3);

const buf = readFileSync(join(inputDir, inName));
// latin1 maps each byte to one code unit, so byte offsets stay char
// offsets and no UTF-8 decoding ever merges bytes into a letter.
const text = buf.toString("latin1").toLowerCase();

// One native regex pass extracts every word; separators (digits,
// punctuation, whitespace, bytes >= 128) never survive lowercasing into
// the a-z range, so no separator can become a letter here.
type Entry = [word: string, count: number];
const top: Entry[] = [];

// One native regex pass extracts every word and counts it in the same
// sweep, with no intermediate array of all words: exec() resumes the
// scan where the last match ended. Separators (digits, punctuation,
// whitespace, bytes >= 128) never survive lowercasing into the a-z
// range, so no separator can become a letter here.
const counts = new Map<string, number>();
const wordRe = /[a-z]+/g;
let found: RegExpExecArray | null;
while ((found = wordRe.exec(text)) !== null) {
  const w = found[0];
  counts.set(w, (counts.get(w) ?? 0) + 1);
}

// Keep the best 10 seen so far, best first. "Better" is a higher count,
// or the same count with the smaller word in byte order.
const better = (a: Entry, b: Entry): boolean =>
  a[1] !== b[1] ? a[1] > b[1] : a[0] < b[0];
const sortTop = (): void => {
  top.sort((a, b) =>
    a[1] !== b[1] ? b[1] - a[1] : a[0] < b[0] ? -1 : 1,
  );
};

for (const [w, c] of counts) {
  const e: Entry = [w, c];
  if (top.length < 10) {
    top.push(e);
    if (top.length === 10) sortTop();
  } else if (better(e, top[9])) {
    top[9] = e;
    sortTop();
  }
}
if (top.length < 10) sortTop();

let out = "";
for (let i = 0; i < top.length; i++) {
  out += `${top[i][0]} ${top[i][1]}\n`;
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, `${id}.out`), out, "utf8");
