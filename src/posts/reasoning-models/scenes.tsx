import { FlowPlayer, IsoAgent, IsoBlock, IsoConnector, IsoDatabase, IsoDocs, IsoLabel, IsoOrb, IsoPerson, IsoPlatform, IsoScene, IsoServer } from '@/kit'

/*
 * Layout in SCREEN units: u = right, v = down. Converted to iso floor coords:
 *   x = v + u/√3,  y = v − u/√3     (so screen-x ∝ u, screen-y ∝ v)
 */
const S3 = Math.sqrt(3)
type P3 = [number, number, number]
const cx = (u: number, v: number) => v + u / S3
const cy = (u: number, v: number) => v - u / S3
const pt = (u: number, v: number, z = 0.6): P3 => [cx(u, v), cy(u, v), z]
/** top-left corner for a w×d object centred on screen point (u, v) */
const at = (u: number, v: number, w = 1, d = 1) => ({ x: cx(u, v) - w / 2, y: cy(u, v) - d / 2 })
/** centre point (for orbs / cylinders / databases) */
const ctr = (u: number, v: number) => ({ x: cx(u, v), y: cy(u, v) })

/* ------------------------------ 1. Fast model vs thinking model ------------------------------ */
export function FastVsThinkScene() {
  const top = -2.2
  const bot = 2.2
  const thoughts = [6.6, 8.0, 9.4]
  return (
    <IsoScene unit={38} maxHeight={430} label="Two lanes: a fast model goes straight from prompt to answer; a thinking model writes several hidden reasoning blocks before answering">
      <IsoPlatform {...at(4.2, top, 1.9, 1.9)} w={1.9} d={1.9} />
      <IsoPlatform {...at(4.2, bot, 1.9, 1.9)} w={1.9} d={1.9} />

      {/* lane A: fast */}
      <IsoConnector from={pt(0.6, top, 0.5)} to={pt(3.4, top, 0.9)} color="orange" />
      <IsoConnector from={pt(5.0, top, 0.9)} to={pt(11.4, top, 0.5)} color="green" packets={1} />
      <IsoBlock {...at(0, top, 0.9, 0.9)} w={0.9} d={0.9} h={0.5} color="white" icon="❓" label="prompt" />
      <IsoOrb {...ctr(4.2, top)} z={0.6} r={0.6} color="blue" icon="⚡" label="fast model" sublabel="answers right away" />
      <IsoBlock {...at(12.0, top, 0.9, 0.9)} w={0.9} d={0.9} h={0.5} color="green" icon="💬" label="answer" sublabel="~1 s · few tokens" />

      {/* lane B: thinking */}
      <IsoConnector from={pt(0.6, bot, 0.5)} to={pt(3.4, bot, 0.9)} color="orange" />
      <IsoConnector from={pt(5.0, bot, 0.9)} to={pt(11.4, bot, 0.5)} via={thoughts.map((u) => pt(u, bot, 0.6))} color="violet" packets={3} duration={4} />
      <IsoBlock {...at(0, bot, 0.9, 0.9)} w={0.9} d={0.9} h={0.5} color="white" icon="❓" label="prompt" />
      <IsoOrb {...ctr(4.2, bot)} z={0.6} r={0.6} color="violet" icon="🧠" label="reasoning model" sublabel="thinks first" />
      {thoughts.map((u, i) => (
        <IsoBlock key={u} {...at(u, bot, 0.6, 0.6)} z={0} w={0.6} d={0.6} h={0.45 + i * 0.2} color="violet" glass icon="💭" labelPos={i === 1 ? 'top' : 'none'} label={i === 1 ? 'hidden thinking tokens' : undefined} sublabel={i === 1 ? 'try · check · backtrack' : undefined} />
      ))}
      <IsoBlock {...at(12.0, bot, 0.9, 0.9)} w={0.9} d={0.9} h={0.5} color="green" icon="✅" label="answer" sublabel="10 s+ · many tokens" />
    </IsoScene>
  )
}

