import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoConnector,
  IsoDatabase,
  IsoDocs,
  IsoOrb,
  IsoPlatform,
  IsoScene,
  IsoServer,
  type IsoColor,
} from '@/kit'

/*
 * Layout in SCREEN units: u = right, v = down (1 unit ≈ one tile on screen).
 *   x = v + u/√3,  y = v − u/√3
 * Objects with the same u sit in the same screen column, so give neighbours ≥ 3 units of u
 * (or ≥ 3 units of v when they share a column) so their label pills don't collide.
 */
const S3 = Math.sqrt(3)
type P3 = [number, number, number]
const cx = (u: number, v: number) => v + u / S3
const cy = (u: number, v: number) => v - u / S3
const pt = (u: number, v: number, z = 0.6): P3 => [cx(u, v), cy(u, v), z]
const box = (u: number, v: number, w = 1, d = 1) => ({ x: cx(u, v) - w / 2, y: cy(u, v) - d / 2 })
const ctr = (u: number, v: number) => ({ x: cx(u, v), y: cy(u, v) })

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
type PipeProps = { a: [number, number]; b: [number, number]; z?: number; z2?: number; via?: [number, number][]; color?: IsoColor; bidirectional?: boolean; arrow?: boolean; packets?: number; dashed?: boolean; label?: string } & Dim
function Pipe({ a, b, z = 0.6, z2, via, ...rest }: PipeProps) {
  return <IsoConnector from={pt(a[0], a[1], z)} to={pt(b[0], b[1], z2 ?? z)} via={via?.map(([u, v]) => pt(u, v, z))} {...rest} />
}
Pipe.isoLayer = -0.5

type BlockProps = { u: number; v: number; s?: number; h?: number; z?: number; color?: IsoColor; icon?: string; label?: string; sublabel?: string; labelPos?: 'top' | 'bottom' | 'none'; glass?: boolean; topText?: string } & Dim
function Blk({ u, v, s = 1, h = 0.6, z = 0.25, ...rest }: BlockProps) {
  return <IsoBlock {...box(u, v, s, s)} w={s} d={s} h={h} z={z} {...rest} />
}
Blk.isoBox = ({ u, v, s = 1, h = 0.6, z = 0.25 }: BlockProps) => {
  const b = box(u, v, s, s)
  return { x0: b.x, x1: b.x + s, y0: b.y, y1: b.y + s, z0: z, z1: z + h }
}

/* ------------------------------ 1. The decision ladder ------------------------------ */
const RUNGS: { icon: string; label: string; sub: string; color: IsoColor }[] = [
  { icon: '📏', label: 'evals', sub: 'always first', color: 'aqua' },
  { icon: '✍️', label: 'prompt', sub: 'minutes', color: 'aqua' },
  { icon: '📚', label: 'context / RAG', sub: 'hours', color: 'blue' },
  { icon: '🛠️', label: 'better tools', sub: 'hours–days', color: 'blue' },
  { icon: '🧠', label: 'stronger model', sub: 'one line', color: 'violet' },
  { icon: '🎓', label: 'SFT / distil', sub: 'weeks', color: 'orange' },
  { icon: '🎯', label: 'RL', sub: 'weeks–months', color: 'red' },
]

export function LadderScene() {
  const STEP = 3.4
  return (
    <IsoScene unit={32} maxHeight={340} label="A staircase of seven rungs: evals, prompt, context and RAG, better tools, a stronger model, supervised fine-tuning or distillation, and reinforcement learning. Each rung is taller and more expensive.">
      <Pads at={RUNGS.map((_, i) => [i * STEP, 0, 1.8] as [number, number, number])} />
      {RUNGS.map((r, i) => (
        <Blk
          key={r.label}
          u={i * STEP}
          v={0}
          s={1.3}
          h={0.35 + i * 0.38}
          color={r.color}
          icon={r.icon}
          label={r.label}
          sublabel={r.sub}
        />
      ))}
    </IsoScene>
  )
}

