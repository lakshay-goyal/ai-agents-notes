import { FlowPlayer, IsoBlock, IsoConnector, IsoCylinder, IsoLabel, IsoOrb, IsoPerson, IsoPlatform, IsoScene, IsoServer, IsoText } from '@/kit'

/** "What does a framework actually give you?" — the LLM in the middle, the six services around it. */
export function FrameworkGivesScene() {
  return (
    <FlowPlayer
      title="🧰 What a framework wraps around the model"
      steps={[
        { title: 'Raw SDK: just you and the model', body: 'With a raw provider SDK you get exactly one thing: "send messages, get a reply". Everything else — the loop, tool plumbing, memory, logs — is code you write. That is ~150 lines for a toy agent, and thousands for a production one.', active: ['llm', 'you'] },
        { title: '1 · The loop', body: 'Call the model → if it asked for tools, run them → feed results back → repeat until it answers or you hit max steps. Every framework ships this "ReAct loop" so you never write the while-loop again.', active: ['llm', 'loop'] },
        { title: '2 · Tools', body: 'Turn a normal Python/TS function into a tool: the framework reads its signature + docstring, generates the JSON Schema, validates the model’s arguments, runs it (often in parallel) and formats the result. Most also speak MCP.', active: ['tools', 'llm'] },
        { title: '3 · State & memory', body: 'Keep the conversation history between turns (sessions / threads), and optionally long-term memory across conversations. Graph frameworks keep a typed state object that every step reads and writes.', active: ['state', 'llm'] },
        { title: '4 · Tracing', body: 'Every LLM call and tool call becomes a span you can inspect in a UI — prompts, arguments, tokens, latency. This alone saves hours of print-debugging.', active: ['trace'] },
        { title: '5 · Durability', body: 'Checkpoint state after every step so a crashed or paused run (e.g. waiting a day for human approval) resumes exactly where it stopped.', active: ['durable', 'state'] },
        { title: '6 · Multi-agent & handoffs', body: 'Primitives for agents calling agents: handoffs, sub-agents, crews, graphs of agents. Handy — but the thing you need least often.', active: ['multi'] },
        { title: 'The full kit', body: 'All six together are what you are "buying" with a framework. The price: you learn its abstractions, and when something breaks you debug through its code instead of yours.', active: ['llm', 'loop', 'tools', 'state', 'trace', 'durable', 'multi'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={420} label="The LLM orb in the middle surrounded by six framework services: loop, tools, state, tracing, durability, multi-agent.">
          <IsoPlatform x={0} y={0} w={10} d={7} />
          <IsoText x={0.3} y={6.75} z={0.25} text="FRAMEWORK" size={13} color="#b9ae9c" />
          <IsoConnector from={[1.3, 3.5, 0.7]} to={[3.9, 3.5, 0.9]} color="orange" active={isActive('you')} dim={isDim('you') && isDim('loop')} />
          <IsoConnector from={[5.4, 3.5, 0.9]} to={[7.6, 1.8, 0.7]} color="blue" active={isActive('tools')} dim={isDim('tools')} />
          <IsoConnector from={[4.7, 4.2, 0.9]} to={[4.7, 5.6, 0.6]} color="aqua" active={isActive('state')} dim={isDim('state')} />
          <IsoConnector from={[5.4, 4.0, 0.9]} to={[7.6, 5.4, 0.7]} color="pink" active={isActive('trace')} dim={isDim('trace')} />
          <IsoPerson x={0.9} y={3.5} z={0.25} label="Your code" active={isActive('you')} dim={isDim('you')} />
          <IsoOrb x={4.65} y={3.5} z={0.8} r={0.7} icon="🧠" color="violet" label="LLM" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock x={2.6} y={0.8} z={0.25} w={1.6} d={1.1} h={0.5} color="orange" topText="LOOP" icon="🔁" label="Agent loop" active={isActive('loop')} dim={isDim('loop')} />
          <IsoBlock x={7.6} y={1.2} z={0.25} w={1.2} d={1.2} h={0.9} color="blue" icon="🛠️" label="Tools + MCP" active={isActive('tools')} dim={isDim('tools')} />
          <IsoCylinder x={4.7} y={6.1} z={0.25} r={0.55} h={0.8} rings={2} color="aqua" label="State & memory" active={isActive('state')} dim={isDim('state')} />
          <IsoBlock x={7.6} y={4.8} z={0.25} w={1.2} d={1.2} h={0.6} color="pink" icon="🔭" label="Tracing" active={isActive('trace')} dim={isDim('trace')} />
          <IsoServer x={1.8} y={5.4} z={0.25} s={0.9} units={2} color="ink" label="Checkpoints" active={isActive('durable')} dim={isDim('durable')} />
          <IsoBlock x={5.4} y={0.5} z={0.25} w={1.1} d={1.1} h={0.7} color="green" icon="👥" label="Multi-agent" active={isActive('multi')} dim={isDim('multi')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/** Managed platform: your agent code inside a cloud runtime with services around it. */
export function ManagedPlatformScene() {
  return (
    <IsoScene unit={38} maxHeight={380} label="A managed agent platform: your agent container runs in a cloud runtime, surrounded by memory, identity, tool gateway, sandboxes and observability services.">
      <IsoPlatform x={0} y={0} w={11} d={6.5} color="#fcecc2" />
      <IsoText x={0.3} y={6.25} z={0.25} text="MANAGED PLATFORM (e.g. AgentCore, Agent Engine)" size={11} color="#b08a2e" />
      <IsoBlock x={4.2} y={2.2} z={0.25} w={2.4} d={2} h={0.2} color="yellow" label="Runtime" sublabel="serverless, per-session microVMs" />
      <IsoBlock x={4.9} y={2.6} z={0.45} w={1} d={1} h={1.1} glass color="blue" icon="🤖" />
      <IsoConnector from={[5.4, 3.1, 1]} to={[2.3, 1.2, 0.8]} color="aqua" dashed />
      <IsoConnector from={[5.4, 3.1, 1]} to={[8.7, 1.2, 0.8]} color="blue" dashed />
      <IsoConnector from={[5.4, 3.1, 1]} to={[9.2, 4.7, 0.7]} color="pink" dashed />
      <IsoConnector from={[5.4, 3.1, 1]} to={[1.9, 4.7, 0.7]} color="violet" dashed />
      <IsoCylinder x={2} y={1.0} z={0.25} r={0.5} h={0.8} rings={2} color="aqua" label="Memory" />
      <IsoBlock x={8.3} y={0.6} z={0.25} w={1} d={1} h={0.8} color="blue" icon="🚪" label="Tool gateway" />
      <IsoBlock x={8.7} y={4.3} z={0.25} w={1} d={1} h={0.6} color="pink" icon="🔭" label="Observability" />
      <IsoBlock x={1.4} y={4.3} z={0.25} w={1} d={1} h={0.6} color="violet" icon="🪪" label="Identity" />
      <IsoBlock x={5.3} y={0.2} z={0.25} w={1} d={0.8} h={0.5} color="slate" icon="🌐" label="Browser / code sandbox" labelPos="top" />
      <IsoLabel x={5.4} y={3.1} z={2.6} text="your agent (any framework)" variant="dark" />
    </IsoScene>
  )
}
