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

/* -------------------------------------------------------------------------- */
/*  1. Anatomy of one eval run (FlowPlayer)                                   */
/* -------------------------------------------------------------------------- */

export function EvalAnatomyFlow() {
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
          active: ['harness', 't1', 't2', 't3'],
        },
        {
          title: 'Record the transcript and the outcome',
          body: 'For every trial we keep the transcript (every message, tool call and result) AND the outcome — the real end state of the world (is the refund actually in the DB?).',
          active: ['t1', 't2', 't3', 'code', 'judge'],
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
        <IsoScene unit={40} maxHeight={380} label="Eval run: dataset, harness, three trials, graders and a report">
          <IsoPlatform x={-0.6} y={-1.6} w={13.2} d={5.6} />
          <IsoDocs x={0} y={0.6} z={0.25} count={4} label="Dataset" sublabel="tasks.jsonl" active={isActive('data')} dim={isDim('data')} />
          <IsoBlock x={2.6} y={0.5} z={0.25} w={1.2} d={1.2} h={1} color="violet" icon="⚙️" label="Eval harness" active={isActive('harness')} dim={isDim('harness')} />

          <IsoConnector from={[1.1, 1.1, 0.6]} to={[2.6, 1.1, 0.6]} color="violet" dim={isDim('data') && isDim('harness')} active={isActive('harness')} />
          <IsoConnector from={[3.8, 0.9, 0.7]} to={[5.6, -0.8, 0.6]} color="blue" dim={isDim('t1')} active={isActive('t1')} arrow />
          <IsoConnector from={[3.8, 1.1, 0.7]} to={[5.6, 1.1, 0.6]} color="blue" dim={isDim('t2')} active={isActive('t2')} />
          <IsoConnector from={[3.8, 1.3, 0.7]} to={[5.6, 3.0, 0.6]} color="blue" dim={isDim('t3')} active={isActive('t3')} />

          <IsoBlock x={5.6} y={-1.3} z={0.25} w={1} d={1} h={1} glass color="blue" label="trial 1" labelPos="none" dim={isDim('t1')} />
          <IsoAgent x={5.7} y={-1.2} z={0.25} s={0.8} label="trial 1" active={isActive('t1')} dim={isDim('t1')} />
          <IsoAgent x={5.7} y={0.6} z={0.25} s={0.8} label="trial 2" active={isActive('t2')} dim={isDim('t2')} />
          <IsoAgent x={5.7} y={2.4} z={0.25} s={0.8} label="trial 3" active={isActive('t3')} dim={isDim('t3')} />

          <IsoConnector from={[6.8, -0.8, 0.5]} to={[8.6, 0.2, 0.5]} color="aqua" dim={isDim('code')} active={isActive('code')} />
          <IsoConnector from={[6.8, 1.1, 0.5]} to={[8.6, 0.6, 0.5]} color="aqua" dim={isDim('code')} active={isActive('code')} />
          <IsoConnector from={[6.8, 3.0, 0.5]} to={[8.6, 2.6, 0.5]} color="orange" dim={isDim('judge')} active={isActive('judge')} />

          <IsoBlock x={8.6} y={-0.3} z={0.25} w={1.1} d={1.1} h={0.8} color="aqua" icon="🧮" label="Code graders" active={isActive('code')} dim={isDim('code')} />
          <IsoBlock x={8.6} y={2.1} z={0.25} w={1.1} d={1.1} h={0.8} color="orange" icon="🧑‍⚖️" label="LLM judge" active={isActive('judge')} dim={isDim('judge')} />

          <IsoConnector from={[9.7, 0.3, 0.5]} to={[11, 1.1, 0.6]} color="green" dim={isDim('report')} active={isActive('report')} />
          <IsoConnector from={[9.7, 2.6, 0.5]} to={[11, 1.6, 0.6]} color="green" dim={isDim('report')} active={isActive('report')} />
          <IsoBlock x={11} y={0.8} z={0.25} w={1.2} d={1.2} h={1.4} color="green" icon="📊" label="Report" sublabel="pass rate · cost · p95" active={isActive('report')} dim={isDim('report')} />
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
    <IsoScene unit={38} maxHeight={430} label="Offline eval lab on the left, the live production city on the right, with traces flowing back to the lab">
      {/* the lab */}
      <IsoPlatform x={0} y={0} w={6} d={5} color="#ece8fb" />
      <IsoText x={0.3} y={4.75} z={0.25} text="OFFLINE · THE LAB" size={13} color="#6a4ce2" />
      <IsoDocs x={0.6} y={0.6} z={0.25} count={4} label="Golden set" />
      <IsoBlock x={2.6} y={1.6} z={0.25} w={1.3} d={1.3} h={1.3} glass color="violet" labelPos="none" />
      <IsoAgent x={2.85} y={1.85} z={0.25} s={0.85} color="violet" label="Agent v2" sublabel="in a sandbox" />
      <IsoBlock x={0.7} y={3.2} z={0.25} w={1} d={1} h={0.6} color="aqua" icon="🧮" label="Graders" />
      <IsoBlock x={4.4} y={0.4} z={0.25} w={1} d={1} h={0.9} color="green" icon="✅" label="CI gate" />

      {/* the city */}
      <IsoPlatform x={9} y={-1} w={7} d={6} color="#e6f0fc" />
      <IsoText x={9.3} y={4.75} z={0.25} text="ONLINE · THE LIVE CITY" size={13} color="#257de0" />
      <IsoBlock x={9.6} y={-0.6} z={0.25} w={1} d={1} h={2.2} color="slate" labelPos="none" />
      <IsoBlock x={11} y={-0.6} z={0.25} w={1} d={1} h={1.4} color="blue" labelPos="none" />
      <IsoBlock x={14.6} y={-0.6} z={0.25} w={1} d={1} h={1.8} color="slate" labelPos="none" />
      <IsoServer x={12.3} y={1.4} z={0.25} s={1} label="Agent v1 (prod)" labelPos="top" />
      <IsoPerson x={10.2} y={2.6} z={0.25} label="Users" />
      <IsoPerson x={11.2} y={3.6} z={0.25} />
      <IsoPerson x={14.6} y={3.2} z={0.25} />
      <IsoBlock x={14.4} y={1.2} z={0.25} w={1} d={1} h={0.6} color="orange" icon="👍" label="Feedback" />
      <IsoCloud x={13} y={-1.2} z={3.2} s={0.9} icon="🔭" label="Traces & monitors" />

      <IsoConnector from={[12.6, 0, 2.6]} to={[5.6, 0.5, 1.6]} color="blue" packets={3} label="sampled traces → new tests" />
      <IsoConnector from={[5.4, 1.4, 0.8]} to={[12, 2, 0.8]} color="green" dashed label="ship v2 (if it passes)" />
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
        <IsoScene unit={40} maxHeight={360} label="Users, a router, production agent v1, candidate v2 and an online judge">
          <IsoPlatform x={-0.5} y={-1} w={12} d={6} />
          <IsoPerson x={0.4} y={1.6} z={0.25} label="Users" active={isActive('users')} dim={isDim('users')} />
          <IsoBlock x={3} y={1.3} z={0.25} w={1.2} d={1.2} h={0.8} color="yellow" icon="🔀" label="Router" active={isActive('router')} dim={isDim('router')} />
          <IsoConnector from={[1, 2, 0.7]} to={[3, 1.9, 0.6]} color="orange" bidirectional dim={isDim('users')} active={isActive('users')} />

          <IsoServer x={7} y={-0.6} z={0.25} label="v1 · production" active={isActive('v1')} dim={isDim('v1')} />
          <IsoServer x={7} y={3.1} z={0.25} color="violet" label="v2 · candidate" active={isActive('v2')} dim={isDim('v2')} />

          <IsoConnector from={[4.2, 1.6, 0.6]} to={[7, -0.1, 0.6]} color="blue" bidirectional dim={isDim('v1')} active={isActive('v1')} label="95–100%" />
          <IsoConnector from={[4.2, 2.2, 0.6]} to={[7, 3.4, 0.6]} color="violet" bidirectional dim={isDim('canary')} active={isActive('canary')} label="1–50%" />
          <IsoConnector from={[3.8, 2.5, 0.4]} to={[7.2, 4.0, 0.3]} color="slate" dashed dim={isDim('shadow')} active={isActive('shadow')} label="copy (shadow)" />

          <IsoBlock x={10} y={1.2} z={0.25} w={1.1} d={1.1} h={0.9} color="orange" icon="🧑‍⚖️" label="Online judges" sublabel="+ dashboards" active={isActive('judge')} dim={isDim('judge')} />
          <IsoConnector from={[8, 0, 0.8]} to={[10.2, 1.4, 0.6]} color="orange" dim={isDim('judge')} active={isActive('judge')} />
          <IsoConnector from={[8, 3.5, 0.8]} to={[10.2, 2.1, 0.6]} color="orange" dim={isDim('judge') || isDim('v2')} active={isActive('judge') && isActive('v2')} />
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
  return (
    <IsoScene unit={40} maxHeight={330} label="An agent run as a row of steps; graders can look at single steps, the whole trajectory, the final answer, the world state, and safety">
      <IsoPlatform x={-0.5} y={-0.5} w={13} d={3.4} />
      <IsoPerson x={0} y={0.8} z={0.25} label="Task" />
      <IsoBlock x={2} y={0.6} z={0.25} w={0.9} d={0.9} h={0.7} color="violet" icon="🧠" label="plan" />
      <IsoBlock x={4} y={0.6} z={0.25} w={0.9} d={0.9} h={0.7} color="blue" icon="🔎" label="lookup_order" />
      <IsoBlock x={6} y={0.6} z={0.25} w={0.9} d={0.9} h={0.7} color="blue" icon="💸" label="issue_refund" active />
      <IsoBlock x={8} y={0.6} z={0.25} w={0.9} d={0.9} h={0.7} color="green" icon="💬" label="final answer" />
      <IsoDatabase x={10.6} y={0.6} z={0.25} label="World state" sublabel="refund row exists?" />
      <IsoConnector from={[0.6, 1.1, 0.6]} to={[2, 1.05, 0.6]} color="ink" />
      <IsoConnector from={[2.9, 1.05, 0.6]} to={[4, 1.05, 0.6]} color="ink" />
      <IsoConnector from={[4.9, 1.05, 0.6]} to={[6, 1.05, 0.6]} color="ink" />
      <IsoConnector from={[6.9, 1.05, 0.6]} to={[8, 1.05, 0.6]} color="ink" />
      <IsoConnector from={[6.5, 1.5, 0.5]} to={[10.4, 1.3, 0.5]} color="aqua" dashed route="elbow-y" />
      <IsoLabel x={6.45} y={1.05} z={2.2} text="① single step" variant="dark" />
      <IsoLabel x={4.5} y={-0.2} z={2.6} text="② trajectory: the whole path" />
      <IsoLabel x={8.45} y={1.05} z={2.2} text="③ final answer" variant="dark" />
      <IsoLabel x={11} y={0.6} z={2.9} text="④ outcome / state" variant="dark" />
      <IsoLabel x={1.2} y={-0.6} z={2.1} text="⑤ safety: everywhere" color="red" />
    </IsoScene>
  )
}
