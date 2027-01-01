import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { COLLECTIONS, repo } from "@/lib/db";
import type { Attachment, CoupleRoom, MediaAsset } from "@/types";

const assets = () => repo<MediaAsset>(COLLECTIONS.mediaAsset);

const LOCAL_DIR = path.join(process.cwd(), ".data", "uploads");

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME: Record<Attachment["kind"], RegExp> = {
  image: /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i,
  video: /^video\/(mp4|webm|quicktime)$/i,
  audio: /^audio\/(webm|mp4|mpeg|wav|ogg|ogg;codecs=opus|x-m4a)$/i,
};

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET,
  );
}

export function validateUpload(kind: Attachment["kind"], mimeType: string, size: number): string | null {
  if (size <= 0) return "That file looks empty.";
  if (size > MAX_UPLOAD_BYTES) return "Files must be 25 MB or smaller.";
  if (!ALLOWED_MIME[kind].test(mimeType)) return `That file type is not supported for ${kind}s.`;
  return null;
}

export type UploadIntent =
  | {
      provider: "cloudinary";
      cloudName: string;
      apiKey: string;
      timestamp: number;
      signature: string;
      folder: string;
      uploadUrl: string;
      maxBytes: number;
    }
  | { provider: "local"; uploadUrl: string; maxBytes: number };

/**
 * Media never travels through a public bucket path. With Cloudinary we sign a
 * short-lived direct upload (the API secret stays on the server); without it we
 * accept the file on our own authenticated endpoint and serve it through a
 * membership-checked route handler.
 */
export function createUploadIntent(roomId: string, kind: Attachment["kind"]): UploadIntent {
  if (!isCloudinaryConfigured()) {
    return { provider: "local", uploadUrl: "/api/media/upload", maxBytes: MAX_UPLOAD_BYTES };
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = `between-us/${roomId}/${kind}`;
  const signature = crypto
    .createHash("sha1")
    .update(`folder=${folder}&timestamp=${timestamp}${process.env.CLOUDINARY_API_SECRET}`)
    .digest("hex");
  return {
    provider: "cloudinary",
    cloudName: process.env.CLOUDINARY_CLOUD_NAME as string,
    apiKey: process.env.CLOUDINARY_API_KEY as string,
    timestamp,
    signature,
    folder,
    uploadUrl: `https://api.cloudinary.com/v1_1/${process.env.CLOUDINARY_CLOUD_NAME}/${kind === "image" ? "image" : "video"}/upload`,
    maxBytes: MAX_UPLOAD_BYTES,
  };
}

export async function storeLocalUpload(input: {
  roomId: string;
  ownerId: string;
  kind: Attachment["kind"];
  mimeType: string;
  filename?: string;
  bytes: Buffer;
}): Promise<Attachment & { assetId: string }> {
  const id = crypto.randomUUID();
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
  fs.writeFileSync(path.join(LOCAL_DIR, id), input.bytes);
  const asset = await assets().insert({
    _id: id,
    roomId: input.roomId,
    ownerId: input.ownerId,
    url: `/api/media/${id}`,
    publicId: id,
    kind: input.kind,
    mimeType: input.mimeType,
    size: input.bytes.byteLength,
    provider: "local",
    createdAt: new Date(),
    updatedAt: new Date(),
  } as MediaAsset);
  return {
    assetId: asset._id,
    kind: input.kind,
    url: asset.url,
    publicId: asset.publicId,
    mimeType: input.mimeType,
    size: input.bytes.byteLength,
    title: input.filename,
  };
}

/** Cloudinary assets are recorded so that reads can be authorised per room. */
export async function recordCloudinaryAsset(input: {
  roomId: string;
  ownerId: string;
  kind: Attachment["kind"];
  url: string;
  publicId: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  duration?: number;
  title?: string;
}): Promise<Attachment | null> {
  if (!/^https:\/\/res\.cloudinary\.com\//.test(input.url)) return null;
  await assets().insert({
    _id: crypto.randomUUID(),
    roomId: input.roomId,
    ownerId: input.ownerId,
    url: input.url,
    publicId: input.publicId,
    kind: input.kind,
    mimeType: input.mimeType,
    size: input.size,
    width: input.width,
    height: input.height,
    duration: input.duration,
    provider: "cloudinary",
    createdAt: new Date(),
    updatedAt: new Date(),
  } as MediaAsset);
  return {
    kind: input.kind,
    url: input.url,
    publicId: input.publicId,
    mimeType: input.mimeType,
    size: input.size,
    width: input.width,
    height: input.height,
    duration: input.duration,
    title: input.title,
  };
}

export async function getLocalAsset(assetId: string, room: CoupleRoom) {
  const asset = await assets().findById(assetId);
  if (!asset) return null;
  // Membership check: a room can only read media it owns.
  if (asset.roomId !== room._id) return null;
  if (asset.provider !== "local") return null;
  const filePath = path.join(LOCAL_DIR, asset.publicId);
  if (!fs.existsSync(filePath)) return null;
  return { asset, filePath };
}

export async function assetBelongsToRoom(assetId: string, room: CoupleRoom) {
  const asset = await assets().findById(assetId);
  return Boolean(asset && asset.roomId === room._id);
}

export async function deleteLocalAsset(assetId: string) {
  const asset = await assets().findById(assetId);
  if (!asset) return false;
  if (asset.provider === "local") {
    const filePath = path.join(LOCAL_DIR, asset.publicId);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  return (await assets().deleteOne({ _id: assetId })) > 0;
}

export async function storageUsage(roomId: string) {
  const rows = await assets().find({ roomId });
  return {
    files: rows.length,
    bytes: rows.reduce((total, row) => total + (row.size ?? 0), 0),
    provider: isCloudinaryConfigured() ? "cloudinary" : "local",
  };
}
