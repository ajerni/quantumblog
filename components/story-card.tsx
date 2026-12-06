import Link from "next/link";
import type { Story } from "@/lib/data";

export function StoryCard({ story }: { story: Story }) {
  const when = story.sourcePublishedAt
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(story.sourcePublishedAt))
    : null;

  return (
    <article className="border-t border-line py-6">
      <p className="text-xs font-semibold tracking-[0.16em] text-muted uppercase">
        {story.lane === "industry" ? "Industry" : "Research"}
      </p>
      <h3 className="mt-1 text-2xl leading-tight">{story.headline}</h3>
      <p className="mt-3 text-lg leading-8">{story.brief}</p>
      {story.claim ? (
        <p className="mt-3 text-base leading-7">
          <span className="font-semibold text-warn">Claim. </span>
          {story.claim}
        </p>
      ) : null}
      {story.shown ? (
        <p className="mt-2 text-base leading-7">
          <span className="font-semibold">What was shown. </span>
          {story.shown}
        </p>
      ) : null}
      {story.concepts.length > 0 ? (
        <p className="mt-4 text-sm text-muted">
          Read this if you know{" "}
          {story.concepts.map((concept, index) => (
            <span key={concept.slug}>
              {index > 0 ? ", " : ""}
              <Link href={`/concepts/${concept.slug}`}>{concept.title}</Link>
            </span>
          ))}
          .
        </p>
      ) : null}
      <p className="mt-3 text-sm">
        <a href={story.sourceUrl}>{story.sourceName}</a>
        {when ? <span className="text-muted"> · {when}</span> : null}
      </p>
    </article>
  );
}
