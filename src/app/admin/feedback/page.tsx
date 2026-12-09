import { redirect } from "next/navigation";
import { MessageSquareHeart, Star } from "lucide-react";
import { Feedback } from "@/models/feedback.model";
import { requireAdminUser } from "@/lib/roles";
import { toFeedbackDTO } from "@/lib/mappers";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { AdminFeedbackCard } from "@/components/admin/admin-feedback-card";

export const dynamic = "force-dynamic";

export const metadata = { title: "Reviews · Admin" }

export default async function AdminFeedbackPage() {
  const admin = await requireAdminUser();
  if (!admin) redirect("/dashboard");

  const feedbacks = await Feedback.find().sort({ createdAt: -1 }).limit(100);

  return (
    <div className="space-y-7">
      <PageHeader
        title="Customer reviews"
        description="What pet parents say after a visit — remove anything off-topic."
      />
      {feedbacks.length === 0 ? (
        <EmptyState
          icon={MessageSquareHeart}
          title="No reviews yet"
          description="Once a completed visit is rated, the review lands here."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {feedbacks.map((feedback) => (
            <AdminFeedbackCard key={String(feedback._id)} feedback={toFeedbackDTO(feedback)} />
          ))}
        </div>
      )}
    </div>
  );
}
