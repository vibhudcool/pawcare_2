import mongoose, { Schema } from "mongoose";

/**
 * Mongoose schema definitions for every persistent collection.
 *
 * The application data-access layer (`lib/db/repo.ts`) executes documents, but
 * these schemas are the authoritative *shape* contract: they create MongoDB
 * Atlas collections, compound indexes and validation rules in production, and
 * they document each field for maintainers. `_id` is a string so application
 * documents can reference Better Auth user ids directly, with no join table and
 * no duplicated auth records.
 */

export type FieldSpec =
  | "string"
  | "number"
  | "boolean"
  | "date"
  | "mixed"
  | "string[]"
  | "number[]"
  | "date[]"
  | {
      type: "string" | "number" | "boolean" | "date" | "mixed";
      required?: boolean;
      default?: unknown;
      enum?: readonly string[];
      index?: boolean;
    }
  | { type: "array"; of: FieldSpec }
  | { type: "object"; fields: Record<string, FieldSpec> };

type Converted = { ctor: unknown; options: Record<string, unknown> };

function convert(spec: FieldSpec): Converted {
  if (typeof spec === "string") {
    switch (spec) {
      case "string":
        return { ctor: String, options: {} };
      case "number":
        return { ctor: Number, options: {} };
      case "boolean":
        return { ctor: Boolean, options: {} };
      case "date":
        return { ctor: Date, options: {} };
      case "string[]":
        return { ctor: [String], options: { default: [] } };
      case "number[]":
        return { ctor: [Number], options: { default: [] } };
      case "date[]":
        return { ctor: [Date], options: { default: [] } };
      case "mixed":
      default:
        return { ctor: Schema.Types.Mixed, options: {} };
    }
  }

  if (spec.type === "array") {
    const inner = convert(spec.of);
    return { ctor: [inner.ctor], options: { default: [] } };
  }

  if (spec.type === "object") {
    const nested: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(spec.fields)) {
      const converted = convert(value);
      nested[key] = { type: converted.ctor, ...converted.options };
    }
    return { ctor: new Schema(nested, { _id: false }), options: { default: () => ({}) } };
  }

  const base = convert(spec.type as FieldSpec);
  return {
    ctor: base.ctor,
    options: {
      ...(spec.required ? { required: true } : {}),
      ...(spec.default !== undefined ? { default: spec.default } : {}),
      ...(spec.enum ? { enum: spec.enum } : {}),
      ...(spec.index ? { index: true } : {}),
    },
  };
}

export function defineModel(
  name: string,
  fields: Record<string, FieldSpec>,
  options: {
    indexes?: Array<Record<string, 1 | -1> | [Record<string, 1 | -1>, { unique: boolean; name?: string }]>;
  } = {},
): mongoose.Model<any> {
  if (mongoose.models[name]) return mongoose.models[name];

  const shape: Record<string, unknown> = {
    _id: { type: String, required: true },
    createdAt: { type: Date, default: () => new Date() },
    updatedAt: { type: Date, default: () => new Date() },
  };

  for (const [key, spec] of Object.entries(fields)) {
    const converted = convert(spec);
    shape[key] = { type: converted.ctor, ...converted.options };
  }

  const schema = new Schema(shape as Record<string, any>, {
    versionKey: false,
    timestamps: true,
    _id: false,
    minimize: false,
  });

  for (const index of options.indexes ?? []) {
    if (Array.isArray(index)) {
      schema.index(index[0], index[1]);
    } else {
      schema.index(index);
    }
  }

  return mongoose.model(name, schema);
}

/** Registers every model so `syncIndexes()` can create them on Atlas. */
export async function syncModelIndexes(): Promise<void> {
  for (const model of Object.values(mongoose.models)) {
    try {
      await model.syncIndexes();
    } catch {
      // Never block boot on an index that already exists or on legacy data.
    }
  }
}
