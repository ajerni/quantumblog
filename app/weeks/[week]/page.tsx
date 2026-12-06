import { Suspense } from "react";
import { notFound } from "next/navigation";
import { IssueView } from "@/components/issue-view";
import { getIssueByWeek } from "@/lib/data";

export default function WeekPage({ params }: { params: Promise<{ week: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the issue…</p>}>
      <WeekIssue params={params} />
    </Suspense>
  );
}

async function WeekIssue({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) notFound();
  const issue = await getIssueByWeek(week);
  if (!issue) notFound();
  return <IssueView issue={issue} />;
}
