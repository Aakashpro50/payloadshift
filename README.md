# PayloadShift

**[Compare two payloads](https://aakashpro50.github.io/payloadshift/)** · [Sample report](examples/review.md) · [MIT](LICENSE)

A webhook can return HTTP 200 and still leave your CRM blank. Compare the last working JSON with a new sample, then check which n8n expressions refer to fields that moved or disappeared.

[![PayloadShift comparing two webhook samples and reporting three potential breaks](preview.png)](https://aakashpro50.github.io/payloadshift/)

## Reproduce the example

Open the browser demo. The old mapping reads `$json.body.customer.email`. The new payload contains `contact` instead. The tool flags the missing email, a change from number to string and a SKU missing from one item. It reports the new contact field separately. Verify what the field means before changing a mapping.

Use **Load file** or paste two JSON samples. Replace the example expression with your own, or clear it. Click **Compare JSON**, then download the Markdown review. No account, API key or server is required. Save [index.html](https://raw.githubusercontent.com/Aakashpro50/Aakashpro50.github.io/main/payloadshift/index.html) to run offline.

## Use in a build

From this directory with Node.js 22 or newer, run the following against synthetic examples. No package install is needed.

```sh
node cli.mjs examples/before.json examples/after.json examples/expressions.txt > review.md
```

The example intentionally exits with **1**. Pass only the two JSON paths if you do not use n8n.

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

[Report a missed case](https://github.com/Aakashpro50/Aakashpro50.github.io/issues/new?title=PayloadShift%20case) with two invented samples, expected output and actual output. Never paste real customer data.

Built by [Akash Das](https://github.com/Aakashpro50). The [MIT license](LICENSE) applies to the contents of this folder only. For workflow handovers, see [FlowBrief](../n8n-flowbrief/).
