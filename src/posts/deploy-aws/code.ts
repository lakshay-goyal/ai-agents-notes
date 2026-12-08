import { raw } from './raw'

export const ecrPush = raw`
export AWS_REGION=us-east-1
export ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
export REGISTRY=$ACCOUNT_ID.dkr.ecr.$AWS_REGION.amazonaws.com

# 1. A private repository for the image (scan on push, tags can't be overwritten)
aws ecr create-repository --repository-name support-agent \
  --image-scanning-configuration scanOnPush=true \
  --image-tag-mutability IMMUTABLE

# 2. Log Docker into ECR (the token lasts 12 hours)
aws ecr get-login-password --region $AWS_REGION \
  | docker login --username AWS --password-stdin $REGISTRY

# 3. Build for ARM (Graviton Fargate is ~20% cheaper) and push
docker buildx build --platform linux/arm64 \
  -t $REGISTRY/support-agent:v1 --push .
`

export const createSecret = raw`
# One JSON secret holding several keys (each secret costs ~$0.40/month)
aws secretsmanager create-secret \
  --name support-agent/prod \
  --secret-string '{"ANTHROPIC_API_KEY":"sk-ant-...","SLACK_BOT_TOKEN":"xoxb-..."}'
`

export const execPolicy = raw`
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ReadOnlyThisAppsSecrets",
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:us-east-1:123456789012:secret:support-agent/prod-*"
    }
  ]
}
`

export const taskPolicy = raw`
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CallOnlyTheModelsWeUse",
      "Effect": "Allow",
      "Action": ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
      "Resource": [
        "arn:aws:bedrock:*::foundation-model/anthropic.*",
        "arn:aws:bedrock:us-east-1:123456789012:inference-profile/*"
      ]
    },
    {
      "Sid": "ReadTheKnowledgeBaseBucketOnly",
      "Effect": "Allow",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::support-agent-kb/*"
    }
  ]
}
`

export const taskDef = raw`
{
  "family": "support-agent",
  "requiresCompatibilities": ["FARGATE"],
  "networkMode": "awsvpc",
  "cpu": "1024",
  "memory": "2048",
  "runtimePlatform": { "cpuArchitecture": "ARM64", "operatingSystemFamily": "LINUX" },
  "executionRoleArn": "arn:aws:iam::123456789012:role/support-agent-execution",
  "taskRoleArn": "arn:aws:iam::123456789012:role/support-agent-task",
  "containerDefinitions": [
    {
      "name": "api",
      "image": "123456789012.dkr.ecr.us-east-1.amazonaws.com/support-agent:v1",
      "essential": true,
      "portMappings": [{ "containerPort": 8000, "protocol": "tcp" }],
      "environment": [
        { "name": "MODEL", "value": "claude-sonnet-5-5" },
        { "name": "LOG_LEVEL", "value": "info" }
      ],
      "secrets": [
        {
          "name": "ANTHROPIC_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:support-agent/prod-AbCdEf:ANTHROPIC_API_KEY::"
        }
      ],
      "healthCheck": {
        "command": ["CMD-SHELL", "python -c \"import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)\""],
        "interval": 30, "timeout": 5, "retries": 3, "startPeriod": 20
      },
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/support-agent",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "api",
          "awslogs-create-group": "true"
        }
      },
      "stopTimeout": 60
    }
  ]
}
`

