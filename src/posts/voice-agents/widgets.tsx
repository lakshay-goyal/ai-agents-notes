import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* -------------------------------------------------------------------------- */
/*  Latency budget (stacked, illustrative)                                    */
/* -------------------------------------------------------------------------- */

const STAGES = [
  { key: 'netIn', name: 'Network in' },
  { key: 'endpoint', name: 'Endpointing wait' },
  { key: 'stt', name: 'STT finalise' },
  { key: 'llm', name: 'LLM / model first output' },
  { key: 'tts', name: 'TTS first audio' },
  { key: 'netOut', name: 'Network out + jitter buffer' },
] as const

const latency = [
  { name: 'Cascade, untuned', netIn: 50, endpoint: 800, stt: 150, llm: 700, tts: 250, netOut: 100 },
  { name: 'Cascade, tuned', netIn: 40, endpoint: 300, stt: 50, llm: 350, tts: 90, netOut: 70 },
  { name: 'Speech-to-speech', netIn: 40, endpoint: 300, stt: 0, llm: 450, tts: 0, netOut: 70 },
]

export function LatencyBudgetChart() {
  return (
    <ChartCard
      title="Where the milliseconds go: “caller stops talking” → “caller hears the first word”"
      subtitle="milliseconds · illustrative budgets built from typical published component numbers, not a measurement of any one stack"
      caption="Humans leave about 200 ms between turns. Under ~800 ms feels responsive, and past ~1.5 s people start repeating themselves or talking over the agent. The biggest single item is usually not a model at all: it’s how long you wait to decide the caller has finished."
      wide
    >
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={latency} layout="vertical" margin={{ left: 8, right: 24 }}>
          <CartesianGrid {...gridProps} vertical horizontal={false} />
          <XAxis type="number" {...axisProps} unit=" ms" />
          <YAxis type="category" dataKey="name" {...axisProps} width={140} />
          <Tooltip {...tooltipProps} formatter={(v) => (v ? `${v} ms` : '—')} />
          <Legend {...legendProps} itemSorter={null} />
          {STAGES.map((s, i) => (
            <Bar
              key={s.key}
              dataKey={s.key}
              name={s.name}
              stackId="a"
              fill={SERIES[i]}
              isAnimationActive={false}
              radius={i === STAGES.length - 1 ? [0, 4, 4, 0] : undefined}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* -------------------------------------------------------------------------- */
/*  Interruption & truncation (interactive)                                    */
/* -------------------------------------------------------------------------- */

const REPLY =
  'Great, your cleaning is booked for Tuesday the fourteenth at two thirty with Doctor Patel, and I have sent a reminder text to the number ending in six six one.'
const WORDS = REPLY.split(' ')
const SEC_PER_WORD = 0.32
const TOTAL = +(WORDS.length * SEC_PER_WORD).toFixed(1)

export function TruncationWidget() {
  const [t, setT] = useState(3.2)
  const heard = Math.min(WORDS.length, Math.floor(t / SEC_PER_WORD))
  const heardText = WORDS.slice(0, heard).join(' ')
  const ms = Math.round(t * 1000)

  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="border-b border-line px-6 pt-5 pb-4">
        <div className="font-display text-lg font-semibold text-ink">✋ The caller interrupts. What does the agent remember?</div>
        <div className="mt-1 text-sm text-muted">
          The LLM wrote the whole reply in ~300 ms, but speaking it takes ~{TOTAL} s. Drag the slider to choose when the caller says{' '}
          <em>“wait, not Tuesday!”</em>
        </div>
        <input
          type="range"
          min={0.3}
          max={TOTAL}
          step={0.1}
          value={t}
          onChange={(e) => setT(+e.target.value)}
          className="mt-4 w-full accent-[#6a4ce2]"
          aria-label="Moment of interruption in seconds"
        />
        <div className="mt-1 flex justify-between text-xs text-muted">
          <span>agent starts speaking</span>
          <span className="font-semibold text-ink">interrupted at {t.toFixed(1)} s</span>
          <span>reply finished</span>
        </div>
      </div>

      <div className="px-6 py-5">
        <div className="mb-2 text-xs font-bold uppercase tracking-widest text-muted">What the LLM generated vs. what the caller heard</div>
        <p className="text-[15.5px] leading-relaxed">
          {WORDS.map((w, i) => (
            <span
              key={i}
              className={i < heard ? 'rounded bg-[#e3f3e6] px-0.5 text-ink' : 'px-0.5 text-muted line-through decoration-[#ec4647]/50'}
            >
              {w}{' '}
            </span>
          ))}
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-[#ec4647]/30 bg-[#fde9e9]/60 p-4">
            <div className="text-sm font-semibold text-ink">❌ Naive history (keeps everything generated)</div>
            <div className="mt-2 font-mono text-[12.5px] leading-relaxed text-ink-soft">
              assistant: “{REPLY}”
              <br />
              user: “Wait, not Tuesday!”
            </div>
            <div className="mt-2 text-xs text-muted">
              The model now believes the caller heard the doctor’s name and the reminder text. It will say things like “as I mentioned…” about words
              nobody heard.
            </div>
          </div>
          <div className="rounded-2xl border border-[#008a17]/30 bg-[#e3f3e6]/60 p-4">
            <div className="text-sm font-semibold text-ink">✅ Truncated history (only what was played)</div>
            <div className="mt-2 font-mono text-[12.5px] leading-relaxed text-ink-soft">
              assistant: “{heardText || '…'}” <span className="text-[#ec4647]">[interrupted]</span>
              <br />
              user: “Wait, not Tuesday!”
            </div>
            <div className="mt-2 font-mono text-[11.5px] text-muted">
              → realtime API: {'{'}"type": "conversation.item.truncate", "audio_end_ms": {ms}, …{'}'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
