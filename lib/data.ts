import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { siteConfigured, supabaseAnonKey, supabaseUrl } from "./env";
import { createClient as createServerClient } from "./supabase/server";

export type ConceptLink = { slug: string; title: string };

export type Concept = {
  id: string;
  slug: string;
  title: string;
  oneSentence: string;
  analogy: string;
  inTheNews: string;
  notThis: string;
  mathLater: string;
  position: number;
  prerequisites: ConceptLink[];
};

export type Story = {
  id: string;
  lane: "industry" | "research";
  headline: string;
  brief: string;
  claim: string | null;
  shown: string | null;
  sourceName: string;
  sourceUrl: string;
  sourcePublishedAt: string | null;
  highlights: string;
  status: "included" | "dropped";
  position: number;
  concepts: ConceptLink[];
};

export type Issue = {
  id: string;
  weekStart: string;
  weekEnd: string;
  publishOn: string;
  status: "draft" | "published";
  publishedAt: string | null;
  stories: Story[];
};

export type Suggestion = {
  id: string;
  storyId: string | null;
  name: string;
  reason: string | null;
};

type ConceptRow = {
  id: string;
  slug: string;
  title: string;
  one_sentence: string;
  analogy: string;
  in_the_news: string;
  not_this: string;
  math_later: string;
  position: number;
};

type StoryRow = {
  id: string;
  lane: "industry" | "research";
  headline: string;
  brief: string;
  claim: string | null;
  shown: string | null;
  source_name: string;
  source_url: string;
  source_published_at: string | null;
  highlights: string;
  status: "included" | "dropped";
  position: number;
  story_concepts: { concepts: ConceptLink | ConceptLink[] | null }[] | null;
};

type IssueRow = {
  id: string;
  week_start: string;
  week_end: string;
  publish_on: string;
  status: "draft" | "published";
  published_at: string | null;
  stories: StoryRow[] | null;
};

function publicClient(): SupabaseClient | null {
  if (!siteConfigured()) return null;
  return createClient(supabaseUrl(), supabaseAnonKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function mapStory(row: StoryRow): Story {
  const concepts = (row.story_concepts ?? []).flatMap((link) => {
    if (!link.concepts) return [];
    return Array.isArray(link.concepts) ? link.concepts : [link.concepts];
  });
  return {
    id: row.id,
    lane: row.lane,
    headline: row.headline,
    brief: row.brief,
    claim: row.claim,
    shown: row.shown,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    sourcePublishedAt: row.source_published_at,
    highlights: row.highlights,
    status: row.status,
    position: row.position,
    concepts,
  };
}

function mapIssue(row: IssueRow): Issue {
  return {
    id: row.id,
    weekStart: row.week_start,
    weekEnd: row.week_end,
    publishOn: row.publish_on,
    status: row.status,
    publishedAt: row.published_at,
    stories: (row.stories ?? []).map(mapStory).sort((a, b) => a.position - b.position),
  };
}

const issueSelect = `
  id, week_start, week_end, publish_on, status, published_at,
  stories (
    id, lane, headline, brief, claim, shown, source_name, source_url,
    source_published_at, highlights, status, position,
    story_concepts ( concepts ( slug, title ) )
  )
`;

export async function getConcepts(): Promise<Concept[] | null> {
  await connection();
  const supabase = publicClient();
  if (!supabase) return null;

  const [{ data: conceptData, error: conceptError }, { data: linkData, error: linkError }] =
    await Promise.all([
      supabase.from("concepts").select("*").eq("status", "published").order("position"),
      supabase.from("concept_prerequisites").select("concept_id, prerequisite_id"),
    ]);
  if (conceptError) throw new Error(conceptError.message);
  if (linkError) throw new Error(linkError.message);

  const rows = (conceptData ?? []) as ConceptRow[];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const prerequisites = new Map<string, ConceptLink[]>();
  for (const link of (linkData ?? []) as { concept_id: string; prerequisite_id: string }[]) {
    const prior = byId.get(link.prerequisite_id);
    if (!prior) continue;
    const list = prerequisites.get(link.concept_id) ?? [];
    list.push({ slug: prior.slug, title: prior.title });
    prerequisites.set(link.concept_id, list);
  }

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    oneSentence: row.one_sentence,
    analogy: row.analogy,
    inTheNews: row.in_the_news,
    notThis: row.not_this,
    mathLater: row.math_later,
    position: row.position,
    prerequisites: prerequisites.get(row.id) ?? [],
  }));
}

export async function getConcept(slug: string): Promise<Concept | null> {
  const concepts = await getConcepts();
  return concepts?.find((concept) => concept.slug === slug) ?? null;
}

export async function getLatestIssue(): Promise<Issue | null> {
  await connection();
  const supabase = publicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("issues")
    .select(issueSelect)
    .eq("status", "published")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapIssue(data as IssueRow) : null;
}

export async function getPublishedIssues(): Promise<Issue[] | null> {
  await connection();
  const supabase = publicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("issues")
    .select(issueSelect)
    .eq("status", "published")
    .order("week_start", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as IssueRow[]).map(mapIssue);
}

export async function getIssueByWeek(weekStart: string): Promise<Issue | null> {
  await connection();
  const supabase = publicClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("issues")
    .select(issueSelect)
    .eq("status", "published")
    .eq("week_start", weekStart)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapIssue(data as IssueRow) : null;
}

export async function getDraftIssue(): Promise<Issue | null> {
  await connection();
  const supabase = await createServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("issues")
    .select(issueSelect)
    .eq("status", "draft")
    .order("week_start", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapIssue(data as IssueRow) : null;
}

export async function getOpenSuggestions(): Promise<Suggestion[]> {
  await connection();
  const supabase = await createServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("concept_suggestions")
    .select("id, story_id, suggested_name, reason")
    .eq("status", "open")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as { id: string; story_id: string | null; suggested_name: string; reason: string | null }[]).map(
    (row) => ({
      id: row.id,
      storyId: row.story_id,
      name: row.suggested_name,
      reason: row.reason,
    }),
  );
}
