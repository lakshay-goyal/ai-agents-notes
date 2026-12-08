import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  type IsoColor,
} from '@/kit'

/*
 * Layout helper. Iso axes run diagonally on screen, which makes left-to-right flows cramped.
 * So we place things in SCREEN units instead: u = to the right, v = down (1 unit ≈ one tile).
 *   x = v + u/√3,  y = v − u/√3   (a point's centre on the floor)
 */
const S3 = Math.sqrt(3)
const U = 40
const H = 400
type P3 = [number, number, number]
const cx = (u: number, v: number) => v + u / S3
const cy = (u: number, v: number) => v - u / S3
/** 3D point at screen position (u, v) and height z */
const pt = (u: number, v: number, z = 0.6): P3 => [cx(u, v), cy(u, v), z]
/** back corner for a box of size w×d centred at (u, v) */
const box = (u: number, v: number, w = 1, d = 1) => ({ x: cx(u, v) - w / 2, y: cy(u, v) - d / 2 })

/** A platform big enough to hold every (u, v) point given, with a margin. */
function Floor({ points, m = 1.4 }: { points: [number, number][]; m?: number }) {
  const xs = points.map(([u, v]) => cx(u, v))
  const ys = points.map(([u, v]) => cy(u, v))
  const x0 = Math.min(...xs) - m
  const y0 = Math.min(...ys) - m
  return <IsoPlatform x={x0} y={y0} w={Math.max(...xs) + m - x0} d={Math.max(...ys) + m - y0} />
}
Floor.isoLayer = -1

/** Small pedestals under each "station" (u, v, size?) — keeps wide scenes compact. */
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
type BoxProps = { u: number; v: number; w?: number; d?: number; h?: number; color?: IsoColor; icon?: string; label?: string; sublabel?: string; glass?: boolean; labelPos?: 'top' | 'bottom' | 'none' } & Dim
function Box({ u, v, w = 1, d = 1, h = 1, ...rest }: BoxProps) {
  return <IsoBlock {...box(u, v, w, d)} z={0.25} w={w} d={d} h={h} {...rest} />
}
Box.isoBox = ({ u, v, w = 1, d = 1, h = 1 }: BoxProps) => {
  const b = box(u, v, w, d)
  return { x0: b.x, x1: b.x + w, y0: b.y, y1: b.y + d, z0: 0.25, z1: 0.25 + h }
}
type PipeProps = { a: [number, number]; b: [number, number]; z?: number; z2?: number; via?: [number, number][]; color?: IsoColor; bidirectional?: boolean; arrow?: boolean; animated?: boolean } & Dim
function Pipe({ a, b, z = 0.6, z2, via, ...rest }: PipeProps) {
  return <IsoConnector from={pt(a[0], a[1], z)} to={pt(b[0], b[1], z2 ?? z)} via={via?.map(([u, v]) => pt(u, v, z))} {...rest} />
}
Pipe.isoLayer = -0.5

/* ------------------------------ Augmented LLM ------------------------------ */
export function AugmentedScene() {
  return (
    <IsoScene unit={U} maxHeight={360} label="An LLM surrounded by retrieval, tools and memory">
      <IsoPlatform x={0} y={0} w={7} d={7} />
      <IsoConnector from={[1.2, 3.2, 0.7]} to={[2.7, 3.2, 1.0]} color="orange" />
      <IsoConnector from={[3.4, 2.9, 1.0]} to={[3.4, 1.6, 0.7]} color="yellow" bidirectional />
      <IsoConnector from={[3.3, 3.7, 0.9]} to={[3.7, 5.3, 0.7]} color="blue" bidirectional />
      <IsoConnector from={[3.8, 3.4, 0.9]} to={[5.4, 3.8, 0.6]} color="aqua" bidirectional />
      <IsoPerson x={0.7} y={3.1} z={0.25} label="input" />
      <IsoOrb x={3.3} y={3.3} z={0.6} r={0.7} icon="🧠" label="LLM" active />
      <IsoDocs x={3.0} y={0.5} z={0.25} label="retrieval" />
      <IsoBlock x={3.4} y={5.4} z={0.25} w={1} d={1} h={0.7} color="blue" icon="🛠️" label="tools" />
      <IsoDatabase x={6.0} y={3.9} z={0.25} label="memory" />
    </IsoScene>
  )
}

