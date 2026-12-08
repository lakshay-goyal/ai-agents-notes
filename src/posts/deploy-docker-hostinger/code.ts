import { raw } from './raw'

export const appMain = raw`
# app/main.py — the agent service from "Build an agent from scratch", wrapped in FastAPI
import json
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.agent import run_agent_stream   # your agent loop (yields text chunks)
from app.deps import db_ping, redis_ping

app = FastAPI(title="support-agent")

class ChatRequest(BaseModel):
    session_id: str
    message: str

@app.get("/health")            # liveness: "is the process alive?" (cheap, no I/O)
async def health():
    return {"status": "ok"}

@app.get("/ready")             # readiness: "can I actually serve?" (checks deps)
async def ready():
    return {"db": await db_ping(), "redis": await redis_ping()}

@app.post("/chat")
async def chat(req: ChatRequest):
    async def events():
        async for chunk in run_agent_stream(req.session_id, req.message):
            yield f"data: {json.dumps({'delta': chunk})}\n\n"   # one SSE event per chunk
        yield "data: [DONE]\n\n"
    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},  # tell nginx: don't buffer
    )
`

export const dockerfileUv = raw`
# syntax=docker/dockerfile:1
# ───────────── Stage 1: build the virtualenv ─────────────
FROM python:3.13-slim AS builder

# uv: a very fast Python package manager (pin a version you've tested)
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /uvx /bin/
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=0

WORKDIR /app

# 1) Dependencies only → this layer is cached until uv.lock changes
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    uv sync --locked --no-install-project --no-dev

# 2) Now your code (changes every commit, so it comes last)
COPY . /app
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev

# ───────────── Stage 2: the small runtime image ─────────────
FROM python:3.13-slim AS runtime

# A non-root user: if someone breaks in, they are NOT root
RUN groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid app --no-create-home app

WORKDIR /app
COPY --from=builder --chown=app:app /app /app

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

USER app
EXPOSE 8000

# Docker marks the container "unhealthy" if this fails 3× in a row
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3).status == 200 else 1)"]

# --proxy-headers: trust X-Forwarded-* from Caddy/nginx so request.url is https://
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", \
     "--workers", "2", "--proxy-headers", "--forwarded-allow-ips", "*", \
     "--timeout-graceful-shutdown", "30"]
`

export const dockerfilePip = raw`
FROM python:3.13-slim

RUN groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid app --no-create-home app

WORKDIR /app
ENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1

COPY requirements.txt .
RUN pip install -r requirements.txt     # cached until requirements.txt changes

COPY --chown=app:app . .
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=3)"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "*"]
`

export const dockerignore = raw`
# .dockerignore — keep the build context small AND keep secrets out of the image
.git
.venv
__pycache__/
*.pyc
.pytest_cache/
.env
.env.*
!.env.example
data/
evals/results/
node_modules/
`

export const buildRun = raw`
# Build an image from the Dockerfile in this folder and tag it
docker build -t support-agent:dev .

# Run it: map port 8000, pass secrets from a file at RUNTIME (not build time)
docker run --rm -p 8000:8000 --env-file .env support-agent:dev

# In another terminal
curl -s localhost:8000/health          # {"status":"ok"}
docker ps                              # STATUS shows "(healthy)" after ~30 s
docker image ls support-agent          # how big is it?
`

