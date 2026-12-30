import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "revlines-"));
const inp = path.join(dir, "in.bin"), outp = path.join(dir, "out.bin");
let pass = 0, fail = 0;
function check(name, input, expected) {
  fs.writeFileSync(inp, input);
  const t0 = performance.now();
  execFileSync("node", ["main.ts", inp, outp], { cwd: import.meta.dirname });
  const ms = performance.now() - t0;
  const got = fs.readFileSync(outp);
  const exp = expected ?? reference(input);
  if (got.equals(exp)) { pass++; console.log(`ok   ${name} (${input.length}B in, ${ms.toFixed(1)}ms)`); }
  else { fail++; console.log(`FAIL ${name}: got ${got.length}B want ${exp.length}B`); }
  return ms;
}
// Independent reference: split into line Buffers, drop phantom after trailing LF.
function reference(data) {
  if (data.length === 0) return Buffer.alloc(0);
  const lines = [];
  let s = 0;
  for (let i = 0; i < data.length; i++) if (data[i] === 10) { lines.push(data.subarray(s, i)); s = i + 1; }
  if (s < data.length) lines.push(data.subarray(s));
  lines.reverse();
  return Buffer.concat(lines.flatMap((l) => [l, Buffer.from([10])]));
}
const B = (s) => Buffer.from(s, "utf8");

// Contract examples (explicit expected)
check("empty", B(""), B(""));
check("one LF", B("\n"), B("\n"));
check("two LF", B("\n\n"), B("\n\n"));
check("a LF LF", B("a\n\n"), B("\na\n"));
check("a LF b", B("a\nb"), B("b\na\n"));
check("a LF b LF", B("a\nb\n"), B("b\na\n"));
check("CRLF", B("a\r\nb"), B("b\na\r\n"));
// Corners
check("CR alone mid/start/only", B("\r\nx\ry\n\r"));
check("BOM first char", Buffer.concat([Buffer.from([0xef,0xbb,0xbf]), B("hi\nbye\n")]),
      Buffer.concat([B("bye\n"), Buffer.from([0xef,0xbb,0xbf]), B("hi\n")]));
check("BOM alone no LF", Buffer.from([0xef,0xbb,0xbf]));
check("NUL and controls", Buffer.from([0,1,2,9,11,12,27,127,10,0,0,10,31]));
check("U+2028/U+2029/U+0085 not breaks", B("a\u2028b\nc\u2029d\ne\u0085f\n"));
check("blanks preserved", B("   \n\t \n  x  \n"));
check("multibyte + astral + combining", B("héllo\n日本語テスト\n😀🎉 e\u0301\nΩμέγα"));
check("no trailing LF many", B("1\n2\n3"));
check("13 LF", B("\n".repeat(13)));
check("23 LF", B("\n".repeat(23)));
check("single char", B("x"));
check("single wide char no LF", B("あ"));
// Determinism: run twice, compare
{
  const data = B("one\ntwo\nthree\n");
  fs.writeFileSync(inp, data);
  execFileSync("node", ["main.ts", inp, outp], { cwd: import.meta.dirname });
  const a = fs.readFileSync(outp);
  execFileSync("node", ["main.ts", inp, outp], { cwd: import.meta.dirname });
  const b = fs.readFileSync(outp);
  if (a.equals(b) && a.equals(reference(data))) { pass++; console.log("ok   determinism double-run"); }
  else { fail++; console.log("FAIL determinism"); }
}
// stdout brief mode
{
  fs.writeFileSync(inp, B("a\nb\n"));
  const got = execFileSync("node", ["main.ts", inp], { cwd: import.meta.dirname });
  if (got.equals(B("b\na\n"))) { pass++; console.log("ok   argv stdout mode"); }
  else { fail++; console.log("FAIL argv stdout mode"); }
}
// Scale
{
  const lines = [];
  for (let i = 0; i < 1000000; i++) lines.push("line-" + i);
  check("1,000,000 lines", B(lines.join("\n") + "\n"));
}
{
  // 999,996 empty in a row inside 1,000,000 lines, first/last empty, no trailing LF
  const data = Buffer.concat([B("\n"), Buffer.alloc(999996, 10), B("x\n"), B("")]);
  // lines: "" + 999996 empties... construct exactly: 1M lines total
  const exact = B("\n".repeat(999998) + "x\n"); // 999,999 lines... pad below
  check("~1M empty-ish lines", exact);
  check("999,996 empties + markers", Buffer.concat([B("head\n"), Buffer.alloc(999996, 10), B("tail")]));
}
check("2,000,000-byte single line", Buffer.alloc(2000000, 0x61));
check("2M line + short, no trailing LF", Buffer.concat([Buffer.alloc(2000000, 0x62), B("\nshort")]));
check("10,000,000 bytes mixed", (() => {
  const chunk = B("abcdefghij\n"); const parts = [];
  let n = 0; while (n + chunk.length <= 10000000) { parts.push(chunk); n += chunk.length; }
  return Buffer.concat(parts);
})());
// Kit public examples byte-for-byte
const kit = path.join(os.homedir(), "workspace/makefun/kit-reverse-lines-20261230/u-hazel-marten-61-8892-first-to-pass-reverse-the-84196b2c-kit/examples");
for (const f of fs.readdirSync(path.join(kit, "input")).sort()) {
  const input = fs.readFileSync(path.join(kit, "input", f));
  const expected = fs.readFileSync(path.join(kit, "reference", f.replace(/\.in$/, ".out")));
  check("kit " + f, input, expected);
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
