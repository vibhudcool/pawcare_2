import mongoose from "mongoose";

import { UNIQUE_INDEXES, type CollectionName, type UniqueIndex } from "./collections";
import { flushLocalDatabase, getLocalDatabase, markLocalDirty } from "./local-store";
import {
  applyProjection,
  applyUpdate,
  isDuplicateKeyError,
  matchesFilter,
  sortDocs,
  type Doc,
  type Filter,
  type Update,
} from "./query";

export type FindOptions = {
  sort?: Record<string, 1 | -1>;
  limit?: number;
  skip?: number;
  projection?: Record<string, 0 | 1>;
};

export type UpdateOptions = {
  upsert?: boolean;
  returnDocument?: "before" | "after";
};

export type AggregateGroup = {
  by: string | string[];
  count?: boolean;
  sum?: { field: string; as?: string };
};

export class DuplicateRecordError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DuplicateRecordError";
  }
}

let mongoConnection: Promise<typeof mongoose> | null = null;

export function isMongoEnabled(): boolean {
  return Boolean(process.env.MONGODB_URI?.trim());
}

export function backendName(): "mongodb" | "local" {
  return isMongoEnabled() ? "mongodb" : "local";
}

export async function connectToDatabase(): Promise<void> {
  if (!isMongoEnabled()) return;
  if (!mongoConnection) {
    mongoose.set("strictQuery", true);
    mongoConnection = mongoose.connect(process.env.MONGODB_URI as string, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
      // Mongoose keeps a single global connection and reuses it across
      // hot reloads / serverless invocations.
      bufferCommands: false,
    });
  }
  await mongoConnection;
}

export async function getMongoDb() {
  await connectToDatabase();
  const db = mongoose.connection.db;
  if (!db) throw new Error("MongoDB connection is not ready");
  return db;
}

/** Collections owned by Better Auth: its adapters tag rows with `id` only. */
const ADAPTER_TABLES = new Set<string>(["user", "session", "account", "verification", "twoFactor"]);

function collection(name: CollectionName): Doc[] {
  const db = getLocalDatabase();
  if (!db[name]) db[name] = [];
  const rows = db[name];
  // Mirror Better Auth's `id` onto `_id` so the rest of the app can use one
  // primary-key convention (findById, room membership lookups, admin updates).
  if (ADAPTER_TABLES.has(name as string)) {
    for (const row of rows) {
      if (row._id === undefined && row.id) row._id = row.id;
    }
  }
  return rows;
}

function assertUnique(name: CollectionName, next: Doc, existingId: string | undefined) {
  const indexes = UNIQUE_INDEXES[name];
  if (!indexes?.length) return;
  const rows = collection(name);
  // Documents created by third-party adapters (Better Auth's memory adapter)
  // carry `id` instead of `_id`, so compare ids defensively — otherwise a row
  // clashes with itself on every update.
  const skipId = existingId === undefined ? null : String(existingId);
  const isSelf = (row: Doc) => skipId !== null && String(row._id ?? "") === skipId;
  for (const index of indexes) {
    const candidate = index.fields.map((field) => next[field] ?? "__unset__");
    // Partial documents (e.g. an invitation before it is claimed) may leave a
    // compound part unset; those rows are not indexed by MongoDB either.
    const complete = index.fields.every((field) => next[field] !== undefined && next[field] !== null);
    if (!complete) continue;
    const clash = rows.find(
      (row) =>
        !isSelf(row) &&
        index.fields.every((field, position) => String(row[field] ?? "__unset__") === String(candidate[position])),
    );
    if (clash) {
      throw new DuplicateRecordError(
        `Duplicate value for unique index ${index.name} on ${name}: ${index.fields.join(", ")}`,
      );
    }
  }
}

export class Repo<T extends Doc> {
  constructor(public readonly name: CollectionName) {}

  private get useMongo(): boolean {
    return isMongoEnabled();
  }