export const compose = raw`
# compose.yaml — the whole stack, one command: docker compose up -d
name: support-agent

x-app: &app                        # shared settings for api + worker (YAML anchor)
  image: ghcr.io/you/support-agent:\${IMAGE_TAG:-latest}
  env_file: .env                   # secrets live in .env on the server, never in the image
  restart: unless-stopped          # come back after crashes AND after a reboot
  depends_on:
    db:    { condition: service_healthy }
    redis: { condition: service_healthy }
  logging:
    driver: json-file
    options: { max-size: "10m", max-file: "5" }   # don't let logs fill the disk

services:
  api:
    <<: *app
    ports:
      - "127.0.0.1:8000:8000"      # ONLY localhost: the proxy reaches it, the internet can't
    stop_grace_period: 30s         # let in-flight streams finish on deploy

  worker:
    <<: *app
    command: ["python", "-m", "app.worker"]
    healthcheck:
      disable: true                # worker has no HTTP port

  db:
    image: postgres:17
    restart: unless-stopped
    environment:
      POSTGRES_USER: agent
      POSTGRES_DB: agent
      POSTGRES_PASSWORD: \${POSTGRES_PASSWORD:?set POSTGRES_PASSWORD in .env}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U agent -d agent"]
      interval: 10s
      retries: 5

  redis:
    image: redis:8-alpine
    restart: unless-stopped
    command: ["redis-server", "--appendonly", "yes"]   # persist the queue to disk
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      retries: 5

volumes:
  pgdata:
  redisdata:
`

export const envExample = raw`
# .env.example — commit THIS file (no real values). Copy to .env on each machine.
ANTHROPIC_API_KEY=sk-ant-...
MODEL=claude-sonnet-5-5
POSTGRES_PASSWORD=change-me
DATABASE_URL=postgresql://agent:change-me@db:5432/agent
REDIS_URL=redis://redis:6379/0
LOG_LEVEL=info
IMAGE_TAG=latest
`

export const composeCmds = raw`
docker compose up -d --build     # build (if needed) and start everything in the background
docker compose ps                # status + health of every service
docker compose logs -f api       # follow the api logs (Ctrl+C to stop following)
docker compose exec db psql -U agent   # a shell inside a running container
docker compose down              # stop + remove containers (volumes are KEPT)
docker compose down -v           # ⚠️ also deletes volumes = your database. Careful!
`

export const sshKeys = raw`
# On YOUR laptop — create a modern key pair (press Enter for the default path, set a passphrase)
ssh-keygen -t ed25519 -C "you@laptop"

# Print the PUBLIC key and paste it into hPanel → VPS → Settings → SSH keys
cat ~/.ssh/id_ed25519.pub

# First login as root (IP from the hPanel VPS overview)
ssh root@203.0.113.42
`

export const newUser = raw`
# On the VPS, as root: update everything first
apt update && apt -y full-upgrade

# Create a normal user with sudo rights
adduser deploy
usermod -aG sudo deploy

# Copy root's authorized SSH key to the new user
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy

# Test in a NEW terminal before going further:  ssh deploy@203.0.113.42
`

export const hardenSsh = raw`
# /etc/ssh/sshd_config.d/99-hardening.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
`

export const hardenSshCmds = raw`
sudo nano /etc/ssh/sshd_config.d/99-hardening.conf   # paste the 4 lines above
sudo sshd -t && sudo systemctl reload ssh            # validate config, then reload

# Automatic security updates + ban IPs that brute-force SSH
sudo apt install -y unattended-upgrades fail2ban
sudo dpkg-reconfigure -plow unattended-upgrades
`

export const ufw = raw`
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow OpenSSH          # port 22 — do this BEFORE enabling or you lock yourself out
sudo ufw allow 80/tcp           # HTTP (needed for Let's Encrypt + redirect to HTTPS)
sudo ufw allow 443/tcp          # HTTPS
sudo ufw allow 443/udp          # HTTP/3 (Caddy speaks it)
sudo ufw enable
sudo ufw status verbose
`

export const installDocker = raw`
# Official Docker apt repository (Ubuntu 24.04 "noble")
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] \
https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
  | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Let "deploy" run docker without sudo (log out and back in afterwards)
sudo usermod -aG docker deploy
docker run --rm hello-world
`

