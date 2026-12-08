import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  type IsoColor,
} from '@/kit'

/*
 * Layout in SCREEN units: u = right, v = down. Converted to iso floor coords:
 *   x = v + u/√3,  y = v − u/√3
 * Each "station" stands on a small pedestal (Pads) so wide scenes stay compact.
 */
const S3 = Math.sqrt(3)
const U = 40
type P3 = [number, number, number]
const cx = (u: number, v: number) => v + u / S3
const cy = (u: number, v: number) => v - u / S3
const pt = (u: number, v: number, z = 0.6): P3 => [cx(u, v), cy(u, v), z]
const box = (u: number, v: number, w = 1, d = 1) => ({ x: cx(u, v) - w / 2, y: cy(u, v) - d / 2 })
const lab = (u: number, v: number) => ({ x: cx(u, v), y: cy(u, v) })

function Pads({ at }: { at: ([number, number] | [number, number, number])[] }) {
  return (
    <>
      {at.map(([u, v, size = 1.7], i) => (
        <IsoPlatform key={i} {...box(u, v, size, size)} w={size} d={size} />
      ))}
    </>
  )
}
Pads.isoLayer = -1

type Dim = { active?: boolean; dim?: boolean }
type PipeProps = { a: [number, number]; b: [number, number]; z?: number; z2?: number; via?: [number, number][]; color?: IsoColor; bidirectional?: boolean; arrow?: boolean; packets?: number; dashed?: boolean } & Dim
function Pipe({ a, b, z = 0.6, z2, via, ...rest }: PipeProps) {
  return <IsoConnector from={pt(a[0], a[1], z)} to={pt(b[0], b[1], z2 ?? z)} via={via?.map(([u, v]) => pt(u, v, z))} {...rest} />
}
Pipe.isoLayer = -0.5

type AgentProps = { u: number; v: number; s?: number; color?: IsoColor; label?: string; sublabel?: string } & Dim
function Bot({ u, v, s = 1, ...rest }: AgentProps) {
  return <IsoAgent {...box(u, v, s, s)} z={0.25} s={s} {...rest} />
}
Bot.isoBox = ({ u, v, s = 1 }: AgentProps) => {
  const b = box(u, v, s, s)
  return { x0: b.x, x1: b.x + s, y0: b.y, y1: b.y + s, z0: 0.25, z1: 0.25 + 1.6 * s }
}

