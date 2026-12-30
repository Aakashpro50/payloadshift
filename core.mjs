// Paths are token arrays. A null token represents every item in an array.
const key = JSON.stringify;
const label = (path) =>
  "$" +
  path
    .map((k) =>
      k === null
        ? "[*]"
        : /^[A-Za-z_$][\w$]*$/.test(k)
          ? "." + k
          : "[" + JSON.stringify(k) + "]",
    )
    .join("");
export function parse(text) {
  if (new TextEncoder().encode(text).length > 1048576)
    throw Error("Use a JSON sample up to 1 MiB.");
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("Invalid JSON. Check commas, quotes and brackets.");
  }
}
function shape(value) {
  const map = new Map();
  let count = 0;
  function walk(v, path) {
    if (++count > 50000 || path.length > 48 || map.size > 5000)
      throw Error("Sample too complex. Use fewer fields or items.");
    const type = v === null ? "null" : Array.isArray(v) ? "array" : typeof v;
    const k = key(path);
    if (k.length > 1024) throw Error("Field path too long.");
    const row = map.get(k) ?? { path, types: new Set(), count: 0, objects: 0 };
    row.types.add(type);
    row.count++;
    map.set(k, row);
    if (type === "object") {
      row.objects++;
      for (const [name, child] of Object.entries(v))
        walk(child, [...path, name]);
    } else if (type === "array")
      for (const item of v) walk(item, [...path, null]);
  }
  walk(value, []);
  return map;
}
// Only direct literal $json paths. Never evaluate supplied expressions.
function references(source) {
  if (source.length > 50000)
    throw Error("Paste up to 50,000 characters of expressions.");
  const refs = [];
  const step =
    /(?:\?\.|\.)([a-zA-Z_$][\w$]*)|(?:\?\.)?\[(?:(\d+)|"([^"\\]*)"|'([^'\\]*)')\]/y;
  for (const match of source.matchAll(/\$json\b/g)) {
    step.lastIndex = match.index + 5;
    const path = [];
    let m;
    while ((m = step.exec(source))) path.push(m[1] ?? m[3] ?? m[4] ?? null);
    if (path.length) refs.push(path);
    if (refs.length > 300) throw Error("Use at most 300 references.");
  }
  return refs;
}
export function compare(before, after, expressions = "") {
  const a = shape(before),
    b = shape(after),
    refs = references(expressions);
  const changes = [],
    skipped = new Set();
  const types = (row) => (row ? [...row.types].sort().join(" | ") : "—");
  const optional = (map, row) =>
    row.path.length &&
    row.path.at(-1) !== null &&
    row.count < map.get(key(row.path.slice(0, -1))).objects;
  const entries = [...new Set([...a.keys(), ...b.keys()])].sort(
    (x, y) => x.length - y.length,
  );
  for (const k of entries) {
    const old = a.get(k),
      now = b.get(k),
      path = (old || now).path;
    const parent = key(path.slice(0, -1));
    if (path.length && skipped.has(parent)) {
      skipped.add(k);
      continue;
    }
    let kind;
    if (!old || !now) {
      skipped.add(k);
      kind =
        path.at(-1) === null
          ? "Array evidence"
          : !old
            ? "Added"
            : optional(a, old)
              ? "Optional absent"
              : "Missing";
    } else if (types(old) !== types(now)) {
      kind = "Type change";
      if (
        ![...old.types].some(
          (t) => now.types.has(t) && ["array", "object"].includes(t),
        )
      )
        skipped.add(k);
    } else if (optional(a, old) !== optional(b, now))
      kind = optional(b, now) ? "Now optional" : "Now consistent";
    if (!kind) continue;
    const risk = ["Missing", "Type change", "Now optional"].includes(kind);
    const hits = refs.filter((ref) =>
      path.every((part, i) => ref[i] === part),
    ).length;
    changes.push({
      kind,
      path: label(path),
      before: types(old),
      after: types(now),
      risk,
      hits,
    });
  }
  return changes.sort(
    (x, y) =>
      Number(y.risk) - Number(x.risk) ||
      y.hits - x.hits ||
      x.path.localeCompare(y.path, "en"),
  );
}
export function report(changes) {
  const safe = (s) =>
    s.replace(
      /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069`]/g,
      (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"),
    );
  return [
    "# PayloadShift review",
    "",
    changes.filter((c) => c.risk).length +
      " potential breaks across " +
      changes.length +
      " changes.",
    "",
    ...changes.map(
      (c) =>
        "- [" +
        (c.risk ? "Review" : "Info") +
        "] " +
        c.kind +
        " at `" +
        safe(c.path) +
        "` (" +
        c.before +
        " → " +
        c.after +
        "). Matching references: " +
        c.hits,
    ),
    "",
    "Sample comparison only. Field names are included. Review before sharing.",
    "",
  ].join("\n");
}
