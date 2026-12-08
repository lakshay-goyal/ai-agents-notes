import {
  FlowPlayer,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
  IsoLabel,
  IsoPerson,
  IsoPlatform,
  IsoScene,
  IsoServer,
  IsoText,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. Build → Ship → Run: the shipping-container analogy                       */
/* -------------------------------------------------------------------------- */

export function BuildShipRunScene() {
  return (
    <IsoScene unit={46} maxHeight={400} label="A container is built on a laptop, pushed to a registry, and pulled onto a server where it runs unchanged.">
      {/* laptop dock */}
      <IsoPlatform x={0} y={0} w={3.2} d={3.2} color="#efe9dd" />
      <IsoText x={0.2} y={3.05} z={0.25} text="1 · BUILD" size={12} color="#9b917f" />
      <IsoBlock x={0.4} y={0.5} z={0.25} w={1.3} d={1} h={0.12} color="slate" labelPos="none" />
      <IsoBlock x={0.4} y={0.5} z={0.37} w={0.1} d={1} h={0.8} color="ink" labelPos="none" />
      <IsoBlock x={1.6} y={1.7} z={0.25} w={1.2} d={0.8} h={0.75} color="blue" topText="agent:1.4" label="Your laptop" sublabel="docker build" />

      {/* registry warehouse */}
      <IsoPlatform x={5} y={-5} w={3.4} d={3.4} color="#e6effa" />
      <IsoText x={5.2} y={-1.75} z={0.25} text="2 · SHIP" size={12} color="#8ea3bd" />
      <IsoBlock x={5.5} y={-4.5} z={0.25} w={1.2} d={0.8} h={0.75} color="aqua" labelPos="none" />
      <IsoBlock x={5.5} y={-3.5} z={0.25} w={1.2} d={0.8} h={0.75} color="orange" labelPos="none" />
      <IsoBlock x={7} y={-4.5} z={0.25} w={1.2} d={0.8} h={0.75} color="pink" labelPos="none" />
      <IsoBlock x={7} y={-3.5} z={0.25} w={1.2} d={0.8} h={0.75} color="blue" topText="agent:1.4" labelPos="none" />
      <IsoBlock x={5.5} y={-4.5} z={1.0} w={1.2} d={0.8} h={0.75} color="yellow" labelPos="none" />
      <IsoLabel x={8.4} y={-1.6} z={0} text="🏬 Registry" sub="GHCR · Docker Hub · ECR" dy={14} />

      {/* server dock */}
      <IsoPlatform x={10} y={-10} w={3.4} d={3.4} color="#e3f3e6" />
      <IsoText x={10.2} y={-6.75} z={0.25} text="3 · RUN" size={12} color="#8bb394" />
      <IsoServer x={10.4} y={-9.6} z={0.25} s={1} units={4} />
      <IsoBlock x={11.8} y={-8.2} z={0.25} w={1.2} d={0.8} h={0.75} color="blue" topText="agent:1.4" label="Your VPS" sublabel="docker run" active />

      <IsoConnector from={[2.8, 2.1, 0.9]} to={[5.4, -3.2, 0.9]} color="blue" label="docker push" packets={2} />
      <IsoConnector from={[8.2, -2.7, 0.9]} to={[11.8, -7.8, 0.9]} color="green" label="docker pull" packets={2} />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. Image layers — a layer cake                                             */
/* -------------------------------------------------------------------------- */

const LAYERS: { label: string; sub: string; color: string; h: number }[] = [
  { label: '1 · FROM python:3.13-slim', sub: 'base OS + Python · rarely changes', color: 'slate', h: 0.5 },
  { label: '2 · uv sync (deps only)', sub: 'cached until uv.lock changes', color: 'violet', h: 0.4 },
  { label: '3 · COPY . /app', sub: 'your code · changes every commit', color: 'orange', h: 0.3 },
  { label: '4 · USER app + CMD', sub: 'metadata · ~0 bytes', color: 'aqua', h: 0.15 },
]

export function LayerCakeScene() {
  const GAP = 0.75
  const W = 2.2
  let z = 0.25
  const blocks = LAYERS.map((l, i) => {
    const el = <IsoBlock key={`b${i}`} x={0} y={0} z={z} w={W} d={W} h={l.h} color={l.color} labelPos="none" shine={false} />
    const lab = <IsoLabel key={`l${i}`} x={W + 1.6} y={-1.6} z={z + l.h / 2} text={l.label} sub={l.sub} />
    const tick = <IsoConnector key={`c${i}`} from={[W, 0, z + l.h / 2]} to={[W + 1.0, -1.0, z + l.h / 2]} color="slate" arrow={false} animated={false} />
    z += l.h + GAP
    return [el, tick, lab]
  }).flat()
  return (
    <IsoScene unit={44} maxHeight={460} label="A Docker image is a stack of read-only layers; a running container adds a thin writable layer on top.">
      <IsoPlatform x={-0.4} y={-0.4} w={W + 0.8} d={W + 0.8} color="#efe9dd" />
      {blocks}
      <IsoBlock x={0} y={0} z={z} w={W} d={W} h={0.3} glass color="green" labelPos="none" />
      <IsoConnector from={[W, 0, z + 0.15]} to={[W + 1.0, -1.0, z + 0.15]} color="green" arrow={false} animated={false} />
      <IsoLabel x={W + 1.6} y={-1.6} z={z + 0.15} text="5 · running container" sub="thin writable layer · deleted with the container" color="green" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. The compose stack                                                       */
/* -------------------------------------------------------------------------- */

export function ComposeStackScene() {
  return (
    <IsoScene unit={44} maxHeight={440} label="docker compose runs four services — API, worker, Postgres and Redis — on one private network with two named volumes.">
      <IsoPlatform x={0} y={0} w={10} d={7.4} color="#e6effa" />
      <IsoLabel x={10} y={7.4} z={0} text="🔒 docker network: agent-net (private)" variant="plain" dy={22} />

      <IsoBlock x={1.2} y={1.2} z={0.25} w={1.4} d={1.2} h={1.1} color="violet" icon="🤖" label="api" sublabel="FastAPI · :8000" />
      <IsoBlock x={1.2} y={5} z={0.25} w={1.4} d={1.2} h={0.9} color="orange" icon="⚙️" label="worker" sublabel="background jobs" />
      <IsoDatabase x={7.4} y={1.8} z={0.25} s={1.2} color="aqua" label="postgres" sublabel="volume: pgdata" />
      <IsoCylinder x={7.4} y={5.6} z={0.25} r={0.55} h={0.8} color="red" icon="⚡" label="redis" sublabel="volume: redisdata" />

      <IsoConnector from={[2.6, 1.8, 0.7]} to={[6.8, 1.8, 0.7]} color="aqua" bidirectional label="SQL" />
      <IsoConnector from={[2.6, 2.2, 0.6]} to={[6.9, 5.4, 0.6]} color="red" />
      <IsoConnector from={[6.8, 5.7, 0.5]} to={[2.6, 5.6, 0.5]} color="orange" />
      <IsoConnector from={[1.2, 1.8, 0.8]} to={[-2.2, 1.8, 0.8]} color="ink" label="127.0.0.1:8000 → proxy" />
    </IsoScene>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. The request journey (FlowPlayer)                                        */
/* -------------------------------------------------------------------------- */

const journeySteps = [
  {
    title: 'You open https://agent.example.com',
    body: 'Your browser knows a name, not a machine. It needs an IP address first.',
    active: ['user'],
  },
  {
    title: 'DNS turns the name into an IP',
    body: 'The DNS A record you created says agent.example.com → 203.0.113.42 (your VPS). The answer is cached for the record’s TTL.',
    active: ['user', 'dns'],
  },
  {
    title: 'The packet reaches your VPS — and the firewall',
    body: 'Only ports 22 (SSH), 80 and 443 are open. Everything else (Postgres 5432, Redis 6379, the raw API 8000) is invisible from the internet.',
    active: ['fw'],
  },
  {
    title: 'The reverse proxy answers on 443',
    body: 'Caddy (or nginx) holds the TLS certificate, decrypts HTTPS and forwards the plain request to the api container on the private Docker network.',
    active: ['caddy'],
  },
  {
    title: 'The agent container does its thing',
    body: 'FastAPI runs your agent loop: loads the conversation from Postgres, builds the context, picks tools…',
    active: ['api', 'db', 'rack'],
  },
  {
    title: 'It calls the LLM API',
    body: 'The model provider streams tokens back. Your API key lives in an env var on the server — never in the image.',
    active: ['api', 'llm'],
  },
  {
    title: 'Slow work goes to the queue',
    body: 'Long jobs (ingest a PDF, nightly evals) are pushed to Redis and picked up by the worker, so web requests stay fast.',
    active: ['redis', 'worker'],
  },
  {
    title: 'Tokens stream back to the browser',
    body: 'Server-Sent Events flow api → proxy → browser. This only feels live if the proxy does NOT buffer (proxy_buffering off in nginx).',
    active: ['api', 'caddy', 'user'],
  },
]

export function RequestJourney() {
  return (
    <FlowPlayer title="🌍 Follow one request from your browser to the agent and back" steps={journeySteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={40} maxHeight={470} label="A request travels from the browser, through DNS, the VPS firewall and reverse proxy, into the agent container and out to the LLM API.">
          {/* the user's side */}
          <IsoPlatform x={0.5} y={-1} w={2.2} d={2.2} color="#fdeee6" dim={isDim('user')} />
          <IsoPerson x={1.6} y={0.1} z={0.25} label="Browser" active={isActive('user')} dim={isDim('user')} />
          <IsoCloud x={2.6} y={-4.4} z={2.6} icon="📖" label="DNS" sublabel="A → 203.0.113.42" active={isActive('dns')} dim={isDim('dns')} />

          {/* the VPS */}
          <IsoPlatform x={5} y={-7} w={7} d={6} color="#e6effa" />
          <IsoLabel x={12} y={-1} z={0} text="Hostinger VPS · Ubuntu 24.04 + Docker" variant="plain" dy={20} />
          <IsoBlock x={5.15} y={-6.5} z={0.25} w={0.16} d={5} h={0.7} glass color="red" labelPos="none" active={isActive('fw')} dim={isDim('fw')} />
          <IsoLabel x={5.2} y={-1.3} z={0.9} text="🧱 firewall" sub="22 · 80 · 443" color={isActive('fw') ? 'red' : undefined} />
          <IsoBlock x={6.2} y={-4.8} z={0.25} w={1.1} d={1.2} h={1.1} color="green" icon="🔒" label="Caddy" sublabel=":443 TLS" active={isActive('caddy')} dim={isDim('caddy')} />
          <IsoServer x={10.7} y={-6.8} z={0.25} s={1} units={5} active={isActive('rack')} dim={isDim('rack')} />
          <IsoBlock x={8.3} y={-4.9} z={0.25} w={1.1} d={1.1} h={1} color="violet" icon="🤖" label="agent-api" active={isActive('api')} dim={isDim('api')} />
          <IsoBlock x={8.3} y={-2.5} z={0.25} w={1.1} d={1} h={0.8} color="orange" icon="⚙️" label="worker" active={isActive('worker')} dim={isDim('worker')} />
          <IsoDatabase x={11.1} y={-4.2} z={0.25} s={0.9} color="aqua" label="postgres" active={isActive('db')} dim={isDim('db')} />
          <IsoCylinder x={11.1} y={-2} z={0.25} r={0.42} h={0.7} color="red" icon="⚡" label="redis" active={isActive('redis')} dim={isDim('redis')} />

          <IsoCloud x={10.5} y={-10} z={3.4} icon="🧠" label="LLM API" sublabel="Anthropic · OpenAI…" active={isActive('llm')} dim={isDim('llm')} />

          {/* pipes */}
          <IsoConnector from={[1.6, 0.1, 1.2]} to={[2.6, -4.4, 2.3]} color="yellow" active={isActive('dns')} dim={!isActive('dns')} />
          <IsoConnector from={[2.1, -0.5, 0.7]} to={[6.2, -4.2, 0.7]} color="orange" bidirectional={isActive('caddy') && isActive('user')} active={isActive('user') || isActive('fw')} dim={isDim('user') && isDim('fw')} packets={2} />
          <IsoConnector from={[7.3, -4.3, 0.8]} to={[8.3, -4.35, 0.8]} color="green" bidirectional active={isActive('caddy')} dim={isDim('caddy')} />
          <IsoConnector from={[9.4, -4.35, 0.7]} to={[10.7, -4.2, 0.7]} color="aqua" bidirectional active={isActive('db')} dim={isDim('db')} />
          <IsoConnector from={[8.85, -4.9, 1.25]} to={[10.5, -10, 3.1]} color="violet" bidirectional active={isActive('llm')} dim={isDim('llm')} packets={3} />
          <IsoConnector from={[10.7, -2, 0.5]} to={[9.4, -2, 0.5]} color="red" active={isActive('redis')} dim={isDim('redis')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  5. Zero-downtime-ish update: two replicas behind the proxy                 */
/* -------------------------------------------------------------------------- */

const rolloutSteps = [
  { title: 'v1 is serving traffic', body: 'Caddy load-balances to the running api container(s).', active: ['v1', 'proxy'] },
  { title: 'Start v2 next to v1', body: 'docker rollout (or a second compose service) starts a NEW container from the new image. v1 keeps serving.', active: ['v1', 'v2', 'proxy'] },
  { title: 'Wait for v2 to be healthy', body: 'The HEALTHCHECK must pass before v2 gets traffic. If it never turns healthy, v2 is removed and v1 keeps running — automatic rollback.', active: ['v2'] },
  { title: 'Drain and stop v1', body: 'Once v2 is healthy, v1 is stopped after in-flight requests finish (stop_grace_period). Users never saw an error.', active: ['v2', 'proxy'] },
]

export function RolloutPlayer() {
  return (
    <FlowPlayer title="🔄 A zero-downtime-ish update on a single VPS" steps={rolloutSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={44} maxHeight={320} label="A reverse proxy shifts traffic from the old container to the new one once it is healthy.">
          <IsoPlatform x={0} y={0} w={8} d={4.4} color="#e6effa" />
          <IsoBlock x={0.8} y={1.5} z={0.25} w={1.3} d={1.4} h={1.1} color="green" icon="🔒" label="proxy" active={isActive('proxy')} dim={isDim('proxy')} />
          <IsoBlock x={5} y={0.5} z={0.25} w={1.3} d={1.2} h={1} color="slate" icon="🤖" label="api v1" sublabel="old image" active={isActive('v1')} dim={isDim('v1')} />
          <IsoBlock x={5} y={2.7} z={0.25} w={1.3} d={1.2} h={1} color="violet" icon="✨" label="api v2" sublabel="new image" active={isActive('v2')} dim={isDim('v2')} />
          <IsoConnector from={[2.1, 1.9, 0.8]} to={[5, 1.1, 0.8]} color="slate" active={isActive('v1')} dim={isDim('v1')} />
          <IsoConnector from={[2.1, 2.5, 0.8]} to={[5, 3.3, 0.8]} color="violet" active={isActive('v2') && isActive('proxy')} dim={!(isActive('v2') && isActive('proxy'))} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  6. Defence in depth: every lock between the internet and your data        */
/* -------------------------------------------------------------------------- */

const defenceSteps = [
  {
    title: 'Six locks between a bot and your database',
    body: 'Within minutes of getting a public IP, your VPS is scanned by bots looking for open databases, weak SSH passwords and unpatched software. No single lock is perfect, so we stack several. An attacker has to beat ALL of them.',
    active: [],
  },
  {
    title: '1 · Hostinger network firewall (outside the VM)',
    body: 'Drops everything except 22/80/443 before a packet even reaches your server. Docker can’t punch holes in it, because it isn’t on your server at all.',
    active: ['bot', 'hfw'],
  },
  {
    title: '2 · The host: ufw, DOCKER-USER, fail2ban, key-only SSH',
    body: 'Inside the VM: ufw for the host’s own ports, DOCKER-USER rules for container ports (which skip ufw), fail2ban to ban brute-forcers, SSH that only accepts keys and never root. unattended-upgrades patches it all nightly.',
    active: ['host'],
  },
  {
    title: '3 · The reverse proxy: TLS, rate limits, auth',
    body: 'Caddy/nginx is the only container with public ports. It terminates HTTPS, caps request sizes and rate-limits the expensive /chat endpoint, so one script can’t run up a $3,000 LLM bill overnight.',
    active: ['proxy'],
  },
  {
    title: '4 · The container: small, read-only, unprivileged',
    body: 'A pinned, scanned, slim image; non-root user; read-only root filesystem; all Linux capabilities dropped; memory/CPU/PID limits. If a prompt injection gets code running, it lands in a padded cell.',
    active: ['api'],
  },
  {
    title: '5 · The private network: data never touches the internet',
    body: 'Postgres and Redis publish no ports and sit on an internal Docker network with no route out. Secrets arrive at runtime as files, never inside the image.',
    active: ['api', 'db'],
  },
  {
    title: '6 · Off-site backups: the lock that works after the others fail',
    body: 'If the box is wiped, ransomed or simply dies, an encrypted copy lives somewhere else, and a monthly restore drill proves you can get it back.',
    active: ['db', 'backup'],
  },
]

export function DefenceInDepth() {
  const Y = 0.3 // the "traffic lane" (y of object centres)
  return (
    <FlowPlayer title="🏰 Defence in depth — follow an attacker inward" steps={defenceSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={44} maxHeight={440} label="Concentric layers of defence on a VPS: provider firewall, host firewall, reverse proxy, hardened container, private network, off-site backups.">
          {/* the internet side */}
          <IsoPerson x={0} y={Y} z={0} color="red" label="🤖 bots" sublabel="scans · brute force" active={isActive('bot')} dim={isDim('bot')} />
          <IsoBlock x={2.2} y={-1.7} z={0} w={0.16} d={4.2} h={1.5} glass color="red" labelPos="none" active={isActive('hfw')} dim={isDim('hfw')} />
          <IsoLabel x={2.3} y={-1.7} z={1.7} text="① Hostinger firewall" sub="outside the VM" color={isActive('hfw') ? 'red' : undefined} />

          {/* the VPS */}
          <IsoPlatform x={3.4} y={-1.8} w={10.4} d={4.4} color="#e6effa" />
          <IsoBlock x={4.2} y={-1.6} z={0.25} w={0.16} d={4} h={1.3} glass color="orange" labelPos="none" active={isActive('host')} dim={isDim('host')} />
          <IsoLabel x={4.3} y={2.4} z={0.25} dy={20} text="② ufw · fail2ban · SSH keys" sub="DOCKER-USER · auto-updates" color={isActive('host') ? 'orange' : undefined} />
          <IsoBlock x={6} y={Y - 0.55} z={0.25} w={1.1} d={1.1} h={1.1} color="green" label="③ proxy" sublabel="TLS · rate limit · auth" labelPos="top" active={isActive('proxy')} dim={isDim('proxy')} />
          <IsoBlock x={9} y={Y - 0.55} z={0.25} w={1.1} d={1.1} h={1.0} color="violet" icon="🤖" label="④ api" sublabel="non-root · read-only" active={isActive('api')} dim={isDim('api')} />
          <IsoDatabase x={12.3} y={Y} z={0.25} s={0.9} color="aqua" label="⑤ postgres" sublabel="internal network" labelPos="top" active={isActive('db')} dim={isDim('db')} />
          <IsoCloud x={16} y={-2.6} z={2.2} icon="🪣" label="⑥ off-site backups" sublabel="restic → B2 / S3 / R2" active={isActive('backup')} dim={isDim('backup')} />

          {/* traffic */}
          <IsoConnector from={[0.4, Y, 0.6]} to={[6, Y, 0.6]} color="red" active={isActive('bot') || isActive('hfw') || isActive('host')} dim={isDim('bot') && isDim('hfw') && isDim('host')} packets={3} />
          <IsoConnector from={[7.1, Y, 0.7]} to={[9, Y, 0.7]} color="green" active={isActive('proxy') || isActive('api')} dim={isDim('proxy') && isDim('api')} />
          <IsoConnector from={[10.1, Y, 0.6]} to={[11.8, Y, 0.6]} color="aqua" bidirectional active={isActive('db')} dim={isDim('db')} />
          <IsoConnector from={[12.6, Y, 1.0]} to={[15.6, -2.4, 2.0]} color="slate" dashed active={isActive('backup')} dim={isDim('backup')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}
