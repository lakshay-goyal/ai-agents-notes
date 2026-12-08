# Authoring guide — how chapters are written

This app is a **visual blog** of personal notes for learning AI agents end-to-end.
The reader is smart but **new to AI engineering**. Every chapter must be:

1. **Simple** — plain English, short sentences, define every term the first time (use `<Term>`), analogies everywhere.
2. **Visual** — something to look at every ~3-4 paragraphs: isometric scenes, step-through flows, traces, pipelines, charts, tables.
3. **Playful** — friendly tone, emojis in headings, quizzes, "explain like I'm 5" boxes.
4. **Deep & correct** — simple wording does NOT mean shallow. Cover what a production engineer needs. Use real, current (late-2026) APIs, tools and numbers, and cite sources (link to docs/papers/repos).

---

## File layout

```
src/posts/<slug>/index.tsx     ← default-exported React component = the chapter body
src/posts/<slug>/*.tsx          ← optional helper components / big scenes / data for that chapter
src/content/posts.ts            ← registry (title, subtitle, emoji, part, minutes). Don't rename slugs.
src/kit.ts                      ← import EVERYTHING from here: import { Section, IsoScene } from '@/kit'
src/pages/KitPage.tsx           ← live demo of every component → open http://localhost:5173/#/kit
```

The page layout already renders the title, subtitle, emoji, reading time, sidebar, table of contents, "mark as read" and prev/next.
**Your component renders only the body** (starting with `<Lead>`).

## Chapter skeleton

```tsx
import { Lead, Section, Callout, Figure, IsoScene, IsoBlock, KeyTakeaways, Quiz, PostLink } from '@/kit'

export default function Post() {
  return (
    <>
      <Lead>One or two sentences: what you'll learn and why it matters.</Lead>
      <p>…</p>

      <Section id="big-idea" emoji="💡">The big idea</Section>   {/* h2 — feeds the table of contents */}
      <p>…</p>
      <h3>A smaller heading</h3>
      …
      <Quiz question="…" options={[…]} />
      <KeyTakeaways items={[…]} />
      <p>Next up: <PostLink to="tools-and-mcp" /></p>
    </>
  )
}
```

Plain `<p>`, `<ul>`, `<ol>`, `<h3>`, `<strong>`, `<code>`, `<a>`, `<blockquote>` are auto-styled.

## Components (all from `@/kit`)

### Text
| Component | Use |
|---|---|
| `<Lead>` | Opening paragraph (big text). |
| `<Section id emoji>` | Chapter section (h2). `id` must be unique kebab-case. |
| `<Term tip="…">word</Term>` | Hover tooltip to define jargon. |
| `<Badge color>` | Small pill label. |
| `<Callout type title?>` | `tip` `info` `note` `warn` `danger` `analogy` `eli5` `pro` `research`. Children can include `<p>`, lists, code. |
| `<PostLink to="slug">` | Link to another chapter (auto title if no children). |

### Layout
| Component | Use |
|---|---|
| `<Figure caption wide? title? bare?>` | Card around any visual. `wide` breaks out of the text column on large screens. |
| `<CardGrid cols={2\|3\|4}>` + `<InfoCard icon title color>` | Grid of concept cards. |
| `<CompareTable columns rows highlightCol? caption?>` | Comparison tables (cells may be JSX). |
| `<Steps>` + `<Step title>` | Numbered how-to timeline. |
| `<StatRow stats=[{value,label,hint}]>` | Big headline numbers. |
| `<Tabs tabs=[{label, content}]>` | Tabbed content. |
| `<Reveal title>` | Collapsible "go deeper" section. |
| `<KeyTakeaways items>` | End-of-chapter summary (always include one). |
| `<BestPractices groups=[{label, icon?, items:[{level:'must'\|'do'\|'avoid', title, detail?}]}] title?>` | Production-readiness checklist, grouped. **Every chapter has one**, in a `production-checklist` section just before Key takeaways. |
| `<Quiz question options=[{text, correct?, why?}]>` | 1-3 per chapter. |

### Code
| Component | Use |
|---|---|
| `<CodeBlock code lang title? highlight? caption?>` | langs: `python typescript tsx javascript json yaml bash docker nginx toml ini hcl diff sql markdown go text`. Pass code as a template string. **Escape backticks and `${`** inside template strings (`\``, `\${`). |
| `<CodeTabs tabs=[{label, lang, code, title?}]>` | Same idea in several languages/frameworks. |

