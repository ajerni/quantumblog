import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConceptFigure } from "@/components/concept-figure";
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
      <ConceptFigure slug={concept.slug} />
      <Section title="In plain terms">{concept.analogy}</Section>
      <Section title="In a headline">{concept.inTheNews}</Section>
      <Section title="Easy to misread">{concept.notThis}</Section>
      <details className="mt-8 border-t border-line pt-4">
        <summary className="cursor-pointer text-lg">The arithmetic, if you want it</summary>
        <Prose text={concept.mathLater} />
      </details>
    </article>
  );
}

function Section({ title, children }: { title: string; children: string }) {
  return (
    <section className="mt-8">
      <h2 className="text-2xl">{title}</h2>
      <Prose text={children} />
    </section>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <div className="mt-2 space-y-4">
      {text.split(/\n\n+/).map((paragraph) => (
        <p key={paragraph} className="text-lg leading-8">
          {paragraph}
        </p>
      ))}
    </div>
  );
}
