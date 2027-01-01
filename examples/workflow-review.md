# PayloadShift review

3 potential breaks across 4 changes.

- [Review] Missing at `$.body.customer.email` (string → —). Matching references: 1 · Nodes #2
- [Review] Now optional at `$.body.items[*].sku` (string → string). Matching references: 1 · Nodes #3
- [Review] Type change at `$.body.total` (number → string). Matching references: 1 · Nodes #2
- [Info] Added at `$.body.customer.contact` (— → string). Matching references: 0

Node numbers follow export order, starting at 1. Only direct $json paths in enabled node parameters were checked. Verify each node’s input manually.

Sample comparison only. Field names are included. Review before sharing.
