import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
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
  tooltipProps,
} from '@/kit'
import * as C from './code'
import { AgentCoreScene, CiCdPlayer, PrivateNetworkScene, RegionPlayer, WorkerPlayer } from './scenes'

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

      <Section id="private-network" emoji="🔒">
        Private networking: VPC endpoints and egress control
      </Section>
      <p>
        Your tasks sit in private subnets, so every call they make to <em>anything</em> (Bedrock, Secrets Manager, ECR, CloudWatch, the
        Anthropic API) has to leave somehow. By default that “somehow” is the NAT gateway, which means the internet path and a per-GB fee. Two
        tools fix this:
      </p>
      <ul>
        <li>
          <Term tip="A VPC endpoint gives resources in your VPC a private path to an AWS service. Gateway endpoints (S3, DynamoDB) are free route-table entries. Interface endpoints (PrivateLink) are private network interfaces in your subnets, billed per hour and per GB.">VPC endpoints</Term>{' '}
          give your subnets a private door straight into AWS services. With private DNS turned on, the SDK keeps using the normal hostname
          and the traffic simply never leaves AWS. For Bedrock this is{' '}
          <Term tip="AWS PrivateLink: the technology behind interface VPC endpoints. A service appears as a private IP address inside your own subnets.">PrivateLink</Term>, and it’s the answer to the compliance question “do our prompts cross the public internet?”
        </li>
        <li>
          <strong>An egress allowlist</strong> for whatever still has to leave (the Anthropic API, a SaaS tool). An agent that reads untrusted
          text can be tricked into sending data to <code>evil.example</code>. If the network only lets it reach <code>api.anthropic.com</code>{' '}
          and your two SaaS tools, that whole class of exfiltration fails at the network layer instead of in the prompt.
        </li>
      </ul>
      <Figure caption="Inside the private subnets: AWS services are reached privately through endpoints; only allowlisted third-party APIs leave through the NAT. Fewer paths out = fewer ways to leak data." wide>
        <PrivateNetworkScene />
      </Figure>
      <CodeBlock code={C.vpcEndpoints} lang="python" title="infra/network.py" />
      <CompareTable
        columns={['Path out of a private subnet', 'Cost shape (us-east-1, illustrative)', 'Use it for']}
        rows={[
          ['S3 gateway endpoint', <Badge color="green">free</Badge>, 'Always add it. ECR image layers and your S3 buckets then skip the NAT.'],
          ['Interface endpoint (PrivateLink)', '≈ $0.01/h per AZ (~$7/month) + $0.01/GB', 'Bedrock, Secrets Manager, ECR, Logs, STS, SQS: when compliance needs “private only”, or traffic is high.'],
          ['NAT gateway', '≈ $0.045/h + $0.045/GB processed', 'Third-party APIs (Anthropic, OpenAI, Slack). One per AZ for HA in prod.'],
          ['Route 53 Resolver DNS Firewall', 'Per million DNS queries + per domain list', 'A cheap domain allowlist: tasks can only resolve the hosts you approve.'],
          ['AWS Network Firewall', 'Hundreds of $/month per AZ (illustrative)', 'Strict egress filtering by SNI/domain with logs. Regulated environments.'],
        ]}
        caption="Endpoints are not automatically cheaper: six interface endpoints in two AZs is ~$90/month before data. Add them for security first, cost second."
      />
      <Callout type="warn" title="Do the endpoint arithmetic">
        <p>
          A single interface endpoint in two AZs costs about $15/month and saves $0.035 per GB versus the NAT, so it pays for itself only above
          roughly 400 GB/month of traffic to that service. LLM traffic is text and usually small. Add the free S3 endpoint always, add the Bedrock
          endpoint when “no public internet” is a requirement, and add the rest when your bill or your auditor asks.
        </p>
      </Callout>

      <Section id="workers" emoji="📬">
        Long agent runs: SQS workers that scale on backlog
      </Section>
      <p>
        The ALB setup above is great for chat turns that stream for a few minutes. But a “research this company and write a report” run can
        take 20 minutes, and you don’t want that tied to an HTTP connection or killed by a deploy. As <PostLink to="production-architecture" />{' '}
        explains, long runs become <strong>jobs</strong>. On AWS that means an <strong>SQS queue</strong> plus a separate <strong>worker
        service</strong> on ECS.
      </p>
      <WorkerPlayer />
      <p>Five settings make the difference between a toy queue and a production one:</p>
      <CompareTable
        columns={['Setting', 'What to do', 'Why (agent-specific)']}
        rows={[
          [<strong>Visibility timeout</strong>, 'Longer than the gap between heartbeats; extend it with ChangeMessageVisibility after every step', 'Otherwise SQS hands the same run to a second worker mid-flight → duplicate tool calls and double token spend.'],
          [<strong>Dead-letter queue</strong>, <><code>maxReceiveCount</code> ≈ 3, alarm on DLQ depth &gt; 0</>, 'A run that crashes the worker would otherwise retry forever, burning money each time.'],
          [<strong>Scale on backlog</strong>, <>Scale on <code>ApproximateNumberOfMessagesVisible</code> (or backlog ÷ running tasks)</>, 'Agent workers sit at ~5% CPU while waiting on the model. CPU scaling never notices the queue piling up.'],
          [<strong>Task scale-in protection</strong>, <>Worker calls <code>$ECS_AGENT_URI/task-protection/v1/state</code> when it starts a run (max 48 h)</>, 'Scale-in and deployments skip protected tasks, so a 20-minute run isn’t killed halfway. Clear it when done.'],
          [<strong>Fargate Spot</strong>, 'Mix of FARGATE (base) + FARGATE_SPOT (weight) capacity providers', 'Spot is much cheaper but gives a ~2-minute SIGTERM warning. Fine if runs checkpoint and are idempotent.'],
        ]}
      />
      <CodeTabs
        tabs={[
          { label: 'infra/workers.py (CDK)', lang: 'python', code: C.workerCdk },
          { label: 'app/worker.py', lang: 'python', code: C.workerLoop },
        ]}
      />
      <Callout type="pro" title="When a queue isn’t enough">
        If runs pause for human approval for hours, or have many side-effecting steps, a plain queue + checkpoints gets fiddly. Step up to a
        durable engine: <a href="https://aws.amazon.com/step-functions/">AWS Step Functions</a> (managed, with{' '}
        <code>waitForTaskToken</code> for human approvals), Temporal Cloud, or DBOS on your RDS. See the durable-execution section of{' '}
        <PostLink to="production-architecture" />.
      </Callout>

      <Section id="data-ha" emoji="🗄️">
        Data that survives: Multi-AZ, backups and RDS Proxy
      </Section>
      <p>
        Conversation history, long-term memory and run checkpoints are the one part of an agent you can’t recreate by redeploying. The{' '}
        <code>db.t4g.micro</code> in the CDK stack above is fine for staging. For production, change four things:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="🪞" title="Multi-AZ" color="blue">
          A synchronous standby in a second AZ. If the primary’s AZ fails, RDS fails over automatically, usually within a minute or two.
          Roughly doubles the instance cost.
        </InfoCard>
        <InfoCard icon="⏪" title="Point-in-time restore" color="green">
          Automated backups (1–35 days) let you restore to any second in the window. A test restore every quarter is the only proof it works.
        </InfoCard>
        <InfoCard icon="🏊" title="RDS Proxy" color="aqua">
          Pools connections from many tasks (and Lambda), and keeps them open during failover. Tasks can log in with IAM instead of a password.
        </InfoCard>
        <InfoCard icon="🔁" title="Rotation" color="red">
          Secrets Manager rotates the DB password on a schedule. Tasks read the secret at start, so new tasks pick up the new one.
        </InfoCard>
      </CardGrid>
      <CodeBlock code={C.rdsProd} lang="python" title="infra/data.py" />
      <Callout type="tip" title="Vectors can live here too">
        RDS and Aurora PostgreSQL support <code>pgvector</code>, so retrieval and memory can share the same Multi-AZ, backed-up database until
        you outgrow it. See <PostLink to="vector-search" /> for when a dedicated vector DB is worth it, and <PostLink to="agent-memory" /> for
        the memory schema.
      </Callout>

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

      <Callout type="warn" title="Deploys and long-lived agent connections">
        <p>
          Every deploy replaces tasks. For the API service: keep <code>stopTimeout</code> (max 120 s on Fargate) and the ALB deregistration
          delay long enough for most streams to finish, and make the client reconnect and resume from the last event ID. For workers: rely on
          task scale-in protection and checkpoints, not on luck. And keep the <strong>deployment circuit breaker</strong> with{' '}
          <code>rollback=True</code> on every service, so a revision that can’t pass health checks rolls itself back.
        </p>
      </Callout>

      <Section id="edge-security" emoji="🛡️">
        Edge and account security
      </Section>
      <p>
        IAM least privilege (above) limits what a hijacked agent can do. The next layer stops abuse <em>before</em> it reaches your code, and
        tells you when something is wrong. For an agent, “abuse” mostly means someone running up your LLM bill or probing for prompt injections
        at scale.
      </p>
      <h3>AWS WAF on the load balancer</h3>
      <p>
        Attach a WAF web ACL to the ALB (or to CloudFront in front of it) with AWS’s managed rules and a{' '}
        <Term tip="A WAF rule that counts requests per key (e.g. per IP) over a sliding window and blocks keys that go over the limit.">rate-based rule</Term>. That turns
        away bots and floods before they cost a single token.
      </p>
      <CodeBlock code={C.wafRules} lang="json" title="waf-rules.json (excerpt of a web ACL)" />
      <Callout type="danger" title="The managed rules can block your prompts">
        The common rule set’s <code>SizeRestrictions_BODY</code> rule blocks request bodies over 8 KB. A chat request with history or a pasted
        document is often bigger. Set that one rule to <strong>Count</strong> (as above) and enforce your own size limit in the app, or your
        best users get mysterious 403s.
      </Callout>
      <h3>The account-level basics</h3>
      <CompareTable
        columns={['Service', 'What it does for you', 'Agent angle']}
        rows={[
          ['AWS Organizations: separate accounts', 'Staging and prod in different accounts; SCPs as guardrails', 'A staging agent with a bug or a bad prompt can’t touch prod data at all.'],
          ['IAM Identity Center', 'Humans sign in with SSO and short-lived roles', 'No long-lived IAM user keys for people either.'],
          ['CloudTrail', 'Audit log of every AWS API call', 'Shows exactly what an agent’s task role did, e.g. which S3 objects it read.'],
          ['GuardDuty (+ ECS Runtime Monitoring)', 'Threat detection on accounts, network and containers', 'Catches a compromised task calling out to odd places or mining crypto.'],
          ['IAM Access Analyzer', 'Finds public/cross-account access and unused permissions', 'Trims task-role permissions the agent never actually uses.'],
          ['Amazon Inspector (ECR enhanced scanning)', 'Continuous CVE scanning of images', 'Re-scans when new CVEs appear, not just on push.'],
        ]}
      />

      <Section id="observability" emoji="🔭">
        Observability on AWS: OpenTelemetry first
      </Section>
      <p>
        CloudWatch Logs and Container Insights tell you a task is sick. To see <em>why an agent run was slow or wrong</em> you need traces: one
        span per LLM call, tool call and retrieval, linked into a tree (see <PostLink to="observability" />).
      </p>
      <Callout type="warn" title="Don’t start with the X-Ray SDK in 2026">
        The AWS X-Ray SDKs and daemon entered <strong>maintenance mode on 25 Feb 2026</strong> (security fixes only) and reach end of support on{' '}
        <strong>25 Feb 2027</strong>. AWS now recommends OpenTelemetry: the{' '}
        <a href="https://aws-otel.github.io/">AWS Distro for OpenTelemetry (ADOT)</a> or the upstream OTel SDKs. X-Ray and CloudWatch still
        receive and display the traces. Only the instrumentation changes.
      </Callout>
      <p>
        The usual ECS setup: your app sends OTLP to a collector <Term tip="A sidecar is a helper container that runs next to your main container in the same task and shares its network, e.g. a log or telemetry collector.">sidecar</Term> on{' '}
        <code>localhost:4317</code>, and the collector forwards to CloudWatch/X-Ray. Because it’s plain OTLP, you can point the same data at
        Langfuse, Datadog or Honeycomb later without touching the app.
      </p>
      <CodeTabs
        tabs={[
          { label: 'task definition: ADOT sidecar', lang: 'json', code: C.adotSidecar },
          { label: 'app instrumentation', lang: 'bash', code: C.otelPython },
        ]}
      />
      <p>Alarms that matter for an agent, beyond 5xx and healthy-host count:</p>
      <CompareTable
        columns={['Alarm on…', 'Why']}
        rows={[
          ['Bedrock throttles (ThrottlingException / 429 count)', 'You’re at your tokens-per-minute quota. Users see slow or failed answers before CPU moves at all.'],
          ['Time-to-first-token p95 (custom metric)', 'For streaming, ALB response time measures the whole stream. TTFT is what users feel.'],
          ['SQS ApproximateAgeOfOldestMessage', 'Runs waiting too long = not enough workers, or workers stuck.'],
          ['DLQ depth > 0', 'A run failed repeatedly. Someone should read the trace.'],
          ['LLM spend per hour (custom metric or budget)', 'A looping agent shows up here first.'],
          ['Online eval score / thumbs-down rate', 'Quality regressions don’t throw errors (see the Evaluation chapter).'],
        ]}
      />

      <Section id="bedrock-prod" emoji="🧠">
        Bedrock in production: quotas, profiles and tiers
      </Section>
      <p>
        If you call Claude through Bedrock, a few Bedrock-specific settings decide whether launch day goes smoothly:
      </p>
      <CardGrid cols={2}>
        <InfoCard icon="📊" title="Quotas, per model, per region" color="red">
          On-demand requests and tokens per minute are limited per account, model and region (see <strong>Service Quotas</strong>). New accounts
          start low. Load-test, then request increases <em>weeks</em> before launch.
        </InfoCard>
        <InfoCard icon="🌐" title="Cross-region inference profiles" color="blue">
          IDs prefixed <code>us.</code>, <code>eu.</code>, <code>apac.</code> or <code>global.</code> let Bedrock route each request to a region
          with spare capacity. Use a geographic profile if data residency matters. Your IAM policy must allow the model in every destination
          region.
        </InfoCard>
        <InfoCard icon="🎚️" title="Service tiers" color="yellow">
          Per request, choose <strong>Priority</strong> (pay more, served first), <strong>Standard</strong>, or <strong>Flex</strong> (cheaper,
          can wait) via <code>service_tier</code>. Chat on Standard/Priority, evals and backfills on Flex or batch inference. Model support varies.
        </InfoCard>
        <InfoCard icon="🏷️" title="Application inference profiles" color="green">
          Wrap a model in your own tagged profile per app, environment or tenant. Call it by its ARN and each gets its own line in Cost
          Explorer.
        </InfoCard>
        <InfoCard icon="🧾" title="Invocation logging" color="pink">
          Off by default. When on, full prompts and outputs go to CloudWatch/S3. Great for debugging, but it’s user data: encrypt with KMS,
          set retention, restrict who can read it.
        </InfoCard>
        <InfoCard icon="🚧" title="Guardrails" color="orange">
          Bedrock Guardrails (content filters, PII redaction, denied topics) can run inside the model call or standalone via{' '}
          <code>ApplyGuardrail</code>. A filter layer, not a substitute for least privilege (<PostLink to="security-and-guardrails" />).
        </InfoCard>
      </CardGrid>
      <Callout type="info" title="Model IDs">
        Bedrock model and inference-profile IDs are not the same strings as Anthropic API model names, and they change per release and region.
        Don’t hard-code them in code: put the exact ID from the Bedrock console (for example the <code>global.</code> profile for the Claude
        Sonnet release you evaluated) in config, and change it through the same eval-gated pipeline as a prompt change.
      </Callout>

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

      <h3>Cost guardrails you set on day one</h3>
      <Steps>
        <Step title="Budgets + anomaly detection">
          An AWS Budget alerts on forecast and actual spend. Cost Anomaly Detection catches the sudden jump from a looping agent even when
          you’re still under budget. Budget <em>actions</em> can go further and attach a deny policy automatically.
        </Step>
        <Step title="Attribute LLM spend">
          Tag an application inference profile per app or tenant (or use Bedrock’s per-IAM-principal cost attribution) so “who spent this?”
          has an answer. Using the Anthropic API directly? Set workspace spend limits in the Claude Console.
        </Step>
        <Step title="Cap it in the app too">
          Per-user and per-tenant token budgets in your LLM gateway or code (<PostLink to="production-architecture" />). AWS billing data lags
          by hours; your app knows instantly.
        </Step>
        <Step title="Cheaper compute where it’s safe">
          Graviton everywhere, Fargate Spot for idempotent workers, Compute Savings Plans once the baseline is stable, and scale staging to
          zero at night.
        </Step>
      </Steps>
      <CodeBlock code={C.costGuards} lang="bash" title="cost-guards.sh" />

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
          <PostLink to="agent-memory">agent memory chapter</PostLink> as a service.
        </InfoCard>
        <InfoCard icon="🚪" title="Gateway" color="green">
          Turns existing APIs, Lambda functions, OpenAPI specs and MCP servers into <PostLink to="tools-and-mcp">MCP tools</PostLink> your agent
          can discover and call, with optional <strong>semantic tool search</strong> (below).
        </InfoCard>
        <InfoCard icon="🪪" title="Identity" color="yellow">
          Agent identities and OAuth token vaulting, so an agent can act “on behalf of” a user in Slack, GitHub or Google without you storing tokens.
        </InfoCard>
        <InfoCard icon="🔭" title="Observability" color="pink">
          OpenTelemetry traces of every step, viewable in CloudWatch (see <PostLink to="observability" />).
        </InfoCard>
        <InfoCard icon="🧰" title="Policy, Evaluations & sandboxes" color="blue">
          <strong>Policy</strong> (GA March 2026) checks every tool call at the Gateway against rules you write, outside the agent’s code.{' '}
          <strong>Evaluations</strong> (GA March 2026) scores sampled live traces with LLM judges. Plus Code Interpreter and Browser sandboxes.
          It evolves fast, so check the release notes.
        </InfoCard>
      </CardGrid>
      <h3>Lazy tool loading at scale: Gateway semantic search</h3>
      <p>
        Put 300 tools in a prompt and you pay for thousands of tokens of schemas on every call, and the model picks the wrong tool more often
        (<PostLink to="tools-and-mcp" /> covers why). The fix is to load tools lazily: give the model only the handful that match the task. If
        you create an AgentCore Gateway with semantic search enabled (it can only be turned on at creation), the gateway exposes a built-in
        tool, <code>x_amz_bedrock_agentcore_search</code>. Call it with the user’s request and it returns the most relevant tool definitions.
      </p>
      <CodeBlock code={C.gatewaySearch} lang="python" title="tool_search.py" />
      <Callout type="tip">
        The same pattern works without AgentCore: Anthropic’s API has a tool-search tool with deferred loading, and you can embed tool
        descriptions in your own vector index. The point is architectural: the <em>tool catalogue</em> can grow without the <em>prompt</em>{' '}
        growing.
      </Callout>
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
        AgentCore moved quickly through 2025–2026: new CLIs, new components (Policy and Evaluations went GA, Runtime and Gateway gained VPC
        egress, Gateway gained per-user MCP sessions), renamed commands. Treat the commands above as the shape of the workflow, and check the <a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/">developer guide</a> for the exact current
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

      <Section id="production-checklist" emoji="✅">
        Production best practices
      </Section>
      <p>Everything above, as a checklist you can walk through before (and after) launch.</p>
      <BestPractices
        groups={[
          {
            label: 'Identity & secrets',
            icon: '🔑',
            items: [
              { level: 'must', title: 'No long-lived AWS keys anywhere', detail: <>CI uses GitHub OIDC with a trust policy pinned to repo + environment; humans use IAM Identity Center. Delete any IAM user access keys you find.</> },
              { level: 'must', title: 'Tiny task role, scoped to resources', detail: <>The task role is what a prompt-injected agent can use. Name exact model ARNs, buckets and queues; never <code>*</code> or AdministratorAccess. See <PostLink to="security-and-guardrails" />.</> },
              { level: 'must', title: 'Secrets in Secrets Manager, injected at task start', detail: <>Never in images, task-definition <code>environment</code>, or git. Rotate DB passwords automatically; redeploy after rotating API keys.</> },
              { level: 'do', title: 'Separate AWS accounts for staging and prod', detail: <>With AWS Organizations and SCPs, a staging mistake physically can’t reach prod data or prod LLM budgets.</> },
              { level: 'do', title: 'Turn on CloudTrail, GuardDuty and Access Analyzer', detail: <>Audit what agents’ roles actually did, detect compromised tasks, and trim permissions that are never used.</> },
            ],
          },
          {
            label: 'Network & edge',
            icon: '🌐',
            items: [
              { level: 'must', title: 'Only the ALB is public', detail: <>Tasks and databases in private subnets; security groups allow ALB → tasks → DB and nothing else.</> },
              { level: 'must', title: 'ALB idle timeout sized for streams', detail: <>Raise from 60 s to 300+ s (max 4000 s) and send SSE heartbeats every ~15 s. CloudFront in front has its own origin timeouts; heartbeats keep both happy.</> },
              { level: 'do', title: 'Egress allowlist for agents', detail: <>DNS Firewall or Network Firewall so tasks can reach only the LLM API and the tools you approve. It limits exfiltration even when a prompt injection gets through.</> },
              { level: 'do', title: 'VPC endpoints: S3 always, Bedrock when “private” is required', detail: <>The S3 gateway endpoint is free. Interface endpoints cost per hour per AZ, so add them for compliance or high traffic, not by reflex.</> },
              { level: 'do', title: 'AWS WAF with rate-based rules', detail: <>Stops floods before they cost tokens. Set <code>SizeRestrictions_BODY</code> to Count so long prompts aren’t blocked.</> },
            ],
          },
          {
            label: 'Compute, workers & deploys',
            icon: '🚢',
            items: [
              { level: 'must', title: 'Long runs go to SQS workers, not HTTP', detail: <>Visibility timeout + heartbeats, a DLQ with an alarm, and idempotent, checkpointed steps (<PostLink to="production-architecture" />).</> },
              { level: 'must', title: 'Deployment circuit breaker with rollback', detail: <>On every ECS service. Use ECS’s built-in canary/linear strategy with alarm-based rollback for prod.</> },
              { level: 'do', title: 'Scale workers on queue backlog, not CPU', detail: <>Agent tasks idle on I/O; scale on <code>ApproximateNumberOfMessagesVisible</code> or backlog per task. Keep at least 2 API tasks across AZs.</> },
              { level: 'do', title: 'Protect in-flight runs from scale-in', detail: <>Workers set ECS task scale-in protection while a run is active and clear it when done.</> },
              { level: 'do', title: 'Graviton + Fargate Spot for workers', detail: <>ARM is cheaper for the same work; Spot is much cheaper for workers that checkpoint and handle SIGTERM.</> },
              { level: 'avoid', title: 'Mutable image tags and “latest” in prod', detail: <>Use immutable SHA tags in ECR, enable enhanced (continuous) scanning, and add a lifecycle policy to expire old images.</> },
            ],
          },
          {
            label: 'Data, models & cost',
            icon: '💸',
            items: [
              { level: 'must', title: 'Multi-AZ database with tested restores', detail: <>PITR backups, deletion protection, a final snapshot on delete, and an actual restore drill. RDS Proxy if many tasks connect.</> },
              { level: 'must', title: 'Budgets and anomaly alerts on day one', detail: <>Plus per-tenant caps in the app (<PostLink to="optimization" />), because billing data lags by hours.</> },
              { level: 'do', title: 'Request Bedrock quota increases before launch', detail: <>Load-test, alarm on throttles, use a cross-region inference profile for headroom, and keep model IDs in config behind the eval gate.</> },
              { level: 'do', title: 'Tag LLM spend per app/tenant', detail: <>Application inference profiles with cost allocation tags give each workload its own line in Cost Explorer.</> },
              { level: 'avoid', title: 'Invocation logs without a data policy', detail: <>Prompt/response logs are user data: KMS encryption, retention limits and tight read access, or leave them off.</> },
            ],
          },
          {
            label: 'Observability & change',
            icon: '🔭',
            items: [
              { level: 'must', title: 'OpenTelemetry traces end to end', detail: <>ADOT or upstream OTel, not the X-Ray SDK (maintenance mode since Feb 2026). One trace per run across API → queue → worker → LLM → tools (<PostLink to="observability" />).</> },
              { level: 'do', title: 'Agent-specific alarms', detail: <>Throttles, TTFT p95, oldest-message age, DLQ depth, spend per hour and online eval score, not just 5xx.</> },
              { level: 'do', title: 'Everything as code, staging = prod', detail: <>CDK or Terraform in git, same stack with different parameters, and eval-gated CI/CD (<PostLink to="evaluation" />).</> },
              { level: 'avoid', title: 'Hundreds of tool schemas in every prompt', detail: <>Load tools lazily: AgentCore Gateway semantic search or your own tool index returns only the relevant few (<PostLink to="tools-and-mcp" />).</> },
            ],
          },
        ]}
      />

      <KeyTakeaways
        items={[
          'For a containerised agent, ECS on Fargate behind an ALB is the sensible default. AgentCore Runtime is the agent-native alternative. App Runner is closed to new customers.',
          'VPC basics: only the ALB is public; tasks and the database live in private subnets. Add the free S3 endpoint, a Bedrock PrivateLink endpoint when “private only” is required, and an egress allowlist so a hijacked agent can’t phone home.',
          'Secrets in Secrets Manager, injected at task start. Two roles: the execution role (pull image, read secrets) and the task role (what your agent may do, so keep it tiny). No long-lived keys: OIDC for CI, Identity Center for people.',
          'Streaming chat stays on the ALB (idle timeout ≥ 300 s + heartbeats). Long runs become SQS jobs on a worker service that scales on backlog, protects in-flight tasks from scale-in, uses a DLQ, and can run on Fargate Spot.',
          'Production data needs Multi-AZ, point-in-time backups you have actually restored, and RDS Proxy when many tasks connect.',
          'Instrument with OpenTelemetry (ADOT), since the X-Ray SDK is in maintenance mode. Alarm on throttles, TTFT, queue age, DLQ depth, spend and eval score.',
          'On Bedrock: raise quotas before launch, use cross-region inference profiles, pick service tiers per workload, and tag spend with application inference profiles. Budgets and anomaly detection on day one.',
          'CI/CD: test → offline evals → build → ECR → staging → live evals → approve → ECS canary with alarm rollback, all as code (CDK/Terraform).',
        ]}
      />

      <Section id="further-reading" emoji="📚">
        Further reading
      </Section>
      <ul>
        <li><a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/AWS_Fargate.html">Amazon ECS on AWS Fargate</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/deployment-type-blue-green.html">ECS blue/green deployments</a> · <a href="https://aws.amazon.com/blogs/containers/gradual-deployments-in-amazon-ecs-with-linear-and-canary-strategies">linear & canary strategies</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/deployment-circuit-breaker.html">deployment circuit breaker</a></li>
        <li><a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task-scale-in-protection.html">ECS task scale-in protection</a> · <a href="https://docs.aws.amazon.com/cdk/api/v2/python/aws_cdk.aws_ecs_patterns/QueueProcessingFargateService.html">CDK QueueProcessingFargateService</a> · <a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html">SQS visibility timeout</a> · <a href="https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-dead-letter-queues.html">dead-letter queues</a></li>
        <li><a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/secrets-envvar-secrets-manager.html">Passing Secrets Manager secrets to ECS</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task_execution_IAM_role.html">Task execution role</a> · <a href="https://docs.aws.amazon.com/AmazonECS/latest/developerguide/task-iam-roles.html">Task role</a></li>
        <li><a href="https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html">ALB attributes (idle timeout)</a> · <a href="https://docs.aws.amazon.com/vpc/latest/privatelink/what-is-privatelink.html">AWS PrivateLink</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/vpc-interface-endpoints.html">Bedrock interface endpoints</a> · <a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/resolver-dns-firewall.html">Route 53 Resolver DNS Firewall</a></li>
        <li><a href="https://docs.aws.amazon.com/waf/latest/developerguide/aws-managed-rule-groups-baseline.html">AWS WAF baseline managed rule groups</a> · <a href="https://docs.aws.amazon.com/waf/latest/developerguide/waf-rule-statement-type-rate-based.html">rate-based rules</a></li>
        <li><a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.MultiAZ.html">RDS Multi-AZ</a> · <a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/rds-proxy.html">RDS Proxy</a> · <a href="https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_PIT.html">point-in-time recovery</a></li>
        <li><a href="https://docs.aws.amazon.com/xray/latest/devguide/xray-sdk-migration.html">Migrating from X-Ray SDK to OpenTelemetry</a> · <a href="https://aws-otel.github.io/docs/introduction">AWS Distro for OpenTelemetry</a></li>
        <li><a href="https://docs.aws.amazon.com/bedrock/latest/userguide/cross-region-inference.html">Bedrock cross-region inference</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/service-tiers-inference.html">Bedrock service tiers</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/cost-mgmt-application-inference-profiles.html">application inference profiles for cost</a> · <a href="https://docs.aws.amazon.com/bedrock/latest/userguide/quotas.html">Bedrock quotas</a></li>
        <li><a href="https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/configuring-openid-connect-in-amazon-web-services">GitHub: Configuring OIDC in AWS</a> · <a href="https://github.com/aws-actions/configure-aws-credentials">aws-actions/configure-aws-credentials</a> · <a href="https://github.com/aws-actions/amazon-ecs-deploy-task-definition">amazon-ecs-deploy-task-definition</a></li>
        <li><a href="https://docs.aws.amazon.com/cdk/api/v2/python/aws_cdk.aws_ecs_patterns/ApplicationLoadBalancedFargateService.html">CDK: ApplicationLoadBalancedFargateService</a></li>
        <li><a href="https://docs.aws.amazon.com/lambda/latest/dg/configuration-response-streaming.html">Lambda response streaming</a> · <a href="https://github.com/aws/aws-lambda-web-adapter">Lambda Web Adapter</a> · <a href="https://docs.aws.amazon.com/apprunner/latest/dg/apprunner-availability-change.html">App Runner availability change</a></li>
        <li><a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/">Bedrock AgentCore developer guide</a> · <a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/release-notes.html">release notes</a> · <a href="https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway-using-mcp-semantic-search.html">Gateway semantic tool search</a> · <a href="https://aws.amazon.com/about-aws/whats-new/2026/03/policy-amazon-bedrock-agentcore-generally-available">Policy GA</a> · <a href="https://aws.amazon.com/about-aws/whats-new/2026/03/agentcore-evaluations-generally-available">Evaluations GA</a></li>
        <li><a href="https://docs.aws.amazon.com/cost-management/latest/userguide/budgets-managing-costs.html">AWS Budgets</a> · <a href="https://docs.aws.amazon.com/cost-management/latest/userguide/manage-ad.html">Cost Anomaly Detection</a> · <a href="https://aws.amazon.com/fargate/pricing/">Fargate pricing</a> · <a href="https://aws.amazon.com/vpc/pricing/">VPC/NAT pricing</a> · <a href="https://aws.amazon.com/privatelink/pricing/">PrivateLink pricing</a> · <a href="https://calculator.aws/">AWS Pricing Calculator</a></li>
      </ul>

      <p>
        Next up: we put every chapter together into one project, from idea to production, plus a roadmap for what to learn next.{' '}
        <PostLink to="capstone-roadmap" />
      </p>
    </>
  )
}
