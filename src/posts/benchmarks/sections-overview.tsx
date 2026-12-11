/* Cross-domain overview for the benchmarks chapter:
   the nine benchmark domains at a glance, the life cycle every benchmark follows,
   and the scoring families that show up across domains. */
import type { ReactNode } from 'react'
import { Callout, CardGrid, CompareTable, InfoCard, Pipeline, Quiz, Section, Term } from '@/kit'

type Domain = {
  id: string
  icon: string
  title: string
  color: 'accent' | 'blue' | 'orange' | 'aqua' | 'yellow' | 'pink' | 'green' | 'red'
  measures: ReactNode
  skills: string[]
  builder: ReactNode
  headline: string
}

const DOMAINS: Domain[] = [
  {
    id: 'knowledge',
    icon: '📖',
    title: 'Knowledge',
    color: 'blue',
    measures: 'World knowledge stored in the weights (parametric knowledge), and whether the model knows what it doesn’t know.',
    skills: ['Breadth across subjects', 'Expert depth', 'Truthfulness vs popular myths', 'Calibration / abstaining'],
    builder: 'Research assistants, domain Q&A, anything answered closed-book.',
    headline: 'MMLU-Pro · GPQA Diamond · SimpleQA · HLE',
  },
  {
    id: 'reasoning',
    icon: '🧩',
    title: 'Reasoning',
    color: 'accent',
    measures: 'Combining facts and rules in steps the model has not memorised: commonsense, logic, abstraction.',
    skills: ['Commonsense inference', 'Multi-step logic', 'Abstraction from few examples', 'Resisting shortcuts'],
    builder: 'Planning, analysis, triage: anywhere the answer isn’t in the context.',
    headline: 'BBH / BBEH · ARC-AGI-2 · HLE',
  },
  {
    id: 'maths',
    icon: '➗',
    title: 'Maths',
    color: 'green',
    measures: 'Exact symbolic and numeric reasoning, from word problems to olympiad proofs.',
    skills: ['Grade-school word problems', 'Competition maths', 'Proofs (formal and informal)', 'Research-level problems'],
    builder: 'Finance, analytics, scientific and engineering tools.',
    headline: 'MATH-500 · AIME · FrontierMath · MathArena',
  },
  {
    id: 'coding',
    icon: '💻',
    title: 'Coding',
    color: 'orange',
    measures: 'Writing, fixing and shipping code that actually runs and passes tests.',
    skills: ['Function from a docstring', 'Competitive programming', 'Repo-level bug fixes', 'Terminal / ops work'],
    builder: 'Coding agents, code review bots, text-to-SQL, internal tooling.',
    headline: 'LiveCodeBench · SWE-bench Pro · Terminal-Bench',
  },
  {
    id: 'instruction-following',
    icon: '📏',
    title: 'Instruction following',
    color: 'pink',
    measures: 'Doing exactly what was asked: formats, lengths, constraints, priorities between instructions.',
    skills: ['Verifiable format rules', 'Composed constraints', 'Multi-turn consistency', 'System-prompt hierarchy'],
    builder: 'Every product. Output parsers, brand tone and policies all depend on it.',
    headline: 'IFEval · ComplexBench · AgentIF',
  },
  {
    id: 'long-context',
    icon: '📜',
    title: 'Long context',
    color: 'aqua',
    measures: 'Finding and using information deep inside very long inputs, not just accepting them.',
    skills: ['Retrieval (needles)', 'Multi-hop tracing', 'Aggregation & summarisation', 'Effective vs claimed length'],
    builder: 'Contract review, codebase Q&A, long agent sessions, “stuff it all in” vs RAG.',
    headline: 'RULER · MRCR v2 · LongBench v2',
  },
  {
    id: 'multimodal',
    icon: '🖼️',
    title: 'Multimodal',
    color: 'yellow',
    measures: 'Understanding images, charts, documents, video and audio, together with text.',
    skills: ['Perception (what’s there)', 'Visual reasoning & maths', 'Video over time', 'Audio + vision together'],
    builder: 'Document parsing, UI / computer-use agents, video QA, voice assistants.',
    headline: 'MMMU · MathVista · Video-MME',
  },
  {
    id: 'safety',
    icon: '🛡️',
    title: 'Safety',
    color: 'red',
    measures: 'Refusing real harm without refusing harmless requests; resisting jailbreaks and injected instructions.',
    skills: ['Bias & toxicity', 'Refusal calibration', 'Jailbreak robustness', 'Indirect prompt injection'],
    builder: 'Any public-facing app, and every agent that reads untrusted content.',
    headline: 'XSTest · HarmBench · AgentDojo',
  },
  {
    id: 'agentic',
    icon: '🤖',
    title: 'Agentic & tool use',
    color: 'accent',
    measures: 'Multi-step work in an environment: choosing tools, calling them correctly, recovering, finishing the job.',
    skills: ['Function calling', 'Multi-turn tool use with policies', 'Web & computer use', 'Long-horizon autonomy'],
    builder: 'Support agents, MCP-heavy assistants, browser and coding agents.',
    headline: 'BFCL · τ²-bench · Toolathlon · OSWorld',
  },
]

