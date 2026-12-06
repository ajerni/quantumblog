import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About",
  description:
    "A Saturday quantum computing brief for people who know software and have not learned the math.",
};

export default function AboutPage() {
  return (
    <article className="text-lg leading-8">
      <h1 className="text-4xl">About</h1>
      <p className="mt-4">
        Quantum Weekly is a Saturday reading for people who want to follow and learn
        quantum computing without being a math whiz.
      </p>
      <p className="mt-3">
        Each issue covers the previous weeks industry and research news. It is short on purpose. A quiet
        week stays short.
      </p>

      <h2 className="mt-8 text-2xl">How to read a story</h2>
      <p className="mt-3">
        The headline and the brief are written here: what happened, what was actually
        demonstrated, and why it matters. The link at the bottom goes to the original article.
        The full piece stays with the source.
      </p>
      <p className="mt-3">
        When an announcement sounds bigger than the evidence, the card splits it in two.{" "}
        <span className="font-semibold text-warn">Claim</span> is what the source wants you to
        believe. <span className="font-semibold">What was shown</span> is the result that was
        actually reported.
      </p>
      <p className="mt-3">
        Concept links under the brief are the ideas that story depends on. Those cards live in
        the <Link href="/concepts">concept map</Link>: an analogy from software, what the word
        means when it shows up in the news, and one sentence of math folded away until you want
        it.
      </p>

      <h2 className="mt-8 text-2xl">Who checks it</h2>
      <p className="mt-3">
        A model drafts the issue from that week&apos;s reporting. A person reads the draft against
        the source and publishes it. If a report is too thin to support a brief, it stays off the
        page.
      </p>
    </article>
  );
}
