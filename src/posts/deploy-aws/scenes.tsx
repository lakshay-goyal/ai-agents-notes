import {
  FlowPlayer,
  IsoBlock,
  IsoCloud,
  IsoConnector,
  IsoCylinder,
  IsoDatabase,
  IsoLabel,
  IsoOrb,
  IsoPerson,
  IsoPlatform,
  IsoScene,
} from '@/kit'

/* -------------------------------------------------------------------------- */
/*  1. The AWS region: VPC, subnets, ALB, Fargate, RDS + managed services       */
/* -------------------------------------------------------------------------- */

const regionSteps = [
  {
    title: 'The whole picture',
    body: 'One AWS Region. Inside it, your private network (the VPC) with a public subnet (only the load balancer and NAT live there) and a private subnet (your containers and database). Managed services sit outside the VPC.',
    active: [] as string[],
  },
  {
    title: '1 · A user’s HTTPS request hits the ALB',
    body: 'The Application Load Balancer lives in the public subnets of two Availability Zones. It holds the TLS certificate (from ACM) and is the ONLY thing with a public address.',
    active: ['user', 'alb'],
  },
  {
    title: '2 · The ALB forwards to a healthy Fargate task',
    body: 'Tasks run in private subnets. Their security group only accepts traffic from the ALB’s security group, on port 8000. Unhealthy tasks (failing /health) get no traffic.',
    active: ['alb', 'taskA', 'taskB'],
  },
  {
    title: '3 · When a task starts: image + secrets',
    body: 'The task EXECUTION role pulls the image from ECR and reads the API key from Secrets Manager, injecting it as an environment variable. Your code never sees AWS credentials for this.',
    active: ['ecr', 'secrets', 'taskA'],
  },
  {
    title: '4 · The agent reads and writes state',
    body: 'Conversation history, user profiles and eval results go to RDS Postgres, which is also in the private subnets. Only the tasks’ security group may connect to port 5432.',
    active: ['taskA', 'rds'],
  },
  {
    title: '5 · It calls the model',
    body: 'Via Amazon Bedrock (authorised by the task ROLE, no API key) or an external API like Anthropic’s, which leaves through the NAT gateway because private subnets have no direct internet route.',
    active: ['taskA', 'nat', 'llm'],
  },
  {
    title: '6 · Everything is observed, and it scales',
    body: 'Logs and metrics stream to CloudWatch. Alarms page you on 5xx spikes. When CPU or requests-per-task climb, autoscaling starts more tasks in the other AZ.',
    active: ['cw', 'taskB', 'taskA'],
  },
]

