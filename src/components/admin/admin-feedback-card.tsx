"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteFeedback } from "@/app/actions/admin";
import type { FeedbackDTO } from "@/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AdminFeedbackCard({ feedback }: { feedback: FeedbackDTO }) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function remove() {
    if (!window.confirm("Delete this review?")) return;
    startTransition(async () => {
      const result = await deleteFeedback(feedback.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Review removed.");
      router.refresh();
    });
  }

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-bold text-foreground">
            {feedback.ownerName || "Pet parent"}
          </p>
          <p className="text-xs text-muted-foreground">
            {feedback.doctorName ? `on ${feedback.doctorName} · ` : ""}
            {new Date(feedback.createdAt).toLocaleDateString("en-IN")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 text-sm font-bold text-amber-500">
            <Star className="h-4 w-4 fill-current" />
            {feedback.rating}
          </span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete review"
            className="text-muted-foreground hover:text-destructive"
            onClick={remove}
            disabled={pending}
          >
            <Trash2 />
          </Button>
        </div>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{feedback.message}</p>
    </Card>
  );
}
