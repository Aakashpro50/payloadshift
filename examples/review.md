# PayloadShift review

3 potential breaks across 4 changes.

- [Review] Missing at `$.body.customer.email` (string → —). Matching references: 1
- [Review] Now optional at `$.body.items[*].sku` (string → string). Matching references: 0
- [Review] Type change at `$.body.total` (number → string). Matching references: 0
- [Info] Added at `$.body.customer.contact` (— → string). Matching references: 0

Sample comparison only. Field names are included. Review before sharing.