  async insert(doc: T): Promise<T> {
    const record = { ...doc } as Doc;
    if (!record._id) record._id = crypto.randomUUID();
    if (!record.createdAt) record.createdAt = new Date();
    if (!record.updatedAt) record.updatedAt = new Date();
    if (this.useMongo) {
      const db = await getMongoDb();
      try {
        await db.collection(this.name).insertOne({ ...record });
      } catch (error) {
        if (isDuplicateKeyError(error)) throw new DuplicateRecordError(`Duplicate record in ${this.name}`);
        throw error;
      }
      return record as T;
    }
    assertUnique(this.name, record, undefined);
    collection(this.name).push(record);
    markLocalDirty();
    return record as T;
  }

  async insertMany(docs: T[]): Promise<T[]> {
    const inserted: T[] = [];
    for (const doc of docs) inserted.push(await this.insert(doc));
    return inserted;
  }

  async findById(id: string): Promise<T | null> {
    return this.findOne({ _id: id } as Filter);
  }

  async findOne(filter: Filter = {}, options: FindOptions = {}): Promise<T | null> {
    if (this.useMongo) {
      const db = await getMongoDb();
      const doc = await db
        .collection(this.name)
        .findOne(filter, {
          sort: options.sort as never,
          skip: options.skip,
          projection: options.projection as never,
        });
      return (doc as T | null) ?? null;
    }
    const rows = collection(this.name).filter((row) => matchesFilter(row, filter));
    const sorted = sortDocs(rows, options.sort);
    const first = sorted[options.skip ?? 0];
    return first ? (applyProjection(structuredClone(first), options.projection) as T) : null;
  }

  async find(filter: Filter = {}, options: FindOptions = {}): Promise<T[]> {
    if (this.useMongo) {
      const db = await getMongoDb();
      let cursor = db.collection(this.name).find(filter, {
        sort: options.sort as never,
        skip: options.skip,
        limit: options.limit,
        projection: options.projection as never,
      });
      if (options.limit) cursor = cursor.limit(options.limit);
      if (options.skip) cursor = cursor.skip(options.skip);
      return (await cursor.toArray()) as unknown as T[];
    }
    let rows = collection(this.name).filter((row) => matchesFilter(row, filter));
    const sorted = sortDocs(rows, options.sort);
    const start = options.skip ?? 0;
    const sliced = options.limit ? sorted.slice(start, start + options.limit) : sorted.slice(start);
    return sliced.map((row) => applyProjection(structuredClone(row), options.projection) as T);
  }

  async count(filter: Filter = {}): Promise<number> {
    if (this.useMongo) {
      const db = await getMongoDb();
      return db.collection(this.name).countDocuments(filter);
    }
    return collection(this.name).filter((row) => matchesFilter(row, filter)).length;
  }

  async exists(filter: Filter = {}): Promise<boolean> {
    const doc = await this.findOne(filter, { projection: { _id: 1 } });
    return Boolean(doc);
  }

  async updateOne(filter: Filter, update: Update, options: UpdateOptions = {}): Promise<T | null> {
    if (this.useMongo) {
      const db = await getMongoDb();
      try {
        const result = await db.collection(this.name).findOneAndUpdate(filter, update, {
          upsert: options.upsert,
          returnDocument: options.returnDocument ?? "after",
        });
        return (result as unknown as T | null) ?? null;
      } catch (error) {
        if (isDuplicateKeyError(error)) throw new DuplicateRecordError(`Duplicate record in ${this.name}`);
        throw error;
      }
    }
    const rows = collection(this.name);
    const index = rows.findIndex((row) => matchesFilter(row, filter));
    if (index === -1) {
      if (!options.upsert) return null;
      const base = applyUpdate({} as Doc, update, true) as Doc;
      const now = new Date();
      const record: Doc = { _id: crypto.randomUUID(), createdAt: now, updatedAt: now, ...base };
      assertUnique(this.name, record, undefined);
      rows.push(record);
      markLocalDirty();
      return record as T;
    }
    const before = structuredClone(rows[index]);
    const next = applyUpdate(rows[index], update, false) as Doc;
    next.updatedAt = next.updatedAt ?? new Date();
    assertUnique(this.name, next, String(rows[index]._id ?? ""));
    rows[index] = next;
    markLocalDirty();
    return (options.returnDocument === "before" ? before : next) as T;
  }

