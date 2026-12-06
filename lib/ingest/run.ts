import { readFileSync } from "node:fs";
import path from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { s3Config, supabaseServiceRoleKey, supabaseUrl } from "../env";
import { canonicalUrl, sourceName } from "../urls";
import { issueWindow, type IssueWindow } from "../week";

const STORY_CAP = 12;

type QuerySpec = {
  id: string;
  category: string;
  useDomains: boolean;
  numResults: number;
  query: string;
};

type Candidate = {
  url: string;
  title: string;
  publishedDate: string | null;
  highlights: string;
  searchId: string;
};

type DraftStory = {
  source_url: string;
  keep: boolean;
  lane: "industry" | "research";
  headline: string;
  brief: string;
  claim: string;
  shown: string;
  concept_slugs: string[];
  suggested_concepts: string[];
};

export type IngestResult = {
  publishOn: string;
  weekStart: string;
  weekEnd: string;
  issueId: string;
  candidates: number;
  included: number;
  dropped: number;
  rawObjectKey: string;
};

function editorialFile(name: "prompt.md" | "rubric.md" | "queries.json" | "domains.json"): string {
  const file =
    name === "prompt.md"
      ? "prompt.md"
      : name === "rubric.md"
        ? "rubric.md"
        : name === "queries.json"
          ? "queries.json"
          : "domains.json";
  return readFileSync(path.join(process.cwd(), "editorial", file), "utf8");
}

function highlightText(highlights: unknown): string {
  if (!Array.isArray(highlights)) return "";
  return highlights
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "text" in item) {
        return String((item as { text?: unknown }).text ?? "");
      }
      return "";
    })
    .map((item) => item.trim())
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 4000);
}