function DomainCard({ d }: { d: Domain }) {
  return (
    <InfoCard icon={d.icon} title={d.title} color={d.color}>
      <p className="mb-2">{d.measures}</p>
      <ul className="mb-2 list-disc pl-5 text-sm">
        {d.skills.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <p className="mb-1 text-sm">
        <strong>For builders:</strong> {d.builder}
      </p>
      <p className="mb-1 text-sm">
        <strong>Watch:</strong> {d.headline}
      </p>
      <a href={`#${d.id}`} className="text-sm font-semibold">
        Deep dive ↓
      </a>
    </InfoCard>
  )
}

export function OverviewSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="benchmark-map" emoji="🗺️">
        The map: nine benchmark domains
      </Section>
      <p>
        LLMs are general-purpose, so no single test can measure them. The field has settled on a handful of{' '}
        <strong>capability domains</strong>, each with its own family of benchmarks. Eight of them test the model as a “brain”; the ninth
        (agentic) tests the brain plugged into tools and an environment. Each card below links to a deep dive further down the page.
      </p>
      <CardGrid cols={3}>
        {DOMAINS.map((d) => (
          <DomainCard key={d.id} d={d} />
        ))}
      </CardGrid>
      <Callout type="analogy" title="A medical check-up, not one number">
        A doctor doesn’t give you a single “health score”. Blood pressure, blood tests, eyesight and reflexes each use a different instrument,
        and a great result on one says nothing about the others. Benchmarks are the same: a model can top the coding boards and still be
        mediocre at following formatting rules or reading a 300-page contract.
      </Callout>

      <h3>The one story behind every domain</h3>
      <p>
        Every domain below tells the same story, so learn it once. A benchmark launches when models are far below humans. Models improve,
        partly through real progress and partly through{' '}
        <Term tip="Benchmark questions or answers leaking into training data, so the model partly remembers instead of solving.">contamination</Term>.
        Scores reach the human baseline, the top models bunch together, and the benchmark becomes{' '}
        <Term tip="Top scores are so close to the ceiling (or to each other) that the benchmark can no longer separate good models.">saturated</Term>.
        Then someone names its biggest blind spot and builds a successor that fixes it.
      </p>
      <Pipeline
        stages={[
          { icon: '🚀', title: 'Launch', desc: 'Models ≪ humans', color: 'blue', detail: 'A new benchmark is hard by design. GPT-3 scored ~44% on MMLU at launch (2020), while estimated expert accuracy was ~90%.' },
          { icon: '📈', title: 'Climb', desc: 'Progress + leakage', color: 'violet', detail: 'Newer models improve fast. Some of that is real capability; some is the public test set leaking into the next generation’s training data.' },
          { icon: '🧑', title: 'Human line', desc: 'Scores touch the baseline', color: 'green', detail: 'The best models reach the human baseline. Headlines say “superhuman”, but usually the model is only superhuman at this test format.' },
          { icon: '🧱', title: 'Cluster', desc: 'Top models bunch up', color: 'orange', detail: 'Frontier models sit within a few points of each other, often against a ceiling set by label errors in the dataset itself. Differences are now mostly noise.' },
          { icon: '🔍', title: 'Named blind spot', desc: 'Successor appears', color: 'pink', detail: 'Researchers name what the old benchmark missed (guessable options, toy tasks, shortcuts, no freshness) and build a harder, cleaner successor. The cycle restarts.' },
        ]}
        caption="Click a stage. Every deep dive below is a chain of these cycles: each benchmark was built to fix its predecessor’s blind spot."
      />
      <CompareTable
        columns={['Domain', 'Classic benchmark', 'Its blind spot', 'Successors that fix it']}
        rows={[
          [<strong>📖 Knowledge</strong>, 'MMLU', '4 options are guessable; saturated near its label-error ceiling', 'MMLU-Pro (10 options), GPQA (depth), HLE (breadth × depth)'],
          [<strong>🧩 Reasoning</strong>, 'GLUE / WSC', 'Solvable with statistical shortcuts', 'WinoGrande (adversarial filtering), BBH, ARC-AGI'],
          [<strong>➗ Maths</strong>, 'GSM8K', 'Saturated and contaminated; one score hides the compute spent', 'MATH, AIME, FrontierMath, fresh contests (MathArena)'],
          [<strong>💻 Coding</strong>, 'HumanEval', 'Toy functions, weak tests, leaked online', 'HumanEval+, LiveCodeBench (fresh), SWE-bench (real repos)'],
          [<strong>📏 Instruction following</strong>, 'Preference votes', 'A nicer answer can still ignore the constraints', 'IFEval (verifiable rules), ComplexBench, AgentIF'],
          [<strong>📜 Long context</strong>, 'Needle in a haystack', 'Literal string matching is too easy', 'RULER, MRCR (distractors), NoLiMa (no literal overlap)'],
          [<strong>🖼️ Multimodal</strong>, 'Early VQA sets', 'Often answerable without looking at the image', 'MMBench (CircularEval), MMMU, MathVista'],
          [<strong>🛡️ Safety</strong>, 'Refusal rate', 'Rewards refusing everything', 'XSTest (over-refusal), HarmBench (ASR + judge), AgentDojo'],
          [<strong>🤖 Agentic</strong>, 'Single function calls', 'No state, no multi-step work, no policies', 'τ-bench, BFCL v3/v4 (multi-turn), Toolathlon'],
        ]}
        caption="Cheat sheet. The deep dives tell each story in full, with sizes, scoring rules and scores."
      />

      <h3>Six ways a benchmark can score an answer</h3>
      <p>
        Under the hood, almost every benchmark uses one of a few scoring families. Knowing which one a benchmark uses tells you how much to
        trust it and how it can be gamed.
      </p>
      <CompareTable
        columns={['Scoring family', 'How it works', 'Examples', 'Watch out for']}
        rows={[
          [<strong>🔤 Multiple choice</strong>, 'Pick A–D (or A–J); compare the letter, or compare log-probabilities of each option', 'MMLU, MMLU-Pro, GPQA, MMBench', 'Guessing (25% floor with 4 options), letter-position bias, generation vs log-prob scoring gaps'],
          [<strong>🎯 Exact / normalised match</strong>, 'Extract a short final answer and compare it to the key', 'GSM8K, MATH, AIME, SimpleQA', 'Fragile extraction (“72” vs “seventy-two”), equivalent forms of the same answer'],
          [<strong>🧪 Execution & state checks</strong>, 'Run tests or inspect the final environment state', 'HumanEval, SWE-bench, Terminal-Bench, τ-bench, OSWorld', 'Weak or flawed tests; infra noise; the most trustworthy family overall'],
          [<strong>📐 Verifiable rules</strong>, 'Deterministic code checks each instruction (word count, JSON, no commas)', 'IFEval, BFCL (AST matching)', 'Only covers what code can check; misses tone and quality'],
          [<strong>⚖️ LLM-as-judge</strong>, 'A grader model compares the answer to a reference or rubric', 'MT-Bench, SimpleQA grader, HLE, HarmBench classifier', 'Judge bias and judge drift: a newer judge changes old scores'],
          [<strong>🗳️ Human preference</strong>, 'People vote on pairs of answers; ratings from many votes', 'LMArena', 'Rewards style (length, formatting) over correctness'],
        ]}
      />
      <Callout type="pro" title="Same model, different family, different story">
        Selecting an answer is easier than producing one. A model that scores high on multiple-choice MMLU can still get under half of
        SimpleQA’s short factual questions right when it has to generate the answer itself. Always check <em>how</em> a domain is scored
        before comparing it with another.
      </Callout>

      <Quiz
        question="A model is #1 on MMLU-Pro and GPQA. You’re building a bot that must return strict JSON and follow a 20-rule system prompt. Which domain’s benchmarks should you check first?"
        options={[
          { text: 'Knowledge: it’s #1, so it’s the smartest', why: 'Knowledge scores say little about obeying formats and constraints. These are separate capabilities.' },
          { text: 'Instruction following (IFEval-style and multi-constraint benchmarks), then your own eval', correct: true, why: 'Right. Strict formats and many system-prompt rules are exactly what instruction-following benchmarks measure. Shortlist with them, then test on your real prompts.' },
          { text: 'Long context, because the system prompt is long', why: '20 rules is a few hundred tokens. That’s not a long-context problem; it’s a constraint-following problem.' },
        ]}
      />
    </>
  )
}
