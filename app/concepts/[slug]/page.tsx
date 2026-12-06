import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getConcept } from "@/lib/data";

export default function ConceptPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted">Loading the card…</p>}>
      <ConceptCard params={params} />
    </Suspense>
  );
}

async function ConceptCard({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const concept = await getConcept(slug);
  if (!concept) notFound();

  return (
    <article>
      <p className="text-sm text-muted">
        <Link href="/concepts">Concepts</Link>
      </p>
      <h1 className="mt-2 text-4xl">{concept.title}</h1>
      <p className="mt-4 text-xl leading-8">{concept.oneSentence}</p>
      {concept.prerequisites.length > 0 ? (
        <p className="mt-4 text-sm text-muted">
          Read first:{" "}
          {concept.prerequisites.map((item, index) => (
            <span key={item.slug}>
              {index > 0 ? ", " : ""}
              <Link href={`/concepts/${item.slug}`}>{item.title}</Link>
            </span>
          ))}
        </p>
      ) : null}
      <Section title="An analogy">{concept.analogy}</Section>
      <Section title="In the news">{concept.inTheNews}</Section>
      <Section title="What this is not">{concept.notThis}</Section>
      <details className="mt-8 border-t border-line pt-4">
        <summary className="cursor-pointer text-lg">Later, the math</summary>
        <p className="mt-3 leading-7">{concept.mathLater}</p>
      </details>
    </article>
  );
}

function Section({ title, children }: { title: string; children: string }) {
  return (
    <section className="mt-8">
      <h2 className="text-2xl">{title}</h2>
      <p className="mt-2 text-lg leading-8">{children}</p>
    </section>
  );
}
