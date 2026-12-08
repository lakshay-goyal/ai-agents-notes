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
} from '@/kit'
import { IsoScene } from '@/kit'

/** screen-space helper: U = screen right, V = screen down (tile units) → iso x,y */
const at = (U: number, V: number) => ({ x: (U + V) / 2, y: (V - U) / 2 })
const mid = (U: number, V: number, w: number, z: number): [number, number, number] => {
  const p = at(U, V)
  return [p.x + w / 2, p.y + w / 2, z]
}
/** centre point (x,y) of a w-wide footprint placed with at(U,V) */
const ctr = (U: number, V: number, w = 1) => {
  const p = at(U, V)
  return { x: p.x + w / 2, y: p.y + w / 2 }
}
function Pad({ U, V, w = 1, m = 0.3, color }: { U: number; V: number; w?: number; m?: number; color?: string }) {
  const p = at(U, V)
  return <IsoPlatform x={p.x - m} y={p.y - m} w={w + 2 * m} d={w + 2 * m} color={color} />
}
Pad.isoLayer = -1

/* -------------------------------------------------------------------------- */
/*  1. The benchmark obstacle course                                          */
/* -------------------------------------------------------------------------- */

type Station = { id: string; U: number; V: number; icon: string; label: string; sub: string; color: string }
const TOP = -2.6
const BOT = 4.4
const ST: Station[] = [
  { id: 'swe', U: 4.7, V: TOP, icon: '🐛', label: 'SWE-bench', sub: 'fix real GitHub issues', color: 'blue' },
  { id: 'term', U: 9.4, V: TOP, icon: '⌨️', label: 'Terminal-Bench', sub: 'work in a shell', color: 'slate' },
  { id: 'tau', U: 14.1, V: TOP, icon: '🎧', label: 'τ²-bench · BFCL', sub: 'tools + policy + users', color: 'orange' },
  { id: 'web', U: 14.1, V: BOT, icon: '🌐', label: 'WebArena', sub: 'operate websites', color: 'aqua' },
  { id: 'os', U: 9.4, V: BOT, icon: '🖥️', label: 'OSWorld', sub: 'use a whole desktop', color: 'violet' },
  { id: 'research', U: 4.7, V: BOT, icon: '🔎', label: 'GAIA · BrowseComp', sub: 'research (+ HLE)', color: 'yellow' },
]

