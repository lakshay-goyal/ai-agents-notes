import {
  Figure,
  FlowPlayer,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
  IsoDocs,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
} from '@/kit'

/**
 * Exploded view: every part of an agent pulled apart around the orchestration loop.
 * Screen layout reminder: screen-x ∝ (x − y), screen-y ∝ (x + y) − 2z.
 */
export function ExplodedAgent() {
  const hub: [number, number, number] = [5.5, 5.5, 0.8]
  return (
    <Figure caption="Exploded view of an agent. Everything plugs into the orchestration loop (the “harness”) in the middle: the model thinks, tools act, memory remembers, guardrails and budgets keep it safe.">
      <IsoScene unit={38} maxHeight={620} label="Exploded isometric view of all the parts of an AI agent around a central loop">
        <IsoPlatform x={-2.4} y={0.1} w={13.6} d={11.2} color="#f6f1e8" />

        {/* spokes from the loop to each part */}
        <IsoConnector from={[-1.2, 5.7, 0.7]} to={[4.8, 5.2, 0.8]} color="orange" packets={2} />
        <IsoConnector from={hub} to={[1.6, 4.8, 0.8]} color="ink" />
        <IsoConnector from={hub} to={[4.8, 1.6, 0.8]} color="yellow" bidirectional arrow={false} />
        <IsoConnector from={hub} to={[7.6, 3.4, 0.7]} color="blue" bidirectional arrow={false} />
        <IsoConnector from={[8.2, 3.6, 0.6]} to={[9.9, 6.4, 0.8]} color="green" bidirectional arrow={false} />
        <IsoConnector from={hub} to={[1.5, 8.45, 0.6]} color="aqua" bidirectional arrow={false} />
        <IsoConnector from={hub} to={[5.0, 10.4, 0.6]} color="aqua" bidirectional arrow={false} />
        <IsoConnector from={hub} to={[10.1, 8.7, 0.7]} color="red" arrow={false} />
        <IsoConnector from={hub} to={[7.75, 10.75, 0.5]} color="orange" arrow={false} />
        <IsoConnector from={[5.5, 5.5, 1.1]} to={[5.5, 5.5, 2.3]} color="violet" bidirectional arrow={false} />

        {/* the loop / harness */}
        <IsoCylinder x={5.5} y={5.5} z={0.25} r={0.9} h={0.55} color="violet" icon="🔁" label="Orchestration loop" sublabel="the harness — your code" rings={1} />
        {/* model (brain), exploded upwards */}
        <IsoOrb x={5.5} y={5.5} z={2.5} r={0.8} icon="🧠" label="Model" sublabel="the brain" labelPos="top" />

        <IsoPerson x={-1.5} y={5.8} z={0.25} label="User" sublabel="gives the goal" />
        <IsoDocs x={0.5} y={3.8} z={0.25} count={3} label="Instructions" sublabel="system prompt" />
        <IsoBlock x={3.8} y={0.5} z={0.25} w={1.1} d={1.1} h={0.7} color="yellow" icon="🗺️" label="Planning" sublabel="reasoning · to-do list" />

        {/* tools: a 2x2 cluster */}
        <IsoBlock x={7.3} y={2.2} z={0.25} w={0.8} d={0.8} h={0.5} color="blue" icon="🔎" labelPos="none" />
        <IsoBlock x={8.2} y={2.2} z={0.25} w={0.8} d={0.8} h={0.5} color="blue" icon="💻" labelPos="none" />
        <IsoBlock x={7.3} y={3.1} z={0.25} w={0.8} d={0.8} h={0.5} color="blue" icon="✉️" labelPos="none" />
        <IsoBlock x={8.2} y={3.1} z={0.25} w={0.8} d={0.8} h={0.5} color="blue" icon="🗂️" label="Tools" sublabel="the hands" />

        <IsoServer x={9.7} y={6.3} z={0.25} s={0.85} units={3} label="Environment" sublabel="APIs · files · web" />
        <IsoBlock x={1.0} y={8.0} z={0.25} w={1.1} d={0.9} h={0.45} color="aqua" icon="📝" label="Short-term memory" sublabel="the context window" />
        <IsoDatabase x={5.0} y={10.6} z={0.25} label="Long-term memory" sublabel="files · vector DB" />
        <IsoBlock x={9.6} y={8.2} z={0.25} w={1.0} d={1.0} h={1.0} color="red" glass icon="🛡️" label="Guardrails" sublabel="checks · permissions" />
        <IsoBlock x={7.3} y={10.3} z={0.25} w={0.9} d={0.9} h={0.5} color="orange" icon="⏱️" label="Stop & budget" sublabel="steps · $ · time" />
      </IsoScene>
    </Figure>
  )
}