### Interactive
| Component | Use |
|---|---|
| `<FlowPlayer steps title? autoPlay?>{({isActive, isDim, step}) => <IsoScene>…</IsoScene>}</FlowPlayer>` | Step-through explainer: each step lists `active` ids; your scene highlights/dims things. **The best way to explain a process.** |
| `<ChatTrace messages title?>` | Animated agent transcript. roles: `system user assistant thought tool_call tool_result final error guardrail`; optional `name`, `meta`. |
| `<Pipeline stages=[{icon,title,desc,color,detail}] caption?>` | Horizontal flow of stages; click for detail. |

### Isometric 3D (SVG) — the signature visual style
World axes: **x → down-right**, **y → down-left**, **z → up**. 1 unit ≈ one grid tile. `IsoScene` auto-fits & depth-sorts, and draws all labels on top.

| Component | Key props |
|---|---|
| `<IsoScene unit? maxHeight? label>` | Canvas. `unit` = px per tile (default 44). `label` = accessible description. |
| `<IsoPlatform x y w d h? color?>` | Thin floor slab to group things (always drawn underneath). |
| `<IsoGrid x y cols rows>` | Dotted floor grid. |
| `<IsoBlock x y z? w? d? h? color icon? label? sublabel? labelPos? topText? glass? active? dim? float? onClick? title?>` | The workhorse cube/box. `icon` = emoji on top. `topText` = text painted on the top face. |
| `<IsoCylinder x y z? r? h? rings?>` | Cylinders (x,y = centre). |
| `<IsoOrb x y z? r? icon?>` | Glowing sphere — great for "the LLM". |
| `<IsoConnector from={[x,y,z]} to={[x,y,z]} route? via? color? packets? duration? bidirectional? arrow? dashed? label? active? dim?>` | Pipes with animated data packets. `route="elbow-x"\|"elbow-y"` for L-shapes. |
| `<IsoLabel x y z text sub? variant="pill\|plain\|dark" dy?>` | Floating label anywhere. |
| `<IsoText x y z text size? axis="x\|y">` | Text lying flat on the floor. |
| Presets: `IsoAgent` (robot), `IsoServer` (rack, `units`), `IsoDatabase`, `IsoPerson`, `IsoCloud` (`icon`), `IsoDocs` (`count`) | all take `x y z? s? (scale) color? label? active? dim? float?` |

Colours: `violet blue orange aqua yellow pink green red slate ink paper white` or any hex.

**Tips for good scenes**
- Put objects on an `IsoPlatform` with `z={0.25}` (the platform height) so they sit on it.
- Leave ~1 tile between objects so labels don't collide. Default label is under the front corner; use `labelPos="top"` for tall stacks.
- Connector endpoints are 3D points — aim at object centres at mid-height (e.g. `[x+0.5, y+0.5, 0.6]`).
- Use `active` / `dim` (or `isActive(id)` / `isDim(id)` inside FlowPlayer) to tell a story.
- Objects with the same `x − y` sit in the same screen column, so their labels stack on top of each other. Spread labelled objects so `x − y` differs by ≥ 2–3 between neighbours (pills are wide).
- Keep scenes to ≤ ~15 objects. Several small scenes > one giant one.
- Always check the result in the browser (see below) — fix overlaps.

### Charts (Recharts)
```tsx
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, tooltipProps, legendProps } from '@/kit'
```
Rules: colours from `SERIES` in fixed order (`SERIES[0]`, `SERIES[1]`, …), one y-axis only, `<Legend {...legendProps}/>` when ≥ 2 series, always a `<Tooltip {...tooltipProps}/>`, bars `radius={[4,4,0,0]}`, lines `strokeWidth={2}`. If numbers are illustrative (not measured), say so in the subtitle.

## Writing style
- Write like a friendly senior engineer explaining to a smart friend over coffee.
- Start each concept with **why it matters**, then **what it is** (analogy), then **how it works** (visual), then **how to do it** (code), then **gotchas** (warn/pro callouts).
- Prefer short paragraphs (2–4 sentences). Use lists.
- Code must be realistic and runnable-looking, with comments. Prefer Python (most common for agents); add TypeScript where useful.
- Model names: use current ones — Anthropic `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`; check others' current names via research rather than guessing.
- Cite sources with real links (docs, papers, repos, engineering blogs) — e.g. a "📚 Further reading" list at the end.

## Checking your work
- Dev server: `http://localhost:5173/#/post/<slug>` (if not running: `npx vite --port <free port>`).
- Typecheck: `npx tsc -p tsconfig.app.json --noEmit` (must pass with zero errors).
- Screenshot: `node scripts/shot.mjs "http://localhost:5173/#/post/<slug>" screenshots/<slug>.png 1440 true` then look at it (crop tall images with python PIL into ~1600px slices).
