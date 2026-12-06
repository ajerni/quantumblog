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
    $c$A qubit is the unit a quantum computer works on. You prepare it, run steps on it, and when you finally ask, you get one ordinary answer: 0 or 1.$c$,
    $c$A bit is a switch. It is off or on, and you can read it as often as you like. A qubit is a physical device — a tiny electrical circuit, a trapped atom, a particle of light — prepared so that a later question returns 0 or 1 with odds you set.

Until that question, the device is not a switch hiding one of those values the way a coin under a cup is already heads or tails. The preparation itself is what the next steps change. That is the part you compute with.$c$,
    $c$"50 qubits" is a size, in the same sense as "50 cores". It says how big the machine is. It does not say the machine finished a useful job.

"Logical qubit" means several noisy physical qubits used together as one quieter qubit. That has its own card, Error correction.$c$,
    $c$A qubit does not store 0 and 1 the way two variables would, both sitting there to be read. Ask it, and you receive one bit.$c$,
    $c$The preparation is written as two weights, one for 0 and one for 1. They are complex numbers, and the size of each weight sets the odds. News copy rarely needs that notation.$c$,
    1
  ),
  (
    'superposition',
    'Superposition',
    $c$Superposition is a prepared qubit that still carries both answers, with weights, because it has not been measured yet.$c$,
    $c$A coin under a cup is ordinary uncertainty. It has already landed. Superposition is a different situation: the device has not landed. The weights are the odds you prepared.

The reason anyone bothers is that later steps can make those weights reinforce each other or cancel. Ordinary uncertainty cannot cancel. Raise one answer, wipe another out, and a useless mix becomes a useful one.$c$,
    $c$"The chip held a superposition" means the preparation lasted long enough to use. On today's machines that window is short, which is why the same article usually moves on to noise.$c$,
    $c$You still get one result when you measure. Superposition is the description before that question, not two answers available at once.$c$,
    $c$The reinforcing and canceling is called interference. The weights are called amplitudes. The chance of an answer is the square of the size of its weight.$c$,
    2
  ),
  (
    'entanglement',
    'Entanglement',
    $c$Entanglement means two or more qubits have one shared description. Measure one, and you know what to expect from the other.$c$,
    $c$Nothing is sent from one qubit to the other at the moment you measure. The pair was prepared as a single record, so there was never a separate status for each side. Read either side and the other is determined. You see that only when the two results are brought together and compared.

A loose picture: one configuration, stored once, checked from two places. Measuring does not update the far qubit. It reveals the record you already wrote.$c$,
    $c$A Bell pair is the smallest case. Two qubits, and the two bits agree on every run. "We entangled N qubits" is that same agreement in a larger group. The distance between the devices is not the result. The result is that the agreement holds.$c$,
    $c$Entanglement does not give you a channel for a message. You do not choose which answer comes out, so you cannot encode "yes" or "no" in it. The link is in the comparison, after both sides have their bits.$c$,
    $c$Formally, the shared description does not split into one description per qubit. For a news story, the observable fact is enough: the results stay linked however far apart the measurements happen.$c$,
    3
  ),
  (
    'measurement',
    'Measurement',
    $c$Measurement asks a qubit a question you chose and returns one ordinary bit. The preparation you were computing with ends there.$c$,
    $c$It behaves like a function that returns a value and clears the structure it read. You pick the question. "0 or 1, along this direction" is a different question from "along that direction", and the odds follow the question you picked.

There is no preview that leaves the preparation in place for the next instruction. If you need the quantum state again, you prepare it again.$c$,
    $c$Readout fidelity is how often this last step is wrong on its own. A careful sequence of gates can still be spoiled by a bad readout. When a paper quotes a fidelity, see whether it means the gates, the readout, or the whole run.$c$,
    $c$Measurement is an operation. After it, you hold a bit, and the superposition that produced that bit is gone.$c$,
    $c$The chance of each result is the square of the matching weight. Change the question and you sample a different pair of weights.$c$,
    4
  ),
  (
    'gates',
    'Gates',
    $c$A gate is one reversible step on one or two qubits. It changes the preparation. It does not hand you a bit.$c$,
    $c$Treat a gate as a pure function on the state. It is not an if. You cannot branch on a qubit's value in the middle of a program, because that value is not available until you measure.

Three gates cover almost every introduction.

X swaps the roles of 0 and 1. A definite 0 becomes a definite 1, and the reverse.

H, the Hadamard gate, takes a definite 0 or 1 and turns it into an equal superposition. Both answers become equally likely, and the weights are set up so that a later gate can still cancel one of them.

CNOT takes two qubits. If the control would read as 1, the target is flipped. This is the step that starts entanglement. After a CNOT, the two qubits are no longer separate preparations.$c$,
    $c$Hardware notes name a native gate set, and they quote two-qubit gate fidelity. The two-qubit gate is the expensive, error-prone step. Single-qubit gates are usually cheaper and more accurate. A chip advertising a gate is telling you which steps it does directly. Every other step is built out of those.$c$,
    $c$H does not give you both answers. It sets equal odds. The answer comes later, when the circuit measures. A gate also does not inspect a qubit and skip ahead.$c$,
    $c$Each gate is a unitary matrix: a rotation of the weights that can be undone by another gate. A diagram is readable without the matrices.$c$,
    5
  ),
  (
    'circuits',
    'Circuits',
    $c$A circuit is the program: gates in order, on a row of qubits, and measurements at the end that turn the result into ordinary bits.$c$,
    $c$Read a circuit left to right, like a wiring diagram. Each horizontal line is one qubit. A box on a line is a gate. A meter at the right is a measurement. Time moves to the right.

The standard first program puts H on the top qubit, then a CNOT with that qubit as the control and the second qubit as the target, then measures both. That creates a Bell pair and reads it out. A first notebook in Qiskit, Cirq, or a vendor SDK is building this picture, even when the source code looks like function calls.$c$,
    $c$Depth is how many steps long the circuit is. Width is how many qubits it uses. Depth is the number that hurts, because every extra gate is another chance for the device to do something else. A deep circuit on a small noisy chip often finishes as a different program from the one that was written.$c$,
    $c$A circuit does not loop, inspect a qubit, and branch. Any branch on a result happens after a measurement, in ordinary code, using the bits that came out. The quantum part is a straight sequence of gates.$c$,
    $c$The diagram is the product of the gate matrices, applied right to left in the usual notation, followed by measurement. Until you are checking a derivation, the diagram is the program.$c$,
    6
  ),
  (
    'noise',
    'Noise',
    $c$Noise means the device did not carry out the gate you wrote. One run is a sample. The result of the job is the pattern across many runs.$c$,
    $c$Close to a test that fails for reasons outside the assertion: heat, timing, a neighbor process. Rerun it and the shape of the answer can still show. One run is not exact.

This generation of hardware is often called NISQ: noisy, intermediate-scale quantum. Intermediate-scale means past a classroom demo, and not yet large enough to run full error correction.$c$,
    $c$Coherence time is how long a preparation survives. Gate fidelity and error rate say how often a step comes out wrong. Those numbers describe the machine. A higher qubit count with a worse error rate can be a less useful computer.

Compare them inside one kind of hardware. Counts do not travel cleanly across kinds. That is the Machines card.$c$,
    $c$The error is inside the computation. A wrong gate changes which answer is likely. It is not hiss you filter off the recording afterward.$c$,
    $c$The clean list of weights becomes a mixture of the intended state and the errors. The textbook object is a density matrix. What you see in a lab plot is a histogram.$c$,
    7
  ),
  (
    'error-correction',
    'Error correction',
    $c$Error correction uses many physical qubits as one logical qubit, so a few errors can be found and fixed without reading the value you are protecting.$c$,
    $c$It is a checksum with a constraint ordinary disks do not have. You must not open the data to see if it is intact. Opening it would measure it, and the superposition would be gone.

So you measure symptoms, called parity checks. A check can say that something flipped, and where, without saying what the protected value is. Then you apply a correction and continue.$c$,
    $c$The result that earns the headline is a logical qubit that lasts longer than the physical qubits it is built from, or a machine running below threshold: making the code larger makes the logical qubit better, rather than worse.

"We demonstrated error correction" without that comparison is often a demo of the checks.$c$,
    $c$Running the circuit three times and taking a vote is error mitigation. It is a useful patch, and it is a different idea. Correction also spends qubits. One stable logical qubit is made from many noisy ones — hundreds or thousands, depending on the code and how loud the hardware is.$c$,
    $c$Below threshold means the physical error rate is low enough, for that code and that noise, that a bigger code improves the logical qubit. Above it, a bigger code adds more places to fail.$c$,
    8
  ),
  (
    'machines',
    'Machines',
    $c$A quantum computer is one of several machines, and they do not run the same program equally well. The hardware is the product.$c$,
    $c$A headline that says "database" does not tell you whether you are looking at a row store or a document store. The gap here is the same size.

Superconducting chips, the kind IBM and Google build, are fast, fabricated like other electronics, and kept close to absolute zero. They are also noisy.

Trapped ions, Quantinuum and IonQ, hold individual atoms with electromagnetic fields. Each step is slower. The qubits are usually calmer.

Neutral-atom machines hold arrays of atoms in grids of light, and move or excite them to interact.

Photonic machines compute with particles of light. Some of them are aimed at room temperature, with a different set of pains around generating and detecting single photons.$c$,
    $c$Map the company to the family before you compare a number. Qubit counts compare inside one family. A 100-qubit superconducting chip and a 100-qubit ion trap are not the same size of computer. Their gate speeds and error rates live on different scales.$c$,
    $c$These are different instruments. Moving a circuit from one family to another is closer to moving a workload off a GPU than to buying the next model of the same server.$c$,
    $c$Each device has a native set of gates. Every other gate is compiled into that set, and the compilation changes the depth. The physics can wait until a gate count in a paper only makes sense for one family.$c$,
    9
  ),
  (
    'advantage',
    'Quantum advantage',
    $c$Quantum advantage means a quantum computer finished a stated task that the best classical methods cannot match in practice. The task is often narrow.$c$,
    $c$Treat the sentence the way you treat a benchmark published next to the product. The clock can be honest, and the task can still be something nobody needs done.

Three questions sort it. What exactly was computed? Which classical program was it compared with, on what hardware, at what size? Does anyone want that task at that size?$c$,
    $c$Separate the claim from what was shown. Random-circuit sampling is a contrived sampling problem, built to be hard to simulate. It is not a broken cipher. A chemistry calculation on a handful of qubits is not a medicine.

If the article never names the classical baseline, the advantage sentence is unfinished.$c$,
    $c$The machine is not faster at software in general. For almost everything running in production today it is not faster, and it is not a coprocessor you put behind an API.$c$,
    $c$BQP is the complexity class of problems this model of computer handles efficiently. A news story needs the workload and the baseline. The class name does not substitute for either.$c$,
    10
  ),
  (
    'algorithms',
    'Algorithms',
    $c$The algorithms people name are particular tasks, with particular speedups. They are not a mode you turn on inside an ordinary program.$c$,
    $c$There is a known distance between quicksort and a homepage that says "AI". Keep that distance here. Three tasks account for most headlines.

Grover searches an unstructured list with about the square root of the usual number of checks. Real, and for a database, too mild to matter. Finding one record among a million takes about a thousand checks instead of a million, and the constant costs of a quantum machine eat that gain.

Shor factors large integers. Some widely used public-key cryptography depends on that being hard. Shor needs an error-corrected machine of a size nobody has built.

Simulation of molecules and materials is the nearer bet. A quantum device is made of the same kind of physics the simulation is about, so the machine can track that physics without writing down every weight on a classical processor.$c$,
    $c$No named task, no algorithm result. "Quantum machine learning" and "quantum AI" are usually a small experiment or a label. Ask which task it was, and which classical method it beat.$c$,
    $c$There is no general acceleration for ordinary code. A quantum computer does not make a web service faster by being quantum.$c$,
    $c$Grover repeats a step that increases the weight of the answers you want. That step is called amplitude amplification. Shor finds the period of a function, and ordinary number theory turns the period into factors. Simulation either steps the physics forward in time or fits a short circuit to the system.$c$,
    11
  ),
  (
    'python-cloud',
    'Python and the cloud',
    $c$You describe a circuit in Python. A simulator on your laptop can run a small one. A cloud queue can send the same description to a chip in a lab.$c$,
    $c$The shape is familiar: a client pointed at a local database, then later at a hosted one. The call looks the same. The failures do not.

The simulator is arithmetic on a normal processor. It is exact while the circuit is small. It runs out of memory as you add qubits, because it stores one weight for every possible string of bits. The chip is the physical device, with a queue, a time limit, and noise.

Qiskit, Cirq, and the vendor libraries are the usual way the circuit is written. The library is not the computer.$c$,
    $c$"Available in the cloud" can mean a simulator or a queue for a small processor. The sentence worth finding is which of the two produced the figure, and how many qubits it used.$c$,
    $c$Installing a quantum SDK does not make the laptop a quantum computer. Until a job is sent to hardware, the laptop is imitating the arithmetic.$c$,
    $c$Two qubits means 4 weights. Ten means about a thousand. Thirty means about a billion. That growth is why simulators stop, and why a noisy physical chip is still the machine the field is trying to build.$c$,
    12
  ),
  (
    'math-later',
    'The arithmetic',
    $c$Under the other cards sits linear algebra: one list of weights, one weight for each possible string of bits. A gate rotates the list. A measurement draws one outcome and discards the list.$c$,
    $c$You can use Git without deriving a hash, and you open the file format when a repository is actually damaged. The Saturday brief is the everyday layer. A paper is the file format. The other cards stand on their own.$c$,
    $c$A ket, a bra, or a Greek letter in a figure is usually that list of weights, or a score of how close the device came to the list the authors wanted. Fidelity 0.99 is the score. 1 would be an exact match.

The same 0.99 on a two-qubit demo and on a long circuit are different achievements. Errors accumulate, so holding 0.99 across many gates is the harder claim.$c$,
    $c$Leaving the arithmetic until a specific paper is worth it is a reading order. The field runs on the arithmetic.$c$,
    $c$The order, when you want it: complex numbers, then vectors, then matrices that preserve length, called unitary matrices. A two-qubit state is four weights, labeled 00, 01, 10, and 11. Entanglement is visible there as one list for the pair, rather than two separate lists.$c$,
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
