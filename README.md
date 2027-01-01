# PayloadShift

**[Open the local app](index.html)** · [Sample report](examples/review.md) · [MIT](LICENSE)

A webhook can return HTTP 200 and still leave your CRM blank. Compare the last working JSON with a new sample, then check which n8n expressions refer to fields that moved or disappeared.

[![PayloadShift comparing two webhook samples and reporting three potential breaks](preview.png)](https://aakashpro50.github.io/payloadshift/)

## Reproduce the example

Open the included index.html in a browser. The old mapping reads `$json.body.customer.email`. The new payload contains `contact` instead. The tool flags the missing email, a change from number to string and a SKU missing from one item. It reports the new contact field separately. Verify what the field means before changing a mapping.

1. Select **Clear** and paste or load two webhook JSON samples.
2. Choose **Load workflow JSON** and select a single exported n8n workflow. Alternatively, open **Check n8n expressions** and paste direct paths.
3. Select **Compare JSON**. Review the named steps under each change and download Markdown if needed. No account, API key or server is required.

## What do the node numbers mean?

In the [example workflow](examples/workflow.json), step #2 reads the email and total. Step #3 reads an item SKU. The numbers are the positions in the exported nodes array, starting at 1, including any skipped nodes. The [workflow report](examples/workflow-review.md) uses only those numbers. The browser shows the names locally.

The scanner checks enabled node parameters for literal `$json` paths and skips sticky notes. It never executes expressions or traces connections. Different branches can receive different input, so inspect the actual data at each matched step. A match is a reason to review a mapping. It does not prove a failure. Text in comments can also match. A workflow may contain at most 1,000 nodes, 300 direct references and 50,000 visited parameter values. Each input JSON file is limited to 1 MiB.

## Use in a build

From this directory with Node.js 22 or newer, run the following against synthetic examples. No package install is needed.

```sh
node cli.mjs examples/before.json examples/after.json examples/expressions.txt > review.md
```

To check the workflow directly, run this command instead.

```sh
node cli.mjs examples/before.json examples/after.json --workflow examples/workflow.json > workflow-review.md
```

Both examples intentionally exit with **1**. Pass only the two JSON paths if you do not use n8n.

| Exit | Meaning |
| --- | --- |
| 0 | No potential breaks detected. Informational differences may exist. |
| 1 | Review a missing field, changed type or newly inconsistent field. |
| 2 | Invalid arguments, input or file access problem. |

## What the comparison can tell you

- Values and key order are ignored. Arrays are grouped under `[*]`. A field present in only some object items is treated as optional in that sample.
- Empty arrays provide no evidence about item structure. A missing parent suppresses repetitive child warnings.
- Reference counts use simple literal `$json` paths, including dot notation, quoted keys and numeric indexes. Dynamic paths, arbitrary JavaScript and workflow context are outside the matcher. Text in comments may match. Expressions are never executed.
- Samples cannot establish a schema, prove a rename or guarantee compatibility. Check optional fields and business meaning manually.
- Input limits per sample are 1 MiB, 50,000 visited values, 5,000 distinct paths and 48 levels. The UI shows the first 200 changes. Markdown includes the complete result.

## Privacy

Processing happens locally. Reports omit scalar values and expression text. **Field names remain visible**, including any personal identifiers used as keys. Use synthetic data in public issues and review reports before sharing.

## Contribute

Run `node --test core.test.mjs`. Edit the comparison in `core.mjs` or the interface in `template.html`, then run `node build.mjs` and commit the rebuilt `index.html`. Include a small failing example in parser changes.

[Report a missed case](https://github.com/Aakashpro50/payloadshift/issues/new?title=PayloadShift%20case) with two invented samples, expected output and actual output. Never paste real customer data.

Built by [Akash Das](https://github.com/Aakashpro50). The [MIT license](LICENSE) applies to the contents of this folder only. For workflow handovers, see [FlowBrief](https://github.com/Aakashpro50/flowbrief).