/* ------------------------------ Anthropic's research system (FlowPlayer) ------------------------------ */
export function ResearchSystemFlow() {
  const subs = [-3.6, 0, 3.6]
  return (
    <FlowPlayer
      title="🔬 How Anthropic’s Research feature works (simplified)"
      steps={[
        { title: 'A query arrives', body: 'The user asks something broad: “Which companies are building AI agents for healthcare, and how are they funded?”', active: ['user', 'lead'] },
        { title: 'The lead agent plans — and saves the plan', body: 'A lead researcher thinks through an approach and writes the plan to memory, because a long run can overflow its context window and it must not lose the thread.', active: ['lead', 'mem'] },
        { title: 'Subagents fan out in parallel', body: 'It spawns several subagents, each with a focused brief: objective, output format, tools to use and boundaries. Each one searches with its own fresh context window.', active: ['lead', 's0', 's1', 's2'] },
        { title: 'Subagents return condensed findings', body: 'Each subagent explores widely but returns only the important bits — compression is the whole point. The lead decides whether more research is needed.', active: ['s0', 's1', 's2', 'lead'] },
        { title: 'Citations, then the answer', body: 'A citation agent matches every claim to its source before the final report goes back to the user.', active: ['lead', 'cite', 'user'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={420} label="Lead researcher with memory, three parallel subagents and a citation agent">
          <Pads at={[[0, 0], [3.8, 0], [3.8, -3.8, 1.5], [3.8, 3.8, 1.5], [8, -3.6], [8, 0], [8, 3.6]]} />
          <Pipe a={[0.6, 0]} b={[2.8, 0]} color="orange" bidirectional dim={isDim('user')} active={isActive('user')} />
          <Pipe a={[3.8, -0.9]} b={[3.8, -3.2]} z={1.0} z2={0.5} color="aqua" bidirectional dim={isDim('mem')} active={isActive('mem')} />
          <Pipe a={[3.8, 0.8]} b={[3.8, 3.2]} z={0.5} color="green" bidirectional dim={isDim('cite')} active={isActive('cite')} />
          {subs.map((v, i) => (
            <Pipe key={i} a={[4.6, 0]} b={[7.2, v]} z={0.7} color="violet" bidirectional dim={isDim(`s${i}`)} active={isActive(`s${i}`)} />
          ))}
          <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="user" active={isActive('user')} dim={isDim('user')} />
          <Bot u={3.8} v={0} s={1.2} label="lead researcher" sublabel="Opus" active={isActive('lead')} dim={isDim('lead')} />
          <IsoDatabase x={cx(3.8, -3.8)} y={cy(3.8, -3.8)} z={0.25} s={0.8} label="memory (plan)" active={isActive('mem')} dim={isDim('mem')} />
          <IsoBlock {...box(3.8, 3.8, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.6} color="green" icon="🔗" label="citation agent" active={isActive('cite')} dim={isDim('cite')} />
          {subs.map((v, i) => (
            <Bot key={i} u={8} v={v} s={0.85} color="aqua" label={`subagent ${i + 1}`} sublabel="search · think" active={isActive(`s${i}`)} dim={isDim(`s${i}`)} />
          ))}
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 1. Supervisor / orchestrator–worker ------------------------------ */
export function SupervisorScene() {
  const vs = [-3.6, 0, 3.6]
  const names = ['researcher', 'coder', 'analyst']
  return (
    <IsoScene unit={U} maxHeight={380} label="A supervisor agent delegating to three worker agents">
      <Pads at={[[0, 0], [3.6, 0], [7.6, -3.6], [7.6, 0], [7.6, 3.6]]} />
      <Pipe a={[0.6, 0]} b={[2.7, 0]} color="orange" bidirectional />
      {vs.map((v, i) => (
        <Pipe key={i} a={[4.4, 0]} b={[6.8, v]} z={0.7} color="violet" bidirectional />
      ))}
      <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="user" />
      <Bot u={3.6} v={0} s={1.2} label="supervisor" sublabel="owns the answer" active />
      {vs.map((v, i) => (
        <Bot key={i} u={7.6} v={v} s={0.85} color="aqua" label={names[i]} />
      ))}
    </IsoScene>
  )
}

/* ------------------------------ 2. Hierarchical teams ------------------------------ */
export function HierarchyScene() {
  const leads = [-2.9, 2.9]
  const workers = [-4.4, -1.5, 1.5, 4.4]
  return (
    <IsoScene unit={U} maxHeight={420} label="A top supervisor managing two team leads, each with two workers">
      <Pads at={[[0, 0], [3.8, -2.9], [3.8, 2.9], ...workers.map((v) => [7.8, v, 1.35] as [number, number, number])]} />
      <Pipe a={[0.8, 0]} b={[3.0, -2.9]} z={0.8} color="violet" bidirectional />
      <Pipe a={[0.8, 0]} b={[3.0, 2.9]} z={0.8} color="violet" bidirectional />
      {workers.map((v, i) => (
        <Pipe key={i} a={[4.6, leads[i < 2 ? 0 : 1]]} b={[7.2, v]} z={0.6} color={i < 2 ? 'blue' : 'pink'} bidirectional />
      ))}
      <Bot u={0} v={0} s={1.2} label="top supervisor" active />
      <Bot u={3.8} v={-2.9} s={1} color="blue" label="research lead" />
      <Bot u={3.8} v={2.9} s={1} color="pink" label="writing lead" />
      {workers.map((v, i) => (
        <Bot key={i} u={7.8} v={v} s={0.7} color={i < 2 ? 'blue' : 'pink'} label={['web', 'papers', 'draft', 'edit'][i]} />
      ))}
    </IsoScene>
  )
}

/* ------------------------------ 3. Sequential pipeline ------------------------------ */
export function AssemblyLineScene() {
  const stations: { u: number; label: string; color: IsoColor; icon: string }[] = [
    { u: 3.2, label: 'researcher', color: 'blue', icon: '🔎' },
    { u: 6.4, label: 'writer', color: 'violet', icon: '✍️' },
    { u: 9.6, label: 'editor', color: 'pink', icon: '🧐' },
  ]
  return (
    <IsoScene unit={U} maxHeight={320} label="Agents arranged as an assembly line">
      <Pads at={[[0, 0, 1.4], ...stations.map((s) => [s.u, 0] as [number, number]), [12.8, 0, 1.4]]} />
      <Pipe a={[0.6, 0]} b={[2.5, 0]} color="orange" />
      <Pipe a={[3.9, 0]} b={[5.7, 0]} color="blue" />
      <Pipe a={[7.1, 0]} b={[8.9, 0]} color="violet" />
      <Pipe a={[10.3, 0]} b={[12.2, 0]} color="pink" />
      <IsoDocs {...box(0, 0, 0.8, 0.8)} z={0.25} s={0.8} count={1} label="brief" />
      {stations.map((s) => (
        <Bot key={s.label} u={s.u} v={0} color={s.color} label={s.label} />
      ))}
      <IsoDocs {...box(12.8, 0, 0.8, 0.8)} z={0.25} s={0.8} count={4} label="article" />
    </IsoScene>
  )
}

/* ------------------------------ 4. Handoffs / swarm (FlowPlayer) ------------------------------ */
export function HandoffFlow() {
  const agents = [
    { id: 'triage', u: 3.4, v: -2.4, color: 'violet' as IsoColor, label: 'triage' },
    { id: 'billing', u: 7.4, v: -2.4, color: 'blue' as IsoColor, label: 'billing' },
    { id: 'refunds', u: 5.4, v: 2.4, color: 'green' as IsoColor, label: 'refunds' },
  ]
  return (
    <FlowPlayer
      title="🤝 Handoffs: the baton moves, the user stays"
      steps={[
        { title: 'The user talks to triage', body: 'One agent is “active” at a time. Triage reads the message: “I was charged twice and want my money back.”', active: ['user', 'triage', 'u-triage'] },
        { title: 'Triage hands off', body: 'It calls a special tool, transfer_to_refunds. The conversation history goes with the baton.', active: ['triage', 'refunds', 'h1'] },
        { title: 'Refunds talks to the user directly', body: 'No middle-man: the refunds agent now owns the conversation, with its own prompt and tools (lookup_order, issue_refund).', active: ['user', 'refunds', 'u-refunds'] },
        { title: 'Handoff again if needed', body: '“Also, can you change my card?” Refunds transfers to billing. In a swarm, any agent can hand off to any other.', active: ['refunds', 'billing', 'h2'] },
        { title: 'Billing finishes the job', body: 'Billing helps the user. The system remembers who was active last, so the next message goes straight to billing.', active: ['user', 'billing', 'u-billing'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={400} label="User handed between triage, refunds and billing agents">
          <Pads at={[[0, 0], ...agents.map((a) => [a.u, a.v] as [number, number])]} />
          <Pipe a={[0.6, -0.2]} b={[2.7, -2.0]} color="orange" bidirectional dim={isDim('u-triage')} active={isActive('u-triage')} />
          <Pipe a={[0.6, 0.2]} b={[4.7, 2.2]} color="orange" bidirectional dim={isDim('u-refunds')} active={isActive('u-refunds')} />
          <Pipe a={[0.6, 0]} b={[6.6, -2.2]} via={[[3.4, -0.6]]} z={0.3} color="orange" bidirectional dim={isDim('u-billing')} active={isActive('u-billing')} />
          <Pipe a={[3.9, -1.7]} b={[5.0, 1.7]} z={0.9} color="violet" dim={isDim('h1')} active={isActive('h1')} />
          <Pipe a={[5.9, 1.7]} b={[7.0, -1.7]} z={0.9} color="green" dim={isDim('h2')} active={isActive('h2')} />
          <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="user" active={isActive('user')} dim={isDim('user')} />
          {agents.map((a) => (
            <Bot key={a.id} u={a.u} v={a.v} color={a.color} label={a.label} active={isActive(a.id)} dim={isDim(a.id)} />
          ))}
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 5. Network / peer-to-peer ------------------------------ */
export function NetworkScene() {
  const nodes: { u: number; v: number; color: IsoColor; label: string }[] = [
    { u: 0, v: 0, color: 'violet', label: 'planner' },
    { u: 4, v: -3, color: 'blue', label: 'searcher' },
    { u: 4, v: 3, color: 'pink', label: 'coder' },
    { u: 8, v: 0, color: 'green', label: 'tester' },
  ]
  const edges: [number, number][] = [
    [0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3],
  ]
  return (
    <IsoScene unit={U} maxHeight={380} label="Four agents all able to message each other">
      <Pads at={nodes.map((n) => [n.u, n.v] as [number, number])} />
      {edges.map(([a, b], i) => (
        <Pipe key={i} a={[nodes[a].u, nodes[a].v]} b={[nodes[b].u, nodes[b].v]} z={0.7} color="slate" bidirectional arrow={false} />
      ))}
      {nodes.map((n) => (
        <Bot key={n.label} u={n.u} v={n.v} s={0.95} color={n.color} label={n.label} />
      ))}
      <IsoLabel {...lab(8.6, 3.6)} z={0} text="n agents → n(n−1)/2 channels" variant="dark" />
    </IsoScene>
  )
}

/* ------------------------------ 6. Debate / critique ------------------------------ */
export function DebateScene() {
  return (
    <IsoScene unit={U} maxHeight={340} label="Two agents debate, a judge decides">
      <Pads at={[[0, 0], [7, 0], [3.5, 3.8]]} />
      <Pipe a={[0.8, -0.3]} b={[6.2, -0.3]} via={[[3.5, -1.4]]} z={0.9} color="blue" />
      <Pipe a={[6.2, 0.3]} b={[0.8, 0.3]} via={[[3.5, 1.2]]} z={0.5} color="pink" />
      <Pipe a={[0.6, 0.7]} b={[2.8, 3.4]} z={0.4} color="slate" />
      <Pipe a={[6.4, 0.7]} b={[4.2, 3.4]} z={0.4} color="slate" />
      <IsoLabel {...lab(3.5, -1.6)} z={1.6} text="argument" />
      <IsoLabel {...lab(3.5, 1.25)} z={0.5} text="rebuttal" />
      <Bot u={0} v={0} color="blue" label="agent A" sublabel="proposes" />
      <Bot u={7} v={0} color="pink" label="agent B" sublabel="critiques" />
      <IsoBlock {...box(3.5, 3.8, 1, 1)} z={0.25} h={0.8} color="yellow" icon="⚖️" label="judge" sublabel="decides / merges" active />
    </IsoScene>
  )
}

/* ------------------------------ Shared state vs message passing ------------------------------ */
export function SharedStateScene() {
  const around: [number, number, IsoColor, string][] = [
    [0, -2.6, 'violet', 'planner'],
    [7, -2.6, 'blue', 'searcher'],
    [3.5, 4.0, 'pink', 'writer'],
  ]
  return (
    <IsoScene unit={U} maxHeight={340} label="Agents reading and writing one shared state store">
      <Pads at={[[3.5, 0, 2], ...around.map(([u, v]) => [u, v] as [number, number])]} />
      {around.map(([u, v, c], i) => (
        <Pipe key={i} a={[u, v]} b={[3.5, 0]} z={0.6} color={c} bidirectional />
      ))}
      <IsoDatabase x={cx(3.5, 0)} y={cy(3.5, 0)} z={0.25} label="shared state" sublabel="plan · notes · artifacts" />
      {around.map(([u, v, c, l]) => (
        <Bot key={l} u={u} v={v} s={0.9} color={c} label={l} />
      ))}
    </IsoScene>
  )
}

export function MessagePassingScene() {
  return (
    <IsoScene unit={U} maxHeight={300} label="Agents sending messages to each other">
      <Pads at={[[0, 0], [4.2, 0], [8.4, 0]]} />
      <Pipe a={[0.8, 0]} b={[3.4, 0]} z={0.8} color="violet" packets={2} />
      <Pipe a={[5.0, 0]} b={[7.6, 0]} z={0.8} color="blue" packets={2} />
      <IsoLabel {...lab(2.1, -0.3)} z={1.4} text="✉️ brief" />
      <IsoLabel {...lab(6.3, -0.3)} z={1.4} text="✉️ findings" />
      <Bot u={0} v={0} s={0.9} color="violet" label="planner" sublabel="private context" />
      <Bot u={4.2} v={0} s={0.9} color="blue" label="searcher" sublabel="private context" />
      <Bot u={8.4} v={0} s={0.9} color="pink" label="writer" sublabel="private context" />
    </IsoScene>
  )
}

/* ------------------------------ Single vs multi: context windows ------------------------------ */
export function ContextIsolationScene() {
  return (
    <IsoScene unit={U} maxHeight={360} label="One overloaded context window versus several focused ones">
      <Pads at={[[0, 0, 2.6], [6.4, -3.3, 1.9], [6.4, 0, 1.9], [6.4, 3.3, 1.9]]} />
      <IsoBlock {...box(0, 0, 2, 2)} z={0.25} w={2} d={2} h={2.4} color="red" glass label="one agent" sublabel="180k tokens, mostly noise" labelPos="bottom" />
      <IsoDocs {...box(0, 0, 1.2, 1.2)} z={0.3} count={7} labelPos="none" />
      {[-3.3, 0, 3.3].map((v, i) => (
        <IsoBlock key={i} {...box(6.4, v, 1.4, 1.4)} z={0.25} w={1.4} d={1.4} h={0.8} color="green" glass label={`sub-agent ${i + 1}`} sublabel="20k, all relevant" />
      ))}
      <IsoLabel {...lab(3.3, 0)} z={1.2} text="vs" variant="dark" />
    </IsoScene>
  )
}

/* ------------------------------ Failure containment & budgets (FlowPlayer) ------------------------------ */
export function FailureContainmentFlow() {
  const vs = [-3.6, 0, 3.6]
  const names = ['india', 'norway', 'us']
  return (
    <FlowPlayer
      title="🧯 Budgets flow down, failures stay contained"
      steps={[
        { title: 'Budgets flow down', body: 'The lead keeps ~30% of its budget for synthesis and splits the rest. Each child gets fewer tokens, an earlier deadline and one less level of delegation depth — so no child can outlive or out-spend its parent.', active: ['lead', 'p0', 'p1', 'p2', 'budget'] },
        { title: 'Workers run in parallel, but capped', body: 'A semaphore allows at most N concurrent workers. Every agent shares the same organisation-wide rate limits, so unbounded fan-out just turns into 429s.', active: ['w0', 'w1', 'w2', 'p0', 'p1', 'p2'] },
        { title: 'One worker fails', body: 'The US worker hits its deadline. Instead of raising (and sinking the whole run), delegate() returns a Finding with status "failed" and the reason.', active: ['w2', 'p2'] },
        { title: 'Contained, not propagated', body: '2 of 3 succeeded — above the 60% quorum — so the lead synthesises and lists the gap explicitly (“US state rebates not verified”). Below quorum, it would re-plan once or tell the user.', active: ['lead', 'w0', 'w1', 'p0', 'p1'] },
        { title: 'Verify before answering', body: 'An independent verifier checks that every claim maps to a source. In the MAST study, adding a verification step was the single most effective fix.', active: ['lead', 'verify', 'pv'] },
      ]}
    >
      {({ step, isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={420} label="A lead agent passing budgets to three workers, one of which fails, plus a verifier">
          <Pads at={[[0, 0], [4.6, -3.6], [4.6, 0], [4.6, 3.6], [0, 3.8, 1.4]]} />
          {vs.map((v, i) => (
            <Pipe key={i} a={[0.8, 0]} b={[3.8, v]} z={0.7} color={i === 2 && step >= 2 ? 'red' : 'violet'} bidirectional dim={isDim(`p${i}`)} active={isActive(`p${i}`)} />
          ))}
          <Pipe a={[0, 0.8]} b={[0, 3.2]} z={0.5} color="green" bidirectional dim={isDim('pv')} active={isActive('pv')} />
          {step === 0 && <IsoLabel {...lab(-0.6, -2.6)} z={0.6} text="each child: budget × 0.7 ÷ 3" sub="deadline −15 s · depth −1" variant="dark" />}
          <Bot u={0} v={0} s={1.2} label="lead" sublabel={step >= 3 ? 'synthesise + list gaps' : 'reserve 30%'} active={isActive('lead')} dim={isDim('lead')} />
          {vs.map((v, i) => (
            <Bot key={i} u={4.6} v={v} s={0.85} color={i === 2 && step >= 2 ? 'red' : 'aqua'} label={`worker · ${names[i]}`} sublabel={i === 2 && step >= 2 ? 'status: failed (timeout)' : step >= 1 ? 'status: complete' : undefined} active={isActive(`w${i}`)} dim={isDim(`w${i}`)} />
          ))}
          <IsoBlock {...box(0, 3.8, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.6} color="green" icon="🔗" label="citation verifier" active={isActive('verify')} dim={isDim('verify')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
