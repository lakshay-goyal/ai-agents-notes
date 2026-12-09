import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'

const COLORS = {
  violet: ['var(--color-accent-soft)', 'var(--color-accent)'],
  blue: ['var(--color-blue-soft)', 'var(--color-blue)'],
  orange: ['var(--color-orange-soft)', 'var(--color-orange)'],
  aqua: ['var(--color-aqua-soft)', 'var(--color-aqua)'],
  yellow: ['var(--color-yellow-soft)', 'var(--color-yellow)'],
  pink: ['var(--color-pink-soft)', 'var(--color-pink)'],
  green: ['var(--color-green-soft)', 'var(--color-green)'],
  red: ['var(--color-red-soft)', 'var(--color-red)'],
} as const

export type PipelineStage = {
  icon: ReactNode
  title: ReactNode
  desc?: ReactNode
  color?: keyof typeof COLORS
  /** longer text shown when the stage is clicked */
  detail?: ReactNode
}

/**
 * Horizontal (wraps to vertical on mobile) flow of stages with animated arrows.
 * Click a stage to read its detail.
 */
export function Pipeline({ stages, caption }: { stages: PipelineStage[]; caption?: ReactNode }) {
  const [sel, setSel] = useState<number | null>(null)
  return (
    <figure className="not-prose my-10">
      <div className="flex flex-col items-stretch gap-2 md:flex-row md:items-stretch">
        {stages.map((s, i) => {
          const [bg, fg] = COLORS[s.color ?? 'violet']
          return (
            <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-2 md:flex-row md:items-stretch">
              <motion.button
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                onClick={() => setSel(sel === i ? null : i)}
                className={`relative w-full min-w-0 flex-1 break-words rounded-2xl border-2 bg-card p-3.5 lg:p-4 text-left shadow-soft transition ${sel === i ? '' : 'border-transparent'}`}
                style={{ borderColor: sel === i ? fg : undefined }}
              >
                <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl text-xl" style={{ background: bg, color: fg }}>
                  {s.icon}
                </div>
                <div className="text-[15px] font-semibold leading-snug text-ink">{s.title}</div>
                {s.desc && <div className="mt-1 text-[13.5px] leading-snug text-muted">{s.desc}</div>}
                <div className="absolute top-3 right-3 text-[11px] font-bold" style={{ color: fg }}>
                  {String(i + 1).padStart(2, '0')}
                </div>
              </motion.button>
              {i < stages.length - 1 && (
                <svg className="h-6 w-6 shrink-0 rotate-90 self-center md:rotate-0" viewBox="0 0 24 24">
                  <path d="M2 12 H19" stroke="var(--color-line-strong)" strokeWidth={2} strokeDasharray="3 3" className="iso-dash" />
                  <path d="M15 7 L21 12 L15 17" stroke="var(--color-muted)" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
          )
        })}
      </div>
      {sel !== null && stages[sel].detail && (
        <motion.div key={sel} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-3 rounded-2xl border border-line bg-card p-4 text-[15px] leading-relaxed text-ink-soft">
          <span className="font-semibold text-ink">{stages[sel].title}: </span>
          {stages[sel].detail}
        </motion.div>
      )}
      {caption && <figcaption className="mt-3 text-center text-sm text-muted">{caption}</figcaption>}
    </figure>
  )
}
