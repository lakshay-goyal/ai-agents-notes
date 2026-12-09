import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Search, X } from 'lucide-react'
import { PostLink } from '@/kit'
import { CATS, TERMS, type Cat } from './terms'

const CHIP: Record<string, { on: string; off: string; dot: string }> = {
  aqua: { on: 'bg-aqua text-on-solid border-aqua', off: 'bg-aqua-soft text-ink-soft border-transparent', dot: 'bg-aqua' },
  violet: { on: 'bg-accent text-on-solid border-accent', off: 'bg-accent-soft text-ink-soft border-transparent', dot: 'bg-accent' },
  blue: { on: 'bg-blue text-on-solid border-blue', off: 'bg-blue-soft text-ink-soft border-transparent', dot: 'bg-blue' },
  yellow: { on: 'bg-yellow text-on-solid border-yellow', off: 'bg-yellow-soft text-ink-soft border-transparent', dot: 'bg-yellow' },
  pink: { on: 'bg-pink text-on-solid border-pink', off: 'bg-pink-soft text-ink-soft border-transparent', dot: 'bg-pink' },
  red: { on: 'bg-red text-on-solid border-red', off: 'bg-red-soft text-ink-soft border-transparent', dot: 'bg-red' },
  orange: { on: 'bg-orange text-on-solid border-orange', off: 'bg-orange-soft text-ink-soft border-transparent', dot: 'bg-orange' },
  green: { on: 'bg-green text-on-solid border-green', off: 'bg-green-soft text-ink-soft border-transparent', dot: 'bg-green' },
}
const catColor = (c: Cat) => CATS.find((x) => x.id === c)!.color
const catEmoji = (c: Cat) => CATS.find((x) => x.id === c)!.emoji

/** first letter used for grouping ("τ-bench" → T, "pass@k" → P) */
function letterOf(term: string): string {
  const t = term.replace(/^τ/, 'T').toUpperCase()
  const ch = t[0]
  return /[A-Z]/.test(ch) ? ch : '#'
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

/** Highlights the query inside a string. */
function Hi({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded bg-yellow-soft px-0.5 text-ink">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}

export function GlossaryExplorer() {
  const [q, setQ] = useState('')
  const [cats, setCats] = useState<Cat[]>([])

  const sorted = useMemo(() => [...TERMS].sort((a, b) => a.term.replace(/^τ/, 't').localeCompare(b.term.replace(/^τ/, 't'), 'en', { sensitivity: 'base' })), [])

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return sorted.filter((t) => {
      if (cats.length && !cats.includes(t.cat)) return false
      if (!needle) return true
      return t.term.toLowerCase().includes(needle) || (t.aka ?? '').toLowerCase().includes(needle) || t.def.toLowerCase().includes(needle)
    })
  }, [q, cats, sorted])

  const groups = useMemo(() => {
    const m = new Map<string, typeof filtered>()
    for (const t of filtered) {
      const L = letterOf(t.term)
      if (!m.has(L)) m.set(L, [])
      m.get(L)!.push(t)
    }
    return m
  }, [filtered])

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const t of TERMS) c[t.cat] = (c[t.cat] ?? 0) + 1
    return c
  }, [])

  const toggle = (c: Cat) => setCats((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]))
  const jump = (L: string) => document.getElementById(`gl-${L}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <div className="not-prose my-10">
      {/* ── controls (sticky) */}
      <div className="sticky top-[64px] z-20 -mx-2 rounded-2xl border border-line bg-paper/95 px-3 py-3 shadow-soft backdrop-blur-md sm:-mx-4 sm:px-4">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${TERMS.length} terms… (try "memory", "MCP", "eval")`}
            aria-label="Search the glossary"
            className="w-full rounded-xl border border-line bg-card py-2.5 pr-10 pl-10 text-[15px] text-ink shadow-sm outline-none placeholder:text-muted focus:border-accent/60 focus:ring-2 focus:ring-accent/20"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="Clear search" className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-muted hover:bg-line/60 hover:text-ink">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <button
            onClick={() => setCats([])}
            className={`rounded-full border px-3 py-1 text-[13px] font-medium transition ${cats.length === 0 ? 'border-ink bg-ink text-paper' : 'border-line bg-card text-ink-soft hover:border-line-strong'}`}
          >
            All · {TERMS.length}
          </button>
          {CATS.map((c) => {
            const on = cats.includes(c.id)
            const s = CHIP[c.color]
            return (
              <button key={c.id} onClick={() => toggle(c.id)} className={`rounded-full border px-3 py-1 text-[13px] font-medium transition hover:brightness-95 ${on ? s.on : s.off}`}>
                {c.emoji} {c.id} <span className="opacity-70">{counts[c.id] ?? 0}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-0.5">
          {ALPHABET.map((L) => {
            const has = groups.has(L)
            return (
              <button
                key={L}
                disabled={!has}
                onClick={() => jump(L)}
                className={`h-7 w-[25px] rounded-md text-[12.5px] font-semibold transition ${has ? 'text-ink hover:bg-accent hover:text-on-solid' : 'cursor-default text-line-strong'}`}
              >
                {L}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-3 px-1 text-sm text-muted">
        Showing <strong className="text-ink">{filtered.length}</strong> of {TERMS.length} terms
        {cats.length > 0 && <> in {cats.join(' + ')}</>}
        {q && <> matching “{q}”</>}
      </div>

      {/* ── entries */}
      {filtered.length === 0 && (
        <div className="mt-8 rounded-2xl border border-dashed border-line-strong bg-card p-10 text-center">
          <div className="text-4xl">🔍</div>
          <div className="mt-2 font-semibold text-ink">No terms match.</div>
          <button onClick={() => { setQ(''); setCats([]) }} className="mt-3 text-sm text-accent underline">
            Reset filters
          </button>
        </div>
      )}

      {[...groups.entries()].map(([L, items]) => (
        <section key={L} id={`gl-${L}`} className="mt-8 scroll-mt-[290px]">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink font-display text-xl font-semibold text-paper">{L}</div>
            <div className="h-px flex-1 bg-line" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <AnimatePresence initial={false}>
              {items.map((t) => {
                const s = CHIP[catColor(t.cat)]
                return (
                  <motion.div
                    key={t.term}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="flex flex-col rounded-2xl border border-line bg-card p-4 shadow-soft"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold leading-snug text-ink">
                          <Hi text={t.term} q={q.trim()} />
                        </div>
                        {t.aka && (
                          <div className="text-[12.5px] text-muted">
                            <Hi text={t.aka} q={q.trim()} />
                          </div>
                        )}
                      </div>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${s.off}`}>
                        {catEmoji(t.cat)} {t.cat}
                      </span>
                    </div>
                    <p className="mt-2 flex-1 text-[14.5px] leading-relaxed text-ink-soft">{t.def}</p>
                    {t.link && (
                      <div className="mt-2.5 text-[13px]">
                        <span className="text-muted">Covered in </span>
                        <PostLink to={t.link} />
                      </div>
                    )}
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </section>
      ))}
    </div>
  )
}
