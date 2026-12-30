import test from "node:test";
import assert from "node:assert/strict";
import { compare, parse, report } from "./core.mjs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const one = (...args) => compare(...args)[0];
test("ignores changes in values and key order", () =>
  assert.deepEqual(compare({ a: 1, b: "A" }, { b: "B", a: 2 }), []));
test("added fields", () => assert.equal(one({}, { a: 1 }).risk, false));
test("missing parent collapses subtree", () =>
  assert.equal(compare({ a: { b: 1 } }, {}).length, 1));
test("null is a type", () => assert.equal(one(null, 1).before, "null"));
test("nested array partial presence", () =>
  assert.equal(one([{ a: 1 }], [{ a: 3 }, {}]).kind, "Now optional"));
test("empty array is inconclusive", () =>
  assert.equal(one([{ a: 1 }], []).risk, false));
test("empty objects", () => assert.equal(compare({}, {}).length, 0));
test("mixed types in arrays", () =>
  assert.equal(one([1, "a"], [1]).kind, "Type change"));
test("bracket keys and array indexing", () =>
  assert.equal(
    one({ "x.y": [{ z: 3 }] }, { "x.y": [{}] }, "$json['x.y'][0].z").hits,
    1,
  ));
test("removed parent affects descendants", () =>
  assert.equal(
    one({ body: { a: 1 } }, {}, "$json.body.a $json?.body.a").hits,
    2,
  ));
test("distinct paths", () =>
  assert.equal(one({ abc: true }, {}, "$json.abcd").hits, 0));
test("proto keys", () =>
  assert.equal(one(parse('{"__proto__":3}'), {}).path, "$.__proto__"));
test("values and expressions omitted", () =>
  assert.doesNotMatch(
    report(compare({ x: "SECRET" }, { x: 4 }, "$json.x + SECRET")),
    /SECRET/,
  ));
test("escape ticks for Markdown", () =>
  assert.ok(report(compare({ "`": 1 }, {})).includes("\\u0060")));
test("malformed input", () =>
  assert.throws(() => parse("abc"), /Invalid JSON/));
test("size limit", () =>
  assert.throws(() => parse("x".repeat(1048577)), /MiB/));
test("deep objects rejected", () =>
  assert.throws(
    () => compare(parse("[".repeat(50) + "1" + "]".repeat(50)), {}),
    /complex/,
  ));
for (const [arg, status] of [
  ["before.json", 0],
  ["after.json", 1],
  ["invalid.json", 2],
])
  test("CLI status " + status, () => {
    const result = spawnSync(
      process.execPath,
      ["cli.mjs", "examples/before.json", "examples/" + arg],
      { cwd: fileURLToPath(new URL(".", import.meta.url)) },
    );
    assert.equal(result.status, status);
  });
