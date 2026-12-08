import {
  FlowPlayer,
  IsoAgent,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoDatabase,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  type IsoColor,
} from '@/kit'

/*
 * Layout in SCREEN units: u = right, v = down. Converted to iso floor coords:
 *   x = v + u/√3,  y = v − u/√3
 * (same helper as the multi-agent chapter, so scenes read left → right)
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
type PipeProps = {
  a: [number, number]
  b: [number, number]
  z?: number
  z2?: number
  via?: [number, number][]
  color?: IsoColor
  bidirectional?: boolean
  arrow?: boolean
  packets?: number
  dashed?: boolean
  label?: string
} & Dim
function Pipe({ a, b, z = 0.6, z2, via, ...rest }: PipeProps) {
  return <IsoConnector from={pt(a[0], a[1], z)} to={pt(b[0], b[1], z2 ?? z)} via={via?.map(([u, v]) => pt(u, v, z))} {...rest} />
}
Pipe.isoLayer = -0.5

type BotProps = { u: number; v: number; s?: number; color?: IsoColor; label?: string; sublabel?: string } & Dim
function Bot({ u, v, s = 1, ...rest }: BotProps) {
  return <IsoAgent {...box(u, v, s, s)} z={0.25} s={s} {...rest} />
}
Bot.isoBox = ({ u, v, s = 1 }: BotProps) => {
  const b = box(u, v, s, s)
  return { x0: b.x, x1: b.x + s, y0: b.y, y1: b.y + s, z0: 0.25, z1: 0.25 + 1.6 * s }
}

/* ------------------------------ 1. Three routes to the same app ------------------------------ */
export function RoutesScene() {
  const routes = [
    { v: -3.6, color: 'green' as IsoColor, label: 'API', sub: 'JSON in, JSON out' },
    { v: 0, color: 'blue' as IsoColor, label: 'DOM / accessibility tree', sub: 'click ref_12' },
    { v: 3.6, color: 'orange' as IsoColor, label: 'screen pixels', sub: 'click (640, 412)' },
  ]
  return (
    <IsoScene unit={U} maxHeight={400} label="One agent reaching the same app three ways: an API, the page's accessibility tree, or raw screen pixels">
      <Pads at={[[0, 0], [7.6, -3.6], [7.6, 0], [7.6, 3.6]]} />
      {routes.map((r, i) => (
        <Pipe key={i} a={[0.8, 0]} b={[6.8, r.v]} z={0.7} color={r.color} bidirectional packets={2} />
      ))}
      <Bot u={0} v={0} s={1.15} label="agent" sublabel="same model" />
      <IsoServer {...box(7.6, -3.6, 0.9, 0.9)} z={0.25} s={0.9} color="green" label={routes[0].label} sublabel={routes[0].sub} />
      <IsoBlock {...box(7.6, 0, 1, 1)} z={0.25} h={0.75} color="blue" icon="🌳" label={routes[1].label} sublabel={routes[1].sub} />
      <IsoBlock {...box(7.6, 3.6, 1.2, 0.25)} z={0.25} w={1.2} d={0.25} h={0.95} color="orange" icon="🖥️" label={routes[2].label} sublabel={routes[2].sub} />
    </IsoScene>
  )
}