/* ------------------------------ 2. LoRA: one frozen base, many tiny adapters ------------------------------ */
export function LoraScene() {
  const adapters: { v: number; color: IsoColor; label: string; sub: string }[] = [
    { v: -3.2, color: 'orange', label: 'support LoRA', sub: '~60 MB' },
    { v: 0, color: 'pink', label: 'SQL LoRA', sub: '~60 MB' },
    { v: 3.2, color: 'green', label: 'billing LoRA', sub: '~60 MB' },
  ]
  return (
    <IsoScene unit={40} maxHeight={380} label="A large frozen base model in the middle with three small LoRA adapter blocks plugged into it">
      <Pads at={[[0, 0, 3], ...adapters.map((a) => [5.6, a.v, 1.4] as [number, number, number])]} />
      {adapters.map((a) => (
        <Pipe key={a.label} a={[4.9, a.v]} b={[1.3, a.v * 0.25]} z={0.55} z2={1.0} color={a.color} />
      ))}
      <Blk u={0} v={0} s={2.2} h={1.9} color="slate" glass icon="🧊" label="base model (frozen)" sublabel="9B weights · 18 GB in bf16" />
      {adapters.map((a) => (
        <Blk key={a.label} u={5.6} v={a.v} s={0.9} h={0.3} color={a.color} label={a.label} sublabel={a.sub} />
      ))}
    </IsoScene>
  )
}

/* ------------------------------ 3. GRPO loop (FlowPlayer) ------------------------------ */
const TRIES = [
  { v: -4.5, r: '+1.0', good: true },
  { v: -1.5, r: '−1.0', good: false },
  { v: 1.5, r: '+0.9', good: true },
  { v: 4.5, r: '0.0', good: false },
]

export function GrpoFlow() {
  return (
    <FlowPlayer
      title="🎯 One step of GRPO on an agent task"
      steps={[
        {
          title: 'Pick a task',
          body: 'A task comes from the training set: “Customer says order A-4411 arrived broken.” The correct outcome (refund $89) is known to the grader, not to the model.',
          active: ['task', 'policy'],
        },
        {
          title: 'Let the model try several times',
          body: 'The current model (the policy) attempts the SAME task G times — here 4, usually 8–16. Sampling makes every attempt a bit different: different tool calls, different order, different final answer.',
          active: ['policy', 't0', 't1', 't2', 't3'],
        },
        {
          title: 'Every attempt runs in a sandbox, then gets scored',
          body: 'Each attempt really calls tools against a fake environment. When it ends, the grader checks the end state: was exactly $89 refunded? Was anything over $200 escalated? That gives one number per attempt.',
          active: ['t0', 't1', 't2', 't3', 'grader'],
        },
        {
          title: 'Compare attempts with each other',
          body: 'GRPO’s trick: no separate critic model. An attempt’s advantage = (its reward − the group average) ÷ the group’s spread. Better than its siblings → positive; worse → negative.',
          active: ['grader', 'adv', 't0', 't1', 't2', 't3'],
        },
        {
          title: 'Nudge the weights, repeat thousands of times',
          body: 'Make the tokens of positive-advantage attempts a little more likely and the negative ones a little less. Then sample new tasks and go again. If all G attempts score the same, the group teaches nothing — so tasks must be neither too easy nor impossible.',
          active: ['update', 'policy'],
        },
      ]}
    >
      {({ isActive, isDim, step }) => {
        const scored = step >= 2
        const judged = step >= 3
        return (
          <IsoScene unit={36} maxHeight={430} label="A task goes to the policy model, which makes four attempts; a grader scores each one and the results update the model">
            <Pads at={[[0, 0, 1.6], [3.9, 0, 2], ...TRIES.map((t) => [8, t.v, 1.4] as [number, number, number]), [12.2, 0, 1.8]]} />
            <Pipe a={[0.7, 0]} b={[2.9, 0]} color="orange" active={isActive('task')} dim={isDim('task')} />
            {TRIES.map((t, i) => (
              <Pipe key={i} a={[4.9, 0]} b={[7.3, t.v]} z={0.55} color="violet" active={isActive(`t${i}`)} dim={isDim(`t${i}`)} />
            ))}
            {TRIES.map((t, i) => (
              <Pipe key={`g${i}`} a={[8.7, t.v]} b={[11.4, 0]} z={0.4} color="aqua" active={isActive('grader')} dim={isDim('grader')} />
            ))}
            <Pipe a={[12.2, -0.9]} b={[3.9, -1.1]} via={[[12.2, -6.4], [3.9, -6.4]]} z={0.25} color="green" dashed active={isActive('update')} dim={isDim('update')} label="update weights" />
            <IsoDocs {...box(0, 0, 0.8, 0.8)} z={0.25} s={0.8} count={3} label="task" sublabel="refund A-4411" active={isActive('task')} dim={isDim('task')} />
            <IsoOrb {...ctr(3.9, 0.45)} z={0.25} r={0.75} color="violet" icon="🤖" label="policy model" sublabel="the one we train" active={isActive('policy')} dim={isDim('policy')} />
            {TRIES.map((t, i) => (
              <Blk
                key={i}
                u={8}
                v={t.v}
                s={0.8}
                h={0.45}
                color={judged ? (t.good ? 'green' : 'red') : 'white'}
                label={`try ${i + 1}`}
                sublabel={scored ? `reward ${t.r}` : 'running…'}
                active={isActive(`t${i}`)}
                dim={isDim(`t${i}`)}
              />
            ))}
            <Blk u={12.2} v={0} s={1.1} h={0.8} color="aqua" icon="🧪" label="grader" sublabel={judged ? 'advantage = r − mean' : 'checks end state'} active={isActive('grader') || isActive('adv')} dim={isDim('grader') && isDim('adv')} />
          </IsoScene>
        )
      }}
    </FlowPlayer>
  )
}

