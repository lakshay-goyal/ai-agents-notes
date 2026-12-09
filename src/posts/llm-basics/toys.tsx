import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { SERIES, axisProps, gridProps, tooltipProps } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  Shared card shell                                                          */
/* -------------------------------------------------------------------------- */

function ToyCard({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-3">
        <div className="font-display text-lg font-semibold text-ink">{title}</div>
        {subtitle && <div className="mt-0.5 text-sm text-muted">{subtitle}</div>}
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
      {footer && <div className="border-t border-line bg-paper/70 px-6 py-3 text-xs text-muted">{footer}</div>}
    </div>
  )
}

function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
        active ? 'border-accent bg-accent text-on-solid' : 'border-line bg-paper text-ink-soft hover:border-accent hover:text-accent'
      }`}
    >
      {children}
    </button>
  )
}

/* -------------------------------------------------------------------------- */
/*  1. Token splitter — an *approximate* BPE-style tokeniser for teaching     */
/* -------------------------------------------------------------------------- */

const COMMON = new Set(
  'the be to of and a in that have it for not on with he as you do at this but his by from they we say her she or an will my one all would there their what so up out if about who get which go me when make can like time no just him know take people into year your good some could them see other than then now look only come its over think also back after use two how our work first well way even new want because any these give day most us is are was were has had been am i hello world model token tokens agent agents claude python print def return import language large text word words cat sat mat dog important understanding language models assistant friendly travel vegetarian should jacket comfy shoes walking grilled vegetables capital france paris weather between through example different because'.split(
    ' ',
  ),
)
const SUFFIXES = ['ization', 'ation', 'tion', 'sion', 'ment', 'ness', 'able', 'ible', 'ing', 'ize', 'ise', 'ous', 'ive', 'est', 'ful', 'less', 'ly', 'ed', 'er', 's']
const PREFIXES = ['under', 'over', 'inter', 'trans', 'anti', 'non', 'pre', 'un', 're', 'dis']

function splitWord(word: string): string[] {
  // word may start with a single leading space (GPT/Claude-style tokens often "own" the space before them)
  const lead = word.startsWith(' ') ? ' ' : ''
  const core = lead ? word.slice(1) : word
  const lower = core.toLowerCase()
  // Non-Latin scripts: tokenisers trained mostly on English text break these into many small pieces.
  if (/[^\u0000-ɏ]/.test(core)) {
    const out: string[] = []
    const chars = Array.from(core)
    for (let i = 0; i < chars.length; i += 1) out.push((i === 0 ? lead : '') + chars[i])
    return out
  }
  if (core.length <= 6 || COMMON.has(lower)) return [word]
  let rest = core
  const pieces: string[] = []
  const tails: string[] = []
  // peel off up to two suffixes ("surprisingly" -> "surpris" + "ing" + "ly")
  for (let round = 0; round < 2; round++) {
    const l = rest.toLowerCase()
    const s = SUFFIXES.find((x) => l.endsWith(x) && l.length - x.length >= 4)
    if (!s) break
    tails.unshift(rest.slice(rest.length - s.length))
    rest = rest.slice(0, rest.length - s.length)
  }
  let head = ''
  for (const p of PREFIXES) {
    if (rest.toLowerCase().startsWith(p) && rest.length - p.length >= 3) {
      head = rest.slice(0, p.length)
      rest = rest.slice(p.length)
      break
    }
  }
  if (head) pieces.push(head)
  if (rest.length <= 7) pieces.push(rest)
  else {
    // split what's left into balanced chunks of ~4-5 characters
    const n = Math.ceil(rest.length / 5)
    const size = Math.ceil(rest.length / n)
    for (let i = 0; i < rest.length; i += size) pieces.push(rest.slice(i, i + size))
  }
  pieces.push(...tails)
  pieces[0] = lead + pieces[0]
  return pieces
}

export function approxTokenize(text: string): string[] {
  const re = /'(?:s|t|re|ve|m|ll|d)|\s?\p{L}+|\s?\p{N}{1,3}|\s?[^\s\p{L}\p{N}]+|\s+/gu
  const out: string[] = []
  for (const m of text.matchAll(re)) {
    const t = m[0]
    if (/^\s?\p{L}+$/u.test(t)) out.push(...splitWord(t))
    else out.push(t)
  }
  return out
}

function fakeId(tok: string) {
  let h = 2166136261
  for (let i = 0; i < tok.length; i++) h = Math.imul(h ^ tok.charCodeAt(i), 16777619)
  return Math.abs(h) % 200000
}

const TOKEN_BG = ['var(--color-accent-soft)', 'var(--color-blue-soft)', 'var(--color-orange-soft)', 'var(--color-aqua-soft)', 'var(--color-yellow-soft)', 'var(--color-pink-soft)']
const TOKEN_BORDER = [
  'color-mix(in oklab, var(--color-accent) 45%, transparent)',
  'color-mix(in oklab, var(--color-blue) 45%, transparent)',
  'color-mix(in oklab, var(--color-orange) 45%, transparent)',
  'color-mix(in oklab, var(--color-aqua) 45%, transparent)',
  'color-mix(in oklab, var(--color-yellow) 45%, transparent)',
  'color-mix(in oklab, var(--color-pink) 45%, transparent)',
]

const PRESETS: { label: string; text: string }[] = [
  { label: '🇬🇧 English', text: 'Tokenization is surprisingly important for understanding how language models think.' },
  { label: '🍓 strawberry', text: 'How many r letters are in the word strawberry?' },
  { label: '🔢 numbers', text: 'Order #1234567 shipped on 2026-12-08 for $1,299.99' },
  { label: '🐍 code', text: 'def greet(name):\n    return f"Hello, {name}!"' },
  { label: '🇮🇳 Hindi', text: 'नमस्ते, आप कैसे हैं?' },
  { label: '🇯🇵 Japanese', text: '今日はいい天気ですね。' },
]

export function TokenSplitter() {
  const [text, setText] = useState(PRESETS[0].text)
  const [showIds, setShowIds] = useState(false)
  const toks = useMemo(() => approxTokenize(text), [text])
  const words = text.trim() ? text.trim().split(/\s+/).length : 0
  const chars = text.length
  return (
    <ToyCard
      title="🔪 Token splitter (try it!)"
      subtitle="Type anything. Each coloured chip is one (approximate) token."
      footer={
        <>
          Illustrative only: this toy mimics how real BPE tokenisers behave (common words = 1 token, rare words split into pieces,
          non-English text splits into many small pieces). Real token counts differ per model — use your provider’s token-counting endpoint for exact numbers.
        </>
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <Chip key={p.label} active={text === p.text} onClick={() => setText(p.text)}>
            {p.label}
          </Chip>
        ))}
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        className="w-full resize-y rounded-2xl border border-line bg-paper px-4 py-3 font-mono text-sm text-ink outline-none focus:border-accent"
        aria-label="Text to tokenise"
      />
      <div className="mt-4 flex min-h-[64px] flex-wrap gap-y-2 rounded-2xl border border-dashed border-line-strong bg-paper/60 p-3">
        {toks.map((t, i) => {
          const c = i % TOKEN_BG.length
          const shown = t.replace(/ /g, '·').replace(/\n/g, '↵')
          return (
            <span
              key={i}
              title={`token #${i + 1} · id ${fakeId(t)}`}
              className="mr-[3px] inline-flex flex-col items-center rounded-md border px-1.5 py-0.5 font-mono text-[13px] leading-5 text-ink"
              style={{ background: TOKEN_BG[c], borderColor: TOKEN_BORDER[c] }}
            >
              <span className="whitespace-pre">{shown}</span>
              {showIds && <span className="text-[10px] leading-3 text-muted">{fakeId(t)}</span>}
            </span>
          )
        })}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { v: toks.length, l: 'tokens' },
          { v: chars, l: 'characters' },
          { v: words, l: 'words' },
          { v: toks.length ? (chars / toks.length).toFixed(1) : '–', l: 'chars / token' },
        ].map((s) => (
          <div key={s.l} className="rounded-2xl border border-line bg-paper px-4 py-3 text-center">
            <div className="font-display text-2xl font-semibold text-ink">{s.v}</div>
            <div className="text-xs text-muted">{s.l}</div>
          </div>
        ))}
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm text-muted">
        <input type="checkbox" checked={showIds} onChange={(e) => setShowIds(e.target.checked)} className="accent-[#6a4ce2]" />
        Show token IDs (what the model actually “sees” — just numbers)
      </label>
    </ToyCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Temperature & top-p toy                                                 */
