import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import {
  Badge,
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
  tooltipProps,
} from '@/kit'
import * as C from './code'
import { AgentCoreScene, CiCdPlayer, RegionPlayer } from './scenes'

const costs = [
  { item: 'Fargate ×2 tasks', usd: 58 },
  { item: 'NAT gateway', usd: 34 },
  { item: 'Load balancer', usd: 22 },
  { item: 'RDS Postgres', usd: 15 },
  { item: 'Public IPv4', usd: 11 },
  { item: 'CloudWatch', usd: 7 },
  { item: 'Secrets + ECR', usd: 2 },
]

export default function Post() {
  return (
    <>
      <Lead>
        AWS can run your agent a dozen different ways, and that’s exactly what makes it confusing. In this chapter we pick the right service for
        the job, build a solid production setup (containers on ECS Fargate behind a load balancer, secrets in Secrets Manager, least-privilege
        roles, logs, alarms and autoscaling), write it as code, and ship it with a GitHub Actions pipeline that has no stored passwords and an
        eval gate before production. Then we try the agent-native route: Amazon Bedrock AgentCore.
      </Lead>
      <p>
        We start from the Docker image built in <PostLink to="deploy-docker-hostinger" />. If you skipped that chapter, read its Docker sections
        first. Everything here assumes “my agent is a container that listens on port 8000 and has a <code>/health</code> endpoint.”
      </p>

      <Section id="aws-in-5" emoji="🗺️">
        AWS in five minutes (the parts you need)
      </Section>
      <Callout type="analogy" title="AWS is a city 🏙️">
        <p>
          A <strong>Region</strong> (e.g. <code>us-east-1</code>) is a city. <strong>Availability Zones</strong> are separate neighbourhoods in that
          city, each with its own power and network. If one floods, the others keep running. Your <strong>VPC</strong> is a gated business campus you
          rent in that city. <strong>Subnets</strong> are buildings on the campus: a <em>public</em> one with a front door to the street (the
          load balancer lives here) and <em>private</em> ones with no street door at all (your containers and database live here).
        </p>
        <p>
          <strong>Security groups</strong> are the badge readers on each door. <strong>IAM</strong> decides what each worker is allowed to do once
          inside.
        </p>
      </Callout>
      <CardGrid cols={3}>
        <InfoCard icon="🏘️" title="VPC & subnets" color="blue">
          Your private network. Public subnets have a route to the internet. Private subnets don’t: they reach out only through a{' '}
          <Term tip="Network Address Translation gateway: lets resources in private subnets make outbound connections (e.g. to an LLM API) while staying unreachable from the internet.">NAT gateway</Term>.
        </InfoCard>
        <InfoCard icon="⚖️" title="ALB" color="green">
          Application Load Balancer. It takes HTTPS from users and spreads it across healthy containers. TLS certificates come free from ACM.
        </InfoCard>
        <InfoCard icon="📦" title="ECR" color="orange">
          Elastic Container Registry: AWS’s private Docker Hub. Fargate pulls your image from here.
        </InfoCard>
        <InfoCard icon="🚢" title="ECS + Fargate" color="accent">
          ECS runs containers. Fargate means “and AWS manages the servers”: you ask for “1 vCPU, 2 GB” and pay per second.
        </InfoCard>
        <InfoCard icon="🔑" title="Secrets Manager" color="red">
          Encrypted storage for API keys and passwords, with rotation and audit logs. ECS injects them as environment variables.
        </InfoCard>
        <InfoCard icon="📈" title="CloudWatch" color="pink">
          Logs, metrics, dashboards and alarms. It’s where you look when something breaks at 3 a.m.
        </InfoCard>
      </CardGrid>
      <Callout type="eli5">
        Renting a VPS is renting one flat and doing all the chores yourself. AWS is a huge hotel. You order exactly the services you want (room,
        cleaning, security guard, mailbox), and each one has its own little bill.
      </Callout>

      <Section id="which-service" emoji="🧭">
        Which AWS service should run my agent?
      </Section>
      <p>
        Agents are unusual web apps. A single request can take <strong>minutes</strong>, they <strong>stream</strong>, they hold{' '}
        <strong>conversation state</strong>, and they spend most of their time <em>waiting</em> on the LLM. That rules some options in and others out:
      </p>
      <Figure wide bare>
        <CompareTable
          columns={['Service', 'What it is', 'Agent fit', 'Use it when…']}
          highlightCol={0}
          rows={[
            [<strong>EC2</strong>, 'A VM you manage (like a VPS)', <Badge color="blue">ok</Badge>, 'You want a VPS-style box with docker compose, or need GPUs for self-hosted models.'],
            [<strong>ECS on Fargate ⭐</strong>, 'Serverless containers + ALB', <Badge color="green">great</Badge>, 'Default choice for a containerised agent API + workers. No servers, long requests OK, autoscaling.'],
            [<strong>ECS Express Mode</strong>, 'One command → Fargate service + ALB + scaling', <Badge color="green">great</Badge>, 'You want the Fargate setup with almost no config. AWS’s suggested replacement for App Runner.'],
            [<strong>Lambda</strong>, 'Functions billed per ms', <Badge color="orange">careful</Badge>, 'Short tools, webhooks, glue. Hard 15-minute limit; Python streaming needs the Lambda Web Adapter.'],
            [<strong>App Runner</strong>, 'Simple container PaaS', <Badge color="red">closed</Badge>, 'Closed to new customers since 2026 (existing users keep it, no new features). Don’t start here.'],
            [<strong>EKS</strong>, 'Managed Kubernetes', <Badge color="blue">overkill?</Badge>, 'You already run Kubernetes, or have many teams and services. Expect a platform-team amount of work.'],
            [<strong>Bedrock AgentCore Runtime</strong>, 'Serverless runtime built for agents', <Badge color="green">great</Badge>, 'You want per-session isolation, 8-hour sessions, and managed memory, tools gateway, identity and evals out of the box.'],
          ]}
          caption="Decision table. Most teams land on ECS Fargate (full control, any framework) or AgentCore (agent-specific managed features)."
        />
      </Figure>
      <Callout type="info" title="Where the model comes from is a separate choice">
        You can call Anthropic/OpenAI APIs directly from any of these (an API key in Secrets Manager). You can also use{' '}
        <strong>Amazon Bedrock</strong>, which serves Claude and other models inside AWS. Then auth is IAM (no API key to leak), the bill is your AWS
        bill, and traffic can stay on AWS’s network. Same agent code, different client.
      </Callout>
      <CodeBlock code={C.bedrockCall} lang="python" title="bedrock_client.py" caption="Bedrock model IDs change with each release and region. Copy the exact ID or inference-profile ID from the Bedrock console." />

      <Section id="architecture" emoji="🏗️">
        The recommended setup: ECS Fargate behind an ALB
      </Section>
      <p>
        Here’s the target architecture. Step through it: every arrow is something you’ll configure in the next section.
      </p>
      <RegionPlayer />
      <StatRow
        stats={[
          { value: '2 AZs', label: 'for high availability', hint: 'a task in each' },
          { value: '0', label: 'public IPs on tasks', hint: 'only the ALB is public' },
          { value: '0', label: 'API keys in code/images', hint: 'Secrets Manager + IAM' },
          { value: '300 s', label: 'ALB idle timeout', hint: 'default 60 s kills streams' },
        ]}
      />

      <Section id="step-by-step" emoji="🪜">
        Step by step
      </Section>
      <Steps>
        <Step title="Push the image to ECR">
          <CodeBlock code={C.ecrPush} lang="bash" />
          <Callout type="tip">
            Fargate on <strong>ARM64 (Graviton)</strong> costs roughly 20% less than x86 for the same vCPU and memory. Pure-Python agents almost
            always just work on ARM. Build with <code>--platform linux/arm64</code> and set <code>runtimePlatform</code> to ARM64.
          </Callout>
        </Step>
        <Step title="Put secrets in Secrets Manager">
          <CodeBlock code={C.createSecret} lang="bash" />
          <p>
            ECS reads the secret when a task <em>starts</em> and sets it as an env var. If you rotate the key, force a new deployment so the
            tasks pick it up.
          </p>
        </Step>
        <Step title="Create two IAM roles (least privilege)">
          <p>Beginners mix these two up all the time:</p>
          <CompareTable
            columns={['', 'Task execution role', 'Task role']}
            rows={[
              ['Who uses it?', 'The ECS agent, before your code runs', 'Your code, while it runs'],
              ['Typical permissions', 'Pull from ECR, write logs, read *these* secrets', 'Call Bedrock, read one S3 bucket, send to one SQS queue'],
              ['Agent-specific risk', 'Low', <strong>High: this is what a prompt-injected agent could abuse</strong>],
            ]}
          />
          <CodeTabs
            tabs={[
              { label: 'execution-role policy', lang: 'json', code: C.execPolicy },
              { label: 'task-role policy', lang: 'json', code: C.taskPolicy },
            ]}
          />
          <Callout type="danger" title="Never give the task role AdministratorAccess">
            An agent reads untrusted text (web pages, emails, tickets). If that text injects instructions, the agent acts with <em>its role’s</em>{' '}
            permissions. Scope every action to specific resources. See <PostLink to="security-and-guardrails" /> on the “lethal trifecta”.
          </Callout>
        </Step>
        <Step title="Write the task definition">
          <p>
            A <Term tip="A JSON blueprint for running containers on ECS: which image, how much CPU/RAM, env vars, secrets, ports, logging and health checks.">task definition</Term>{' '}
            is the ECS version of a compose service:
          </p>
          <CodeBlock code={C.taskDef} lang="json" title="deploy/taskdef.prod.json" highlight={[7, 8, 9, 20, 21, 22, 23, 26, 27, 28]} />
          <Callout type="warn">
            ECS ignores the Dockerfile’s <code>HEALTHCHECK</code>, so define <code>healthCheck</code> in the task definition. Also set{' '}
            <code>stopTimeout</code> (max 120 s on Fargate) so in-flight agent streams can finish when a task is replaced.
          </Callout>
        </Step>
        <Step title="Create the service behind an ALB">
          <p>
            The service keeps <em>N</em> copies of the task running and registers them in an ALB <strong>target group</strong>. Three settings
            matter specifically for agents:
          </p>
          <ul>
            <li>
              <strong>ALB idle timeout → 300 s or more</strong> (default 60 s, max 4000 s). Otherwise long silent “thinking” gaps cut the stream.
              Also send SSE heartbeats.
            </li>
            <li>
              <strong>Target group health check → <code>/health</code></strong>, every 15 s.
            </li>
            <li>
              <strong>Deregistration delay ≈ 60 s</strong>, so a task being replaced stops receiving new requests but can finish current ones.
            </li>
          </ul>
          <p>Doing this by clicking is painful, so we’ll do it as code in a moment.</p>
        </Step>
        <Step title="Logs, metrics and alarms in CloudWatch">
          <p>
            The <code>awslogs</code> driver ships stdout to CloudWatch Logs. Turn on <strong>Container Insights</strong> for CPU and memory per task.
            Then add at least these alarms:
          </p>
          <ul>
            <li>ALB target 5xx count &gt; 5/min for 3 minutes</li>
            <li>p95 target response time above your SLO (for streaming, measure time-to-first-token in the app instead)</li>
            <li>Healthy task count &lt; desired</li>
            <li>A custom metric: <strong>online eval score</strong> or thumbs-down rate (see <PostLink to="evaluation" />)</li>
            <li>A custom metric: LLM <strong>spend per hour</strong>. Agents can burn money silently.</li>
          </ul>
        </Step>
        <Step title="Autoscaling">
          <p>
            Agents are mostly waiting on I/O, so CPU often stays low even when the service is overloaded. Scale on{' '}
            <strong>requests per target</strong> (or a custom “active streams” metric) as well as CPU. Keep at least 2 tasks so one AZ can fail.
          </p>
        </Step>
      </Steps>

      <Section id="iac" emoji="🧱">
        Infrastructure as code (AWS CDK)
      </Section>
      <p>
        <Term tip="Infrastructure as Code: describing servers, networks and permissions in files you version in git, instead of clicking in a console. Reviewable, repeatable, deletable.">IaC</Term>{' '}
        turns the 40 console clicks above into one reviewed file. The{' '}
        <a href="https://docs.aws.amazon.com/cdk/v2/guide/home.html">AWS CDK</a> lets you write it in Python, and its{' '}
        <code>ApplicationLoadBalancedFargateService</code> pattern creates the ALB, target group, security groups, service and log group in one go:
      </p>
      <CodeBlock code={C.cdk} lang="python" title="infra/app.py" />
      <Reveal title="Prefer Terraform? Same ideas, different syntax">
        <p>
          The equivalent Terraform uses the <code>terraform-aws-modules/vpc</code> and <code>terraform-aws-modules/ecs</code> modules plus{' '}
          <code>aws_lb</code>, <code>aws_lb_target_group</code> (set <code>deregistration_delay</code> and <code>health_check.path</code>),{' '}
          <code>aws_ecs_task_definition</code> (the JSON above) and <code>aws_appautoscaling_policy</code>. Pick whichever your team already knows.
          The important part is that infrastructure lives in git.
        </p>
      </Reveal>
      <Callout type="pro">
        Make <strong>staging and prod identical stacks</strong> with different parameters (<code>AgentStack(app, "Staging", …)</code>). Most “works
        in staging, breaks in prod” bugs are configuration differences.
      </Callout>

      <Section id="cicd" emoji="🔁">
        CI/CD with GitHub Actions and OIDC (no long-lived keys)
      </Section>
      <p>
        The old way: create an IAM user, generate an access key, paste it into GitHub secrets, and hope it never leaks. The modern way is{' '}
        <Term tip="OpenID Connect: GitHub signs a short-lived token describing the workflow run (repo, branch, environment). AWS verifies it and issues temporary credentials. Nothing long-lived is stored anywhere.">OIDC</Term>.
        GitHub vouches for the workflow, and AWS hands out credentials that expire in about an hour, scoped by repo, branch or environment.
      </p>
      <CiCdPlayer />
      <Tabs
        tabs={[
          { label: '1 · OIDC provider', content: <CodeBlock code={C.oidcProvider} lang="bash" /> },
          {
            label: '2 · Role trust policy',
            content: (
              <>
                <CodeBlock code={C.trustPolicy} lang="json" title="gha-deploy-prod trust policy" highlight={[12, 13]} />
                <p>
                  The <code>sub</code> condition is the security boundary. This role can <em>only</em> be assumed by jobs in{' '}
                  <code>you/support-agent</code> running in the <code>production</code> environment. Never use a bare <code>repo:*</code> wildcard.
                </p>
              </>
            ),
          },
          { label: '3 · Workflow', content: <CodeBlock code={C.workflow} lang="yaml" title=".github/workflows/ship.yml" /> },
          {
            label: '4 · Canary in prod',
            content: (
              <>
                <p>
                  Since 2025, ECS has built-in <strong>blue/green</strong>, <strong>linear</strong> and <strong>canary</strong> deployment strategies
                  (no CodeDeploy needed), with bake times, lifecycle hooks and alarm-based rollback:
                </p>
                <CodeBlock code={C.canary} lang="bash" />
              </>
            ),
          },
        ]}
      />
      <Pipeline
        stages={[
          { icon: '🧪', title: 'Test', desc: 'unit + offline evals', color: 'blue', detail: 'Fails fast and cheap. The offline eval suite is your regression gate (Evaluation chapter).' },
          { icon: '📦', title: 'Build', desc: 'arm64 → ECR', color: 'orange', detail: 'Immutable SHA tag. Scan on push flags known CVEs in base images.' },
          { icon: '🧫', title: 'Staging', desc: 'deploy + wait stable', color: 'aqua', detail: 'Same stack as prod, smaller. Uses its own secrets and its own LLM key with a low budget.' },
          { icon: '📏', title: 'Live evals', desc: 'smoke + regression', color: 'pink', detail: 'The eval suite runs against the deployed URL, which catches config and infra bugs offline evals can’t.' },
          { icon: '🙋', title: 'Approve', desc: 'GitHub environment', color: 'yellow', detail: 'Required reviewers on the production environment. Optional, but nice for agents that touch money or customers.' },
          { icon: '🐤', title: 'Canary', desc: '10% → bake → 100%', color: 'green', detail: 'Alarms on 5xx, latency and online eval score trigger automatic rollback.' },
        ]}
        caption="test → offline evals → build → push → staging → smoke + evals → approve → canary prod"
      />

      <Section id="cost" emoji="💸">
        What does it cost? (illustrative)
      </Section>
      <p>
        Here’s a rough monthly bill in <code>us-east-1</code> for the setup above: 2 always-on ARM tasks (1 vCPU / 2 GB each), one ALB, one NAT
        gateway, a <code>db.t4g.micro</code> Postgres and modest logs. It uses list prices from the{' '}
        <a href="https://aws.amazon.com/fargate/pricing/">Fargate</a>, <a href="https://aws.amazon.com/elasticloadbalancing/pricing/">ELB</a>,{' '}
        <a href="https://aws.amazon.com/vpc/pricing/">VPC</a>, <a href="https://aws.amazon.com/rds/postgresql/pricing/">RDS</a>,{' '}
        <a href="https://aws.amazon.com/cloudwatch/pricing/">CloudWatch</a> and{' '}
        <a href="https://aws.amazon.com/secrets-manager/pricing/">Secrets Manager</a> pricing pages, roughly as of late 2026.
      </p>
      <ChartCard title="Illustrative monthly AWS bill, before LLM tokens" subtitle="USD/month · ≈ $150 total · illustrative, not a quote; check the AWS Pricing Calculator">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={costs} layout="vertical" margin={{ left: 30 }}>
            <CartesianGrid {...gridProps} horizontal={false} vertical />
            <XAxis type="number" {...axisProps} tickFormatter={(v: number) => '$' + v} />
            <YAxis type="category" dataKey="item" {...axisProps} width={120} />
            <Tooltip {...tooltipProps} />
            <Bar dataKey="usd" name="USD / month" fill={SERIES[0]} radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>
      <ul>
        <li>
          <strong>Fargate ARM</strong> ≈ $0.032/vCPU-hour + $0.0036/GB-hour → 2 tasks × 730 h ≈ <strong>$58</strong>.
        </li>
        <li>
          <strong>NAT gateway</strong> ≈ $0.045/hour + $0.045/GB processed → <strong>~$34</strong>. This surprises everyone. Add VPC endpoints
          (ECR, Secrets Manager, CloudWatch, Bedrock) to keep that traffic off the NAT.
        </li>
        <li>
          <strong>ALB</strong> ≈ $0.0225/hour + LCUs → <strong>~$22</strong>. <strong>Public IPv4</strong> addresses are $0.005/hour each.
        </li>
        <li>
          Compare: the same stack on a Hostinger KVM 2 costs about $9–15/month. You pay AWS for redundancy, managed pieces and scale.
        </li>
      </ul>
      <Callout type="warn" title="The infrastructure is not the big bill">
        For a busy agent, LLM tokens usually cost <strong>far more</strong> than all of the above. 10,000 conversations × 30k tokens each is 300M
        tokens a month. Prompt caching, model routing and context trimming (<PostLink to="optimization" />) save more than any infra tweak. Set{' '}
        <strong>AWS Budgets</strong> alerts on day one.
      </Callout>

      <Section id="lambda" emoji="⚡">
        What about Lambda?
      </Section>
      <p>
        Lambda is wonderful for <em>short</em> things: a tool your agent calls, a Slack webhook that enqueues work, a nightly eval job. For the main
        agent API, three limits bite:
      </p>
      <CardGrid cols={3}>
        <InfoCard icon="⏱️" title="15-minute ceiling" color="orange">
          A function can run at most 900 seconds. Deep-research agents can blow past that. Hand long work to Step Functions, ECS tasks or AgentCore.
        </InfoCard>
        <InfoCard icon="🌊" title="Streaming" color="blue">
          Response streaming works through function URLs (<code>RESPONSE_STREAM</code>), up to 200 MB. It’s native only on Node.js. For Python, use
          the <a href="https://github.com/aws/aws-lambda-web-adapter">Lambda Web Adapter</a>.
        </InfoCard>
        <InfoCard icon="🧊" title="Cold starts & state" color="aqua">
          Each invocation may land on a fresh sandbox, so keep state in a database and expect a few hundred ms on cold start.
        </InfoCard>
      </CardGrid>
      <CodeBlock code={C.lambdaDocker} lang="docker" title="Dockerfile.lambda" caption="Same FastAPI app, unchanged. The adapter translates Lambda events into HTTP requests and streams the response back." />

      <Quiz
        question="Your GitHub Actions workflow fails with “Not authorized to perform sts:AssumeRoleWithWebIdentity”. What’s the most likely cause?"
        options={[
          { text: 'You forgot to paste AWS_ACCESS_KEY_ID into GitHub secrets.', why: 'With OIDC you deliberately have no access keys.' },
          {
            text: 'The workflow lacks permissions: id-token: write, or the trust policy’s sub condition doesn’t match this repo/branch/environment.',
            correct: true,
            why: 'Yes. Check the job runs in the environment named in the sub claim, and that the aud is sts.amazonaws.com.',
          },
          { text: 'ECR is in a different region.', why: 'That would fail later, at docker push, not at assume-role.' },
        ]}
      />

      <Section id="agentcore" emoji="🧬">
        The agent-native route: Amazon Bedrock AgentCore
      </Section>
      <p>
        ECS doesn’t know your container is an agent. <a href="https://aws.amazon.com/bedrock/agentcore/">Amazon Bedrock AgentCore</a> (GA since
        October 2025) does. It’s a set of managed building blocks made for agents, and it works with <em>any</em> framework (LangGraph, Strands,
        OpenAI Agents SDK, your own loop) and any model.
      </p>
      <Figure caption="AgentCore’s building blocks. Runtime is the hosting part; you can use any of the others on their own, even with an agent running on ECS." wide>
        <AgentCoreScene />
      </Figure>
      <CardGrid cols={2}>
        <InfoCard icon="🏃" title="Runtime" color="accent">
          Serverless hosting. Each session runs in its <strong>own microVM</strong> (strong isolation between users), sessions can last up to{' '}
          <strong>8 hours</strong>, and idle sessions end after ~15 minutes. Billed per second of actual CPU/memory use, and CPU isn’t billed while
          the agent waits on I/O such as LLM calls.
        </InfoCard>
        <InfoCard icon="🧠" title="Memory" color="aqua">
          Managed short-term (conversation events) and long-term memory (extracted facts, preferences, summaries). It’s the{' '}
          <PostLink to="memory-and-rag">memory chapter</PostLink> as a service.
        </InfoCard>
        <InfoCard icon="🚪" title="Gateway" color="green">
          Turns existing APIs, Lambda functions and OpenAPI specs into <PostLink to="tools-and-mcp">MCP tools</PostLink> your agent can discover
          and call.
        </InfoCard>
        <InfoCard icon="🪪" title="Identity" color="yellow">
          Agent identities and OAuth token vaulting, so an agent can act “on behalf of” a user in Slack, GitHub or Google without you storing tokens.
        </InfoCard>
        <InfoCard icon="🔭" title="Observability" color="pink">
          OpenTelemetry traces of every step, viewable in CloudWatch (see <PostLink to="observability" />).
        </InfoCard>
        <InfoCard icon="🧰" title="…and more" color="blue">
          Code Interpreter and Browser sandboxes, <strong>Policy</strong> (rules on tool calls), <strong>Evaluations</strong> (online LLM-judge
          evals), plus newer pieces like a managed harness. It evolves fast, so check the docs.
        </InfoCard>
      </CardGrid>
      <h3>Deploying our agent to AgentCore Runtime</h3>
      <p>
        The container contract is tiny: listen on port <strong>8080</strong>, accept <code>POST /invocations</code>, answer <code>GET /ping</code>.
        The <code>bedrock-agentcore</code> Python SDK does that for you:
      </p>
      <CodeBlock code={C.agentcoreApp} lang="python" title="agent_app.py" />
      <CodeTabs
        tabs={[
          { label: 'AgentCore CLI (current)', lang: 'bash', code: C.agentcoreCliNew },
          { label: 'starter toolkit (older)', lang: 'bash', code: C.agentcoreCliOld },
          { label: 'invoke from code', lang: 'python', code: C.agentcoreInvoke },
        ]}
      />
      <CompareTable
        columns={['', 'ECS Fargate + ALB', 'AgentCore Runtime']}
        rows={[
          ['You manage', 'VPC, ALB, scaling, task defs', 'Basically just your code'],
          ['Isolation', 'Many users share a task', 'One microVM per session'],
          ['Long sessions', 'As long as you like', 'Up to 8 h per session'],
          ['Billing', 'Per task-second, even when idle', 'Per active CPU/GB-second'],
          ['Memory, tool gateway, identity, evals', 'Build or buy yourself', 'Built in (optional)'],
          ['Portability', 'Any container platform', 'AWS-specific APIs around a portable container'],
        ]}
        caption="A common hybrid: the web API on ECS (or even a VPS) calls an agent hosted on AgentCore Runtime."
      />
      <Callout type="warn">
        AgentCore moved quickly through 2025–2026: new CLIs, new components, renamed commands. Treat the commands above as the shape of the
        workflow, and check the <a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/">developer guide</a> for the exact current
        syntax before you run them.
      </Callout>

      <Quiz
        question="Your agent on ECS Fargate streams fine for short answers, but long research answers die at exactly 60 seconds with a 504. Fix?"
        options={[
          { text: 'Increase the task’s CPU.', why: 'CPU isn’t the bottleneck. The connection is being cut by a timer.' },
          { text: 'Raise the ALB idle timeout (e.g. 300–900 s) and send periodic SSE heartbeat comments.', correct: true, why: 'The ALB default idle timeout is 60 s; it closes connections that send no bytes for that long.' },
          { text: 'Switch to Lambda.', why: 'That adds a 15-minute ceiling and doesn’t fix idle timeouts.' },
        ]}
      />

      <KeyTakeaways
        items={[
          'For a containerised agent, ECS on Fargate behind an ALB is the sensible default. AgentCore Runtime is the agent-native alternative. App Runner is closed to new customers.',
          'VPC basics: only the ALB is public; tasks and the database live in private subnets; security groups allow ALB → tasks → DB and nothing else.',
          'Secrets live in Secrets Manager and are injected at task start. Two roles: the execution role (pull image, read secrets) and the task role (what your agent code may do, so keep it tiny).',
          'Agent-specific settings: ALB idle timeout ≥ 300 s, SSE heartbeats, /health checks, deregistration delay, stopTimeout, and autoscaling on requests, not just CPU.',
          'Write it as code (CDK/Terraform), and make staging identical to prod.',
          'CI/CD with OIDC: no stored AWS keys. test → offline evals → build → ECR → staging → live evals → approve → canary with alarm rollback.',
          'Infra for a small agent is ~$150/month on AWS (illustrative) vs ~$10–15 on a VPS. LLM tokens are usually the bigger bill.',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li><a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html">Amazon ECS on AWS Fargate</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/deployment-type-blue-green.html">ECS blue/green deployments</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/deployment-type-linear.html">linear & canary</a></li>
        <li><a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html">Passing Secrets Manager secrets to ECS</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_execution_IAM_role.html">Task execution role</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task-iam-roles.html">Task role</a></li>
        <li><a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html">ALB attributes (idle timeout)</a></li>
        <li><a href="https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/configuring-openid-connect-in-amazon-web-services">GitHub: Configuring OIDC in AWS</a> · <a href="https://github.com/aws-actions/configure-aws-credentials">aws-actions/configure-aws-credentials</a> · <a href="https://github.com/aws-actions/amazon-ecs-deploy-task-definition">amazon-ecs-deploy-task-definition</a></li>
        <li><a href="https://docs.aws.amazon.com/cdk/api/v2/python/aws_cdk.aws_ecs_patterns/ApplicationLoadBalancedFargateService.html">CDK: ApplicationLoadBalancedFargateService</a></li>
        <li><a href="https://docs.aws.amazon.com/lambda/latest/dg/configuration-response-streaming.html">Lambda response streaming</a> · <a href="https://github.com/aws/aws-lambda-web-adapter">Lambda Web Adapter</a></li>
        <li><a href="https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html">App Runner availability change</a></li>
        <li><a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/">Bedrock AgentCore developer guide</a> · <a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-http-protocol-contract.html">Runtime HTTP contract</a> · <a href="https://github.com/aws/agentcore-cli">AgentCore CLI</a> · <a href="https://aws.amazon.com/bedrock/agentcore/pricing/">AgentCore pricing</a></li>
        <li><a href="https://aws.amazon.com/fargate/pricing/">Fargate pricing</a> · <a href="https://aws.amazon.com/vpc/pricing/">VPC/NAT pricing</a> · <a href="https://calculator.aws/">AWS Pricing Calculator</a></li>
      </ul>

      <p>
        Next up: we put every chapter together into one project, from idea to production, plus a roadmap for what to learn next.{' '}
        <PostLink to="capstone-roadmap" />
      </p>
    </>
  )
}
