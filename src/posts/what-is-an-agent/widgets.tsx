import { useState, type ReactNode } from 'react'

/* -------------------------------------------------------------------------- */
/*  "Should this be an agent?" — clickable decision tree                       */
/* -------------------------------------------------------------------------- */

type Node =
  | { kind: 'q'; text: string; hint: string; yes: string; no: string }
  | { kind: 'r'; emoji: string; verdict: string; text: string; tone: 'good' | 'meh' | 'stop' }

const TREE: Record<string, Node> = {
  q1: {
    kind: 'q',
    text: 'Could ONE well-prompted LLM call (plus some retrieved context) do the job?',
    hint: 'e.g. summarise a ticket, classify an email, answer from a policy doc',
    yes: 'r1',
    no: 'q2',
  },
  q2: {
    kind: 'q',
    text: 'Can you draw the steps as a fixed flowchart in advance?',
    hint: 'e.g. extract → validate → draft reply → check tone. Same path every time.',
    yes: 'r2',
    no: 'q3',
  },
  q3: {
    kind: 'q',
    text: 'Is the task valuable enough to justify more cost & latency?',
    hint: 'Agents often use several times the tokens of a chat and take minutes, not seconds.',
    yes: 'q4',
    no: 'r3',
  },
  q4: {
    kind: 'q',
    text: 'Can mistakes be caught and undone?',
    hint: 'Tests, code review, sandboxes, drafts instead of sends, human approval for risky actions…',
    yes: 'q5',
    no: 'r4',
  },
  q5: {
    kind: 'q',
    text: 'In a quick prototype, does the model actually succeed at this kind of task?',
    hint: 'Try 10–20 real examples before committing. Capability varies a lot by domain.',
    yes: 'r6',
    no: 'r5',
  },
  r1: { kind: 'r', emoji: '🎯', verdict: 'Single LLM call', tone: 'good', text: 'Cheapest, fastest, easiest to test. Add retrieval if it needs your data. Most “AI features” live here.' },
  r2: { kind: 'r', emoji: '🔀', verdict: 'Build a workflow', tone: 'good', text: 'Let your code orchestrate a fixed sequence of LLM calls (chaining, routing, parallel checks). Predictable and debuggable.' },
  r3: { kind: 'r', emoji: '✋', verdict: 'Don’t build an agent (yet)', tone: 'stop', text: 'Shrink the scope or automate a smaller, high-value slice with a workflow first.' },
  r4: { kind: 'r', emoji: '🛡️', verdict: 'Add safety nets first', tone: 'meh', text: 'Keep it a workflow, or add human approval / sandboxing / undo before handing the model the wheel.' },
  r5: { kind: 'r', emoji: '⏳', verdict: 'Not yet — revisit later', tone: 'meh', text: 'Use a workflow with humans in the loop today; re-run your examples when new models ship.' },
  r6: { kind: 'r', emoji: '🤖', verdict: 'Build an agent!', tone: 'good', text: 'Start with ONE agent, a few well-described tools, a step/cost budget, and an eval set. Grow from there.' },
}

export function DecisionTree() {
  const [path, setPath] = useState<{ id: string; ans?: 'yes' | 'no' }[]>([{ id: 'q1' }])
  const cur = TREE[path[path.length - 1].id]
  const answer = (a: 'yes' | 'no') => {
    if (cur.kind !== 'q') return
    const next = a === 'yes' ? cur.yes : cur.no
    setPath([...path.slice(0, -1), { ...path[path.length - 1], ans: a }, { id: next }])
  }
  const toneCls = (t: 'good' | 'meh' | 'stop') =>
    t === 'good' ? 'border-green/40 bg-green-soft' : t === 'meh' ? 'border-yellow/50 bg-yellow-soft' : 'border-red/40 bg-red-soft'
  return (
    <div className="not-prose my-10 overflow-hidden rounded-3xl border border-line bg-card shadow-soft">
      <div className="flex items-center justify-between border-b border-line px-6 pt-5 pb-3">
        <div className="font-display text-lg font-semibold text-ink">🚦 Should this be an agent?</div>
        <button type="button" onClick={() => setPath([{ id: 'q1' }])} className="rounded-full border border-line px-3 py-1 text-xs text-muted hover:border-accent hover:text-accent">
          ↺ start over
        </button>
      </div>
      <div className="paper-dots px-5 py-5 sm:px-6">
        <ol className="space-y-2">
          {path.slice(0, -1).map((p, i) => {
            const n = TREE[p.id]
            if (n.kind !== 'q') return null
            return (
              <li key={i} className="flex items-start gap-3 text-sm text-muted">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-line text-[11px] font-bold text-ink-soft">{i + 1}</span>
                <span className="flex-1">{n.text}</span>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${p.ans === 'yes' ? 'bg-green-soft text-green' : 'bg-red-soft text-red'}`}>{p.ans}</span>
              </li>
            )
          })}
        </ol>
        {cur.kind === 'q' ? (
          <div className="mt-4 rounded-2xl border border-line bg-card p-5 shadow-soft">
            <div className="text-xs font-semibold tracking-wide text-accent uppercase">Question {path.length}</div>
            <div className="mt-1 font-display text-xl font-semibold text-ink">{cur.text}</div>
            <div className="mt-1 text-sm text-muted">{cur.hint}</div>
            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => answer('yes')} className="rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-green">
                Yes
              </button>
              <button type="button" onClick={() => answer('no')} className="rounded-full border border-line-strong px-5 py-2 text-sm font-semibold text-ink hover:border-red hover:text-red">
                No
              </button>
            </div>
          </div>
        ) : (
          <div className={`mt-4 rounded-2xl border p-5 ${toneCls(cur.tone)}`}>
            <div className="text-3xl">{cur.emoji}</div>
            <div className="mt-1 font-display text-xl font-semibold text-ink">{cur.verdict}</div>
            <div className="mt-1 text-sm text-ink-soft">{cur.text}</div>
          </div>
        )}
      </div>
      <div className="border-t border-line bg-paper/70 px-6 py-3 text-xs text-muted">
        Based on Anthropic’s advice (“find the simplest solution possible, and only increase complexity when needed”) and its complexity / value / viability /
        cost-of-error checklist.
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/*  Timeline                                                                   */
/* -------------------------------------------------------------------------- */

export type TimelineItem = { date: string; title: ReactNode; body: ReactNode; color: string; icon: string; href?: string }

export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <div className="not-prose my-10 rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-7">
      <ol className="relative">
        <span className="absolute top-2 bottom-2 left-[19px] w-px bg-line-strong" aria-hidden />
        {items.map((it, i) => (
          <li key={i} className="relative flex gap-4 pb-6 last:pb-0">
            <span className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 bg-card text-lg" style={{ borderColor: it.color }}>
              {it.icon}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <span className="font-mono text-xs font-semibold" style={{ color: it.color }}>
                  {it.date}
                </span>
                <span className="font-semibold text-ink">
                  {it.href ? (
                    <a href={it.href} target="_blank" rel="noreferrer" className="hover:text-accent hover:underline">
                      {it.title}
                    </a>
                  ) : (
                    it.title
                  )}
                </span>
              </div>
              <div className="mt-1 text-sm leading-relaxed text-muted">{it.body}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
