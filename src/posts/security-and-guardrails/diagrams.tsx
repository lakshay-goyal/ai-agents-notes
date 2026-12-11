import { useState } from 'react'

/* -------------------------------------------------------------------------- */
/*  RAG data-flow diagram (DFD) with trust boundaries and optional controls    */
/* -------------------------------------------------------------------------- */

const INK = 'var(--color-ink)'
const MUTED = 'var(--color-muted)'
const LINE = 'var(--color-line-strong)'

function Entity({ x, y, w, h, label, sub }: { x: number; y: number; w: number; h: number; label: string; sub?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="var(--color-blue-soft)" stroke="var(--color-blue)" strokeWidth={2} />
      <text x={x + w / 2} y={y + h / 2 - (sub ? 4 : -4)} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK}>
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize={11} fill={MUTED}>
          {sub}
        </text>
      )}
    </g>
  )
}

function Process({ x, y, w, h, label, sub }: { x: number; y: number; w: number; h: number; label: string; sub?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={18} fill="var(--color-accent-soft)" stroke="var(--color-accent)" strokeWidth={2} />
      <text x={x + w / 2} y={y + h / 2 - (sub ? 4 : -4)} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK}>
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontSize={11} fill={MUTED}>
          {sub}
        </text>
      )}
    </g>
  )
}

function Store({ x, y, w, label }: { x: number; y: number; w: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={44} fill="var(--color-yellow-soft)" stroke="none" />
      <line x1={x} y1={y} x2={x + w} y2={y} stroke="var(--color-yellow-ink)" strokeWidth={2} />
      <line x1={x} y1={y + 44} x2={x + w} y2={y + 44} stroke="var(--color-yellow-ink)" strokeWidth={2} />
      <text x={x + w / 2} y={y + 27} textAnchor="middle" fontSize={14} fontWeight={600} fill={INK}>
        {label}
      </text>
    </g>
  )
}

function Flow({ d, label, lx, ly }: { d: string; label: string; lx: number; ly: number }) {
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={1.6} markerEnd="url(#dfd-arrow)" />
      <text x={lx} y={ly} textAnchor="middle" fontSize={11} fill={MUTED} fontStyle="italic">
        {label}
      </text>
    </g>
  )
}

function Boundary({ x, y1, y2, label, lx, ly }: { x: number; y1: number; y2: number; label: string; lx: number; ly: number }) {
  return (
    <g>
      <line x1={x} y1={y1} x2={x} y2={y2} stroke="var(--color-red)" strokeWidth={2} strokeDasharray="7 5" />
      <text x={lx} y={ly} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--color-red)">
        {label}
      </text>
    </g>
  )
}

function Control({ x, y, w, label }: { x: number; y: number; w: number; label: string }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - 13} width={w} height={26} rx={13} fill="var(--color-green)" />
      <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--color-on-solid)">
        🛡 {label}
      </text>
    </g>
  )
}

export function RagDfd() {
  const [secured, setSecured] = useState(false)
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          onClick={() => setSecured(false)}
          className={`rounded-full border px-3 py-1 ${!secured ? 'border-accent bg-accent text-on-solid' : 'border-line-strong bg-card'}`}
        >
          Raw RAG
        </button>
        <button
          type="button"
          onClick={() => setSecured(true)}
          className={`rounded-full border px-3 py-1 ${secured ? 'border-accent bg-accent text-on-solid' : 'border-line-strong bg-card'}`}
        >
          With one control per attack path
        </button>
      </div>
      <svg viewBox="0 0 900 400" className="w-full rounded-2xl bg-paper" role="img" aria-label="Data flow diagram of a RAG app: employee, retriever, vector DB, LLM, ingestion and bank documents, with three trust boundaries and the controls placed on each path.">
        <defs>
          <marker id="dfd-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={INK} />
          </marker>
        </defs>

        {/* lanes */}
        <text x={20} y={30} fontSize={12} fontWeight={700} fill={MUTED}>
          QUESTION PATH (every request)
        </text>
        <text x={20} y={238} fontSize={12} fontWeight={700} fill={MUTED}>
          INGESTION PATH (once, when the index is built)
        </text>
        <line x1={10} y1={205} x2={890} y2={205} stroke={LINE} strokeDasharray="2 6" />

        {/* question path */}
        <Entity x={20} y={70} w={130} h={56} label="Employee" sub="asks a question" />
        <Process x={330} y={70} w={140} h={56} label="Retriever" sub="similarity search" />
        <Process x={570} y={70} w={120} h={56} label="LLM" sub="writes the answer" />
        <Entity x={770} y={70} w={115} h={56} label="Employee" sub="reads the answer" />

        <Flow d="M 150 98 L 326 98" label="query" lx={200} ly={90} />
        <Flow d="M 470 98 L 566 98" label="context" lx={518} ly={90} />
        <text x={518} y={118} textAnchor="middle" fontSize={10} fill={MUTED}>
          query + chunks
        </text>
        <Flow d="M 690 98 L 766 98" label="answer" lx={706} ly={90} />

        {/* ingestion path */}
        <Store x={20} y={290} w={130} label="Bank documents" />
        <Process x={190} y={284} w={120} h={56} label="Ingestion" sub="load · split · embed" />
        <Store x={350} y={290} w={110} label="Vector DB" />

        <Flow d="M 150 312 L 186 312" label="raw docs" lx={150} ly={282} />
        <Flow d="M 310 312 L 346 312" label="chunks" lx={328} ly={282} />
        <Flow d="M 405 288 L 405 130" label="top-k chunks" lx={448} ly={182} />

        {/* trust boundaries */}
        <Boundary x={245} y1={45} y2={165} label="TB1 · user input" lx={245} ly={180} />
        <Boundary x={178} y1={255} y2={385} label="TB2 · documents" lx={110} ly={378} />
        <Boundary x={730} y1={45} y2={165} label="TB3 · output" lx={730} ly={180} />

        {secured && (
          <g>
            <Control x={245} y={148} w={130} label="Jailbreak gate" />
            <Control x={250} y={362} w={170} label="PII mask + role labels" />
            <Control x={520} y={232} w={200} label="Metadata filter (role, level)" />
            <Control x={518} y={48} w={140} label="Delimiter fencing" />
            <Control x={760} y={148} w={170} label="Output rails: facts + policy" />
          </g>
        )}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        <span>▭ external entity</span>
        <span>▢ process (rounded)</span>
        <span>═ data store (two lines)</span>
        <span>→ labelled data flow</span>
        <span className="text-red">┆ trust boundary (dashed)</span>
      </div>
    </div>
  )
}
