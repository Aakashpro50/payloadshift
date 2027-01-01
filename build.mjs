import { readFileSync, writeFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const demo = ["before", "after"].map((n) =>
  JSON.parse(read("examples/" + n + ".json")),
);
demo.push(JSON.parse(read("examples/workflow.json")));
writeFileSync(
  new URL("index.html", import.meta.url),
  read("template.html")
    .replace("// CORE", () => read("core.mjs").replace(/^export /gm, ""))
    .replace(
      "// SAMPLE",
      () =>
        "const demo=" + JSON.stringify(demo).replaceAll("<", "\\u003c") + ";",
    ),
);
