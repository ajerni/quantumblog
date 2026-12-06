import type { Issue } from "@/lib/data";
import { formatRange } from "@/lib/week";
import { StoryCard } from "./story-card";

export function IssueView({ issue }: { issue: Issue }) {
  const industry = issue.stories.filter((story) => story.lane === "industry" && story.status === "included");
  const research = issue.stories.filter((story) => story.lane === "research" && story.status === "included");

  return (
    <div>
      <p className="text-sm text-muted">{formatRange(issue.weekStart, issue.weekEnd)}</p>
      <h1 className="mt-2 text-4xl leading-tight">The week in quantum computing</h1>
      <Lane title="Industry" stories={industry} empty="No industry items this week." />
      <Lane title="Research" stories={research} empty="No research items this week." />
    </div>
  );
}

function Lane({
  title,
  stories,
  empty,
}: {
  title: string;
  stories: Issue["stories"];
  empty: string;
}) {
  return (
    <section className="mt-10">
      <h2 className="text-3xl">{title}</h2>
      {stories.length === 0 ? <p className="mt-3 text-muted">{empty}</p> : stories.map((story) => (
        <StoryCard key={story.id} story={story} />
      ))}
    </section>
  );
}
