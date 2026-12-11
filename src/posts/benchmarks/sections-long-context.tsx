/* Long-context benchmarks: from "how many tokens fit?" to "how much of the input can the model actually use?" */
import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  Callout,
  CardGrid,
  ChartCard,
  ChatTrace,
  CodeTabs,
  CompareTable,
  Figure,
  INK,
  InfoCard,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  STATUS,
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

/* ── Chart: advertised context windows, 2018 → 2025 (log scale) ───────────── */
const windows = [
  { m: 'GPT-1 ’18', tokens: 512 },
  { m: 'GPT-2 ’19', tokens: 1024 },
  { m: 'GPT-3 ’20', tokens: 2048 },
  { m: 'GPT-3.5 ’22', tokens: 4096 },
  { m: 'GPT-4-32K ’23', tokens: 32768 },
  { m: 'Claude ’23', tokens: 100000 },
  { m: 'GPT-4 Turbo ’23', tokens: 128000 },
  { m: 'Claude 2.1 ’23', tokens: 200000 },
  { m: 'Gemini 1.5 Pro ’24', tokens: 1000000 },
  { m: 'GPT-4.1 ’25', tokens: 1047576 },
  { m: 'Llama 4 Scout ’25', tokens: 10000000 },
]
const fmtTok = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(2)}M` : v >= 1000 ? `${Math.round(v / 1000)}K` : String(v))

function WindowGrowthChart() {
  return (
    <ChartCard
      wide
      title="Advertised context windows grew ~20,000× in seven years"
      subtitle="Maximum input tokens at launch, log scale. Vendor-announced numbers (GPT-4 also shipped an 8K version; Gemini 1.5 later previewed 2M). Advertised, not usable: the rest of this section is about that gap."
    >
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={windows} margin={{ top: 20, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="m" {...axisProps} interval={0} angle={-30} textAnchor="end" height={70} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} scale="log" domain={[256, 20000000]} ticks={[512, 4096, 32768, 262144, 2097152, 16777216]} tickFormatter={fmtTok} allowDataOverflow />
          <Tooltip {...tooltipProps} formatter={(v) => [`${Number(v).toLocaleString()} tokens`, 'Context window']} />
          <Bar dataKey="tokens" name="Context window" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="tokens" position="top" fontSize={11} fill={INK.secondary} formatter={(v) => fmtTok(Number(v))} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Chart: Lost in the Middle U-curve ─────────────────────────────────────── */
const litm = [
  { pos: '1st', acc: 76 },
  { pos: '5th', acc: 63 },
  { pos: '10th', acc: 54 },
  { pos: '15th', acc: 56 },
  { pos: '20th', acc: 63 },
]

function LostInTheMiddleChart() {
  return (
    <ChartCard
      title="The U-curve: models read the edges, skim the middle"
      subtitle="GPT-3.5-Turbo, multi-document QA with 20 retrieved documents; x = position of the one document that holds the answer. Approximate values read off Figure 1 of Liu et al. (2023): use for shape, not precision. Dashed line = closed-book accuracy with no documents at all (56.1%)."
    >
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={litm} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="pos" {...axisProps} />
          <YAxis {...axisProps} domain={[45, 80]} unit="%" />
          <Tooltip {...tooltipProps} formatter={(v) => [`~${v}%`, 'Accuracy']} />
          <ReferenceLine y={56.1} stroke={INK.axis} strokeDasharray="5 4" label={{ value: 'no documents (56.1%)', position: 'insideTopRight', fill: INK.secondary, fontSize: 11 }} />
          <Line dataKey="acc" name="Accuracy" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Visual: Needle-in-a-Haystack heatmap (illustrative) ───────────────────── */
const NIAH_LENGTHS = [1, 16, 32, 48, 64, 80, 96, 112, 128] // K tokens
const NIAH_DEPTHS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100] // % into the document

function niahScore(lenK: number, depth: number, profile: 'fragile' | 'robust') {
  const wobble = ((lenK * 7 + depth * 3) % 11) - 5 // deterministic noise, ±5
  if (profile === 'robust') {
    const dip = lenK >= 112 && depth >= 30 && depth <= 70 ? 6 : 0
    return Math.max(0, Math.min(100, 100 - dip - (dip ? Math.abs(wobble) : 0)))
  }
  if (lenK <= 64 || depth === 0 || depth === 100) return 100
  const severity = (lenK - 64) / 64 // 0 → 1 as we approach the full window
  const band = Math.exp(-(((depth - 30) / 20) ** 2)) // failures cluster in the upper-middle
  const v = 100 - severity * 100 * band + wobble
  return Math.max(0, Math.min(100, Math.round(v / 5) * 5))
}

function cellColor(v: number) {
  const c = v >= 90 ? STATUS.good : v >= 70 ? STATUS.warning : v >= 40 ? STATUS.serious : STATUS.critical
  return `color-mix(in srgb, ${c} 70%, transparent)`
}

function NiahHeatmap() {
  const [profile, setProfile] = useState<'fragile' | 'robust'>('fragile')
  return (
    <Figure
      wide
      title="Needle-in-a-Haystack: a grid, not a number"
      caption={
        <>
          <strong>Illustrative values</strong>, shaped like Greg Kamradt’s 2023 GPT-4-128K result (perfect up to ~64K, then misses for needles placed
          roughly 10–50% deep; needles at the very start or end still found). Each cell = recall over a few runs at that context length × needle depth.
        </>
      }
    >
      <div className="mb-4 flex flex-wrap justify-center gap-2">
        {(['fragile', 'robust'] as const).map((p) => (
          <button
            key={p}
            onClick={() => setProfile(p)}
            className={`rounded-full border px-3 py-1 text-sm font-semibold transition ${profile === p ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-card text-ink-soft hover:border-line-strong'}`}
          >
            {p === 'fragile' ? '😬 2023-style 128K model' : '😎 Robust long-context model'}
          </button>
        ))}
      </div>
      <div className="overflow-x-auto">
        <div className="mx-auto min-w-[520px] max-w-3xl">
          <div className="grid gap-[3px]" style={{ gridTemplateColumns: `72px repeat(${NIAH_LENGTHS.length}, minmax(0, 1fr))` }}>
            {NIAH_DEPTHS.map((d) => (
              <div key={d} className="contents">
                <div className="flex items-center justify-end pr-2 text-[11px] text-muted">{d}% deep</div>
                {NIAH_LENGTHS.map((L) => {
                  const v = niahScore(L, d, profile)
                  return (
                    <div
                      key={L}
                      title={`${L}K tokens, needle at ${d}% depth → ${v}% recall`}
                      className="flex h-7 items-center justify-center rounded-[4px] text-[10.5px] font-semibold text-ink"
                      style={{ background: cellColor(v) }}
                    >
                      {v}
                    </div>
                  )
                })}
              </div>
            ))}
            <div />
            {NIAH_LENGTHS.map((L) => (
              <div key={L} className="pt-1 text-center text-[11px] text-muted">
                {L}K
              </div>
            ))}
          </div>
          <div className="mt-2 text-center text-xs text-muted">context length (tokens) →</div>
        </div>
      </div>
    </Figure>
  )
}

