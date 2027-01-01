"use client";

import { ImagePlus, Loader2, Music, Trash2, Video } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { confirmCloudinaryAsset, requestUploadIntent } from "@/app/actions/media";
import { Button } from "@/components/ui/button";
import type { Attachment } from "@/types";

const ACCEPT = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/avif",
  video: "video/mp4,video/webm,video/quicktime",
  audio: "audio/webm,audio/mp4,audio/mpeg,audio/wav,audio/ogg",
} as const;

/**
 * Uploads go either straight to Cloudinary with a short-lived server signature,
 * or — when Cloudinary is not configured — to our authenticated upload endpoint
 * which stores the file privately and serves it through a membership check.
 */
export function MediaUploader({
  kind = "image",
  context = "diary",
  value,
  onChange,
  max = 6,
  label,
}: {
  kind?: "image" | "video" | "audio";
  context?: "diary" | "memory" | "letter" | "voice" | "avatar";
  value: Attachment[];
  onChange: (attachments: Attachment[]) => void;
  max?: number;
  label?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const Icon = kind === "image" ? ImagePlus : kind === "video" ? Video : Music;

  const upload = async (file: File) => {
    if (value.length >= max) {
      toast.error(`You can attach up to ${max} files here.`);
      return;
    }
    setUploading(true);
    try {
      const intentResult = await requestUploadIntent({
        kind,
        mimeType: file.type || "application/octet-stream",
        size: file.size,
        context,
      });
      if (!intentResult.ok || !intentResult.data) {
        toast.error(intentResult.ok ? "Upload unavailable" : intentResult.error);
        return;
      }
      const intent = intentResult.data;

      if (intent.provider === "cloudinary") {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("api_key", intent.apiKey);
        formData.append("timestamp", String(intent.timestamp));
        formData.append("signature", intent.signature);
        formData.append("folder", intent.folder);
        const response = await fetch(intent.uploadUrl, { method: "POST", body: formData });
        if (!response.ok) throw new Error("Cloudinary rejected the upload");
        const payload = (await response.json()) as {
          secure_url: string;
          public_id: string;
          bytes: number;
          width?: number;
          height?: number;
          duration?: number;
          resource_type: string;
        };
        const confirmed = await confirmCloudinaryAsset({
          kind,
          url: payload.secure_url,
          publicId: payload.public_id,
          mimeType: file.type,
          size: payload.bytes ?? file.size,
          width: payload.width,
          height: payload.height,
          duration: payload.duration,
          title: file.name,
        });
        if (!confirmed.ok) {
          toast.error(confirmed.error);
          return;
        }
        onChange([
          ...value,
          {
            kind,
            url: payload.secure_url,
            publicId: payload.public_id,
            mimeType: file.type,
            size: payload.bytes ?? file.size,
            width: payload.width,
            height: payload.height,
            duration: payload.duration,
            title: file.name,
          },
        ]);
      } else {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("kind", kind);
        const response = await fetch(intent.uploadUrl, { method: "POST", body: formData });
        const payload = (await response.json()) as { ok: boolean; data?: Attachment; error?: string };
        if (!response.ok || !payload.ok || !payload.data) {
          throw new Error(payload.error ?? "Upload failed");
        }
        onChange([...value, payload.data]);
      }
      toast.success("Attached");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That upload did not work.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT[kind]}
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <Icon className="size-4" />}
          {label ?? `Add ${kind}`}
        </Button>
        <span className="text-[11px] text-muted">{value.length}/{max} attached · max 25 MB each</span>
      </div>

      {value.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((attachment, index) => (
            <li
              key={`${attachment.url}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--elevated)]"
            >
              {attachment.kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={attachment.url} alt={attachment.title ?? "Attachment"} className="size-full object-cover" />
              ) : attachment.kind === "video" ? (
                <video src={attachment.url} className="size-full object-cover" muted playsInline />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <audio src={attachment.url} controls className="w-[92%]" />
                </div>
              )}
              <button
                type="button"
                onClick={() => onChange(value.filter((_, position) => position !== index))}
                className="absolute right-1 top-1 rounded-full bg-white/90 p-1 text-red-600 shadow-sm transition-opacity hover:bg-white"
                aria-label="Remove attachment"
              >
                <Trash2 className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