export const cloneRun = raw`
# As deploy, on the VPS
sudo mkdir -p /srv/support-agent && sudo chown deploy:deploy /srv/support-agent
cd /srv/support-agent
git clone https://github.com/you/support-agent.git .     # private repo? use a deploy key

cp .env.example .env
nano .env                 # paste real keys here — this file never leaves the server
chmod 600 .env            # only you can read it

docker compose pull       # or: docker compose up -d --build to build on the server
docker compose up -d
docker compose ps
curl -s localhost:8000/health
`

export const caddyfile = raw`
# /srv/support-agent/Caddyfile — that's the WHOLE config. HTTPS is automatic.
agent.example.com {
    encode zstd gzip

    reverse_proxy api:8000 {
        flush_interval -1          # stream SSE tokens immediately (Caddy also does this for text/event-stream)
        health_uri /health
    }

    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains"
        X-Content-Type-Options nosniff
        -Server
    }
    log
}
`

export const caddyCompose = raw`
# add to compose.yaml → services:
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports:                         # the ONLY container that is public, and we say so explicitly
      - "0.0.0.0:80:80"
      - "0.0.0.0:443:443"
      - "0.0.0.0:443:443/udp"      # HTTP/3
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data           # ⚠️ certificates live here — keep this volume!
      - caddy_config:/config
    depends_on: [api]

# and under volumes:
  caddy_data:
  caddy_config:
`

export const nginxConf = raw`
# /etc/nginx/sites-available/agent.conf  (nginx installed on the host, api on 127.0.0.1:8000)

# ── Protect your LLM bill: max 10 chat requests per minute per IP (burst of 5) ──
limit_req_zone $binary_remote_addr zone=chat:10m rate=10r/m;

# WebSocket support: forward "Upgrade" when the client asks for it,
# otherwise send an empty Connection header so upstream keepalive still works
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      '';
}

upstream agent_api {
    server 127.0.0.1:8000;
    keepalive 32;
}

server {
    listen 80;
    server_name agent.example.com;
    # certbot --nginx will add the 443 server block + redirect for you
    client_max_body_size 20m;          # allow file uploads to the agent

    location / {
        proxy_pass http://agent_api;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # ── The SSE / streaming bits ──────────────────────────────
        proxy_buffering off;           # send each token as soon as it arrives
        proxy_cache off;
        gzip off;                      # compression would buffer the stream
        proxy_read_timeout 600s;       # agents can think for minutes (default is 60s!)
        proxy_send_timeout 600s;
        # (the app also sends "X-Accel-Buffering: no" — nginx reads it from the upstream response)
    }

    location = /chat {                 # the expensive endpoint gets a rate limit
        limit_req zone=chat burst=5 nodelay;
        limit_req_status 429;
        proxy_pass http://agent_api;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_buffering off;
        gzip off;
        proxy_read_timeout 600s;
    }
}
`

export const nginxCmds = raw`
sudo apt install -y nginx certbot python3-certbot-nginx
sudo ln -s /etc/nginx/sites-available/agent.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Get a free Let's Encrypt certificate and auto-configure HTTPS + redirect
sudo certbot --nginx -d agent.example.com --redirect -m you@example.com --agree-tos

# Renewal is automatic (systemd timer) — prove it works:
sudo certbot renew --dry-run
`

export const dnsCheck = raw`
# After adding the A record, check it from your laptop
dig +short agent.example.com          # should print 203.0.113.42
dig +short AAAA agent.example.com     # IPv6 if you added an AAAA record
curl -I http://agent.example.com      # 308 redirect to https (Caddy) once it's up
`

export const logsCmds = raw`
docker compose logs -f --tail=200 api           # live logs from one service
docker compose logs --since=1h worker | grep -i error
docker stats                                    # live CPU / RAM per container
docker system df                                # what is eating my disk?
docker image prune -af --filter "until=168h"    # delete images older than a week
journalctl -u docker --since today              # the Docker daemon's own logs
`