/* ------------------------------ 4. Distillation ------------------------------ */
export function DistillScene() {
  return (
    <IsoScene unit={38} maxHeight={320} label="A large teacher model produces many traces, a filter keeps only graded-good ones, and a small student model is trained on them">
      <Pads at={[[0, 0, 2.2], [4.2, 0, 1.6], [8.4, 0, 1.6], [12.6, 0, 1.8]]} />
      <Pipe a={[1.1, 0]} b={[3.5, 0]} color="violet" packets={2} />
      <Pipe a={[4.9, 0]} b={[7.7, 0]} color="aqua" packets={2} />
      <Pipe a={[9.1, 0]} b={[11.9, 0]} color="green" />
      <IsoOrb {...ctr(0, 0.5)} z={0.25} r={0.95} color="violet" icon="🧠" label="teacher" sublabel="frontier model, slow & $$$" />
      <IsoDocs {...box(4.2, 0, 0.9, 0.9)} z={0.25} s={0.9} count={4} label="10,000 traces" sublabel="real inputs" />
      <Blk u={8.4} v={0} s={1} h={0.7} color="aqua" icon="🧪" label="graders" sublabel="keep the ~70% that pass" />
      <IsoOrb {...ctr(12.6, 0.3)} z={0.25} r={0.5} color="green" icon="🐣" label="student" sublabel="small model, fast & cheap" />
    </IsoScene>
  )
}

/* ------------------------------ 5. The data flywheel ------------------------------ */
export function FlywheelScene() {
  const P = {
    agent: [0, -3.4] as [number, number],
    store: [5.2, -3.4] as [number, number],
    grade: [9.6, 0] as [number, number],
    data: [5.2, 3.4] as [number, number],
    train: [0, 3.4] as [number, number],
    gate: [-4.4, 0] as [number, number],
  }
  return (
    <IsoScene unit={36} maxHeight={420} label="A loop: the production agent writes traces to a store, traces are graded and filtered into a dataset, a model is trained, it must pass an eval gate, and then it is deployed back into production">
      <Pads at={Object.values(P).map(([u, v]) => [u, v, 1.6] as [number, number, number])} />
      <Pipe a={[0.8, -3.4]} b={[4.4, -3.4]} color="blue" />
      <Pipe a={[5.9, -2.9]} b={[9.0, -0.5]} color="blue" />
      <Pipe a={[9.0, 0.5]} b={[5.9, 2.9]} color="aqua" />
      <Pipe a={[4.4, 3.4]} b={[0.8, 3.4]} color="orange" />
      <Pipe a={[-0.7, 2.9]} b={[-3.8, 0.5]} color="violet" />
      <Pipe a={[-3.8, -0.5]} b={[-0.7, -2.9]} color="green" />
      <IsoAgent {...box(...P.agent, 0.8, 0.8)} z={0.25} s={0.8} color="violet" label="agent in prod" sublabel="real users" />
      <IsoDatabase {...ctr(...P.store)} z={0.25} s={0.8} label="trace store" sublabel="observability" />
      <Blk u={P.grade[0]} v={P.grade[1]} s={0.9} h={0.6} color="aqua" icon="🧪" label="grade & filter" sublabel="+ scrub PII" />
      <IsoDocs {...box(...P.data, 0.8, 0.8)} z={0.25} s={0.8} count={3} label="dataset" sublabel="train / val / test" />
      <IsoServer {...box(...P.train, 0.8, 0.8)} z={0.25} s={0.8} units={3} label="train" sublabel="SFT → RL" />
      <Blk u={P.gate[0]} v={P.gate[1]} s={0.9} h={0.7} color="yellow" icon="🚦" label="eval gate" sublabel="beat the baseline?" />
    </IsoScene>
  )
}