/** Anthropic's "augmented LLM": an LLM plus retrieval, tools and memory. */
export function AugmentedLLM() {
  return (
    <Figure caption="The augmented LLM — Anthropic’s basic building block of every agentic system: a model that can generate its own search queries, choose tools, and decide what to remember.">
      <IsoScene unit={42} maxHeight={360} label="An LLM orb connected to retrieval, tools and memory blocks">
        <IsoPlatform x={-0.4} y={-0.4} w={7.4} d={7.4} />
        <IsoConnector from={[1.0, 5.6, 0.6]} to={[2.6, 3.8, 0.9]} color="orange" packets={2} />
        <IsoConnector from={[3.8, 2.6, 0.9]} to={[5.4, 1.0, 0.6]} color="green" packets={2} />
        <IsoConnector from={[3.2, 3.2, 1.0]} to={[1.0, 1.0, 0.6]} color="aqua" bidirectional arrow={false} />
        <IsoConnector from={[3.5, 3.5, 0.9]} to={[6.0, 4.0, 0.6]} color="blue" bidirectional arrow={false} />
        <IsoConnector from={[3.5, 3.5, 0.9]} to={[4.0, 6.0, 0.6]} color="pink" bidirectional arrow={false} />
        <IsoBlock x={0.1} y={5.1} z={0.25} w={0.8} d={0.8} h={0.5} color="white" icon="📥" label="Input" />
        <IsoBlock x={5.1} y={0.1} z={0.25} w={0.8} d={0.8} h={0.5} color="green" icon="📤" label="Output" />
        <IsoBlock x={0.5} y={0.5} z={0.25} w={1} d={1} h={0.6} color="aqua" icon="📚" label="Retrieval" sublabel="query ⇄ results" labelPos="top" />
        <IsoBlock x={5.8} y={3.5} z={0.25} w={1} d={1} h={0.6} color="blue" icon="🛠️" label="Tools" sublabel="call ⇄ response" />
        <IsoBlock x={3.5} y={5.8} z={0.25} w={1} d={1} h={0.6} color="pink" icon="🗄️" label="Memory" sublabel="read ⇄ write" />
        <IsoOrb x={3.2} y={3.2} z={0.5} r={0.75} icon="🧠" label="LLM" />
      </IsoScene>
    </Figure>
  )
}