export const cdk = raw`
# infra/app.py — AWS CDK v2 (Python).  pip install aws-cdk-lib constructs ; cdk deploy
from aws_cdk import (App, Stack, Duration, aws_ec2 as ec2, aws_ecs as ecs,
    aws_ecs_patterns as patterns, aws_ecr as ecr, aws_rds as rds, aws_iam as iam,
    aws_logs as logs, aws_secretsmanager as sm, aws_cloudwatch as cw,
    aws_elasticloadbalancingv2 as elbv2)
from constructs import Construct


class AgentStack(Stack):
    def __init__(self, scope: Construct, id: str, *, image_tag: str, **kw):
        super().__init__(scope, id, **kw)

        # Network: 2 AZs, public + private subnets, ONE NAT gateway (cheaper; 1 per AZ for HA)
        vpc = ec2.Vpc(self, "Vpc", max_azs=2, nat_gateways=1)
        cluster = ecs.Cluster(self, "Cluster", vpc=vpc,
                              container_insights_v2=ecs.ContainerInsights.ENHANCED)

        repo = ecr.Repository.from_repository_name(self, "Repo", "support-agent")
        app_secret = sm.Secret.from_secret_name_v2(self, "AppSecret", "support-agent/prod")

        # Managed Postgres in the private subnets; password auto-generated into Secrets Manager
        db = rds.DatabaseInstance(self, "Db",
            engine=rds.DatabaseInstanceEngine.postgres(version=rds.PostgresEngineVersion.VER_17),
            instance_type=ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
            vpc=vpc, vpc_subnets=ec2.SubnetSelection(subnet_type=ec2.SubnetType.PRIVATE_WITH_EGRESS),
            credentials=rds.Credentials.from_generated_secret("agent"),
            allocated_storage=20, deletion_protection=True)

        # ALB + Fargate service + target group + security groups, in one construct
        svc = patterns.ApplicationLoadBalancedFargateService(self, "Api",
            cluster=cluster, cpu=1024, memory_limit_mib=2048, desired_count=2,
            runtime_platform=ecs.RuntimePlatform(
                cpu_architecture=ecs.CpuArchitecture.ARM64,
                operating_system_family=ecs.OperatingSystemFamily.LINUX),
            task_image_options=patterns.ApplicationLoadBalancedTaskImageOptions(
                image=ecs.ContainerImage.from_ecr_repository(repo, tag=image_tag),
                container_port=8000,
                environment={"MODEL": "claude-sonnet-5-5", "DB_HOST": db.db_instance_endpoint_address},
                secrets={
                    "ANTHROPIC_API_KEY": ecs.Secret.from_secrets_manager(app_secret, "ANTHROPIC_API_KEY"),
                    "DB_PASSWORD": ecs.Secret.from_secrets_manager(db.secret, "password"),
                },
                log_driver=ecs.LogDrivers.aws_logs(stream_prefix="api",
                                                   log_retention=logs.RetentionDays.ONE_MONTH),
            ),
            public_load_balancer=True,
            idle_timeout=Duration.seconds(300),          # SSE streams outlive the 60 s default
            circuit_breaker=ecs.DeploymentCircuitBreaker(rollback=True),
            # For HTTPS add: domain_name=..., domain_zone=..., certificate=..., redirect_http=True
        )
        svc.target_group.configure_health_check(path="/health", interval=Duration.seconds(15))
        svc.target_group.set_attribute("deregistration_delay.timeout_seconds", "60")

        # Least privilege: the API may reach the DB port, and call only Anthropic models on Bedrock
        db.connections.allow_default_port_from(svc.service)
        svc.task_definition.add_to_task_role_policy(iam.PolicyStatement(
            actions=["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"],
            resources=["arn:aws:bedrock:*::foundation-model/anthropic.*",
                       f"arn:aws:bedrock:{self.region}:{self.account}:inference-profile/*"]))

        # Autoscaling: 2..10 tasks, on CPU and on requests per task
        scaling = svc.service.auto_scale_task_count(min_capacity=2, max_capacity=10)
        scaling.scale_on_cpu_utilization("Cpu", target_utilization_percent=60)
        scaling.scale_on_request_count("Req", requests_per_target=60, target_group=svc.target_group)

        # Page someone if the agent starts throwing 5xx
        cw.Alarm(self, "Api5xx",
            metric=svc.load_balancer.metrics.http_code_target(
                elbv2.HttpCodeTarget.TARGET_5XX_COUNT, period=Duration.minutes(1)),
            threshold=5, evaluation_periods=3,
            alarm_description="Agent API returning 5xx")


app = App()
AgentStack(app, "SupportAgentProd", image_tag=app.node.try_get_context("imageTag") or "v1")
app.synth()
`

