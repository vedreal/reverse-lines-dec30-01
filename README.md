# Reverse the lines of a file

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/vedreal/reverse-lines-dec30-01/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c/vedreal/reverse-lines-dec30-01/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c)

Entry for the make.fun bounty "First to pass: reverse the lines of a file".

`main.ts` is a plain-JavaScript Node 22 program (built-in modules only) that
writes the lines of a text file in reverse order, byte for byte.

## How it works

- The whole input is read as a raw `Buffer` and never decoded to text, so a
  leading U+FEFF, NUL and control characters, carriage returns and multi-byte
  UTF-8 all survive unchanged.
- Only LF (`0x0A`) ends a line. Line-start offsets are found with the native
  byte search (`Buffer.indexOf`) and kept in a growable `Int32Array`. A
  trailing LF ends the last line and does not start an extra empty one.
- The output is a single preallocated buffer (input length, plus one byte
  when the last line has no LF); each line is copied into it in reverse
  order together with the LF that ended it, and the file's last line gets an
  LF appended if it lacked one. An empty input produces an empty output.
- This is O(n) in time and memory: no per-line writes, no quadratic list
  operations, no recursion.

## Running

Grader mode (no arguments): reads the only `/input/<id>.in` file and writes
`/output/<id>.out` synchronously before exiting.

Brief mode: `node main.ts <input-file>` writes the result to stdout;
`node main.ts <input-file> <output-file>` writes it to that file.

`test.mjs` checks the program against an independent reference and the kit's
public examples, including 1,000,000-line and 2,000,000-byte-line cases.

## License

MIT, see `LICENSE`.
