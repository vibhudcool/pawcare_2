"use client";

import { Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { submitSupportTicket } from "@/app/actions/account";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const CATEGORIES = [
  { value: "account", label: "Account & sign-in" },
  { value: "partner", label: "Connecting with my partner" },
  { value: "media", label: "Photos, videos or voice notes" },
  { value: "bug", label: "Something is broken" },
  { value: "billing", label: "Billing" },
  { value: "other", label: "Something else" },
] as const;

export function SupportForm() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<string>("account");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="support-subject">Subject</Label>
          <Input
            id="support-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            placeholder="Cannot connect with my partner"
            maxLength={140}
          />
        </div>
        <div className="space-y-1.5">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="support-message">What is happening?</Label>
        <Textarea
          id="support-message"
          rows={6}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Tell us what you expected and what happened instead. Never include your password."
          maxLength={4000}
        />
        <p className="text-[11px] text-muted">{message.length} / 4000 · support staff cannot read your private entries</p>
      </div>
      <Button
        disabled={pending || subject.trim().length < 3 || message.trim().length < 10}
        onClick={() =>
          startTransition(async () => {
            const result = await submitSupportTicket({ subject, category, message });
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success(result.message ?? "Message sent");
            setSubject("");
            setMessage("");
            router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send to the team
      </Button>
    </div>
  );
}
