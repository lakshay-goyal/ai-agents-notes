import { FlowPlayer, IsoBlock, IsoConnector, IsoOrb, IsoPerson, IsoPlatform, IsoScene, PostLink } from '@/kit'
import { PHASES } from './phases'

/** screen-space layout → world coords. X = horizontal (x − y), Y = vertical (x + y). */
const toWorld = (X: number, Y: number) => ({ x: (X + Y) / 2, y: (Y - X) / 2 })
const STEP_X = 4.6
const STEP_Y = 7.2
const POS = PHASES.map((_, i) => {
  const row = Math.floor(i / 4)
  const c = i % 4
  const X = (row % 2 === 0 ? c : 3 - c) * STEP_X
  return toWorld(X, row * STEP_Y)
})

const PLATFORM_COLORS: Record<string, string> = {
  violet: '#efebfd',
  blue: '#e6f0fc',
  orange: '#fdeee6',
  aqua: '#e0f6f0',
  yellow: '#fdf4dd',
  pink: '#fdeef4',
  green: '#e3f3e6',
  red: '#fde9e9',
}

function JourneyScene({ isActive, isDim, unit = 38, maxHeight = 560 }: { isActive: (id: string) => boolean; isDim: (id: string) => boolean; unit?: number; maxHeight?: number }) {
  const start = toWorld(-3.4, 0)
  const end = toWorld(3 * STEP_X + 3.8, 2 * STEP_Y)
  const platforms = PHASES.map((p, i) => (
    <IsoPlatform key={`p${p.id}`} x={POS[i].x - 1.1} y={POS[i].y - 1.1} w={2.2} d={2.2} color={PLATFORM_COLORS[p.color]} dim={isDim(p.id)} />
  ))
  const blocks = PHASES.map((p, i) => (
    <IsoBlock
      key={`b${p.id}`}
      x={POS[i].x - 0.5}
      y={POS[i].y - 0.5}
      z={0.25}
      w={1}
      d={1}
      h={0.5 + i * 0.06}
      color={p.color}
      icon={p.icon}
      label={`${p.n} · ${p.short}`}
      active={isActive(p.id)}
      dim={isDim(p.id)}
    />
  ))
  const paths = PHASES.slice(1).map((p, i) => (
    <IsoConnector
      key={`c${p.id}`}
      from={[POS[i].x, POS[i].y, 0.3]}
      to={[POS[i + 1].x, POS[i + 1].y, 0.3]}
      color="#b9ae9c"
      arrow={false}
      packets={1}
      duration={3}
      active={isActive(p.id)}
      dim={isDim(p.id) && isDim(PHASES[i].id)}
    />
  ))
  return (
    <IsoScene unit={unit} maxHeight={maxHeight} label="A winding path of twelve platforms, one per phase, from idea to a production agent with an eval flywheel.">
      {platforms}
      {paths}
      {blocks}
      <IsoPerson x={start.x} y={start.y} z={0} label="You, today" dim={isDim('start')} />
      <IsoConnector from={[start.x, start.y, 0.3]} to={[POS[0].x, POS[0].y, 0.3]} color="#b9ae9c" arrow={false} dim={isDim('spec')} />
      <IsoOrb x={end.x} y={end.y} z={0.5} r={0.55} color="yellow" icon="🏆" label="Production agent" dim={isDim('monitor')} />
      <IsoConnector from={[POS[11].x, POS[11].y, 0.3]} to={[end.x, end.y, 0.3]} color="#b9ae9c" arrow dim={isDim('monitor')} />
    </IsoScene>
  )
}

export function JourneyMap() {
  return <JourneyScene isActive={() => false} isDim={() => false} unit={40} maxHeight={600} />
}