export const backupScript = raw`
#!/usr/bin/env bash
# /srv/support-agent/backup.sh — nightly: dump Postgres, ship it OFF the box, prove it ran
set -euo pipefail
cd /srv/support-agent
source ./backup.env            # RESTIC_REPOSITORY, RESTIC_PASSWORD, AWS_* keys for B2/S3/R2, HC_URL
trap 'curl -fsS -m 10 --retry 3 "$HC_URL/fail" > /dev/null' ERR   # tell the dead-man switch we failed

STAMP=$(date +%F_%H%M)
mkdir -p backups
docker compose exec -T db pg_dump -U agent -d agent --format=custom \
  > "backups/agent_$STAMP.dump"
find backups -name '*.dump' -mtime +7 -delete      # keep a week locally for fast restores

# Off-site, encrypted, de-duplicated: the dumps + secrets + TLS certs + compose files
restic backup backups/ .env Caddyfile compose.yaml \
  /var/lib/docker/volumes/support-agent_caddy_data/_data \
  --tag nightly
restic forget --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune

curl -fsS -m 10 --retry 3 "$HC_URL" > /dev/null    # "I ran OK" → healthchecks.io stays green
`

export const cronLine = raw`
# crontab -e  (as root, because it reads the Docker volume dir) — every night at 03:17
17 3 * * * /srv/support-agent/backup.sh >> /var/log/agent-backup.log 2>&1

# One-time setup of the off-site repository (Backblaze B2 / S3 / Cloudflare R2 all speak S3)
restic -r s3:https://s3.eu-central-003.backblazeb2.com/agent-backups init
`

export const restoreDrill = raw`
#!/usr/bin/env bash
# restore-drill.sh — run monthly. A backup you have never restored is a hope, not a backup.
set -euo pipefail
source /srv/support-agent/backup.env
WORK=$(mktemp -d)
restic restore latest --target "$WORK" --include backups/        # 1. pull from OFF-SITE, not local disk
DUMP=$(ls -t "$WORK"/srv/support-agent/backups/*.dump | head -1)

docker run -d --name restore-test -e POSTGRES_PASSWORD=x postgres:17   # 2. a throwaway database
until docker exec restore-test pg_isready -U postgres; do sleep 1; done
docker exec restore-test createdb -U postgres agent
docker exec -i restore-test pg_restore -U postgres -d agent --no-owner < "$DUMP"

# 3. sanity check: does the data look like production?
docker exec restore-test psql -U postgres -d agent -tAc "select count(*) from conversations"
docker rm -f restore-test && rm -rf "$WORK"
echo "✅ restore drill passed — write down how long it took (that's your real RTO)"
`

export const updateCmds = raw`
# The simple update (a few seconds of downtime while the api restarts)
cd /srv/support-agent
git pull
docker compose pull api worker
docker compose up -d --no-deps api worker   # only recreate what changed
docker image prune -f

# Rollback = run the previous tag
IMAGE_TAG=sha-1a2b3c4 docker compose up -d --no-deps api worker
`

export const rolloutCmds = raw`
# Zero-downtime-ish with the docker-rollout plugin (github.com/wowu/docker-rollout)
# Requirements: the api service must NOT publish a fixed host port (no "ports:") and
# must have a healthcheck; the proxy reaches it by service name on the Docker network.
docker rollout api          # start new container → wait healthy → stop old one
`

