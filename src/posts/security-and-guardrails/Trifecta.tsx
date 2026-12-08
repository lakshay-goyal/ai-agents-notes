import { useState } from 'react'
import { IsoAgent, IsoBlock, IsoConnector, IsoLabel, IsoPlatform, IsoScene } from '@/kit'

type Key = 'data' | 'untrusted' | 'external'

const LEGS: { key: Key; icon: string; title: string; desc: string; color: 'aqua' | 'red' | 'blue' }[] = [
  { key: 'data', icon: '🗄️', title: 'Private data', desc: 'Can read your inbox, files, DB, internal docs', color: 'aqua' },
  { key: 'untrusted', icon: '☣️', title: 'Untrusted content', desc: 'Reads web pages, emails, issues, PDFs, tool output', color: 'red' },
  { key: 'external', icon: '📡', title: 'External communication', desc: 'Can send email, call APIs, render images, open PRs', color: 'blue' },
]

const VERDICT: Record<string, { tone: 'ok' | 'warn' | 'bad'; text: string }> = {
  '': { tone: 'ok', text: 'A brain in a jar. Safe, but not very useful.' },
  data: { tone: 'ok', text: 'Reads private data, but nothing untrusted can steer it and it can’t send anything out.' },
  untrusted: { tone: 'ok', text: 'Reads untrusted stuff, but has nothing worth stealing and no way to send it.' },
  external: { tone: 'ok', text: 'Can talk to the outside, but has no secrets and no attacker in its context.' },
  'data+untrusted': {
    tone: 'warn',
    text: 'Attacker text can now steer an agent that sees private data — but with no outbound channel it can’t leak it. (It can still mislead the user or corrupt state, so watch write tools!)',
  },
  'data+external': {
    tone: 'warn',
    text: 'Private data + outbound channel, but nothing untrusted ever enters the context. Fine — as long as that stays true (one web-search tool later and it isn’t).',
  },
  'external+untrusted': {
    tone: 'warn',
    text: 'Attacker can steer it and it can talk to the world — spam, SSRF, abuse of your API keys — but there’s no private data to steal.',
  },
  'data+external+untrusted': {
    tone: 'bad',
    text: 'LETHAL TRIFECTA. An attacker can put instructions in the content, the agent can read your secrets, and it has a way to send them out. Assume data WILL leak. Remove one leg.',
  },
}

/** Interactive: toggle the three legs of Simon Willison's lethal trifecta. */
export function TrifectaToggle() {
  const [on, setOn] = useState<Record<Key, boolean>>({ data: true, untrusted: true, external: false })
  const keyStr = (Object.keys(on) as Key[])
    .filter((k) => on[k])
    .sort()
    .join('+')
  const v = VERDICT[keyStr]
  const all = v.tone === 'bad'
  const pos: Record<Key, [number, number]> = { data: [0.6, 3.6], untrusted: [3.6, 0.2], external: [6.6, 3.6] }

  return (
    <figure className="not-prose my-10">
      <div className={`rounded-3xl border bg-card p-4 shadow-soft transition-colors sm:p-6 ${all ? 'border-red/50' : 'border-line'}`}>
        <div className="mb-1 text-center font-display text-lg font-semibold text-ink">The lethal trifecta — flip the switches</div>
        <div className="mb-4 text-center text-sm text-muted">Each capability is fine on its own. Watch what happens when all three meet in one agent.</div>
        <div className="grid gap-2 sm:grid-cols-3">
          {LEGS.map((l) => (
            <button
              key={l.key}
              onClick={() => setOn({ ...on, [l.key]: !on[l.key] })}
              className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                on[l.key] ? 'border-accent/50 bg-accent-soft' : 'border-line bg-paper hover:border-accent/30'
              }`}
              aria-pressed={on[l.key]}
            >
              <span className="text-2xl">{l.icon}</span>
              <span className="flex-1">
                <span className="flex items-center justify-between gap-2 font-semibold text-ink">
                  {l.title}
                  <span className={`relative inline-block h-5 w-9 rounded-full transition ${on[l.key] ? 'bg-accent' : 'bg-line-strong'}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on[l.key] ? 'left-[18px]' : 'left-0.5'}`} />
                  </span>
                </span>
                <span className="mt-0.5 block text-[13.5px] leading-snug text-muted">{l.desc}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="paper-dots mt-4 rounded-2xl">
          <IsoScene unit={40} maxHeight={300} label="Three capability pillars around an agent; when all three are on, a warning appears.">
            <IsoPlatform x={-0.4} y={-0.4} w={8.8} d={5.8} color={all ? '#fde9e9' : '#f3efe6'} />
            {LEGS.map((l) => {
              const [x, y] = pos[l.key]
              return (
                <IsoConnector
                  key={'c' + l.key}
                  from={[x + 0.5, y + 0.5, 0.8]}
                  to={[3.6, 2.6, 0.9]}
                  color={all ? 'red' : l.color}
                  arrow={false}
                  animated={on[l.key]}
                  dim={!on[l.key]}
                />
              )
            })}
            {LEGS.map((l) => {
              const [x, y] = pos[l.key]
              return (
                <IsoBlock
                  key={l.key}
                  x={x}
                  y={y}
                  z={0.25}
                  h={on[l.key] ? 1.4 : 0.35}
                  color={all ? 'red' : l.color}
                  icon={l.icon}
                  label={l.title}
                  dim={!on[l.key]}
                  active={on[l.key] && all}
                />
              )
            })}
            <IsoAgent x={3.1} y={2.1} z={0.25} label={all ? 'Agent 😱' : 'Agent'} float active={all} color={all ? 'red' : 'violet'} />
            {all && <IsoLabel x={3.6} y={2.6} z={2.6} text="⚠️ Data can be exfiltrated" variant="dark" />}
          </IsoScene>
        </div>

        <div
          className={`mt-3 rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
            v.tone === 'bad' ? 'bg-red-soft text-ink' : v.tone === 'warn' ? 'bg-orange-soft text-ink-soft' : 'bg-green-soft text-ink-soft'
          }`}
        >
          <span className="mr-1.5 font-semibold">{v.tone === 'bad' ? '🚨' : v.tone === 'warn' ? '⚠️' : '✅'}</span>
          {v.text}
        </div>
      </div>
      <figcaption className="mx-auto mt-3 max-w-2xl px-2 text-center text-sm leading-relaxed text-muted">
        Based on Simon Willison’s “lethal trifecta” (June 2025). Meta’s “Agents Rule of Two” generalises it: in one session, an agent should have at most two of
        {' '}untrusted input · sensitive access · the ability to change state or communicate externally.
      </figcaption>
    </figure>
  )
}
