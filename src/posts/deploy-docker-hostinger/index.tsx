import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
  BestPractices,
  Callout,
  CardGrid,
  ChartCard,
  CodeBlock,
  CodeTabs,
  CompareTable,
  Figure,
  InfoCard,
  KeyTakeaways,
  Lead,
  Pipeline,
  PostLink,
  Quiz,
  Reveal,
  SERIES,
  Section,
  StatRow,
  Step,
  Steps,
  Tabs,
  Term,
  axisProps,
  gridProps,
  legendProps,
  tooltipProps,
} from '@/kit'
import * as C from './code'
import { BuildShipRunScene, ComposeStackScene, DefenceInDepth, LayerCakeScene, RequestJourney, RolloutPlayer } from './scenes'

const loadData = [
  { users: '5', p50: 3.1, p95: 5.2 },
  { users: '10', p50: 3.3, p95: 6.0 },
  { users: '20', p50: 3.9, p95: 8.4 },
  { users: '40', p50: 6.8, p95: 17.5 },
]

export default function Post() {
  return (
    <>
      <Lead>
        Your agent works on your laptop. Lovely! Now let’s put it on the internet. Real URL, real HTTPS, and it restarts on its own when something
        crashes. We’ll pack it into Docker containers, rent a small Hostinger VPS, put a reverse proxy in front, wire up GitHub Actions to deploy
        on every push, and then test the live system the way a production engineer would.
      </Lead>
      <p>
        This is a hands-on chapter. By the end you will have typed (or copy-pasted) every command needed to go from an empty server to{' '}
        <code>https://agent.example.com</code> streaming answers. We deploy the FastAPI agent service from <PostLink to="build-from-scratch" />. If you
        built your agent with a framework from <PostLink to="frameworks-hands-on" />, the steps are exactly the same: a container doesn’t care
        what’s inside it.
      </p>

      <Section id="the-plan" emoji="🗺️">
        The plan, in one picture
      </Section>
      <p>Deploying sounds scary because it’s a lot of small steps. One at a time, each step is easy. Here is the whole journey:</p>
      <Pipeline
        stages={[
          { icon: '🐳', title: 'Containerise', desc: 'Dockerfile + compose', color: 'blue', detail: 'Package the API, worker, Postgres and Redis so they run the same everywhere.' },
          { icon: '🖥️', title: 'Rent a VPS', desc: 'Hostinger KVM', color: 'violet', detail: 'A small Linux server with a public IP. Pick the Ubuntu 24.04 + Docker template.' },
          { icon: '🔐', title: 'Harden', desc: 'SSH keys · firewall', color: 'red', detail: 'Key-only SSH, a non-root user, ufw + the Hostinger network firewall, automatic security updates.' },
          { icon: '🚀', title: 'Run', desc: 'docker compose up -d', color: 'orange', detail: 'Clone the repo, add .env, start the stack with restart policies.' },
          { icon: '🔒', title: 'HTTPS', desc: 'DNS + Caddy/nginx', color: 'green', detail: 'Point an A record at the VPS and let the reverse proxy fetch a Let’s Encrypt certificate.' },
          { icon: '🤖', title: 'Automate', desc: 'GitHub Actions', color: 'aqua', detail: 'Test → evals → build image → push → SSH deploy → smoke test, on every push to main.' },
          { icon: '🧪', title: 'Verify', desc: 'smoke · load · evals', color: 'pink', detail: 'curl checks, a k6 load test, and your eval suite run against the live URL.' },
        ]}
        caption="Click any stage for a one-line summary. Each one gets its own section below."
      />

      <Section id="docker-101" emoji="🐳">
        Docker in five minutes
      </Section>
      <p>
        Have you heard “but it works on my machine!”? Your laptop has Python 3.13, a certain version of <code>httpx</code>, and some environment
        variables you forgot you set. The server has none of those. <strong>Docker</strong> fixes this. You pack your app <em>together with
        everything it needs</em> into one sealed box, and that box runs the same way everywhere.
      </p>
      <Callout type="analogy" title="Shipping containers 🚢">
        <p>
          Before the 1950s, ships were loaded by hand: sacks, barrels, crates of every shape. It was slow, and things broke. Then came the
          standard <strong>shipping container</strong>. Every crane, ship, truck and port handles the same steel box, and nobody cares whether
          it holds bananas or laptops.
        </p>
        <p>
          A Docker container is that steel box for software. Your laptop, GitHub’s build servers, a Hostinger VPS and AWS all know how to
          handle the box. Inside it you put your agent.
        </p>
      </Callout>
      <Figure caption="Build once on your laptop (or in CI), push the image to a registry, pull and run the exact same image on the server." wide>
        <BuildShipRunScene />
      </Figure>
      <p>There are only four words to learn:</p>
      <CardGrid cols={2}>
        <InfoCard icon="📀" title="Image" color="blue">
          The <strong>recipe + ingredients</strong>, frozen. It’s a read-only snapshot of a filesystem: OS libraries, Python, your packages and your
          code. Built from a <code>Dockerfile</code>. Tagged like <code>support-agent:1.4</code>.
        </InfoCard>
        <InfoCard icon="📦" title="Container" color="accent">
          A <strong>running copy</strong> of an image: an isolated process with its own filesystem and network. You can run ten containers from one
          image. When it’s deleted, anything written inside it is gone.
        </InfoCard>
        <InfoCard icon="🏬" title="Registry" color="orange">
          A <strong>warehouse for images</strong>: Docker Hub, GitHub Container Registry (<code>ghcr.io</code>), AWS ECR. You{' '}
          <code>push</code> images there and <code>pull</code> them on servers.
        </InfoCard>
        <InfoCard icon="💾" title="Volume" color="aqua">
          A <strong>folder that survives</strong> the container. Databases keep their files in volumes, so you can upgrade or recreate the
          container without losing data.
        </InfoCard>
      </CardGrid>
      <Callout type="eli5">
        An <strong>image</strong> is a cake recipe printed in a book. A <strong>container</strong> is an actual cake you baked from it. You can bake
        many cakes from one recipe. Eating a cake doesn’t change the book. A <strong>volume</strong> is the lunchbox you keep next to the cake, and
        it stays when the cake is gone.
      </Callout>
      <Reveal title="Go deeper: how is a container different from a virtual machine?">
        <p>
          A <Term tip="Virtual machine: a whole pretend computer, with its own operating-system kernel, running on top of a hypervisor.">VM</Term>{' '}
          emulates an entire computer, including its own kernel. A container shares the host’s Linux kernel and is just a normal process. The
          kernel puts walls around it with <Term tip="A Linux kernel feature that gives a process its own view of things like process IDs, network interfaces and mount points.">namespaces</Term>{' '}
          and caps its resources with <Term tip="Control groups: a Linux kernel feature that limits how much CPU, memory and I/O a group of processes may use.">cgroups</Term>. That’s why containers start in
          milliseconds and use megabytes, not gigabytes.
        </p>
        <p>
          Your Hostinger VPS <em>is</em> a VM (KVM virtualisation), and Docker runs containers <em>inside</em> it. Boxes inside a rented room inside
          a giant building.
        </p>
      </Reveal>

      <Section id="dockerfile" emoji="📜">
        A production Dockerfile
      </Section>
      <p>
        First, a reminder of the app we’re shipping. It’s a FastAPI wrapper around the agent loop. It has a cheap <code>/health</code> endpoint, a{' '}
        <code>/ready</code> endpoint that checks its dependencies, and a <code>/chat</code> endpoint that streams tokens with{' '}
        <Term tip="Server-Sent Events: a simple HTTP standard where the server keeps the response open and pushes 'data: ...' lines to the client as they happen. Perfect for streaming LLM tokens.">SSE</Term>{' '}
        (see <PostLink to="production-architecture" /> for why streaming matters).
      </p>
      <CodeBlock code={C.appMain} lang="python" title="app/main.py" highlight={[16, 20, 24]} caption="Two health endpoints: /health says the process is alive; /ready says it can actually serve (DB + Redis reachable)." />
      <p>
        A Docker image is built in <strong>layers</strong>. Each instruction in the Dockerfile adds one. Docker caches layers, and when you rebuild
        it only redoes layers <em>from the first changed one onwards</em>. That’s why we copy the dependency lockfile and install packages{' '}
        <em>before</em> copying the code. Change one line of Python and the rebuild takes 3 seconds, not 3 minutes.
      </p>
      <Figure caption="An image is a stack of read-only layers. Put things that rarely change at the bottom and things that change every commit at the top.">
        <LayerCakeScene />
      </Figure>
      <p>
        Here is a Dockerfile you can actually ship. It uses <Term tip="A very fast Python package & project manager from Astral, written in Rust. Replaces pip, pip-tools and virtualenv.">uv</Term> and a{' '}
        <Term tip="A Dockerfile with several FROM lines. Early stages build things; the final stage copies only the results, so build tools never end up in the shipped image.">multi-stage build</Term>, runs as a non-root user, and has a built-in health check:
      </p>
      <CodeTabs
        tabs={[
          { label: 'uv (recommended)', lang: 'docker', title: 'Dockerfile', code: C.dockerfileUv },
          { label: 'plain pip', lang: 'docker', title: 'Dockerfile', code: C.dockerfilePip },
          { label: '.dockerignore', lang: 'text', title: '.dockerignore', code: C.dockerignore },
        ]}
      />
      <p>Why each choice matters:</p>
      <ul>
        <li>
          <strong><code>python:3.13-slim</code></strong>: a Debian-based image without compilers and docs. It’s much smaller than the full image and,
          unlike Alpine, it works with ordinary pre-built Python wheels.
        </li>
        <li>
          <strong>Two stages</strong>: uv and its cache stay in the builder. The runtime image gets only the finished <code>.venv</code> and your
          code.
        </li>
        <li>
          <strong>Non-root <code>USER app</code></strong>: if someone tricks your agent into running code (prompt injection is real, see{' '}
          <PostLink to="security-and-guardrails" />), they land as a nobody user, not root.
        </li>
        <li>
          <strong><code>HEALTHCHECK</code></strong>: Docker calls <code>/health</code> every 30 s and marks the container{' '}
          <Badge color="green">healthy</Badge> or <Badge color="red">unhealthy</Badge>. Compose, rollout tools and your eyes all use this.
        </li>
        <li>
          <strong><code>--proxy-headers</code></strong>: our app will sit behind Caddy/nginx. This makes FastAPI trust{' '}
          <code>X-Forwarded-Proto</code>, so it knows the user came in over HTTPS.
        </li>
      </ul>
      <CodeBlock code={C.buildRun} lang="bash" title="Try it locally" />
      <Callout type="warn" title="Apple Silicon → x86 server">
        A Mac with an M-series chip builds <code>arm64</code> images by default, but most VPSes are <code>amd64</code>. Build in CI on Linux (we
        will), or run <code>docker buildx build --platform linux/amd64 …</code>. Otherwise you’ll get <code>exec format error</code> on the server.
      </Callout>

      <Section id="container-hardening" emoji="🛡️">
        Hardening the image and the container
      </Section>
      <p>
        The Dockerfile above is a good start. Now let’s ask the paranoid question: <em>what if someone gets code running inside this
        container?</em> For an agent that reads web pages and runs tools, that is not far-fetched. A prompt injection that talks the model into
        calling a shell tool is a real attack (see <PostLink to="security-and-guardrails" />). Hardening means making the container a boring,
        empty, locked room where a break-in achieves almost nothing.
      </p>
      <Callout type="analogy" title="A hotel room, not a house">
        A normal server is a house: tools in the garage, keys in the drawer, every door unlocked from inside. A hardened container is a hotel room.
        It has only what a guest needs, the walls are bolted down (read-only), the minibar is locked (no capabilities), and the room has a
        maximum occupancy (resource limits). A bad guest can make a mess, but they can’t knock through to the next room.
      </Callout>
      <h3>1. Pick (and pin) a smaller base image</h3>
      <p>
        Every package in your image is something an attacker could use and something a vulnerability scanner will flag. Fewer packages means
        fewer CVEs and fewer weekend patch emergencies.
      </p>
      <CompareTable
        columns={['Base image', 'Shell & apt?', 'Pros', 'Cons']}
        highlightCol={0}
        rows={[
          [<code>python:3.13</code>, '✅ everything', 'Compilers included, nothing ever missing', 'Huge (~1 GB), hundreds of packages to patch'],
          [<><code>python:3.13-slim</code> <Badge color="green">default</Badge></>, '✅', 'Small, glibc, works with every wheel', 'Still has a shell and apt'],
          [<><code>…-slim@sha256:…</code> (pinned)</>, '✅', 'Reproducible: the exact same bytes every build', 'You must bump the digest (let Renovate do it)'],
          ['Distroless / hardened (Docker Hardened Images, Chainguard, gcr.io/distroless)', '❌ none', 'Minimal CVEs, non-root by default, signed SBOMs', 'No shell to debug with; use a -dev variant to build'],
          [<code>python:3.13-alpine</code>, '✅ (ash)', 'Tiny', 'musl libc: many wheels must compile from source; subtle bugs'],
        ]}
        caption="For most agents: slim, pinned by digest, rebuilt weekly. Move to a hardened/distroless image when you have a security review or compliance to pass."
      />
      <CodeTabs
        tabs={[
          { label: 'pin by digest', lang: 'docker', title: 'Dockerfile (runtime stage)', code: C.pinnedDockerfile },
          { label: 'hardened / distroless', lang: 'docker', title: 'Dockerfile', code: C.dhiDockerfile },
        ]}
      />
      <Callout type="info" title="Tags move, digests don’t">
        <code>python:3.13-slim</code> is a <em>label</em> that gets moved to a new image whenever Debian or Python ships a patch. A{' '}
        <Term tip="An image digest (sha256:…) is the content hash of one exact image. Pulling by digest always returns the same bytes, unlike a tag, which can be re-pointed.">digest</Term>{' '}
        is a fingerprint of one exact image. Pinning by digest means “the image I tested is the image I ship”. You still want patches, so let a
        bot (<a href="https://docs.renovatebot.com/docker/">Renovate</a> or Dependabot) open a PR with the new digest. Then CI and your evals run
        before it reaches users.
      </Callout>

      <h3>2. Lock the container at runtime</h3>
      <p>
        The Dockerfile controls what’s <em>in</em> the box. Compose controls what the running box is <em>allowed to do</em>. Keep these
        settings in a production override file, so local development stays easy:
      </p>
      <CodeBlock code={C.composeHardened} lang="yaml" title="compose.prod.yaml" highlight={[4, 6, 7, 12, 34]} />
      <CompareTable
        columns={['Setting', 'What it stops', 'Gotcha']}
        rows={[
          [<code>read_only: true</code>, 'Malware writing files, tampering with your code', 'Libraries that write to disk need a tmpfs (e.g. /tmp) or a volume'],
          [<code>cap_drop: [ALL]</code>, 'Raw sockets, changing file owners, binding to ports < 1024…', 'Proxies binding :80/:443 need NET_BIND_SERVICE added back'],
          [<code>no-new-privileges</code>, 'setuid tricks to become root inside the container', 'Almost none'],
          [<code>deploy.resources.limits</code>, 'One leaky process eating all RAM and killing Postgres', 'Set memory high enough for peak load, or the app gets OOM-killed'],
          [<code>pids_limit</code>, 'Fork bombs and runaway subprocess tools', 'Count your uvicorn workers + threads'],
          [<><code>internal: true</code> network</>, 'A compromised container phoning home from the DB network', 'Services on it get no internet at all (that’s the point)'],
        ]}
      />
      <Callout type="warn" title="Agents fetch URLs. Mind the inside of your network.">
        <p>
          If your agent has a “fetch this URL” tool, a malicious page can ask it to fetch <code>http://db:5432</code>,{' '}
          <code>http://redis:6379</code> or another internal address. That’s{' '}
          <Term tip="Server-Side Request Forgery: tricking a server into making HTTP requests on the attacker's behalf, usually to internal services the attacker can't reach directly.">SSRF</Term>.
          Validate URLs in the tool (block private IP ranges after DNS resolution), or run fetches from a separate container on its own network
          with no route to <code>backend</code>.
        </p>
      </Callout>

      <h3>3. Scan what you ship</h3>
      <p>
        Add a vulnerability scan to CI so a new critical CVE in your base image fails the build, not your weekend. We wire{' '}
        <a href="https://trivy.dev/">Trivy</a> into the deploy workflow below. We also attach an{' '}
        <Term tip="Software Bill of Materials: a machine-readable list of every package and version inside an artifact, so you can answer 'are we affected by CVE-X?' in seconds.">SBOM</Term>{' '}
        and build provenance to each image, so later you can answer “which of our images contain the vulnerable library?” in seconds. Docker
        Scout and Grype are fine alternatives.
      </p>

      <Section id="compose" emoji="🎼">
        docker compose: the whole stack in one file
      </Section>
      <p>
        A real agent service is more than one container. Ours has four. The <strong>api</strong> answers chats. A <strong>worker</strong> does slow
        background jobs, like ingesting documents for <PostLink to="memory-and-rag">RAG</PostLink> or running nightly evals.{' '}
        <strong>Postgres</strong> stores conversations, and <strong>Redis</strong> is the job queue. <Term tip="A Docker tool that reads a compose.yaml describing several containers (services), their networks and volumes, and starts/stops them together.">Docker Compose</Term>{' '}
        describes all of them in one YAML file and starts them with one command.
      </p>
      <Figure caption="Compose puts every service on a private network where they find each other by name (db, redis). Only the API is reachable from the host, and only via localhost." wide>
        <ComposeStackScene />
      </Figure>
      <CodeBlock code={C.compose} lang="yaml" title="compose.yaml" highlight={[6, 7, 19]} />
      <p>The important lines:</p>
      <ul>
        <li>
          <code>restart: unless-stopped</code> is your free babysitter. If the process crashes, Docker restarts it. When the VPS reboots after a
          kernel update, the stack comes back by itself (the Docker daemon starts at boot).
        </li>
        <li>
          <code>depends_on … condition: service_healthy</code> means the api waits until Postgres <em>accepts connections</em>, not just until its
          container exists.
        </li>
        <li>
          <code>"127.0.0.1:8000:8000"</code> publishes the API <em>only on localhost</em>. A reverse proxy on the same machine can reach it, the
          internet can’t. Postgres and Redis publish no ports at all.
        </li>
        <li>
          <code>logging … max-size</code>: by default Docker keeps container logs forever. A chatty agent can fill a 50 GB disk in a few weeks.
        </li>
      </ul>
      <Callout type="danger" title="Docker punches holes through ufw">
        <p>
          This one bites almost everybody. On Linux, <code>ports: ["5432:5432"]</code> makes Docker write its own iptables rules, and those
          rules <strong>skip ufw entirely</strong>. Your “firewalled” Postgres is now open to the whole internet, and bots will find it within
          hours.
        </p>
        <p>
          The fix: never publish database ports. Bind app ports to <code>127.0.0.1</code>, and also use Hostinger’s network-level firewall, which sits{' '}
          <em>outside</em> the VM, so Docker can’t bypass it.
        </p>
      </Callout>
      <CodeBlock code={C.composeCmds} lang="bash" title="The compose commands you’ll use daily" />

      <h3>🔑 Environment variables & secrets</h3>
      <p>
        Your agent needs secrets: an LLM API key, a database password, maybe a Slack token. The rule is simple. <strong>Code and images are
        public-ish. Secrets are not.</strong> An image gets pushed to registries, cached on CI runners and pulled onto many machines. Anything you{' '}
        <code>COPY</code> or <code>ENV</code> into it can be read by anyone who can pull it, forever, from the layer history.
      </p>
      <CompareTable
        columns={['Where the secret lives', 'Verdict', 'Why']}
        rows={[
          [<code>ENV ANTHROPIC_API_KEY=sk-…</code>, <Badge color="red">never</Badge>, 'Baked into the image; visible with docker history / docker inspect.'],
          [<code>COPY .env .</code>, <Badge color="red">never</Badge>, 'Same problem. .dockerignore should exclude .env.'],
          ['Committed to git', <Badge color="red">never</Badge>, 'Git history is forever. Rotate the key immediately if this happens.'],
          [<><code>.env</code> file on the server + <code>env_file:</code></>, <Badge color="green">good</Badge>, 'Injected at runtime, chmod 600, never leaves the box.'],
          ['GitHub Actions secrets → passed at deploy', <Badge color="green">good</Badge>, 'Encrypted in GitHub, masked in logs.'],
          ['A secrets manager (AWS Secrets Manager, Vault, Doppler, 1Password)', <Badge color="blue">best at scale</Badge>, 'Rotation, audit logs, per-service access. See the AWS chapter.'],
        ]}
      />
      <CodeBlock code={C.envExample} lang="ini" title=".env.example (commit this one)" caption="Commit a template with fake values so teammates know which variables exist; .gitignore the real .env." />
      <h3>🔐 Levelling up: secret files and encrypted secrets</h3>
      <p>
        A <code>.env</code> file is fine for one server and one person. As the team grows, you hit three problems. Env vars leak (into{' '}
        <code>docker inspect</code>, crash reports and debug endpoints). The plain-text file is hard to back up safely. And nobody knows who
        changed what. Three steps up, from smallest change to biggest:
      </p>
      <CodeTabs
        tabs={[
          { label: 'Compose secrets (files)', lang: 'yaml', title: 'compose.yaml', code: C.composeSecrets },
          { label: 'SOPS + age (encrypted in git)', lang: 'bash', code: C.sopsSecrets },
          { label: 'Secrets manager', lang: 'bash', code: C.opSecrets },
        ]}
      />
      <Callout type="tip" title="Plan for rotation on day one">
        Every secret will leak or expire eventually. Write down how to rotate each one (LLM key, DB password, deploy key, GHCR token) and
        practise once. If rotating the Anthropic key means “edit one secret, <code>docker compose up -d</code>”, a leak is a 5-minute fix instead
        of a crisis.
      </Callout>
      <Callout type="pro">
        Give the production agent its <strong>own</strong> API key with a spending limit set in the provider console. If it leaks, or a bug loops
        forever, you’ll see it and lose $50, not $5,000. Different keys for dev, staging and prod also make the usage dashboards readable.
      </Callout>

      <Section id="where-to-host" emoji="🏠">
        Where should it live? VPS vs PaaS vs serverless
      </Section>
      <p>
        You have three broad choices. None is “best”. They trade money for effort in different ways.
      </p>
      <Figure wide bare>
      <CompareTable
        columns={['', '🖥️ VPS (Hostinger…)', '🧁 PaaS (Render, Fly…)', '⚡ Serverless (Lambda…)']}
        highlightCol={1}
        rows={[
          ['What you get', 'A Linux VM with root. You do everything.', 'Push code/image, they run it.', 'Upload a function/container; it runs per request.'],
          ['Typical cost for a small agent API', '~$7–15/mo flat (check current prices)', '~$7–25/mo per service + DB add-ons', 'Pennies at low traffic; can spike'],
          ['Long-running streams (minutes)', '✅ No limits but your own', '✅ Usually fine', '⚠️ Time limits (Lambda: 15 min max)'],
          ['Background workers, Redis, Postgres', '✅ Same box via compose', '✅ As add-on services ($)', '😬 Separate managed services'],
          ['Ops burden', '🔧 Highest: patching, backups, TLS', '🙂 Low', '🙂 Low (but cold starts, limits)'],
          ['Scaling', 'Vertical (bigger plan) or by hand', 'Slider / autoscale', 'Automatic, to zero'],
          ['Best for', 'Learning, side projects, steady low-medium traffic, cost control', 'Small teams who want to ship fast', 'Spiky, short, stateless workloads'],
        ]}
        caption="Agents are long-running, stateful and stream a lot, so a plain VPS fits them surprisingly well. It’s also the best way to learn what PaaS platforms hide from you."
      />
      </Figure>

      <Section id="hostinger" emoji="🟣">
        Meet your Hostinger VPS
      </Section>
      <p>
        <a href="https://www.hostinger.com/vps-hosting">Hostinger’s VPS plans</a> are <Term tip="Kernel-based Virtual Machine: Linux's built-in hypervisor. A KVM VPS behaves like a real dedicated computer with guaranteed resources and full root access.">KVM</Term>{' '}
        virtual machines on AMD EPYC CPUs and NVMe disks, with full root access. When this was written (Dec 2026), the line-up looked like this:
      </p>
      <CompareTable
        columns={['Plan', 'vCPU', 'RAM', 'NVMe', 'Bandwidth', 'Promo / renewal (USD/mo)']}
        highlightCol={0}
        rows={[
          ['KVM 1', '1', '4 GB', '50 GB', '4 TB', '~$6.49 → $11.99'],
          [<strong>KVM 2 ⭐</strong>, '2', '8 GB', '100 GB', '8 TB', '~$8.79 → $14.99'],
          ['KVM 4', '4', '16 GB', '200 GB', '16 TB', '~$12.99 → $28.99'],
          ['KVM 8', '8', '32 GB', '400 GB', '32 TB', '~$25.99 → $49.99'],
        ]}
        caption="Promo prices assume a 24-month prepaid term and change constantly by region and sale. Always check the live pricing page. Renewal prices are what you’ll pay long-term."
      />
      <p>
        <strong>Which one?</strong> The agent itself is light, because the heavy thinking happens at the LLM provider. The real memory hogs are
        Postgres, Redis, two uvicorn workers and any embedding model you run locally. <strong>KVM 2 (2 vCPU / 8 GB)</strong> runs this whole
        chapter comfortably. KVM 1 works for a toy. If you want to self-host an open model with Ollama, you need far more RAM (and really a GPU).
      </p>
      <p>The hPanel features worth knowing about:</p>
      <CardGrid cols={3}>
        <InfoCard icon="🐧" title="OS templates" color="blue">
          Plain Ubuntu 22.04/24.04/26.04, Debian, AlmaLinux… plus app templates: <strong>Ubuntu 24.04 with Docker</strong>, Coolify, Dokploy,
          Portainer, n8n and more. Pick the Docker one to skip the install step.
        </InfoCard>
        <InfoCard icon="🐳" title="Docker Manager" color="accent">
          An hPanel UI (needs the Docker template) to deploy compose projects: paste YAML, deploy from a GitHub URL, or one-click catalog apps. It
          also has logs, metrics and a container terminal.
        </InfoCard>
        <InfoCard icon="🧱" title="Network firewall" color="red">
          Rules applied <em>before</em> traffic reaches your VM. Its default is to drop everything, so add accept rules for 22/80/443 before
          activating. Works alongside ufw, and Docker can’t bypass it.
        </InfoCard>
        <InfoCard icon="📸" title="Snapshots & backups" color="aqua">
          Free weekly automatic backups (daily is a paid add-on). One manual snapshot at a time, and it’s short-lived. Take one right before risky
          changes.
        </InfoCard>
        <InfoCard icon="🔌" title="API, MCP & CLI" color="orange">
          A REST API (<code>developers.hostinger.com</code>) with VPS, firewall, snapshot and Docker endpoints. There’s an official{' '}
          <a href="https://github.com/hostinger/api-mcp-server">MCP server</a>, so your agent can manage the VPS, plus Terraform/Ansible support.
        </InfoCard>
        <InfoCard icon="🤖" title="Hostinger Agent" color="pink">
          The built-in AI assistant (formerly “Kodee”) can run server tasks from chat and generate compose files. It’s handy, but read what it
          proposes before you click run.
        </InfoCard>
      </CardGrid>
      <Callout type="tip" title="The lazy path vs the learning path">
        <p>
          <strong>Lazy path:</strong> pick the <em>Ubuntu 24.04 with Docker</em> template, push your image to GHCR, then in{' '}
          <strong>Docker Manager → Compose → from URL</strong> point at your repo’s <code>compose.yaml</code>. Done in ten minutes.
        </p>
        <p>
          <strong>Learning path (below):</strong> do it by hand over SSH once. You’ll understand what every button in every hosting dashboard does,
          for the rest of your career.
        </p>
      </Callout>

      <Section id="server-setup" emoji="🛠️">
        Step by step: from empty VPS to running stack
      </Section>
      <p>
        Buy the plan, choose the OS template (<em>Ubuntu 24.04 with Docker</em>, or plain <em>Ubuntu 24.04</em> if you want to install Docker
        yourself), pick a data-centre region close to your users, and set a strong root password. Then open a terminal on your laptop.
      </p>
      <Steps>
        <Step title="Create an SSH key and log in">
          <p>
            <Term tip="Secure Shell: an encrypted remote terminal. Key-based auth uses a private key on your laptop and a matching public key on the server, which is far safer than passwords.">SSH</Term>{' '}
            keys replace passwords with a key pair. The private half never leaves your laptop. Add the public half in hPanel (VPS → Settings → SSH
            keys) or paste it during setup.
          </p>
          <CodeBlock code={C.sshKeys} lang="bash" />
        </Step>
        <Step title="Create a non-root user">
          <p>Working as <code>root</code> all the time is like driving with no seatbelt. Make a <code>deploy</code> user with sudo:</p>
          <CodeBlock code={C.newUser} lang="bash" />
        </Step>
        <Step title="Lock down SSH and turn on auto-updates">
          <CodeBlock code={C.hardenSsh} lang="ini" title="/etc/ssh/sshd_config.d/99-hardening.conf" />
          <CodeBlock code={C.hardenSshCmds} lang="bash" />
          <Callout type="warn">
            Keep your current SSH session open while you test login in a <em>second</em> terminal. If you broke something, you can still fix it. (If
            you do lock yourself out, hPanel has a browser terminal.)
          </Callout>
        </Step>
        <Step title="Firewall: ufw inside, Hostinger firewall outside">
          <CodeBlock code={C.ufw} lang="bash" />
          <p>
            Then in hPanel → <strong>Security → Firewall</strong>, create a group with <em>accept</em> rules for TCP 22, 80, 443 (and UDP 443), and
            activate it. That’s defence in depth: two locks on the door, and Docker can only pick the inner one.
          </p>
        </Step>
        <Step title="Install Docker (skip if you used the Docker template)">
          <CodeBlock code={C.installDocker} lang="bash" />
        </Step>
        <Step title="Clone the repo, add secrets, start the stack">
          <CodeBlock code={C.cloneRun} lang="bash" />
          <p>
            If <code>curl</code> prints <code>{'{"status":"ok"}'}</code>, your agent is running on a server on the internet. It isn’t reachable{' '}
            <em>from</em> the internet yet, though, because we bound it to localhost. That’s the reverse proxy’s job.
          </p>
        </Step>
      </Steps>

      <Section id="defence-in-depth" emoji="🏰">
        Defence in depth: hardening the box
      </Section>
      <p>
        The steps above are the minimum. Give a fresh VPS an hour on the public internet and its SSH log fills with login attempts from all over
        the world. None of this is personal. Bots scan the whole IPv4 space continuously, looking for open databases, default passwords and
        unpatched software. The strategy is <strong>defence in depth</strong>: several independent locks, so one mistake (a stray{' '}
        <code>ports:</code> line, a forgotten patch) is not a breach.
      </p>
      <DefenceInDepth />
      <p>Here is the config for the locks we haven’t fully set up yet:</p>
      <CodeTabs
        tabs={[
          { label: 'fail2ban', lang: 'ini', title: '/etc/fail2ban/jail.local', code: C.fail2banJail },
          { label: 'auto-updates', lang: 'text', title: '/etc/apt/apt.conf.d/52unattended-upgrades-local', code: C.unattendedConf },
          { label: 'Docker defaults', lang: 'bash', title: 'daemon.json', code: C.daemonJson },
          { label: 'DOCKER-USER rules', lang: 'bash', code: C.dockerUserRules },
          { label: 'swap file', lang: 'bash', code: C.swapfile },
        ]}
      />
      <CompareTable
        columns={['Threat', 'What stops it', 'Layer']}
        rows={[
          ['SSH password brute force', 'Keys only + PermitRootLogin no + fail2ban', '② host'],
          ['“I accidentally published Postgres”', 'No ports on db + localhost default binding + DOCKER-USER + Hostinger firewall', '①②⑤'],
          ['Known CVE in OpenSSL / the kernel', 'unattended-upgrades nightly + weekly image rebuilds', '② ④'],
          ['A script hammering /chat to drain your LLM budget', 'Auth + rate limit at the proxy + provider spend cap', '③'],
          ['Prompt injection → code execution in the agent', 'Non-root, read-only, no caps, limits, internal network, no secrets in env', '④⑤'],
          ['Ransomware / a wiped disk / “oops, docker compose down -v”', 'Encrypted off-site backups + restore drills', '⑥'],
        ]}
      />
      <Callout type="pro" title="Optional: take SSH off the internet entirely">
        Put the VPS on a private mesh VPN like <a href="https://tailscale.com/kb/1193/tailscale-ssh">Tailscale</a> (or WireGuard), then remove the
        port 22 rule from both firewalls. SSH is now reachable only from your own devices, and the brute-force noise drops to zero. Keep
        hPanel’s browser terminal as your break-glass way in.
      </Callout>
      <Callout type="warn" title="Don’t forget Docker itself">
        <code>unattended-upgrades</code> only installs Ubuntu’s security updates by default. Docker comes from Docker’s own apt repository, so
        update it deliberately (<code>sudo apt update && sudo apt install --only-upgrade docker-ce docker-ce-cli containerd.io</code>) in a quiet
        window. With <code>live-restore</code> on, your containers keep running while the daemon restarts.
      </Callout>

      <Section id="https" emoji="🔒">
        Domain, HTTPS and the reverse proxy
      </Section>
      <p>
        A <Term tip="A server that sits in front of your app, receives all incoming HTTP(S) traffic, and forwards it to the right backend. It also usually handles TLS certificates, compression and timeouts.">reverse proxy</Term>{' '}
        is the receptionist at the front desk. Every visitor talks to the receptionist. The receptionist checks IDs (TLS), then walks each visitor
        to the right office (container). Your app never deals with certificates.
      </p>
      <h3>1. Point your domain at the VPS</h3>
      <p>
        In your DNS provider (Hostinger: <em>Domains → Manage → DNS / Nameservers</em>), delete any old <code>A</code>/<code>CNAME</code> records
        for the name and add an <Term tip="A DNS record that maps a name (agent.example.com) to an IPv4 address. AAAA does the same for IPv6.">A record</Term>:
      </p>
      <CompareTable
        columns={['Type', 'Name', 'Points to', 'TTL']}
        rows={[
          ['A', 'agent', '203.0.113.42 (your VPS IPv4)', '300 s while testing, 3600 s later'],
          ['AAAA (optional)', 'agent', 'your VPS IPv6', 'same'],
        ]}
      />
      <CodeBlock code={C.dnsCheck} lang="bash" />
      <p>Now let’s follow one request all the way through. Press ▶ or step through it:</p>
      <RequestJourney />

      <h3>2. Pick a proxy: Caddy (easiest) or nginx (classic)</h3>
      <Tabs
        tabs={[
          {
            label: '🟢 Caddy (automatic HTTPS)',
            content: (
              <>
                <p>
                  <a href="https://caddyserver.com/docs/automatic-https">Caddy</a> gets and renews Let’s Encrypt certificates <em>on its own</em>{' '}
                  as soon as DNS points at the box. It also redirects HTTP→HTTPS and speaks HTTP/3. Run it as one more compose service so it can
                  reach <code>api</code> by name:
                </p>
                <CodeBlock code={C.caddyfile} lang="text" title="Caddyfile" />
                <CodeBlock code={C.caddyCompose} lang="yaml" title="compose.yaml (additions)" />
                <p>
                  <code>docker compose up -d</code> and open <code>https://agent.example.com/health</code>. There’s a padlock, and it took zero
                  certificate commands.
                </p>
              </>
            ),
          },
          {
            label: '🟩 nginx + certbot',
            content: (
              <>
                <p>
                  <a href="https://nginx.org/en/docs/http/ngx_http_proxy_module.html">nginx</a> is everywhere, so it’s worth knowing. Install it on the
                  host and proxy to <code>127.0.0.1:8000</code>. The streaming, WebSocket and rate-limit lines are highlighted. Without the
                  streaming ones, users stare at a spinner and then get the whole answer in one lump.
                </p>
                <CodeBlock code={C.nginxConf} lang="nginx" title="/etc/nginx/sites-available/agent.conf" highlight={[4, 8, 27, 28, 35, 37, 38, 44]} />
                <CodeBlock code={C.nginxCmds} lang="bash" />
              </>
            ),
          },
        ]}
      />
      <Callout type="warn" title="The 60-second wall">
        nginx’s default <code>proxy_read_timeout</code> is 60 seconds. An agent that thinks, calls three tools and then writes a long answer can go
        silent for longer than that, and the user gets a <code>504 Gateway Timeout</code> mid-thought. Raise the timeout. Also send an SSE comment
        line (<code>: ping</code>) every ~15 s from your app as a heartbeat, so no proxy, load balancer or corporate firewall decides the
        connection is dead.
      </Callout>

      <h3>3. Streaming through every hop: the cheat sheet</h3>
      <p>
        SSE and WebSockets break in the same three ways at every hop: something <strong>buffers</strong>, something <strong>times out</strong>{' '}
        an idle connection, or something <strong>drops the upgrade</strong> headers. Here is what to set where:
      </p>
      <CompareTable
        columns={['Hop', 'Buffering', 'Idle timeout', 'WebSockets']}
        rows={[
          ['Your app (FastAPI)', <>Send <code>X-Accel-Buffering: no</code>, <code>Cache-Control: no-cache</code></>, <>Heartbeat <code>: ping</code> every ~15 s</>, 'uvicorn supports WS out of the box'],
          ['Caddy', 'Flushes text/event-stream immediately (or flush_interval -1)', 'No proxy read timeout by default', 'Proxied automatically'],
          ['nginx', <><code>proxy_buffering off</code>, <code>gzip off</code></>, <><code>proxy_read_timeout</code> (default 60 s)</>, <><code>proxy_http_version 1.1</code> + Upgrade/Connection headers</>],
          ['Cloudflare (if proxied)', 'Streams text/event-stream; don’t enable features that rewrite the body', 'Returns 524 if the origin sends nothing for ~100 s (plan-dependent)', 'Supported; long-lived connections can be reset on Cloudflare deploys'],
          ['Browser / client', <><code>EventSource</code> or <code>fetch</code> + reader</>, 'Reconnect with Last-Event-ID', 'Write your own reconnect + backoff'],
        ]}
        caption="Most ‘streaming doesn’t work in prod’ bugs are one cell of this table. The deeper protocol choice (SSE vs WebSockets, resumable streams) is in the production architecture chapter."
      />
      <Callout type="danger" title="A public /chat endpoint is a public credit card">
        <p>
          The moment <code>https://agent.example.com/chat</code> is live, anyone can call it, and every call spends <em>your</em> LLM tokens.
          Before you share the URL: require auth (a session cookie, an API key or your identity provider), rate-limit per user and per IP at the
          proxy (the <code>limit_req</code> lines above; Caddy needs the <code>caddy-ratelimit</code> plugin or Cloudflare rules in front), cap{' '}
          <code>max_tokens</code> and steps per request in the app, and set a spend limit on the provider key. See{' '}
          <PostLink to="optimization" /> for per-user budgets.
        </p>
      </Callout>

      <Section id="operate" emoji="🩺">
        Keeping it alive: restarts, logs, backups, updates
      </Section>
      <StatRow
        stats={[
          { value: 'unless-stopped', label: 'restart policy', hint: 'survives crashes & reboots' },
          { value: '10m × 5', label: 'log rotation', hint: 'per container' },
          { value: 'nightly', label: 'pg_dump', hint: '+ weekly Hostinger backup' },
          { value: '< 5 s', label: 'deploy blip', hint: 'or zero with rollout' },
        ]}
      />
      <h3>📜 Logs</h3>
      <CodeBlock code={C.logsCmds} lang="bash" />
      <p>
        Docker logs are fine for “what just happened?”. For “why did the agent pick that tool last Tuesday?” you need traces. Send them to Langfuse,
        Phoenix or any OpenTelemetry backend, as covered in <PostLink to="observability" />.
      </p>
      <h3>❤️ Health checks: what Docker does (and doesn’t do) with them</h3>
      <p>
        We have two endpoints: <code>/health</code> (<Term tip="Liveness: is the process alive and not deadlocked? If not, restart it. Must be cheap and must not depend on other services.">liveness</Term>)
        and <code>/ready</code> (<Term tip="Readiness: can this instance serve real traffic right now (DB, Redis, config all OK)? If not, stop sending it traffic, but don't necessarily restart it.">readiness</Term>).
        Kubernetes uses them separately. Plain Docker has a single <code>HEALTHCHECK</code>, and here’s the surprise:{' '}
        <strong>Docker on its own never restarts an “unhealthy” container.</strong> <code>restart: unless-stopped</code> only reacts to the
        process <em>exiting</em>. The health status is information for you, for <code>depends_on</code>, and for rollout tools.
      </p>
      <ul>
        <li>
          Point <code>HEALTHCHECK</code> at <code>/health</code> (cheap, no dependencies). If it checked the DB, a 10-second Postgres blip would
          mark every app container unhealthy at once.
        </li>
        <li>
          Use <code>/ready</code> for deploy gates and smoke tests. A new version should only get traffic when it can actually reach its
          dependencies.
        </li>
        <li>
          If a hung-but-alive process is a real risk, make the app exit on fatal errors (so the restart policy kicks in). Or run a small
          “autoheal” container that restarts anything labelled unhealthy. Your uptime monitor should alert you either way.
        </li>
        <li>
          Give the <strong>worker</strong> a long <code>stop_grace_period</code> so a deploy lets the current job finish. Agent runs longer
          than that must be resumable (checkpoints or durable execution, see <PostLink to="production-architecture" />).
        </li>
      </ul>

      <h3>🚨 Monitoring and alerts: find out before your users do</h3>
      <p>
        On a single VPS, three failure modes cause most outages: the <strong>disk fills up</strong> (logs, images, dumps), <strong>memory runs
        out</strong> (OOM killer picks Postgres), or the <strong>site goes down</strong> and nobody notices until a user emails you. One cheap
        monitor for each covers you:
      </p>
      <CompareTable
        columns={['What to watch', 'Tool (free tiers / self-host)', 'Alert when…']}
        rows={[
          ['Is the site up? (from outside!)', 'UptimeRobot, Better Stack, or Uptime Kuma on a different machine', '/ready fails twice in a row; TLS cert expires in < 14 days'],
          ['Did the cron jobs run?', <a href="https://healthchecks.io/">healthchecks.io</a>, <>Nightly backup didn’t ping (a <Term tip="A dead-man's switch alerts when an expected signal does NOT arrive, e.g. a backup job that silently stopped running.">dead-man’s switch</Term>)</>],
          ['Disk, RAM, CPU, per-container stats', 'Beszel or Netdata (light), or node-exporter + cAdvisor → Prometheus/Grafana', 'Disk > 80%, memory > 90% for 5 min, container restarting in a loop'],
          ['Logs', <>Dozzle (live viewer), or ship to Loki / Better Stack / Grafana Cloud</>, 'Error rate spike, repeated 429s from the LLM provider'],
          ['Agent quality & cost', <>Langfuse / Phoenix traces (<PostLink to="observability" />)</>, 'Cost per conversation or p95 latency jumps after a deploy'],
          ['LLM spend', 'Provider console spend limits + usage alerts', '50% / 80% of the monthly budget'],
        ]}
        caption="Rule of thumb: the uptime monitor must NOT run on the box it monitors. If the VPS dies, it dies too, and you get no alert."
      />

      <h3>💾 Backups (the 3-2-1 rule)</h3>
      <p>
        Keep <strong>3</strong> copies, on <strong>2</strong> kinds of storage, with <strong>1</strong> off-site. Hostinger’s automatic weekly VM
        backups are one copy. A nightly <code>pg_dump</code> is the second. An encrypted copy in object storage at a <em>different</em> company
        is the third. Snapshots are for <em>“I’m about to do something risky”</em>. Hostinger keeps only one, and only briefly, so they’re not
        long-term storage.
      </p>
      <p>
        Two numbers decide how much backup you need.{' '}
        <Term tip="Recovery Point Objective: how much data you can afford to lose, measured in time. Nightly backups = up to 24 h of lost conversations.">RPO</Term>{' '}
        is how much data you can afford to lose. <Term tip="Recovery Time Objective: how long you can afford to be down while restoring.">RTO</Term> is
        how long you can afford to be down. Nightly dumps give an RPO of up to 24 hours. If losing a day of conversations is unacceptable, use
        a managed Postgres with point-in-time recovery instead of running your own.
      </p>
      <CompareTable
        columns={['What', 'Why it matters', 'How']}
        rows={[
          ['Postgres', 'Conversations, users, memories, run history', 'pg_dump nightly → restic → off-site'],
          [<><code>.env</code> / secrets</>, 'Without them the backup can’t start', 'Encrypted in the restic repo (or SOPS file in git)'],
          [<><code>caddy_data</code> volume</>, 'TLS certs and account keys (avoid Let’s Encrypt rate limits on rebuild)', 'Include the volume directory'],
          ['Uploaded files / RAG source docs', 'Users’ data; the vector index can be rebuilt from them', 'Object storage, or include the volume'],
          ['compose.yaml, Caddyfile, scripts', 'How to rebuild the box', 'Git (and in the backup for convenience)'],
          ['Redis', 'Usually only a queue and cache', 'Optional: AOF is on, but treat it as rebuildable'],
        ]}
      />
      <Tabs
        tabs={[
          { label: 'backup.sh', content: <><CodeBlock code={C.backupScript} lang="bash" title="backup.sh" /><CodeBlock code={C.cronLine} lang="bash" /></> },
          { label: 'restore-drill.sh', content: <CodeBlock code={C.restoreDrill} lang="bash" title="restore-drill.sh" /> },
        ]}
      />
      <Callout type="pro">
        A backup you have never restored is a hope, not a backup. Run the restore drill monthly, from the <em>off-site</em> copy, and time it.
        That time is your real RTO. Once a year, go further: rebuild the whole server from a blank VPS using only git and the backups.
      </Callout>

      <h3>🔄 Updates without (much) downtime</h3>
      <p>
        The simple way to update: pull the new image and recreate just the app containers. Users see a few seconds of errors while uvicorn
        restarts. That’s fine for most side projects.
      </p>
      <CodeBlock code={C.updateCmds} lang="bash" />
      <p>
        Zero downtime needs two copies of the app for a moment: start the new one, wait until it’s healthy, move traffic over, then stop the old
        one.
      </p>
      <RolloutPlayer />
      <CodeBlock code={C.rolloutCmds} lang="bash" />
      <Callout type="info">
        For <code>docker rollout</code>, remove the <code>ports:</code> line from the api service, since two containers can’t both bind host port
        8000. Let Caddy (in compose) reach it as <code>api:8000</code> instead. Caddy retries the other healthy container during the swap.
      </Callout>
      <p>
        Wrap that in a script that <strong>checks the live site and rolls back by itself</strong> if the new version isn’t ready. This is the
        single-VPS version of what big platforms call a health-gated rollout:
      </p>
      <CodeBlock code={C.blueGreen} lang="bash" title="deploy.sh <git-sha>" />
      <CompareTable
        columns={['Approach', 'Downtime', 'Effort', 'Good for']}
        highlightCol={0}
        rows={[
          [<><code>compose up -d</code> (recreate)</>, 'A few seconds', '⭐', 'Side projects, internal tools'],
          [<>docker-rollout + health gate <Badge color="green">this chapter</Badge></>, '~0', '⭐⭐', 'One VPS, real users'],
          ['Blue/green: two compose projects, flip the proxy upstream', '0, instant rollback', '⭐⭐⭐', 'When you want to test “green” before switching'],
          [<><a href="https://kamal-deploy.org/">Kamal</a> (kamal-proxy)</>, '0', '⭐⭐', 'Several VPSes, deploys from your laptop or CI'],
          ['Coolify / Dokploy (Hostinger has templates)', '~0', '⭐ (a UI)', 'A self-hosted “Heroku” on your VPS'],
        ]}
      />
      <Callout type="warn" title="Migrations are the hard part of zero downtime">
        For a moment, old and new code run side by side against the <em>same</em> database. So schema changes must be backwards-compatible:
        add a column first, deploy code that uses it, and drop the old column in a <em>later</em> release (“expand, then contract”). Run
        migrations as a separate step before the rollout, never inside the app’s startup in every replica.
      </Callout>

      <Section id="cicd" emoji="🤖">
        CI/CD: deploy on every push with GitHub Actions
      </Section>
      <p>
        Doing the update by hand gets old fast, and hand-done deploys are where typos happen.{' '}
        <Term tip="Continuous Integration / Continuous Delivery: every push automatically gets tested, built and (if green) deployed.">CI/CD</Term>{' '}
        makes the robot do it, the same way every time:
      </p>
      <Pipeline
        stages={[
          { icon: '🧪', title: 'Test', desc: 'pytest', color: 'blue', detail: 'Unit tests for tools, prompt templates and parsing.' },
          { icon: '📏', title: 'Offline evals', desc: 'smoke suite ≥ 0.85', color: 'pink', detail: 'A small golden set (20–50 cases) graded automatically. If quality drops, the deploy stops here. See the Evaluation chapter.' },
          { icon: '📦', title: 'Build & push', desc: 'ghcr.io/…:sha-abc', color: 'violet', detail: 'Image tagged with the git SHA, scanned with Trivy, SBOM + provenance attached. Every deploy is traceable and rollback is just an older tag.' },
          { icon: '🚚', title: 'SSH deploy', desc: 'compose pull + up', color: 'orange', detail: 'GitHub logs into the VPS as deploy (key stored as a secret), pulls the new tag and recreates api + worker.' },
          { icon: '✅', title: 'Smoke test', desc: 'curl /health', color: 'green', detail: 'The job fails (and you get an email) if the live site isn’t healthy within ~60 s.' },
        ]}
      />
      <CodeBlock code={C.ghaWorkflow} lang="yaml" title=".github/workflows/deploy.yml" />
      <Callout type="tip" title="Three small supply-chain habits">
        <ul>
          <li>
            <strong>Scan and attest every image.</strong> The build step attaches an SBOM and provenance (<code>sbom: true</code>,{' '}
            <code>provenance: mode=max</code>), and the Trivy step fails the build on fixable HIGH/CRITICAL vulnerabilities.
          </li>
          <li>
            <strong>Pin third-party actions to a commit SHA</strong> (<code>uses: appleboy/ssh-action@&lt;40-char-sha&gt;</code>), not a tag. Tags
            can be moved, and compromised actions have leaked CI secrets before. Renovate/Dependabot keep the SHAs fresh.
          </li>
          <li>
            <strong>Deploy the SHA, not <code>latest</code>.</strong> The server runs <code>sha-…</code> tags, so you always know exactly which
            commit is live, and rollback is “deploy the previous SHA”.
          </li>
        </ul>
      </Callout>
      <p>Secrets to add in GitHub → Settings → Secrets and variables → Actions:</p>
      <ul>
        <li>
          <code>VPS_HOST</code> (the IP) and <code>VPS_SSH_KEY</code>: a <em>separate</em> ed25519 private key made just for CI. Add its public
          half to <code>/home/deploy/.ssh/authorized_keys</code>.
        </li>
        <li>
          <code>GHCR_READ_TOKEN</code>: a fine-grained token with <code>read:packages</code>, so the server can pull private images.
        </li>
        <li>
          <code>ANTHROPIC_API_KEY</code>: only for the eval step in CI. The server has its own key in its own <code>.env</code>.
        </li>
      </ul>
      <Reveal title="Alternative: Hostinger’s own GitHub Action (no SSH keys)">
        <p>
          Hostinger publishes <a href="https://github.com/hostinger/deploy-on-vps">hostinger/deploy-on-vps</a>. It deploys your compose file to a VPS
          that uses the Docker template, through the Hostinger API and Docker Manager. You need an API token (hPanel → Profile → API) and your VM ID
          (the number in <code>srv123456.hstgr.cloud</code>).
        </p>
        <CodeBlock code={C.hostingerAction} lang="yaml" />
      </Reveal>

      <Section id="test-live" emoji="🧪">
        Test the live deployment like you mean it
      </Section>
      <p>
        “It deployed” and “it works” are different claims. Test in four layers, from cheapest to most meaningful:
      </p>
      <Tabs
        tabs={[
          { label: '1 · Smoke tests', content: <CodeBlock code={C.smokeTests} lang="bash" title="smoke.sh" /> },
          {
            label: '2 · Load test',
            content: (
              <>
                <CodeBlock code={C.loadTest} lang="javascript" title="load.js (k6)" />
                <CodeBlock code={C.loadTestQuick} lang="bash" />
              </>
            ),
          },
          {
            label: '3 · Online evals',
            content: (
              <>
                <p>
                  Run (a slice of) the same golden dataset you use offline, but against the <strong>real URL</strong>. This catches problems that
                  only exist in prod: a missing env var that silently disables a tool, a proxy that buffers, a different model version.
                </p>
                <CodeBlock code={C.onlineEval} lang="python" title="evals/live_smoke.py" />
              </>
            ),
          },
          {
            label: '4 · Watch real traffic',
            content: (
              <p>
                Sample real conversations (with consent and PII scrubbing), grade them with an LLM judge, and watch the score, cost per conversation and
                p95 latency on a dashboard. This is online evaluation. <PostLink to="evaluation" /> covers graders and judges, and{' '}
                <PostLink to="observability" /> covers the dashboards.
              </p>
            ),
          },
        ]}
      />
      <ChartCard title="What a load test tells you" subtitle="Illustrative numbers for a KVM 2 running 2 uvicorn workers; latency in seconds for a full streamed answer">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={loadData} barGap={2}>
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="users" {...axisProps} label={{ value: 'concurrent users', position: 'insideBottom', offset: -4, fontSize: 12 }} />
            <YAxis {...axisProps} />
            <Tooltip {...tooltipProps} />
            <Legend {...legendProps} />
            <Bar dataKey="p50" name="p50 latency" fill={SERIES[0]} radius={[4, 4, 0, 0]} />
            <Bar dataKey="p95" name="p95 latency" fill={SERIES[1]} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <p>
        Look for the <strong>knee</strong>, the point where p95 shoots up. For agents it’s usually <em>not</em> your CPU. More often it’s the LLM
        provider’s rate limit (429s), the database connection pool, or too few uvicorn workers for long-held streaming connections. Watch{' '}
        <code>docker stats</code> during the test to tell these apart.
      </p>
      <Callout type="warn">
        Load tests against an agent cost real money: every request calls the LLM. Point the load test at a cheap model, or put a “mock LLM” flag
        in staging, and set a hard budget on the API key first.
      </Callout>

      <Quiz
        question="You add ports: ['5432:5432'] to the db service and run ufw deny 5432. Is Postgres reachable from the internet?"
        options={[
          { text: 'No — ufw blocks it.', why: 'This is the trap! Docker inserts its own iptables rules that are evaluated before ufw’s.' },
          {
            text: 'Yes — Docker’s published ports bypass ufw. Don’t publish it, or bind to 127.0.0.1, and use the Hostinger network firewall too.',
            correct: true,
            why: 'Exactly. Containers on the same compose network reach db:5432 without any published port.',
          },
          { text: 'Only over IPv6.', why: 'Docker’s rules affect IPv4 (and IPv6 if enabled), so it isn’t only IPv6.' },
        ]}
      />
      <Quiz
        question="Your agent’s answers arrive all at once after 40 seconds instead of streaming. The app sends SSE correctly. What’s the most likely culprit?"
        options={[
          { text: 'The LLM provider is slow.', why: 'That would delay the first token, not make every token arrive together.' },
          { text: 'nginx is buffering the upstream response (proxy_buffering on, maybe gzip).', correct: true, why: 'Set proxy_buffering off (and/or X-Accel-Buffering: no), disable gzip for the stream, and raise proxy_read_timeout.' },
          { text: 'Docker containers can’t stream HTTP.', why: 'They can. Containers are just processes.' },
        ]}
      />

      <Section id="static-site" emoji="📄">
        Bonus: host these notes on Hostinger shared hosting
      </Section>
      <p>
        This notes app is a static site. <code>npm run build</code> produces plain HTML, JS and CSS in <code>dist/</code>. That needs no VPS and no
        Docker: any shared web hosting plan can serve it. Two details make it painless. Vite is configured with <code>base: './'</code> (relative
        asset paths, so it works in any folder), and the app uses <strong>hash routing</strong> (<code>/#/post/…</code>), so the server never sees
        deep links and needs no rewrite rules.
      </p>
      <Steps>
        <Step title="Build">
          <CodeBlock code={C.staticBuild} lang="bash" />
        </Step>
        <Step title="Upload to public_html">
          hPanel → <strong>Websites → Dashboard → File Manager</strong> → open <code>public_html</code> (or <code>domains/notes.example.com/public_html</code>)
          → upload <code>notes-site.zip</code> → right-click → <strong>Extract</strong>. Make sure <code>index.html</code> sits directly in{' '}
          <code>public_html</code>, not in a <code>dist/</code> subfolder.
        </Step>
        <Step title="Turn on SSL and add caching">
          Enable the free SSL certificate for the domain in hPanel, then optionally add this <code>.htaccess</code>:
          <CodeBlock code={C.htaccess} lang="text" title="public_html/.htaccess" />
        </Step>
        <Step title="Automate it (optional)">
          Deploy straight from your terminal with rsync over SSH, or use hPanel’s <strong>Git</strong> deployment. Note that Git deployment doesn’t
          run a build step, so you’d deploy a branch that contains the built files.
          <CodeBlock code={C.rsyncStatic} lang="bash" />
        </Step>
      </Steps>

      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>
        Everything in this chapter, as one list to walk through before (and every few months after) you put real users on the box. The
        architecture-level items (queues, durable runs, LLM gateways) live in <PostLink to="production-architecture" />.
      </p>
      <BestPractices
        groups={[
          {
            label: 'Image & supply chain',
            icon: '📦',
            items: [
              { level: 'must', title: 'Multi-stage, slim, non-root image', detail: <>Build tools stay in the builder stage; the runtime runs as an unprivileged <code>USER</code>. A break-in lands as nobody, in a box with nothing useful in it.</> },
              { level: 'do', title: 'Pin base images by digest and let a bot bump them', detail: <>Use <code>FROM python:3.13-slim@sha256:…</code> so builds are reproducible. Renovate/Dependabot open PRs for new digests, so patches go through CI and evals.</> },
              { level: 'do', title: 'Scan every image and attach an SBOM + provenance', detail: <>Trivy (or Docker Scout/Grype) in CI fails on fixable HIGH/CRITICAL CVEs. Rebuild weekly even without code changes to pick up base-image patches.</> },
              { level: 'avoid', title: 'Deploying :latest', detail: <>Tag images with the git SHA and deploy that tag. “Which version is live?” and “roll back” both become one-liners.</> },
            ],
          },
          {
            label: 'Secrets',
            icon: '🔑',
            items: [
              { level: 'must', title: 'No secrets in images, Dockerfiles or git', detail: <>Inject at runtime: a <code>chmod 600</code> <code>.env</code>, Compose secret files, SOPS-encrypted files or a secrets manager. <code>.dockerignore</code> excludes <code>.env*</code>.</> },
              { level: 'must', title: 'A dedicated, spend-capped LLM key per environment', detail: <>Separate dev/staging/prod keys with provider spend limits, so a leak or a runaway loop costs $50, not $5,000. See <PostLink to="optimization" />.</> },
              { level: 'do', title: 'Document and rehearse rotation for every secret', detail: 'LLM key, DB password, CI deploy key, registry token. If rotation is a 5-minute runbook, a leak is a non-event.' },
            ],
          },
          {
            label: 'Host & network',
            icon: '🏰',
            items: [
              { level: 'must', title: 'Key-only SSH, no root login, fail2ban', detail: <>Disable password auth and root login in <code>sshd_config.d</code>. fail2ban bans brute-forcers; Tailscale/WireGuard can take SSH off the internet entirely.</> },
              { level: 'must', title: 'Two firewalls, and respect the Docker/ufw gotcha', detail: 'Hostinger’s network firewall (outside the VM) plus ufw. Published Docker ports bypass ufw, so never publish db/redis, bind app ports to 127.0.0.1, and add DOCKER-USER rules.' },
              { level: 'must', title: 'Automatic security updates with scheduled reboots', detail: <><code>unattended-upgrades</code> with <code>Automatic-Reboot</code> at a quiet hour; restart policies bring the stack back. Upgrade Docker itself deliberately.</> },
              { level: 'do', title: 'Put databases on an internal network', detail: <>A Compose network with <code>internal: true</code> gives Postgres and Redis no route to the internet, and stops a compromised container from reaching them via a URL-fetching tool (SSRF).</> },
            ],
          },
          {
            label: 'Runtime & proxy',
            icon: '⚙️',
            items: [
              { level: 'must', title: 'Memory/CPU/PID limits on every container', detail: 'Otherwise one leaky agent process triggers the OOM killer, which may pick Postgres. Add a small swap file as a cushion.' },
              { level: 'do', title: 'Read-only root filesystem, cap_drop ALL, no-new-privileges', detail: 'Cheap settings in a compose.prod.yaml override that turn a code-execution bug into a much smaller incident.' },
              { level: 'must', title: 'Configure the proxy for streaming', detail: <>nginx: <code>proxy_buffering off</code>, <code>gzip off</code>, long <code>proxy_read_timeout</code>, HTTP/1.1 + Upgrade headers for WebSockets. The app sends <code>: ping</code> heartbeats. See <PostLink to="production-architecture" />.</> },
              { level: 'must', title: 'Authenticate and rate-limit the agent endpoint', detail: <>An open <code>/chat</code> spends your money for strangers. Auth first, then per-IP/per-user <code>limit_req</code> at the proxy, then per-user budgets in the app (<PostLink to="security-and-guardrails" />).</> },
              { level: 'do', title: 'Rotate logs at the daemon level', detail: <>Set <code>"log-driver": "local"</code> with size limits in <code>daemon.json</code>, so every container (even ones you forget) is covered. Ship logs and traces off-box.</> },
            ],
          },
          {
            label: 'Deploys, backups & monitoring',
            icon: '🚦',
            items: [
              { level: 'do', title: 'Health-gated deploys with automatic rollback', detail: <>docker-rollout (or Kamal) plus a <code>/ready</code> smoke test through the real proxy; on failure, redeploy the previous SHA automatically.</> },
              { level: 'do', title: 'Expand-then-contract database migrations', detail: 'Old and new code share the database during a rollout, so make schema changes backwards-compatible and run migrations as their own step.' },
              { level: 'must', title: 'Encrypted, off-site, monitored backups', detail: <>Nightly <code>pg_dump</code> → restic → B2/S3/R2, including secrets and <code>caddy_data</code>. A healthchecks.io ping alerts you when the job silently stops.</> },
              { level: 'must', title: 'Restore drills on a calendar', detail: 'Monthly restore from the off-site copy into a throwaway container; time it (your real RTO). Yearly: rebuild the whole box from git + backups.' },
              { level: 'must', title: 'External uptime + disk/memory alerts', detail: <>Monitor <code>/ready</code> and certificate expiry from <em>another</em> machine; alert on disk &gt; 80% and memory pressure. Pair with traces from <PostLink to="observability" />.</> },
              { level: 'avoid', title: 'Treating a Hostinger snapshot as a backup', detail: 'Only one snapshot exists at a time and it’s kept briefly, on the same provider. It’s an undo button before risky changes, not disaster recovery.' },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'Image = frozen recipe, container = running copy, registry = warehouse, volume = data that survives. Build once, run anywhere.',
          'Production Dockerfile: slim base pinned by digest, multi-stage with uv, deps layer before code, non-root USER, HEALTHCHECK, scanned in CI with an SBOM attached.',
          'compose.yaml runs api + worker + Postgres + Redis with restart policies, healthcheck-gated depends_on and log rotation; a compose.prod.yaml adds read-only filesystems, dropped capabilities, resource limits and an internal network for data.',
          'Secrets are injected at runtime (.env, Compose secret files, SOPS, or a secrets manager), never baked into images or git, and every one has a rotation runbook.',
          'Defence in depth: Hostinger firewall + ufw + DOCKER-USER (Docker-published ports bypass ufw), key-only SSH, fail2ban, unattended-upgrades, and an auth’d, rate-limited /chat.',
          'For SSE/WebSockets every hop matters: no buffering, long idle timeouts, heartbeats, and Upgrade headers for WebSockets.',
          'Docker never restarts “unhealthy” containers by itself. Use /health for liveness, /ready for deploy gates, and an external uptime monitor that alerts you.',
          'Backups are only real if they are off-site, encrypted, monitored and restored on a schedule. Snapshots are an undo button, not a backup.',
          'GitHub Actions: test → evals → build/scan/push a SHA-tagged image → health-gated deploy with automatic rollback → smoke test.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li><a href="https://docs.docker.com/build/building/best-practices/">Docker: Dockerfile best practices</a></li>
        <li><a href="https://docs.astral.sh/uv/guides/integration/docker/">uv: Using uv in Docker</a> (the caching & multi-stage patterns used above)</li>
        <li><a href="https://docs.docker.com/reference/compose-file/">Compose file reference</a> and <a href="https://docs.docker.com/engine/network/packet-filtering-firewalls/">Docker & firewalls (ufw caveat)</a></li>
        <li><a href="https://docs.docker.com/engine/install/ubuntu/">Install Docker Engine on Ubuntu</a></li>
        <li><a href="https://www.hostinger.com/vps-hosting">Hostinger VPS plans</a> · <a href="https://www.hostinger.com/support/12040789-hostinger-docker-manager-for-vps-simplify-your-container-deployments/">Docker Manager</a> · <a href="https://www.hostinger.com/support/8172641-how-to-use-a-managed-vps-firewall-at-hostinger/">VPS firewall</a> · <a href="https://www.hostinger.com/support/1583227-how-to-point-domain-to-your-vps/">Point a domain to your VPS</a></li>
        <li><a href="https://docs.hostinger.com/api-reference/overview">Hostinger API docs</a> · <a href="https://github.com/hostinger/api-mcp-server">Hostinger MCP server</a> · <a href="https://github.com/hostinger/deploy-on-vps">deploy-on-vps GitHub Action</a></li>
        <li><a href="https://caddyserver.com/docs/automatic-https">Caddy: Automatic HTTPS</a> · <a href="https://caddyserver.com/docs/caddyfile/directives/reverse_proxy">reverse_proxy directive</a></li>
        <li><a href="https://nginx.org/en/docs/http/ngx_http_proxy_module.html">nginx proxy module</a> · <a href="https://certbot.eff.org/instructions">Certbot instructions</a></li>
        <li><a href="https://github.com/wowu/docker-rollout">docker-rollout</a> (zero-downtime compose updates)</li>
        <li><a href="https://grafana.com/docs/k6/latest/">k6 docs</a> · <a href="https://github.com/hatoo/oha">oha</a></li>
        <li><a href="https://docs.docker.com/engine/network/port-publishing/">Docker: port publishing & default bind address</a> · <a href="https://docs.docker.com/engine/network/firewall-iptables/">DOCKER-USER chain</a> · <a href="https://github.com/chaifeng/ufw-docker">ufw-docker</a></li>
        <li><a href="https://docs.docker.com/engine/containers/resource_constraints/">Docker: resource constraints</a> · <a href="https://docs.docker.com/compose/how-tos/use-secrets/">Compose secrets</a> · <a href="https://docs.docker.com/engine/logging/drivers/local/">local logging driver</a> · <a href="https://docs.docker.com/engine/daemon/live-restore/">live-restore</a></li>
        <li><a href="https://docs.docker.com/dhi/">Docker Hardened Images</a> · <a href="https://github.com/GoogleContainerTools/distroless">distroless</a> · <a href="https://trivy.dev/">Trivy</a> · <a href="https://docs.docker.com/build/metadata/attestations/">Build attestations (SBOM & provenance)</a></li>
        <li><a href="https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html">OWASP Docker Security Cheat Sheet</a> · <a href="https://www.cisecurity.org/benchmark/docker">CIS Docker Benchmark</a></li>
        <li><a href="https://getsops.io/">SOPS</a> + <a href="https://github.com/FiloSottile/age">age</a> · <a href="https://developer.1password.com/docs/cli/secrets-environment-variables/">1Password CLI: op run</a></li>
        <li><a href="https://restic.readthedocs.io/">restic docs</a> · <a href="https://healthchecks.io/docs/">healthchecks.io docs</a> · <a href="https://www.hostinger.com/support/1583232-how-to-back-up-or-restore-a-vps-server/">Hostinger: back up or restore a VPS</a></li>
        <li><a href="https://github.com/fail2ban/fail2ban">fail2ban</a> · <a href="https://help.ubuntu.com/community/AutomaticSecurityUpdates">Ubuntu: automatic security updates</a> · <a href="https://tailscale.com/kb/1193/tailscale-ssh">Tailscale SSH</a></li>
        <li><a href="https://nginx.org/en/docs/http/websocket.html">nginx: WebSocket proxying</a> · <a href="https://nginx.org/en/docs/http/ngx_http_limit_req_module.html">nginx limit_req</a> · <a href="https://kamal-deploy.org/">Kamal</a></li>
        <li><a href="https://docs.github.com/en/actions/use-cases-and-examples/publishing-packages/publishing-docker-images">GitHub: Publishing Docker images</a></li>
      </ul>

      <p>
        Next up: the same agent on the biggest cloud there is, with managed containers, secrets, autoscaling and no long-lived keys.{' '}
        <PostLink to="deploy-aws" />
      </p>
    </>
  )
}