/* ------------------------------ Prompt chaining ------------------------------ */
export function ChainScene() {
  return (
    <IsoScene unit={U} maxHeight={H} label="Prompt chain with a gate between steps">
      <Floor points={[[0, 0], [10.8, 0], [5.4, 2.6]]} />
      <Pipe a={[0.6, 0]} b={[2.2, 0]} color="orange" />
      <Pipe a={[3.4, 0]} b={[4.9, 0]} color="violet" />
      <Pipe a={[5.9, 0]} b={[7.5, 0]} color="green" />
      <Pipe a={[8.7, 0]} b={[10.2, 0]} color="violet" />
      <Pipe a={[5.4, 0.5]} b={[5.4, 2.2]} z={0.4} color="red" />
      <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="notes" />
      <Box u={2.8} v={0} color="violet" icon="📝" label="1 · outline" />
      <Box u={5.4} v={0} w={0.8} d={0.8} h={0.5} color="yellow" icon="🚦" label="gate" sublabel="plain code" active />
      <Box u={8.1} v={0} color="violet" icon="✍️" label="2 · draft" />
      <Box u={10.8} v={0} color="violet" icon="🌐" label="3 · translate" />
      <Box u={5.4} v={2.8} w={0.8} d={0.8} h={0.3} color="red" icon="⛔" label="fail → stop early" />
    </IsoScene>
  )
}

/* ------------------------------ Routing ------------------------------ */
export function RoutingScene() {
  const branches: { v: number; color: IsoColor; icon: string; label: string; sub: string }[] = [
    { v: -3.7, color: 'green', icon: '💸', label: 'refund', sub: 'haiku-5-5' },
    { v: 0, color: 'pink', icon: '🔧', label: 'technical', sub: 'opus-5-5' },
    { v: 3.7, color: 'blue', icon: '💬', label: 'general', sub: 'sonnet-5-5' },
  ]
  return (
    <IsoScene unit={U} maxHeight={H} label="A router sends each input to the right specialist">
      <Pads at={[[0, 0], [3, 0], [7, -3.7], [7, 0], [7, 3.7]]} />
      <Pipe a={[0.6, 0]} b={[2.4, 0]} color="orange" />
      {branches.map((b) => (
        <Pipe key={b.label} a={[3.6, 0]} b={[6.4, b.v]} z={0.8} z2={0.6} color={b.color} />
      ))}
      <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="ticket" />
      <IsoOrb x={cx(3, 0)} y={cy(3, 0)} z={0.5} r={0.5} icon="🧭" color="yellow" label="router" sublabel="haiku" active />
      {branches.map((b) => (
        <Box key={b.label} u={7} v={b.v} color={b.color} icon={b.icon} label={b.label} sublabel={b.sub} />
      ))}
    </IsoScene>
  )
}

