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
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"              # HTTP/3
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
        proxy_set_header Connection "";               # keep upstream connections alive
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
        add_header X-Accel-Buffering no;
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
# /srv/support-agent/backup.sh — nightly Postgres dump, keep 14 days
set -euo pipefail
cd /srv/support-agent
STAMP=$(date +%F_%H%M)
mkdir -p backups
docker compose exec -T db pg_dump -U agent -d agent --format=custom \
  > "backups/agent_$STAMP.dump"
find backups -name '*.dump' -mtime +14 -delete
# Optional: copy off-box (S3, Backblaze B2, another server) — a backup on the
# same disk is not a backup. e.g.: rclone copy backups remote:agent-backups
`

export const cronLine = raw`
# crontab -e  (as deploy) — run every night at 03:17
17 3 * * * /srv/support-agent/backup.sh >> /srv/support-agent/backups/backup.log 2>&1

# Restore test (do this once, for real!)
docker compose exec -T db pg_restore -U agent -d agent --clean < backups/agent_2026-12-08_0317.dump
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