export function ObstacleCourseFlow() {
  return (
    <FlowPlayer
      title="The agent benchmark obstacle course"
      steps={[
        { title: 'Your agent steps up to the start line', body: 'Every benchmark is one obstacle that tests one kind of skill. No single obstacle tells you if the agent is “good”.', active: ['start'] },
        { title: 'Coding obstacles', body: 'SWE-bench: patch a real repo until the hidden tests pass. Terminal-Bench: get real work done in a Linux shell. Graded by tests — very objective.', active: ['swe', 'term'] },
        { title: 'Tool use & conversation', body: 'τ²-bench: help a simulated customer while obeying a policy, measured with pass^k. BFCL: are your function calls even well-formed?', active: ['tau'] },
        { title: 'Web & computer use', body: 'WebArena: shop, file issues and post on self-hosted websites. OSWorld: drive a real desktop with screenshots, mouse and keyboard.', active: ['web', 'os'] },
        { title: 'Research & knowledge', body: 'GAIA and BrowseComp: dig answers out of the web and files. HLE: expert-level questions. Graded on a short final answer.', active: ['research'] },
        { title: 'The long track: time horizon', body: 'METR asks the meta-question: how long (in human hours) a task can the agent finish half the time? This number has been doubling every few months.', active: ['metr'] },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={38} maxHeight={430} label="An obstacle course of benchmark stations for an agent, in two rows, ending in a long time-horizon track">
          <Pad U={0} V={TOP} />
          {ST.map((s) => (
            <Pad key={`p${s.id}`} U={s.U} V={s.V} />
          ))}
          <Pad U={0} V={BOT} w={1} />

          {/* the running track */}
          <IsoConnector from={mid(0, TOP, 1, 0.3)} to={mid(4.7, TOP, 1, 0.3)} color="ink" active={isActive('swe')} dim={isDim('swe')} />
          <IsoConnector from={mid(4.7, TOP, 1, 0.3)} to={mid(9.4, TOP, 1, 0.3)} color="ink" active={isActive('term')} dim={isDim('term')} />
          <IsoConnector from={mid(9.4, TOP, 1, 0.3)} to={mid(14.1, TOP, 1, 0.3)} color="ink" active={isActive('tau')} dim={isDim('tau')} />
          <IsoConnector from={mid(14.1, TOP, 1, 0.3)} to={mid(14.1, BOT, 1, 0.3)} color="ink" active={isActive('web')} dim={isDim('web')} />
          <IsoConnector from={mid(14.1, BOT, 1, 0.3)} to={mid(9.4, BOT, 1, 0.3)} color="ink" active={isActive('os')} dim={isDim('os')} />
          <IsoConnector from={mid(9.4, BOT, 1, 0.3)} to={mid(4.7, BOT, 1, 0.3)} color="ink" active={isActive('research')} dim={isDim('research')} />
          <IsoConnector from={mid(4.7, BOT, 1, 0.3)} to={mid(0, BOT, 1, 0.3)} color="pink" active={isActive('metr')} dim={isDim('metr')} packets={3} />

          <IsoAgent {...at(0, TOP)} z={0.25} label="Your agent" active={isActive('start')} dim={isDim('start')} float />
          {ST.map((s) => (
            <IsoBlock
              key={s.id}
              {...at(s.U, s.V)}
              z={0.25}
              h={s.id === 'term' || s.id === 'os' ? 1.2 : 0.8}
              color={s.color}
              icon={s.icon}
              label={s.label}
              sublabel={s.sub}
              active={isActive(s.id)}
              dim={isDim(s.id)}
            />
          ))}
          {s_person()}
          <IsoBlock {...at(0, BOT)} z={0.25} h={1.6} color="pink" icon="⏱️" label="METR horizon" sublabel="the long track 🏁" active={isActive('metr')} dim={isDim('metr')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/** a little simulated customer next to the τ-bench station */
function s_person() {
  const p = at(15.7, TOP - 0.2)
  return <IsoPerson key="cust" x={p.x} y={p.y} z={0} s={0.8} />
}

/* -------------------------------------------------------------------------- */
/*  2. Harness effect: same brain, two bodies, two scores                     */
/* -------------------------------------------------------------------------- */

export function HarnessScene() {
  // harness B is shifted (+S, −S): same screen height, further right
  const S = 5
  const one = (dx: number, dy: number, rich: boolean) => [
    <IsoPlatform key={`p${dx}`} x={dx} y={dy} w={4.2} d={3.2} color={rich ? '#fdeee6' : '#e6f0fc'} label={rich ? 'Harness B · plan + tests + memory' : 'Harness A · minimal loop'} />,
    <IsoOrb key={`o${dx}`} x={dx + 1.1} y={dy + 1.9} z={0.45} r={0.5} icon="🧠" label="GPT-5.5" />,
    <IsoBlock key={`b${dx}`} x={dx + 2.2} y={dy + 2.1} z={0.25} w={0.7} d={0.7} h={0.5} color="slate" icon="⌨️" labelPos="none" />,
    ...(rich
      ? [
          <IsoBlock key={`pl${dx}`} x={dx + 0.4} y={dy + 0.3} z={0.25} w={0.7} d={0.7} h={0.5} color="violet" icon="🗺️" labelPos="none" />,
          <IsoBlock key={`t${dx}`} x={dx + 1.6} y={dy + 0.3} z={0.25} w={0.7} d={0.7} h={0.5} color="green" icon="🧪" labelPos="none" />,
        ]
      : []),
    <IsoBlock key={`bar${dx}`} x={dx + 3} y={dy + 0.4} z={0.25} w={0.9} d={0.9} h={rich ? 3.4 : 2.6} color={rich ? 'orange' : 'blue'} topText={rich ? '85%' : '66%'} labelPos="none" />,
    <IsoLabel key={`l${dx}`} x={dx + 3.45} y={dy + 0.85} z={rich ? 4.1 : 3.3} dy={-18} text="Terminal-Bench 2.0" variant="dark" />,
  ]
  return (
    <IsoScene unit={38} maxHeight={380} label="The same model in two different harnesses gets two very different benchmark scores">
      {one(0, 0, false)}
      {one(S, -S, true)}
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Contamination                                                          */
/* -------------------------------------------------------------------------- */

export function ContaminationScene() {
  const R1 = -2.6
  const R2 = 6
  return (
    <IsoScene unit={38} maxHeight={380} label="Public benchmark questions leak through web crawls into training data, inflating scores; a private held-out set does not">
      <Pad U={0} V={R1} />
      <Pad U={7.2} V={R1} />
      <Pad U={10.8} V={0.9} />
      <Pad U={14.6} V={R1} />
      <Pad U={0} V={R2} />
      <Pad U={14.6} V={R2} />

      <IsoDocs {...at(0, R1)} z={0.25} count={4} label="Public benchmark" sublabel="on GitHub / HF" />
      <IsoCloud {...ctr(3.6, R1 - 1.2, 1)} z={2.2} s={0.9} icon="🕸️" label="web crawl" />
      <IsoDatabase {...at(7.2, R1)} z={0.25} label="Training data" sublabel="now contains the answers" />
      <IsoOrb {...ctr(10.8, 1.4, 1)} z={0.6} icon="🧠" label="Model" />
      <IsoBlock {...at(14.6, R1)} z={0.25} h={3.2} color="red" label="97% · “Wow!”" sublabel="partly memory" labelPos="top" />

      <IsoBlock {...at(0, R2)} z={0.25} color="green" icon="🔒" label="Private held-out set" sublabel="never published" />
      <IsoBlock {...at(14.6, R2)} z={0.25} h={2} color="green" topText="62%" label="Real skill" sublabel="on unseen tasks" />

      <IsoConnector from={mid(0, R1, 1, 0.6)} to={mid(3.6, R1 - 1.2, 1, 2.2)} color="red" dashed />
      <IsoConnector from={mid(3.6, R1 - 1.2, 1, 2.2)} to={mid(7.2, R1, 1, 0.8)} color="red" dashed />
      <IsoConnector from={mid(7.2, R1, 1, 0.7)} to={mid(10.8, 1.4, 1, 1.1)} color="red" />
      <IsoConnector from={mid(10.8, 1.4, 1, 1.1)} to={mid(14.6, R1, 1, 1.2)} color="red" />
      <IsoConnector from={mid(0, R2, 1, 0.6)} to={mid(10.8, 1.4, 1, 0.9)} color="green" label="evaluate" />
      <IsoConnector from={mid(10.8, 1.4, 1, 0.9)} to={mid(14.6, R2, 1, 0.9)} color="green" />
    </IsoScene>
  )
}
