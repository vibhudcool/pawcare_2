import type { Metadata } from "next";

import { QuestionForm, QuestionRowActions } from "@/components/admin/admin-forms";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import { requireAdmin } from "@/lib/session";
import { adminQuestions } from "@/services/admin.service";

export const metadata: Metadata = { title: "Daily questions" };

export default async function AdminQuestionsPage() {
  await requireAdmin();
  const questions = await adminQuestions();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="display text-2xl font-semibold text-ink">Daily question library</h1>
        <p className="mt-1 text-[12.5px] text-muted">
          The library is shared by every couple. Answers themselves are never visible here — only the prompts.
        </p>
      </div>

      <section className="surface-card p-5">
        <h2 className="display mb-3 text-[14px] font-semibold text-ink">Add a question</h2>
        <QuestionForm />
      </section>

      <section className="surface-card overflow-hidden">
        <div className="max-h-[60vh] overflow-y-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="sticky top-0 bg-[var(--elevated)]/95 text-[10.5px] uppercase tracking-[0.12em] text-muted backdrop-blur">
              <tr>
                <th className="px-4 py-2.5 font-medium">Question</th>
                <th className="px-4 py-2.5 font-medium">Category</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium">Added</th>
                <th className="px-4 py-2.5 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {questions.map((question) => (
                <tr key={question._id} className="hover:bg-[var(--elevated)]/40">
                  <td className="max-w-md px-4 py-2.5 text-ink">{question.question}</td>
                  <td className="px-4 py-2.5 text-muted">{question.category}</td>
                  <td className="px-4 py-2.5">
                    {question.active ? <Badge variant="success">active</Badge> : <Badge variant="outline">paused</Badge>}
                  </td>
                  <td className="px-4 py-2.5 text-muted">{formatDate(question.createdAt)}</td>
                  <td className="px-4 py-2.5">
                    <QuestionRowActions id={question._id} active={question.active} />
                  </td>
                </tr>
              ))}
              {questions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted">
                    No questions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
