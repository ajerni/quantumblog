import { Suspense } from "react";
import Link from "next/link";
import { getPublishedIssues } from "@/lib/data";
import { siteConfigured } from "@/lib/env";
import { formatRange } from "@/lib/week";
import { connection } from "next/server";

export const metadata = { title: "Archive" };

export default function WeeksPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading the archive…</p>}>
      <Archive />
    </Suspense>
  );
}

async function Archive() {
  await connection();
  if (!siteConfigured()) {
    return <h1 className="text-4xl">Connect Supabase to see the archive.</h1>;
  }
  const issues = await getPublishedIssues();
  return (
    <div>
      <h1 className="text-4xl">Archive</h1>
      <p className="mt-3 text-lg text-muted">Each Saturday issue covers the previous Saturday through Friday.</p>
      {issues && issues.length > 0 ? (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {issues.map((issue) => {
            const count = issue.stories.filter((story) => story.status === "included").length;
            return (
              <li key={issue.id} className="py-4">
                <Link href={`/weeks/${issue.weekStart}`} className="text-xl text-foreground no-underline hover:text-accent">
                  {formatRange(issue.weekStart, issue.weekEnd)}
                </Link>
                <p className="text-sm text-muted">
                  {count} {count === 1 ? "story" : "stories"}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-8 text-muted">No published issues yet.</p>
      )}
    </div>
  );
}
