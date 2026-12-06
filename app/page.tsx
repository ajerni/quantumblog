import { Suspense } from "react";
import Link from "next/link";
import { IssueView } from "@/components/issue-view";
import { getLatestIssue } from "@/lib/data";
import { siteConfigured } from "@/lib/env";
import { connection } from "next/server";

export default function HomePage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading this week…</p>}>
      <LatestIssue />
    </Suspense>
  );
}

async function LatestIssue() {
  await connection();
  if (!siteConfigured()) return <SetupNotice />;
  const issue = await getLatestIssue();
  if (!issue) {
    return (
      <div>
        <h1 className="text-4xl">The first issue is not out yet.</h1>
        <p className="mt-4 text-lg leading-8">
          The Saturday brief is published after an editor checks it. The concept map is already
          there, and it is the vocabulary the brief will use.
        </p>
        <p className="mt-6">
          <Link href="/concepts">Read the concepts</Link>
        </p>
      </div>
    );
  }
  return <IssueView issue={issue} />;
}

function SetupNotice() {
  return (
    <div>
      <h1 className="text-4xl">Quantum Weekly is not connected yet.</h1>
      <p className="mt-4 text-lg leading-8">
        Copy <code>.env.example</code> to <code>.env</code> and set the Supabase URL and anon key.
      </p>
    </div>
  );
}
