# 🤖 AI Agents Notes

A highly visual, blog-style field guide for learning AI agents end to end, from "what is an LLM?" through RAG, vector search and agent memory, to evaluating, securing, optimising and deploying production agents on Hostinger and AWS.

**Live:** https://ai-agents-notes.vercel.app  ·  deployed on Vercel, every push to `main` redeploys automatically.

Built with React + Vite + TypeScript + Tailwind, with isometric SVG illustrations, interactive step-through flows, animated agent traces and charts.

## Chapters

**Part 1 — 🌱 Foundations**
1. 🧠 LLMs in plain English · _40 min_
2. 🤖 What is an AI agent? · _23 min_
3. 🫀 Anatomy of an agent · _26 min_

**Part 2 — 🧱 Building Blocks**
4. ✍️ Prompt & context engineering · _43 min_
5. 🛠️ Tools, function calling & MCP · _58 min_
6. 🗄️ Memory & RAG · _36 min_
7. 💭 Reasoning models & thinking · _40 min_

**Part 3 — 🔎 RAG & Memory**
8. 📚 RAG from first principles · _31 min_
9. 🏭 Ingestion: from raw docs to an index · _44 min_
10. 🧭 Vector search, deep dive · _36 min_
11. 🎯 Retrieval, reranking & context assembly · _43 min_
12. 🧠 Agent memory in depth · _45 min_

**Part 4 — 🛠️ Building Agents**
13. 🧩 Agent design patterns · _42 min_
14. 🔨 Build an agent from scratch · _62 min_
15. 👥 Multi-agent systems · _38 min_
16. 🖥️ Computer-use & browser agents · _46 min_
17. 🎙️ Voice & realtime agents · _45 min_

**Part 5 — 🧰 Frameworks**
18. 🗺️ The agent framework landscape · _42 min_
19. 🧪 One agent, seven frameworks · _37 min_

**Part 6 — 🔬 Quality**
20. 📏 Evaluating agents: offline & online · _52 min_
21. 🏆 Agent benchmarks · _25 min_
22. 🔭 Observability & tracing · _33 min_

**Part 7 — 🏭 Production**
23. 🛡️ Security & guardrails · _59 min_
24. ⚡ Optimising cost, latency & quality · _50 min_
25. 🎯 Fine-tuning & RL for agents · _63 min_
26. 🏗️ Production architecture · _61 min_

**Part 8 — 🚀 Ship It**
27. 🐳 Deploy: Docker & a Hostinger VPS · _54 min_
28. ☁️ Deploy: AWS · _41 min_
29. 🏁 Capstone: zero to production · _39 min_
30. 📖 Glossary · _18 min_

Every chapter ends with a ✅ **Production best practices** checklist (Must / Do / Avoid), and the capstone rolls them into one production-readiness review.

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
