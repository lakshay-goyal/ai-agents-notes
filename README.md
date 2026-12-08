# 🤖 AI Agents Notes

A highly visual, blog-style field guide for learning AI agents end to end, from "what is an LLM?" to evaluating, securing, optimising and deploying production agents on Hostinger and AWS.

Built with React + Vite + TypeScript + Tailwind, with isometric SVG illustrations, interactive step-through flows, animated agent traces and charts.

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
