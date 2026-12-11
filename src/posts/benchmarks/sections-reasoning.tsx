/* Reasoning benchmarks: a causal history from the Winograd Schema Challenge to ARC-AGI-3.
   Each benchmark exists because a generation of models broke the one before it. */
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Callout,
  CardGrid,
  ChartCard,
  CodeTabs,
  CompareTable,
  InfoCard,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import { BenchGrid, type Bench } from './BenchCard'

const a = (href: string, text: string) => (
  <a href={href} target="_blank" rel="noreferrer">
    {text}
  </a>
)

/* ── WSC flip widget ─────────────────────────────────────────────────────────── */
function WinogradFlip() {
  const [word, setWord] = useState<'large' | 'small'>('large')
  const it = word === 'large' ? 'trophy' : 'suitcase'
  const mark = (w: 'trophy' | 'suitcase') =>
    `rounded-md px-1.5 py-0.5 transition ${it === w ? 'bg-accent text-on-solid' : 'bg-paper text-ink'}`
  return (
    <div className="not-prose my-8 rounded-3xl border border-line bg-card p-6 shadow-soft">
      <div className="text-[12px] font-bold uppercase tracking-widest text-muted">🔁 Flip one word (interactive)</div>
      <p className="mt-3 font-display text-xl leading-relaxed text-ink">
        The <span className={mark('trophy')}>trophy</span> doesn’t fit into the brown <span className={mark('suitcase')}>suitcase</span> because
        it is too{' '}
        <span className="rounded-md border border-dashed border-accent px-1.5 font-semibold text-accent">{word}</span>.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(['large', 'small'] as const).map((w) => (
          <button
            key={w}
            onClick={() => setWord(w)}
            className={`rounded-xl border px-3 py-1.5 text-[13.5px] transition ${word === w ? 'border-accent bg-accent text-on-solid shadow-soft' : 'border-line bg-card text-ink-soft hover:border-accent/50'}`}
          >
            “{w}”
          </button>
        ))}
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
        “it” = <strong className="text-ink">the {it}</strong>. Same words, same grammar, and the answer flips. Word statistics can’t settle it,
        because “large” and “small” both sit happily next to “trophy” and “suitcase” on the web. You need to know how fitting things inside
        other things works.
      </p>
    </div>
  )
}

/* ── Chart: human vs best model, at launch and later ─────────────────────────── */
const saturation = [
  { bench: 'WSC', launch: 58, later: 90, human: 92 },
  { bench: 'GLUE', launch: 80.5, later: 88.4, human: 87.1 },
  { bench: 'SuperGLUE', launch: 69, later: 89.9, human: 89.8 },
  { bench: 'HellaSwag', launch: 47.3, later: 95.3, human: 95.6 },
  { bench: 'WinoGrande', launch: 79.1, later: 87.5, human: 94 },
  { bench: 'ARC-AGI-2', launch: 4, later: null as number | null, human: 100 },
  { bench: 'ARC-AGI-3', launch: 0.3, later: null as number | null, human: 100 },
]