export const oidcProvider = raw`
# One-time: let AWS trust GitHub's OIDC tokens
aws iam create-open-id-connect-provider \
  --url https://token.actions.githubusercontent.com \
  --client-id-list sts.amazonaws.com
`

export const trustPolicy = raw`
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "Federated": "arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com"
      },
      "Action": "sts:AssumeRoleWithWebIdentity",
      "Condition": {
        "StringEquals": {
          "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
          "token.actions.githubusercontent.com:sub": "repo:you/support-agent:environment:production"
        }
      }
    }
  ]
}
`

export const workflow = raw`
# .github/workflows/ship.yml
name: ship
on:
  push:
    branches: [main]

permissions:
  id-token: write      # ← lets the job request a GitHub OIDC token
  contents: read

env:
  AWS_REGION: us-east-1
  ECR_REPO: support-agent

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v10
      - run: uv sync --locked
      - run: uv run pytest -q
      - name: Offline evals — the quality gate
        run: uv run python -m evals.run --suite regression --min-score 0.85
        env:
          ANTHROPIC_API_KEY: \${{ secrets.EVAL_ANTHROPIC_API_KEY }}

  build:
    needs: test
    runs-on: ubuntu-24.04-arm          # native ARM runner → fast arm64 builds
    outputs:
      image: \${{ steps.meta.outputs.image }}
    steps:
      - uses: actions/checkout@v7
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-build-push
          aws-region: \${{ env.AWS_REGION }}
      - id: ecr
        uses: aws-actions/amazon-ecr-login@v2
      - id: meta
        run: echo "image=\${{ steps.ecr.outputs.registry }}/\${{ env.ECR_REPO }}:\${{ github.sha }}" >> "$GITHUB_OUTPUT"
      - uses: docker/setup-buildx-action@v4
      - uses: docker/build-push-action@v7
        with:
          push: true
          platforms: linux/arm64
          tags: \${{ steps.meta.outputs.image }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy-staging:
    needs: build
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - uses: actions/checkout@v7
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy-staging
          aws-region: \${{ env.AWS_REGION }}
      - id: td
        uses: aws-actions/amazon-ecs-render-task-definition@v1
        with:
          task-definition: deploy/taskdef.staging.json
          container-name: api
          image: \${{ needs.build.outputs.image }}
      - uses: aws-actions/amazon-ecs-deploy-task-definition@v2
        with:
          task-definition: \${{ steps.td.outputs.task-definition }}
          cluster: agents-staging
          service: support-agent
          wait-for-service-stability: true
      - uses: astral-sh/setup-uv@v10
      - name: Smoke test + evals against the LIVE staging URL
        run: |
          curl -fsS https://staging.agent.example.com/health
          uv sync --locked
          uv run python -m evals.live --base-url https://staging.agent.example.com \
            --suite regression --min-score 0.85

  deploy-prod:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production            # ← required reviewers = a human clicks "Approve"
    steps:
      - uses: actions/checkout@v7
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: arn:aws:iam::123456789012:role/gha-deploy-prod
          aws-region: \${{ env.AWS_REGION }}
      - id: td
        uses: aws-actions/amazon-ecs-render-task-definition@v1
        with:
          task-definition: deploy/taskdef.prod.json
          container-name: api
          image: \${{ needs.build.outputs.image }}
      - uses: aws-actions/amazon-ecs-deploy-task-definition@v2
        with:
          task-definition: \${{ steps.td.outputs.task-definition }}
          cluster: agents-prod
          service: support-agent       # this service uses the CANARY strategy (below)
          wait-for-service-stability: true
`

export const canary = raw`
# Switch the prod service to ECS's built-in canary strategy:
# 10% of traffic to the new revision, wait 15 min, then 100%. A firing alarm → automatic rollback.
aws ecs update-service --cluster agents-prod --service support-agent \
  --deployment-configuration '{
    "strategy": "CANARY",
    "canaryConfiguration": { "canaryPercent": 10.0, "canaryBakeTimeInMinutes": 15 },
    "bakeTimeInMinutes": 10,
    "alarms": { "alarmNames": ["Api5xx", "AgentEvalScoreLow"], "enable": true, "rollback": true }
  }'
# Note: blue/green, linear and canary need the service's load balancer configured with an
# alternate target group + listener rule ("advancedConfiguration"). See the ECS docs.
`

