import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronDown } from 'lucide-react'

/* -------------------------------------------------------------------------- */
/*  Callout                                                                   */
/* -------------------------------------------------------------------------- */

const CALLOUTS = {
  tip: { icon: '💡', title: 'Tip', cls: 'bg-yellow-soft border-yellow/40' },
  info: { icon: 'ℹ️', title: 'Good to know', cls: 'bg-blue-soft border-blue/30' },
  note: { icon: '📝', title: 'Note', cls: 'bg-card border-line-strong' },
  warn: { icon: '⚠️', title: 'Watch out', cls: 'bg-orange-soft border-orange/40' },
  danger: { icon: '🚨', title: 'Danger', cls: 'bg-red-soft border-red/40' },
  analogy: { icon: '🧸', title: 'Real-world analogy', cls: 'bg-pink-soft border-pink/40' },
  eli5: { icon: '🧒', title: "Explain like I'm 5", cls: 'bg-aqua-soft border-aqua/40' },
  pro: { icon: '🚀', title: 'Production tip', cls: 'bg-accent-soft border-accent/30' },
  research: { icon: '📚', title: 'From the research', cls: 'bg-green-soft border-green/30' },
} as const

export type CalloutType = keyof typeof CALLOUTS

/** Coloured box for tips / warnings / analogies / ELI5 explanations. */
export function Callout({ type = 'tip', title, children }: { type?: CalloutType; title?: ReactNode; children: ReactNode }) {
  const c = CALLOUTS[type]
  return (
    <aside className={`not-prose my-7 rounded-2xl border px-5 py-4 ${c.cls}`}>
      <div className="mb-1.5 flex items-center gap-2 font-semibold text-ink">
        <span className="text-lg">{c.icon}</span>
        <span>{title ?? c.title}</span>
      </div>
      <div className="prose-inner prose-tight text-[16px] leading-relaxed text-ink-soft">{children}</div>
    </aside>
  )
}

/* -------------------------------------------------------------------------- */
/*  Text helpers                                                              */
/* -------------------------------------------------------------------------- */

/** The big intro paragraph at the top of a post. */
export function Lead({ children }: { children: ReactNode }) {
  return <p className="!mt-2 !text-[1.3rem] !leading-[1.65] text-ink">{children}</p>
}

/**
 * A chapter section heading. `id` is used for the table of contents + deep links.
 * <Section id="the-loop" emoji="🔁">The agent loop</Section>
 */
export function Section({ id, emoji, children }: { id: string; emoji?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="group scroll-mt-24">
      {emoji && <span className="mr-3 inline-block">{emoji}</span>}
      {children}
      <a href={`#${id}`} className="ml-2 !no-underline opacity-0 transition group-hover:opacity-40" aria-label="Link to section" onClick={(e) => {
        e.preventDefault()
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
      }}>
        #
      </a>
    </h2>
  )
}

/** Hover-to-explain jargon. <Term tip="The amount of text the model can see at once">context window</Term> */
export function Term({ tip, children }: { tip: string; children: ReactNode }) {
  return (
    <span className="group relative cursor-help border-b-2 border-dotted border-accent/50 text-ink">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-64 -translate-x-1/2 rounded-xl bg-ink px-3.5 py-2.5 text-[13.5px] font-normal leading-snug text-paper opacity-0 shadow-lift transition group-hover:opacity-100">
        {tip}
      </span>
    </span>
  )
}

export function Badge({ children, color = 'accent' }: { children: ReactNode; color?: 'accent' | 'blue' | 'orange' | 'aqua' | 'yellow' | 'pink' | 'green' | 'red' }) {
  const map = {
    accent: 'bg-accent-soft text-accent',
    blue: 'bg-blue-soft text-blue',
    orange: 'bg-orange-soft text-orange',
    aqua: 'bg-aqua-soft text-aqua-ink',
    yellow: 'bg-yellow-soft text-yellow-ink',
    pink: 'bg-pink-soft text-pink-ink',
    green: 'bg-green-soft text-green',
    red: 'bg-red-soft text-red',
  }
  return <span className={`not-prose inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${map[color]}`}>{children}</span>
}

