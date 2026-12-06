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
    'A qubit is the quantum stand-in for a bit: a device we prepare so that, until we look, its description carries both 0 and 1, with weights that set the odds.',
    'A classical bit is a boolean. A qubit is a variable you are not allowed to read directly. You only get a sample, and reading it overwrites it.',
    'A headline that says "50 qubits" is talking about the size of the machine, not whether the machine did anything useful. "Logical qubit" means several noisy qubits standing in for one quieter one. That card is Error correction.',
    'A qubit is not a bit that holds both values the way two threads would. You get one answer when you measure.',
    'The weights are complex numbers called amplitudes, and the qubit is a unit vector with two entries.',
    1
  ),
  (
    'superposition',
    'Superposition',
    'Superposition is the name for that prepared "both, with weights" state, before anyone measures.',
    'It is closer to a coin still in your hand, with a physical plan for the flip, than to a coin you simply have not looked at. The plan can cancel, which ordinary uncertainty cannot do.',
    'When a story says a chip "held a superposition", it means that state survived long enough to use.',
    'Superposition is not a pair of answers you can read at the same time.',
    'Adding those weights, including the kind that cancel, is called interference.',
    2
  ),
  (
    'entanglement',
    'Entanglement',
    'Entanglement means two or more qubits share one description, so a measurement on one changes what you should expect from the other.',
    'Two servers that do not each have a config file. There is one shared config, and reading one tells you the other, because there was never a separate status.',
    'A Bell pair is the smallest demo: two qubits, linked answers, every time you measure. "We entangled N qubits" is the same idea, larger.',
    'Entanglement is not a signal. You cannot use it to send a message faster than light. The link shows up when the two sides compare notes.',
    'The joint state does not factor into one state per qubit.',
    3
  ),
  (
    'measurement',
    'Measurement',
    'Measurement is the step that asks a qubit a question and gets one classical bit back. The superposition you had is gone.',
    'Ending a transaction. Before commit, several writes were still open. Commit returns one result and throws the rest away. Which question you ask changes the statistics.',
    '"Readout fidelity" is how often this step itself is wrong. A beautiful circuit can still be spoiled at the last instruction.',
    'Measurement is not a passive peek. It is an operation, and it is destructive.',
    'The probability of each result is the square of the size of the matching weight.',
    4
  ),
  (
    'circuits',
    'Circuits and gates',
    'A quantum program is a circuit: gates on qubits, then a measurement. A gate is a reversible step. Hadamard creates superposition. CNOT links two qubits.',
    'A pure function drawn as a wiring diagram. Hadamard on qubit 0 and CNOT from 0 to 1 is the usual first program, a Bell pair. That is the circuit in a first Qiskit notebook.',
    '"Circuit depth" is how many steps long the program is. Deeper circuits ask more of a noisy machine.',
    'A gate is not an if-statement. You do not branch on a qubit value in the middle of the circuit without measuring, and measuring ends that part of the quantum computation.',
    'Each gate is a unitary matrix. You can read a circuit diagram without the matrices.',
    5
  ),
  (
    'noise',
    'Noise',
    'Noise means the machine does not do the gate you asked for. The environment flips and leaks the qubits, so a result is a pile of repeated runs.',
    'A flaky integration test. The shape of the answer is visible, and you still have to rerun it. NISQ is the name for this era: noisy, intermediate-scale quantum.',
    'Coherence time, gate fidelity, and error rate are the numbers that matter. A lower error rate is the product story. The raw qubit count is not.',
    'Noise here is not hiss on a recording. It is the computation itself being wrong.',
    'The state stops being one clean vector and becomes a mixture of the intended state and the errors.',
    6
  ),
  (
    'error-correction',
    'Error correction',
    'Error correction spreads one logical qubit across many physical qubits so that noise on a few of them can be caught without looking at the value you are protecting.',
    'RAID with checksums, with one twist: you are not allowed to read the file to check it. You measure the symptoms. Reading the file would destroy the superposition.',
    'The milestone is a logical qubit that lasts longer than the physical qubits it is made of, or a device operating below the threshold where adding qubits helps. A press release that says "error correction" without that comparison is usually not the milestone.',
    'This is not "run it three times and vote". That weaker idea is error mitigation. Correction also is not free: one good qubit costs many noisy ones.',
    'The news phrase "below threshold" means the physical error is low enough that a bigger code gets better, not worse.',
    7
  ),
  (
    'machines',
    'Machines',
    'Quantum computer is several incompatible hardware bets: superconducting chips, trapped ions, neutral atoms, and photons.',
    'The word "database" in 1975. The engine decides which programs are even plausible. Superconducting chips, the IBM and Google kind, are fast and made like electronics, and they are cold and noisy. Trapped ions, Quantinuum and IonQ, are slower and calmer. Neutral atoms are arrays held by light. Photonic machines use light.',
    'When a story names a company, map it to the engine. Qubit counts compare inside one family, not across them.',
    'These are not slightly different SKUs of the same chip. A circuit that fits one can be a bad fit for another.',
    'Each device has its own native operations. You can ignore why until you care that one gate is built in and another is compiled.',
    8
  ),
  (
    'advantage',
    'Quantum advantage',
    'Quantum advantage is a claim that a quantum computer did a task a classical computer cannot match in practice. The task is often narrow.',
    'A new index that wins a benchmark the vendor wrote. The number can be real and still not be a product. Ask for the workload and the classical baseline.',
    'Split every supremacy or advantage headline into the claim and what was shown. Random-circuit sampling is not a broken encryption scheme. A chemistry demo on a handful of qubits is not a drug.',
    'Advantage does not mean quantum is faster at everything. For most software you write today, it is not faster at all.',
    'The complexity class BQP is the formal bucket. The news needs the workload and the baseline, not the class.',
    9
  ),
  (
    'algorithms',
    'Algorithms',
    'A few famous quantum algorithms are tasks, not a sprinkle you add to a web app: simulate a molecule, search with a square-root speedup, or factor numbers once error-corrected machines exist.',
    'You already know the gap between a sorting algorithm and a startup that says AI. Same gap here. Grover is the search speedup, real and limited. Shor is the factoring one, and it threatens some cryptography only on machines we do not have. Simulation is the near-term bet, because the machine is made of the same physics as the molecule.',
    'If a story does not name the task, it is not an algorithm result. Most "quantum AI" headlines are a small experiment or a marketing name.',
    'There is no general quantum speedup for ordinary software.',
    'Grover is amplitude amplification. Shor finds a period. Simulation builds the physics in steps, or trains a short circuit. The names are enough for now.',
    10
  ),
  (
    'python-cloud',
    'Python and the cloud',
    'You write a circuit in Python, usually with Qiskit, and send it to a simulator on your laptop or to a machine in someone else''s lab through a cloud.',
    'Writing SQL against SQLite, then pointing the same client at a hosted database. The call looks similar. The failures do not. A simulator is ordinary arithmetic on a classical CPU. It is exact for a few qubits and impossible for many. The cloud chip is the noisy real thing.',
    '"Available on the cloud" often means a simulator, or a queue on a small real chip. Read which one.',
    'Importing Qiskit does not make your laptop a quantum computer.',
    'The simulator stores one weight per possible bitstring. Two qubits is four numbers. Ten is about a thousand. Thirty is about a billion. That is why simulators stop.',
    11
  ),
  (
    'math-later',
    'What the math is',
    'The math is linear algebra: a list of complex weights, one per possible bitstring, kept at length 1. A gate rotates the list. A measurement rolls one classical outcome and throws the list away.',
    'You can use Git without deriving the hash. You cannot debug a corrupted packfile without the format. The news on this site is Git. A paper is the packfile. You can read every other card without the arithmetic.',
    'Kets, bras, and Greek letters in a figure are names for the list and for a score of how close the real list was to the intended one. "Fidelity 0.99" is that score.',
    'Skipping the math for now does not mean the field has none. It means the math can wait until a specific paper is worth unpacking.',
    'When you want it: complex numbers, then vectors, then unitary matrices. In that order.',
    12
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

insert into public.concept_prerequisites (concept_id, prerequisite_id)
select c.id, p.id
from (
  values
    ('superposition', 'qubit'),
    ('measurement', 'qubit'),
    ('entanglement', 'superposition'),
    ('circuits', 'qubit'),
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