/* ------------------------------ 2. The see → think → act loop (FlowPlayer) ------------------------------ */
export function LoopFlow() {
  return (
    <FlowPlayer
      title="🔁 One turn of a computer-use agent"
      steps={[
        {
          title: '1 · See',
          body: 'Your harness grabs a screenshot inside the sandbox and sends it to the model with the task (instruction text first, then the image).',
          active: ['screen', 'harness', 'model'],
        },
        {
          title: '2 · Think',
          body: 'The model reads the pixels like a person would — “the search box is top-centre” — and replies with tool calls: often a short batch such as click → type → screenshot.',
          active: ['model', 'harness'],
        },
        {
          title: '3 · Check',
          body: 'Before ANY action runs, your code applies policy: is it in bounds, on an allowed site, and does it need a human’s OK (pay, send, delete, accept terms)?',
          active: ['harness', 'human'],
        },
        {
          title: '4 · Act',
          body: 'The executor turns each call into real input (xdotool on X11, or Playwright in a browser), in order, stopping at the first failure.',
          active: ['harness', 'exec', 'screen'],
        },
        {
          title: '5 · Record & repeat',
          body: 'Every action and screenshot is logged for replay. A fresh screenshot goes back to the model, and the loop repeats until it answers in text or hits the step budget.',
          active: ['log', 'harness', 'screen', 'model'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={430} label="Model, harness, human approver, action log and a sandboxed desktop with screen and executor">
          <IsoPlatform {...box(9.6, 0, 4.6, 4.6)} w={4.6} d={4.6} color="#e7eefb" />
          <Pads at={[[0, 0], [4.2, 0], [4.2, -3.8, 1.5], [4.2, 3.8, 1.5]]} />
          <Pipe a={[0.7, 0]} b={[3.4, 0]} color="violet" bidirectional active={isActive('model')} dim={isDim('model')} />
          <Pipe a={[4.2, -0.8]} b={[4.2, -3.2]} z={0.9} z2={0.5} color="slate" dashed active={isActive('log')} dim={isDim('log')} />
          <Pipe a={[4.2, 0.8]} b={[4.2, 3.2]} z={0.6} color="pink" bidirectional dashed active={isActive('human')} dim={isDim('human')} />
          <Pipe a={[5.0, 0.3]} b={[9.2, 1.6]} z={0.6} color="orange" active={isActive('exec')} dim={isDim('exec')} />
          <Pipe a={[9.0, -1.6]} b={[5.0, -0.3]} z={0.9} color="aqua" active={isActive('screen')} dim={isDim('screen')} />
          <IsoOrb {...lab(0, 0)} z={0.9} r={0.6} icon="🧠" label="model" sublabel="decides" active={isActive('model')} dim={isDim('model')} />
          <Bot u={4.2} v={0} s={1.1} color="violet" label="your harness" sublabel="loop + policy" active={isActive('harness')} dim={isDim('harness')} />
          <IsoDatabase {...lab(4.2, -3.8)} z={0.25} s={0.75} label="action log" active={isActive('log')} dim={isDim('log')} />
          <IsoPerson {...box(4.2, 3.8, 0.6, 0.6)} z={0.25} label="human approver" active={isActive('human')} dim={isDim('human')} />
          <IsoBlock {...box(10, -1.6, 1.3, 0.25)} z={0.25} w={1.3} d={0.25} h={1.05} color="aqua" icon="🖥️" label="virtual display" sublabel="Xvfb · 1280×800" active={isActive('screen')} dim={isDim('screen')} />
          <IsoBlock {...box(10, 1.6, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.5} color="orange" icon="⌨️" label="executor" sublabel="xdotool / Playwright" active={isActive('exec')} dim={isDim('exec')} />
          <IsoLabel {...lab(14.2, 0.5)} z={0.3} text="🔒 sandbox VM" variant="dark" />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 3. Screenshot scaling ------------------------------ */
export function ScalingScene() {
  return (
    <IsoScene unit={U} maxHeight={380} label="A 2560 by 1600 screen is resized to a 1280 by 800 screenshot; the model clicks in screenshot pixels and the harness multiplies back up">
      <Pads at={[[0, 0, 2.2], [5.4, 0, 1.8], [10.2, 0, 1.6]]} />
      <Pipe a={[1.2, -0.4]} b={[4.6, -0.4]} z={0.9} color="aqua" />
      <Pipe a={[6.2, -0.4]} b={[9.5, -0.4]} z={0.9} color="aqua" />
      <Pipe a={[9.5, 0.6]} b={[0.9, 0.6]} z={0.35} via={[[9.5, 2.2], [0.9, 2.2]]} color="orange" dashed />
      <IsoBlock {...box(0, 0, 1.9, 0.25)} z={0.25} w={1.9} d={0.25} h={1.25} color="slate" icon="🖥️" label="real screen" sublabel="2560 × 1600 px" />
      <IsoBlock {...box(5.4, 0, 1.2, 0.2)} z={0.25} w={1.2} d={0.2} h={0.8} color="aqua" icon="📸" label="screenshot sent" sublabel="1280 × 800 (× 0.5)" />
      <IsoOrb {...lab(10.2, 0)} z={0.9} r={0.6} icon="🧠" label="model" sublabel="click (640, 360)" />
      <IsoLabel {...lab(5.2, 2.2)} z={0.4} text="÷ 0.5 → click (1280, 720) on the real screen" variant="pill" />
      <IsoLabel {...lab(2.9, -0.4)} z={1.3} text="resize" variant="plain" />
    </IsoScene>
  )
}

/* ------------------------------ 4. A safe deployment ------------------------------ */
export function SandboxScene() {
  return (
    <IsoScene unit={U} maxHeight={460} label="The model API and the harness with secrets sit outside a sandbox VM; the browser inside can only reach the internet through an allowlist proxy">
      <IsoPlatform {...box(6.4, 0, 4.2, 4.2)} w={4.2} d={4.2} color="#e7eefb" />
      <Pads at={[[0, 0], [0, -3.8, 1.5], [0, 3.8, 1.5], [-3.8, 0, 1.4], [11.6, -1.4, 1.4]]} />
      <Pipe a={[0, -0.8]} b={[0, -3.0]} z={1.0} z2={0.9} color="violet" bidirectional />
      <Pipe a={[0, 0.8]} b={[0, 3.2]} color="pink" dashed bidirectional />
      <Pipe a={[-3.1, 0]} b={[-0.8, 0]} z={0.5} color="slate" dashed />
      <Pipe a={[0.8, 0.2]} b={[5.8, 1.3]} color="orange" bidirectional />
      <Pipe a={[7.0, -1.4]} b={[10.9, -1.4]} z={0.7} color="blue" />
      <Pipe a={[12.3, -1.4]} b={[14.6, -1.4]} z={0.7} color="blue" />
      <IsoCloud {...lab(0, -3.8)} z={1.3} s={0.8} icon="🧠" label="model API" />
      <Bot u={0} v={0} s={1.1} label="harness" sublabel="API key · policy · logs" />
      <IsoPerson {...box(0, 3.8, 0.6, 0.6)} z={0.25} label="approver" sublabel="pay / send / delete" />
      <IsoDatabase {...lab(-3.8, 0)} z={0.25} s={0.75} icon="🔑" label="real secrets" sublabel="never enter the VM" />
      <IsoBlock {...box(6.4, -1.4, 1.2, 0.25)} z={0.25} w={1.2} d={0.25} h={0.95} color="blue" icon="🌐" label="browser" sublabel="fresh profile" />
      <IsoBlock {...box(6.4, 1.4, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.5} color="orange" icon="⌨️" label="executor" sublabel="actions ⇄ screenshots" />
      <IsoLabel {...lab(7.6, -3.2)} z={0.3} text="🔒 sandbox VM · no creds · no LAN" variant="dark" />
      <IsoBlock {...box(11.6, -1.4, 1, 1)} z={0.25} h={0.7} color="yellow" icon="🚧" label="egress proxy" sublabel="domain allowlist" />
      <IsoCloud {...lab(15.2, -1.4)} z={1.2} s={0.8} icon="🌍" label="allowed sites" />
    </IsoScene>
  )
}

/* ------------------------------ 5. Deterministic first: replay, verify, fall back (FlowPlayer) ------------------------------ */
export function ReplayFlow() {
  return (
    <FlowPlayer
      title="📼 Replay first, agent second"
      steps={[
        {
          title: '1 · Look up',
          body: 'A task arrives. The harness builds a cache key from the task template, the start URL and the app version, and checks for a recorded script.',
          active: ['task', 'harness', 'cache'],
        },
        {
          title: '2 · Replay',
          body: 'Cache hit: a plain Playwright script clicks through by role and name. No model calls, seconds instead of minutes, almost free.',
          active: ['harness', 'script', 'browser'],
        },
        {
          title: '3 · Verify',
          body: 'Code checks the end state (the file exists, the row changed, the confirmation number is on screen). A replay that “ran” is not the same as one that worked.',
          active: ['browser', 'verify'],
        },
        {
          title: '4 · Drift → agent',
          body: 'A step fails or the page looks different (a redesign, a new pop-up). The computer-use agent takes over from the current screen, told which step broke.',
          active: ['harness', 'agent', 'browser'],
        },
        {
          title: '5 · Learn',
          body: 'A verified agent run is distilled into a new script and saved, after review, so the next run of this task is cheap again.',
          active: ['agent', 'cache', 'verify'],
        },
      ]}
    >
      {({ isActive, isDim }) => (
        <IsoScene unit={U} maxHeight={430} label="A task goes to a harness that either replays a cached script or falls back to a computer-use agent; both drive a sandboxed browser whose end state is verified">
          <Pads at={[[0, 0, 1.5], [4.4, 0], [4.4, -3.8, 1.5], [9.2, -2.2, 1.5], [9.2, 2.6, 1.7], [13.8, 0], [18.2, 0, 1.5]]} />
          <Pipe a={[0.7, 0]} b={[3.6, 0]} color="slate" active={isActive('task')} dim={isDim('task')} />
          <Pipe a={[4.4, -0.8]} b={[4.4, -3.2]} z={0.9} z2={0.5} color="aqua" bidirectional active={isActive('cache')} dim={isDim('cache')} />
          <Pipe a={[5.2, -0.4]} b={[8.5, -2.0]} color="green" active={isActive('script')} dim={isDim('script')} />
          <Pipe a={[5.2, 0.4]} b={[8.4, 2.4]} color="violet" active={isActive('agent')} dim={isDim('agent')} />
          <Pipe a={[9.9, -2.0]} b={[13.1, -0.4]} color="green" active={isActive('script')} dim={isDim('script')} />
          <Pipe a={[10.0, 2.4]} b={[13.1, 0.4]} color="violet" bidirectional active={isActive('agent')} dim={isDim('agent')} />
          <Pipe a={[14.6, 0]} b={[17.5, 0]} color="orange" active={isActive('verify')} dim={isDim('verify')} />
          <Pipe a={[8.6, 3.2]} b={[3.8, -3.6]} z={0.3} via={[[3.0, 3.2]]} color="aqua" dashed active={isActive('agent') && isActive('cache')} dim={isDim('cache')} />
          <IsoBlock {...box(0, 0, 0.8, 0.8)} z={0.25} w={0.8} d={0.8} h={0.5} color="slate" icon="📥" label="task" sublabel="“invoice for {month}”" active={isActive('task')} dim={isDim('task')} />
          <Bot u={4.4} v={0} s={1.05} label="harness" sublabel="router + watchdog" active={isActive('harness')} dim={isDim('harness')} />
          <IsoDatabase {...lab(4.4, -3.8)} z={0.25} s={0.7} label="script cache" sublabel="key: template · URL · version" active={isActive('cache')} dim={isDim('cache')} />
          <IsoBlock {...box(9.2, -2.2, 0.9, 0.9)} z={0.25} w={0.9} d={0.9} h={0.55} color="green" icon="📜" label="replay script" sublabel="Playwright · 0 model calls" active={isActive('script')} dim={isDim('script')} />
          <IsoOrb {...lab(9.2, 2.6)} z={0.9} r={0.55} icon="🧠" label="computer-use agent" sublabel="only on a miss or drift" active={isActive('agent')} dim={isDim('agent')} />
          <IsoBlock {...box(13.8, 0, 1.2, 0.25)} z={0.25} w={1.2} d={0.25} h={0.95} color="blue" icon="🌐" label="sandbox browser" active={isActive('browser')} dim={isDim('browser')} />
          <IsoBlock {...box(18.2, 0, 0.8, 0.8)} z={0.25} w={0.8} d={0.8} h={0.5} color="orange" icon="✅" label="verifier" sublabel="checks end state" active={isActive('verify')} dim={isDim('verify')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* ------------------------------ 6. Secrets: placeholders in, real values only at the last hop ------------------------------ */
export function SecretsScene() {
  return (
    <IsoScene unit={U} maxHeight={420} label="The model only sees a placeholder; the harness fetches the real secret from a vault and types it into the sandboxed browser; a human can take over for two-factor codes">
      <IsoPlatform {...box(8.2, 0, 3.4, 3.4)} w={3.4} d={3.4} color="#e7eefb" />
      <Pads at={[[0, 0], [0, -3.8, 1.5], [-4.2, 0, 1.4], [0, 3.8, 1.5]]} />
      <Pipe a={[0, -0.8]} b={[0, -3.0]} z={1.0} z2={0.9} color="violet" bidirectional />
      <Pipe a={[-3.5, 0]} b={[-0.8, 0]} z={0.5} color="yellow" dashed />
      <Pipe a={[0.8, 0]} b={[7.4, 0]} color="orange" />
      <Pipe a={[0.6, 3.6]} b={[7.6, 0.8]} z={0.5} color="pink" dashed bidirectional />
      <IsoCloud {...lab(0, -3.8)} z={1.3} s={0.8} icon="🧠" label="model" sublabel="types “{{x_billing_pass}}”" />
      <Bot u={0} v={0} s={1.05} label="harness" sublabel="swaps placeholder → value" />
      <IsoDatabase {...lab(-4.2, 0)} z={0.25} s={0.7} icon="🔑" label="vault" sublabel="secret pinned to one host" />
      <IsoPerson {...box(0, 3.8, 0.6, 0.6)} z={0.25} label="human" sublabel="live view · 2FA / CAPTCHA" />
      <IsoBlock {...box(8.2, 0, 1.2, 0.25)} z={0.25} w={1.2} d={0.25} h={0.95} color="blue" icon="🌐" label="sandbox browser" sublabel="masked password field" />
      <IsoLabel {...lab(10.2, -2.0)} z={0.3} text="🔒 no secret in prompts, logs or screenshots" variant="dark" />
    </IsoScene>
  )
}
