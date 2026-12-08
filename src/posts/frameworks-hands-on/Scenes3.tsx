import { FlowPlayer, IsoAgent, IsoBlock, IsoConnector, IsoDatabase, IsoOrb, IsoPerson, IsoPlatform, IsoScene } from '@/kit'

/* Screen-space helpers: sx = x − y (horizontal), sy = x + y (vertical). */
type V3 = [number, number, number]
const at = (sx: number, sy: number) => ({ x: (sy + sx) / 2, y: (sy - sx) / 2 })
const blk = (sx: number, sy: number, w = 1, d = w) => {
  const c = at(sx, sy)
  return { x: c.x - w / 2, y: c.y - d / 2 }
}
const ctr = (sx: number, sy: number, z: number): V3 => {
  const c = at(sx, sy)
  return [c.x, c.y, z]
}

/** The same research agent, hardened: what surrounds the framework in production. */
export function HardenedAgentScene() {
  return (
    <FlowPlayer
      title="🏭 The research agent, hardened for production"
      steps={[
        {
          title: '1 · Request in, stream open',
          body: 'The UI calls your API with a user_id and a thread_id (one per conversation) and opens an SSE/WebSocket stream. Authentication, rate limits and SSE live here — never inside the agent.',
          active: ['user', 'api', 'c-user'],
        },
        {
          title: '2 · Load state by thread_id',
          body: 'The agent runtime is stateless; it loads the conversation/run state from a real database (PostgresSaver, SQLAlchemySession, DatabaseSessionService, Cosmos…). Any replica can serve any request.',
          active: ['api', 'runtime', 'db', 'c-db', 'c-api'],
        },
        {
          title: '3 · Model calls, with limits & fallbacks',
          body: 'Every model call passes through hard limits (max turns, tool calls, tokens, dollars) and a fallback model for provider outages. These live in framework middleware/options — not in the prompt.',
          active: ['runtime', 'llm', 'guard', 'c-llm'],
        },
        {
          title: '4 · Tools: scoped, lazy, sandboxed',
          body: 'Tools come through an MCP gateway with an allow-list and lazy loading; anything that executes code or touches files runs in a sandbox; risky writes pause for human approval (interrupt / hook / guardrail).',
          active: ['runtime', 'tools', 'sandbox', 'c-tools', 'c-sbx'],
        },
        {
          title: '5 · Checkpoint + trace every step',
          body: 'After each step the state is checkpointed (so a crash resumes instead of restarting) and an OpenTelemetry span goes to your collector: prompt hash, tokens, latency, cost, tool I/O (redacted where needed).',
          active: ['runtime', 'db', 'otel', 'c-db', 'c-otel'],
        },
        {
          title: '6 · Crash? Another replica resumes',
          body: 'If the pod dies mid-run, a retry hits another replica, which reloads the last checkpoint and continues. Side-effecting tools must be idempotent so the replayed step can’t double-send.',
          active: ['api', 'runtime', 'db', 'user', 'c-api', 'c-db', 'c-user'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={32} maxHeight={440} label="User → API → stateless agent runtime, connected to a checkpoint database, an LLM behind a limits guard, an MCP tool gateway with a sandbox, and an OpenTelemetry collector.">
          <IsoPlatform x={0} y={0} w={10} d={10} />

          <IsoConnector from={ctr(-7.8, 10, 0.6)} to={ctr(-5.2, 10, 0.6)} color="orange" bidirectional active={isActive('c-user')} dim={isDim('c-user')} />
          <IsoConnector from={ctr(-3.6, 10, 0.6)} to={ctr(-0.6, 10, 0.7)} color="orange" bidirectional active={isActive('c-api')} dim={isDim('c-api')} />
          <IsoConnector from={ctr(0, 11.2, 0.5)} to={ctr(-2.2, 14.6, 0.5)} color="aqua" bidirectional active={isActive('c-db')} dim={isDim('c-db')} />
          <IsoConnector from={ctr(1.0, 9.0, 0.8)} to={ctr(4.9, 7.2, 1.0)} color="violet" bidirectional active={isActive('c-llm')} dim={isDim('c-llm')} />
          <IsoConnector from={ctr(1.0, 11.0, 0.6)} to={ctr(3.8, 12.8, 0.6)} color="blue" bidirectional active={isActive('c-tools')} dim={isDim('c-tools')} />
          <IsoConnector from={ctr(5.0, 12.6, 0.5)} to={ctr(6.8, 12.4, 0.5)} color="slate" active={isActive('c-sbx')} dim={isDim('c-sbx')} />
          <IsoConnector from={ctr(-0.4, 8.8, 0.6)} to={ctr(-1.4, 4.0, 0.6)} color="pink" active={isActive('c-otel')} dim={isDim('c-otel')} />

          <IsoPerson {...at(-8.6, 10)} z={0.25} label="User / UI" active={isActive('user')} dim={isDim('user')} />
          <IsoBlock {...blk(-4.4, 10, 1.1)} z={0.25} w={1.1} d={1.1} h={0.7} color="orange" icon="🚪" label="API" active={isActive('api')} dim={isDim('api')} />
          <IsoAgent {...at(0.2, 10)} z={0.25} label="Agent runtime" active={isActive('runtime')} dim={isDim('runtime')} />
          <IsoDatabase {...at(-2.6, 15.4)} z={0.25} label="Checkpoints / sessions" active={isActive('db')} dim={isDim('db')} />
          <IsoOrb {...at(5.8, 6.8)} z={1.0} r={0.55} icon="🧠" color="violet" label="LLM (+ fallback)" active={isActive('llm')} dim={isDim('llm')} />
          <IsoBlock {...blk(2.4, 5.4, 0.8)} z={0.25} w={0.8} d={0.8} h={0.5} color="red" icon="⛔" label="Limits" active={isActive('guard')} dim={isDim('guard')} />
          <IsoBlock {...blk(4.4, 13.4, 1.1)} z={0.25} w={1.1} d={1.1} h={0.8} color="blue" icon="🧰" label="MCP gateway" sublabel="allow-list · lazy" active={isActive('tools')} dim={isDim('tools')} />
          <IsoBlock {...blk(7.4, 12.4, 0.9)} z={0.25} w={0.9} d={0.9} h={0.7} glass color="slate" icon="📦" label="Sandbox" active={isActive('sandbox')} dim={isDim('sandbox')} />
          <IsoBlock {...blk(-1.6, 3.0, 1)} z={0.25} w={1} d={1} h={0.6} color="pink" icon="🔭" label="OTel collector" active={isActive('otel')} dim={isDim('otel')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
