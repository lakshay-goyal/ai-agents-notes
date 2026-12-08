import { FlowPlayer, IsoBlock, IsoConnector, IsoOrb, IsoPerson, IsoPlatform, IsoScene, PostLink } from '@/kit'
import { PHASES } from './phases'

/** screen-space layout → world coords. X = horizontal (x − y), Y = vertical (x + y). */
const toWorld = (X: number, Y: number) => ({ x: (X + Y) / 2, y: (Y - X) / 2 })
const STEP_X = 4.6
const STEP_Y = 7.2
const POS = PHASES.map((_, i) => {
  const row = Math.floor(i / 4)
  const c = i % 4
  const X = (row % 2 === 0 ? c : 3 - c) * STEP_X
  return toWorld(X, row * STEP_Y)
})

const PLATFORM_COLORS: Record<string, string> = {
  violet: '#efebfd',
  blue: '#e6f0fc',
  orange: '#fdeee6',
  aqua: '#e0f6f0',
  yellow: '#fdf4dd',
  pink: '#fdeef4',
  green: '#e3f3e6',
  red: '#fde9e9',
}

function JourneyScene({ isActive, isDim, unit = 38, maxHeight = 560 }: { isActive: (id: string) => boolean; isDim: (id: string) => boolean; unit?: number; maxHeight?: number }) {
  const start = toWorld(-3.4, 0)
  const end = toWorld(3 * STEP_X + 3.8, 2 * STEP_Y)
  const platforms = PHASES.map((p, i) => (
    <IsoPlatform key={`p${p.id}`} x={POS[i].x - 1.1} y={POS[i].y - 1.1} w={2.2} d={2.2} color={PLATFORM_COLORS[p.color]} dim={isDim(p.id)} />
  ))
  const blocks = PHASES.map((p, i) => (
    <IsoBlock
      key={`b${p.id}`}
      x={POS[i].x - 0.5}
      y={POS[i].y - 0.5}
      z={0.25}
      w={1}
      d={1}
      h={0.5 + i * 0.06}
      color={p.color}
      icon={p.icon}
      label={`${p.n} · ${p.short}`}
      active={isActive(p.id)}
      dim={isDim(p.id)}
    />
  ))
  const paths = PHASES.slice(1).map((p, i) => (
    <IsoConnector
      key={`c${p.id}`}
      from={[POS[i].x, POS[i].y, 0.3]}
      to={[POS[i + 1].x, POS[i + 1].y, 0.3]}
      color="#b9ae9c"
      arrow={false}
      packets={1}
      duration={3}
      active={isActive(p.id)}
      dim={isDim(p.id) && isDim(PHASES[i].id)}
    />
  ))
  return (
    <IsoScene unit={unit} maxHeight={maxHeight} label="A winding path of twelve platforms, one per phase, from idea to a production agent with an eval flywheel.">
      {platforms}
      {paths}
      {blocks}
      <IsoPerson x={start.x} y={start.y} z={0} label="You, today" dim={isDim('start')} />
      <IsoConnector from={[start.x, start.y, 0.3]} to={[POS[0].x, POS[0].y, 0.3]} color="#b9ae9c" arrow={false} dim={isDim('spec')} />
      <IsoOrb x={end.x} y={end.y} z={0.5} r={0.55} color="yellow" icon="🏆" label="Production agent" dim={isDim('monitor')} />
      <IsoConnector from={[POS[11].x, POS[11].y, 0.3]} to={[end.x, end.y, 0.3]} color="#b9ae9c" arrow dim={isDim('monitor')} />
    </IsoScene>
  )
}

export function JourneyMap() {
  return <JourneyScene isActive={() => false} isDim={() => false} unit={40} maxHeight={600} />
}

export function JourneyPlayer() {
  const steps = PHASES.map((p) => ({
    title: (
      <>
        Phase {p.n} · {p.icon} {p.title}
      </>
    ),
    body: (
      <>
        <strong>Deliverable:</strong> {p.deliverable}{' '}
        <span className="whitespace-nowrap">
          → <PostLink to={p.chapters[0]} />
        </span>
      </>
    ),
    active: [p.id],
  }))
  return (
    <FlowPlayer title="🧭 Walk the path: one phase at a time" steps={steps}>
      {({ isActive, isDim }) => <JourneyScene isActive={isActive} isDim={isDim} unit={34} maxHeight={430} />}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  The eval flywheel                                                          */
/* -------------------------------------------------------------------------- */

export function FlywheelScene() {
  return (
    <IsoScene unit={40} maxHeight={440} label="The eval flywheel: ship, observe production, evaluate and find failures, improve, and ship again, while the golden dataset grows in the middle.">
      <IsoPlatform x={0} y={0} w={9} d={9} color="#efebfd" />
      <IsoBlock x={0.8} y={0.8} z={0.25} w={1.3} d={1.3} h={0.9} color="blue" icon="🚀" label="1 · Ship" sublabel="behind the CI gate" labelPos="top" />
      <IsoBlock x={6.9} y={0.8} z={0.25} w={1.3} d={1.3} h={0.9} color="pink" icon="🔭" label="2 · Observe" sublabel="traces · 👎 · online evals" />
      <IsoBlock x={6.9} y={6.9} z={0.25} w={1.3} d={1.3} h={0.9} color="orange" icon="🔍" label="3 · Analyse" sublabel="read & cluster failures" />
      <IsoBlock x={0.8} y={6.9} z={0.25} w={1.3} d={1.3} h={0.9} color="green" icon="🛠️" label="4 · Improve" sublabel="prompt · tools · RAG · model" />
      <IsoOrb x={4.5} y={4.5} z={0.5} r={0.7} color="yellow" icon="📋" label="golden eval set" sublabel="+ new cases every week" labelPos="top" />
      <IsoConnector from={[2.1, 1.45, 0.7]} to={[6.9, 1.45, 0.7]} color="blue" />
      <IsoConnector from={[7.55, 2.1, 0.7]} to={[7.55, 6.9, 0.7]} color="pink" />
      <IsoConnector from={[6.9, 7.55, 0.7]} to={[2.1, 7.55, 0.7]} color="orange" />
      <IsoConnector from={[1.45, 6.9, 0.7]} to={[1.45, 2.1, 0.7]} color="green" />
      <IsoConnector from={[6.9, 7.2, 0.5]} to={[5.0, 5.0, 0.6]} color="yellow" dashed />
    </IsoScene>
  )
}