export const ghaWorkflow = raw`
# .github/workflows/deploy.yml
name: test-build-deploy

on:
  push:
    branches: [main]

permissions:
  contents: read
  packages: write          # push images to GitHub Container Registry (ghcr.io)

concurrency:
  group: deploy-production
  cancel-in-progress: false   # never kill a deploy halfway

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: astral-sh/setup-uv@v10
      - run: uv sync --locked
      - run: uv run pytest -q
      - name: Offline evals (fast subset) — fail the build if quality drops
        run: uv run python -m evals.run --suite smoke --min-score 0.85
        env:
          ANTHROPIC_API_KEY: \${{ secrets.ANTHROPIC_API_KEY }}

  build:
    needs: test
    runs-on: ubuntu-latest
    outputs:
      tag: sha-\${{ github.sha }}
    steps:
      - uses: actions/checkout@v7
      - uses: docker/setup-buildx-action@v4
      - uses: docker/login-action@v4
        with:
          registry: ghcr.io
          username: \${{ github.actor }}
          password: \${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v7
        with:
          push: true
          tags: |
            ghcr.io/\${{ github.repository }}:sha-\${{ github.sha }}
            ghcr.io/\${{ github.repository }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max
          sbom: true                  # attach a software bill of materials
          provenance: mode=max        # attach signed build provenance (who/what built it)
      - name: Scan the image — fail on fixable HIGH/CRITICAL CVEs
        run: |
          docker run --rm aquasec/trivy:latest image \
            --severity HIGH,CRITICAL --ignore-unfixed --exit-code 1 \
            --username \${{ github.actor }} --password \${{ secrets.GITHUB_TOKEN }} \
            ghcr.io/\${{ github.repository }}:sha-\${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production        # optional: require a manual approval in GitHub
    steps:
      - name: Deploy over SSH
        uses: appleboy/ssh-action@v1
        with:
          host: \${{ secrets.VPS_HOST }}
          username: deploy
          key: \${{ secrets.VPS_SSH_KEY }}
          script: |
            set -e
            cd /srv/support-agent
            git pull --ff-only
            echo "\${{ secrets.GHCR_READ_TOKEN }}" | docker login ghcr.io -u \${{ github.actor }} --password-stdin
            export IMAGE_TAG=\${{ needs.build.outputs.tag }}
            docker compose pull api worker
            docker compose up -d --no-deps api worker
            docker image prune -f
      - name: Smoke test the live site
        run: |
          for i in $(seq 1 20); do
            curl -fsS https://agent.example.com/health && exit 0
            sleep 3
          done
          echo "health check failed" && exit 1
`

export const hostingerAction = raw`
# Alternative: Hostinger's own action deploys via the Hostinger API + Docker Manager
      - uses: hostinger/deploy-on-vps@v2
        with:
          api-key: \${{ secrets.HOSTINGER_API_KEY }}
          virtual-machine: \${{ vars.HOSTINGER_VM_ID }}
          project-name: support-agent
          environment-variables: |
            ANTHROPIC_API_KEY=\${{ secrets.ANTHROPIC_API_KEY }}
            POSTGRES_PASSWORD=\${{ secrets.POSTGRES_PASSWORD }}
`

export const smokeTests = raw`
BASE=https://agent.example.com

# 1. Is it alive? Is it ready (db + redis reachable)?
curl -fsS $BASE/health
curl -fsS $BASE/ready

# 2. Is HTTPS valid and HTTP redirected?
curl -sI http://agent.example.com | head -1        # HTTP/1.1 308 Permanent Redirect
curl -svo /dev/null $BASE 2>&1 | grep -E "expire date|issuer"

# 3. Does streaming actually stream? (-N = no buffering in curl)
curl -N -X POST $BASE/chat \
  -H 'content-type: application/json' \
  -d '{"session_id":"smoke-1","message":"What is your refund policy?"}'
# You should see data: {...} lines appear one by one — not all at once at the end.

# 4. Are the private ports really private? (run from your laptop — should time out/refuse)
nc -vz -w 3 203.0.113.42 5432
nc -vz -w 3 203.0.113.42 8000
`

export const loadTest = raw`
// load.js — run with:  k6 run load.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 5 },    // warm up
    { duration: '2m',  target: 20 },   // 20 concurrent "users"
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_failed:   ['rate<0.01'],   // < 1% errors
    http_req_duration: ['p(95)<15000'], // full agent answer under 15 s for 95%
  },
};

export default function () {
  const res = http.post('https://agent.example.com/chat',
    JSON.stringify({ session_id: \`load-\${__VU}-\${__ITER}\`, message: 'Where is my order #1234?' }),
    { headers: { 'content-type': 'application/json' }, timeout: '120s' });
  check(res, { 'status 200': (r) => r.status === 200, 'has DONE': (r) => r.body.includes('[DONE]') });
  sleep(1);
}
`