/* ------------------------------ Parallelization ------------------------------ */
export function ParallelScene({ mode }: { mode: 'section' | 'vote' }) {
  const workers =
    mode === 'section'
      ? [
          { icon: '🔐', label: 'security' },
          { icon: '⚡', label: 'performance' },
          { icon: '🧪', label: 'tests' },
        ]
      : [
          { icon: '🗳️', label: 'sample 1' },
          { icon: '🗳️', label: 'sample 2' },
          { icon: '🗳️', label: 'sample 3' },
        ]
  const vs = [-3.7, 0, 3.7]
  return (
    <IsoScene unit={U} maxHeight={H} label={mode === 'section' ? 'Sectioning: different subtasks in parallel' : 'Voting: the same task several times'}>
      <Pads at={[[0, 0], [3.6, -3.7], [3.6, 0], [3.6, 3.7], [7.2, 0]]} />
      {vs.map((v, i) => (
        <Pipe key={`a${i}`} a={[0.7, 0]} b={[3.0, v]} z={0.5} color="blue" />
      ))}
      {vs.map((v, i) => (
        <Pipe key={`b${i}`} a={[4.2, v]} b={[6.5, 0]} z={0.5} color="aqua" />
      ))}
      <IsoDocs {...box(0, 0, 0.8, 0.8)} z={0.25} label={mode === 'section' ? 'PR diff' : 'email'} />
      {workers.map((w, i) => (
        <Box key={i} u={3.6} v={vs[i]} color={mode === 'section' ? 'violet' : 'pink'} icon={w.icon} label={w.label} />
      ))}
      <Box u={7.2} v={0} w={1.1} d={1.1} h={0.8} color="aqua" icon={mode === 'section' ? '🧩' : '⚖️'} label={mode === 'section' ? 'combine' : 'majority vote'} active />
    </IsoScene>
  )
}

