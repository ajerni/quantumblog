-- Quantum Weekly schema for the Supabase at supabase.wineagent.ch.
-- Public reads published rows. Editors and the service role write.
-- After you create a login in Authentication, add yourself:
--   insert into public.editors (user_id) values ('YOUR-USER-UUID');

create table if not exists public.editors (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.issues (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,
  week_end date not null,
  publish_on date not null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  raw_object_key text,
  created_at timestamptz not null default now()
);

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  issue_id uuid not null references public.issues (id) on delete cascade,
  lane text not null check (lane in ('industry', 'research')),
  headline text not null,
  brief text not null,
  claim text,
  shown text,
  source_name text not null,
  source_url text not null,
  source_published_at timestamptz,
  highlights text not null,
  status text not null default 'included' check (status in ('included', 'dropped')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (issue_id, source_url)
);

create table if not exists public.concepts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  one_sentence text not null,
  analogy text not null,
  in_the_news text not null,
  not_this text not null,
  math_later text not null,
  position integer not null,
  status text not null default 'published' check (status in ('draft', 'published'))
);

create table if not exists public.concept_prerequisites (
  concept_id uuid not null references public.concepts (id) on delete cascade,
  prerequisite_id uuid not null references public.concepts (id) on delete cascade,
  primary key (concept_id, prerequisite_id),
  check (concept_id <> prerequisite_id)
);

create table if not exists public.story_concepts (
  story_id uuid not null references public.stories (id) on delete cascade,
  concept_id uuid not null references public.concepts (id) on delete cascade,
  primary key (story_id, concept_id)
);

