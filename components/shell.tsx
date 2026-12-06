import Link from "next/link";

const links = [
  { href: "/", label: "This week" },
  { href: "/weeks", label: "Archive" },
  { href: "/concepts", label: "Concepts" },
  { href: "/about", label: "About" },
  { href: "/review", label: "Review" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 py-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.18em] text-warn uppercase">
              Saturday brief
            </p>
            <Link href="/" className="text-foreground no-underline">
              <span className="font-display text-3xl">Quantum Weekly</span>
            </Link>
          </div>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="text-foreground no-underline hover:text-accent">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">{children}</main>
      <footer className="border-t border-line">
        <p className="mx-auto w-full max-w-3xl px-5 py-6 text-sm text-muted">
          Machine-drafted, then checked by an editor. Stories link out. Full articles stay with the source.
        </p>
      </footer>
    </>
  );
}