export function RegionPlayer() {
  return (
    <FlowPlayer title="☁️ Inside an AWS Region: one request, step by step" steps={regionSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={36} maxHeight={520} label="An AWS region containing a VPC with public and private subnets, an ALB, Fargate tasks, RDS, and managed services ECR, Secrets Manager and CloudWatch.">
          {/* region + vpc + subnets */}
          <IsoPlatform x={0} y={0} w={14.4} d={9.4} color="#fdf2e4" />
          <IsoLabel x={14.4} y={9.4} z={0} text="AWS Region · us-east-1" variant="plain" dy={22} />
          <IsoPlatform x={0.5} y={0.5} z={0.25} w={9.6} d={8.4} h={0.15} color="#e6effa" />
          <IsoLabel x={0.5} y={8.9} z={0.4} text="VPC 10.0.0.0/16" variant="dark" dy={18} />
          <IsoPlatform x={0.9} y={0.9} z={0.4} w={2.8} d={7.6} h={0.1} color="#e3f3e6" />
          <IsoPlatform x={4.3} y={0.9} z={0.4} w={5.4} d={7.6} h={0.1} color="#efebfd" />
          <IsoLabel x={2.3} y={0.9} z={0.5} text="public subnets" variant="plain" dy={-12} />
          <IsoLabel x={7.0} y={0.9} z={0.5} text="private subnets" variant="plain" dy={-12} />

          {/* public subnet */}
          <IsoBlock x={1.5} y={2.2} z={0.5} w={1.4} d={3.8} h={0.6} color="green" icon="⚖️" label="ALB" sublabel="HTTPS :443" labelPos="top" active={isActive('alb')} dim={isDim('alb')} />
          <IsoBlock x={1.7} y={6.9} z={0.5} w={1} d={1} h={0.6} color="slate" icon="🚪" label="NAT GW" active={isActive('nat')} dim={isDim('nat')} />

          {/* private subnet */}
          <IsoBlock x={5} y={1.8} z={0.5} w={1.3} d={1.3} h={1} color="violet" icon="🤖" label="Fargate task" sublabel="AZ a" active={isActive('taskA')} dim={isDim('taskA')} />
          <IsoBlock x={5} y={5.4} z={0.5} w={1.3} d={1.3} h={1} color="violet" icon="🤖" label="Fargate task" sublabel="AZ b" active={isActive('taskB')} dim={isDim('taskB')} />
          <IsoDatabase x={8.6} y={2.0} z={0.5} s={1.1} color="aqua" label="RDS Postgres" active={isActive('rds')} dim={isDim('rds')} />

          {/* managed services */}
          <IsoBlock x={11.2} y={0.8} z={0.25} w={1.3} d={1.3} h={0.8} color="orange" icon="📦" label="ECR" active={isActive('ecr')} dim={isDim('ecr')} />
          <IsoBlock x={11.2} y={3.6} z={0.25} w={1.3} d={1.3} h={0.8} color="red" icon="🔑" label="Secrets Manager" active={isActive('secrets')} dim={isDim('secrets')} />
          <IsoBlock x={11.2} y={6.4} z={0.25} w={1.3} d={1.3} h={0.8} color="pink" icon="📈" label="CloudWatch" active={isActive('cw')} dim={isDim('cw')} />
          <IsoOrb x={13.4} y={-2.4} z={2.2} r={0.6} icon="🧠" color="violet" label="Bedrock / LLM API" active={isActive('llm')} dim={isDim('llm')} />

          {/* the user */}
          <IsoPerson x={-3.2} y={4.4} z={0} label="Users" active={isActive('user')} dim={isDim('user')} />

          {/* flows */}
          <IsoConnector from={[-2.8, 4.2, 0.6]} to={[1.5, 4.1, 0.8]} color="orange" active={isActive('user')} dim={isDim('user')} packets={2} />
          <IsoConnector from={[2.9, 3.2, 0.8]} to={[5, 2.45, 0.9]} color="green" active={isActive('alb')} dim={isDim('alb')} />
          <IsoConnector from={[2.9, 5.2, 0.8]} to={[5, 6.05, 0.9]} color="green" active={isActive('alb')} dim={isDim('alb')} />
          <IsoConnector from={[6.3, 2.3, 0.9]} to={[8.1, 2.0, 0.9]} color="aqua" bidirectional active={isActive('rds')} dim={isDim('rds')} />
          <IsoConnector from={[11.2, 1.45, 0.7]} to={[6.3, 2.0, 1.0]} color="orange" active={isActive('ecr')} dim={isDim('ecr')} />
          <IsoConnector from={[11.2, 4.25, 0.7]} to={[6.3, 2.9, 1.0]} color="red" active={isActive('secrets')} dim={isDim('secrets')} />
          <IsoConnector from={[6.3, 6.3, 0.9]} to={[11.2, 7.05, 0.7]} color="pink" active={isActive('cw')} dim={isDim('cw')} />
          <IsoConnector from={[5.65, 1.8, 1.5]} to={[13.4, -2.4, 2.6]} color="violet" bidirectional active={isActive('llm')} dim={isDim('llm')} packets={2} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. CI/CD pipeline with OIDC, staging gate, canary to prod                   */
/* -------------------------------------------------------------------------- */

const ciSteps = [
  { title: 'You push to main', body: 'GitHub Actions starts. Unit tests and the offline eval suite run first: cheap and fast, and they catch most regressions before anything is built.', active: ['gh'] },
  {
    title: 'OIDC: GitHub proves who it is, no stored keys',
    body: 'The job asks GitHub for a signed OIDC token (“I am repo you/support-agent, environment production”). AWS STS checks the signature and the trust-policy conditions, then hands back temporary credentials that expire in about an hour.',
    active: ['gh', 'iam'],
  },
  { title: 'Build & push the image to ECR', body: 'Tagged with the git SHA, so every running container traces back to an exact commit. Tags are immutable, so nobody can overwrite one.', active: ['ecr'] },
  { title: 'Deploy to staging', body: 'A new task-definition revision with the new image is rolled out to the staging ECS service, and the job waits for stability.', active: ['staging'] },
  { title: 'Smoke + evals against the live staging URL', body: 'curl /health, then the regression eval suite runs against the real deployed stack. Below the bar? The pipeline stops and prod never sees it.', active: ['staging', 'gate'] },
  { title: 'Approve → canary to production', body: 'A human approves the “production” environment. ECS shifts 10% of traffic to the new revision, bakes for 15 minutes while alarms watch 5xx, latency and the online eval score, then shifts the rest. Any alarm triggers an automatic rollback.', active: ['gate', 'prodOld', 'prodNew'] },
]

export function CiCdPlayer() {
  return (
    <FlowPlayer title="🤖 The CI/CD pipeline: from git push to a safe production rollout" steps={ciSteps}>
      {({ isActive, isDim }) => (
        <IsoScene unit={42} maxHeight={420} label="A GitHub Actions pipeline uses OIDC to get temporary AWS credentials, pushes to ECR, deploys to staging, runs evals, then canaries to production.">
          {/* top row: GitHub → ECR → staging */}
          <IsoPlatform x={0} y={0} w={2.4} d={2.4} color="#efe9dd" />
          <IsoBlock x={0.5} y={0.5} z={0.25} w={1.4} d={1.4} h={1} color="ink" icon="🐙" label="GitHub Actions" sublabel="test · offline evals" active={isActive('gh')} dim={isDim('gh')} />
          <IsoBlock x={1.4} y={-2.9} z={1.3} w={0.9} d={0.9} h={0.55} color="yellow" icon="🛡️" label="OIDC → STS" sublabel="1-hour creds" labelPos="top" active={isActive('iam')} dim={isDim('iam')} />
          <IsoPlatform x={3.8} y={-3.8} w={2.4} d={2.4} color="#fdeee6" />
          <IsoBlock x={4.3} y={-3.3} z={0.25} w={1.4} d={1.4} h={0.9} color="orange" icon="📦" label="ECR" sublabel=":sha-1a2b3c" active={isActive('ecr')} dim={isDim('ecr')} />
          <IsoPlatform x={7.6} y={-7.6} w={2.4} d={2.4} color="#e6effa" />
          <IsoBlock x={8.1} y={-7.1} z={0.25} w={1.4} d={1.4} h={0.9} color="blue" icon="🧪" label="staging" sublabel="ECS service" active={isActive('staging')} dim={isDim('staging')} />
          {/* bottom row: eval gate → prod */}
          <IsoCylinder x={12.9} y={-2.1} z={0} r={0.55} h={1.1} color="pink" icon="📏" label="eval gate" sublabel="score ≥ 0.85" active={isActive('gate')} dim={isDim('gate')} />
          <IsoPlatform x={7.7} y={0.1} w={3.4} d={3.4} color="#e3f3e6" />
          <IsoBlock x={8.2} y={2.2} z={0.25} w={1.1} d={1.1} h={1} color="slate" icon="🤖" label="prod · 90%" active={isActive('prodOld')} dim={isDim('prodOld')} />
          <IsoBlock x={9.8} y={0.6} z={0.25} w={1.1} d={1.1} h={1} color="green" icon="✨" label="canary · 10%" active={isActive('prodNew')} dim={isDim('prodNew')} />

          <IsoConnector from={[1.9, 1.0, 0.8]} to={[4.3, -2.6, 0.8]} color="orange" active={isActive('ecr')} dim={isDim('ecr')} />
          <IsoConnector from={[1.2, 0.5, 1.3]} to={[1.85, -2.0, 1.5]} color="yellow" bidirectional active={isActive('iam')} dim={isDim('iam')} />
          <IsoConnector from={[5.7, -2.6, 0.7]} to={[8.1, -6.4, 0.7]} color="blue" active={isActive('staging')} dim={isDim('staging')} />
          <IsoConnector from={[9.5, -6.0, 0.6]} to={[12.7, -2.6, 0.6]} color="pink" active={isActive('gate')} dim={isDim('gate')} />
          <IsoConnector from={[12.5, -1.7, 0.6]} to={[10.9, 1.0, 0.6]} color="green" active={isActive('prodNew')} dim={isDim('prodNew')} />
        </IsoScene>
      )}
    </FlowPlayer>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. AgentCore: managed building blocks                                     */
/* -------------------------------------------------------------------------- */

export function AgentCoreScene() {
  return (
    <IsoScene unit={42} maxHeight={430} label="Amazon Bedrock AgentCore: Runtime runs each session in its own microVM; Memory, Gateway, Identity and Observability are managed services around it.">
      <IsoPlatform x={0} y={0} w={10} d={7} color="#fdf2e4" />
      <IsoLabel x={10} y={7} z={0} text="Amazon Bedrock AgentCore" variant="plain" dy={22} />

      {/* Runtime with microVM sessions */}
      <IsoPlatform x={0.6} y={0.6} z={0.25} w={4.4} d={3.8} h={0.12} color="#efebfd" />
      <IsoBlock x={1.0} y={1.0} z={0.37} w={0.9} d={0.9} h={0.8} glass color="violet" icon="🤖" labelPos="none" />
      <IsoBlock x={2.9} y={1.0} z={0.37} w={0.9} d={0.9} h={0.8} glass color="violet" icon="🤖" labelPos="none" />
      <IsoBlock x={1.0} y={2.9} z={0.37} w={0.9} d={0.9} h={0.8} glass color="violet" icon="🤖" labelPos="none" />
      <IsoBlock x={2.9} y={2.9} z={0.37} w={0.9} d={0.9} h={0.8} glass color="violet" icon="🤖" labelPos="none" />
      <IsoLabel x={0.6} y={0.6} z={1.4} text="Runtime" sub="1 microVM per session · up to 8 h" dy={-16} />

      <IsoDatabase x={7.4} y={1.3} z={0.25} s={1} color="aqua" label="Memory" sublabel="short + long term" />
      <IsoBlock x={6.6} y={3.5} z={0.25} w={1.4} d={1.4} h={0.8} color="green" icon="🚪" label="Gateway" sublabel="APIs → MCP tools" labelPos="top" />
      <IsoBlock x={7.0} y={5.7} z={0.25} w={0.9} d={0.9} h={0.6} color="yellow" icon="🪪" label="Identity" />
      <IsoBlock x={3.6} y={5.4} z={0.25} w={1} d={1} h={0.6} color="pink" icon="🔭" label="Observability" />
      <IsoBlock x={0.9} y={5.4} z={0.25} w={1} d={1} h={0.6} color="blue" icon="🧑‍💻" label="Code Interpreter" />

      <IsoConnector from={[3.8, 1.45, 0.8]} to={[6.95, 1.3, 0.8]} color="aqua" bidirectional />
      <IsoConnector from={[3.8, 3.35, 0.8]} to={[6.6, 4.2, 0.7]} color="green" bidirectional />
      <IsoCloud x={12.8} y={2.8} z={2.2} icon="🛠️" label="Your APIs / Lambda" />
      <IsoConnector from={[8.0, 4.1, 0.8]} to={[12.6, 2.8, 2.0]} color="green" dashed />
    </IsoScene>
  )
}