/* ── Chart: InfiniteBench, finding vs using (GPT-4) ────────────────────────── */
const infinite = [
  { task: 'Retrieve.PassKey', find: 100, use: null as number | null },
  { task: 'Retrieve.Number', find: 100, use: null },
  { task: 'Retrieve.KV', find: 89, use: null },
  { task: 'En.QA', find: null as number | null, use: 22.2 },
  { task: 'En.Sum', find: null, use: 14.7 },
  { task: 'Math.Calc', find: null, use: 0 },
]

function InfiniteBenchChart() {
  return (
    <ChartCard
      title="Finding ≠ using"
      subtitle="GPT-4 on InfiniteBench (average input > 100K tokens). Retrieval tasks vs tasks that need the model to understand or compute over the whole input. Scores from Zhang et al. (2024), rounded."
    >
      <ResponsiveContainer width="100%" height={290}>
        <BarChart data={infinite} margin={{ top: 18, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="task" {...axisProps} interval={0} tick={{ ...axisProps.tick, fontSize: 11 }} />
          <YAxis {...axisProps} domain={[0, 100]} />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <Bar dataKey="find" name="Find one thing" fill={SERIES[0]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="find" position="top" fontSize={11} fill={INK.secondary} />
          </Bar>
          <Bar dataKey="use" name="Use the whole input" fill={SERIES[1]} radius={[4, 4, 0, 0]}>
            <LabelList dataKey="use" position="top" fontSize={11} fill={INK.secondary} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Chart: RULER, claimed vs effective length ─────────────────────────────── */
const ruler = [
  { len: '4K', gpt4: 96.6, gemini: 96.7, llama: 96.5 },
  { len: '8K', gpt4: 96.3, gemini: 95.8, llama: 95.8 },
  { len: '16K', gpt4: 95.2, gemini: 96.0, llama: 95.4 },
  { len: '32K', gpt4: 93.2, gemini: 95.9, llama: 94.8 },
  { len: '64K', gpt4: 87.0, gemini: 95.9, llama: 88.4 },
  { len: '128K', gpt4: 81.2, gemini: 94.4, llama: 66.6 },
]

function RulerChart() {
  return (
    <ChartCard
      wide
      title="Same model, longer input, lower score"
      subtitle="RULER average over 13 tasks vs input length. All three models claim ≥ 128K. Dashed line = RULER’s pass bar (85.6, Llama-2-7B’s score at 4K): the longest length still above it is the model’s effective context length. From the RULER paper/repo (2024)."
    >
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={ruler} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="len" {...axisProps} />
          <YAxis {...axisProps} domain={[60, 100]} />
          <Tooltip {...tooltipProps} />
          <Legend {...legendProps} />
          <ReferenceLine y={85.6} stroke={INK.axis} strokeDasharray="5 4" label={{ value: 'pass bar 85.6', position: 'insideBottomLeft', fill: INK.secondary, fontSize: 11 }} />
          <Line dataKey="gemini" name="Gemini 1.5 Pro (claims 1M)" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
          <Line dataKey="gpt4" name="GPT-4-1106 (claims 128K)" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
          <Line dataKey="llama" name="Llama 3.1 70B (claims 128K)" stroke={SERIES[2]} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* ── Code: NIAH builder + MRCR grader ──────────────────────────────────────── */
const NIAH_PY = `# niah.py: a minimal needle-in-a-haystack sweep (sketch)
import random, tiktoken, anthropic

enc = tiktoken.get_encoding("cl100k_base")   # rough token counter; fine for a sweep
client = anthropic.Anthropic()

# Use a made-up fact the model can't know from pre-training (avoid famous needles).
NEEDLE   = "The access code for the Lisbon vault is 4817-KESTREL."
QUESTION = "What is the access code for the Lisbon vault? Answer with the code only."
ANSWER   = "4817-KESTREL"

def build_haystack(filler: str, length: int, depth: float) -> str:
    """Return ~length tokens of filler with NEEDLE inserted at depth (0.0 = start, 1.0 = end)."""
    tokens = enc.encode(filler)
    while len(tokens) < length:                   # repeat filler until long enough
        tokens += tokens
    tokens = tokens[: length - len(enc.encode(NEEDLE))]
    cut = int(len(tokens) * depth)
    # snap the insertion point back to a sentence boundary so the needle reads naturally
    while cut > 0 and enc.decode(tokens[cut - 1 : cut]) not in (".", ".\\n"):
        cut -= 1
    return enc.decode(tokens[:cut]) + " " + NEEDLE + " " + enc.decode(tokens[cut:])

def ask(context: str) -> str:
    resp = client.messages.create(
        model="claude-haiku-5-5",
        max_tokens=50,
        messages=[{"role": "user", "content": f"<document>\\n{context}\\n</document>\\n\\n{QUESTION}"}],
    )
    return resp.content[0].text

def sweep(filler: str, lengths=(1_000, 8_000, 32_000, 64_000, 128_000),
          depths=(0.0, 0.1, 0.25, 0.5, 0.75, 0.9, 1.0), runs=3) -> dict:
    grid = {}
    for L in lengths:
        for d in depths:
            hits = sum(ANSWER in ask(build_haystack(filler, L, d)) for _ in range(runs))
            grid[(L, d)] = hits / runs            # one heatmap cell
    return grid

# Then: plot grid as a heatmap (rows = depth, cols = length).
# Harder variants worth adding: several needles, distractor needles
# ("The access code for the Porto vault is 9921-HERON."), and a question
# that does NOT reuse the needle's words (NoLiMa-style).`

const MRCR_PY = `# mrcr_grade.py: how OpenAI-MRCR responses are graded (mirrors the dataset card)
from difflib import SequenceMatcher

def grade(response: str, answer: str, random_string_to_prepend: str) -> float:
    """1.0 = exact reproduction of the requested item; partial credit by similarity."""
    # The model was told to prepend a random string. No prefix → it didn't follow
    # the instruction (or picked the wrong turn) → zero.
    if not response.startswith(random_string_to_prepend):
        return 0.0
    response = response.removeprefix(random_string_to_prepend)
    answer = answer.removeprefix(random_string_to_prepend)
    return SequenceMatcher(None, response, answer).ratio()

# Picking poem C instead of poem A still shares lots of words, but the ratio
# drops well below 1.0, so "almost the right needle" is visibly penalised.`

/* ── Benchmark cards ───────────────────────────────────────────────────────── */
const LONG_CONTEXT_BENCHES: Bench[] = [
  {
    name: 'Needle in a Haystack',
    emoji: '🪡',
    year: 'Greg Kamradt · Nov 2023',
    tags: ['retrieval', 'synthetic', 'heatmap'],
    task: 'One out-of-place sentence (the needle) is hidden in long filler text (the haystack, originally Paul Graham essays). Ask the model to retrieve it.',
    scoring: 'Sweep context length × needle depth; each cell is pass/fail (or a judged 1–10 score). The output is a heatmap, not a single number.',
    why: 'Simple, visual, comparable. It was the first test that made advertised windows look shaky: GPT-4-128K began missing needles above ~73K tokens.',
    caveat: 'One unique fact that shares words with the question is far too easy. A green grid proves finding, not using.',
    top: 'Saturated: frontier models are near-perfect across their whole window on single-needle tests. Treat it as a smoke test.',
    link: 'https://github.com/gkamradt/LLMTest_NeedleInAHaystack',
  },
  {
    name: 'RULER',
    emoji: '📏',
    year: 'NVIDIA (Hsieh et al.) · Apr 2024',
    tags: ['effective length', 'synthetic', 'configurable'],
    task: '13 synthetic tasks in 4 categories: retrieval (multi-key, multi-value, multi-query needles), multi-hop tracing (variable tracking), aggregation (common/frequent words) and QA with distractor documents.',
    scoring: 'Average accuracy per input length (4K → 128K and beyond). Effective length = longest length whose score stays above 85.6.',
    why: 'Turned “how long is the window?” into “how long can it work?”. Of 17 models tested at launch, most fell below the bar well before their claimed length.',
    caveat: 'Still synthetic: no messy layouts, tables or real reasoning chains. Open source, so it can leak into training.',
    top: (
      <>
        Strong long-context models now hold up to 128K+. The generator is open, so run it at <em>your</em> length: {a('https://github.com/NVIDIA/RULER', 'NVIDIA/RULER')}.
      </>
    ),
    link: 'https://arxiv.org/abs/2404.06654',
  },
  {
    name: 'MRCR (and OpenAI-MRCR)',
    emoji: '🔁',
    year: 'Google DeepMind, Sep 2024 · OpenAI release, Apr 2025',
    tags: ['coreference', 'multi-turn', 'distractors'],
    task: 'A long synthetic chat contains several near-identical requests (“write a poem about tapirs”) among look-alike ones. Final ask: “prepend this random string to the 2nd poem about tapirs.” Variants with 2, 4 or 8 such needles.',
    scoring: 'Must start with the random string, then string similarity (SequenceMatcher ratio) to the correct turn. Averaged per length bucket.',
    why: 'Keyword search can’t solve it: every candidate matches the keywords. The model must track order and identity across a long history, exactly what agents and chat apps need.',
    caveat: 'Synthetic chats; 2-needle versions saturate. Look at the 8-needle score at the length you will actually use.',
    top: (
      <>
        Vendors now report 8-needle MRCR (often a v2 set) at 128K–1M in model cards. Data: {a('https://huggingface.co/datasets/openai/mrcr', 'openai/mrcr')}.
      </>
    ),
    link: 'https://arxiv.org/abs/2409.12640',
  },
  {
    name: 'LongBench v2',
    emoji: '📚',
    year: 'Tsinghua / THUDM · Dec 2024',
    tags: ['realistic', 'reasoning', 'multiple-choice'],
    task: '503 hard multiple-choice questions over real long inputs (8K to 2M words): single- and multi-document QA, long in-context learning, long dialogue history, code repositories, structured data.',
    scoring: 'Accuracy, split by length (short / medium / long) and difficulty (easy / hard).',
    why: 'Written so that experts with search tools need a long time: human experts got ~54% under a 15-minute limit; the best model answering directly ~50%.',
    caveat: 'Multiple choice means a 25% guessing floor and only 503 items, so small gaps are noise.',
    top: (
      <>
        Reasoning models moved well past the human-expert line; check the live board at {a('https://longbench2.github.io/', 'longbench2.github.io')}.
      </>
    ),
    link: 'https://arxiv.org/abs/2412.15204',
  },
]

export function LongContextSection() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      <Section id="long-context" emoji="📜">
        Long-context benchmarks: can it use what it reads?
      </Section>
      <p>
        Most AI products are secretly long-context products. A document-QA bot must find the one decisive line in a 90-page policy. A meeting
        assistant must track what one person said across a two-hour transcript. A coding agent must keep dozens of files and its own earlier steps
        in view without editing the wrong one. If the model can’t reliably use a long input, none of that works, no matter how big the advertised{' '}
        <Term tip="The maximum number of tokens a model can take in at once: system prompt, history, documents and its own output combined. Anything beyond it is cut off or never sent.">
          context window
        </Term>{' '}
        is.
      </p>
      <Callout type="analogy" title="The exam with a 500-page textbook allowed">
        <p>
          Being <em>allowed</em> to bring the whole textbook into the exam (window size) is not the same as being able to <em>find</em> the right page
          fast (retrieval), and neither is the same as <em>combining</em> facts from chapters 3 and 17 to answer one question (integration). Long-context
          benchmarks evolved by testing those three things one after another.
        </p>
      </Callout>

      <h3>Three things every long-context benchmark checks</h3>
      <CardGrid cols={3}>
        <InfoCard icon="📦" title="Capacity" color="blue">
          <strong>Can the model accept the text at all?</strong> Failure: input truncated, or silently ignored past some point.
        </InfoCard>
        <InfoCard icon="🔎" title="Retrieval" color="orange">
          <strong>Can it find the needed fact?</strong> “Where is my name mentioned?” Failure: it answers from the wrong paragraph, or from memory.
        </InfoCard>
        <InfoCard icon="🧩" title="Integration" color="green">
          <strong>Can it connect distant facts?</strong> “How many times is my name mentioned, and what changed between them?” Failure: each fact found,
          the relation missed.
        </InfoCard>
      </CardGrid>
      <p>
        Capacity is a spec-sheet number. Retrieval and integration are what you actually pay for. The whole history of this domain is benchmarks
        catching up with windows that grew faster than models learned to use them.
      </p>

      <h3>How the windows grew</h3>
      <p>
        Early Transformers (GPT-1, BERT) read 512 tokens: about a page. That was fine for single-sentence tasks, but a chatbot with 512 tokens
        forgets the start of the conversation after a few turns, and “chat with your PDF” is impossible. Pressure from multi-turn chat and document
        apps pushed windows up, first slowly, then explosively.
      </p>
      <WindowGrowthChart />
      <StatRow
        stats={[
          { value: '512', label: 'GPT-1 / BERT, 2018', hint: '≈ one page' },
          { value: '100K', label: 'Claude, May 2023', hint: '~50× GPT-3' },
          { value: '1M', label: 'Gemini 1.5 Pro, Feb 2024', hint: 'became the frontier tier in 2025' },
          { value: '10M', label: 'Llama 4 Scout, Apr 2025', hint: 'claimed; usability is another story' },
        ]}
      />
      <Callout type="warn" title="Claimed ≠ effective">
        Every jump in the chart left the benchmarks behind: 2021 datasets with 5–50K-token inputs could no longer stress a 200K window. Each new
        benchmark below was built to answer a sharper question than “does it fit?”.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <h3 id="long-context-evolution">The evolution: a ladder of harder questions</h3>
      <Pipeline
        stages={[
          { icon: '📥', title: 'Accept', desc: 'Does it fit?', color: 'blue', detail: '2021–2023: QASPER, QMSum, GovReport, then the SCROLLS and ZeroSCROLLS suites. Long real documents, but inputs of a few thousand to tens of thousands of tokens.' },
          { icon: '📍', title: 'Find', desc: 'Anywhere in the window?', color: 'orange', detail: '2023: Lost in the Middle shows position matters (U-curve). Needle-in-a-Haystack sweeps length × depth and shows where retrieval breaks.' },
          { icon: '🔗', title: 'Connect', desc: 'Many facts, far apart', color: 'aqua', detail: '2024: InfiniteBench (100K+ inputs) and RULER (multi-needle, variable tracking, aggregation) separate finding from using and define effective context length.' },
          { icon: '🎭', title: 'Disambiguate', desc: 'No keyword shortcuts', color: 'violet', detail: '2024–2025: MRCR hides near-identical needles among distractors; NoLiMa removes word overlap between question and needle.' },
          { icon: '🏢', title: 'Real work', desc: 'Real docs, hard questions', color: 'green', detail: '2025–2026: LongBench v2 and LongBench Pro use naturally occurring long documents, difficulty tiers and full-context dependency, plus fresher data against contamination.' },
        ]}
        caption="Click a rung. Each one exists because models learned to pass the previous one without really solving the problem."
      />
      <CompareTable
        columns={['Year', 'Benchmark', 'What it tests', 'Blind spot it fixed → blind spot it left']}
        rows={[
          ['2021', <strong>{a('https://arxiv.org/abs/2105.03011', 'QASPER')}</strong>, '5,049 questions over 1,585 NLP papers; questions written from title + abstract only, so answers need the full body. Scored by answer F1 + evidence F1.', 'Real long documents → but one coherent topic with clear sections the model can lean on.'],
          ['2021', <strong>{a('https://arxiv.org/abs/2104.05938', 'QMSum')}</strong>, '1,808 query-based summaries over 232 multi-party meetings; ROUGE.', 'No section structure, scattered mentions, many speakers → but yet another one-off format.'],
          ['2022', <strong>{a('https://arxiv.org/abs/2201.03533', 'SCROLLS')}</strong>, '7 datasets (GovReport, SummScreenFD, QMSum, QASPER, NarrativeQA, QuALITY, ContractNLI) in one text-in/text-out format, one suite score.', 'Ends incomparable scores and cherry-picking → but assumes you fine-tune on each task first.'],
          ['2023', <strong>{a('https://arxiv.org/abs/2305.14196', 'ZeroSCROLLS')}</strong>, '10 datasets, zero-shot, test-only; adds aggregation tasks (e.g. sort book chapters, % of positive reviews).', 'Matches how chat LLMs are really used → but inputs short versus new 100K windows.'],
          ['2023', <strong>{a('https://arxiv.org/abs/2308.14508', 'LongBench')}</strong>, '21 datasets, 6 categories (single-doc QA, multi-doc QA, summarization, few-shot, synthetic, code), English + Chinese.', 'Broad and bilingual; scores fall as inputs get longer → but most inputs still under ~20K tokens.'],
          ['2023', <strong>{a('https://arxiv.org/abs/2307.03172', 'Lost in the Middle')}</strong>, 'Move the answer-bearing document through 10–30 retrieved docs; measure accuracy by position.', 'Position matters (U-curve) → a single position per test hides it.'],
          ['2023', <strong>{a('https://github.com/gkamradt/LLMTest_NeedleInAHaystack', 'Needle in a Haystack')}</strong>, 'One planted fact; sweep length × depth; heatmap.', 'Tests the full advertised window → but one unique, lexically matching fact is too easy.'],
          ['2024', <strong>{a('https://arxiv.org/abs/2402.13718', 'InfiniteBench')}</strong>, '12 tasks, average input > 100K tokens: novels, code, maths, dialogue, retrieval.', 'Truly long inputs; shows finding ≠ using → heavy on synthetic tasks.'],
          ['2024', <strong>{a('https://arxiv.org/abs/2404.06654', 'RULER')}</strong>, '13 configurable synthetic tasks; multi-needle, tracing, aggregation, QA.', 'Effective context length → still synthetic.'],
          ['2024–25', <strong>{a('https://arxiv.org/abs/2409.12640', 'MRCR')}</strong>, 'Multi-round coreference: reproduce the k-th of several near-identical chat turns.', 'Kills keyword shortcuts; tests ordering → synthetic chats.'],
          ['2025', <strong>{a('https://arxiv.org/abs/2502.05167', 'NoLiMa')}</strong>, 'Needle and question share (almost) no words; one associative hop required.', 'Removes literal matching → narrow, single-hop.'],
          ['2024–26', <strong>{a('https://arxiv.org/abs/2412.15204', 'LongBench v2')} / LongBench Pro</strong>, 'Naturally occurring long documents, hard expert-written questions, length, difficulty and context-dependency tiers.', 'Realism and difficulty → expensive to build; still public, so contamination returns.'],
        ]}
        caption="The “named shortcoming → next benchmark” arc. Links go to the original papers or official repos."
      />

      {/* ------------------------------------------------------------------ */}
      <h3>Era 1: real documents, one format each (2021–2023)</h3>
      <p>
        <strong>QASPER</strong> had a clever trick: annotators wrote questions after reading only a paper’s title and abstract, so the answer usually
        lives deep in the body. Models had to return the answer <em>and</em> the evidence paragraphs, scored separately. Its weakness was{' '}
        <em>single-topic comfort</em>: a paper is long but tidy (abstract, method, results), so section headings and topical words give strong hints.{' '}
        <strong>QMSum</strong> removed that crutch with meeting transcripts: no headings, many speakers, the relevant bits scattered across an hour.
      </p>
      <p>
        By 2022 there were many such datasets, each with its own format and metric. A lab could report whichever one it looked best on.{' '}
        <strong>SCROLLS</strong> fixed this by changing the unit of evaluation from “one dataset” to “one suite”: seven tasks, all text in, text out,
        one public leaderboard. <strong>ZeroSCROLLS</strong> then asked the obvious follow-up: if the model is general-purpose, why fine-tune it on the
        benchmark first? Nobody fine-tunes before typing into a chat box. It also added{' '}
        <Term tip="Tasks where the answer depends on information spread across the whole input, e.g. ‘what percentage of these 50 reviews are positive?’ No single passage contains the answer.">
          aggregation tasks
        </Term>
        , the first real test of integration rather than lookup.
      </p>
      <p>
        <strong>LongBench</strong> (June 2023) broadened coverage to 21 datasets in six categories and two languages, and documented a lesson that
        would repeat for years: <strong>advertised capacity did not become usable capacity</strong>. Scores dropped as inputs got longer, even well
        inside the window, and the best model tested (GPT-3.5-Turbo-16k) averaged under 50.
      </p>
      <CompareTable
        columns={['LongBench category', 'Shortcut the model can take']}
        rows={[
          ['Single-doc QA', 'Local lookup around a matching keyword'],
          ['Multi-doc QA', 'Answer from the wrong document'],
          ['Summarization', 'Cover the beginning, drop the rest'],
          ['Few-shot learning', 'Copy the format of the examples, not the rule'],
          ['Synthetic', 'Solve an unrealistic puzzle that doesn’t transfer'],
          ['Code completion', 'Ignore a dependency defined far away'],
        ]}
        caption="Every category has its own way to look right without reading the whole input. Good long-context benchmarks are designed to close these."
      />

      {/* ------------------------------------------------------------------ */}
      <h3 id="long-context-position">Era 2: position and the needle (2023)</h3>
      <p>
        {a('https://arxiv.org/abs/2307.03172', 'Lost in the Middle')} (Liu et al.) ran one clean experiment: give the model 20 retrieved documents,
        exactly one containing the answer, and move that document from first to last. Accuracy traced a <strong>U-curve</strong>: high when the
        answer is at the start (<Term tip="The tendency to weight the start of the input heavily, as people remember the first items in a list.">primacy</Term>),
        high-ish at the end (<Term tip="The tendency to weight the end of the input heavily, i.e. what was read most recently.">recency</Term>), and lowest
        in the middle, where it fell <em>below the no-documents baseline</em>. The pattern held for every model tested, including the 100K-window
        ones.
      </p>
      <LostInTheMiddleChart />
      <Callout type="pro" title="What this means for prompts and benchmarks">
        <p>
          Put the instructions and the most important evidence at the start or the end of a long prompt (Anthropic’s guidance is to put long documents
          first and the question last). And never trust a long-context score measured at a single position: <strong>a benchmark must vary depth</strong>.
        </p>
      </Callout>
      <p>
        That is exactly what {a('https://github.com/gkamradt/LLMTest_NeedleInAHaystack', 'Needle in a Haystack')} (NIAH) did. In November 2023, days
        after GPT-4 Turbo (128K) and Claude 2.1 (200K) launched, Greg Kamradt hid one sentence (the{' '}
        <Term tip="The planted fact the model must retrieve. In NIAH it’s deliberately out of place so it can’t be guessed from the surrounding text.">needle</Term>)
        in Paul Graham essays (the{' '}
        <Term tip="Irrelevant filler text that pads the input to the target length. It must not contain the answer.">haystack</Term>), and swept two
        dials: total length and needle depth. The result is a heatmap.
      </p>
      <NiahHeatmap />
      <p>
        GPT-4 Turbo was perfect up to ~64K, started missing above ~73K, and its misses clustered when the needle sat 7–50% of the way in. Claude 2.1’s
        first run looked worse, until Anthropic showed that prefilling the answer with “Here is the most relevant sentence in the context:” lifted
        its score from 27% to 98% ({a('https://claude.com/blog/claude-2-1-prompting', 'Anthropic, 2023')}). Lesson one: advertised windows were
        not uniformly usable. Lesson two: long-context scores are prompt-sensitive.
      </p>
      <BenchGrid items={LONG_CONTEXT_BENCHES} />

      {/* ------------------------------------------------------------------ */}
      <h3 id="long-context-effective">Era 3: really long inputs, and effective length (2024)</h3>
      <p>
        Once Gemini 1.5 Pro shipped a 1M window, 20K-token benchmarks were meaningless. {a('https://arxiv.org/abs/2402.13718', 'InfiniteBench')}{' '}
        pushed the average input past 100K tokens and taught the domain’s most important lesson in one table: models that ace retrieval collapse
        when they must actually <em>use</em> the whole input.
      </p>
      <InfiniteBenchChart />
      <p>
        {a('https://arxiv.org/abs/2404.06654', 'RULER')} then generalised NIAH into 13 configurable tasks (several needles, several values per key,
        tracing a variable through a chain of reassignments, counting frequent words, QA among distractor documents) and introduced the number you
        should actually look for:
      </p>
      <Callout type="info" title="Effective context length">
        The longest input length at which the model still performs the required task reliably. RULER’s bar: the longest length where the average
        score stays above 85.6 (what Llama-2-7B scores at 4K). Claimed length is what the API accepts; effective length is what you can build on.
      </Callout>
      <RulerChart />
      <CompareTable
        columns={['Model (RULER, 2024)', 'Claimed', 'Effective']}
        rows={[
          ['Gemini 1.5 Pro', '1M', <Badge color="green">&gt; 128K</Badge>],
          ['GPT-4-1106-preview', '128K', <Badge color="yellow">64K</Badge>],
          ['Llama 3.1 70B', '128K', <Badge color="yellow">64K</Badge>],
          ['Mixtral 8x22B', '64K', <Badge color="orange">32K</Badge>],
          ['Yi-34B-200K', '200K', <Badge color="red">32K</Badge>],
        ]}
        caption="Most models tested at launch had an effective length half or less of their claim. Values from the RULER repo’s results table."
      />

      {/* ------------------------------------------------------------------ */}
      <h3 id="long-context-mrcr">Era 4: no shortcuts (2024–2025)</h3>
      <p>
        NIAH and most of RULER share a weakness: the needle is the only thing in the haystack that matches the question’s words, so a model can
        succeed by something close to keyword search. Two benchmarks attack that from different sides.
      </p>
      <p>
        <strong>MRCR</strong> (Multi-Round{' '}
        <Term tip="Working out which earlier mention a phrase refers to, e.g. which of three poems ‘the second poem about tapirs’ means.">Co-reference</Term>{' '}
        Resolution) first appeared in Google DeepMind’s {a('https://arxiv.org/abs/2409.12640', 'Michelangelo')} evals (Sep 2024); OpenAI released
        its own version, {a('https://huggingface.co/datasets/openai/mrcr', 'OpenAI-MRCR')}, with GPT-4.1 in April 2025. The haystack is a long chat
        full of similar requests:
      </p>
      <ChatTrace
        title="An MRCR haystack (shortened)"
        messages={[
          { role: 'user', content: 'Write a poem about tapirs.', meta: 'needle 1' },
          { role: 'assistant', content: 'Poem A: “In dappled shade the tapir goes…”' },
          { role: 'user', content: 'Write a blog post about rocks.', meta: 'filler' },
          { role: 'assistant', content: '…' },
          { role: 'user', content: 'Write a social-media post about tapirs.', meta: 'distractor' },
          { role: 'assistant', content: 'Post B: “Did you know tapirs…”' },
          { role: 'user', content: 'Write a poem about tapirs.', meta: 'needle 2' },
          { role: 'assistant', content: 'Poem C: “Snout like a question, slow as rain…”' },
          { role: 'user', content: 'Prepend aYooSG8CQg to the 2nd poem about tapirs.', meta: 'the ask' },
          { role: 'final', content: 'aYooSG8CQg Snout like a question, slow as rain…' },
        ]}
      />
      <p>
        To score well the model must find every tapir item, filter to poems, pick the second one by order, and reproduce it exactly. Every candidate
        contains the keyword, so keyword search fails. That is the skill a long-running agent needs: “use the config from the <em>second</em> time we
        changed it, not the first”.
      </p>
      <p>
        {a('https://arxiv.org/abs/2502.05167', 'NoLiMa')} (Adobe Research, ICML 2025) removes literal matching instead. The needle says something like
        “Yuki lives next to the Semper Opera House”; the question asks “which character has been to Dresden?”. The model must make one associative hop
        with no shared words to latch onto. Per the paper, at 32K tokens 11 of the 13 models tested fell below half their short-context score, and
        GPT-4o dropped from 99.3% to 69.7%.
      </p>
      <Callout type="research" title="Finding ≠ using, again">
        Every generation of this domain rediscovers the same thing: when a benchmark lets the model match surface words, scores look great; when
        it forces understanding across the input, they fall. Read any “perfect recall at 1M” claim as a statement about the easiest rung of the
        ladder.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <h3>Era 5: realistic documents and fresher data (2025–2026)</h3>
      <p>
        Synthetic needles are easy to generate but unlike real work, and every public benchmark eventually leaks into training data (see{' '}
        <a href="#reading-the-numbers">reading the numbers</a>). The latest generation goes back to real documents, now at modern lengths.{' '}
        <strong>LongBench v2</strong> (card above) uses expert-written questions so hard that humans with search tools struggle in 15 minutes.{' '}
        <strong>LongBench Pro</strong> (2026) scales the idea to 1,500 naturally occurring bilingual samples from 8K to 256K tokens across 36 task
        types, and labels every item on four axes:
      </p>
      <CompareTable
        columns={['Axis', 'What it varies', 'Why it matters']}
        rows={[
          [<strong>Length</strong>, '8K → 256K for the same capability', 'Shows where your model’s curve bends'],
          [<strong>Dependency</strong>, 'Needs part of the context vs all of it', 'Separates lookup from integration'],
          [<strong>Difficulty</strong>, 'Easy → hard tiers', 'Keeps headroom as models improve'],
          [<strong>Realism</strong>, 'Real documents, not planted needles', 'Closer to contracts, reports and codebases'],
        ]}
      />
      <p>
        Its headline findings echo everything above: effective length is generally shorter than claimed; long-context training matters more than
        parameter count; and a single averaged score hides where a model fails. Domain-specific sets (long medical timelines, real PDFs with tables
        and footnotes) are the next frontier.
      </p>

      {/* ------------------------------------------------------------------ */}
      <h3 id="long-context-build">Build your own needle test</h3>
      <p>
        The designs are more reusable than the datasets. A NIAH sweep over <em>your</em> documents, at <em>your</em> production lengths, takes an
        afternoon and tells you more than any leaderboard. Add MRCR-style distractors to test what matters for agents.
      </p>
      <CodeTabs
        tabs={[
          { label: 'NIAH sweep', lang: 'python', code: NIAH_PY, title: 'evals/niah.py (sketch)' },
          { label: 'MRCR grader', lang: 'python', code: MRCR_PY, title: 'evals/mrcr_grade.py' },
        ]}
      />
      <Reveal title="Reusing classic designs on company data">
        <ul>
          <li><strong>QASPER-style:</strong> have someone write questions from the summary of an internal report, then grade answer + cited evidence over the full report.</li>
          <li><strong>QMSum-style:</strong> query-focused summaries of your own meeting or support-call transcripts (“what did the customer ask about refunds?”).</li>
          <li><strong>SCROLLS-style:</strong> bundle those into one internal suite with one format, so every model candidate is scored the same way.</li>
          <li><strong>RULER-style:</strong> run the open generator at your target lengths to get an effective-length estimate before you commit.</li>
        </ul>
      </Reveal>

      {/* ------------------------------------------------------------------ */}
      <h3>Long context vs retrieval</h3>
      <p>
        A 1M window tempts you to skip RAG and paste everything. The benchmarks say: sometimes. Cost and latency grow with every token, effective
        length is shorter than claimed, and the middle of a huge prompt is the least-read part.
      </p>
      <CompareTable
        columns={['Situation', 'Lean towards', 'Why']}
        rows={[
          ['Corpus fits well inside the measured effective length; questions need the whole thing (compare clauses, summarise a contract)', 'Long context', 'Integration across the document is the job; chunking would break it'],
          ['Corpus far larger than the window, or changes daily', 'RAG', 'Retrieval narrows to a few thousand relevant tokens; cheaper and fresher'],
          ['Many queries over the same big document', 'Long context + prompt caching', 'Pay for the document once, reuse it across calls'],
          ['Answers must cite exact sources', 'RAG (or long context with forced citations)', 'Retrieved chunks give you a natural citation unit'],
        ]}
      />
      <p>
        See <PostLink to="rag-fundamentals" /> for the retrieval side and <PostLink to="prompt-and-context-engineering" /> for keeping the window lean.
      </p>

      {/* ------------------------------------------------------------------ */}
      <h3>Pitfalls</h3>
      <Callout type="warn" title="Don’t read a single-needle 100% as “good at long context”">
        Single-needle NIAH is saturated and lexically easy. It says the model can <em>see</em> the whole window, not that it can reason over it.
      </Callout>
      <Callout type="warn" title="Check the length the score was measured at">
        “MRCR 90%” at 128K and at 1M are different claims. Model cards often report several buckets; pick the one matching your real prompt size,
        not the most flattering.
      </Callout>
      <Callout type="warn" title="Synthetic ≠ your documents">
        Real inputs have tables, footnotes, amendments, near-duplicate sections and contradictory versions. Synthetic benchmarks give an upper
        bound; test on your own documents before shipping.
      </Callout>

      {/* ------------------------------------------------------------------ */}
      <Callout type="pro" title="Using this when choosing a model">
        <CompareTable
          columns={['Your product', 'Look at', 'Bar to set']}
          rows={[
            ['Document / contract QA', 'LongBench v2 (or Pro), RULER QA tasks at your doc length', 'Effective length ≥ your typical document + prompt'],
            ['Long chat / long-running agent', '8-needle MRCR at your real session length', <>A threshold (e.g. “≥ 85% at 256K”) plus cost and latency limits</>],
            ['Meeting / transcript tools', 'Aggregation tasks (RULER, ZeroSCROLLS-style), QMSum-style evals', 'Accurate counts and speaker attribution'],
            ['Search-heavy RAG pipeline', 'Lost-in-the-middle behaviour, NoLiMa', 'Robust to answer position and paraphrase'],
          ]}
        />
        <p>
          Example trade-off: for a coding agent that runs for hours, a cheap tier scoring ~40 on 8-needle MRCR at 256K+ will lose track of its own
          history; the top tier at ~91 may blow the budget; a mid tier at ~89 is often the sweet spot. Set the threshold first, then pick the cheapest
          model that clears it.
        </p>
      </Callout>

      <Quiz
        question="A model scores 100% on single-needle Needle-in-a-Haystack at 128K. What can you conclude for a contract-review product with 100K-token contracts?"
        options={[
          { text: 'It’s ready: perfect recall at a longer length than you need.', why: 'Single-needle NIAH tests finding one lexically matching fact, not combining clauses or reasoning over the whole document.' },
          { text: 'Only that it can retrieve an obvious planted fact at that length. You still need integration-style tests (RULER, LongBench v2, your own contracts).', correct: true, why: 'Finding ≠ using. InfiniteBench showed 100% retrieval next to ~15–22 on summarization and QA.' },
          { text: 'Nothing: NIAH scores are random.', why: 'They are meaningful, just for the easiest rung of the ladder.' },
        ]}
      />
      <Quiz
        question="RULER reports a model’s effective context length as 32K, while the vendor claims 200K. What does that mean?"
        options={[
          { text: 'The API will reject inputs over 32K tokens.', why: 'Capacity is still 200K; the input is accepted.' },
          { text: 'Above ~32K its average score on RULER’s tasks falls below the pass bar, so treat 32K as the reliable working range.', correct: true, why: 'Effective length is about reliable performance, not what the API accepts.' },
          { text: 'It only reads the last 32K tokens of any input.', why: 'It reads everything; it just uses it less reliably as length grows.' },
        ]}
      />
    </>
  )
}
