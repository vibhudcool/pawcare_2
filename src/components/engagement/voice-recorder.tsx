"use client";

import { Loader2, Mic, Save, Square, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";

import { confirmCloudinaryAsset, requestUploadIntent } from "@/app/actions/media";
import { saveVoiceMemory } from "@/app/actions/voice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Attachment } from "@/types";

/** Uploads audio through the same signed-intent path as every other file. */
async function uploadAudio(file: File): Promise<Attachment | null> {
  const intentResult = await requestUploadIntent({
    kind: "audio",
    mimeType: file.type || "audio/webm",
    size: file.size,
    context: "voice",
  });
  if (!intentResult.ok || !intentResult.data) {
    toast.error(intentResult.ok ? "Upload unavailable" : intentResult.error);
    return null;
  }
  const intent = intentResult.data;

  if (intent.provider === "local") {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("kind", "audio");
    const response = await fetch(intent.uploadUrl, { method: "POST", body: formData });
    const payload = (await response.json()) as { ok: boolean; data?: Attachment; error?: string };
    if (!response.ok || !payload.data) {
      toast.error(payload.error ?? "That recording could not be stored.");
      return null;
    }
    return payload.data;
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", intent.apiKey);
  formData.append("timestamp", String(intent.timestamp));
  formData.append("signature", intent.signature);
  formData.append("folder", intent.folder);
  const response = await fetch(intent.uploadUrl, { method: "POST", body: formData });
  if (!response.ok) {
    toast.error("Cloudinary rejected the recording.");
    return null;
  }
  const payload = (await response.json()) as {
    secure_url: string;
    public_id: string;
    bytes: number;
    duration?: number;
  };
  const confirmed = await confirmCloudinaryAsset({
    kind: "audio",
    url: payload.secure_url,
    publicId: payload.public_id,
    mimeType: file.type,
    size: payload.bytes ?? file.size,
    duration: payload.duration,
    title: file.name,
  });
  if (!confirmed.ok) {
    toast.error(confirmed.error);
    return null;
  }
  return {
    kind: "audio",
    url: payload.secure_url,
    publicId: payload.public_id,
    mimeType: file.type,
    size: payload.bytes ?? file.size,
    duration: payload.duration,
    title: file.name,
  };
}

export function VoiceRecorder() {
  const router = useRouter();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [title, setTitle] = useState("");
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [pending, startTransition] = useTransition();
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const uploaded = await uploadAudio(file);
      if (uploaded) {
        setAttachment(uploaded);
        toast.success("Recording stored privately");
      }
    } finally {
      setUploading(false);
    }
  };

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const type = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunksRef.current, { type });
        void handleFile(new File([blob], `voice-${Date.now()}.webm`, { type }));
      };
      recorder.start();
      recorderRef.current = recorder;
      setRecording(true);
      setSeconds(0);
      timerRef.current = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    } catch {
      toast.error("Microphone access was blocked. You can upload an audio file instead.");
    }
  };

  const stop = () => {
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
    if (timerRef.current) window.clearInterval(timerRef.current);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" onClick={recording ? stop : start} variant={recording ? "destructive" : "default"} disabled={uploading}>
          {recording ? <Square className="size-4" /> : <Mic className="size-4" />}
          {recording
            ? `Stop · ${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`
            : "Record a voice note"}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="audio/webm,audio/mp4,audio/mpeg,audio/wav,audio/ogg"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void handleFile(file);
          }}
        />
        <Button type="button" variant="secondary" onClick={() => fileRef.current?.click()} disabled={uploading}>
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload audio
        </Button>
      </div>

      {attachment && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--line)] bg-[var(--elevated)]/60 p-3">
          <audio src={attachment.url} controls className="min-w-0 flex-1" />
          <Button type="button" size="sm" variant="ghost" onClick={() => setAttachment(null)}>
            <Trash2 className="size-4" /> Remove
          </Button>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="voice-title">Name it</Label>
        <Input
          id="voice-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="You saying goodnight"
          maxLength={120}
        />
      </div>

      <Button
        disabled={pending || !title.trim() || !attachment}
        onClick={() =>
          startTransition(async () => {
            if (!attachment) return;
            const result = await saveVoiceMemory({
              title,
              url: attachment.url,
              publicId: attachment.publicId ?? attachment.url,
              duration: attachment.duration ?? seconds,
            });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Saved to your voice shelf");
            setAttachment(null);
            setTitle("");
            setSeconds(0);
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save recording
      </Button>
      <p className="text-[11px] leading-relaxed text-muted">
        Recordings are private to your room and served only through an authenticated route — never a public link.
      </p>
    </div>
  );
}