function ReasoningSaturationChart() {
  return (
    <ChartCard
      wide
      title="Each benchmark launches with a gap, and the gap closes"
      subtitle="Best model score (%) at launch, a later best, and the human baseline. Different metrics per benchmark (GLUE/SuperGLUE are averaged task scores). WSC human figure is approximate; ARC-AGI ‘later’ bars are left out on purpose because those boards move monthly."
      caption="Launch → later: WSC 2016 contest best → RoBERTa-era fine-tuned models (~90%, 2019); GLUE BERT-Large (2018) → XLNet (mid-2019); SuperGLUE BERT baseline (2019) → DeBERTa (Jan 2021); HellaSwag BERT-Large (2019) → GPT-4 (2023); WinoGrande RoBERTa-large (2019) → GPT-4 (2023); ARC-AGI-2 o3-low (Mar 2025, human panel 100%, average tester ~60%); ARC-AGI-3 frontier models <1% at launch (Mar 2026)."
    >
      <ResponsiveContainer width="100%" height={330}>
        <BarChart data={saturation} barGap={2} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="bench" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="launch" name="Best model at launch" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="launch" position="top" fontSize={10} fill="#666" />
          </Bar>
          <Bar dataKey="later" name="Best model later" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          <Bar dataKey="human" name="Human baseline" fill={SERIES[2]} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Chart: thinking first vs answering directly ─────────────────────────────── */
const thinking = [
  { setting: 'GSM8K · PaLM 540B (2022)', direct: 17.9, think: 56.9 },
  { setting: 'BBH · Codex (2022)', direct: 56.6, think: 73.9 },
  { setting: 'BBEH · best models (2025)', direct: 9.8, think: 44.8 },
]

function ThinkingChart() {
  return (
    <ChartCard
      title="Let the model think first and the score jumps"
      subtitle="Accuracy (%). GSM8K and BBH: the same model, answer-only prompt vs chain-of-thought prompt (Wei et al. 2022; Suzgun et al. 2022; BBH average human rater = 67.7%). BBEH: best general-purpose model vs best reasoning model at launch, harmonic mean over tasks (Kazemi et al. 2025)."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={thinking} barGap={3} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="setting" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Bar dataKey="direct" name="Answer directly / general model" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="direct" position="top" fontSize={11} fill="#666" />
          </Bar>
          <Bar dataKey="think" name="Think first (CoT prompt / reasoning model)" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="think" position="top" fontSize={11} fill="#666" />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Benchmark cards ──────────────────────────────────────────────────────────── */
const REASONING: Bench[] = [
  {
    name: 'WinoGrande',
    emoji: '🏆',
    year: '2019 · Sakaguchi et al. (AI2)',
    tags: ['commonsense', 'adversarially filtered'],
    task: '~44K fill-in-the-blank sentences with two options, in Winograd style: “Katrina fired Sarah because ___ was acting unprofessionally.” [Katrina / Sarah]',
    scoring: 'Plain accuracy over binary choices, so 50% is chance. The training set comes in several sizes so you can see how much data a model needs.',
    why: 'Scaled WSC up by more than 100× and ran AfLite to strip out pairs a simple model could guess from word associations.',
    caveat: 'Still one skill (pronoun-style commonsense). Public since 2019, so it’s almost certainly in pretraining data.',
    top: <>Saturated. Launch best was RoBERTa-large at 79.1% (humans 94.0%); GPT-4 reported 87.5% in 2023. Most labs no longer report it.</>,
    link: 'https://arxiv.org/abs/1907.10641',
  },
  {
    name: 'BIG-Bench Hard (BBH)',
    emoji: '🧗',
    year: 'Oct 2022 · Suzgun et al.',
    tags: ['multi-step', 'algorithmic'],
    task: 'The 23 BIG-bench tasks where no model had beaten the average human rater. Examples: tracking objects through a series of swaps, closing nested brackets, logical deduction, date arithmetic.',
    scoring: 'Exact match on a short answer, averaged over tasks. Usually run 3-shot, with or without chain-of-thought.',
    why: 'Became the standard demo of chain-of-thought. With CoT, Codex went from 56.6% to 73.9%, past the 67.7% average human.',
    caveat: 'Short answers and fixed formats. Once models learned to “think”, it saturated fast.',
    top: <>Saturated by mid-2024 (Claude 3.5 Sonnet reported 93.1%, 3-shot CoT). Its replacement is BBEH.</>,
    link: 'https://github.com/suzgunmirac/BIG-Bench-Hard',
  },
  {
    name: 'BIG-Bench Extra Hard (BBEH)',
    emoji: '🧨',
    year: 'Feb 2025 · Kazemi et al. (Google DeepMind)',
    tags: ['multi-step', 'reasoning models'],
    task: 'Each of the 23 BBH tasks is swapped for a harder cousin that tests the same skill, with longer inputs, more hops and more distractors.',
    scoring: 'Reported as a harmonic mean across tasks, so a model can’t hide a near-zero task behind a few easy wins.',
    why: 'Built because reasoning models had maxed out BBH. It separates “thinks a little” from “thinks well”.',
    caveat: 'New, so few third-party runs exist. Check the reasoning-effort setting behind any number you see.',
    top: <>At launch the best general-purpose model scored 9.8% and the best reasoning model 44.8% (harmonic mean). Newer numbers are on the GitHub repo and model cards.</>,
    link: 'https://arxiv.org/abs/2502.19187',
  },
  {
    name: 'ARC-AGI-1',
    emoji: '🟦',
    year: 'Nov 2019 · François Chollet',
    tags: ['abstraction', 'no language'],
    task: 'A few input→output pairs of coloured grids demonstrate a hidden rule. Produce the exact output grid for a new input.',
    scoring: 'Exact match on every cell, and the grid size has to be right too. Two attempts allowed per test output (pass@2) in ARC Prize settings.',
    why: 'Takes language and world facts out of the picture, so what’s left is skill-acquisition efficiency: learning a brand-new rule from a handful of examples.',
    caveat: 'Grid puzzles are only one kind of reasoning. The public tasks have been studied for years, so use the semi-private and private sets.',
    top: <>The 2020 Kaggle winner solved ~20%. OpenAI’s o3-preview reached 75.7% / 87.5% (Dec 2024, semi-private). Now largely saturated by frontier reasoning models.</>,
    link: 'https://github.com/fchollet/ARC-AGI',
  },
  {
    name: 'ARC-AGI-2',
    emoji: '🟪',
    year: 'Mar 2025 · ARC Prize Foundation',
    tags: ['abstraction', 'compositional', 'cost-aware'],
    task: 'ARC-style grid tasks redesigned to resist brute-force program search. They need rules applied in context and combined. Public evaluation set: 120 tasks.',
    scoring: 'pass@2 exact match, always reported alongside cost per task. The leaderboard is a score-vs-cost plot.',
    why: 'Every task was solved by at least 2 of 400+ people tested, in 2 tries or fewer, yet frontier AI scored in the low single digits at launch.',
    caveat: 'Vendor-reported and ARC-verified numbers differ. Only verified, cost-disclosed results count.',
    top: <>At launch: pure LLMs 0%, o3-low ~4% at ~$200/task, human panel 100% (~$17/task). Scores have climbed a lot since; check the {a('https://arcprize.org/leaderboard', 'live leaderboard')}.</>,
    link: 'https://arcprize.org/arc-agi/2/',
  },
  {
    name: 'ARC-AGI-3',
    emoji: '🎮',
    year: 'Mar 2026 · ARC Prize Foundation',
    tags: ['interactive', 'agentic', 'efficiency'],
    task: 'Turn-based abstract game environments with no instructions. The agent must explore, work out what the goal is, model how the world responds, and plan a sequence of actions.',
    scoring: 'Efficiency compared with human action baselines. 100% means beating every game as efficiently as humans do.',
    why: 'Static puzzles can’t measure learning by doing. This one tests whether an agent can adapt inside a new environment.',
    caveat: 'Harness-dependent, and the scoring formula is newer and more debated than plain accuracy. Read the details before comparing.',
    top: <>At launch: humans 100%, frontier AI below 1%. Scores have moved since, and differ by harness, so use the {a('https://arcprize.org/leaderboard', 'ARC Prize leaderboard')}.</>,
    link: 'https://arcprize.org/arc-agi/3',
  },
]

/* ── Code sketches ────────────────────────────────────────────────────────────── */
const ARC_SCORE_PY = `# Sketch: how ARC-AGI-style tasks are scored. Exact grids, 2 tries, cost on the side.
task = {  # the public ARC JSON format: a few demos ("train") + held-out "test" inputs
    "train": [
        {"input": [[0, 1], [0, 0]], "output": [[1, 0], [0, 0]]},
        {"input": [[0, 0], [0, 1]], "output": [[0, 0], [1, 0]]},
    ],
    "test": [{"input": [[0, 0], [1, 0]], "output": [[0, 0], [0, 1]]}],  # rule: mirror left-right
}

def score_task(attempts, task) -> float:
    """attempts[i] = list of candidate grids for test output i (only the first 2 count)."""
    solved = 0
    for i, test in enumerate(task["test"]):
        # Exact match: same shape AND every cell. One wrong cell = 0 for that output.
        if any(grid == test["output"] for grid in attempts[i][:2]):
            solved += 1
    return solved / len(task["test"])

def report(scores: list[float], total_cost_usd: float) -> dict:
    # A reasoning score without its price is half a result (ARC Prize plots score vs cost/task).
    return {
        "score": round(100 * sum(scores) / len(scores), 1),
        "cost_per_task_usd": round(total_cost_usd / len(scores), 2),
    }

mirror = lambda g: [row[::-1] for row in g]
print(score_task([[mirror(task["test"][0]["input"])]], task))   # 1.0
`

const AFLITE_PY = `# Sketch of AfLite (WinoGrande's adversarial filter), simplified.
# Idea: if a dumb linear model can guess an example from frozen embeddings alone,
# the example leaks a shortcut, so drop it. Keep only what needs actual reasoning.
import numpy as np
from sklearn.linear_model import LogisticRegression

def aflite(X, y, target_size, rounds=64, train_frac=0.5, k=500, tau=0.75):
    """X: precomputed embeddings per example (e.g. from a pretrained LM); y: gold labels."""
    keep = np.arange(len(y))
    while len(keep) > target_size:
        hits, seen = np.zeros(len(keep)), np.zeros(len(keep))
        for _ in range(rounds):                       # many random train/held-out splits
            idx = np.random.permutation(len(keep))
            cut = int(train_frac * len(keep))
            tr, te = idx[:cut], idx[cut:]
            clf = LogisticRegression(max_iter=1000).fit(X[keep[tr]], y[keep[tr]])
            hits[te] += clf.predict(X[keep[te]]) == y[keep[te]]
            seen[te] += 1
        predictability = hits / np.maximum(seen, 1)   # how often a shortcut model gets it right
        worst = np.argsort(-predictability)[:k]
        worst = worst[predictability[worst] > tau]    # only drop the truly guessable ones
        if len(worst) == 0:
            break
        keep = np.delete(keep, worst)
    return keep                                        # indices of the surviving, harder examples
`

/* ── The section ──────────────────────────────────────────────────────────────── */
export function ReasoningSection() {
  return (
    <>
      <Section id="reasoning" emoji="🧩">
        Reasoning benchmarks: from pronoun riddles to puzzle games
      </Section>
      <p>
        When your agent hits a situation nobody wrote a test for (an odd refund policy edge case, a bug in a codebase it has never seen, a
        multi-step plan where step 4 depends on step 2), it can’t look the answer up. It has to <em>work it out</em>. Reasoning benchmarks try to
        measure exactly that. Their history is also the best case study of a pattern you’ll see in every domain:{' '}
        <strong>each benchmark exists because a generation of models broke the one before it</strong>.
      </p>
      <Callout type="eli5" title="Knowledge vs reasoning: the 5 + 5 test">
        <p>
          A teacher shows a child that 2 + 2 = 4, then explains counting on fingers, then shows 3 + 3 = 6 and 4 + 4 = 8. Finally: “What’s 5 + 5?”
          The child has never seen that fact. If they get 10, they used the <em>rule</em>, not a stored answer.
        </p>
        <p>
          <strong>Reasoning</strong> means using an underlying rule, relation, constraint or process when the exact answer wasn’t already stored.
        </p>
      </Callout>
      <CompareTable
        columns={['', '📖 Knowledge benchmark', '🧩 Reasoning benchmark']}
        highlightCol={2}
        rows={[
          ['The question it asks', '“Did the model store the answer?”', '“Can the model build the answer from the task’s structure?”'],
          ['Example', '“What is the capital of Australia?”', '“The trophy doesn’t fit in the suitcase because it is too small. What is too small?”'],
          ['Fails when…', 'The fact never appeared in training', 'The model matched a surface pattern it had seen before'],
          ['Main enemy', 'Out-of-date or missing facts', 'Shortcuts: memorized items, word statistics, answer-format tricks'],
        ]}
        caption="Real benchmarks mix the two. Most of the history below is benchmark makers trying to squeeze the knowledge (and the shortcuts) out."
      />

      <h3>The seven branches of reasoning evaluation</h3>
      <p>“Reasoning” isn’t one skill. The field split into branches, each asking a different question:</p>
      <CardGrid cols={4}>
        <InfoCard icon="🗣️" title="Language understanding" color="blue">
          Can one model handle many NLU tasks, then harder ones? <em>GLUE, SuperGLUE.</em>
        </InfoCard>
        <InfoCard icon="🏠" title="Commonsense" color="green">
          Everyday physical and social knowledge, not word matching. <em>WSC, HellaSwag, CommonsenseQA, WinoGrande.</em>
        </InfoCard>
        <InfoCard icon="🔬" title="Science / exam QA" color="aqua">
          Structured knowledge plus multi-hop reasoning. <em>ARC-Challenge, StrategyQA, AGIEval.</em>
        </InfoCard>
        <InfoCard icon="🧰" title="Multi-skill suites" color="orange">
          Is reasoning really many separate abilities? <em>BIG-bench, BBH, BBEH.</em>
        </InfoCard>
        <InfoCard icon="💭" title="Test-time reasoning" color="pink">
          How much does the <em>inference procedure</em> change the score? <em>Chain-of-thought, reasoning models.</em>
        </InfoCard>
        <InfoCard icon="🟦" title="Abstract rule induction" color="yellow">
          Can a system infer a brand-new rule with language removed? <em>ARC-AGI-1, ARC-AGI-2.</em>
        </InfoCard>
        <InfoCard icon="🎮" title="Agentic adaptation" color="red">
          Can an agent learn by acting in an unfamiliar environment? <em>ARC-AGI-3.</em>
        </InfoCard>
      </CardGrid>
      <Callout type="warn" title="ARC ≠ ARC">
        <strong>ARC-Challenge</strong> (AI2 Reasoning Challenge, 2018) is a set of multiple-choice grade-school science questions.{' '}
        <strong>ARC-AGI</strong> (Chollet, 2019) is coloured-grid puzzles. They’re unrelated, and model cards sometimes just say “ARC”. Check which
        one before you compare.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <h3 id="reasoning-history">The causal history: model → crack → fix</h3>
      <p>
        Read this table top to bottom. Every row has a <strong>named shortcoming</strong>, and that shortcoming is the reason the next row exists.
      </p>
      <CompareTable
        columns={['Year', 'Benchmark', 'Built because…', 'Named shortcoming it left']}
        rows={[
          ['2011–12', <strong>WSC</strong>, 'The Turing test is gameable: chatbots can fake it with evasive small talk', <><strong>Scale mismatch</strong>: 273 hand-made items, one skill</>],
          ['2018', <strong>GLUE</strong>, 'Labs claimed state of the art on different datasets, splits and metrics', <><strong>Limited headroom</strong>: past non-expert humans in ~a year</>],
          ['2019', <strong>SuperGLUE</strong>, 'GLUE saturated, so make it harder (still in language)', <><strong>Language-based</strong>: can win from pretraining text</>],
          ['2019', <strong>ARC-AGI</strong>, 'Language mixes up knowledge and reasoning, so remove language', <><strong>Abstract but narrow</strong>: grid puzzles only</>],
          ['2019', <strong>HellaSwag · CommonsenseQA</strong>, 'Wrong answers written by humans are easy to spot; build them against real models instead', 'Fixed once built: models catch up'],
          ['2019', <strong>WinoGrande</strong>, 'Fine-tuned Transformers hit ~90% on WSC by exploiting dataset artefacts', <><strong>Scope trap</strong>: 44K items, still one domain</>],
          ['2020', <strong>GPT-3’s contamination check</strong>, 'A 175B model trained on the web might have seen the test', 'Overlap checks catch exact leaks, not paraphrases'],
          ['2021–22', <strong>BIG-bench</strong>, 'Single-domain sets get gamed, so test 200+ unrelated tasks', 'Huge, uneven, and many tasks fall fast'],
          ['2022', <strong>Chain-of-thought → BBH</strong>, 'Direct answering under-used what models could do', <><strong>The procedure is now part of the score</strong></>],
          ['2024–25', <strong>o1 → BBEH · ARC-AGI-2</strong>, 'Reasoning models saturated BBH; ARC-AGI-1 could be beaten with compute', <><strong>Compute-inflated scores</strong></>],
          ['2026', <strong>ARC-AGI-3</strong>, 'Static puzzles can’t measure learning by doing', 'Open: scoring and harness effects still being worked out'],
        ]}
        caption="Not a straight line but a tree: in 2019 the field forked three ways at once (harder language, no language, adversarial construction). These are siblings, not a sequence."
      />
      <ReasoningSaturationChart />

      <h3>Era 1: one riddle, then one scorecard (2011–2019)</h3>
      <p>
        Hector Levesque proposed the{' '}
        {a('https://cs.nyu.edu/~davise/papers/WinogradSchemas/WS.html', 'Winograd Schema Challenge')} as a better Turing test. Each item is a pair
        of sentences where changing one “special word” flips what a pronoun refers to. The goal was to be “Google-proof”: no search query or
        word-frequency trick should give the answer away. Try it:
      </p>
      <WinogradFlip />
      <p>
        At the 2016 competition (held at IJCAI) the best system scored about <strong>58%</strong> on the qualifying round, barely above chance.
        Humans score above 90%, and the $25,000 prize went unclaimed. A few years later Transformers changed everything: fine-tuned models
        approached 90% by 2019, and {a('https://arxiv.org/abs/2005.14165', 'GPT-3')} hit <strong>88.3% zero-shot</strong> in 2020. The
        shortcoming was <strong>scale mismatch</strong>: 273 static, expert-written questions test one skill, and a model that has read trillions of
        tokens can absorb many of the patterns.
      </p>
      <p>
        {a('https://arxiv.org/abs/1804.07461', 'GLUE')} (2018) answered the “one skill” problem with breadth: <strong>nine tasks, one score</strong>.
        It covered grammaticality (CoLA), entailment (MNLI: “I ate a big apple” → “I ate fruit” is <em>definitely true</em>), sentence similarity
        (STS-B) and a Winograd task (WNLI). BERT-Large scored 80.5. By mid-2019, XLNet and RoBERTa were above the 87.1 non-expert human baseline.{' '}
        {a('https://arxiv.org/abs/1905.00537', 'SuperGLUE')} replaced it, and its paper named the problem: performance had “surpassed the level of
        non-expert humans, suggesting <strong>limited headroom</strong>.” SuperGLUE added harder tasks such as COPA (causal reasoning: “The
        stain came out of the shirt. Cause: it was bleached, or it was patched?”). A ~20-point gap at launch was gone by January 2021 (DeBERTa
        89.9 vs humans 89.8).
      </p>

      <h3>Era 2: the 2019 fork, plus building wrong answers on purpose</h3>
      <Pipeline
        stages={[
          { icon: '📈', title: 'Response A', desc: 'Harder, still language', color: 'blue', detail: 'SuperGLUE: tougher NLU tasks and an expert human baseline. Weakness: a model can still win by having read similar text in pretraining instead of reasoning on the spot.' },
          { icon: '🟦', title: 'Response B', desc: 'Remove language', color: 'yellow', detail: 'ARC-AGI (Chollet, “On the Measure of Intelligence”): intelligence is skill-acquisition efficiency. Coloured grids, no words, no world facts. Humans find most tasks easy; the 2020 Kaggle winner solved ~20%. Weakness: one narrow shape of reasoning.' },
          { icon: '🥊', title: 'Response C', desc: 'Adversarial construction', color: 'red', detail: 'HellaSwag: wrong endings are machine-generated and only the ones that fool current models survive. Humans 95.6%, BERT-Large ~47% at release. CommonsenseQA: questions built from ConceptNet relations (“Where would someone not want a fox?” → hen house); BERT-Large 55.9% vs humans 88.9%.' },
        ]}
        caption="Click each branch. Three siblings, three different theories of what was wrong."
      />
      <p>
        Response C introduced the idea that matters most for anyone building tests:{' '}
        <strong>a benchmark’s wrong answers go stale as soon as models improve, unless they’re built adversarially</strong>.{' '}
        <Term tip="Generating many candidate wrong answers (or items), running them against strong current models, and keeping only the ones that fool the models but not humans.">
          Adversarial filtering
        </Term>{' '}
        is a different way of <em>constructing</em> a dataset, not just a harder topic. It came from a painful lesson: crowd-written datasets leak{' '}
        {a('https://aclanthology.org/N18-2017/', 'annotation artefacts')}. In NLI datasets, for example, a model could guess the label from the
        hypothesis alone because words like “not” correlated with “contradiction”.
      </p>

      <h3>Era 3: scale, contamination and the scope trap (2019–2022)</h3>
      <p>
        By 2019, fine-tuned Transformers scored around 90% on WSC. The {a('https://arxiv.org/abs/1907.10641', 'WinoGrande')} team asked
        whether that was real. They crowdsourced <strong>44K</strong> Winograd-style problems and then ran{' '}
        <Term tip="Adversarial Filtering Lite: train many simple linear classifiers on frozen embeddings over random splits, and remove the examples they can predict too easily, because those leak shortcuts.">
          AfLite
        </Term>{' '}
        to delete any item a simple model could guess from word associations. State-of-the-art models dropped to <strong>59.4–79.1%</strong>{' '}
        (depending on training-set size) against 94.0% for humans. The ~90% had been partly an illusion.
      </p>
      <p>
        Then GPT-3 (May 2020, 175B parameters) changed how models were tested. Instead of fine-tuning on thousands of labelled examples,{' '}
        <Term tip="Putting a few worked examples in the prompt instead of updating the model's weights. Also called few-shot prompting.">in-context learning</Term>{' '}
        put a few examples in the prompt. Its paper also ran one of the first large, systematic{' '}
        <strong>contamination check</strong>, looking for 13-gram overlaps between benchmarks and training data. It found some Winograd items in the
        training set but judged the effect small. (General contamination traps are covered in{' '}
        <a href="#reading-the-numbers">how to read the numbers</a>.)
      </p>
      <p>
        WinoGrande still fell into the <strong>scope trap</strong>: 44K pronoun riddles, no maths, no science, no planning. Getting good at it might
        just mean memorizing 44K phrasings. {a('https://github.com/google/BIG-bench', 'BIG-bench')} (2022, 400+ authors, 204 tasks from chess
        to chemistry to logic paradoxes) went for breadth across completely unrelated skills. It showed that plain prompting still failed on
        many multi-step tasks, and that some abilities appear only at large scale.
      </p>

      <h3>Era 4: chain-of-thought, where the procedure becomes part of the score (2022)</h3>
      <p>
        In January 2022, {a('https://arxiv.org/abs/2201.11903', 'Wei et al.')} showed that if you prompt a model with worked examples that spell
        out intermediate steps,{' '}
        <Term tip="Having the model write out intermediate reasoning steps before its final answer, using its own output tokens as a scratchpad.">
          chain-of-thought
        </Term>{' '}
        accuracy jumps. Same weights, same architecture, different prompt: PaLM 540B on GSM8K went from <strong>17.9% to 56.9%</strong>. (The maths
        details are in the maths section; what matters here is the lesson.)
      </p>
      <Callout type="research" title="The shift: a score belongs to model + procedure">
        After chain-of-thought, a benchmark number is no longer a property of the model alone. It belongs to the model{' '}
        <em>plus its inference strategy</em>: prompting style, number of samples, whether reasoning was allowed, and how much. Comparing two numbers
        without that context is comparing apples to a fruit salad. The <PostLink to="evaluation">evals chapter</PostLink> covers the run-config
        knobs.
      </Callout>
      <p>
        {a('https://arxiv.org/abs/2210.09261', 'BIG-Bench Hard')} (Oct 2022) became the testing ground. It kept the <strong>23</strong> BIG-bench
        tasks where models still trailed the average human rater, mostly multi-step algorithmic tasks like tracking shuffled objects or closing
        nested brackets. With CoT, Codex beat the average human on 17 of 23 tasks.
      </p>
      <ThinkingChart />

      <h3>Era 5: thinking moves from the prompt into the weights (2024–2025)</h3>
      <CompareTable
        columns={['', '✍️ Outside: CoT prompting (2022–23)', '🧠 Inside: reasoning models (2024+)']}
        highlightCol={2}
        rows={[
          ['Who triggers thinking?', 'A human writes “think step by step” or worked examples', 'The model, every time, trained to do it'],
          ['Where is it learned?', 'Nowhere; it’s elicited by the prompt', <>In the weights, via reinforcement learning on problems with checkable answers</>],
          ['What you see', 'The full reasoning text', 'Often a hidden or summarized scratchpad'],
          ['Knob that moves the score', 'Prompt wording, few-shot examples', <>Reasoning effort / thinking budget (= <Term tip="Compute spent while answering (more reasoning tokens, more samples, search), as opposed to compute spent in training.">test-time compute</Term>)</>],
        ]}
      />
      <p>
        OpenAI’s {a('https://openai.com/index/learning-to-reason-with-llms/', 'o1')} (Sep 2024) was the first widely known model of this kind.
        It was trained with RL to produce a long private chain of thought, trying an approach, checking it and backtracking when it hit a
        dead end. Accuracy kept rising with both training compute and thinking time. Today’s frontier models, including{' '}
        <code>claude-opus-5-5</code> with extended thinking, work the same way. Two things followed for benchmarks. BBH saturated (low-to-mid 90s
        by 2024), so Google DeepMind built{' '}
        {a('https://arxiv.org/abs/2502.19187', 'BBEH')}, which replaces every BBH task with a harder version. And tests now have to reward{' '}
        <em>actually solving</em> the problem, not producing something that looks like a human explanation.
      </p>

      <h3 id="reasoning-cost">Cost per task becomes part of the score</h3>
      <p>
        In December 2024, OpenAI’s o3-preview posted a breakthrough on <strong>ARC-AGI-1</strong> (semi-private set). The interesting part is what
        the extra points cost:
      </p>
      <StatRow
        stats={[
          { value: '75.7%', label: 'o3-preview, low compute', hint: 'ARC-AGI-1 · within the $10K budget rule' },
          { value: '87.5%', label: 'o3-preview, high compute', hint: '~172× the compute' },
          { value: '~$200 → $30K+', label: 'per task, re-estimated', hint: 'ARC Prize, Apr 2025' },
          { value: '~4%', label: 'o3-low on ARC-AGI-2', hint: 'launch, Mar 2025 · humans 100%' },
        ]}
      />
      <p>
        ARC Prize first estimated roughly $20 per task for the low-compute run and thousands of dollars per task for the high-compute one. In April
        2025 it raised both about tenfold (using o1-pro pricing as a stand-in). Either way, <strong>12 extra points cost about 172× more
        compute</strong>. A person solves these puzzles in seconds. So the question is: is the model smarter, or did it just buy more attempts?
        That’s the shortcoming called <strong>compute-inflated scores</strong>, and it’s why{' '}
        {a('https://arcprize.org/blog/announcing-arc-agi-2-and-arc-prize-2025', 'ARC-AGI-2')} (March 2025) reports{' '}
        <em>efficiency</em> alongside accuracy. Its tasks were redesigned to resist brute-force search, and every one was solved by at least two
        people in two tries or fewer. At launch, pure LLMs scored 0% and the best reasoning systems scored low single digits.
      </p>
      <Callout type="warn" title="Don’t mix up the two ARC results">
        You’ll often see “o3 scored 87.5% on ARC-AGI” quoted next to ARC-AGI-2. That number is <strong>ARC-AGI-1</strong>, Dec 2024. On ARC-AGI-2
        at launch, o3-low scored about 4%. Always check the version, the data split (public / semi-private / private) and the cost per task.
      </Callout>

      <h3>Era 6: from answers to agents (2026)</h3>
      <p>
        {a('https://arxiv.org/abs/2603.24621', 'ARC-AGI-3')} (launched March 2026) drops the static puzzle completely. The agent is placed in{' '}
        <strong>turn-based abstract game environments</strong> with no instructions. It has to explore, work out what the goal is, build a model of
        how the environment reacts, and plan. Scores are based on <strong>efficiency compared with human action baselines</strong>, not just
        whether it eventually wins. At launch, humans solved 100% of the environments and frontier AI systems scored{' '}
        <strong>below 1%</strong>. This is where reasoning evaluation meets the agent benchmarks covered in the{' '}
        <a href="#obstacle-course">obstacle course</a>: observe → plan → act → self-correct, where one early wrong assumption can derail a whole
        episode.
      </p>
      <Callout type="info" title="Scores move fast here">
        ARC-AGI-3 scores have risen through 2026 and depend heavily on the harness the agent runs in. Don’t trust a number in a blog post (including
        this one). Use the {a('https://arcprize.org/leaderboard', 'official leaderboard')} and compare results run under the same harness.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <h3>The headline benchmarks</h3>
      <BenchGrid items={REASONING} />

      <h3>Scoring mechanics worth knowing</h3>
      <p>
        Two mechanics come up again and again in this domain. <strong>Exact-match grids with pass@2</strong> (ARC) give no partial credit: one wrong
        cell scores the same as a blank. <strong>Adversarial filtering</strong> (AfLite) decides which items get into the dataset at all. Both are
        simpler than they sound:
      </p>
      <CodeTabs
        tabs={[
          { label: 'ARC-style scoring', lang: 'python', code: ARC_SCORE_PY, title: 'arc_score.py (sketch)' },
          { label: 'AfLite filter', lang: 'python', code: AFLITE_PY, title: 'aflite.py (sketch)' },
        ]}
        caption="Simplified sketches. The real AfLite uses RoBERTa embeddings and tuned thresholds; the real ARC harness also tracks tokens and cost."
      />
      <Reveal title="🛑 Stop and think: same weights, 3× the score. Model or procedure?">
        <p>
          Both. Chain-of-thought didn’t change PaLM’s weights, yet GSM8K tripled. The capability was already there; the procedure unlocked it. That’s
          why you have to report the procedure (prompt, samples, reasoning effort, tools) together with the score. Reasoning models moved part of
          that procedure into training, but the effort setting still swings results, so it still has to be disclosed.
        </p>
      </Reveal>

      <h3>Pitfalls specific to reasoning scores</h3>
      <CardGrid cols={2}>
        <InfoCard icon="🎚️" title="Effort settings hide in footnotes" color="orange">
          “High” vs “low” reasoning effort, or a bigger thinking budget, can move a score by tens of points. A number without its effort setting and
          cost per task is a ceiling, not a fact.
        </InfoCard>
        <InfoCard icon="🗳️" title="Sampling dressed up as reasoning" color="red">
          maj@64 or best-of-N with a verifier is a different measurement from pass@1. ARC-AGI-1’s high-compute run showed how far brute sampling
          can stretch a score.
        </InfoCard>
        <InfoCard icon="🕰️" title="Old commonsense sets are in pretraining" color="yellow">
          WSC, HellaSwag and WinoGrande have been public since before 2020. High scores today say little. Use them only as sanity checks.
        </InfoCard>
        <InfoCard icon="🪞" title="Visible reasoning ≠ actual reasoning" color="pink">
          A plausible chain of thought can sit next to a wrong answer, and a right answer can follow a flawed chain. Grade the final answer (or the
          end state), not how convincing the explanation sounds.
        </InfoCard>
      </CardGrid>
      <Callout type="pro" title="Reasoning costs latency, too">
        A reasoning model that wins BBEH by thinking for 40 seconds may be the wrong pick for a chat UI that needs a reply in two. Plot score
        against cost <em>and</em> latency at the effort level you’d actually ship, and remember you can often vary effort per request.
      </Callout>

      <h3>Using this when choosing a model</h3>
      <CompareTable
        columns={['If your product needs…', 'Look at', 'Why / what to watch']}
        rows={[
          ['Multi-step planning and logic in text (workflows, policy edge cases)', 'BBEH, plus your own multi-step evals', 'BBH is saturated; BBEH still separates models. Note the effort setting.'],
          ['Handling genuinely new patterns (unfamiliar formats, novel puzzles)', 'ARC-AGI-2 (verified, with cost/task)', 'Closest public test of learning a new rule from a few examples. Compare at similar cost per task.'],
          ['Agents that learn a new environment by trying things', 'ARC-AGI-3, plus agent benchmarks', 'Interactive and efficiency-scored. Harness matters a lot, so compare like with like.'],
          ['Everyday commonsense in a chat product', 'Your own edge cases (HellaSwag/WinoGrande only as a floor)', 'Old public sets are saturated and contaminated.'],
          ['Cheap, fast reasoning at scale', 'Score-vs-cost plots at low effort', 'The top of a leaderboard is usually its most expensive setting.'],
        ]}
        caption="Public reasoning scores shortlist models. Your own task set, run at the effort level you’ll ship, picks the winner."
      />

      <Quiz
        question="A launch post says: “Our model scores 87% on ARC-AGI, up from 76%.” What’s the first thing to ask?"
        options={[
          { text: 'Which grid colours were used?', why: 'Irrelevant. The task format is fixed.' },
          {
            text: 'Which ARC-AGI version and split, and what compute or cost per task produced each number?',
            correct: true,
            why: 'Right. o3-preview’s 75.7% → 87.5% on ARC-AGI-1 took ~172× the compute. Without version, split and cost/task the jump might just be bought attempts.',
          },
          { text: 'Nothing; 11 points is clearly a smarter model', why: 'That’s the compute-inflated-scores trap. Spending more can buy points without the model being any smarter.' },
        ]}
      />
      <Quiz
        question="WinoGrande dropped state-of-the-art scores from ~90% (on WSC) to as low as 59–79%. What was the key change?"
        options={[
          { text: 'It used harder vocabulary', why: 'No. The sentences are everyday English.' },
          { text: 'It removed the answer options', why: 'No. It still has two options per blank.' },
          {
            text: 'AfLite filtered out items a simple model could guess from word associations, so shortcuts stopped working',
            correct: true,
            why: 'Yes. A change in how the dataset was built, not a harder topic. Models had been leaning on artefacts.',
          },
        ]}
      />
    </>
  )
}