/** One full loop iteration, step by step. */
export function LoopFlow() {
  const steps = [
    {
      title: '1 · A goal arrives',
      body: 'The user asks: “The CI is red — fix the failing test.” The harness (your loop code) receives it.',
      active: ['user', 'harness', 'c-user'],
    },
    {
      title: '2 · The harness assembles the context',
      body: 'It packs the system prompt, the tool definitions and the conversation history (just the goal, for now) into one request. This is context engineering in action.',
      active: ['harness', 'ctx', 'c-ctx'],
    },
    {
      title: '3 · OBSERVE + THINK: the model reads and reasons',
      body: 'The model reads everything on its “desk” and thinks: “First I should run the tests to see what’s failing.”',
      active: ['ctx', 'model', 'c-model'],
    },
    {
      title: '4 · ACT: the model requests a tool call',
      body: 'It replies not with prose but with a structured request: run_tests({}). stop_reason = "tool_use". The model itself executes nothing!',
      active: ['model', 'harness', 'c-model'],
    },
    {
      title: '5 · Guardrail check',
      body: 'Before running anything, the harness checks policy: is this tool allowed? Does it need human approval? run_tests is read-only → allowed.',
      active: ['guard', 'harness'],
    },
    {
      title: '6 · The tool runs in the environment',
      body: 'Your code executes pytest in a sandbox. This is the only moment the agent actually touches the world.',
      active: ['tool', 'env', 'c-tool', 'c-env'],
    },
    {
      title: '7 · OBSERVE: the result becomes new context',
      body: '“1 failed: test_parse_date — expected 2026-12-08, got 2026-08-12.” The harness appends this tool result to the history. Feedback from the environment = ground truth.',
      active: ['env', 'tool', 'harness', 'ctx', 'c-tool', 'c-env'],
    },
    {
      title: '8 · Check the stop conditions & budget',
      body: 'Step 1 of 25, 9K tokens used, no final answer yet → loop again. If any budget is blown, the harness stops gracefully instead.',
      active: ['budget', 'harness'],
    },
    {
      title: '9 · …and around again, until done',
      body: 'Next iterations: read the file → edit it → re-run tests → all green. When the model answers WITHOUT a tool call, the loop ends and the final answer goes back to the user.',
      active: ['model', 'harness', 'user', 'c-user', 'c-model'],
    },
  ]
  return (
    <FlowPlayer title="🔁 One turn of the agent loop, in slow motion" steps={steps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={430} label="Agent loop with user, harness, context, model, guardrail, tool, environment and budget">
          <IsoPlatform x={-2.1} y={-1.3} w={11.7} d={10.4} />
          <IsoConnector from={[0.9, 7.2, 0.7]} to={[1.9, 6.0, 0.7]} color="orange" bidirectional active={isActive('c-user')} dim={isDim('c-user')} />
          <IsoConnector from={[2.1, 4.9, 0.8]} to={[-0.4, 3.3, 0.7]} color="aqua" active={isActive('c-ctx')} dim={isDim('c-ctx')} />
          <IsoConnector from={[2.8, 4.8, 0.9]} to={[2.2, 1.6, 1.4]} color="violet" bidirectional active={isActive('c-model')} dim={isDim('c-model')} />
          <IsoConnector from={[3.2, 5.0, 0.7]} to={[5.9, 2.2, 0.7]} color="blue" bidirectional active={isActive('c-tool')} dim={isDim('c-tool')} />
          <IsoConnector from={[6.8, 1.3, 0.7]} to={[7.8, 0.3, 0.7]} color="green" bidirectional active={isActive('c-env')} dim={isDim('c-env')} />

          <IsoPerson x={0.5} y={7.6} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
          <IsoBlock x={1.85} y={4.85} z={0.25} w={1.3} d={1.3} h={0.6} color="violet" icon="🔁" label="Harness (loop)" active={isActive('harness')} dim={isDim('harness')} />
          <IsoDocs x={-1.6} y={2.2} z={0.25} count={4} label="Context" sublabel="system · tools · history" active={isActive('ctx')} dim={isDim('ctx')} />
          <IsoOrb x={2} y={1} z={1.1} r={0.65} icon="🧠" label="Model" labelPos="top" active={isActive('model')} dim={isDim('model')} />
          <IsoBlock x={4.05} y={3.05} z={0.25} w={0.9} d={0.9} h={1} color="red" glass icon="🛡️" label="Guardrail" active={isActive('guard')} dim={isDim('guard')} />
          <IsoBlock x={5.75} y={1.25} z={0.25} w={1} d={1} h={0.6} color="blue" icon="🧪" label="run_tests" active={isActive('tool')} dim={isDim('tool')} />
          <IsoServer x={7.7} y={-0.7} z={0.25} s={0.8} label="Environment" sublabel="repo + sandbox" active={isActive('env')} dim={isDim('env')} />
          <IsoBlock x={5.5} y={6.5} z={0.25} w={1} d={1} h={0.5} color="orange" icon="⏱️" label="Budget" sublabel="step 1 / 25" active={isActive('budget')} dim={isDim('budget')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/** The production loop: the same loop as LoopFlow, plus budgets, approvals, idempotent tools and checkpoints. */
export function HardenedLoopFlow() {
  const steps = [
    {
      title: '1 · Call the model (with retries)',
      body: 'The harness assembles context and calls the model. Transient API failures (429/5xx) are retried with backoff here — the model never sees them.',
      active: ['hub', 'model', 'c-model'],
    },
    {
      title: '2 · Charge the budget — before and after',
      body: 'Every response’s usage is added to the run’s meter: steps, tokens, dollars, wall-clock time. Over budget → stop gracefully with a summary of progress.',
      active: ['hub', 'budget', 'c-budget'],
    },
    {
      title: '3 · Policy gate on every tool call',
      body: 'Read-only calls pass. Risky ones (refunds, deletes, outbound email) pause the run and ask a human — the run is parked, not blocked in memory.',
      active: ['hub', 'human', 'c-human'],
    },
    {
      title: '4 · Execute tools safely',
      body: 'Validate arguments against the schema, run with a timeout and an idempotency key, cap the result size. Errors go back to the model as observations.',
      active: ['hub', 'tools', 'c-tools'],
    },
    {
      title: '5 · Checkpoint after every step',
      body: 'Persist messages + run state. If the process crashes, a new worker resumes from the last checkpoint instead of starting over (or repeating side effects).',
      active: ['hub', 'db', 'c-db'],
    },
    {
      title: '6 · Decide: continue, finish, or escalate',
      body: 'No tool call + verified result → done. Same call repeated / no progress → nudge or re-plan. Budget gone or still stuck → hand off to a human with the trace.',
      active: ['hub', 'model', 'budget', 'human', 'db', 'tools'],
    },
  ]
  return (
    <FlowPlayer title="🏗️ The production loop: same heartbeat, more safety rails" steps={steps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={430} label="A harness in the centre connected to the model, a budget meter, a human approver, tools and a checkpoint store">
          <IsoPlatform x={-0.8} y={-0.8} w={12.4} d={12.4} />
          <IsoConnector from={[4.6, 4.6, 0.9]} to={[2.2, 2.2, 1.1]} color="violet" bidirectional active={isActive('c-model')} dim={isDim('c-model')} />
          <IsoConnector from={[4.5, 5.6, 0.7]} to={[1.6, 7.6, 0.6]} color="orange" active={isActive('c-budget')} dim={isDim('c-budget')} />
          <IsoConnector from={[5.9, 5.3, 0.7]} to={[9.9, 4.6, 0.7]} color="red" bidirectional active={isActive('c-human')} dim={isDim('c-human')} />
          <IsoConnector from={[5.6, 4.4, 0.7]} to={[7.6, 1.4, 0.6]} color="blue" bidirectional active={isActive('c-tools')} dim={isDim('c-tools')} />
          <IsoConnector from={[5.2, 5.9, 0.6]} to={[5.2, 9.6, 0.6]} color="aqua" active={isActive('c-db')} dim={isDim('c-db')} />
          <IsoCylinder x={5.2} y={5.2} z={0.25} r={0.9} h={0.55} color="violet" icon="🔁" label="Harness" sublabel="your loop code" rings={1} active={isActive('hub')} dim={isDim('hub')} />
          <IsoOrb x={1.6} y={1.6} z={1.0} r={0.65} icon="🧠" label="Model" labelPos="top" active={isActive('model')} dim={isDim('model')} />
          <IsoBlock x={0.6} y={7.2} z={0.25} w={1.2} d={1} h={0.8} color="orange" icon="⏱️" label="Budget meter" sublabel="steps · tokens · $ · time" active={isActive('budget')} dim={isDim('budget')} />
          <IsoBlock x={7.4} y={0.2} z={0.25} w={1.2} d={1.2} h={0.6} color="blue" icon="🛠️" label="Tools" sublabel="validated · idempotent" active={isActive('tools')} dim={isDim('tools')} />
          <IsoPerson x={10.4} y={4.4} z={0.25} label="Human approver" sublabel="for risky actions" active={isActive('human')} dim={isDim('human')} />
          <IsoDatabase x={5.2} y={10.2} z={0.25} label="Checkpoint store" sublabel="resume after crash" active={isActive('db')} dim={isDim('db')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
