/**
 * A small, well-tested MongoDB query subset used by the local development
 * store so that application services can use identical query documents against
 * MongoDB Atlas (production) and the persistent local store (development).
 *
 * Supported filters: equality, $eq $ne $in $nin $gt $gte $lt $lte $exists
 * $regex $all $elemMatch $size $not, plus $and / $or / $nor, and dotted paths.
 * Supported updates: $set $unset $inc $push $addToSet $pull $setOnInsert.
 */

export type QueryValue = unknown;
export type Filter = Record<string, QueryValue>;
export type Update = Record<string, unknown>;

export type Doc = Record<string, any>;

function getPath(doc: Doc, path: string): unknown {
  if (!path.includes(".")) return doc[path];
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc == null || typeof acc !== "object") return undefined;
    return (acc as Doc)[key];
  }, doc);
}

function setPath(doc: Doc, path: string, value: unknown) {
  const parts = path.split(".");
  let cursor: Doc = doc;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const key = parts[i];
    if (typeof cursor[key] !== "object" || cursor[key] === null) cursor[key] = {};
    cursor = cursor[key] as Doc;
  }
  cursor[parts[parts.length - 1]] = value;
}

function unsetPath(doc: Doc, path: string) {
  const parts = path.split(".");
  let cursor: Doc = doc;
  for (let i = 0; i < parts.length - 1; i += 1) {
    const next = cursor[parts[i]];
    if (next == null || typeof next !== "object") return;
    cursor = next as Doc;
  }
  delete cursor[parts[parts.length - 1]];
}

/** Total order across Date, string (ISO), number and boolean values. */
export function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  const toComparable = (value: unknown): number | string | boolean => {
    if (value instanceof Date) return value.getTime();
    if (typeof value === "string") {
      const parsed = Date.parse(value);
      // ISO-ish date strings compare as instants so Date filters work.
      if (!Number.isNaN(parsed) && /^\d{4}-\d{2}-\d{2}/.test(value)) return parsed;
      return value;
    }
    if (typeof value === "number" || typeof value === "boolean") return value;
    return JSON.stringify(value);
  };
  const left = toComparable(a);
  const right = toComparable(b);
  if (typeof left === "number" && typeof right === "number") return left - right;
  if (typeof left === "boolean" || typeof right === "boolean") {
    return Number(left) - Number(right);
  }
  return String(left).localeCompare(String(right));
}

function valueIn(candidate: unknown, list: unknown[]): boolean {
  return list.some((entry) => compareValues(candidate, entry) === 0);
}

function matchOperator(value: unknown, operator: string, operand: unknown): boolean {
  switch (operator) {
    case "$eq":
      return compareValues(value, operand) === 0;
    case "$ne":
      return compareValues(value, operand) !== 0;
    case "$in":
      return Array.isArray(operand) && valueIn(value, operand);
    case "$nin":
      return Array.isArray(operand) && !valueIn(value, operand);
    case "$gt":
      return value != null && compareValues(value, operand) > 0;
    case "$gte":
      return value != null && compareValues(value, operand) >= 0;
    case "$lt":
      return value != null && compareValues(value, operand) < 0;
    case "$lte":
      return value != null && compareValues(value, operand) <= 0;
    case "$exists":
      return operand ? value !== undefined : value === undefined;
    case "$regex": {
      if (typeof value !== "string") return false;
      const pattern = operand instanceof RegExp ? operand : new RegExp(String(operand), "i");
      return pattern.test(value);
    }
    case "$all":
      return Array.isArray(value) && Array.isArray(operand) && operand.every((v) => valueIn(v, value));
    case "$size":
      return Array.isArray(value) && value.length === Number(operand);
    case "$elemMatch":
      return (
        Array.isArray(value) &&
        value.some((entry) =>
          typeof entry === "object" && entry !== null
            ? matchesFilter(entry as Doc, operand as Filter)
            : matchOperator(entry, "$eq", operand),
        )
      );
    case "$not":
      return operand && typeof operand === "object"
        ? !matchesFilter({ __value: value }, { __value: operand as Filter })
        : compareValues(value, operand) !== 0;
    default:
      return false;
  }
}

