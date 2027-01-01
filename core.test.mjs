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

import { scanWorkflow } from "./core.mjs";
const makeNode = (parameters, extra = {}) => ({
  type: "n8n-nodes-base.set", name: "HiddenName", parameters, ...extra
});
const scan = (...nodes) => scanWorkflow({ nodes });
const check = (...nodes) => compare({ a: 1 }, {}, "", scan(...nodes))[0];

test("repeated nested matches count separately but group by node", () => {
  const row = check(makeNode({ x: ["={{ $json.a }}", { y: "$json['a']" }] }),
    makeNode({ z: "$json?.a" }));
  assert.equal(row.hits, 3);
  assert.deepEqual(row.nodes, [1, 2]);
});
test("skip disabled nodes and notes while retaining original positions", () => {
  const values = { key: "$json.a" };
  assert.deepEqual(check(makeNode(values, { disabled: true }),
    makeNode(values, { type: "n8n-nodes-base.stickyNote" }), makeNode(values)).nodes, [3]);
});
test("credentials and pinned data never contribute references", () => {
  const data = { key: "$json.a" };
  assert.equal(scanWorkflow({ nodes: [makeNode({}, { credentials: data, name: "$json.a" })],
    pinData: data }).refs.length, 0);
});
test("workflow report omits names, expressions and values", () => {
  const md = report([check(makeNode({ v: "={{ $json.a + 'PRIVATE' }}" }))]);
  assert.match(md, /#1/);
  assert.doesNotMatch(md, /HiddenName|PRIVATE|\$json\.a/);
});
test("workflow matches remain isolated from manual input", () => {
  const row = compare({ a: 1 }, {}, "$json.a", scan(makeNode({})))[0];
  assert.equal(row.hits, 0);
});
test("reject malformed or empty workflow", () => {
  for (const item of [null, {}, {nodes: []}, {nodes: [null]}, {nodes: [{}]}])
    assert.throws(() => scanWorkflow(item), /node/);
});
test("cap node count", () => assert.throws(
  () => scanWorkflow({nodes: Array(1001).fill(makeNode({}))}), /1,000/));
test("cap references across all nodes", () => assert.throws(
  () => scan(makeNode({v:"$json.a ".repeat(300)}),makeNode({v:"$json.b"})), /300/));
test("path limit applies to final entry", () => {
  const data = Object.fromEntries(Array.from({length:4999}, (_,i)=>[i,i]));
  assert.doesNotThrow(()=>compare(data, data));
  assert.throws(()=>compare({...data, extra:0},{}), /complex/);
});
for (const [file, status] of [["workflow.json",1], ["before.json",2], ["",2]]) {
  test("CLI --workflow " + (file || "missing argument"), () => {
    const result = spawnSync(process.execPath,
      ["cli.mjs","examples/before.json","examples/after.json","--workflow",
       ...(file ? ["examples/"+file] : [])],
      {cwd: fileURLToPath(new URL(".", import.meta.url)),encoding:"utf8"});
    assert.equal(result.status,status);
    if (status===1) {
      assert.match(result.stdout, /#2/);
      assert.doesNotMatch(result.stdout,/Prepare CRM record/);
    } else assert.equal(result.stdout, "");
  });
}
