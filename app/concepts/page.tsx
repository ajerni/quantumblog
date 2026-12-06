import { Suspense } from "react";
import Link from "next/link";
import { getConcepts } from "@/lib/data";
import { siteConfigured } from "@/lib/env";
import { connection } from "next/server";

export const metadata = { title: "Concepts" };

export default function ConceptsPage() {
  return (
    <Suspense fallback={<p className="text-muted">Loading the concept map…</p>}>
      <ConceptIndex />
    </Suspense>
  );
}

async function ConceptIndex() {
  await connection();
  if (!siteConfigured()) {
    return <h1 className="text-4xl">Connect Supabase to read the concept map.</h1>;
  }
  const concepts = await getConcepts();
  return (
    <div>
      <h1 className="text-4xl">Concept map</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8">
        Twelve cards for reading the news without linear algebra. A story on the front page only
        links here. The tagger cannot invent a new card. If a week needs a missing idea, it files
        a private suggestion and waits for a person to write it.
      </p>
      <ol className="mt-8 divide-y divide-line border-y border-line">
        {(concepts ?? []).map((concept) => (
          <li key={concept.slug} className="py-5">
            <Link href={`/concepts/${concept.slug}`} className="text-2xl text-foreground no-underline hover:text-accent">
              {concept.title}
            </Link>
            <p className="mt-2 leading-7">{concept.oneSentence}</p>
            {concept.prerequisites.length > 0 ? (
              <p className="mt-2 text-sm text-muted">
                Read first: {concept.prerequisites.map((item) => item.title).join(", ")}
              </p>
            ) : null}
          </li>
        ))}
      </ol>
    </div>
  );
}