export const lambdaDocker = raw`
# Dockerfile for Lambda: same FastAPI app, plus the Lambda Web Adapter extension
FROM public.ecr.aws/docker/library/python:3.13-slim
COPY --from=public.ecr.aws/awsguru/aws-lambda-adapter:1.1.0 /lambda-adapter /opt/extensions/lambda-adapter
ENV AWS_LWA_PORT=8000 \
    AWS_LWA_READINESS_CHECK_PATH=/health \
    AWS_LWA_INVOKE_MODE=response_stream
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
# Then: create the function from this ECR image, timeout up to 900 s,
# and a Function URL with InvokeMode RESPONSE_STREAM.
`

export const bedrockCall = raw`
# Calling Claude through Amazon Bedrock with boto3's Converse API (IAM auth — no API key!)
import os, boto3

bedrock = boto3.client("bedrock-runtime", region_name="us-east-1")
MODEL_ID = os.environ["BEDROCK_MODEL_ID"]   # copy the exact model / inference-profile ID
                                            # from the Bedrock console (e.g. a "global." profile)
resp = bedrock.converse_stream(
    modelId=MODEL_ID,
    system=[{"text": "You are a friendly support agent for Acme."}],
    messages=[{"role": "user", "content": [{"text": "Where is my order #1234?"}]}],
    inferenceConfig={"maxTokens": 1024},
)
for event in resp["stream"]:
    if "contentBlockDelta" in event:
        print(event["contentBlockDelta"]["delta"].get("text", ""), end="", flush=True)
`

export const agentcoreApp = raw`
# agent_app.py — wrap the SAME agent loop for AgentCore Runtime
from bedrock_agentcore.runtime import BedrockAgentCoreApp
from app.agent import run_agent_stream      # your loop from "Build an agent from scratch"

app = BedrockAgentCoreApp()

@app.entrypoint
async def invoke(payload, context):
    # Each session_id gets its own isolated microVM that stays warm between turns
    async for chunk in run_agent_stream(context.session_id, payload["prompt"]):
        yield chunk                          # async generator → streamed back to the caller

if __name__ == "__main__":
    app.run()                                # serves POST /invocations + GET /ping on :8080
`

export const agentcoreCliNew = raw`
# The AgentCore CLI (Node 20+, uv)
npm install -g @aws/agentcore

agentcore create            # wizard: pick a framework template (Strands, LangGraph, …) or bring your code
cd my-project
agentcore dev               # run locally, hot reload
agentcore deploy            # builds the image + provisions Runtime (and memory, gateway… you added) via CDK
agentcore invoke            # talk to the deployed agent
agentcore logs              # stream runtime logs
agentcore add memory        # add more AgentCore pieces, then deploy again
`

export const agentcoreCliOld = raw`
# Older Python "starter toolkit" flow (you'll still see it in many tutorials)
pip install bedrock-agentcore bedrock-agentcore-starter-toolkit
agentcore configure -e agent_app.py      # writes .bedrock_agentcore.yaml, sets up ECR + IAM role
agentcore launch                         # builds in CodeBuild (ARM64), deploys to Runtime
agentcore invoke '{"prompt": "Where is my order #1234?"}'
# ⚠️ Both CLIs are called "agentcore" — uninstall the old one if you switch.
`

export const agentcoreInvoke = raw`
# Calling the deployed agent from your own backend (boto3)
import json, uuid, boto3

client = boto3.client("bedrock-agentcore", region_name="us-east-1")
resp = client.invoke_agent_runtime(
    agentRuntimeArn="arn:aws:bedrock-agentcore:us-east-1:123456789012:runtime/support_agent-AbCd123",
    runtimeSessionId=str(uuid.uuid4()) + "-user-42",   # ≥ 33 chars; reuse it for the same conversation
    payload=json.dumps({"prompt": "Where is my order #1234?"}),
)
for line in resp["response"].iter_lines():
    if line:
        print(line.decode())
`
