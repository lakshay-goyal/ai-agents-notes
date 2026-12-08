import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
} from '@/kit'

/** screen-space helper: U = screen right, V = screen down (in tile units) → iso x,y */
const at = (U: number, V: number) => ({ x: (U + V) / 2, y: (V - U) / 2 })
/** centre of a w×w footprint placed with at(U,V), at height z */
const mid = (U: number, V: number, w: number, z: number): [number, number, number] => {
  const p = at(U, V)
  return [p.x + w / 2, p.y + w / 2, z]
}
/** a small square pad under an object placed with at(U,V) */
function Pad({ U, V, w = 1, m = 0.25, color }: { U: number; V: number; w?: number; m?: number; color?: string }) {
  const p = at(U, V)
  return <IsoPlatform x={p.x - m} y={p.y - m} w={w + 2 * m} d={w + 2 * m} color={color} />
}
Pad.isoLayer = -1

/* -------------------------------------------------------------------------- */
/*  1. Anatomy of one eval run (FlowPlayer)                                   */
/* -------------------------------------------------------------------------- */

export function EvalAnatomyFlow() {
  const T = [-4.2, 0, 4.2]
  return (
    <FlowPlayer
      title="Anatomy of one eval run"
      steps={[
        {
          title: 'The dataset: a stack of tasks',
          body: 'Each task = an input (“refund order #4411”) + whatever the graders need to decide success (a reference answer, the expected database state, forbidden tools…).',
          active: ['data'],
        },
        {
          title: 'The eval harness hands out work',
          body: 'The harness is the test-runner. It loads tasks, spins up a fresh sandbox for each attempt, and runs many attempts in parallel.',
          active: ['data', 'harness'],
        },
        {
          title: 'Several trials per task',
          body: 'Agents are non-deterministic, so each task is attempted several times (trials). Each trial starts from a clean environment so one run can’t leak into the next.',
          active: ['harness', 't0', 't1', 't2'],
        },
        {
          title: 'Record the transcript and the outcome',
          body: 'For every trial we keep the transcript (every message, tool call and result) AND the outcome — the real end state of the world (is the refund actually in the DB?).',
          active: ['t0', 't1', 't2', 'code', 'judge'],
        },
        {
          title: 'Graders score each trial',
          body: 'Cheap code checks run first (state, regex, tool rules). An LLM judge handles the fuzzy parts (tone, policy). Each grader votes pass/fail.',
          active: ['code', 'judge'],
        },
        {
          title: 'Aggregate into a report',
          body: 'Pass rate, pass@k, pass^k, cost, latency, tool-error rate — per task and overall. Compare against the last run to see what got better or worse.',
          active: ['report'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={400} label="Eval run: dataset, harness, three trials, graders and a report">

          <IsoDocs {...at(0, 0)} z={0.25} count={4} label="Dataset" sublabel="tasks.jsonl" active={isActive('data')} dim={isDim('data')} />
          <IsoBlock {...at(3.4, 0)} z={0.25} w={1.2} d={1.2} h={1} color="violet" icon="⚙️" label="Eval harness" active={isActive('harness')} dim={isDim('harness')} />
          <IsoConnector from={mid(0, 0, 1, 0.6)} to={mid(3.4, 0, 1.2, 0.6)} color="violet" dim={isDim('harness')} active={isActive('harness')} />

          {T.map((V, i) => (
            <IsoConnector key={`c${i}`} from={mid(3.4, 0, 1.2, 0.8)} to={mid(7, V, 1, 0.6)} color="blue" dim={isDim(`t${i}`)} active={isActive(`t${i}`)} />
          ))}
          {T.map((V, i) => (
            <IsoAgent key={`a${i}`} {...at(7, V)} z={0.25} s={0.85} label={`trial ${i + 1}`} active={isActive(`t${i}`)} dim={isDim(`t${i}`)} />
          ))}

          <IsoConnector from={mid(7, T[0], 1, 0.6)} to={mid(10.6, -2.7, 1.1, 0.5)} color="aqua" dim={isDim('code')} active={isActive('code')} />
          <IsoConnector from={mid(7, T[1], 1, 0.6)} to={mid(10.6, -2.7, 1.1, 0.5)} color="aqua" dim={isDim('code')} active={isActive('code')} />
          <IsoConnector from={mid(7, T[1], 1, 0.6)} to={mid(10.6, 2.7, 1.1, 0.5)} color="orange" dim={isDim('judge')} active={isActive('judge')} />
          <IsoConnector from={mid(7, T[2], 1, 0.6)} to={mid(10.6, 2.7, 1.1, 0.5)} color="orange" dim={isDim('judge')} active={isActive('judge')} />

          <IsoBlock {...at(10.6, -2.7)} z={0.25} w={1.1} d={1.1} h={0.8} color="aqua" icon="🧮" label="Code graders" active={isActive('code')} dim={isDim('code')} />
          <IsoBlock {...at(10.6, 2.7)} z={0.25} w={1.1} d={1.1} h={0.8} color="orange" icon="🧑‍⚖️" label="LLM judge" active={isActive('judge')} dim={isDim('judge')} />

          <IsoConnector from={mid(10.6, -2.7, 1.1, 0.6)} to={mid(14, 0, 1.2, 0.7)} color="green" dim={isDim('report')} active={isActive('report')} />
          <IsoConnector from={mid(10.6, 2.7, 1.1, 0.6)} to={mid(14, 0, 1.2, 0.7)} color="green" dim={isDim('report')} active={isActive('report')} />
          <IsoBlock {...at(14, 0)} z={0.25} w={1.2} d={1.2} h={1.4} color="green" icon="📊" label="Report" sublabel="pass rate · cost · p95" active={isActive('report')} dim={isDim('report')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Offline lab vs online live city                                        */
/* -------------------------------------------------------------------------- */

export function LabVsCityScene() {
  return (
    <IsoScene unit={38} maxHeight={440} label="Offline eval lab on the left, the live production city on the right, with traces flowing back to the lab">
      {/* the lab */}
      <IsoPlatform x={0} y={0} w={6} d={5} color="#ece8fb" />
      <IsoText x={2.1} y={4.75} z={0.25} text="OFFLINE · THE LAB" size={13} color="#6a4ce2" />
      <IsoDocs x={0.6} y={0.5} z={0.25} count={4} label="Golden set" />
      <IsoBlock x={2.6} y={1.5} z={0.25} w={1.3} d={1.3} h={1.3} glass color="violet" labelPos="none" />
      <IsoAgent x={2.85} y={1.75} z={0.25} s={0.85} color="violet" label="Agent v2" sublabel="in a sandbox" />
      <IsoBlock x={0.6} y={2.7} z={0.25} w={1} d={1} h={0.6} color="aqua" icon="🧮" label="Graders" />
      <IsoBlock x={4.5} y={0.3} z={0.25} w={1} d={1} h={0.9} color="green" icon="✅" label="CI gate" />

      {/* the city */}
      <IsoPlatform x={6.5} y={-6.5} w={7} d={6} color="#e6f0fc" />
      <IsoText x={9.2} y={-0.75} z={0.25} text="ONLINE · THE LIVE CITY" size={13} color="#257de0" />
      <IsoBlock x={7.1} y={-6.1} z={0.25} w={1} d={1} h={2.2} color="slate" labelPos="none" />
      <IsoBlock x={8.5} y={-6.1} z={0.25} w={1} d={1} h={1.4} color="blue" labelPos="none" />
      <IsoBlock x={12.1} y={-6.1} z={0.25} w={1} d={1} h={1.8} color="slate" labelPos="none" />
      <IsoServer x={9.8} y={-4.1} z={0.25} s={1} label="Agent v1 (prod)" labelPos="top" />
      <IsoPerson x={7.7} y={-2.9} z={0.25} label="Users" />
      <IsoPerson x={8.7} y={-1.9} z={0.25} />
      <IsoPerson x={12.1} y={-2.3} z={0.25} />
      <IsoBlock x={11.9} y={-4.3} z={0.25} w={1} d={1} h={0.6} color="orange" icon="👍" label="Feedback" />
      <IsoCloud x={10.5} y={-6.7} z={3.4} s={0.9} icon="🔭" label="Traces & monitors" />

      <IsoConnector from={[10.1, -5.6, 2.8]} to={[3.3, 1.6, 2.2]} color="blue" packets={3} label="sampled traces → new tests" />
      <IsoConnector from={[5.5, 0.8, 0.7]} to={[9.8, -3.6, 0.7]} color="green" dashed label="ship v2 (if it passes)" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Shipping safely: A/B, canary, shadow (FlowPlayer)                      */
/* -------------------------------------------------------------------------- */

export function RolloutFlow() {
  return (
    <FlowPlayer
      title="Three ways to test a new agent on real traffic"
      steps={[
        {
          title: 'Today: all traffic goes to v1',
          body: 'The router sends every user request to the current production agent. Online judges score a sample of its traces.',
          active: ['users', 'router', 'v1', 'judge'],
        },
        {
          title: 'Shadow deploy: v2 sees a copy, users never see v2',
          body: 'The router copies requests to v2 too. v2’s answers are graded and compared, then thrown away. Zero user risk — but careful: v2 must not take real actions (use read-only or mocked tools).',
          active: ['router', 'v2', 'shadow', 'judge'],
        },
        {
          title: 'Canary: a small slice of real users get v2',
          body: 'Send ~1–5% of traffic to v2. Watch error rate, cost, latency and online-judge scores. If anything spikes, roll back automatically.',
          active: ['users', 'router', 'v2', 'canary', 'judge'],
        },
        {
          title: 'A/B test: split traffic and measure outcomes',
          body: 'Run v1 and v2 side by side on randomly-assigned users (say 50/50) for long enough to get statistical significance on a business metric: resolution rate, thumbs-up, escalations.',
          active: ['users', 'router', 'v1', 'v2', 'canary', 'judge'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={430} label="Users, a router, production agent v1, candidate v2 and an online judge">
          <IsoPerson {...at(0, 0)} z={0} label="Users" active={isActive('users')} dim={isDim('users')} />
          <IsoBlock {...at(3.6, 0)} z={0} w={1.2} d={1.2} h={0.8} color="yellow" icon="🔀" label="Router" active={isActive('router')} dim={isDim('router')} />
          <IsoConnector from={mid(0, 0, 0.6, 0.5)} to={mid(3.6, 0, 1.2, 0.5)} color="orange" bidirectional dim={isDim('users')} active={isActive('users')} />

          <IsoServer {...at(8.6, -4)} z={0} label="v1 · production" active={isActive('v1')} dim={isDim('v1')} />
          <IsoServer {...at(8.6, 4)} z={0} color="violet" label="v2 · candidate" active={isActive('v2')} dim={isDim('v2')} />

          <IsoConnector from={mid(3.6, 0, 1.2, 0.6)} to={mid(8.6, -4, 1, 0.6)} color="blue" bidirectional dim={isDim('v1')} active={isActive('v1')} label="95–100%" />
          <IsoConnector from={mid(3.6, 0, 1.2, 0.6)} to={mid(8.6, 4, 1, 0.6)} color="violet" bidirectional dim={isDim('canary')} active={isActive('canary')} label="canary 1–50%" />
          <IsoConnector from={mid(3.6, 0, 1.2, 0.2)} to={mid(8.6, 4, 1, 0.2)} via={[mid(3.6, 8.4, 1, 0.2), mid(8.6, 8.4, 1, 0.2)]} color="slate" dashed dim={isDim('shadow')} active={isActive('shadow')} label="copy only (shadow)" />

          <IsoBlock {...at(13, 0)} z={0} w={1.1} d={1.1} h={0.9} color="orange" icon="🧑‍⚖️" label="Online judges" sublabel="+ dashboards" active={isActive('judge')} dim={isDim('judge')} />
          <IsoConnector from={mid(8.6, -4, 1, 0.8)} to={mid(13, 0, 1.1, 0.6)} color="orange" dim={isDim('judge')} active={isActive('judge')} />
          <IsoConnector from={mid(8.6, 4, 1, 0.8)} to={mid(13, 0, 1.1, 0.6)} color="orange" dim={isDim('judge') || isDim('v2')} active={isActive('judge') && isActive('v2')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. The eval flywheel (FlowPlayer)                                         */
/* -------------------------------------------------------------------------- */

const FLY = [
  { id: 'prod', x: 0, y: 0, icon: '🌍', label: 'Production', color: 'blue' as const },
  { id: 'traces', x: 4, y: 0, icon: '🔭', label: 'Traces + feedback', color: 'aqua' as const },
  { id: 'triage', x: 8, y: 0, icon: '🔍', label: 'Error analysis', color: 'orange' as const },
  { id: 'cases', x: 8, y: 4, icon: '🧪', label: 'New test cases', color: 'pink' as const },
  { id: 'fix', x: 4, y: 4, icon: '🛠️', label: 'Fix + offline evals', color: 'violet' as const },
  { id: 'ship', x: 0, y: 4, icon: '🚦', label: 'CI gate → deploy', color: 'green' as const },
]

export function FlywheelFlow() {
  return (
    <FlowPlayer
      title="The eval flywheel: every failure makes the test suite stronger"
      steps={[
        { title: 'Real users hit edge cases you never imagined', body: 'No offline dataset covers everything. Production is where the weird stuff lives.', active: ['prod'] },
        { title: 'Traces + feedback catch the failures', body: 'Thumbs-down, escalations, online-judge flags and tool errors point you at the bad traces.', active: ['prod', 'traces'] },
        { title: 'Error analysis: read them, group them', body: 'A human reads ~50–100 bad traces and labels the failure modes (“wrong refund amount”, “looped on search”). Count them; fix the biggest bucket first.', active: ['traces', 'triage'] },
        { title: 'Turn each failure into a test case', body: 'Copy the input (scrubbed of PII), write down what “correct” looks like, add it to the dataset. Now this bug can never silently come back.', active: ['triage', 'cases'] },
        { title: 'Fix it — and prove it with offline evals', body: 'Change the prompt / tools / model. Run the full suite: did the new cases pass, and did nothing else break?', active: ['cases', 'fix'] },
        { title: 'Gate, ship, repeat', body: 'CI blocks the merge if scores drop. Ship via canary. The loop spins again — and your dataset gets better every lap.', active: ['fix', 'ship', 'prod'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={400} label="A loop of six stations: production, traces, error analysis, new test cases, fix, CI and deploy">
          <IsoPlatform x={-1} y={-1} w={11} d={7} />
          <IsoText x={2.4} y={2.9} z={0.25} text="THE FLYWHEEL ↻" size={15} color="#b9ae9c" />
          <IsoConnector from={[1.2, 0.5, 0.6]} to={[4, 0.5, 0.6]} color="blue" active={isActive('traces')} dim={isDim('traces')} />
          <IsoConnector from={[5.2, 0.5, 0.6]} to={[8, 0.5, 0.6]} color="aqua" active={isActive('triage')} dim={isDim('triage')} />
          <IsoConnector from={[8.5, 1.2, 0.6]} to={[8.5, 4, 0.6]} color="orange" active={isActive('cases')} dim={isDim('cases')} />
          <IsoConnector from={[8, 4.5, 0.6]} to={[5.2, 4.5, 0.6]} color="pink" active={isActive('fix')} dim={isDim('fix')} />
          <IsoConnector from={[4, 4.5, 0.6]} to={[1.2, 4.5, 0.6]} color="violet" active={isActive('ship')} dim={isDim('ship')} />
          <IsoConnector from={[0.5, 4, 0.6]} to={[0.5, 1.2, 0.6]} color="green" active={isActive('ship') && isActive('prod')} dim={isDim('ship')} />
          {FLY.map((n) => (
            <IsoBlock key={n.id} x={n.x} y={n.y} z={0.25} w={1.2} d={1.2} h={0.9} color={n.color} icon={n.icon} label={n.label} active={isActive(n.id)} dim={isDim(n.id)} />
          ))}
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. What can we grade? (static scene)                                      */
/* -------------------------------------------------------------------------- */

export function GradeLayersScene() {
  const S = 3.6
  return (
    <IsoScene unit={40} maxHeight={330} label="An agent run as a row of steps; graders can look at single steps, the whole trajectory, the final answer, the world state, and safety">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Pad key={i} U={i * S} V={0} w={0.9} color={i === 5 ? '#e0f6f0' : undefined} />
      ))}
      <IsoPerson {...at(0, 0)} z={0.25} label="Task" sublabel="⑤ safety: always" />
      <IsoBlock {...at(S, 0)} z={0.25} w={0.9} d={0.9} h={0.7} color="violet" icon="🧠" label="plan" />
      <IsoBlock {...at(2 * S, 0)} z={0.25} w={0.9} d={0.9} h={0.7} color="blue" icon="🔎" label="lookup_order" />
      <IsoBlock {...at(3 * S, 0)} z={0.25} w={0.9} d={0.9} h={0.7} color="blue" icon="💸" label="① single step" sublabel="issue_refund" active />
      <IsoBlock {...at(4 * S, 0)} z={0.25} w={0.9} d={0.9} h={0.7} color="green" icon="💬" label="③ final answer" />
      <IsoDatabase {...at(5 * S, 0)} z={0.25} label="④ outcome" sublabel="refund row exists?" />
      {[0, 1, 2, 3].map((i) => (
        <IsoConnector key={i} from={mid(i * S, 0, 0.9, 0.6)} to={mid((i + 1) * S, 0, 0.9, 0.6)} color="ink" />
      ))}
      <IsoConnector from={mid(3 * S, 0, 0.9, 0.5)} to={mid(5 * S, 0, 0.9, 0.5)} color="aqua" via={[mid(4 * S, 1.9, 0.9, 0.5)]} />
      <IsoConnector from={mid(S, 0, 0.9, 2.1)} to={mid(4 * S, 0, 0.9, 2.1)} color="orange" arrow dashed />
      <IsoLabel {...at(2.5 * S + 0.45, 0.45)} z={2.1} dy={-14} text="② trajectory: the whole path" variant="dark" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  6. Error analysis: open coding → axial coding → count → evals (FlowPlayer) */
/* -------------------------------------------------------------------------- */

export function ErrorAnalysisFlow() {
  const bars = [
    { U: 10.6, h: 1.6, n: '23', c: 'red' as const },
    { U: 11.8, h: 1.15, n: '17', c: 'orange' as const },
    { U: 13.0, h: 0.75, n: '11', c: 'yellow' as const },
  ]
  return (
    <FlowPlayer
      title="Error analysis: let the data tell you which evals to write"
      steps={[
        {
          title: '1 · Sample ~100 traces',
          body: 'Pull a mix from production (or from a first offline run): random ones, thumbs-down ones, errors, very long runs. Diversity beats volume.',
          active: ['traces'],
        },
        {
          title: '2 · Open coding: one human, free-text notes',
          body: 'A domain expert reads each trace and writes a short note on the FIRST thing that went wrong (“refunded both charges instead of one”). No predefined checklist — you are discovering, not confirming.',
          active: ['traces', 'human', 'notes'],
        },
        {
          title: '3 · Axial coding: group notes into failure modes',
          body: 'Cluster similar notes into a handful of specific, actionable categories. An LLM can propose the first grouping; a human reviews, merges and renames.',
          active: ['notes', 'llm', 'tax'],
        },
        {
          title: '4 · Count, then prioritise',
          body: 'Count traces per category. The biggest, most harmful buckets are where your next fix — and your next eval — should go. Rare cosmetic issues can wait.',
          active: ['tax'],
        },
        {
          title: '5 · One targeted grader per failure mode',
          body: 'Write a binary grader for each important category (code if possible, a calibrated judge if not) and add the example traces as tasks. Now every eval you own maps to a failure you actually saw.',
          active: ['tax', 'evals'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={380} label="Traces are read by a human who writes notes; an LLM helps group notes into a failure taxonomy; each big category becomes an eval">
          <IsoDocs {...at(0, 0)} z={0.25} count={5} label="~100 traces" sublabel="sampled" active={isActive('traces')} dim={isDim('traces')} />
          <IsoPerson {...at(3.4, 0)} z={0.25} label="Domain expert" sublabel="open coding" active={isActive('human')} dim={isDim('human')} />
          <IsoConnector from={mid(0, 0, 1, 0.6)} to={mid(3.4, 0, 0.6, 0.6)} color="blue" active={isActive('human')} dim={isDim('human')} />
          <IsoDocs {...at(6.8, 0)} z={0.25} count={3} label="Free-text notes" active={isActive('notes')} dim={isDim('notes')} />
          <IsoConnector from={mid(3.4, 0, 0.6, 0.6)} to={mid(6.8, 0, 1, 0.6)} color="aqua" active={isActive('notes')} dim={isDim('notes')} />
          <IsoBlock {...at(8.6, -4.2)} z={0.25} w={0.9} d={0.9} h={0.6} color="violet" label="🤖 LLM drafts groups" sublabel="human reviews" labelPos="top" active={isActive('llm')} dim={isDim('llm')} />
          <IsoConnector from={mid(6.8, 0, 1, 0.8)} to={mid(8.6, -4.2, 0.9, 0.5)} color="violet" dashed active={isActive('llm')} dim={isDim('llm')} />
          {bars.map((b) => (
            <IsoBlock key={b.U} {...at(b.U, 0)} z={0.25} w={0.8} d={0.8} h={b.h} color={b.c} topText={b.n} labelPos="none" active={isActive('tax')} dim={isDim('tax')} />
          ))}
          <IsoConnector from={mid(6.8, 0, 1, 0.5)} to={mid(10.6, 0, 0.8, 0.5)} color="orange" active={isActive('tax')} dim={isDim('tax')} />
          <IsoLabel {...at(11.9, 1.6)} z={0.25} dy={26} text="failure taxonomy (counts)" variant="pill" />
          <IsoBlock {...at(16.2, 0)} z={0.25} w={1.1} d={1.1} h={0.9} color="green" icon="🧪" label="Targeted evals" sublabel="one per failure mode" active={isActive('evals')} dim={isDim('evals')} />
          <IsoConnector from={mid(13, 0, 0.8, 0.5)} to={mid(16.2, 0, 1.1, 0.5)} color="green" active={isActive('evals')} dim={isDim('evals')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  7. The eval environment: a disposable world per trial (static)            */
/* -------------------------------------------------------------------------- */

export function EnvScene() {
  return (
    <IsoScene unit={40} maxHeight={420} label="A disposable sandbox per trial: the agent, a seeded database copy, recorded third-party APIs, a frozen clock and a simulated user; graders inspect the database afterwards">
      <IsoPlatform x={0} y={0} w={7.5} d={6.5} color="#ece8fb" />
      <IsoText x={4} y={6.25} z={0.25} text="SANDBOX · ONE PER TRIAL" size={12} color="#6a4ce2" />
      <IsoAgent x={3} y={2.6} z={0.25} s={0.9} label="Agent under test" />
      <IsoDatabase x={6.2} y={1.6} z={0.25} label="DB copy" sublabel="seeded snapshot" />
      <IsoBlock x={1.6} y={0.4} z={0.25} w={0.9} d={0.9} h={0.6} color="yellow" icon="🕰️" label="Frozen clock" labelPos="top" />
      <IsoBlock x={0.6} y={4.6} z={0.25} w={1} d={1} h={0.7} color="aqua" icon="📼" label="Recorded APIs" sublabel="replayed, not live" />
      <IsoPerson x={-2.4} y={3.4} z={0} label="Simulated user" sublabel="LLM persona, multi-turn" />
      <IsoConnector from={[3.5, 3.1, 0.7]} to={[6.6, 2, 0.7]} color="violet" bidirectional />
      <IsoConnector from={[3.5, 3.1, 0.6]} to={[1.1, 5.1, 0.6]} color="aqua" bidirectional />
      <IsoConnector from={[-2.1, 3.7, 0.7]} to={[3.3, 2.9, 0.7]} color="orange" bidirectional />
      <IsoBlock x={10.4} y={1.6} z={0} w={1.1} d={1.1} h={0.9} color="green" icon="🧮" label="State grader" sublabel="queries the DB after the run" />
      <IsoConnector from={[6.8, 2.2, 0.5]} to={[10.4, 2.15, 0.5]} color="green" dashed arrow />
    </IsoScene>
  )
}
