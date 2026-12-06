function Frame({ caption, children }: { caption: string; children: React.ReactNode }) {
  return (
    <figure className="mt-8 rounded-md border border-line bg-card px-4 py-5">
      {children}
      <figcaption className="mt-4 border-t border-line pt-3 text-sm leading-6 text-muted">{caption}</figcaption>
    </figure>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-sm border border-line bg-background px-3 py-3">
      <p className="text-xs font-semibold tracking-[0.14em] text-warn uppercase">{title}</p>
      <div className="mt-2 text-sm leading-6">{children}</div>
    </div>
  );
}

export function ConceptFigure({ slug }: { slug: string }) {
  switch (slug) {
    case "qubit":
      return (
        <Frame caption="You set the odds in the preparation. The question returns one bit, and that preparation is over.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel title="Bit">
              <p>A switch, already 0 or already 1.</p>
              <p className="mt-2 text-muted">Read it again and you get the same value.</p>
            </Panel>
            <Panel title="Qubit">
              <p>A device prepared with odds, for example 70% chance of 0.</p>
              <p className="mt-2 text-muted">Ask once. You receive 0 or 1, then the odds are gone.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "superposition":
      return (
        <Frame caption="Later gates can pile the weights up or cancel them. That is the useful part, and ordinary uncertainty cannot do it.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold">Reinforce</p>
              <svg viewBox="0 0 220 80" className="mt-2 h-16 w-full" role="img" aria-label="A shallow wave and the taller wave that results when two copies line up">
                <path d="M4 40 L32 32 L60 40 L88 48 L116 40 L144 32 L172 40 L200 48 L216 40" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.4" />
                <path d="M4 40 L32 10 L60 40 L88 70 L116 40 L144 10 L172 40 L200 70 L216 40" fill="none" stroke="#0f5c56" strokeWidth="2" />
              </svg>
              <p className="text-sm text-muted">The chance of this answer goes up.</p>
            </div>
            <div>
              <p className="text-sm font-semibold">Cancel</p>
              <svg viewBox="0 0 220 72" className="mt-2 h-16 w-full" role="img" aria-label="Two opposite waves flatten each other">
                <path d="M4 36 C 24 12, 44 12, 64 36 S 104 60, 124 36 S 164 12, 184 36 S 204 48, 216 36" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
                <path d="M4 36 C 24 60, 44 60, 64 36 S 104 12, 124 36 S 164 60, 184 36 S 204 24, 216 36" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.45" />
                <line x1="4" y1="36" x2="216" y2="36" stroke="#8c3d1e" strokeWidth="2" />
              </svg>
              <p className="text-sm text-muted">The chance of this answer goes to nothing.</p>
            </div>
          </div>
        </Frame>
      );
    case "entanglement":
      return (
        <Frame caption="Each run gives one bit on each side. Across runs the bits agree. No message crosses at the moment of the measurement.">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Four runs of a Bell pair. The two bits always match.</caption>
              <thead>
                <tr className="text-muted">
                  <th className="py-1 pr-4 font-medium">Run</th>
                  <th className="py-1 pr-4 font-medium">Qubit A</th>
                  <th className="py-1 pr-4 font-medium">Qubit B</th>
                  <th className="py-1 font-medium">Agree?</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["1", "0", "0"],
                  ["2", "1", "1"],
                  ["3", "1", "1"],
                  ["4", "0", "0"],
                ].map((row) => (
                  <tr key={row[0]} className="border-t border-line">
                    <td className="py-1.5 pr-4">{row[0]}</td>
                    <td className="py-1.5 pr-4 font-mono">{row[1]}</td>
                    <td className="py-1.5 pr-4 font-mono">{row[2]}</td>
                    <td className="py-1.5 text-accent">yes</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Frame>
      );
    case "measurement":
      return (
        <Frame caption="One reading gives one bit. Only many runs (shots) reveal the odds the state carried.">
          <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
            <Panel title="Before">
              <p>Both answers still possible.</p>
              <p className="mt-2 font-mono text-muted">70% → 0, 30% → 1</p>
            </Panel>
            <p className="text-center text-sm text-muted">read</p>
            <Panel title="After">
              <p>A single bit, for example 0.</p>
              <p className="mt-2 text-muted">The qubit is now simply 0.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "gates":
      return (
        <Frame caption="These three appear in almost every introduction. A real chip has its own small set and builds the rest out of those.">
          <div className="grid gap-3 sm:grid-cols-3">
            <Panel title="X">
              <p className="font-mono">0 → 1</p>
              <p className="font-mono">1 → 0</p>
              <p className="mt-2 text-muted">Swap the two definite values.</p>
            </Panel>
            <Panel title="H">
              <p className="font-mono">0 → even odds</p>
              <p className="font-mono">H twice → 0</p>
              <p className="mt-2 text-muted">Even odds, yet fully reversible. Not a coin toss.</p>
            </Panel>
            <Panel title="CNOT">
              <p>A control and a target.</p>
              <p className="mt-2 text-muted">Flips the target if the control is 1. With the control in superposition, it creates entanglement.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "circuits":
      return (
        <Frame caption="H, then CNOT, then measure both lines. Read left to right. This program creates a Bell pair and records it as two ordinary bits.">
          <div
            className="grid w-fit grid-cols-[2.5rem_2.75rem_1.5rem_2.75rem_1.5rem_2.75rem] items-center gap-x-1 text-sm"
            aria-label="Circuit with H on qubit 0, a CNOT onto qubit 1, and a measurement on each line"
          >
            <span>q0</span>
            <span className="flex h-9 items-center justify-center border border-foreground">H</span>
            <span className="h-px bg-foreground" />
            <span className="col-start-4 row-start-1 row-span-3 flex flex-col items-center self-stretch py-3">
              <span className="h-3 w-3 rounded-full bg-foreground" />
              <span className="w-px flex-1 bg-foreground" />
              <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-foreground text-xs">+</span>
            </span>
            <span className="col-start-5 row-start-1 h-px bg-foreground" />
            <span className="col-start-6 row-start-1 flex h-9 items-center justify-center border border-foreground">M</span>
            <span className="col-start-1 row-start-2 h-6" />
            <span className="col-start-1 row-start-3">q1</span>
            <span className="col-start-2 row-start-3 h-px bg-foreground" />
            <span className="col-start-3 row-start-3 h-px bg-foreground" />
            <span className="col-start-5 row-start-3 h-px bg-foreground" />
            <span className="col-start-6 row-start-3 flex h-9 items-center justify-center border border-foreground">M</span>
          </div>
        </Frame>
      );
    case "noise":
      return (
        <Frame caption="This circuit should give 001 every time. On a noisy machine most runs do, and the rest land elsewhere. The right answer still stands out, until errors become too frequent.">
          <p className="text-sm text-muted">Twenty runs of the same circuit</p>
          <div className="mt-3 flex flex-wrap gap-1.5" aria-hidden="true">
            {["001", "001", "001", "011", "001", "001", "000", "001", "001", "001", "101", "001", "001", "001", "011", "001", "001", "001", "000", "001"].map(
              (bit, index) => (
                <span
                  key={`${bit}-${index}`}
                  className={
                    bit === "001"
                      ? "rounded-sm bg-accent px-1.5 py-0.5 font-mono text-xs text-accent-ink"
                      : "rounded-sm border border-warn px-1.5 py-0.5 font-mono text-xs text-warn"
                  }
                >
                  {bit}
                </span>
              ),
            )}
          </div>
        </Frame>
      );
    case "error-correction":
      return (
        <Frame caption="A small example: nine physical qubits holding one logical qubit. The checks report where something went wrong, not what the stored value is. Practical codes use many more qubits.">
          <div className="grid items-center gap-4 sm:grid-cols-[auto_auto_1fr]">
            <div>
              <div className="grid w-fit grid-cols-3 gap-1" aria-hidden="true">
                {Array.from({ length: 9 }, (_, index) => (
                  <span key={index} className="h-6 w-6 border border-foreground bg-background" />
                ))}
              </div>
              <p className="mt-2 text-xs text-muted">Physical qubits</p>
            </div>
            <p className="text-sm text-muted">checks, not the value</p>
            <Panel title="One logical qubit">
              <p>The qubit the program actually uses.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "machines":
      return (
        <Frame caption="Same word, different machines. A qubit count in one family does not translate to a qubit count in another.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel title="Superconducting">
              <p>Electrical circuits near absolute zero. Very fast gates, short-lived qubits. IBM, Google.</p>
            </Panel>
            <Panel title="Trapped ions">
              <p>Charged atoms in a vacuum. Slower, very accurate, every qubit can reach every other. Quantinuum, IonQ.</p>
            </Panel>
            <Panel title="Neutral atoms">
              <p>Atoms held by laser beams in large, rearrangeable grids. QuEra, Pasqal.</p>
            </Panel>
            <Panel title="Photons">
              <p>Particles of light. The light needs no deep cooling; the detectors usually do. PsiQuantum, Xanadu.</p>
            </Panel>
            <Panel title="Earlier stage">
              <p>Silicon spin qubits (Intel) and topological qubits (Microsoft), still being proven.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "advantage":
      return (
        <Frame caption="Read the lower block first. The upper sentence has to be earned by it.">
          <div className="space-y-3">
            <Panel title="The claim">
              <p>Faster than any classical computer.</p>
            </Panel>
            <Panel title="What has to be on the page">
              <p>This task. This classical program. This size. Someone who wants that task done.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "algorithms":
      return (
        <Frame caption="Three different jobs. A headline that names none of them has not reported an algorithm result.">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Grover, Shor, and simulation, with what each one returns and what hardware it needs</caption>
              <thead>
                <tr className="text-muted">
                  <th className="py-1 pr-3 font-medium">Task</th>
                  <th className="py-1 pr-3 font-medium">What you get</th>
                  <th className="py-1 font-medium">What it needs</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Grover", "Square-root fewer checks of an unsorted list", "A mild gain, often eaten by overhead"],
                  ["Shor", "The factors of a large integer", "Error-corrected machines nobody has yet"],
                  ["Simulation", "The behavior of a molecule or a material", "The current research bet"],
                ].map((row) => (
                  <tr key={row[0]} className="border-t border-line align-top">
                    <td className="py-2 pr-3 font-semibold">{row[0]}</td>
                    <td className="py-2 pr-3">{row[1]}</td>
                    <td className="py-2 text-muted">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Frame>
      );
    case "python-cloud":
      return (
        <Frame caption="Same circuit description, two different machines. A result needs to say which one produced it.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Panel title="Laptop">
              <p>A simulator. Exact arithmetic, and only while the circuit stays small.</p>
            </Panel>
            <Panel title="Lab, via a queue">
              <p>The physical chip. Noisy, limited time, and the actual device.</p>
            </Panel>
          </div>
        </Frame>
      );
    case "math-later":
      return (
        <Frame caption="Two qubits mean a list of four entries. In this entangled pair, half the chance sits on 00 and half on 11, and none on the mixed outcomes. The list cannot be split into one list per qubit.">
          <div className="grid grid-cols-4 gap-2 text-center text-sm" aria-label="Chances for the outcomes 00, 01, 10, and 11 of a Bell pair">
            {[
              ["00", "50%", true],
              ["01", "0%", false],
              ["10", "0%", false],
              ["11", "50%", true],
            ].map(([label, amount, on]) => (
              <div key={String(label)} className="border border-line bg-background px-2 py-3">
                <p className="font-mono">{label}</p>
                <p className={on ? "mt-1 text-accent" : "mt-1 text-muted"}>{amount}</p>
              </div>
            ))}
          </div>
        </Frame>
      );
    default:
      return null;
  }
}