function matchField(value: unknown, condition: unknown): boolean {
  if (condition instanceof RegExp) {
    return typeof value === "string" && condition.test(value);
  }
  if (condition !== null && typeof condition === "object" && !(condition instanceof Date) && !Array.isArray(condition)) {
    const entries = Object.entries(condition as Record<string, unknown>);
    const isOperatorDoc = entries.every(([key]) => key.startsWith("$"));
    if (isOperatorDoc && entries.length > 0) {
      return entries.every(([operator, operand]) => matchOperator(value, operator, operand));
    }
  }
  if (Array.isArray(value) && !Array.isArray(condition)) {
    return value.some((entry) => compareValues(entry, condition) === 0);
  }
  return compareValues(value, condition) === 0;
}

export function matchesFilter(doc: Doc, filter?: Filter | null): boolean {
  if (!filter) return true;
  return Object.entries(filter).every(([key, condition]) => {
    if (key === "$and") {
      return Array.isArray(condition) && condition.every((sub) => matchesFilter(doc, sub as Filter));
    }
    if (key === "$or") {
      return Array.isArray(condition) && condition.some((sub) => matchesFilter(doc, sub as Filter));
    }
    if (key === "$nor") {
      return Array.isArray(condition) && !condition.some((sub) => matchesFilter(doc, sub as Filter));
    }
    if (key === "$not") {
      return !matchesFilter(doc, condition as Filter);
    }
    return matchField(getPath(doc, key), condition);
  });
}

export function applyUpdate(doc: Doc, update: Update, isInsert = false): Doc {
  const hasOperators = Object.keys(update).some((key) => key.startsWith("$"));
  if (!hasOperators) {
    const next = { ...(update as Doc) };
    if (doc._id) next._id = doc._id;
    return next;
  }
  const next = structuredClone(doc);
  for (const [key, value] of Object.entries(update)) {
    switch (key) {
      case "$set":
        Object.entries(value as Doc).forEach(([path, val]) => setPath(next, path, val));
        break;
      case "$setOnInsert":
        if (isInsert) Object.entries(value as Doc).forEach(([path, val]) => setPath(next, path, val));
        break;
      case "$unset":
        Object.keys(value as Doc).forEach((path) => unsetPath(next, path));
        break;
      case "$inc":
        Object.entries(value as Doc).forEach(([path, val]) => {
          const current = getPath(next, path);
          setPath(next, path, (typeof current === "number" ? current : 0) + Number(val));
        });
        break;
      case "$push":
        Object.entries(value as Doc).forEach(([path, val]) => {
          const current = getPath(next, path);
          const list = Array.isArray(current) ? [...current] : [];
          if (val && typeof val === "object" && "$each" in (val as Doc)) {
            list.push(...((val as Doc).$each as unknown[]));
          } else {
            list.push(val);
          }
          setPath(next, path, list);
        });
        break;
      case "$addToSet":
        Object.entries(value as Doc).forEach(([path, val]) => {
          const current = getPath(next, path);
          const list = Array.isArray(current) ? [...current] : [];
          const candidates =
            val && typeof val === "object" && "$each" in (val as Doc) ? ((val as Doc).$each as unknown[]) : [val];
          candidates.forEach((candidate) => {
            if (!valueIn(candidate, list)) list.push(candidate);
          });
          setPath(next, path, list);
        });
        break;
      case "$pull":
        Object.entries(value as Doc).forEach(([path, val]) => {
          const current = getPath(next, path);
          if (!Array.isArray(current)) return;
          setPath(
            next,
            path,
            current.filter((entry) => !matchField(entry, val)),
          );
        });
        break;
      default:
        break;
    }
  }
  return next;
}

export function applyProjection(doc: Doc, projection?: Record<string, 0 | 1> | null): Doc {
  if (!projection) return doc;
  const entries = Object.entries(projection);
  const including = entries.some(([, flag]) => flag === 1);
  if (including) {
    const next: Doc = { _id: doc._id };
    entries.forEach(([key, flag]) => {
      if (flag === 1) next[key] = getPath(doc, key);
    });
    if (projection._id === 0) delete next._id;
    return next;
  }
  const next = { ...doc };
  entries.forEach(([key, flag]) => {
    if (flag === 0) unsetPath(next, key);
  });
  return next;
}

export function sortDocs<T extends Doc>(docs: T[], sort?: Record<string, 1 | -1> | null): T[] {
  if (!sort) return docs;
  const entries = Object.entries(sort);
  return [...docs].sort((a, b) => {
    for (const [field, direction] of entries) {
      const result = compareValues(getPath(a, field), getPath(b, field));
      if (result !== 0) return direction === 1 ? result : -result;
    }
    return 0;
  });
}

export function isDuplicateKeyError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: number; message?: string };
  return err.code === 11000 || Boolean(err.message?.includes("E11000")) || err.code === 409;
}