/* ------------------------------ 2. How reasoning is trained (RL with verifiable rewards) ------------------------------ */
export function RLTrainingFlow() {
  const attempts = [-2.7, -0.9, 0.9, 2.7]
  const correct = [false, true, false, true]
  return (
    <FlowPlayer
      title="🏋️ How a model learns to think: reinforcement learning on checkable problems"
      steps={[
        {
          title: 'Start with problems whose answers can be checked',
          body: 'Maths with a known final number, code with unit tests, puzzles with a verifiable solution. No one writes the reasoning; only the final answer can be checked.',
          active: ['problems', 'model'],
        },
        {
          title: 'The model tries several times',
          body: 'For each problem it samples a group of attempts. Each attempt is a long, free-form chain of thought followed by a final answer.',
          active: ['model', 'a0', 'a1', 'a2', 'a3'],
        },
        {
          title: 'A verifier grades only the final answer',
          body: 'A program (not a human) checks each answer: tests pass or fail, the number matches or doesn’t. Attempts 2 and 4 are right; 1 and 3 are wrong.',
          active: ['a0', 'a1', 'a2', 'a3', 'verifier'],
        },
        {
          title: 'Reward the winners, update the model',
          body: 'Attempts that beat the group average are made more likely, worse ones less likely (this is GRPO, the algorithm DeepSeek-R1 used). Whatever the winning chains did, like checking work or backtracking, gets reinforced.',
          active: ['verifier', 'update', 'model'],
        },
        {
          title: 'Repeat millions of times: thinking emerges',
          body: 'Nobody taught it to say “wait, let me re-check”. Those habits appear because they earn reward. Chains get longer as the model discovers that more thinking solves more problems.',
          active: ['problems', 'model', 'a0', 'a1', 'a2', 'a3', 'verifier', 'update'],
        },
      ]}
    >
      {({ isActive, isDim, step }) => (
        <IsoScene unit={38} maxHeight={440} label="Problems feed a model, which samples four attempts; a verifier grades them and the reward updates the model">
          <IsoPlatform {...at(4.0, 0, 2, 2)} w={2} d={2} />
          <IsoPlatform {...at(12.0, 0, 1.8, 1.8)} w={1.8} d={1.8} />
          <IsoConnector from={pt(1.0, 0, 0.5)} to={pt(3.2, 0, 0.8)} color="orange" active={isActive('problems')} dim={isDim('problems')} />
          {attempts.map((v, i) => (
            <IsoConnector key={`in${i}`} from={pt(4.8, 0, 0.8)} to={pt(7.4, v, 0.5)} color="violet" active={isActive(`a${i}`)} dim={isDim(`a${i}`)} />
          ))}
          {attempts.map((v, i) => (
            <IsoConnector key={`out${i}`} from={pt(8.6, v, 0.5)} to={pt(11.2, 0, 0.7)} color="ink" arrow={false} active={isActive(`a${i}`)} dim={isDim(`a${i}`)} />
          ))}
          <IsoConnector from={pt(12.0, -0.9, 1.0)} to={pt(4.0, -1.0, 1.4)} via={[pt(12.0, -4.2, 1.2), pt(4.0, -4.2, 1.2)]} color="green" dashed packets={2} active={isActive('update')} dim={isDim('update')} label="reward → update weights" />
          <IsoDocs {...at(0.2, 0, 0.9, 0.9)} z={0} count={3} label="problems" sublabel="maths · code · puzzles" active={isActive('problems')} dim={isDim('problems')} />
          <IsoOrb {...ctr(4.0, 0)} z={0.7} r={0.65} color="violet" icon="🧠" label="model" active={isActive('model')} dim={isDim('model')} />
          {attempts.map((v, i) => (
            <IsoBlock
              key={i}
              {...at(8.0, v, 0.8, 0.8)}
              w={0.8}
              d={0.8}
              h={0.45}
              color={step >= 2 ? (correct[i] ? 'green' : 'red') : 'white'}
              icon={step >= 2 ? (correct[i] ? '✅' : '❌') : '💭'}
              labelPos="none"
              active={isActive(`a${i}`)}
              dim={isDim(`a${i}`)}
            />
          ))}
          <IsoBlock {...at(12.0, 0, 1, 1)} z={0.25} w={1} d={1} h={0.7} color="yellow" icon="🧪" label="verifier" sublabel="tests · exact match" active={isActive('verifier')} dim={isDim('verifier')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 3. Interleaved thinking in an agent loop ------------------------------ */
export function InterleavedFlow() {
  return (
    <FlowPlayer
      title="🔁 Interleaved thinking: the agent reasons between every tool call"
      steps={[
        { title: 'The task arrives', body: '“Checkout p99 latency doubled since 14:00. Find the cause.”', active: ['user', 'agent'] },
        { title: '💭 Think: make a plan', body: 'Hypotheses: a slow query, a bad deploy, a noisy neighbour. Cheapest test first: look at the logs around 14:00.', active: ['agent', 'think'] },
        { title: '🛠️ Call query_logs', body: 'pattern = "slow query", service = checkout, minutes = 120.', active: ['agent', 'logs'] },
        { title: '💭 Think about the result', body: '“412 slow-query lines, all on orders.created_at. Started 14:02, right after deploy #812. Did #812 drop an index? Check the DB metrics before blaming it.”', active: ['agent', 'think'] },
        { title: '🛠️ Call get_metric', body: 'metric = seq_scans on the orders table: it jumps 40× at 14:02.', active: ['agent', 'metrics'] },
        { title: '💭 Think: verify, then decide', body: '“Two independent signals agree. Confidence is high enough. Fix: restore the index (safe, reversible).”', active: ['agent', 'think'] },
        { title: '✅ Answer with evidence', body: 'Root cause, the two pieces of evidence, and one safe fix, delivered back to the user.', active: ['agent', 'user'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={430} label="A user, an agent with a thinking bubble above it, and two tools: a log server and a metrics database">
          <IsoPlatform {...at(4.2, 0, 2, 2)} w={2} d={2} />
          <IsoPlatform {...at(9.4, -2.6, 1.7, 1.7)} w={1.7} d={1.7} />
          <IsoPlatform {...at(9.4, 2.6, 1.7, 1.7)} w={1.7} d={1.7} />
          <IsoConnector from={pt(0.7, 0, 0.6)} to={pt(3.3, 0, 0.7)} color="orange" bidirectional active={isActive('user')} dim={isDim('user')} />
          <IsoConnector from={pt(5.0, -0.4, 0.8)} to={pt(8.6, -2.6, 0.7)} color="blue" bidirectional active={isActive('logs')} dim={isDim('logs')} />
          <IsoConnector from={pt(5.0, 0.4, 0.8)} to={pt(8.6, 2.6, 0.6)} color="aqua" bidirectional active={isActive('metrics')} dim={isDim('metrics')} />
          <IsoConnector from={pt(4.2, 0, 1.9)} to={pt(4.2, 0, 2.6)} color="violet" arrow={false} active={isActive('think')} dim={isDim('think')} />
          <IsoPerson {...at(0, 0, 0.6, 0.6)} z={0} label="user" active={isActive('user')} dim={isDim('user')} />
          <IsoAgent {...at(4.2, 0, 1, 1)} z={0.25} label="agent" sublabel="Opus 5.5 · effort high" active={isActive('agent')} dim={isDim('agent')} />
          <IsoOrb {...ctr(4.2, 0)} z={3.0} r={0.5} color="violet" icon="💭" label="thinking" labelPos="top" float active={isActive('think')} dim={isDim('think')} />
          <IsoServer {...at(9.4, -2.6, 0.9, 0.9)} z={0.25} s={0.8} units={3} label="query_logs" active={isActive('logs')} dim={isDim('logs')} />
          <IsoDatabase {...ctr(9.4, 2.6)} z={0.25} s={0.85} label="get_metric" active={isActive('metrics')} dim={isDim('metrics')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 4. Signed thinking blocks: append-only vs edited history ------------------------------ */
const CHAIN = [
  { icon: '🙋', color: 'white', label: 'user', sub: 'the task' },
  { icon: '🔏', color: 'violet', label: 'thinking', sub: 'signed' },
  { icon: '🛠️', color: 'blue', label: 'tool_use', sub: '' },
  { icon: '📦', color: 'aqua', label: 'tool_result', sub: 'your reply' },
  { icon: '🔏', color: 'violet', label: 'thinking', sub: 'signed' },
  { icon: '✅', color: 'green', label: 'text', sub: 'the answer' },
] as const

export function SignedChainScene({ edited = false }: { edited?: boolean }) {
  // Laid out along the iso x-axis (screen: down-right), like a conveyor belt of turns.
  const gap = 2.2
  const n = CHAIN.length
  return (
    <IsoScene unit={46} maxHeight={360} label={edited ? 'A conversation where an earlier tool result was edited, which breaks the later signed thinking block' : 'An append-only conversation: each signed thinking block is followed by later blocks, nothing edited'}>
      <IsoPlatform x={-0.7} y={-0.7} w={(n - 1) * gap + 2.3} d={2.3} h={0.2} />
      {CHAIN.slice(0, -1).map((_, i) => (
        <IsoConnector key={`c${i}`} from={[i * gap + 0.95, 0.45, 0.5]} to={[(i + 1) * gap - 0.05, 0.45, 0.5]} color={edited && i >= 3 ? 'red' : 'ink'} dashed={edited && i >= 3} />
      ))}
      {CHAIN.map((b, i) => {
        const broken = edited && i === 4
        const changed = edited && i === 3
        return (
          <IsoBlock
            key={i}
            x={i * gap}
            y={0}
            z={0.2}
            w={0.9}
            d={0.9}
            h={b.color === 'violet' ? 0.75 : 0.5}
            color={broken || changed ? 'red' : b.color}
            glass={b.color === 'violet'}
            icon={broken ? '⛔' : changed ? '✏️' : b.icon}
            label={b.label}
            sublabel={broken ? 'signature invalid' : changed ? 'EDITED later' : b.sub || undefined}
            labelPos="bottom"
            dim={edited && i === 5}
          />
        )
      })}
    </IsoScene>
  )
}

/* ------------------------------ 5. Routing & cascades ------------------------------ */
export function RoutingFlow() {
  return (
    <FlowPlayer
      title="🔀 Route by difficulty, escalate on a failed check"
      steps={[
        { title: 'A request arrives', body: 'Support ticket: “Why was I charged twice?” Nothing about it says how hard it is yet.', active: ['user', 'router'] },
        { title: '🏷️ A cheap router picks a lane', body: 'Rules or a tiny classifier call (Haiku, effort low) decide: billing FAQ → fast lane. Most traffic should land in the cheapest lane that holds quality on your evals.', active: ['router', 'fast'] },
        { title: '⚡ Fast lane: low effort', body: 'Haiku 5.5 at low effort drafts the reply in about a second. Thinking is short because the task is easy.', active: ['fast', 'verify'] },
        { title: '🧪 A check, not a vibe', body: 'Deterministic verifier: does the reply cite a real policy? Is the refund ≤ the order total? This one fails: two charges, but only one order matched.', active: ['verify', 'fail'] },
        { title: '🧠 Escalate with feedback', body: 'A NEW conversation on Opus 5.5 at high effort, told exactly what failed. It reasons through the ledger and finds a pre-auth hold, not a double charge.', active: ['verify', 'deep', 'esc'] },
        { title: '✅ Verified answer', body: 'The check passes and the answer ships. Log which lane solved it: that ratio is your real cost per solved ticket.', active: ['deep', 'verify', 'out', 'user'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={430} label="A user, a router, three model lanes from fast to deep, a verifier, and an escalation path from the verifier to the deep lane">
          <IsoPlatform {...at(2.4, 0, 15.5, 7)} w={15.5} d={7} />
          <IsoPerson {...at(-4.6, 0, 0.6, 0.6)} z={0.25} label="user" active={isActive('user')} dim={isDim('user')} />
          <IsoBlock {...at(-1.6, 0, 1, 1)} z={0.25} h={0.8} color="yellow" icon="🏷️" label="router" sublabel="rules / Haiku low" active={isActive('router')} dim={isDim('router')} />
          <IsoBlock {...at(2.2, -2.4, 1, 1)} z={0.25} h={0.6} color="aqua" icon="⚡" label="Haiku · low" active={isActive('fast')} dim={isDim('fast')} />
          <IsoBlock {...at(2.2, 0, 1, 1)} z={0.25} h={0.9} color="blue" icon="⚖️" label="Sonnet · medium" dim={!isActive('mid')} />
          <IsoBlock {...at(2.2, 2.4, 1, 1)} z={0.25} h={1.3} color="violet" icon="🧠" label="Opus · high" active={isActive('deep')} dim={isDim('deep')} />
          <IsoBlock {...at(6.9, 0, 1, 1)} z={0.25} h={0.7} color="green" icon="🧪" label="verifier" active={isActive('verify')} dim={isDim('verify')} />
          <IsoDocs {...at(10.4, 0, 0.8, 0.8)} z={0.25} count={2} label="answer" active={isActive('out')} dim={isDim('out')} />
          <IsoConnector from={pt(-4.1, 0, 0.6)} to={pt(-2.1, 0, 0.6)} color="orange" active={isActive('router')} dim={isDim('router')} />
          <IsoConnector from={pt(-1.1, -0.2, 0.6)} to={pt(1.7, -2.3, 0.6)} color="aqua" packets={2} active={isActive('fast')} dim={isDim('fast')} />
          <IsoConnector from={pt(-1.1, 0, 0.6)} to={pt(1.7, 0, 0.6)} color="blue" dim />
          <IsoConnector from={pt(-1.1, 0.2, 0.6)} to={pt(1.7, 2.3, 0.6)} color="violet" dim />
          <IsoConnector from={pt(2.7, -2.3, 0.6)} to={pt(6.4, -0.2, 0.6)} color="aqua" packets={1} active={isActive('fast') || isActive('fail')} dim={!(isActive('fast') || isActive('fail'))} label={isActive('fail') ? '✗ check failed' : undefined} />
          <IsoConnector from={pt(6.5, 0.4, 0.5)} to={pt(2.7, 2.4, 0.5)} color="red" dashed packets={2} active={isActive('esc')} dim={isDim('esc')} />
          {isActive('esc') && <IsoLabel {...ctr(5.4, 2.9)} z={0.3} text="escalate + feedback" />}
          <IsoConnector from={pt(2.7, 2.2, 0.9)} to={pt(6.4, 0.3, 0.7)} color="violet" packets={1} active={isActive('out')} dim={isDim('out')} />
          <IsoConnector from={pt(7.4, 0, 0.6)} to={pt(10.0, 0, 0.6)} color="green" active={isActive('out')} dim={isDim('out')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
