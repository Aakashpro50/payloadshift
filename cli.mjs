import { readFileSync } from "node:fs";
import { parse, compare, report, scanWorkflow } from "./core.mjs";
const [before, after, option, file, ...extra] = process.argv.slice(2);
const useWorkflow = option === "--workflow";
if (!before || !after || extra.length || (useWorkflow ? !file : file !== undefined)) {
  console.error("Usage: node cli.mjs before.json after.json [expressions.txt | --workflow workflow.json]");
  process.exitCode = 2;
} else {
  try {
    const read = (f) => readFileSync(f, "utf8");
    const rows = compare(
      parse(read(before)),
      parse(read(after)),
      option && !useWorkflow ? read(option) : "",
      useWorkflow ? scanWorkflow(parse(read(file))) : null,
    );
    process.stdout.write(report(rows));
    process.exitCode = rows.some((r) => r.risk) ? 1 : 0;
  } catch (e) {
    console.error(e.code ? "Cannot read input." : e.message);
    process.exitCode = 2;
  }
}
