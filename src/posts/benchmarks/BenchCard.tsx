import type { ReactNode } from 'react'

export type Bench = {
  name: string
  emoji: string
  year: string
  tags: string[]
  task: ReactNode
  scoring: ReactNode
  why: ReactNode
  caveat: ReactNode
  top: ReactNode
  link: string
}

/** A compact "trading card" for one benchmark. Local to this chapter. */
export function BenchCard({ b }: { b: Bench }) {
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-soft">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper text-2xl">{b.emoji}</div>
        <div>
          <a href={b.link} target="_blank" rel="noreferrer" className="font-display text-lg font-semibold leading-tight text-ink hover:underline">
            {b.name}
          </a>
          <div className="text-xs text-muted">{b.year}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1">
        {b.tags.map((t) => (
          <span key={t} className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
            {t}
          </span>
        ))}
      </div>
      <dl className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink/85">
        <Row k="🎯 The job">{b.task}</Row>
        <Row k="✅ Scoring">{b.scoring}</Row>
        <Row k="💡 Why it matters">{b.why}</Row>
        <Row k="⚠️ Caveat">{b.caveat}</Row>
      </dl>
      <div className="mt-4 rounded-xl border border-line bg-paper px-3 py-2 text-[13px] leading-snug text-ink/80 [&_a]:text-accent [&_a]:underline">
        <span className="font-semibold text-ink">📈 Late-2026 snapshot: </span>
        {b.top}
      </div>
    </div>
  )
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">{k}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  )
}

export function BenchGrid({ items }: { items: Bench[] }) {
  return (
    <div className="not-prose my-8 grid gap-4 md:grid-cols-2">
      {items.map((b) => (
        <BenchCard key={b.name} b={b} />
      ))}
    </div>
  )
}
