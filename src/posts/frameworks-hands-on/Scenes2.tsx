import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoCylinder,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
} from '@/kit'

/*
 * Screen-space placement helpers.
 * sx = horizontal position (x − y), sy = vertical position (x + y) in iso units.
 * A square platform of size N spans sx ∈ [−N, N], sy ∈ [0, 2N]; its middle row is sy = N.
 */
type V3 = [number, number, number]
const at = (sx: number, sy: number) => ({ x: (sy + sx) / 2, y: (sy - sx) / 2 })
/** back-corner position for a w×d block whose footprint is centred on (sx, sy) */
const blk = (sx: number, sy: number, w = 1, d = w) => {
  const c = at(sx, sy)
  return { x: c.x - w / 2, y: c.y - d / 2 }
}
const ctr = (sx: number, sy: number, z: number): V3 => {
  const c = at(sx, sy)
  return [c.x, c.y, z]
}

/* ───────────────────────── Raw SDK: the bare loop ───────────────────────── */
export function RawLoopScene() {
  return (
    <FlowPlayer
      title="🔨 The baseline: a hand-written loop"
      steps={[
        { title: 'Your loop sends the messages', body: 'The message list (system prompt + question) and the JSON Schema for both tools go to the model in one API call.', active: ['user', 'loop', 'llm', 'send'] },
        { title: 'The model asks for a tool', body: 'It replies with stop_reason = "tool_use" and a block like web_search({"query": "France population"}). The model never runs anything itself.', active: ['llm', 'send'] },
        { title: 'YOUR code runs the tool', body: 'You look the name up in a dict, call the Python function, catch errors, and wrap the output as a tool_result.', active: ['loop', 'search'] },
        { title: 'Append & repeat', body: 'The result is appended to the messages and the loop calls the model again. This time it asks for calculator("68600000/1000"), which your code runs too.', active: ['loop', 'llm', 'send', 'calc'] },
        { title: 'Final answer — or max_steps', body: 'When stop_reason is no longer "tool_use", the text is the answer. If the model keeps looping, max_steps stops it. Memory, tracing, retries: still on you.', active: ['loop', 'user'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={340} label="Your code's loop sends messages to the LLM, which requests tools that your code runs.">
          <IsoPlatform x={0} y={0} w={7} d={7} />
          <IsoConnector from={ctr(-4.4, 7, 0.6)} to={ctr(-2.2, 7, 0.6)} color="orange" bidirectional active={isActive('user')} dim={isDim('user')} />
          <IsoConnector from={ctr(0.1, 7, 0.7)} to={ctr(3.0, 7, 0.9)} color="violet" bidirectional active={isActive('send')} dim={isDim('send')} />
          <IsoConnector from={ctr(-1.4, 8.3, 0.5)} to={ctr(-2.6, 10.2, 0.5)} color="blue" active={isActive('search')} dim={isDim('search')} />
          <IsoConnector from={ctr(-0.6, 8.3, 0.5)} to={ctr(1.6, 10.2, 0.5)} color="aqua" active={isActive('calc')} dim={isDim('calc')} />
          <IsoPerson {...at(-5, 7)} z={0.25} label="User" active={isActive('user')} dim={isDim('user')} />
          <IsoBlock {...blk(-1, 7, 1.4)} z={0.25} w={1.4} d={1.4} h={0.9} color="orange" icon="🔁" label="your for-loop" active={isActive('loop')} dim={isDim('loop')} />
          <IsoOrb {...at(4, 7)} z={0.7} r={0.6} icon="🧠" label="LLM API" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock {...blk(-2.8, 10.6)} z={0.25} h={0.6} color="blue" icon="🔎" label="web_search" active={isActive('search')} dim={isDim('search')} />
          <IsoBlock {...blk(1.8, 10.6)} z={0.25} h={0.6} color="aqua" icon="🧮" label="calculator" active={isActive('calc')} dim={isDim('calc')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ───────────────────────── LangGraph ───────────────────────── */
export function LangGraphScene() {
  return (
    <FlowPlayer
      title="🕸️ LangGraph: the agent as a graph"
      steps={[
        { title: 'START → agent', body: 'invoke() puts the user message into the State and enters the graph at START, which has one edge to the "agent" node.', active: ['start', 'agent', 'e1'] },
        { title: 'Conditional edge: tools or END?', body: 'After the agent node, tools_condition looks at the last message. Tool calls → go to "tools". No tool calls → go to END.', active: ['agent', 'cond', 'tools'] },
        { title: 'tools → agent (the loop)', body: 'ToolNode runs every tool call and appends ToolMessages to the State. A normal edge sends control back to "agent". The agent loop is just a cycle in the graph.', active: ['tools', 'agent', 'e2'] },
        { title: 'Checkpoint after every step', body: 'After each step the checkpointer saves the whole State under your thread_id. That gives you memory between invokes, crash recovery and time-travel debugging.', active: ['ckpt', 'agent', 'tools'] },
        { title: 'interrupt(): pause for a human', body: 'A node can call interrupt(payload). The run stops with its state saved; you resume — minutes or days later — with Command(resume=...).', active: ['human', 'ckpt'] },
        { title: 'agent → END', body: 'When the model answers without tool calls, the conditional edge routes to END and invoke() returns the final State.', active: ['agent', 'end', 'e3'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={380} label="LangGraph graph: START, agent node, tools node, END, with a checkpointer underneath and a human for interrupts.">
          <IsoPlatform x={0} y={0} w={8} d={8} />
          <IsoConnector from={ctr(-5.4, 6.4, 0.45)} to={ctr(-2.5, 6.4, 0.6)} color="ink" active={isActive('e1')} dim={isDim('e1')} />
          <IsoConnector from={ctr(-0.4, 5.6, 0.9)} to={ctr(3.4, 5.6, 0.9)} color="blue" label="tool calls?" active={isActive('cond')} dim={isDim('cond')} />
          <IsoConnector from={ctr(3.4, 7.0, 0.5)} to={ctr(-0.4, 7.0, 0.5)} color="blue" active={isActive('e2')} dim={isDim('e2')} />
          <IsoConnector from={ctr(-1.6, 8.0, 0.4)} to={ctr(-1.6, 11.2, 0.4)} color="violet" label="done → END" active={isActive('e3')} dim={isDim('e3')} />
          <IsoConnector from={ctr(4.6, 8.0, 0.3)} to={ctr(4.0, 10.9, 0.5)} color="aqua" bidirectional active={isActive('ckpt')} dim={isDim('ckpt')} />
          <IsoConnector from={ctr(-4.6, 10.6, 0.6)} to={ctr(2.9, 11.9, 0.5)} color="orange" dashed active={isActive('human')} dim={isDim('human')} label="Command(resume=…)" />
          <IsoBlock {...blk(-6, 6.4, 0.8)} z={0.25} w={0.8} d={0.8} h={0.4} color="slate" label="START" active={isActive('start')} dim={isDim('start')} />
          <IsoBlock {...blk(-1.5, 6.4, 1.4)} z={0.25} w={1.4} d={1.4} h={0.9} color="violet" icon="🧠" label='"agent" node' active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock {...blk(4.5, 6.4, 1.4)} z={0.25} w={1.4} d={1.4} h={0.9} color="blue" icon="🛠️" label='"tools" (ToolNode)' active={isActive('tools')} dim={isDim('tools')} />
          <IsoBlock {...blk(-1.6, 12, 0.8)} z={0.25} w={0.8} d={0.8} h={0.4} color="slate" label="END" active={isActive('end')} dim={isDim('end')} />
          <IsoCylinder {...at(4.0, 12)} z={0.25} r={0.55} h={0.7} rings={2} color="aqua" label="checkpointer" sublabel="state per thread_id" active={isActive('ckpt')} dim={isDim('ckpt')} />
          <IsoPerson {...at(-5.2, 10.4)} z={0.25} label="human" active={isActive('human')} dim={isDim('human')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ───────────────────────── OpenAI Agents SDK ───────────────────────── */
export function OpenAIScene() {
  return (
    <FlowPlayer
      title="🟢 OpenAI Agents SDK: Runner, guardrails, handoffs"
      steps={[
        { title: 'Runner.run(agent, input, session=…)', body: 'The Runner owns the loop. It loads earlier turns from the Session, then starts with your first agent.', active: ['input', 'session', 'agent'] },
        { title: 'Input guardrail', body: 'Guardrail functions check the user input (by default in parallel with the model). If one trips, the run raises InputGuardrailTripwireTriggered — nothing leaks out.', active: ['inguard', 'input'] },
        { title: 'Agent + tools', body: 'The Agent (instructions + tools + output_type) calls the model; the Runner executes your @function_tool functions and feeds results back until the model is done.', active: ['agent', 'tools'] },
        { title: 'Handoff', body: 'If the agent has handoffs, the model can call transfer_to_<agent>. The Runner switches the active agent and the conversation continues with the specialist.', active: ['agent', 'handoff'] },
        { title: 'Output guardrail → final_output', body: 'The last agent’s output is validated against output_type and the output guardrails, then returned as result.final_output.', active: ['outguard', 'out', 'handoff'] },
        { title: 'Tracing, for free', body: 'Every model call, tool call, guardrail and handoff becomes a span in a trace you can open in the OpenAI dashboard (or export elsewhere).', active: ['trace'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={380} label="OpenAI Agents SDK: input, input guardrail, agent with tools, handoff to a specialist, output guardrail and final output, with a session store and tracing.">
          <IsoPlatform x={0} y={0} w={9} d={9} color="#e3f3e6" />
          <IsoConnector from={ctr(-7, 9, 0.5)} to={ctr(-5.0, 9, 0.5)} color="ink" active={isActive('inguard')} dim={isDim('inguard')} />
          <IsoConnector from={ctr(-4.0, 9, 0.5)} to={ctr(-2.4, 9, 0.5)} color="ink" active={isActive('agent')} dim={isDim('agent')} />
          <IsoConnector from={ctr(-1.6, 8.0, 0.9)} to={ctr(-1.6, 5.6, 0.6)} color="blue" bidirectional active={isActive('tools')} dim={isDim('tools')} />
          <IsoConnector from={ctr(-0.4, 9, 0.7)} to={ctr(1.4, 9, 0.7)} color="orange" label="handoff" active={isActive('handoff')} dim={isDim('handoff')} />
          <IsoConnector from={ctr(3.0, 9, 0.5)} to={ctr(4.3, 9, 0.5)} color="ink" active={isActive('outguard')} dim={isDim('outguard')} />
          <IsoConnector from={ctr(5.6, 9, 0.5)} to={ctr(6.9, 9, 0.4)} color="ink" active={isActive('out')} dim={isDim('out')} />
          <IsoConnector from={ctr(-4.2, 12.6, 0.5)} to={ctr(-2.0, 10.1, 0.5)} color="aqua" dashed bidirectional active={isActive('session')} dim={isDim('session')} />
          <IsoPerson {...at(-7.6, 9)} z={0.25} label="input" active={isActive('input')} dim={isDim('input')} />
          <IsoBlock {...blk(-4.5, 9, 0.8)} z={0.25} w={0.8} d={0.8} h={1.2} color="red" icon="🚧" label="input guardrail" labelPos="top" active={isActive('inguard')} dim={isDim('inguard')} />
          <IsoAgent {...blk(-1.4, 9, 1.1)} z={0.25} s={1.1} color="green" label="Agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock {...blk(-1.6, 4.8)} z={0.25} h={0.5} color="blue" icon="🛠️" label="@function_tool" labelPos="top" active={isActive('tools')} dim={isDim('tools')} />
          <IsoAgent {...blk(2.2, 9, 0.9)} z={0.25} s={0.9} color="orange" label="specialist" active={isActive('handoff')} dim={isDim('handoff')} />
          <IsoBlock {...blk(5.0, 9, 0.8)} z={0.25} w={0.8} d={0.8} h={1.2} color="red" icon="🚧" label="output guardrail" labelPos="top" active={isActive('outguard')} dim={isDim('outguard')} />
          <IsoDocs {...blk(7.4, 9, 0.8)} z={0.25} s={0.8} label="final_output" active={isActive('out')} dim={isDim('out')} />
          <IsoCylinder {...at(-4.6, 13.2)} z={0.25} r={0.5} h={0.7} rings={2} color="aqua" label="Session" active={isActive('session')} dim={isDim('session')} />
          <IsoBlock {...blk(1.8, 13.4, 1.4)} z={0.25} w={1.4} d={1.0} h={0.4} color="pink" icon="🔭" label="trace + spans" active={isActive('trace')} dim={isDim('trace')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ───────────────────────── Claude Agent SDK ───────────────────────── */
export function ClaudeScene() {
  return (
    <FlowPlayer
      title="🟠 Claude Agent SDK: the Claude Code harness as a library"
      steps={[
        { title: 'query(prompt, options)', body: 'Your Python/TS app calls query(). The SDK starts the Claude Code agent harness and streams messages back to you as an async iterator.', active: ['app', 'harness'] },
        { title: 'Built-in tools', body: 'The harness already knows how to Read/Write/Edit files, run Bash, Grep, search and fetch the web. You choose which exist with tools=[…] and pre-approve with allowed_tools.', active: ['harness', 'builtin'] },
        { title: 'Your tools = an in-process MCP server', body: '@tool functions are bundled with create_sdk_mcp_server(). The model sees them as mcp__research__web_search — the same protocol as any external MCP server, but running inside your process.', active: ['harness', 'mcp'] },
        { title: 'Hooks', body: 'PreToolUse / PostToolUse / Stop… hooks are your callbacks at lifecycle points: log, block a dangerous command, or add context — deterministic code, not prompts.', active: ['hooks', 'harness'] },
        { title: 'Subagents', body: 'Define helpers with AgentDefinition. The main agent delegates through the Agent tool; each subagent gets its own fresh context and returns only a summary.', active: ['sub', 'harness'] },
        { title: 'Compaction & result', body: 'Long runs are compacted automatically as the context fills. Finally a ResultMessage arrives with the answer, cost and usage.', active: ['app', 'harness'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={390} label="Claude Agent SDK: your app calls query(); the harness holds the loop and built-in tools and connects to an in-process MCP server, hooks and subagents.">
          <IsoPlatform x={0} y={0} w={9} d={9} color="#fde3d3" />
          <IsoConnector from={ctr(-6.2, 8.4, 0.6)} to={ctr(-3.9, 8.8, 0.5)} color="orange" bidirectional label="query()" active={isActive('app')} dim={isDim('app')} />
          <IsoConnector from={ctr(2.6, 7.2, 0.5)} to={ctr(5.4, 6.2, 0.6)} color="violet" bidirectional active={isActive('mcp')} dim={isDim('mcp')} />
          <IsoConnector from={ctr(2.6, 10.8, 0.5)} to={ctr(5.3, 11.6, 0.5)} color="red" active={isActive('hooks')} dim={isDim('hooks')} />
          <IsoConnector from={ctr(-2.6, 10.8, 0.5)} to={ctr(-5.0, 11.8, 0.5)} color="green" active={isActive('sub')} dim={isDim('sub')} />
          <IsoBlock {...blk(-7, 8, 1.1)} z={0.25} w={1.1} d={1.1} h={0.7} color="slate" icon="🐍" label="your app" active={isActive('app')} dim={isDim('app')} />
          <IsoBlock {...blk(0, 9, 4)} z={0.25} w={4} d={4} h={0.25} color="orange" labelPos="none" active={isActive('harness')} dim={isDim('harness')} />
          <IsoOrb {...at(0, 7.6)} z={0.7} r={0.55} icon="🧠" color="orange" dim={isDim('harness')} active={isActive('harness')} />
          <IsoBlock {...blk(-1.2, 10.7, 0.6)} z={0.5} w={0.6} d={0.6} h={0.4} color="white" icon="📄" dim={isDim('builtin')} active={isActive('builtin')} />
          <IsoBlock {...blk(0, 10.7, 0.6)} z={0.5} w={0.6} d={0.6} h={0.4} color="white" icon="💻" dim={isDim('builtin')} active={isActive('builtin')} label="built-in tools" />
          <IsoBlock {...blk(1.2, 10.7, 0.6)} z={0.5} w={0.6} d={0.6} h={0.4} color="white" icon="🌐" dim={isDim('builtin')} active={isActive('builtin')} />
          <IsoLabel {...at(0, 4.6)} z={0.3} text="Claude Code harness" sub="loop · context · permissions" variant="dark" />
          <IsoBlock {...blk(6.2, 6, 1.3)} z={0.25} w={1.3} d={1.3} h={0.8} color="violet" icon="🔌" label="in-process MCP" sublabel="web_search · calculator" labelPos="top" active={isActive('mcp')} dim={isDim('mcp')} />
          <IsoBlock {...blk(6.0, 12, 1.1)} z={0.25} w={1.1} d={1.1} h={0.5} color="red" icon="🪝" label="hooks" active={isActive('hooks')} dim={isDim('hooks')} />
          <IsoAgent {...blk(-5.8, 12.2, 0.85)} z={0.25} s={0.85} color="green" label="subagent" active={isActive('sub')} dim={isDim('sub')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ───────────────────────── Google ADK ───────────────────────── */
export function ADKScene() {
  return (
    <IsoScene unit={38} maxHeight={360} label="Google ADK: a Runner connects the agent to a SessionService and streams events; tools hang off the agent; workflow agents compose sub-agents.">
      <IsoPlatform x={0} y={0} w={8} d={8} color="#d8e8fb" />
      <IsoConnector from={ctr(-5.4, 8, 0.6)} to={ctr(-2.4, 8, 0.6)} color="blue" bidirectional label="events" />
      <IsoConnector from={ctr(-1.2, 9.4, 0.4)} to={ctr(-1.2, 11.6, 0.4)} color="aqua" bidirectional />
      <IsoConnector from={ctr(-0.3, 7.4, 0.7)} to={ctr(3.6, 5.4, 0.5)} color="ink" />
      <IsoConnector from={ctr(-0.3, 8.6, 0.7)} to={ctr(3.6, 10.6, 0.5)} color="ink" />
      <IsoPerson {...at(-6, 8)} z={0.25} label="run_async()" />
      <IsoAgent {...blk(-1.2, 8, 1.1)} z={0.25} s={1.1} color="blue" label="Agent (LlmAgent)" labelPos="top" />
      <IsoCylinder {...at(-1.2, 12.4)} z={0.25} r={0.5} h={0.6} rings={2} color="aqua" label="SessionService" />
      <IsoBlock {...blk(4.4, 5.2, 1.1)} z={0.25} w={1.1} d={1.1} h={0.6} color="yellow" icon="🛠️" label="function tools" labelPos="top" />
      <IsoBlock {...blk(4.4, 10.8, 1.1)} z={0.25} w={1.1} d={1.1} h={0.6} color="green" icon="🔎" label="google_search" />
      <IsoLabel {...at(-5.2, 12.4)} z={0.25} text="Workflow agents" sub="Sequential · Parallel · Loop" />
    </IsoScene>
  )
}

/* ───────────────────────── Mastra ───────────────────────── */
export function MastraScene() {
  return (
    <IsoScene unit={38} maxHeight={330} label="Mastra: a Mastra instance registers agents, tools, workflows and memory, with a local Studio playground.">
      <IsoPlatform x={0} y={0} w={7} d={7} color="#cff1e6" />
      <IsoConnector from={ctr(-4.2, 7, 0.5)} to={ctr(-2.2, 7, 0.5)} color="aqua" />
      <IsoConnector from={ctr(-0.6, 6.3, 0.6)} to={ctr(2.4, 4.6, 0.5)} color="aqua" />
      <IsoConnector from={ctr(-0.6, 7.7, 0.6)} to={ctr(2.4, 9.6, 0.5)} color="aqua" />
      <IsoConnector from={ctr(0.2, 7, 0.6)} to={ctr(4.6, 7, 0.5)} color="aqua" />
      <IsoBlock {...blk(-5, 7, 1.1)} z={0.25} w={1.1} d={1.1} h={0.6} color="slate" icon="🟦" label="TS app" />
      <IsoAgent {...blk(-1.2, 7, 1)} z={0.25} s={1} color="aqua" label="Agent" labelPos="top" />
      <IsoBlock {...blk(3, 4.2, 1.1)} z={0.25} w={1.1} d={1.1} h={0.6} color="yellow" icon="🛠️" label="createTool (zod)" labelPos="top" />
      <IsoBlock {...blk(3, 10, 1.1)} z={0.25} w={1.1} d={1.1} h={0.6} color="violet" icon="🧩" label="workflows" />
      <IsoCylinder {...at(5.4, 7)} z={0.25} r={0.5} h={0.6} rings={2} color="aqua" label="memory" />
      <IsoBlock {...blk(-1.4, 11, 1.2)} z={0.25} w={1.2} d={1.0} h={0.4} color="pink" icon="🎮" label="Studio playground" />
    </IsoScene>
  )
}