function adminClient(): SupabaseClient {
  const url = supabaseUrl();
  const key = supabaseServiceRoleKey();
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.");
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function searchExa(
  spec: QuerySpec,
  domains: string[],
  window: IssueWindow,
  apiKey: string,
): Promise<unknown> {
  const body: Record<string, unknown> = {
    query: spec.query,
    type: "auto",
    numResults: spec.numResults,
    category: spec.category,
    startPublishedDate: window.startPublishedDate,
    endPublishedDate: window.endPublishedDate,
    contents: { highlights: true },
  };
  if (spec.useDomains) body.includeDomains = domains;

  const response = await fetch("https://api.exa.ai/search", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Exa search "${spec.id}" failed (${response.status}).`);
  }
  return payload;
}

function candidatesFrom(payload: unknown, searchId: string): Candidate[] {
  const results = (payload as { results?: unknown[] }).results ?? [];
  const found: Candidate[] = [];
  for (const result of results) {
    if (!result || typeof result !== "object") continue;
    const row = result as {
      url?: string;
      title?: string;
      publishedDate?: string | null;
      highlights?: unknown;
    };
    if (!row.url || !row.title) continue;
    const highlights = highlightText(row.highlights);
    if (!highlights) continue;
    found.push({
      url: canonicalUrl(row.url),
      title: row.title.trim(),
      publishedDate: row.publishedDate ?? null,
      highlights,
      searchId,
    });
  }
  return found;
}

function dedupe(items: Candidate[]): Candidate[] {
  const byUrl = new Map<string, Candidate>();
  for (const item of items) {
    const current = byUrl.get(item.url);
    if (!current || item.highlights.length > current.highlights.length) {
      byUrl.set(item.url, item);
    }
  }
  return [...byUrl.values()];
}

function parseStories(content: string): DraftStory[] {
  const cleaned = content.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
  const parsed = JSON.parse(cleaned) as { stories?: DraftStory[] };
  if (!Array.isArray(parsed.stories)) {
    throw new Error("OpenRouter did not return a stories array.");
  }
  return parsed.stories;
}

async function draftStories(
  candidates: Candidate[],
  conceptSlugs: { slug: string; title: string }[],
): Promise<DraftStory[]> {
  const model = process.env.OPENROUTER_MODEL?.trim();
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!model || !apiKey) {
    throw new Error("OPENROUTER_API_KEY and OPENROUTER_MODEL are required.");
  }

  const user = [
    "Closed concept slugs. Use only these:",
    ...conceptSlugs.map((concept) => `- ${concept.slug}: ${concept.title}`),
    "",
    "Search results:",
    JSON.stringify(
      candidates.map((item) => ({
        source_url: item.url,
        title: item.title,
        published: item.publishedDate,
        search: item.searchId,
        highlights: item.highlights,
      })),
      null,
      2,
    ),
  ].join("\n");

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: `${editorialFile("prompt.md")}\n\n${editorialFile("rubric.md")}` },
        { role: "user", content: user },
      ],
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    choices?: { message?: { content?: string } }[];
    error?: { message?: string };
  };
  if (!response.ok) {
    throw new Error(payload.error?.message || `OpenRouter failed (${response.status}).`);
  }
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("OpenRouter returned an empty brief.");
  return parseStories(content);
}

async function putSnapshot(key: string, body: unknown) {
  const config = s3Config();
  if (!config.endpoint || !config.bucket || !config.accessKey || !config.secretKey) {
    throw new Error("S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY are required.");
  }
  const client = new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: config.accessKey,
      secretAccessKey: config.secretKey,
    },
  });
  await client.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: JSON.stringify(body),
      ContentType: "application/json",
    }),
  );
}

export async function runSaturdayIssue(now = new Date()): Promise<IngestResult> {
  const exaKey = process.env.EXA_API_KEY?.trim();
  if (!exaKey) throw new Error("EXA_API_KEY is required.");

  const window = issueWindow(now);
  const queries = JSON.parse(editorialFile("queries.json")) as QuerySpec[];
  const domains = JSON.parse(editorialFile("domains.json")) as string[];
  const admin = adminClient();

  const { data: concepts, error: conceptError } = await admin
    .from("concepts")
    .select("id, slug, title")
    .eq("status", "published");
  if (conceptError) throw new Error(conceptError.message);
  const conceptRows = (concepts ?? []) as { id: string; slug: string; title: string }[];
  if (conceptRows.length === 0) {
    throw new Error("No published concepts. Apply supabase/migrations/001_init.sql first.");
  }
  const conceptIdBySlug = new Map(conceptRows.map((concept) => [concept.slug, concept.id]));

  const rawSearches: { id: string; payload: unknown }[] = [];
  const collected: Candidate[] = [];
  for (const spec of queries) {
    const payload = await searchExa(spec, domains, window, exaKey);
    rawSearches.push({ id: spec.id, payload });
    collected.push(...candidatesFrom(payload, spec.id));
  }
  const candidates = dedupe(collected);
  const rawObjectKey = `raw/${window.publishOn}.json`;
  await putSnapshot(rawObjectKey, {
    window,
    searches: rawSearches,
    candidates,
  });

  const drafted = candidates.length
    ? await draftStories(candidates, conceptRows.map(({ slug, title }) => ({ slug, title })))
    : [];
  const allowedUrls = new Set(candidates.map((item) => item.url));
  const byUrl = new Map(candidates.map((item) => [item.url, item]));

  const accepted = drafted.filter((story) => {
    if (!story.source_url || !allowedUrls.has(canonicalUrl(story.source_url))) return false;
    if (story.keep && (!story.headline?.trim() || !story.brief?.trim())) return false;
    return true;
  });

  const included = accepted.filter((story) => story.keep).slice(0, STORY_CAP);
  const includedUrls = new Set(included.map((story) => canonicalUrl(story.source_url)));
  const dropped = accepted.filter((story) => !includedUrls.has(canonicalUrl(story.source_url)));

  const { data: existing, error: existingError } = await admin
    .from("issues")
    .select("id, status")
    .eq("week_start", window.weekStart)
    .maybeSingle();
  if (existingError) throw new Error(existingError.message);
  const existingRow = existing as { id: string; status: string } | null;
  if (existingRow?.status === "published") {
    throw new Error(`The issue for ${window.weekStart} is already published.`);
  }

  let issueId = existingRow?.id;
  if (!issueId) {
    const { data: inserted, error } = await admin
      .from("issues")
      .insert({
        week_start: window.weekStart,
        week_end: window.weekEnd,
        publish_on: window.publishOn,
        status: "draft",
        raw_object_key: rawObjectKey,
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    issueId = (inserted as { id: string }).id;
  } else {
    const { error } = await admin
      .from("issues")
      .update({
        week_end: window.weekEnd,
        publish_on: window.publishOn,
        raw_object_key: rawObjectKey,
      })
      .eq("id", issueId);
    if (error) throw new Error(error.message);
    const { error: deleteError } = await admin.from("stories").delete().eq("issue_id", issueId);
    if (deleteError) throw new Error(deleteError.message);
  }

  const rows = [...included, ...dropped].map((story, index) => {
    const url = canonicalUrl(story.source_url);
    const source = byUrl.get(url);
    const lane = story.lane === "research" ? "research" : "industry";
    return {
      issue_id: issueId,
      lane,
      headline: story.headline.trim(),
      brief: story.brief.trim(),
      claim: story.claim?.trim() || null,
      shown: story.shown?.trim() || null,
      source_name: sourceName(url),
      source_url: url,
      source_published_at: source?.publishedDate,
      highlights: source?.highlights ?? "",
      status: includedUrls.has(url) ? "included" : "dropped",
      position: index,
      concept_slugs: story.concept_slugs ?? [],
      suggested_concepts: story.suggested_concepts ?? [],
    };
  });

  if (rows.length > 0) {
    const { data: insertedStories, error } = await admin
      .from("stories")
      .insert(
        rows.map((row) => ({
          issue_id: row.issue_id,
          lane: row.lane,
          headline: row.headline,
          brief: row.brief,
          claim: row.claim,
          shown: row.shown,
          source_name: row.source_name,
          source_url: row.source_url,
          source_published_at: row.source_published_at,
          highlights: row.highlights,
          status: row.status,
          position: row.position,
        })),
      )
      .select("id, source_url");
    if (error) throw new Error(error.message);

    const idByUrl = new Map(
      ((insertedStories ?? []) as { id: string; source_url: string }[]).map((story) => [
        story.source_url,
        story.id,
      ]),
    );
    const links: { story_id: string; concept_id: string }[] = [];
    const suggestions: { story_id: string; suggested_name: string; reason: string }[] = [];

    for (const row of rows) {
      const storyId = idByUrl.get(row.source_url);
      if (!storyId) continue;
      const unknown: string[] = [];
      for (const slug of row.concept_slugs) {
        const conceptId = conceptIdBySlug.get(slug);
        if (conceptId) links.push({ story_id: storyId, concept_id: conceptId });
        else unknown.push(slug);
      }
      for (const name of [...unknown, ...row.suggested_concepts].filter(Boolean)) {
        suggestions.push({
          story_id: storyId,
          suggested_name: name,
          reason: "Proposed while drafting this story.",
        });
      }
    }

    if (links.length > 0) {
      const { error: linkError } = await admin.from("story_concepts").insert(links);
      if (linkError) throw new Error(linkError.message);
    }
    if (suggestions.length > 0) {
      const { error: suggestionError } = await admin.from("concept_suggestions").insert(suggestions);
      if (suggestionError) throw new Error(suggestionError.message);
    }
  }

  return {
    publishOn: window.publishOn,
    weekStart: window.weekStart,
    weekEnd: window.weekEnd,
    issueId: issueId!,
    candidates: candidates.length,
    included: included.length,
    dropped: dropped.length,
    rawObjectKey,
  };
}
