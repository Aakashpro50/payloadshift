import { readFileSync } from "node:fs";
import { parse, compare, report } from "./core.mjs";
const args = process.argv.slice(2);
if (args.length < 2 || args.length > 3) {
  console.error("Usage: node cli.mjs before.json after.json [expressions.txt]");
  process.exitCode = 2;
} else
  try {
    const read = (f) => readFileSync(f, "utf8");
    const rows = compare(
      parse(read(args[0])),
      parse(read(args[1])),
      args[2] ? read(args[2]) : "",
    );
    process.stdout.write(report(rows));
    process.exitCode = rows.some((r) => r.risk) ? 1 : 0;
  } catch (e) {
    console.error(e.code ? "Cannot read input." : e.message);
    process.exitCode = 2;
  }