/* -------------------------------------------------------------------------- */
/*  Figure                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Card wrapper for any visual (iso scene, chart, interactive).
 * `wide` lets it break out of the text column a little on big screens (stays clear of the sidebar & TOC).
 */
export function Figure({ children, caption, wide, title, bare }: { children: ReactNode; caption?: ReactNode; wide?: boolean; title?: ReactNode; bare?: boolean }) {
  return (
    <figure className={`not-prose my-10 ${wide ? 'lg:-mx-8 2xl:-mx-16' : ''}`}>
      <div className={bare ? '' : 'rounded-3xl border border-line bg-card p-4 shadow-soft sm:p-6 paper-dots'}>
        {title && <div className="mb-3 text-center font-display text-lg font-semibold text-ink">{title}</div>}
        {children}
      </div>
      {caption && <figcaption className="mx-auto mt-3 max-w-2xl px-2 text-center text-sm leading-relaxed text-muted">{caption}</figcaption>}
    </figure>
  )
}

/* -------------------------------------------------------------------------- */
/*  Lists & cards                                                             */
/* -------------------------------------------------------------------------- */

export function KeyTakeaways({ items, title = 'Key takeaways' }: { items: ReactNode[]; title?: string }) {
  return (
    <div className="not-prose my-12 rounded-3xl border-2 border-dashed border-accent/40 bg-accent-soft/50 p-6 sm:p-7">
      <div className="mb-4 flex items-center gap-2 font-display text-xl font-semibold text-ink">
        <span>🎯</span> {title}
      </div>
      <ul className="space-y-3">
        {items.map((it, i) => (
          <li key={i} className="flex gap-3 text-[16px] leading-relaxed text-ink-soft">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-on-solid">{i + 1}</span>
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Numbered steps with a vertical timeline. Children should be <Step> elements. */
export function Steps({ children }: { children: ReactNode }) {
  return <ol className="not-prose relative my-8 ml-4 space-y-7 border-l-2 border-dashed border-line-strong pl-8 [counter-reset:step]">{children}</ol>
}

export function Step({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <li className="relative [counter-increment:step]">
      <span className="absolute -left-[49px] top-0 flex h-8 w-8 items-center justify-center rounded-full border-2 border-accent bg-card text-sm font-bold text-accent before:content-[counter(step)]" />
      <div className="font-semibold text-ink text-[17px]">{title}</div>
      {children && <div className="prose-inner prose-tight mt-1.5 text-[16px] leading-relaxed text-ink-soft">{children}</div>}
    </li>
  )
}

export function CardGrid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  const c = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }[cols]
  return <div className={`not-prose my-8 grid grid-cols-1 gap-4 ${c}`}>{children}</div>
}

export function InfoCard({ icon, title, children, color = 'accent' }: { icon?: ReactNode; title: ReactNode; children?: ReactNode; color?: 'accent' | 'blue' | 'orange' | 'aqua' | 'yellow' | 'pink' | 'green' | 'red' }) {
  const ring = {
    accent: 'hover:border-accent/50 [--c:var(--color-accent-soft)]',
    blue: 'hover:border-blue/50 [--c:var(--color-blue-soft)]',
    orange: 'hover:border-orange/50 [--c:var(--color-orange-soft)]',
    aqua: 'hover:border-aqua/50 [--c:var(--color-aqua-soft)]',
    yellow: 'hover:border-yellow/50 [--c:var(--color-yellow-soft)]',
    pink: 'hover:border-pink/50 [--c:var(--color-pink-soft)]',
    green: 'hover:border-green/50 [--c:var(--color-green-soft)]',
    red: 'hover:border-red/50 [--c:var(--color-red-soft)]',
  }[color]
  return (
    <motion.div whileHover={{ y: -3 }} className={`rounded-2xl border border-line bg-card p-5 shadow-soft transition-colors ${ring}`}>
      {icon && <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--c)] text-2xl">{icon}</div>}
      <div className="font-semibold text-ink">{title}</div>
      {children && <div className="prose-inner prose-tight mt-1.5 text-[15px] leading-relaxed text-muted">{children}</div>}
    </motion.div>
  )
}

/** Comparison table. Cells can be any ReactNode. `highlightCol` tints one column. */
export function CompareTable({ columns, rows, highlightCol, caption }: { columns: ReactNode[]; rows: ReactNode[][]; highlightCol?: number; caption?: ReactNode }) {
  return (
    <figure className="not-prose my-8">
      <div className="overflow-x-auto rounded-2xl border border-line bg-card shadow-soft">
        <table className="w-full border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-b border-line bg-paper">
              {columns.map((c, i) => (
                <th key={i} className={`whitespace-nowrap px-4 py-3 font-semibold text-ink ${i === highlightCol ? 'bg-accent-soft' : ''}`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-line last:border-0 hover:bg-paper/60">
                {r.map((cell, j) => (
                  <td key={j} className={`px-4 py-3 align-top leading-relaxed text-ink-soft ${j === 0 ? 'font-medium text-ink' : ''} ${j === highlightCol ? 'bg-accent-soft/50' : ''}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {caption && <figcaption className="mt-2.5 text-center text-sm text-muted">{caption}</figcaption>}
    </figure>
  )
}

/* -------------------------------------------------------------------------- */
/*  Quiz                                                                      */
/* -------------------------------------------------------------------------- */

export type QuizOption = { text: ReactNode; correct?: boolean; why?: ReactNode }

/** A playful single-choice check-your-understanding question. */
export function Quiz({ question, options }: { question: ReactNode; options: QuizOption[] }) {
  const [picked, setPicked] = useState<number | null>(null)
  const done = picked !== null
  const right = done && options[picked!].correct
  return (
    <div className="not-prose my-10 rounded-3xl border border-line bg-card p-6 shadow-soft">
      <div className="mb-1 text-xs font-bold uppercase tracking-widest text-accent">Quick check 🧩</div>
      <div className="mb-4 font-display text-xl font-semibold leading-snug text-ink">{question}</div>
      <div className="space-y-2.5">
        {options.map((o, i) => {
          const state = !done ? 'idle' : o.correct ? 'right' : i === picked ? 'wrong' : 'idle'
          return (
            <button
              key={i}
              disabled={done}
              onClick={() => setPicked(i)}
              className={`flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-[15.5px] transition ${
                state === 'right'
                  ? 'border-green/50 bg-green-soft'
                  : state === 'wrong'
                    ? 'border-red/40 bg-red-soft'
                    : done
                      ? 'border-line opacity-60'
                      : 'border-line hover:border-accent/50 hover:bg-accent-soft/40'
              }`}
            >
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong bg-paper text-xs font-bold text-muted">
                {state === 'right' ? '✓' : state === 'wrong' ? '✗' : String.fromCharCode(65 + i)}
              </span>
              <span className="text-ink-soft">{o.text}</span>
            </button>
          )
        })}
      </div>
      <AnimatePresence>
        {done && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl bg-paper p-4 text-[15px] leading-relaxed text-ink-soft">
            <span className="mr-1.5 font-semibold text-ink">{right ? '🎉 Nailed it!' : '🤔 Not quite.'}</span>
            {options[picked!].why ?? options.find((o) => o.correct)?.why}
            <button onClick={() => setPicked(null)} className="ml-2 text-sm font-medium text-accent hover:underline">
              Try again
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Reveal + Tabs                                                             */
/* -------------------------------------------------------------------------- */

/** Collapsible "go deeper" section. */
export function Reveal({ title, children, defaultOpen = false }: { title: ReactNode; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="not-prose my-6 overflow-hidden rounded-2xl border border-line bg-card">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center gap-3 px-5 py-4 text-left font-semibold text-ink hover:bg-paper">
        <span className="text-lg">🔍</span>
        <span className="flex-1">{title}</span>
        <ChevronDown className={`transition ${open ? 'rotate-180' : ''}`} size={18} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }}>
            <div className="prose-inner prose-tight border-t border-line px-5 py-4 text-[16px] leading-relaxed text-ink-soft">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Generic tabs. <Tabs tabs={[{ label: 'Python', content: <...> }]} /> */
export function Tabs({ tabs }: { tabs: { label: ReactNode; content: ReactNode }[] }) {
  const [i, setI] = useState(0)
  return (
    <div className="not-prose my-8">
      <div className="mb-4 inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-card p-1">
        {tabs.map((t, j) => (
          <button
            key={j}
            onClick={() => setI(j)}
            className={`rounded-xl px-4 py-1.5 text-sm font-medium transition ${j === i ? 'bg-ink text-paper shadow' : 'text-muted hover:text-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="prose-inner text-[17px] leading-[1.8] text-ink-soft">
        {tabs[i].content}
      </motion.div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Stat row                                                                  */
/* -------------------------------------------------------------------------- */

/** A row of big headline numbers. */
export function StatRow({ stats }: { stats: { value: ReactNode; label: ReactNode; hint?: ReactNode }[] }) {
  return (
    <div className="not-prose my-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s, i) => (
        <div key={i} className="rounded-2xl border border-line bg-card p-4 shadow-soft">
          <div className="font-display text-3xl font-semibold text-ink">{s.value}</div>
          <div className="mt-1 text-sm font-medium text-ink-soft">{s.label}</div>
          {s.hint && <div className="mt-0.5 text-xs text-muted">{s.hint}</div>}
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  BestPractices — production-readiness checklist                            */
/* -------------------------------------------------------------------------- */

export type Practice = {
  /** Short imperative rule, e.g. "Lazy-load tool definitions" */
  title: ReactNode
  /** Why + how, 1–3 sentences. May contain <code>, <a>, <PostLink>. */
  detail?: ReactNode
  /** do = recommended, avoid = anti-pattern, must = non-negotiable for production */
  level?: 'must' | 'do' | 'avoid'
}

export type PracticeGroup = { label: string; icon?: string; items: Practice[] }

const PRACTICE_STYLE = {
  must: { mark: '★', cls: 'bg-red text-on-solid', tag: 'Must' },
  do: { mark: '✓', cls: 'bg-green text-on-solid', tag: 'Do' },
  avoid: { mark: '✕', cls: 'bg-orange text-on-solid', tag: 'Avoid' },
} as const

/**
 * Production best-practices checklist, grouped. Put one near the end of every chapter.
 * <BestPractices groups={[{ label: 'Design', icon: '📐', items: [{ level: 'must', title: '…', detail: '…' }] }]} />
 */
export function BestPractices({ groups, title = 'Production best practices' }: { groups: PracticeGroup[]; title?: string }) {
  return (
    <div className="not-prose my-12 rounded-3xl border-2 border-green/40 bg-green-soft/40 p-6 sm:p-7">
      <div className="mb-1 flex items-center gap-2 font-display text-xl font-semibold text-ink">
        <span>✅</span> {title}
      </div>
      <div className="mb-5 flex flex-wrap gap-3 text-xs text-ink-soft">
        {(['must', 'do', 'avoid'] as const).map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${PRACTICE_STYLE[k].cls}`}>{PRACTICE_STYLE[k].mark}</span>
            {PRACTICE_STYLE[k].tag}
          </span>
        ))}
      </div>
      <div className="space-y-6">
        {groups.map((g, gi) => (
          <div key={gi}>
            <div className="mb-2.5 flex items-center gap-2 text-[13px] font-bold uppercase tracking-wide text-ink-soft">
              {g.icon && <span className="text-base">{g.icon}</span>}
              {g.label}
            </div>
            <ul className="space-y-3">
              {g.items.map((it, i) => {
                const s = PRACTICE_STYLE[it.level ?? 'do']
                return (
                  <li key={i} className="flex gap-3 rounded-xl bg-card/70 px-3.5 py-3 text-[15.5px] leading-relaxed">
                    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.cls}`}>{s.mark}</span>
                    <span>
                      <span className="font-semibold text-ink">{it.title}</span>
                      {it.detail && <span className="prose-inner prose-tight block text-ink-soft [&_code]:rounded [&_code]:bg-paper [&_code]:px-1 [&_code]:text-[0.88em]">{it.detail}</span>}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