export function JourneyPlayer() {
  const steps = PHASES.map((p) => ({
    title: (
      <>
        Phase {p.n} · {p.icon} {p.title}
      </>
    ),
    body: (
      <>
        <strong>Deliverable:</strong> {p.deliverable}{' '}
        <span className="whitespace-nowrap">
          → <PostLink to={p.chapters[0]} />
        </span>
      </>
    ),
    active: [p.id],
  }))
  return (
    <FlowPlayer title="🧭 Walk the path: one phase at a time" steps={steps}>
      {({ isActive, isDim }) => <JourneyScene isActive={isActive} isDim={isDim} unit={34} maxHeight={430} />}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  The eval flywheel                                                          */
/* -------------------------------------------------------------------------- */

export function FlywheelScene() {
  return (
    <IsoScene unit={40} maxHeight={440} label="The eval flywheel: ship, observe production, evaluate and find failures, improve, and ship again, while the golden dataset grows in the middle.">
      <IsoPlatform x={0} y={0} w={9} d={9} color="#efebfd" />
      <IsoBlock x={0.8} y={0.8} z={0.25} w={1.3} d={1.3} h={0.9} color="blue" icon="🚀" label="1 · Ship" sublabel="behind the CI gate" labelPos="top" />
      <IsoBlock x={6.9} y={0.8} z={0.25} w={1.3} d={1.3} h={0.9} color="pink" icon="🔭" label="2 · Observe" sublabel="traces · 👎 · online evals" />
      <IsoBlock x={6.9} y={6.9} z={0.25} w={1.3} d={1.3} h={0.9} color="orange" icon="🔍" label="3 · Analyse" sublabel="read & cluster failures" />
      <IsoBlock x={0.8} y={6.9} z={0.25} w={1.3} d={1.3} h={0.9} color="green" icon="🛠️" label="4 · Improve" sublabel="prompt · tools · RAG · model" />
      <IsoOrb x={4.5} y={4.5} z={0.5} r={0.7} color="yellow" icon="📋" label="golden eval set" sublabel="+ new cases every week" labelPos="top" />
      <IsoConnector from={[2.1, 1.45, 0.7]} to={[6.9, 1.45, 0.7]} color="blue" />
      <IsoConnector from={[7.55, 2.1, 0.7]} to={[7.55, 6.9, 0.7]} color="pink" />
      <IsoConnector from={[6.9, 7.55, 0.7]} to={[2.1, 7.55, 0.7]} color="orange" />
      <IsoConnector from={[1.45, 6.9, 0.7]} to={[1.45, 2.1, 0.7]} color="green" />
      <IsoConnector from={[6.9, 7.2, 0.5]} to={[5.0, 5.0, 0.6]} color="yellow" dashed />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  The production readiness review: eight gates, one per Part                 */
/* -------------------------------------------------------------------------- */

type Gate = { id: string; n: number; icon: string; short: string; color: 'violet' | 'blue' | 'orange' | 'aqua' | 'yellow' | 'pink' | 'green' | 'red' }

const GATES: Gate[] = [
  { id: 'g1', n: 1, icon: '🌱', short: 'Foundations', color: 'aqua' },
  { id: 'g2', n: 2, icon: '🧱', short: 'Blocks', color: 'blue' },
  { id: 'g3', n: 3, icon: '🔎', short: 'RAG & Memory', color: 'red' },
  { id: 'g4', n: 4, icon: '🛠️', short: 'Agents', color: 'violet' },
  { id: 'g5', n: 5, icon: '🧰', short: 'Frameworks', color: 'orange' },
  { id: 'g6', n: 6, icon: '🔬', short: 'Quality', color: 'pink' },
  { id: 'g7', n: 7, icon: '🏭', short: 'Production', color: 'yellow' },
  { id: 'g8', n: 8, icon: '🚀', short: 'Ship It', color: 'green' },
]

/** zig-zag along screen X so neighbouring labels never share a column */
const GSTEP = 2.9
const GPOS = GATES.map((_, i) => toWorld(i * GSTEP, i % 2 === 0 ? 0 : 3.2))

const gateSteps = [
  {
    title: 'One release candidate, eight gates',
    body: 'Before real users arrive, the agent walks through one gate per Part of these notes. Each gate asks a few yes/no questions and wants evidence (an eval report, a trace, a restore log), not opinions. Any “no” sends it back.',
    active: [],
  },
  {
    title: 'Gate 1 · Foundations',
    body: 'Is an agent even needed, or would a workflow do? Is there a hard stop: max steps, wall-clock limit, $ budget? Do you know your context budget per turn?',
    active: ['rc', 'g1'],
  },
  {
    title: 'Gate 2 · Building blocks',
    body: 'Prompts versioned in git, stable prefix first (cacheable). Tools are few and well described; any long tail is deferred behind tool search. Reasoning effort is set per route, not “max everywhere”.',
    active: ['rc', 'g2'],
  },
  {
    title: 'Gate 3 · RAG & memory',
    body: 'Retrieval has its own recall@k eval. Ingestion is incremental and deletes propagate. Permission filters live in the retriever. Memory has a write policy and a delete button.',
    active: ['rc', 'g3'],
  },
  {
    title: 'Gate 4 · Building agents',
    body: 'The simplest pattern that passes evals was chosen. Multi-agent only where an eval proved it helps. Anything that clicks screens or talks on the phone runs sandboxed with its own evals.',
    active: ['rc', 'g4'],
  },
  {
    title: 'Gate 5 · Frameworks',
    body: 'An ADR says why this framework (or none). Versions are pinned, upgrades go through the eval gate, and you could leave without a rewrite.',
    active: ['rc', 'g5'],
  },
  {
    title: 'Gate 6 · Quality',
    body: 'The eval suite blocks regressions in CI, online evals score real traffic, and every run is traced with PII redacted. Reliability is measured with repeated trials (pass^k), not one lucky run.',
    active: ['rc', 'g6'],
  },
  {
    title: 'Gate 7 · Production',
    body: 'The lethal trifecta is broken somewhere, risky actions need a human, budgets and quotas are enforced before the LLM call, side effects are idempotent and runs survive crashes.',
    active: ['rc', 'g7'],
  },
  {
    title: 'Gate 8 · Ship it',
    body: 'Secrets are out of images, health checks and restarts work, a restore was tested, rollback is one command, and the launch is a staged canary with SLOs and an on-call runbook.',
    active: ['rc', 'g8'],
  },
  {
    title: 'All green → staged launch',
    body: 'Only now does it reach users: internal dogfood, then 1% → 10% → 50% → 100%, watching SLOs at each step. The review is repeated for every major change (new model, new tool, new data source).',
    active: ['rc', 'launch', ...GATES.map((g) => g.id)],
  },
]

export function ReviewGateFlow() {
  const rc = toWorld(-3.2, 1.6)
  const end = toWorld(7 * GSTEP + 3.4, 1.6)
  return (
    <FlowPlayer title="🚦 The production readiness review: eight gates" steps={gateSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={360} label="A release candidate passes through eight gates, one per Part of the notes, before a staged launch.">
          {GATES.map((g, i) => (
            <IsoPlatform key={`t${g.id}`} x={GPOS[i].x - 0.9} y={GPOS[i].y - 0.9} w={1.8} d={1.8} color={PLATFORM_COLORS[g.color]} dim={isDim(g.id)} />
          ))}
          {GATES.map((g, i) => {
            const a = i === 0 ? rc : GPOS[i - 1]
            return (
              <IsoConnector
                key={`c${g.id}`}
                from={[a.x, a.y, 0.35]}
                to={[GPOS[i].x, GPOS[i].y, 0.35]}
                color="#b9ae9c"
                arrow={false}
                packets={1}
                duration={3}
                active={isActive(g.id)}
                dim={isDim(g.id)}
              />
            )
          })}
          <IsoConnector from={[GPOS[7].x, GPOS[7].y, 0.35]} to={[end.x, end.y, 0.35]} color="#b9ae9c" active={isActive('launch')} dim={isDim('launch')} />
          {GATES.map((g, i) => (
            <IsoBlock
              key={g.id}
              x={GPOS[i].x - 0.5}
              y={GPOS[i].y - 0.5}
              z={0.25}
              w={1}
              d={1}
              h={1.1}
              color={g.color}
              icon={g.icon}
              label={`${g.n} · ${g.short}`}
              active={isActive(g.id)}
              dim={isDim(g.id)}
            />
          ))}
          <IsoBlock x={rc.x - 0.45} y={rc.y - 0.45} z={0.25} w={0.9} d={0.9} h={0.7} color="slate" icon="📦" label="release candidate" active={isActive('rc')} dim={isDim('rc')} />
          <IsoOrb x={end.x} y={end.y} z={0.6} r={0.55} color="yellow" icon="🚀" label="staged launch" active={isActive('launch')} dim={isDim('launch')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