/* -------------------------------------------------------------------------- */

const CANDIDATES = [
  { word: 'mat', logit: 3.2 },
  { word: 'floor', logit: 2.6 },
  { word: 'sofa', logit: 2.2 },
  { word: 'windowsill', logit: 1.7 },
  { word: 'roof', logit: 1.2 },
  { word: 'keyboard', logit: 0.9 },
  { word: 'moon', logit: -0.4 },
  { word: 'spaghetti', logit: -1.4 },
]

function softmax(logits: number[], T: number) {
  if (T <= 0.001) {
    const m = Math.max(...logits)
    return logits.map((l) => (l === m ? 1 : 0))
  }
  const m = Math.max(...logits)
  const ex = logits.map((l) => Math.exp((l - m) / T))
  const s = ex.reduce((a, b) => a + b, 0)
  return ex.map((e) => e / s)
}

export function TemperatureToy() {
  const [T, setT] = useState(1)
  const [topP, setTopP] = useState(1)
  const [samples, setSamples] = useState<string[]>([])

  const probs = softmax(
    CANDIDATES.map((c) => c.logit),
    T,
  )
  // nucleus (top-p): keep the smallest set of top words whose probability adds up to >= topP
  const order = probs.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p)
  const keep = new Set<number>()
  let acc = 0
  for (const o of order) {
    keep.add(o.i)
    acc += o.p
    if (acc >= topP - 1e-9) break
  }
  const kept = probs.map((p, i) => (keep.has(i) ? p : 0))
  const keptSum = kept.reduce((a, b) => a + b, 0)
  const finalP = kept.map((p) => p / keptSum)
  const data = CANDIDATES.map((c, i) => ({ word: c.word, p: +(finalP[i] * 100).toFixed(1), kept: keep.has(i) }))

  const sample = () => {
    const out: string[] = []
    for (let k = 0; k < 12; k++) {
      let r = Math.random()
      let pick = 0
      for (let i = 0; i < finalP.length; i++) {
        r -= finalP[i]
        if (r <= 0) {
          pick = i
          break
        }
      }
      out.push(CANDIDATES[pick].word)
    }
    setSamples(out)
  }

  const mood = T < 0.05 ? 'greedy — always the top word' : T < 0.6 ? 'focused & predictable' : T < 1.2 ? 'balanced (the default is 1.0)' : 'creative… then chaotic'

  return (
    <ToyCard
      title="🎲 Temperature playground"
      subtitle={'Prompt: “The cat sat on the ___”. Drag the sliders and watch the next-word probabilities reshape.'}
      footer="Illustrative numbers. The model outputs a score (logit) per token; probabilities = softmax(logit ÷ temperature). Top-p then keeps only the most likely words whose probabilities add up to p."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-ink">Temperature</span>
            <span className="font-mono text-accent">{T.toFixed(2)}</span>
          </div>
          <input type="range" min={0} max={2} step={0.05} value={T} onChange={(e) => setT(+e.target.value)} className="mt-2 w-full accent-[#6a4ce2]" />
          <div className="text-xs text-muted">{mood}</div>
        </label>
        <label className="block">
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-ink">Top-p (nucleus)</span>
            <span className="font-mono text-accent">{topP.toFixed(2)}</span>
          </div>
          <input type="range" min={0.1} max={1} step={0.05} value={topP} onChange={(e) => setTopP(+e.target.value)} className="mt-2 w-full accent-[#6a4ce2]" />
          <div className="text-xs text-muted">{topP >= 0.999 ? 'off — every word is allowed' : `only the top ${keep.size} word${keep.size > 1 ? 's' : ''} survive`}</div>
        </label>
      </div>
      <div className="mt-4">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="word" {...axisProps} interval={0} fontSize={11} />
            <YAxis {...axisProps} unit="%" domain={[0, 100]} />
            <Tooltip {...tooltipProps} formatter={(v) => [`${v}%`, 'probability']} />
            <Bar dataKey="p" radius={[4, 4, 0, 0]} isAnimationActive animationDuration={300}>
              {data.map((d) => (
                <Cell key={d.word} fill={d.kept ? SERIES[0] : '#d9d1c3'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={sample} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper hover:bg-accent">
          Sample 12 times 🎰
        </button>
        <div className="flex flex-wrap gap-1.5">
          {samples.map((s, i) => (
            <span key={i} className="rounded-md border border-line bg-paper px-2 py-0.5 font-mono text-xs text-ink">
              {s}
            </span>
          ))}
          {!samples.length && <span className="text-sm text-muted">← see which words actually get picked</span>}
        </div>
      </div>
    </ToyCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Context window toy                                                      */
/* -------------------------------------------------------------------------- */

const CONVO = [
  { role: 'system', text: 'You are a friendly travel assistant.' },
  { role: 'user', text: 'Hi! My name is Priya and I am vegetarian.' },
  { role: 'assistant', text: 'Nice to meet you Priya! Where are you headed?' },
  { role: 'user', text: 'Lisbon in March. What should I pack?' },
  { role: 'assistant', text: 'Layers, a light rain jacket and comfy walking shoes.' },
  { role: 'user', text: 'Any food tips for the trip?' },
  { role: 'assistant', text: 'Try the pastel de nata and the grilled vegetables.' },
  { role: 'user', text: 'By the way, what is my name and diet?' },
]
const ROLE_COLOR: Record<string, string> = { system: '#6b6878', user: '#f47230', assistant: '#6a4ce2' }

export function ContextWindowToy() {
  const [win, setWin] = useState(40)
  const [turns, setTurns] = useState(CONVO.length)
  const all = useMemo(() => {
    const out: { tok: string; role: string; msg: number }[] = []
    CONVO.slice(0, turns).forEach((m, mi) => {
      approxTokenize(m.text).forEach((t) => out.push({ tok: t, role: m.role, msg: mi }))
    })
    return out
  }, [turns])
  const start = Math.max(0, all.length - win)
  const lost = all.slice(0, start)
  const lostName = lost.some((t) => /Priya|vegetarian/.test(t.tok))
  return (
    <ToyCard
      title="🪟 The context window (a sliding view)"
      subtitle="The model can only see the tokens inside the window. Shrink it and watch early facts fall out."
      footer="Real APIs don’t silently slide — they reject requests that are too big. Chat apps & agent harnesses decide what to drop, summarise (“compaction”) or store elsewhere."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-ink">Window size</span>
            <span className="font-mono text-accent">{win} tokens</span>
          </div>
          <input type="range" min={12} max={110} step={1} value={win} onChange={(e) => setWin(+e.target.value)} className="mt-2 w-full accent-[#6a4ce2]" />
        </label>
        <label className="block">
          <div className="flex justify-between text-sm">
            <span className="font-semibold text-ink">Conversation length</span>
            <span className="font-mono text-accent">{turns} messages</span>
          </div>
          <input type="range" min={2} max={CONVO.length} step={1} value={turns} onChange={(e) => setTurns(+e.target.value)} className="mt-2 w-full accent-[#6a4ce2]" />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap gap-y-1.5 rounded-2xl border border-line bg-paper/60 p-3">
        {all.map((t, i) => {
          const inside = i >= start
          return (
            <span
              key={i}
              className={`mr-[2px] rounded px-1 py-0.5 font-mono text-[12px] leading-5 transition-all duration-300 ${inside ? 'text-ink' : 'text-muted line-through opacity-40'}`}
              style={{
                background: inside ? `${ROLE_COLOR[t.role]}1f` : 'transparent',
                boxShadow: inside ? `inset 0 -2px 0 ${ROLE_COLOR[t.role]}` : undefined,
              }}
            >
              <span className="whitespace-pre">{t.tok}</span>
            </span>
          )
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-muted">
        {Object.entries(ROLE_COLOR).map(([r, c]) => (
          <span key={r} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} /> {r}
          </span>
        ))}
        <span className="ml-auto font-mono">
          {all.length - start} / {all.length} tokens visible
        </span>
      </div>
      <div className={`mt-3 rounded-2xl px-4 py-3 text-sm ${lostName ? 'bg-red-soft text-red' : 'bg-green-soft text-green'}`}>
        {lostName
          ? '🫥 “Priya” / “vegetarian” fell out of the window — the model literally cannot see them any more, so it can’t answer the last question.'
          : '✅ Every important fact is still inside the window, so the model can answer “what is my name and diet?”.'}
      </div>
    </ToyCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Next-token generation strip (used inside a FlowPlayer)                 */
/* -------------------------------------------------------------------------- */

const GEN_STEPS: { so: string[]; cands: [string, number][] }[] = [
  { so: ['The', ' capital', ' of', ' France', ' is'], cands: [[' Paris', 92], [' a', 4], [' located', 2]] },
  { so: ['The', ' capital', ' of', ' France', ' is', ' Paris'], cands: [['.', 71], [',', 22], [' and', 4]] },
  { so: ['The', ' capital', ' of', ' France', ' is', ' Paris', '.'], cands: [[' It', 48], ['<end>', 37], [' Paris', 9]] },
  { so: ['The', ' capital', ' of', ' France', ' is', ' Paris', '.', ' It'], cands: [[' is', 81], [' has', 11], [' sits', 5]] },
]

export function GenerationStrip({ step }: { step: number }) {
  const s = GEN_STEPS[Math.min(step, GEN_STEPS.length - 1)]
  return (
    <div className="mx-auto max-w-2xl py-4">
      <div className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Text so far (the input)</div>
      <div className="flex flex-wrap gap-1">
        {s.so.map((t, i) => (
          <span
            key={i}
            className={`rounded-md border px-1.5 py-0.5 font-mono text-sm whitespace-pre ${i === s.so.length - 1 && step > 0 ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-paper text-ink'}`}
          >
            {t.replace(/ /g, '·')}
          </span>
        ))}
        <span className="animate-pulse rounded-md border border-dashed border-accent px-2 py-0.5 font-mono text-sm text-accent">?</span>
      </div>
      <div className="mt-5 mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Model’s guesses for the next token</div>
      <div className="space-y-2">
        {s.cands.map(([w, p], i) => (
          <div key={w} className="flex items-center gap-3">
            <span className="w-24 shrink-0 text-right font-mono text-sm whitespace-pre text-ink">{w.replace(/ /g, '·')}</span>
            <div className="h-5 flex-1 overflow-hidden rounded-full bg-paper">
              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${p}%`, background: i === 0 ? SERIES[0] : '#c9c1b3' }} />
            </div>
            <span className="w-12 font-mono text-xs text-muted">{p}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Cost calculator                                                         */
/* -------------------------------------------------------------------------- */

export const PRICES: { model: string; vendor: string; input: number; output: number }[] = [
  { model: 'Claude Haiku 5.5', vendor: 'Anthropic', input: 0.1, output: 0.5 },
  { model: 'Claude Sonnet 5.5', vendor: 'Anthropic', input: 2, output: 10 },
  { model: 'Claude Opus 5.5', vendor: 'Anthropic', input: 4, output: 20 },
  { model: 'Claude Fable 5.2', vendor: 'Anthropic', input: 8, output: 40 },
  { model: 'GPT-6 Luna', vendor: 'OpenAI', input: 0.1, output: 0.5 },
  { model: 'GPT-6.2 Sol', vendor: 'OpenAI', input: 2, output: 10 },
  { model: 'GPT-6.2 Astra', vendor: 'OpenAI', input: 8, output: 40 },
  { model: 'Gemini 3.8 Flash', vendor: 'Google', input: 0.75, output: 3.75 },
  { model: 'Gemini 4 Carbon', vendor: 'Google', input: 4, output: 20 },
]

export function CostCalculator() {
  const [m, setM] = useState(1)
  const [inTok, setIn] = useState(20000)
  const [outTok, setOut] = useState(1500)
  const [calls, setCalls] = useState(1000)
  const p = PRICES[m]
  const perCall = (inTok * p.input + outTok * p.output) / 1e6
  const fmt = (v: number) => (v < 0.01 ? `$${v.toFixed(4)}` : v < 1 ? `$${v.toFixed(3)}` : `$${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`)
  return (
    <ToyCard
      title="🧮 What will this cost me?"
      subtitle="Pick a model and a workload. Cost = input tokens × input price + output tokens × output price."
      footer="List prices per million tokens, standard tier, no caching/batch discounts (see sources below). Prices change often — always check the official pricing page."
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {PRICES.map((x, i) => (
          <Chip key={x.model} active={i === m} onClick={() => setM(i)}>
            {x.model}
          </Chip>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { l: 'Input tokens / call', v: inTok, set: setIn, min: 500, max: 200000, step: 500 },
          { l: 'Output tokens / call', v: outTok, set: setOut, min: 50, max: 20000, step: 50 },
          { l: 'Calls', v: calls, set: setCalls, min: 1, max: 100000, step: 1 },
        ].map((f) => (
          <label key={f.l} className="block">
            <div className="flex justify-between text-sm">
              <span className="font-semibold text-ink">{f.l}</span>
              <span className="font-mono text-accent">{f.v.toLocaleString()}</span>
            </div>
            <input type="range" min={f.min} max={f.max} step={f.step} value={f.v} onChange={(e) => f.set(+e.target.value)} className="mt-2 w-full accent-[#6a4ce2]" />
          </label>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { v: `$${p.input} / $${p.output}`, l: 'in / out per 1M' },
          { v: fmt((inTok * p.input) / 1e6), l: 'input cost / call' },
          { v: fmt((outTok * p.output) / 1e6), l: 'output cost / call' },
          { v: fmt(perCall * calls), l: `total for ${calls.toLocaleString()} calls` },
        ].map((s) => (
          <div key={s.l} className="rounded-2xl border border-line bg-paper px-3 py-3 text-center">
            <div className="font-display text-xl font-semibold text-ink">{s.v}</div>
            <div className="text-xs text-muted">{s.l}</div>
          </div>
        ))}
      </div>
    </ToyCard>
  )
}
