"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { createFeedback } from "@/app/actions/feedback";
import { feedbackSchema, type FeedbackInput } from "@/lib/validations/feedback";
import type { AppointmentDTO } from "@/types";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function FeedbackDialog({
  appointment,
  onClose,
}: {
  appointment: AppointmentDTO;
  onClose: () => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const form = useForm<FeedbackInput>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      appointmentId: appointment.id,
      rating: 5,
      message: "",
    },
  });

  const rating = form.watch("rating");

  function onSubmit(values: FeedbackInput) {
    startTransition(async () => {
      const result = await createFeedback(values);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Thanks! Your feedback has been saved.");
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rate your visit</DialogTitle>
          <DialogDescription>
            {appointment.petName ?? "Your pet"} &middot; {appointment.serviceName}{" "}
            on {formatDate(appointment.appointmentDate)}
            {appointment.doctorName ? ` with ${appointment.doctorName}` : ""}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <div className="flex justify-center gap-1.5">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => form.setValue("rating", value)}
                aria-label={`${value} star${value === 1 ? "" : "s"}`}
                className="rounded-lg p-1 transition-transform hover:scale-110"
              >
                <Star
                  className={cn(
                    "h-8 w-8",
                    value <= rating
                      ? "fill-amber-400 text-amber-400"
                      : "fill-muted text-muted"
                  )}
                />
              </button>
            ))}
          </div>

          <Textarea
            placeholder="How was the visit? Your feedback helps other pet parents choose the right doctor."
            {...form.register("message")}
          />
          {form.formState.errors.message && (
            <p className="text-xs font-medium text-destructive">
              {form.formState.errors.message.message}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose}>
              Not now
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Sending…" : "Send feedback"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