export const loadTestQuick = raw`
# Quick-and-dirty: 200 requests, 20 at a time, against the cheap endpoint
oha -n 200 -c 20 https://agent.example.com/health
# Meanwhile, on the VPS, watch the containers sweat:
docker stats
`

export const onlineEval = raw`
# evals/live_smoke.py — run your golden dataset against the LIVE deployment
import asyncio, json, statistics, time, httpx
from evals.graders import grade   # same graders as your offline evals (see the Evaluation chapter)

BASE = "https://agent.example.com"

async def ask(client, case):
    t0, text = time.perf_counter(), ""
    async with client.stream("POST", f"{BASE}/chat",
                             json={"session_id": f"eval-{case['id']}", "message": case["input"]}) as r:
        async for line in r.aiter_lines():
            if line.startswith("data: ") and line != "data: [DONE]":
                text += json.loads(line[6:])["delta"]
    return {"id": case["id"], "latency": time.perf_counter() - t0, **grade(case, text)}

async def main():
    cases = [json.loads(l) for l in open("evals/golden.jsonl")][:30]
    async with httpx.AsyncClient(timeout=120) as client:
        sem = asyncio.Semaphore(5)                    # be gentle with prod
        async def run(c):
            async with sem:
                return await ask(client, c)
        results = await asyncio.gather(*(run(c) for c in cases))
    score = statistics.mean(r["score"] for r in results)
    p95 = sorted(r["latency"] for r in results)[int(len(results) * 0.95) - 1]
    print(f"score={score:.2f}  p95_latency={p95:.1f}s")
    assert score >= 0.85, "live quality dropped below the bar!"

asyncio.run(main())
`

export const staticBuild = raw`
# On your laptop, in this notes app
npm run build            # → creates dist/ (index.html + assets/)
ls dist                  # index.html  assets/  ...

# Zip it to upload through hPanel's File Manager
cd dist && zip -r ../notes-site.zip . && cd ..
`

export const htaccess = raw`
# public_html/.htaccess — optional niceties for a static Vite build on Apache/LiteSpeed
# Hash routing (#/post/...) means NO rewrite rules are needed for deep links.

# Force HTTPS
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

# Hashed assets never change → cache for a year; index.html → always revalidate
<IfModule mod_headers.c>
  <FilesMatch "\.(js|css|woff2|svg|png|webp)$">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </FilesMatch>
  <FilesMatch "index\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>
</IfModule>
`

export const rsyncStatic = raw`
# Or deploy from the terminal (Hostinger shared plans include SSH access; port is usually 65002)
npm run build
rsync -avz --delete -e "ssh -p 65002" dist/ u123456789@your-server-ip:~/domains/notes.example.com/public_html/
`

export const pinnedDockerfile = raw`
# Pin the base image by DIGEST, not just by tag. "python:3.13-slim" is a moving
# target (it's rebuilt for every patch); a digest is one exact, immutable image.
#   docker buildx imagetools inspect python:3.13-slim   → prints the digest
FROM python:3.13-slim@sha256:<digest-from-the-command-above> AS runtime

# Let Renovate or Dependabot open a PR when a new digest ships, so you get
# security patches deliberately (CI + evals run) instead of by surprise.
`

