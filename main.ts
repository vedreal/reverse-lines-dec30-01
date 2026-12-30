// Reverse the lines of a file, byte for byte.
// Only LF (0x0A) ends a line; every other byte belongs to its line and is
// copied unchanged. Working on raw bytes (never decoding to text) keeps a
// leading U+FEFF, NULs, control characters and multi-byte UTF-8 intact.
const fs = require("node:fs");
const path = require("node:path");

function reverseLines(data) {
  const len = data.length;
  if (len === 0) return data;
  // Start offset of each line, found with the native byte search. A
  // trailing LF ends the last line and does not begin a further empty one,
  // so a start is recorded only when a byte follows the LF.
  let starts = new Int32Array(1024);
  let count = 0;
  starts[count++] = 0;
  let pos = 0;
  for (;;) {
    const lf = data.indexOf(0x0a, pos);
    if (lf === -1 || lf + 1 === len) break;
    if (count === starts.length) {
      const bigger = new Int32Array(starts.length * 2);
      bigger.set(starts);
      starts = bigger;
    }
    starts[count++] = lf + 1;
    pos = lf + 1;
  }
  // One allocation: same length as the input, plus one LF when the last
  // line has none. Each line is copied with the LF that ended it; only
  // the file's last line may need the extra LF appended after its bytes.
  const needsLf = data[len - 1] !== 0x0a;
  const out = Buffer.allocUnsafe(len + (needsLf ? 1 : 0));
  let write = 0;
  for (let k = count - 1; k >= 0; k--) {
    const start = starts[k];
    const end = k + 1 < count ? starts[k + 1] : len;
    data.copy(out, write, start, end);
    write += end - start;
    if (k === count - 1 && needsLf) out[write++] = 0x0a;
  }
  return out;
}

function main() {
  const argIn = process.argv[2];
  const argOut = process.argv[3];
  if (argIn) {
    const out = reverseLines(fs.readFileSync(argIn));
    if (argOut) fs.writeFileSync(argOut, out);
    else fs.writeSync(1, out);
    return;
  }
  // Grader mode: the only file in /input is <id>.in; answer /output/<id>.out.
  const names = fs.readdirSync("/input").filter((n) => n.endsWith(".in"));
  const name = names[0];
  const id = name.slice(0, -3);
  const out = reverseLines(fs.readFileSync(path.join("/input", name)));
  fs.writeFileSync(path.join("/output", id + ".out"), out);
}

main();
