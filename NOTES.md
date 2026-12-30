# Notes — reverse the lines of a file

Bounty: `u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c` ($2, free,
first-to-pass). Contract read from the kit's `competition.yaml`.

## Scoring map

- First entry to pass ALL 20 hidden tests wins; one wrong byte fails a test.
  So correctness is binary: every rule below must hold on every file.
- Byte-exact output: lines reversed, each line's exact bytes, LF after every
  line including the last; empty input -> empty output file, still written.
- Only LF (0x0A) ends a line. CR, VT, FF, U+0085, U+2028, U+2029 belong to
  their line. Trailing LF ends the last line (no phantom empty line after
  it); a last line without LF still gets one in the output.
- Nothing trimmed/repaired: blanks at line ends, blank-only lines, NUL and
  control characters, combining marks, astral characters, and U+FEFF (also
  as the file's first character) are preserved exactly.
- Bounds reached exactly: 1,000,000 lines, 10,000,000 bytes, a 2,000,000-byte
  line, 999,996 empty lines in a row.
- Time caps: 10s largest, 7s empty-lines, 6s long lines, 1.5s tiny/BOM/
  blanks/control, 3s others; stdout over 1,048,576 bytes fails; exit code
  must be 0; two runs must write identical bytes.
- Grader mode: no argument, read `/input/<id>.in` (only file), write
  `/output/<id>.out`. Brief mode (argv path -> stdout) also supported.

## Design choices per rule

- Work on raw bytes only (`readFileSync` -> `Buffer`, never decode): avoids
  TextDecoder dropping a leading U+FEFF, surrogate-pair cuts, and any
  normalization. Multi-byte characters are copied whole because lines are
  copied as byte ranges.
- Line starts via native `Buffer.indexOf(0x0a, pos)` into a growable
  `Int32Array`; a start is recorded only when a byte follows the LF, which
  encodes the trailing-LF rule directly.
- One preallocated output buffer (`len`, or `len + 1` when the last line
  lacks LF); `data.copy` per line in reverse, each line carrying the LF
  that ended it; the extra LF is written right after the file's last line
  (which is first in the output). O(n) time/memory, no unshift/splice, no
  per-line writes, no recursion, no spreading lines into a call.
- `writeFileSync` before returning; no `process.exit` anywhere, so the
  answer is fully written before the program ends. Nothing is printed in
  grader mode.
- Deterministic: output is a pure function of the input bytes.

## Revision history

- v1: byte-by-byte JS scan, plain array of starts, `Buffer.concat` of ~1M
  subarray slices. Correct (43/43) but 1M lines took ~1.25s locally.
- v2 (current): native `indexOf` scan, `Int32Array` starts, single
  allocation + `data.copy`. Same 43/43, 1M lines ~0.46s, p2-largest
  10,000,000 bytes ~0.46s (cap 10s), p3-empty-lines ~0.36s (cap 7s).

## Test evidence (`node test.mjs`, local Node v24; grader is Node 22)

43 passed, 0 failed, byte-for-byte against an independent reference
implementation and, for the kit cases, the kit's own reference outputs:

- Contract examples: "", "\n", "\n\n", "a\n\n" -> "\na\n", "a\nb" and
  "a\nb\n" -> "b\na\n", "a\r\nb" -> "b\na\r\n" — all exact.
- Corners: CR at start/middle/alone, BOM first char and BOM alone, NUL and
  control bytes, U+2028/U+2029/U+0085 not breaks, blanks preserved,
  multi-byte/astral/combining, 13 and 23 LF, single char, single wide char.
- Determinism double-run identical; argv stdout mode exact.
- Scale: 1,000,000 lines ~0.46s; 999,996 empties + markers ~0.44s;
  2,000,000-byte single line ~0.22s; ~10,000,000 bytes mixed ~0.48s.
  (Local timings include ~0.2s Node startup on this VM.)
- All 16 kit public examples (ex1-ex3, s1-s8, p1-p5) byte-identical to the
  kit reference outputs, incl. p2-largest (10s cap) ~0.46s and
  p3-empty-lines (7s cap) ~0.36s.

## Final self-score

- Byte-exact reversal incl. trailing-LF/empty rules: pass (examples + kit).
- Only LF ends a line; CR/BOM/NUL/controls/U+2028 preserved: pass (bytes).
- Bounds 1M lines / 10MB / 2MB line / 999,996 empties: pass, O(n).
- Time caps: pass with >10x headroom on the largest local cases.
- Grader I/O contract, sync write, exit 0, no stdout in grader mode: pass.
- Determinism across runs: pass.
- LICENSE (MIT) at root, README with three linked badges: present.
- `.makefun/owner.json`: no requirement found in competition.yaml/kit.json
  (grep for "owner" empty); parent to add if the submit flow requires it.
