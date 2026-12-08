# 🤖 AI Agents Notes

A highly visual, blog-style field guide for learning AI agents end to end, from "what is an LLM?" to evaluating, securing, optimising and deploying production agents on Hostinger and AWS.

**Live:** https://ai-agents-notes.vercel.app  ·  deployed on Vercel, every push to `main` redeploys automatically.

Built with React + Vite + TypeScript + Tailwind, with isometric SVG illustrations, interactive step-through flows, animated agent traces and charts.

## Chapters

**Part 1 — 🌱 Foundations**
1. 🧠 LLMs in plain English · _25 min_
2. 🤖 What is an AI agent? · _14 min_
3. 🫀 Anatomy of an agent · _15 min_

**Part 2 — 🧱 Building Blocks**
4. ✍️ Prompt & context engineering · _27 min_
5. 🛠️ Tools, function calling & MCP · _30 min_
6. 🗄️ Memory & RAG · _30 min_
7. 💭 Reasoning models & thinking · _27 min_

**Part 3 — 🛠️ Building Agents**
8. 🧩 Agent design patterns · _27 min_
9. 🔨 Build an agent from scratch · _42 min_
10. 👥 Multi-agent systems · _22 min_
11. 🖥️ Computer-use & browser agents · _29 min_
12. 🎙️ Voice & realtime agents · _29 min_

**Part 4 — 🧰 Frameworks**
13. 🗺️ The agent framework landscape · _24 min_
14. 🧪 One agent, seven frameworks · _30 min_

**Part 5 — 🔬 Quality**
15. 📏 Evaluating agents: offline & online · _32 min_
16. 🏆 Agent benchmarks · _18 min_
17. 🔭 Observability & tracing · _20 min_

**Part 6 — 🏭 Production**
18. 🛡️ Security & guardrails · _37 min_
19. ⚡ Optimising cost, latency & quality · _29 min_
20. 🎯 Fine-tuning & RL for agents · _32 min_
21. 🏗️ Production architecture · _39 min_

**Part 7 — 🚀 Ship It**
22. 🐳 Deploy: Docker & a Hostinger VPS · _37 min_
23. ☁️ Deploy: AWS · _21 min_
24. 🏁 Capstone: zero to production · _20 min_
25. 📖 Glossary · _12 min_

## Run it

```bash
npm install
npm run dev        # → http://localhost:5173
```

Production build: `npm run build` → static files in `dist/`. Uses hash routing, so `dist/` can be uploaded to any static host (Hostinger, S3, Netlify…) without server config.

## Structure

| Path | What |
|---|---|
| `src/content/posts.ts` | The list of chapters and parts |
| `src/posts/<slug>/` | One folder per chapter |
| `src/components/iso/` | Isometric 3D SVG library (blocks, orbs, connectors, robots…) |
| `src/components/blog/` | Callouts, code blocks, quizzes, tables… |
| `src/components/interactive/` | FlowPlayer, ChatTrace, Pipeline |
| `src/pages/KitPage.tsx` | Live demo of every component: open `/#/kit` |
| `AUTHORING.md` | How chapters are written |
