import { Suspense } from "react";
import { io } from "next/cache";
import type { Concept, Story, Suggestion } from "@/lib/data";
import { getConcepts, getDraftIssue, getOpenSuggestions } from "@/lib/data";
import { siteConfigured } from "@/lib/env";
import { formatRange } from "@/lib/week";
import { createClient } from "@/lib/supabase/server";
import { dismissSuggestion, publishIssue, signIn, signOut, updateStory } from "./actions";

export const metadata = { title: "Review" };

export default function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the draft…</p>}>
      <Review searchParams={searchParams} />
    </Suspense>
  );
}

async function Review({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await io();
  const { error } = await searchParams;
  if (!siteConfigured()) {
    return (
      <div>
        <h1 className="text-4xl">Review</h1>
        <p className="mt-4 text-lg">Add the Supabase URL and anon key to <code>.env</code> first.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase!.auth.getUser();

  if (!user) {
    return (
      <div>
        <h1 className="text-4xl">Editor sign in</h1>
        <p className="mt-3 text-muted">The draft stays private until you publish it.</p>
        {error ? <p className="mt-4 text-warn">{error}</p> : null}
        <form action={signIn} className="mt-6 flex max-w-md flex-col gap-3">
          <label className="text-sm">
            Email
            <input name="email" type="email" required className="mt-1 w-full border border-line bg-card px-3 py-2" />
          </label>
          <label className="text-sm">
            Password
            <input name="password" type="password" required className="mt-1 w-full border border-line bg-card px-3 py-2" />
          </label>
          <button className="mt-2 bg-accent px-4 py-2 text-accent-ink" type="submit">
            Sign in
          </button>
        </form>
      </div>
    );
  }

  const { data: editor } = await supabase!
    .from("editors")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!editor) {
    return (
      <div>
        <h1 className="text-4xl">Not an editor yet</h1>
        <p className="mt-4 leading-7">
          Signed in as {user.email}. Add this user id to <code>public.editors</code> in Supabase,
          then sign in again.
        </p>
        <p className="mt-3 font-mono text-sm">{user.id}</p>
        <form action={signOut} className="mt-6">
          <button className="border border-line px-4 py-2" type="submit">
            Sign out
          </button>
        </form>
      </div>
    );
  }

  const [issue, concepts, suggestions] = await Promise.all([
    getDraftIssue(),
    getConcepts(),
    getOpenSuggestions(),
  ]);

  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl">Review</h1>
          <p className="mt-2 text-muted">Signed in as {user.email}</p>
        </div>
        <form action={signOut}>
          <button className="border border-line px-3 py-2 text-sm" type="submit">
            Sign out
          </button>
        </form>
      </div>

      {!issue ? (
        <p className="mt-8 text-lg">No draft is waiting. The Saturday job inserts one.</p>
      ) : (
        <Draft issue={issue} concepts={concepts ?? []} suggestions={suggestions} />
      )}
    </div>
  );
}

function Draft({
  issue,
  concepts,
  suggestions,
}: {
  issue: NonNullable<Awaited<ReturnType<typeof getDraftIssue>>>;
  concepts: Concept[];
  suggestions: Suggestion[];
}) {
  return (
    <div className="mt-8">
      <p className="text-sm text-muted">{formatRange(issue.weekStart, issue.weekEnd)}</p>
      <form action={publishIssue} className="mt-4">
        <input type="hidden" name="id" value={issue.id} />
        <button className="bg-accent px-4 py-2 text-accent-ink" type="submit">
          Publish this issue
        </button>
      </form>
      <div className="mt-8 flex flex-col gap-10">
        {issue.stories.map((story) => (
          <StoryForm key={story.id} story={story} concepts={concepts} suggestions={suggestions} />
        ))}
      </div>
    </div>
  );
}

function StoryForm({
  story,
  concepts,
  suggestions,
}: {
  story: Story;
  concepts: Concept[];
  suggestions: Suggestion[];
}) {
  const selected = new Set(story.concepts.map((concept) => concept.slug));
  const ideas = suggestions.filter((item) => item.storyId === story.id);

  return (
    <div className="border-t border-line pt-6">
    <form action={updateStory}>
      <input type="hidden" name="id" value={story.id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Lane
          <select name="lane" defaultValue={story.lane} className="mt-1 w-full border border-line bg-card px-3 py-2">
            <option value="industry">Industry</option>
            <option value="research">Research</option>
          </select>
        </label>
        <label className="text-sm">
          Status
          <select name="status" defaultValue={story.status} className="mt-1 w-full border border-line bg-card px-3 py-2">
            <option value="included">Included</option>
            <option value="dropped">Dropped</option>
          </select>
        </label>
      </div>
      <label className="mt-3 block text-sm">
        Headline
        <input name="headline" defaultValue={story.headline} className="mt-1 w-full border border-line bg-card px-3 py-2" />
      </label>
      <label className="mt-3 block text-sm">
        Brief
        <textarea name="brief" rows={6} defaultValue={story.brief} className="mt-1 w-full border border-line bg-card px-3 py-2" />
      </label>
      <label className="mt-3 block text-sm">
        Claim
        <textarea name="claim" rows={2} defaultValue={story.claim ?? ""} className="mt-1 w-full border border-line bg-card px-3 py-2" />
      </label>
      <label className="mt-3 block text-sm">
        What was shown
        <textarea name="shown" rows={2} defaultValue={story.shown ?? ""} className="mt-1 w-full border border-line bg-card px-3 py-2" />
      </label>
      <fieldset className="mt-4">
        <legend className="text-sm">Concepts</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {concepts.map((concept) => (
            <label key={concept.slug} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="concept" value={concept.slug} defaultChecked={selected.has(concept.slug)} />
              {concept.title}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 text-sm">
        Source: <a href={story.sourceUrl}>{story.sourceName}</a>
      </p>
      <details className="mt-3">
        <summary className="cursor-pointer text-sm text-muted">Highlights the brief was written from</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{story.highlights}</p>
      </details>
      <button className="mt-4 border border-foreground px-4 py-2" type="submit">
        Save story
      </button>
    </form>
      {ideas.length > 0 ? (
        <ul className="mt-4 text-sm">
          {ideas.map((idea) => (
            <li key={idea.id} className="mt-2 flex items-center justify-between gap-3">
              <span>Suggested concept: {idea.name}</span>
              <form action={dismissSuggestion}>
                <input type="hidden" name="id" value={idea.id} />
                <button className="text-muted underline" type="submit">
                  Dismiss
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
