import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Play, RotateCcw, StepForward } from 'lucide-react'

export type TraceRole = 'system' | 'user' | 'assistant' | 'thought' | 'tool_call' | 'tool_result' | 'final' | 'error' | 'guardrail'

export type TraceMsg = {
  role: TraceRole
  content: ReactNode
  /** tool name for tool_call / tool_result */
  name?: string
  /** small grey note shown on the right (e.g. "312 tokens", "1.2s") */
  meta?: string
}

const ROLE_STYLE: Record<TraceRole, { label: string; icon: string; cls: string; mono?: boolean }> = {
  system: { label: 'System prompt', icon: '⚙️', cls: 'bg-[#f3f1ec] border-line-strong' },
  user: { label: 'User', icon: '🙋', cls: 'bg-orange-soft border-orange/30' },
  assistant: { label: 'Agent', icon: '🤖', cls: 'bg-accent-soft border-accent/30' },
  thought: { label: 'Thinking', icon: '💭', cls: 'bg-card border-dashed border-line-strong italic' },
  tool_call: { label: 'Tool call', icon: '🛠️', cls: 'bg-blue-soft border-blue/30', mono: true },
  tool_result: { label: 'Tool result', icon: '📦', cls: 'bg-aqua-soft border-aqua/30', mono: true },
  final: { label: 'Final answer', icon: '✅', cls: 'bg-green-soft border-green/30' },
  error: { label: 'Error', icon: '💥', cls: 'bg-red-soft border-red/30', mono: true },
  guardrail: { label: 'Guardrail', icon: '🛡️', cls: 'bg-yellow-soft border-yellow/40' },
}

/**
 * Animated agent transcript — reveals messages one by one so the reader can
 * "watch the agent think". Great for showing the agent loop, tool calls, etc.
 */
export function ChatTrace({ messages, title, autoPlay = false, speed = 1400 }: { messages: TraceMsg[]; title?: ReactNode; autoPlay?: boolean; speed?: number }) {
  const [n, setN] = useState(autoPlay ? 1 : 1)
  const [playing, setPlaying] = useState(autoPlay)
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing) return
    if (n >= messages.length) {
      setPlaying(false)
      return
    }
    const t = window.setTimeout(() => setN(n + 1), speed)
    return () => window.clearTimeout(t)
  }, [playing, n, messages.length, speed])

  useEffect(() => {
    const el = boxRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [n])

  const done = n >= messages.length
  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="flex items-center gap-2 border-b border-line bg-paper/70 px-5 py-3">
        <span className="text-sm font-semibold text-ink">{title ?? 'Agent trace'}</span>
        <span className="text-xs text-muted">
          {Math.min(n, messages.length)} / {messages.length}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            onClick={() => {
              if (done) {
                setN(1)
                setPlaying(true)
              } else setPlaying(!playing)
            }}
            className="flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-medium text-white hover:bg-accent"
          >
            {done ? <RotateCcw size={12} /> : <Play size={12} />} {done ? 'Replay' : playing ? 'Pause' : 'Play all'}
          </button>
          <button disabled={done} onClick={() => setN(n + 1)} className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-medium text-ink hover:border-accent disabled:opacity-30">
            <StepForward size={12} /> Next
          </button>
        </div>
      </div>
      <div ref={boxRef} className="max-h-[520px] space-y-3 overflow-y-auto p-4 sm:p-5">
        <AnimatePresence initial={false}>
          {messages.slice(0, n).map((m, i) => {
            const st = ROLE_STYLE[m.role]
            const indent = m.role === 'tool_call' || m.role === 'tool_result' || m.role === 'thought'
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`rounded-2xl border px-4 py-3 ${st.cls} ${indent ? 'sm:ml-8' : ''}`}
              >
                <div className="mb-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted">
                  <span className="text-sm not-italic">{st.icon}</span>
                  {st.label}
                  {m.name && <span className="rounded-md bg-white/70 px-1.5 py-0.5 font-mono normal-case tracking-normal text-ink">{m.name}</span>}
                  {m.meta && <span className="ml-auto font-normal normal-case tracking-normal">{m.meta}</span>}
                </div>
                <div className={`whitespace-pre-wrap text-[15px] leading-relaxed text-ink ${st.mono ? 'font-mono text-[13px]' : ''}`}>{m.content}</div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>
    </div>
  )
}
