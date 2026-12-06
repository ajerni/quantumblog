import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <article className="text-lg leading-8">
      <h1 className="text-4xl">About</h1>
      <p className="mt-4">
        Quantum Weekly is a Saturday brief for people who can read a software blog and have not
        learned linear algebra. The homepage is last week&apos;s quantum news, rewritten so you can
        tell what actually happened. Each story points at a concept card. The cards are the
        learning section.
      </p>
      <h2 className="mt-8 text-2xl">How an issue is made</h2>
      <p className="mt-3">
        On Saturday morning a job on n8n searches the previous Saturday through Friday with Exa.
        There are three searches: known outlets, open industry news, and research papers. The
        model that writes the brief sees the title and Exa&apos;s highlights, and nothing else. If
        the highlights are empty, the item is dropped. You approve the draft before it is public.
      </p>
      <p className="mt-3">
        The brief is original text. This site stores the headline, the date, the source link, and
        our summary. It does not keep the full article. A claim that sounds like hype gets two
        lines: the claim, and what was actually shown.
      </p>
      <h2 className="mt-8 text-2xl">What grows later</h2>
      <p className="mt-3">
        The concept list is closed. A story that needs a missing idea files a suggestion, and a
        person writes the card. A weekly essay, ordered trails through the map, and a small
        circuit on the Circuits card can come after the brief is trustworthy.
      </p>
    </article>
  );
}
