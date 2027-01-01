"use client";

import { Loader2, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { answerDailyQuestion } from "@/app/actions/engagement";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export function QuestionForm({
  questionId,
  initialAnswer,
}: {
  questionId: string;
  initialAnswer: string;
}) {
  const router = useRouter();
  const [answer, setAnswer] = useState(initialAnswer);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <Textarea
        value={answer}
        onChange={(event) => setAnswer(event.target.value)}
        rows={4}
        maxLength={2000}
        placeholder="Answer honestly — they only see it once you have both answered."
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11.5px] text-muted">{answer.trim().length} / 2000 · answers reveal only when both submit</p>
        <Button
          disabled={pending || answer.trim().length === 0}
          onClick={() =>
            startTransition(async () => {
              const result = await answerDailyQuestion({ questionId, answer });
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success(initialAnswer ? "Answer updated" : "Answer saved — waiting for them now");
              router.refresh();
            })
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          {initialAnswer ? "Update answer" : "Submit answer"}
        </Button>
      </div>
    </div>
  );
}