  async updateMany(filter: Filter, update: Update): Promise<number> {
    if (this.useMongo) {
      const db = await getMongoDb();
      const result = await db.collection(this.name).updateMany(filter, update);
      return result.modifiedCount;
    }
    const rows = collection(this.name);
    let modified = 0;
    rows.forEach((row, index) => {
      if (!matchesFilter(row, filter)) return;
      rows[index] = applyUpdate(row, update, false) as Doc;
      modified += 1;
    });
    if (modified) markLocalDirty();
    return modified;
  }

  async deleteOne(filter: Filter): Promise<number> {
    if (this.useMongo) {
      const db = await getMongoDb();
      const result = await db.collection(this.name).deleteOne(filter);
      return result.deletedCount;
    }
    const rows = collection(this.name);
    const index = rows.findIndex((row) => matchesFilter(row, filter));
    if (index === -1) return 0;
    rows.splice(index, 1);
    markLocalDirty();
    return 1;
  }

  async deleteMany(filter: Filter = {}): Promise<number> {
    if (this.useMongo) {
      const db = await getMongoDb();
      const result = await db.collection(this.name).deleteMany(filter);
      return result.deletedCount;
    }
    const rows = collection(this.name);
    const keep = rows.filter((row) => !matchesFilter(row, filter));
    const removed = rows.length - keep.length;
    if (removed) {
      getLocalDatabase()[this.name] = keep;
      markLocalDirty();
    }
    return removed;
  }

  async distinct(field: string, filter: Filter = {}): Promise<unknown[]> {
    if (this.useMongo) {
      const db = await getMongoDb();
      return db.collection(this.name).distinct(field, filter);
    }
    const values = collection(this.name)
      .filter((row) => matchesFilter(row, filter))
      .map((row) => row[field])
      .filter((value) => value !== undefined && value !== null);
    return [...new Set(values)];
  }

  /**
   * Grouped count/sum used for analytics. Kept deliberately small so the same
   * call works on MongoDB and on the local store without an aggregation pipeline.
   */
  async groupCount(filter: Filter, group: AggregateGroup): Promise<Array<Record<string, unknown>>> {
    const fields = Array.isArray(group.by) ? group.by : [group.by];
    const docs = await this.find(filter, {
      projection: Object.fromEntries(fields.map((field) => [field, 1])) as Record<string, 1>,
    });
    const buckets = new Map<string, Record<string, unknown>>();
    for (const doc of docs) {
      const key = fields.map((field) => String(doc[field] ?? "")).join("::");
      const bucket = buckets.get(key) ?? { ...Object.fromEntries(fields.map((field) => [field, doc[field]])), count: 0 };
      bucket.count = Number(bucket.count ?? 0) + 1;
      if (group.sum) {
        const alias = group.sum.as ?? `sum_${group.sum.field}`;
        bucket[alias] = Number(bucket[alias] ?? 0) + Number((doc as Doc)[group.sum.field] ?? 0);
      }
      buckets.set(key, bucket);
    }
    return [...buckets.values()];
  }
}

const repoCache = new Map<string, Repo<Doc>>();

export function repo<T extends Doc = Doc>(name: CollectionName): Repo<T> {
  const cached = repoCache.get(name);
  if (cached) return cached as Repo<T>;
  const created = new Repo<T>(name);
  repoCache.set(name, created as Repo<Doc>);
  return created;
}

/** Creates the unique indexes declared in the collection registry (MongoDB). */
export async function ensureDatabaseIndexes(): Promise<void> {
  if (!isMongoEnabled()) return;
  const db = await getMongoDb();
  for (const [name, indexes] of Object.entries(UNIQUE_INDEXES) as Array<[CollectionName, UniqueIndex[]]>) {
    for (const index of indexes) {
      const spec = Object.fromEntries(index.fields.map((field) => [field, 1]));
      try {
        await db.collection(name).createIndex(spec, { unique: true, name: index.name });
      } catch {
        // An index that already exists (or duplicates in legacy data) must not
        // stop the server from booting.
      }
    }
  }
  flushLocalDatabase();
}