export const dhiDockerfile = raw`
# Even smaller attack surface: a hardened, distroless-style runtime image.
# Build stage uses the "-dev" variant (has a shell + package tools),
# runtime stage has no shell and no package manager — nothing for an attacker to use.
#   docker login dhi.io      (Docker Hardened Images: free; check the catalog for tags)
FROM dhi.io/python:3.13-dev AS builder
# ... same uv sync steps as before ...

FROM dhi.io/python:3.13 AS runtime
WORKDIR /app
COPY --from=builder /app /app
ENV PATH="/app/.venv/bin:$PATH"
# DHI runtime images already run as a non-root user.
# ⚠️ No shell → HEALTHCHECK must use exec form (python -c ...), and
#    "docker exec -it api bash" won't work. Debug with: docker debug api
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
`

export const composeHardened = raw`
# compose.prod.yaml — layered on top:  docker compose -f compose.yaml -f compose.prod.yaml up -d
services:
  api: &locked
    read_only: true                      # root filesystem is read-only…
    tmpfs: ["/tmp:size=64m"]             # …except a small scratch dir in RAM
    cap_drop: [ALL]                      # drop every Linux capability (uvicorn needs none on :8000)
    security_opt: ["no-new-privileges:true"]   # setuid binaries can't escalate
    init: true                           # tiny init as PID 1: reaps zombies, forwards SIGTERM
    pids_limit: 256                      # a fork bomb hits a wall, not your server
    deploy:
      resources:
        limits:   { cpus: "1.5", memory: 1g }   # a leaky agent gets OOM-killed ALONE…
        reservations: { memory: 256m }          # …instead of taking Postgres down with it
    networks: [edge, backend]

  worker:
    <<: *locked
    deploy:
      resources:
        limits: { cpus: "1.0", memory: 1g }

  db:
    deploy: { resources: { limits: { memory: 2g } } }
    networks: [backend]
  redis:
    deploy: { resources: { limits: { memory: 512m } } }
    networks: [backend]
  caddy:
    networks: [edge]       # the proxy must share a network with api

networks:
  edge: {}                 # the proxy + api live here (and it has internet egress for the LLM API)
  backend:
    internal: true         # db + redis: NO route to the internet at all
`

export const composeSecrets = raw`
# compose.yaml — secrets as files, mounted read-only at /run/secrets/<name>
services:
  api:
    secrets: [anthropic_api_key, pg_password]
    environment:
      ANTHROPIC_API_KEY_FILE: /run/secrets/anthropic_api_key   # app reads the file at startup
  db:
    secrets: [pg_password]
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/pg_password          # official image supports *_FILE

secrets:
  anthropic_api_key: { file: ./secrets/anthropic_api_key.txt }  # chmod 600, git-ignored
  pg_password:       { file: ./secrets/pg_password.txt }
# Why bother? Files don't show up in "docker inspect", in /proc/<pid>/environ,
# or in a crash reporter that helpfully dumps os.environ.
`

export const sopsSecrets = raw`
# Encrypted .env committed to git with SOPS + age: diffs are reviewable, values aren't readable
age-keygen -o ~/.config/sops/age/keys.txt                 # once; back the private key up!
sops --encrypt --age age1yourpublickey... \
     --input-type dotenv --output-type dotenv .env > .env.enc
git add .env.enc                                           # safe to commit

# On the server (the age private key lives ONLY there and on your laptop)
sops --decrypt --input-type dotenv --output-type dotenv .env.enc > .env && chmod 600 .env
docker compose up -d
`

export const opSecrets = raw`
# Secrets manager style: the server holds one scoped token, values are fetched at start-up
# 1Password — .env.tpl contains references, not values:
#   ANTHROPIC_API_KEY=op://prod-agent/anthropic/credential
op run --env-file=.env.tpl -- docker compose up -d

# Doppler / Infisical work the same way:
doppler run -- docker compose up -d
`

export const fail2banJail = raw`
# /etc/fail2ban/jail.local — ban IPs that keep failing SSH logins
[DEFAULT]
bantime  = 1h
findtime = 10m
maxretry = 5
bantime.increment = true          # repeat offenders get longer bans

[sshd]
enabled = true
backend = systemd                 # read sshd's logs from the journal (Ubuntu 24.04)

# sudo systemctl enable --now fail2ban && sudo fail2ban-client status sshd
`