create table if not exists public.concept_suggestions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid references public.stories (id) on delete cascade,
  suggested_name text not null,
  reason text,
  status text not null default 'open' check (status in ('open', 'accepted', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists stories_issue_position_idx on public.stories (issue_id, position);
create index if not exists concepts_position_idx on public.concepts (position);

create or replace function public.is_editor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.editors where user_id = auth.uid()
  );
$$;

alter table public.editors enable row level security;
alter table public.issues enable row level security;
alter table public.stories enable row level security;
alter table public.concepts enable row level security;
alter table public.concept_prerequisites enable row level security;
alter table public.story_concepts enable row level security;
alter table public.concept_suggestions enable row level security;

drop policy if exists editors_self_read on public.editors;
create policy editors_self_read on public.editors
  for select using (user_id = auth.uid());

drop policy if exists issues_public_read on public.issues;
create policy issues_public_read on public.issues
  for select using (status = 'published');

drop policy if exists issues_editor_all on public.issues;
create policy issues_editor_all on public.issues
  for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists stories_public_read on public.stories;
create policy stories_public_read on public.stories
  for select using (
    status = 'included'
    and exists (
      select 1 from public.issues i
      where i.id = stories.issue_id and i.status = 'published'
    )
  );

drop policy if exists stories_editor_all on public.stories;
create policy stories_editor_all on public.stories
  for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists concepts_public_read on public.concepts;
create policy concepts_public_read on public.concepts
  for select using (status = 'published');

drop policy if exists concepts_editor_all on public.concepts;
create policy concepts_editor_all on public.concepts
  for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists prerequisites_public_read on public.concept_prerequisites;
create policy prerequisites_public_read on public.concept_prerequisites
  for select using (
    exists (
      select 1 from public.concepts c
      where c.id = concept_id and c.status = 'published'
    )
    and exists (
      select 1 from public.concepts c
      where c.id = prerequisite_id and c.status = 'published'
    )
  );

drop policy if exists prerequisites_editor_all on public.concept_prerequisites;
create policy prerequisites_editor_all on public.concept_prerequisites
  for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists story_concepts_public_read on public.story_concepts;
create policy story_concepts_public_read on public.story_concepts
  for select using (
    exists (
      select 1
      from public.stories s
      join public.issues i on i.id = s.issue_id
      where s.id = story_id
        and s.status = 'included'
        and i.status = 'published'
    )
  );

drop policy if exists story_concepts_editor_all on public.story_concepts;
create policy story_concepts_editor_all on public.story_concepts
  for all using (public.is_editor()) with check (public.is_editor());

drop policy if exists suggestions_editor_all on public.concept_suggestions;
create policy suggestions_editor_all on public.concept_suggestions
  for all using (public.is_editor()) with check (public.is_editor());

grant usage on schema public to anon, authenticated, service_role;
grant select on public.issues, public.stories, public.concepts, public.concept_prerequisites, public.story_concepts to anon;
grant select, insert, update, delete on public.editors, public.issues, public.stories, public.concepts, public.concept_prerequisites, public.story_concepts, public.concept_suggestions to authenticated;
grant all on public.editors, public.issues, public.stories, public.concepts, public.concept_prerequisites, public.story_concepts, public.concept_suggestions to service_role;

insert into public.concepts (slug, title, one_sentence, analogy, in_the_news, not_this, math_later, position)
values
  (
    'qubit',
    'Qubit',
    $c$A qubit is the basic unit a quantum computer works with. You prepare it, change it step by step, and when you finally read it, you get an ordinary 0 or 1.$c$,
    $c$An ordinary bit is a switch: off or on, and you can check it as often as you like without changing it. A qubit is a physical object, such as a tiny superconducting circuit, a single trapped atom, or a particle of light, that can also be put into states in between.

"In between" does not mean a hidden 0 or 1 that you simply have not looked at yet. It is a real physical state with two ingredients: how likely each answer is, and a hidden alignment between the two possibilities, which physicists call phase. You never see the phase directly, but it decides how later steps combine. That is the part a quantum computer actually computes with.$c$,
    $c$"A 50-qubit processor" describes size, not usefulness. A machine with more qubits but higher error rates can do less than a smaller, cleaner one.

"Logical qubit" means a group of physical qubits working together as one more reliable qubit. That has its own card, Error correction.$c$,
    $c$A qubit does not store 0 and 1 side by side for you to read both. Reading it gives one bit, and the in-between state is gone.$c$,
    $c$The state is written as two numbers called amplitudes, one for 0 and one for 1. They are complex numbers. The chance of each answer is the square of its amplitude's size, and the two chances add up to 1. The phase is the angle between those two complex numbers.$c$,
    1
  ),
  (
    'superposition',
    'Superposition',
    $c$Superposition is the in-between state of a qubit before it is read: both answers are still possible, each with its own weight.$c$,
    $c$Think of a coin. Once it has landed under a cup, it is heads or tails; you just do not know which. That is ordinary uncertainty. A qubit in superposition has not landed. Its weights are part of the physical state, not a gap in your knowledge.

The practical difference: weights in a superposition can add up or cancel each other out, like waves on water. Ordinary probabilities can only add. A quantum algorithm is arranged so that the paths leading to wrong answers cancel and the paths leading to the right answer reinforce. That effect is called interference, and it is where any quantum speedup comes from.$c$,
    $c$"Held in superposition for one millisecond" means the delicate state survived that long before its surroundings disturbed it. Longer is better, because every step of a computation takes time. That is why stories about superposition usually turn into stories about noise.$c$,
    $c$Superposition does not mean the computer tries every answer at once and hands you the best one. Reading the result gives one answer, chosen by chance according to the weights. Without interference to steer those weights, superposition alone is no better than guessing.$c$,
    $c$The weights are amplitudes. Interference is amplitudes adding when they have the same sign and subtracting when they have opposite signs. The chance of a result is the square of the size of its final amplitude.$c$,
    2
  ),
  (
    'entanglement',
    'Entanglement',
    $c$Entanglement links two or more qubits so that they no longer have separate states. When read, their results are related in a way that independent objects cannot imitate.$c$,
    $c$Read two entangled qubits in the usual way and the answers match every time, even though each answer on its own is a random 0 or 1.

That much could be faked: two people agree in advance to both say "heads". The surprise appears when the two qubits are measured along different directions, chosen at the last moment. The pattern of agreement is then stronger than any plan made in advance could produce. Experiments testing this, called Bell tests, won the 2022 Nobel Prize in Physics. So the answers were not decided beforehand, and yet no signal travels between the qubits.

Inside a quantum computer, entanglement is a working ingredient. Useful algorithms need it, and producing it reliably across many qubits is one of the hard parts.$c$,
    $c$A "Bell pair" is the simplest case: two entangled qubits. When a chip "entangled 50 qubits", the question is how well, so look for a fidelity number. For quantum networks, distance is the achievement: entanglement shared between cities or through a satellite.$c$,
    $c$Entanglement cannot send a message, faster than light or otherwise. Each side sees only random results. The link appears only when both sets of results are brought together and compared, and that comparison needs ordinary communication.$c$,
    $c$The state of the pair cannot be written as one state for the first qubit combined with one state for the second. The simplest example gives equal weight to the outcomes 00 and 11, and none to 01 or 10.$c$,
    3
  ),
  (
    'measurement',
    'Measurement',
    $c$Measurement reads a qubit and returns an ordinary 0 or 1. It ends the superposition: what was in between becomes one definite answer.$c$,
    $c$Reading a qubit is not like glancing at a dial. It is an action that makes the qubit settle on one answer, at random, with the odds its state carried. Afterward the qubit simply is that answer.

This has two consequences. First, a single run tells you little: if the odds were 70 to 30, one reading only says 0 or 1. Quantum programs are therefore run hundreds or thousands of times, called shots, and the result is the pattern across all of them. Second, there is no peeking. You cannot check the state halfway and carry on as if nothing happened, and you cannot make a copy of an unknown quantum state to inspect instead. Physics rules out the copy.$c$,
    $c$"Readout fidelity" says how often the reading reports the correct value, for example 99.5 percent. A program can run perfectly and still be spoiled by a bad readout at the end. When a paper quotes a fidelity, check whether it refers to the gates, the readout, or the whole run.$c$,
    $c$Measurement is not a passive look. It changes the qubit, and whatever the superposition held beyond the one answer you got is lost.$c$,
    $c$The chance of each result is the square of the matching amplitude's size. Measuring "along a different direction" is the same as applying a gate first and then reading normally. The rule against copying is called the no-cloning theorem.$c$,
    4
  ),
  (
    'gates',
    'Gates',
    $c$A gate is a single operation on one or two qubits, the quantum version of one step in a calculation. It changes a qubit's state without reading it.$c$,
    $c$Ordinary computers are built from logic gates such as AND and OR. Quantum computers use quantum gates. The difference is that a quantum gate never reads the qubit and never throws information away, so every gate can be undone by another gate. Three gates appear in nearly every introduction.

X flips the qubit: 0 becomes 1 and 1 becomes 0. It is the quantum version of NOT.

H, the Hadamard gate, turns a definite 0 or 1 into an even superposition, where both answers are equally likely. Apply H a second time and the qubit returns exactly to where it started. That would be impossible if the even odds were a coin toss. It works because the two halves cancel and reinforce: interference in its smallest form.

CNOT works on two qubits, a control and a target. It flips the target if the control is 1. When the control is in superposition, CNOT ties the two qubits together. This is the usual way to create entanglement.$c$,
    $c$Hardware announcements quote "gate fidelity", often separately for one-qubit and two-qubit gates. The two-qubit number is the one to watch: those gates are slower, fail more often, and most programs need many of them. Each machine has a small set of built-in "native" gates, and every other gate is assembled from those.$c$,
    $c$H does not hand you both answers. It sets even odds, and an answer appears only when the qubit is measured. A gate also does not look at a qubit and decide what to do. It acts on whatever state is there.$c$,
    $c$Each gate is a unitary matrix: a rotation of the amplitudes that keeps the total chance at 100 percent. Every rotation can be reversed, which is why every gate can be undone.$c$,
    5
  ),
  (
    'circuits',
    'Circuits',
    $c$A circuit is a complete quantum program: a sequence of gates applied to a set of qubits, followed by measurements that turn the result into ordinary bits.$c$,
    $c$Quantum programs are drawn a bit like sheet music. Each horizontal line is one qubit, and time runs from left to right. A box on a line is a gate acting on that qubit. A vertical line joining two qubits is a two-qubit gate such as CNOT. The symbol at the end, drawn here as M, is a measurement.

The classic first circuit, shown above, uses two qubits: H on the top qubit, then a CNOT from the top qubit to the bottom one, then a measurement of both. The result is a Bell pair. Run it many times and you get 00 about half the time and 11 the other half, never 01 or 10. Programs written in Python with toolkits such as Qiskit build exactly this kind of diagram, even though they look like ordinary code.$c$,
    $c$Two numbers describe a circuit's size. Width is how many qubits it uses. Depth is how many steps it takes. Depth is usually the harder limit: every extra step gives noise another chance to creep in, so on today's machines a long circuit can end up producing mostly noise.$c$,
    $c$A circuit is not an ordinary program with loops and if-statements running on the qubits. Any decision based on a result needs a measurement first. Newer machines can measure some qubits partway through and choose the next gates from that result, called dynamic circuits, but the decision is still made on ordinary bits.$c$,
    $c$Mathematically, a circuit is its gate matrices multiplied together and applied to the starting state, followed by measurement. In the usual notation the first gate is written on the right. For reading the news, the diagram is enough.$c$,
    6
  ),
  (
    'noise',
    'Noise',
    $c$Noise is everything that makes a quantum computer stray from its program: gates that are slightly off, qubits that drift while they wait, and readouts that report the wrong value.$c$,
    $c$Qubits are extremely sensitive. Stray heat, vibration, electromagnetic interference, and tiny flaws in the material all disturb them. A gate meant to rotate a qubit by a precise amount rotates it slightly too far. A qubit waiting for its turn slowly loses its superposition, a process called decoherence.

Each error is small, but they pile up, like a photocopy of a photocopy: after enough copies the page is unreadable. That is why today's machines can only run fairly short programs before the answer is buried.

The current period is often called NISQ, short for noisy intermediate-scale quantum. The machines have from dozens to a few thousand qubits: big enough to be interesting, too noisy for fully error-corrected computing.$c$,
    $c$The numbers to look for are coherence time (how long a qubit keeps its state), gate error rate or gate fidelity (how often an operation goes wrong), and readout error. They matter more than the qubit count. A smaller machine with lower error rates can be more useful than a bigger, noisier one. Compare these numbers within the same type of hardware; see Machines.$c$,
    $c$Even a perfect, noise-free quantum computer would need repeated runs, because each measurement is a random draw. Noise is something else: it distorts the pattern of those draws, until the most common result may no longer be the right one.$c$,
    $c$In the math, noise turns a clean state into a mixture of the intended state and error states, described by a density matrix. In an experiment it shows up as a histogram of results with bars where there should be none.$c$,
    7
  ),
  (
    'error-correction',
    'Error correction',
    $c$Error correction combines many physical qubits into one more reliable "logical" qubit, so that errors can be found and repaired while the computation runs.$c$,
    $c$Ordinary computers protect data with redundancy: store extra information, then use it to spot and fix mistakes. The simplest version keeps three copies and goes with the majority.

Quantum computers face two extra obstacles. You cannot copy a qubit, and you cannot look at it to check, because measuring destroys the superposition. Quantum error correction gets around both. It spreads the information of one qubit across many, then repeatedly measures only how the qubits relate to each other, such as "do these two agree?". Those checks reveal whether and where an error happened without revealing the protected value. The machine then applies a fix and carries on.

Qubits also suffer more kinds of error than bits. Besides flips between 0 and 1, the hidden phase can be disturbed, and a code has to catch both.$c$,
    $c$The milestone comes in two forms. Either a logical qubit outlasts or outperforms the physical qubits it is made from, or a machine runs "below threshold", meaning a bigger code makes the logical qubit better rather than worse. Google reported below-threshold operation in 2024. A press release that says "error correction" without such a comparison often describes only a partial step.$c$,
    $c$Error correction is not the same as error mitigation. Mitigation cleans up results statistically after many runs. It helps today, but it does not scale to long computations. Correction is also expensive: one logical qubit can take dozens to thousands of physical qubits, depending on the code and how noisy the hardware is.$c$,
    $c$Codes such as the surface code arrange qubits in a grid. Helper qubits measure parity, whether neighbors agree, and an ordinary computer decodes the pattern of results to locate the error. Below threshold, each step up in code size cuts the logical error rate by a roughly constant factor.$c$,
    8
  ),
  (
    'machines',
    'Machines',
    $c$"Quantum computer" covers several very different technologies. Each builds qubits from something else, and each has its own strengths and weaknesses.$c$,
    $c$Superconducting circuits (IBM, Google, Rigetti) are tiny electrical circuits on a chip, cooled to about a hundredth of a degree above absolute zero. Their gates are very fast, and they are made with methods borrowed from chip manufacturing. Their qubits keep their state only briefly, and each qubit usually interacts only with its neighbors.

Trapped ions (Quantinuum, IonQ) are individual charged atoms held by electric fields in a vacuum. Their operations are slower, but they are among the most accurate, and any qubit can interact with any other.

Neutral atoms (QuEra, Pasqal, Atom Computing) are uncharged atoms held by focused laser beams in large, rearrangeable grids. Their qubit counts are growing quickly.

Photonic systems (PsiQuantum, Xanadu) compute with particles of light. The light itself needs no deep cooling, though the detectors that count single photons usually do.

Others are at an earlier stage. Silicon spin qubits (Intel and others) aim to reuse standard chip factories. Topological qubits (Microsoft) are designed to be naturally protected from errors, but are still being proven.$c$,
    $c$When a story names a company, place it in the right family first. Qubit counts compare well only within one family: 100 superconducting qubits and 100 trapped ions differ in speed, accuracy, and how they connect. Fidelity, speed, and connectivity tell you more than size.$c$,
    $c$These are not different brands of the same product. A program tuned for one type of machine can run poorly on another. The gap is closer to a petrol car versus an electric car than to two models of the same car.$c$,
    $c$Each technology has its own native gates. Other gates are translated into those, which can make a program longer, and that matters when comparing benchmark results across machines.$c$,
    9
  ),
  (
    'advantage',
    'Quantum advantage',
    $c$Quantum advantage is the claim that a quantum computer solved a specific problem better or faster than the best classical computers could. So far, the problems have been narrow.$c$,
    $c$The claim is only as good as its details. Three questions sort most stories. What exactly was computed? Which classical method and hardware was it compared against? Does anyone need that problem solved?

The older term "quantum supremacy" means the same thing. Such claims also tend to be challenged. After Google's 2019 announcement, researchers found much faster classical methods for the same task, which narrowed the gap considerably. A claim grows stronger as it survives those attempts.$c$,
    $c$Separate the claim from what was shown. "Random circuit sampling" is a deliberately artificial problem, designed to be hard for classical computers. It is a fair test of hardware, not a useful job. A chemistry calculation on a few dozen qubits is not a new drug. If an article never says what the quantum machine was compared against, the claim is incomplete.$c$,
    $c$Advantage on one problem does not make quantum computers faster in general. For almost everything people use computers for, a quantum computer is slower and more expensive, and is expected to stay that way.$c$,
    $c$Computer scientists call the problems a quantum computer can solve efficiently BQP. That BQP reaches beyond what classical computers can do efficiently is widely believed but not proven, which is one reason experimental claims matter.$c$,
    10
  ),
  (
    'algorithms',
    'Algorithms',
    $c$A quantum algorithm is a recipe that uses interference to make the right answer likely. Only a handful of problems are known to get a large speedup from one.$c$,
    $c$Three names cover most headlines.

Shor's algorithm factors large numbers into their primes. Much of today's internet encryption relies on that being practically impossible. Shor would make it fast, but only on a large, error-corrected machine that does not exist yet. Governments and companies are already moving to new "post-quantum" encryption, standardized by the US agency NIST in 2024, partly because data captured today could be decrypted later.

Grover's algorithm searches an unsorted collection in about the square root of the usual number of steps: about a thousand checks for a million items instead of up to a million. That is a real but modest speedup, and real databases are usually sorted or indexed anyway, so the practical benefit is limited.

Simulating molecules and materials is the most promising near-term use. Molecules follow quantum physics, so a quantum computer can model them more naturally than a classical computer, which has to track an exponentially growing number of possibilities.$c$,
    $c$If a story does not say which problem was solved, it is not reporting an algorithm result. "Quantum optimization", "quantum machine learning", and "quantum AI" are active research areas, but none has a proven practical advantage yet. Ask what problem was solved and which classical method it beat.$c$,
    $c$There is no general quantum speedup for ordinary software. A quantum computer would not make a spreadsheet, a website, or a video game faster.$c$,
    $c$Grover repeatedly boosts the amplitude of the answers you want, a technique called amplitude amplification. Shor uses a quantum Fourier transform to find a repeating pattern, a period, from which ordinary math extracts the factors. Simulation either steps the physics forward in small time slices or tunes a short circuit to approximate a molecule's energy.$c$,
    11
  ),
  (
    'python-cloud',
    'Python and the cloud',
    $c$Quantum programs are usually written in Python, then run either on a simulator on an ordinary computer or on a real quantum machine reached over the internet.$c$,
    $c$Most people never touch quantum hardware directly. They write a circuit in Python using a toolkit such as Qiskit (IBM), Cirq (Google), or a vendor's own library, and submit it through a cloud service such as IBM Quantum, Amazon Braket, or Azure Quantum. The job waits in a queue, runs on a machine in a lab, and comes back as counts of results.

A simulator is to a quantum computer what a flight simulator is to a plane. It runs on an ordinary computer, gives exact, noise-free results, and is ideal for learning, but only for small circuits. Every added qubit doubles the memory it needs, so somewhere around 40 to 50 qubits ordinary simulation stops, even on supercomputers.$c$,
    $c$"Available in the cloud" can mean access to a real machine or only to a simulator. A result in a press release or paper should say which one produced it, and with how many qubits.$c$,
    $c$Installing a quantum toolkit does not turn a laptop into a quantum computer. Until a job is sent to real hardware, the laptop is only calculating what a quantum computer would do.$c$,
    $c$A simple simulator stores one amplitude for every possible combination of bits: 4 for two qubits, about a thousand for ten, about a billion for thirty, which needs around 16 gigabytes of memory. Cleverer methods can handle some larger circuits, which is why quantum advantage claims get challenged.$c$,
    12
  ),
  (
    'math-later',
    'The math behind it',
    $c$Underneath every other card is a branch of mathematics called linear algebra. You can follow the news without it; this card says what it is, in case you want to go further.$c$,
    $c$The core idea is a list of numbers. For a set of qubits, the list has one entry for every possible combination of 0s and 1s: two entries for one qubit, four for two qubits (00, 01, 10, 11), eight for three, and so on. Each entry is an amplitude, a weight that sets how likely that combination is to come out.

A gate mixes the entries in a precise way, like turning an arrow without changing its length. A measurement picks one combination at random, according to the weights, and discards the rest of the list.

That is the whole picture. Superposition is a list with more than one nonzero entry. Interference is entries adding up or cancelling. Entanglement is a list for several qubits that cannot be split into a separate list for each qubit.$c$,
    $c$Papers use a compact notation. Symbols such as |0⟩ and |1⟩, called kets, stand for the basic states, and a Greek letter such as ψ stands for the whole list. "Fidelity" scores how close the real state came to the intended one: 1 is a perfect match, 0.99 is close. A fidelity of 0.99 for a single gate and 0.99 for a whole long program are very different achievements, because errors accumulate.$c$,
    $c$Reading the news without the math is a sensible order to learn in, not a shortcut around something vague. The math is what makes the predictions precise, and those predictions have held up in experiments for a century.$c$,
    $c$If you want to learn it, the order is: complex numbers, then vectors, then matrices, then the special matrices called unitary matrices. With those, every card on this site becomes a few lines of arithmetic. The figure above, for example, is the Bell pair: the list (1/√2, 0, 0, 1/√2) for 00, 01, 10, 11, which gives a 50 percent chance each of 00 and 11.$c$,
    13
  )
on conflict (slug) do update set
  title = excluded.title,
  one_sentence = excluded.one_sentence,
  analogy = excluded.analogy,
  in_the_news = excluded.in_the_news,
  not_this = excluded.not_this,
  math_later = excluded.math_later,
  position = excluded.position,
  status = 'published';

delete from public.concept_prerequisites cp
using public.concepts c, public.concepts p
where cp.concept_id = c.id
  and cp.prerequisite_id = p.id
  and c.slug = 'circuits'
  and p.slug = 'qubit';

insert into public.concept_prerequisites (concept_id, prerequisite_id)
select c.id, p.id
from (
  values
    ('superposition', 'qubit'),
    ('measurement', 'qubit'),
    ('entanglement', 'superposition'),
    ('gates', 'qubit'),
    ('circuits', 'gates'),
    ('algorithms', 'circuits'),
    ('noise', 'qubit'),
    ('error-correction', 'noise'),
    ('noise', 'machines'),
    ('advantage', 'algorithms'),
    ('python-cloud', 'circuits'),
    ('math-later', 'qubit')
) as edge(concept_slug, prerequisite_slug)
join public.concepts c on c.slug = edge.concept_slug
join public.concepts p on p.slug = edge.prerequisite_slug
on conflict do nothing;
