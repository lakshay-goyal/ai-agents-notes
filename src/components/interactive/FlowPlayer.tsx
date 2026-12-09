import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'

export type FlowStep = {
  title: ReactNode
  body?: ReactNode
  /** ids of things to highlight in your visual for this step */
  active?: string[]
}

/**
 * Step-through explainer. You draw the picture; FlowPlayer tells you which step is active.
 *
 * <FlowPlayer steps={steps}>
 *   {({ active, step }) => (
 *     <IsoScene>
 *       <IsoBlock x={0} y={0} label="LLM" active={active.includes('llm')} dim={active.length > 0 && !active.includes('llm')} />
 *     </IsoScene>
 *   )}
 * </FlowPlayer>
 */
export function FlowPlayer({
  steps,
  children,
  autoPlay = false,
  interval = 3800,
  title,
}: {
  steps: FlowStep[]
  children: (ctx: { step: number; active: string[]; isActive: (id: string) => boolean; isDim: (id: string) => boolean }) => ReactNode
  autoPlay?: boolean
  interval?: number
  title?: ReactNode
}) {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(autoPlay)
  useEffect(() => {
    if (!playing) return
    const t = window.setTimeout(() => {
      if (i < steps.length - 1) setI(i + 1)
      else setPlaying(false)
    }, interval)
    return () => window.clearTimeout(t)
  }, [playing, i, steps.length, interval])

  const active = steps[i]?.active ?? []
  const isActive = (id: string) => active.includes(id)
  const isDim = (id: string) => active.length > 0 && !active.includes(id)
  const s = steps[i]

  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      {title && <div className="border-b border-line px-6 pt-5 pb-3 font-display text-lg font-semibold text-ink">{title}</div>}
      <div className="paper-dots px-3 py-4 sm:px-6">{children({ step: i, active, isActive, isDim })}</div>
      <div className="border-t border-line bg-paper/70 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-on-solid">{i + 1}</div>
          <div className="min-h-[72px] flex-1">
            <AnimatePresence mode="wait">
              <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.22 }}>
                <div className="font-semibold text-ink">{s.title}</div>
                {s.body && <div className="mt-1 text-[15.5px] leading-relaxed text-ink-soft">{s.body}</div>}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2">
          <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} className="rounded-full border border-line bg-card p-2 text-ink transition hover:border-accent disabled:opacity-30" aria-label="Previous step">
            <ChevronLeft size={16} />
          </button>
          <button
            onClick={() => {
              if (i === steps.length - 1) {
                setI(0)
                setPlaying(true)
              } else setPlaying(!playing)
            }}
            className="flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-accent"
          >
            {i === steps.length - 1 && !playing ? <RotateCcw size={14} /> : playing ? <Pause size={14} /> : <Play size={14} />}
            {i === steps.length - 1 && !playing ? 'Replay' : playing ? 'Pause' : 'Play'}
          </button>
          <button onClick={() => setI(Math.min(steps.length - 1, i + 1))} disabled={i === steps.length - 1} className="rounded-full border border-line bg-card p-2 text-ink transition hover:border-accent disabled:opacity-30" aria-label="Next step">
            <ChevronRight size={16} />
          </button>
          <div className="ml-auto flex flex-wrap justify-end gap-1.5">
            {steps.map((_, j) => (
              <button key={j} onClick={() => setI(j)} aria-label={`Go to step ${j + 1}`} className={`h-2.5 rounded-full transition-all ${j === i ? 'w-7 bg-accent' : j < i ? 'w-2.5 bg-accent/40' : 'w-2.5 bg-line-strong'}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