/* ------------------------------ Orchestrator-workers (FlowPlayer) ------------------------------ */
export function OrchestratorFlow() {
  const workers = ['CSS theme', 'toggle UI', 'tests']
  const vs = [-3.7, 0, 3.7]
  return (
    <FlowPlayer
      title="🎼 Orchestrator–workers, step by step"
      steps={[
        { title: 'A task arrives', body: '“Add dark mode to the settings page.” Nobody knows in advance which files need changing.', active: ['user', 'orch'] },
        { title: 'The orchestrator plans', body: 'An LLM reads the task (and maybe the repo) and decides the subtasks at run time. That’s the difference from sectioning, where you wrote the subtasks in code.', active: ['orch', 'plan'] },
        { title: 'Workers get focused briefs', body: 'Each worker gets one subtask with clear instructions and boundaries, and works in its own clean context.', active: ['orch', 'w0', 'w1', 'w2'] },
        { title: 'Results flow back', body: 'Workers return short, distilled results — not their whole messy transcripts.', active: ['w0', 'w1', 'w2', 'orch'] },
        { title: 'Synthesis', body: 'The orchestrator merges the results, checks for gaps, and may dispatch another round before answering.', active: ['orch', 'out'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={H} label="Orchestrator delegating to workers">
          <Pads at={[[0, 0], [3.6, 0], [3.6, -3.7], [8, -3.7], [8, 0], [8, 3.7], [3.6, 3.2]]} />
          <Pipe a={[0.6, 0]} b={[2.6, 0]} color="orange" dim={isDim('user')} active={isActive('user')} />
          <Pipe a={[3.6, -0.9]} b={[3.6, -3.0]} z={1.0} z2={0.5} color="violet" dim={isDim('plan')} active={isActive('plan')} />
          <Pipe a={[3.8, 0.6]} b={[3.8, 2.4]} z={0.5} color="green" dim={isDim('out')} active={isActive('out')} />
          {vs.map((v, i) => (
            <Pipe key={i} a={[4.3, 0]} b={[7.2, v]} z={0.7} color="violet" bidirectional dim={isDim(`w${i}`)} active={isActive(`w${i}`)} />
          ))}
          <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="task" active={isActive('user')} dim={isDim('user')} />
          <IsoAgent {...box(3.6, 0, 1.1, 1.1)} z={0.25} s={1.15} label="orchestrator" active={isActive('orch')} dim={isDim('orch')} />
          <IsoDocs {...box(3.6, -3.7, 0.8, 0.8)} z={0.25} s={0.8} count={3} label="plan" active={isActive('plan')} dim={isDim('plan')} />
          {workers.map((n, i) => (
            <IsoAgent key={n} {...box(8, vs[i], 0.8, 0.8)} z={0.25} s={0.8} color="aqua" label={n} active={isActive(`w${i}`)} dim={isDim(`w${i}`)} />
          ))}
          <Box u={3.6} v={3.2} w={0.9} d={0.9} h={0.5} color="green" icon="✅" label="answer" active={isActive('out')} dim={isDim('out')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ Evaluator-optimizer ------------------------------ */
export function EvaluatorScene() {
  return (
    <IsoScene unit={U} maxHeight={290} label="Generator and evaluator in a feedback loop">
      <Pads at={[[0, 0], [6.6, 0], [8.7, -1.3, 1.2]]} />
      <Pipe a={[0.7, -0.6]} b={[6.0, -0.6]} via={[[3.4, -1.7]]} z={0.9} color="violet" />
      <Pipe a={[6.0, 0.6]} b={[0.7, 0.6]} via={[[3.4, 1.7]]} z={0.5} color="orange" />
      <IsoLabel x={cx(3.4, -1.7)} y={cy(3.4, -1.7)} z={1.5} text="draft →" />
      <IsoLabel x={cx(3.4, 1.7)} y={cy(3.4, 1.7)} z={0.6} text="← feedback" />
      <IsoAgent {...box(0, 0, 1.1, 1.1)} z={0.25} s={1.1} label="generator" />
      <Box u={6.6} v={0} w={1.2} d={1.2} h={0.9} color="yellow" icon="🧐" label="evaluator" active />
      <IsoDocs {...box(8.6, -1.2, 0.7, 0.7)} z={0.25} s={0.7} count={2} label="rubric" />
    </IsoScene>
  )
}

/* ------------------------------ ReAct (FlowPlayer) ------------------------------ */
export function ReActFlow() {
  return (
    <FlowPlayer
      title="🧠 ReAct: Thought → Action → Observation"
      steps={[
        { title: 'Question', body: '“How tall is the Eiffel Tower in Burj Khalifas?”', active: ['user', 'agent'] },
        { title: 'Thought', body: 'The model reasons in words: “I need both heights. Search the Eiffel Tower first.” Writing the reasoning down keeps it on track.', active: ['agent', 'think'] },
        { title: 'Action', body: 'It picks a tool and an input: search["Eiffel Tower height"].', active: ['agent', 'search'] },
        { title: 'Observation', body: 'Your code runs the tool and pastes the result back: “330 m”. Real data, not a guess.', active: ['search', 'agent'] },
        { title: 'Thought → Action → Observation, again', body: 'Repeat for the Burj Khalifa (828 m), then calculate[330/828] → 0.40. Each observation shapes the next thought.', active: ['agent', 'think', 'calc'] },
        { title: 'Final answer', body: '“About 0.4 Burj Khalifas — the Burj is ~2.5× taller.”', active: ['agent', 'out'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={H} label="ReAct loop with thought bubble and tools">
          <Pads at={[[0, 0], [3.4, 0], [7.4, -2.0], [7.4, 2.0], [3.4, 3.2]]} />
          <Pipe a={[0.6, 0]} b={[2.6, 0]} color="orange" dim={isDim('user')} active={isActive('user')} />
          <Pipe a={[4.0, -0.3]} b={[6.7, -2.0]} color="blue" bidirectional dim={isDim('search')} active={isActive('search')} />
          <Pipe a={[4.0, 0.3]} b={[6.7, 2.0]} color="blue" bidirectional dim={isDim('calc')} active={isActive('calc')} />
          <Pipe a={[3.4, 0.6]} b={[3.4, 2.4]} z={0.5} color="green" dim={isDim('out')} active={isActive('out')} />
          <IsoPerson {...box(0, 0, 0.6, 0.6)} z={0.25} label="question" active={isActive('user')} dim={isDim('user')} />
          <IsoAgent {...box(3.4, 0, 1.1, 1.1)} z={0.25} s={1.1} label="agent" active={isActive('agent')} dim={isDim('agent')} />
          <IsoCloud x={cx(1.4, -3.4)} y={cy(1.4, -3.4)} z={1.2} s={0.8} icon="💭" label="Thought" active={isActive('think')} dim={isDim('think')} />
          <Box u={7.4} v={-2.0} color="blue" icon="🔎" label="search" active={isActive('search')} dim={isDim('search')} />
          <Box u={7.4} v={2.0} color="blue" icon="🧮" label="calculate" active={isActive('calc')} dim={isDim('calc')} />
          <Box u={3.4} v={3.2} w={0.9} d={0.8} h={0.4} color="green" icon="✅" label="final answer" active={isActive('out')} dim={isDim('out')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ Plan-and-execute ------------------------------ */
export function PlanExecScene() {
  return (
    <IsoScene unit={U} maxHeight={H} label="Planner writes a checklist, executor works through it, re-planning as needed">
      <Pads at={[[0, 0], [3.2, 0], [6.4, 0], [9.6, 0]]} />
      <Pipe a={[0.7, 0]} b={[2.6, 0]} z={0.8} z2={0.5} color="violet" />
      <Pipe a={[3.7, 0]} b={[5.6, 0]} z={0.5} color="violet" />
      <Pipe a={[7.0, 0]} b={[8.8, 0]} color="blue" bidirectional />
      <Pipe a={[6.4, 0.6]} b={[0.2, 0.6]} via={[[6.4, 2.9], [0.2, 2.9]]} z={0.3} color="orange" />
      <IsoLabel x={cx(3.3, 3.2)} y={cy(3.3, 3.2)} z={0.3} text="↺ re-plan when reality differs" />
      <IsoOrb x={cx(0, 0)} y={cy(0, 0)} z={0.5} r={0.55} icon="🗺️" color="violet" label="planner" sublabel="strong model" />
      <IsoDocs {...box(3.2, 0, 1, 1)} z={0.25} count={4} label="plan ☑☐☐☐" />
      <IsoAgent {...box(6.4, 0, 1, 1)} z={0.25} color="aqua" label="executor" sublabel="cheaper model" active />
      <Box u={9.6} v={0} color="blue" icon="🛠️" label="tools" />
    </IsoScene>
  )
}

/* ------------------------------ Reflexion ------------------------------ */
export function ReflexionScene() {
  return (
    <IsoScene unit={U} maxHeight={H} label="Attempt, test, reflect, retry with lessons">
      <Pads at={[[0, 0], [3.4, 0], [6.8, 0], [3.4, 2.9]]} />
      <Pipe a={[0.7, 0]} b={[2.8, 0]} color="violet" />
      <Pipe a={[4.0, 0]} b={[6.2, 0]} color="violet" />
      <Pipe a={[6.8, 0.6]} b={[4.2, 2.9]} via={[[6.8, 2.9]]} z={0.5} color="red" />
      <Pipe a={[2.6, 2.9]} b={[0.2, 0.8]} via={[[0.2, 2.9]]} z={0.5} color="aqua" />
      <IsoLabel x={cx(8.2, 2.9)} y={cy(8.2, 2.9)} z={0.4} text="❌ tests fail" />
      <IsoLabel x={cx(-0.9, 2.2)} y={cy(-0.9, 2.2)} z={0.4} text="📝 lesson" />
      <IsoAgent {...box(0, 0, 1, 1)} z={0.25} label="actor" />
      <IsoDocs {...box(3.4, 0, 0.8, 0.8)} z={0.25} s={0.8} count={2} label="attempt #2" />
      <Box u={6.8} v={0} color="green" icon="🧪" label="run tests" sublabel="external signal" active />
      <IsoDatabase x={cx(3.4, 2.9)} y={cy(3.4, 2.9)} z={0.25} s={0.8} color="aqua" label="lessons memory" />
    </IsoScene>
  )
}

/* ------------------------------ Tree of thoughts ------------------------------ */
export function TreeScene() {
  const kids = [
    { v: -2.6, score: 3, keep: false },
    { v: 0.4, score: 8, keep: true },
    { v: 3.4, score: 6, keep: true },
  ]
  const grand = [
    { v: -0.9, score: 9, best: true, from: 0.4 },
    { v: 1.7, score: 4, best: false, from: 0.4 },
    { v: 4.3, score: 5, best: false, from: 3.4 },
  ]
  return (
    <IsoScene unit={U} maxHeight={440} label="Tree of thoughts: expand, score, prune">
      <Pads at={[[0, 0.4], [3.2, -2.6, 1.4], [3.2, 0.4, 1.4], [3.2, 3.4, 1.4], [6.4, -0.9, 1.4], [6.4, 1.7, 1.4], [6.4, 4.3, 1.4], [9.6, -0.9, 1.4]]} />
      {kids.map((k, i) => (
        <Pipe key={`r${i}`} a={[0.6, 0.4]} b={[2.8, k.v]} z={0.4} color={k.keep ? 'violet' : 'slate'} animated={k.keep} dim={!k.keep} arrow={false} />
      ))}
      {grand.map((g, i) => (
        <Pipe key={`g${i}`} a={[3.6, g.from]} b={[5.9, g.v]} z={0.4} color={g.best ? 'green' : 'slate'} dim={!g.best} arrow={false} />
      ))}
      <Pipe a={[7.0, -0.9]} b={[8.9, -0.9]} z={0.4} color="green" />
      <Box u={0} v={0.4} color="violet" icon="❓" label="problem" />
      {kids.map((k, i) => (
        <Box key={i} u={3.2} v={k.v} w={0.8} d={0.8} h={0.5} color={k.keep ? 'violet' : 'slate'} label={`score ${k.score}/10`} sublabel={k.keep ? 'keep' : 'pruned'} dim={!k.keep} />
      ))}
      {grand.map((g, i) => (
        <Box key={`gb${i}`} u={6.4} v={g.v} w={0.8} d={0.8} h={0.5} color={g.best ? 'green' : 'slate'} label={`score ${g.score}/10`} active={g.best} dim={!g.best} />
      ))}
      <Box u={9.6} v={-0.9} w={0.8} d={0.8} h={0.6} color="green" icon="🏁" label="best path" />
    </IsoScene>
  )
}

/* ------------------------------ Human in the loop ------------------------------ */
export function HitlScene() {
  return (
    <IsoScene unit={U} maxHeight={H} label="An approval checkpoint before a risky action">
      <Pads at={[[0, 0], [3.7, 0], [7.4, 0], [3.7, 2.9]]} />
      <Pipe a={[0.7, 0]} b={[2.9, 0]} color="violet" />
      <Pipe a={[4.5, 0]} b={[6.8, 0]} color="green" />
      <Pipe a={[3.7, 0.5]} b={[3.7, 2.3]} z={0.4} color="orange" bidirectional />
      <IsoLabel x={cx(5.6, -0.9)} y={cy(5.6, -0.9)} z={0.9} text="✅ approved" />
      <IsoAgent {...box(0, 0, 1, 1)} z={0.25} label="agent" sublabel="wants to send" />
      <Box u={3.7} v={0} w={1.2} d={1.1} h={0.35} color="yellow" icon="⏸️" label="checkpoint" active />
      <IsoPerson {...box(3.7, 2.9, 0.6, 0.6)} z={0.25} label="human" sublabel="approve / edit / reject" />
      <Box u={7.4} v={0} color="red" icon="✉️" label="send_email" sublabel="irreversible" />
    </IsoScene>
  )
}

/* ------------------------------ Code as action ------------------------------ */
export function CodeActScene() {
  return (
    <IsoScene unit={U} maxHeight={H} label="Agent writes one code snippet that calls several tools inside a sandbox">
      <Pads at={[[0, 0], [2.8, 0, 1.4], [6.5, 0, 3.8], [10.4, 0, 1.4]]} />
      <Pipe a={[0.7, 0]} b={[2.2, 0]} color="violet" />
      <Pipe a={[3.4, 0]} b={[4.6, 0]} z={0.5} color="violet" />
      <Pipe a={[8.4, 0]} b={[9.8, 0]} z={0.5} color="green" />
      <IsoAgent {...box(0, 0, 1, 1)} z={0.25} label="agent" />
      <IsoDocs {...box(2.8, 0, 0.8, 0.8)} z={0.25} s={0.8} count={1} label="python snippet" />
      <Box u={6.5} v={0} w={3.2} d={3.2} h={1.3} color="blue" glass labelPos="none" />
      <Box u={5.6} v={0} w={0.7} d={0.7} h={0.5} color="yellow" icon="📈" labelPos="none" />
      <Box u={6.5} v={-0.6} w={0.7} d={0.7} h={0.5} color="yellow" icon="📈" labelPos="none" />
      <Box u={7.4} v={0} w={0.7} d={0.7} h={0.5} color="aqua" icon="➗" labelPos="none" />
      <IsoLabel x={cx(6.5, 0)} y={cy(6.5, 0)} z={2.9} text="sandbox" sub="2 tool calls + maths, in ONE step" variant="dark" />
      <Box u={10.4} v={0} w={0.8} d={0.8} h={0.5} color="green" icon="✅" label="answer" />
    </IsoScene>
  )
}

/* ------------------------------ Complexity ladder (FlowPlayer) ------------------------------ */
const LADDER = [
  { name: 'Single LLM call', icon: '💬', body: 'Classify, summarise, extract, answer with retrieved context. One request, one response. Most features stop here — and that’s great.' },
  { name: 'Prompt chain', icon: '⛓️', body: 'The task splits cleanly into fixed steps. Add gates between them.' },
  { name: 'Routing', icon: '🧭', body: 'Inputs come in distinct types that deserve different prompts or models.' },
  { name: 'Parallelization', icon: '🔀', body: 'Independent subtasks (sectioning) or you want confidence through several attempts (voting).' },
  { name: 'Orchestrator–workers', icon: '🎼', body: 'Subtasks can’t be known in advance; an LLM decides them per input.' },
  { name: 'Evaluator–optimizer', icon: '🔁', body: 'Quality clearly improves with feedback and you can state the criteria.' },
  { name: 'Autonomous agent', icon: '🤖', body: 'Open-ended problems where you can’t predict the number of steps. Needs sandboxing, budgets, checkpoints.' },
  { name: 'Multi-agent', icon: '👥', body: 'Huge, parallelisable, high-value tasks that overflow one context window. The most expensive rung.' },
]

export function LadderFlow() {
  const step = 1.75
  const hOf = (i: number) => 0.3 + i * 0.42
  const colorOf = (i: number): IsoColor => (i <= 1 ? 'green' : i <= 3 ? 'yellow' : i <= 5 ? 'orange' : 'red')
  return (
    <FlowPlayer title="🪜 The complexity ladder — climb only as high as you must" steps={LADDER.map((l, i) => ({ title: `${i + 1}. ${l.icon} ${l.name}`, body: l.body, active: [String(i)] }))}>
      {({ step: s }) => (
        <IsoScene unit={44} maxHeight={H} label="A staircase of increasingly complex patterns">
          <Pads at={LADDER.map((_, i) => [i * step, 0, 1.55] as [number, number, number])} />
          {LADDER.map((l, i) => (
            <Box key={i} u={i * step} v={0} w={1.15} d={1.15} h={hOf(i)} color={colorOf(i)} icon={l.icon} labelPos="none" active={i === s} dim={i > s} />
          ))}
          <IsoLabel x={cx(s * step, 0)} y={cy(s * step, 0)} z={0.25 + hOf(s) + 1.25} text={LADDER[s].name} variant="dark" />
          <IsoLabel x={cx(0.6, 1.7)} y={cy(0.6, 1.7)} z={0} text="← cheap · fast · predictable" variant="plain" />
          <IsoLabel x={cx((LADDER.length - 1.6) * step, 1.7)} y={cy((LADDER.length - 1.6) * step, 1.7)} z={0} text="flexible · costly · riskier →" variant="plain" />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ Budgets & tripwires (FlowPlayer) ------------------------------ */
const GUARDS: { id: string; u: number; icon: string; label: string; color: IsoColor; fill: number[] }[] = [
  // fill level (0–1) of each meter at each of the 6 steps
  { id: 'steps', u: 3.2, icon: '🔢', label: 'step counter', color: 'blue', fill: [0.15, 0.45, 0.55, 0.6, 0.7, 0.75] },
  { id: 'tokens', u: 6.0, icon: '🪙', label: 'token budget', color: 'yellow', fill: [0.1, 0.35, 0.8, 0.85, 0.9, 0.95] },
  { id: 'clock', u: 8.8, icon: '⏱️', label: 'deadline', color: 'aqua', fill: [0.1, 0.3, 0.5, 0.75, 0.8, 0.85] },
  { id: 'loops', u: 11.6, icon: '🔁', label: 'repeat detector', color: 'pink', fill: [0, 0.2, 0.3, 0.4, 1, 1] },
]

const GV = -2.2 // screen row the meters stand on

export function BudgetGuardFlow() {
  return (
    <FlowPlayer
      title="🚦 Tripwires around the loop — every agent needs more than one way to stop"
      steps={[
        { title: 'A normal loop', body: 'The agent calls the model, runs tools, feeds results back. On a good day it stops by itself (end_turn). Your job is the bad days.', active: ['agent', 'tools'] },
        { title: 'Count the steps', body: 'A hard cap on model calls. Cheap to implement, and the last line of defence against runaway loops.', active: ['agent', 'steps'] },
        { title: 'Count tokens (= dollars)', body: 'Step counts lie: one step can read a 200-page PDF. Track input + output tokens across the run and stop at a budget.', active: ['agent', 'tokens'] },
        { title: 'Watch the clock', body: 'Users and upstream services have deadlines. Check a wall-clock deadline before every model call and every slow tool.', active: ['agent', 'clock'] },
        { title: 'Detect loops', body: 'The same tool with the same arguments, again and again, means the agent is stuck. Hash (name, args); after N repeats, tell the model to change approach.', active: ['agent', 'loops'] },
        { title: 'Escalate gracefully', body: 'When any tripwire fires, don’t crash: return a partial result and the reason, or hand over to a human or a fallback. That is a product feature, not a failure.', active: ['loops', 'human'] },
      ]}
    >
      {({ step, isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={430} label="An agent loop surrounded by four budget meters and an escalation path to a human">
          <Pads at={[[0, 0], [-3.6, 0, 1.3], ...GUARDS.map((g) => [g.u, GV, 1.4] as [number, number, number]), [11.6, 3.4]]} />
          <Pipe a={[-0.7, 0]} b={[-3.0, 0]} color="blue" bidirectional dim={isDim('tools')} active={isActive('tools')} />
          {GUARDS.map((g) => (
            <Pipe key={g.id} a={[0.7, -0.2]} b={[g.u - 0.5, GV + 0.3]} z={0.45} color={g.color} dim={isDim(g.id)} active={isActive(g.id)} />
          ))}
          <Pipe a={[11.6, GV + 0.6]} b={[11.6, 2.8]} z={0.4} color="red" dim={isDim('human')} active={isActive('human')} />
          <IsoAgent {...box(0, 0, 1.1, 1.1)} z={0.25} s={1.1} label="agent loop" active={isActive('agent')} dim={isDim('agent')} />
          <Box u={-3.6} v={0} w={0.8} d={0.8} h={0.6} color="blue" icon="🛠️" label="tools" active={isActive('tools')} dim={isDim('tools')} />
          {GUARDS.map((g) => {
            const f = g.fill[step]
            const tripped = f >= 1
            return (
              <Box key={g.id} u={g.u} v={GV} w={0.8} d={0.8} h={0.15 + f * 1.1} color={tripped ? 'red' : g.color} icon={g.icon} label={g.label} sublabel={tripped ? 'TRIPPED' : `${Math.round(f * 100)}%`} active={isActive(g.id)} dim={isDim(g.id)} />
            )
          })}
          <IsoPerson {...box(11.6, 3.4, 0.6, 0.6)} z={0.25} label="human / fallback" sublabel="partial result + reason" active={isActive('human')} dim={isDim('human')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