export const unattendedConf = raw`
# /etc/apt/apt.conf.d/52unattended-upgrades-local — security patches every night
Unattended-Upgrade::Automatic-Reboot "true";          # kernel patches need a reboot…
Unattended-Upgrade::Automatic-Reboot-Time "04:30";    # …at a quiet hour (restart: unless-stopped brings the stack back)
Unattended-Upgrade::Remove-Unused-Kernel-Packages "true";
Unattended-Upgrade::Mail "you@example.com";           # optional: needs a working mailer

# Check what it would do:  sudo unattended-upgrade --dry-run --debug
# Note: by default only the Ubuntu *security* pocket is included. Docker's own apt repo
# is NOT — upgrade Docker deliberately (sudo apt upgrade docker-ce …) during a maintenance window.
`

export const daemonJson = raw`
# Safer defaults for EVERY container on this host (daemon.json is strict JSON: no comments)
#   log-driver local      → compressed, rotated logs by default (no disk-filling)
#   live-restore          → containers keep running while dockerd restarts / upgrades
#   default-network-opts  → forgot "127.0.0.1:" in ports? new bridge networks still bind to localhost
sudo tee /etc/docker/daemon.json > /dev/null <<'EOF'
{
  "log-driver": "local",
  "log-opts": { "max-size": "20m", "max-file": "5" },
  "live-restore": true,
  "default-network-opts": {
    "bridge": { "com.docker.network.bridge.host_binding_ipv4": "127.0.0.1" }
  }
}
EOF
sudo systemctl restart docker
# Publish public ports explicitly where you mean it, e.g. caddy: "0.0.0.0:443:443".
# Existing networks keep their old options: docker compose down && up -d to recreate them.
`

export const dockerUserRules = raw`
# Belt and braces: Docker-published ports skip ufw, but they DO pass the DOCKER-USER chain.
# Drop everything arriving on the public interface (eth0) for containers except 80/443.
sudo iptables -I DOCKER-USER -i eth0 -j DROP
sudo iptables -I DOCKER-USER -i eth0 -p tcp -m conntrack --ctorigdstport 443 -j RETURN
sudo iptables -I DOCKER-USER -i eth0 -p udp -m conntrack --ctorigdstport 443 -j RETURN
sudo iptables -I DOCKER-USER -i eth0 -p tcp -m conntrack --ctorigdstport 80  -j RETURN
sudo iptables -I DOCKER-USER -m conntrack --ctstate ESTABLISHED,RELATED -j RETURN
# (-I inserts at the top, so the last line runs first.) Persist with iptables-persistent,
# or use the community "ufw-docker" helper that writes equivalent rules for you.
`

export const swapfile = raw`
# A small swap file: a memory spike slows things down instead of OOM-killing Postgres
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swap.conf && sudo sysctl --system
`

export const blueGreen = raw`
# Health-gated deploy with rollback, in plain bash (works with docker-rollout too)
set -euo pipefail
NEW=sha-$1; OLD=$(cat .deployed-tag 2>/dev/null || echo latest)

IMAGE_TAG=$NEW docker compose pull api worker
IMAGE_TAG=$NEW docker rollout api                   # new container → healthy? → old one drained
IMAGE_TAG=$NEW docker compose up -d --no-deps worker   # workers: finish job, then restart

for i in $(seq 1 20); do                            # smoke test through the REAL proxy
  if curl -fsS https://agent.example.com/ready > /dev/null; then
    echo "$NEW" > .deployed-tag; echo "✅ $NEW live"; exit 0
  fi
  sleep 3
done
echo "❌ $NEW unhealthy — rolling back to $OLD"
IMAGE_TAG=$OLD docker rollout api && IMAGE_TAG=$OLD docker compose up -d --no-deps worker
exit 1
`
