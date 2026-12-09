import { useMemo, useState, type ReactNode } from 'react'

/* -------------------------------------------------------------------------- */
/*  Shared bits                                                               */
/* -------------------------------------------------------------------------- */

const COLORS = { billing: '#257de0', pets: '#f47230', code: '#00b894', weather: '#f2a600', query: '#ec4647', accent: '#6a4ce2' }

function Toggle<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full border border-line bg-paper p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${value === o.id ? 'bg-accent text-on-solid shadow-sm' : 'text-ink-soft hover:bg-card'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Card({ title, children, footer }: { title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  return (
    <figure className="not-prose my-10 lg:-mx-8 2xl:-mx-16">
      <div className="rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6">
        <div className="mb-4 font-display text-lg font-semibold text-ink">{title}</div>
        {children}
      </div>
      {footer && <figcaption className="mx-auto mt-3 max-w-2xl text-center text-sm text-muted">{footer}</figcaption>}
    </figure>
  )
}

/* -------------------------------------------------------------------------- */
/*  1. Semantic space: cosine vs dot vs L2, with/without normalisation         */
/* -------------------------------------------------------------------------- */

type Pt = { id: string; x: number; y: number; group: keyof typeof COLORS; lx?: number; ly?: number; anchor?: 'start' | 'middle' | 'end' }

const DOCS: Pt[] = [
  { id: 'refund', x: 1.15, y: 0.08, group: 'billing', ly: 18 },
  { id: 'chargeback', x: 0.62, y: 0.36, group: 'billing', ly: -10, lx: -6, anchor: 'end' },
  { id: 'invoice', x: 0.78, y: 0.8, group: 'billing', ly: -10 },
  { id: 'duplicate payment (long doc)', x: 1.95, y: 0.72, group: 'billing', ly: 20, anchor: 'end', lx: 8 },
  { id: 'cat', x: -0.55, y: 0.95, group: 'pets' },
  { id: 'kitten', x: -0.38, y: 0.66, group: 'pets', lx: -9, ly: 4, anchor: 'end' },
  { id: 'vet appointment', x: -0.85, y: 1.3, group: 'pets' },
  { id: 'TypeError', x: 0.75, y: -1.25, group: 'code' },
  { id: 'stack trace', x: 0.2, y: -0.8, group: 'code', lx: -9, ly: 4, anchor: 'end' },
  { id: 'python bug', x: 0.62, y: -0.9, group: 'code', lx: 9, ly: 4, anchor: 'start' },
  { id: 'weather', x: -1.3, y: -0.4, group: 'weather' },
  { id: 'rain tomorrow', x: -1.75, y: -0.62, group: 'weather' },
]
const QUERIES: Pt[] = [
  { id: '“I was charged twice”', x: 0.55, y: 0.2, group: 'query' },
  { id: '“my kitten is sick”', x: -0.3, y: 0.5, group: 'query' },
  { id: '“script crashes”', x: 0.3, y: -0.55, group: 'query' },
]
type Metric = 'cosine' | 'dot' | 'l2'

export function SemanticSpace() {
  const [qi, setQi] = useState(0)
  const [metric, setMetric] = useState<Metric>('cosine')
  const [norm, setNorm] = useState(false)

  const S = 115
  const W = 560
  const H = 360
  const ox = W / 2
  const oy = H / 2
  const tx = (x: number) => ox + x * S
  const ty = (y: number) => oy - y * S
  const unit = (p: Pt): Pt => {
    const n = Math.hypot(p.x, p.y)
    return { ...p, x: p.x / n, y: p.y / n }
  }
  const docs = norm ? DOCS.map(unit) : DOCS
  const q = norm ? unit(QUERIES[qi]) : QUERIES[qi]

  const ranked = useMemo(() => {
    const score = (d: Pt) => {
      const dot = d.x * q.x + d.y * q.y
      if (metric === 'dot') return dot
      if (metric === 'cosine') return dot / (Math.hypot(d.x, d.y) * Math.hypot(q.x, q.y))
      return Math.hypot(d.x - q.x, d.y - q.y)
    }
    return docs
      .map((d) => ({ d, s: score(d) }))
      .sort((a, b) => (metric === 'l2' ? a.s - b.s : b.s - a.s))
  }, [docs, q, metric])
  const top = ranked.slice(0, 3).map((r) => r.d.id)

  return (
    <Card
      title="Play with a tiny 2-D meaning space"
      footer="Illustrative 2-D toy: real embeddings have 256–3,072 dimensions, but the geometry is the same. Try “I was charged twice” with each metric, then flip on normalisation."
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Toggle value={String(qi)} options={QUERIES.map((qq, i) => ({ id: String(i), label: qq.id }))} onChange={(v) => setQi(Number(v))} />
        <Toggle
          value={metric}
          options={[
            { id: 'cosine', label: 'cosine' },
            { id: 'dot', label: 'dot product' },
            { id: 'l2', label: 'L2 distance' },
          ]}
          onChange={setMetric}
        />
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink-soft">
          <input type="checkbox" checked={norm} onChange={(e) => setNorm(e.target.checked)} style={{ accentColor: COLORS.accent }} />
          normalise to unit length
        </label>
      </div>
      <div className="grid gap-5 md:grid-cols-[1fr_230px]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-2xl bg-paper" role="img" aria-label="2-D scatter of words with a query and its nearest neighbours">
          {/* axes */}
          <line x1={0} y1={oy} x2={W} y2={oy} stroke="var(--color-line-strong)" />
          <line x1={ox} y1={0} x2={ox} y2={H} stroke="var(--color-line-strong)" />
          {norm && <circle cx={ox} cy={oy} r={S} fill="none" stroke="var(--color-line-strong)" strokeDasharray="4 4" />}
          {/* rays for cosine/dot: direction is what matters */}
          {metric !== 'l2' &&
            docs.map((d) => (
              <line key={'r' + d.id} x1={ox} y1={oy} x2={tx(d.x)} y2={ty(d.y)} stroke={COLORS[d.group]} strokeOpacity={top.includes(d.id) ? 0.55 : 0.12} strokeWidth={top.includes(d.id) ? 2 : 1} />
            ))}
          {metric !== 'l2' && <line x1={ox} y1={oy} x2={tx(q.x)} y2={ty(q.y)} stroke={COLORS.query} strokeWidth={2.5} />}
          {/* L2: radius around query */}
          {metric === 'l2' && <circle cx={tx(q.x)} cy={ty(q.y)} r={ranked[2].s * S} fill={COLORS.query} fillOpacity={0.06} stroke={COLORS.query} strokeDasharray="5 4" />}
          {/* neighbour links */}
          {ranked.slice(0, 3).map((r, i) => (
            <g key={'n' + r.d.id}>
              <line x1={tx(q.x)} y1={ty(q.y)} x2={tx(r.d.x)} y2={ty(r.d.y)} stroke={COLORS.accent} strokeWidth={2} strokeDasharray="2 3" />
              <circle cx={tx(r.d.x)} cy={ty(r.d.y)} r={11} fill="none" stroke={COLORS.accent} strokeWidth={2} />
              <text x={tx(r.d.x) + 9} y={ty(r.d.y) - 9} fontSize={10} fontWeight={700} fill={COLORS.accent}>
                #{i + 1}
              </text>
            </g>
          ))}
          {docs.map((d) => (
            <g key={d.id}>
              <circle cx={tx(d.x)} cy={ty(d.y)} r={5.5} fill={COLORS[d.group]} />
              <text x={tx(d.x) + (d.lx ?? 0)} y={ty(d.y) + (d.ly ?? 17)} fontSize={10.5} textAnchor={d.anchor ?? 'middle'} fill="var(--color-ink-soft)">
                {d.id}
              </text>
            </g>
          ))}
          <path d={`M ${tx(q.x)} ${ty(q.y) - 9} l 3 6 7 1 -5 5 1 7 -6 -3 -6 3 1 -7 -5 -5 7 -1 z`} fill={COLORS.query} />
          <circle cx={ox} cy={oy} r={3} fill="var(--color-ink)" />
          <text x={ox + 5} y={oy + 13} fontSize={9.5} fill="var(--color-muted)">
            origin
          </text>
        </svg>
        <div className="text-sm">
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">
            Ranking by {metric === 'l2' ? 'L2 (lower = closer)' : metric === 'dot' ? 'dot product (higher)' : 'cosine (higher)'}
          </div>
          <ol className="space-y-1.5">
            {ranked.slice(0, 6).map((r, i) => (
              <li key={r.d.id} className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${i < 3 ? 'bg-accent-soft font-semibold text-ink' : 'text-ink-soft'}`}>
                <span className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: COLORS[r.d.group] }} />
                  {r.d.id}
                </span>
                <span className="font-mono text-xs">{r.s.toFixed(3)}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            {norm
              ? 'All vectors have length 1, so cosine, dot and L2 now agree on the order. This is why most stacks normalise once and use the cheapest metric.'
              : metric === 'dot'
                ? 'Dot product rewards long vectors: the “long doc” jumps to #1 even if it is less on-topic.'
                : metric === 'l2'
                  ? 'L2 measures straight-line distance, so a vector pointing the right way but much longer drops out of the top 3.'
                  : 'Cosine looks only at the angle (the rays). Length is ignored.'}
          </p>
        </div>
      </div>
    </Card>
  )
}

/* -------------------------------------------------------------------------- */
/*  2. IVF explorer: nlist clusters, nprobe slider                             */
/* -------------------------------------------------------------------------- */

function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CENTROIDS = [
  [90, 80],
  [250, 70],
  [420, 90],
  [110, 240],
  [280, 220],
  [440, 250],
] as const
const CL_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#6a4ce2']
const IVF_Q = [263.8, 139.1] as const
const nearestC = (x: number, y: number) => {
  let best = 0
  let bd = Infinity
  CENTROIDS.forEach(([cx, cy], i) => {
    const d = Math.hypot(cx - x, cy - y)
    if (d < bd) {
      bd = d
      best = i
    }
  })
  return best
}

const IVF_POINTS = (() => {
  const r = rng(7)
  const pts: { x: number; y: number; c: number }[] = []
  CENTROIDS.forEach(([cx, cy]) => {
    for (let k = 0; k < 24; k++) {
      const a = r() * Math.PI * 2
      const rad = Math.sqrt(r()) * 62
      const x = cx + Math.cos(a) * rad
      const y = cy + Math.sin(a) * rad
      if (Math.hypot(x - IVF_Q[0], y - IVF_Q[1]) < 24) continue
      if (x < 8 || x > 512 || y < 8 || y > 312) continue
      pts.push({ x, y, c: nearestC(x, y) })
    }
  })
  pts.push({ x: 266.2, y: 150.9, c: nearestC(266.2, 150.9) }) // the true nearest neighbour, just across the border
  return pts
})()

export function IvfExplorer() {
  const [nprobe, setNprobe] = useState(1)
  const order = useMemo(
    () =>
      CENTROIDS.map(([cx, cy], i) => ({ i, d: Math.hypot(cx - IVF_Q[0], cy - IVF_Q[1]) }))
        .sort((a, b) => a.d - b.d)
        .map((o) => o.i),
    [],
  )
  const probed = new Set(order.slice(0, nprobe))
  const scanned = IVF_POINTS.filter((p) => probed.has(p.c))
  const nn = IVF_POINTS.reduce((b, p) => (Math.hypot(p.x - IVF_Q[0], p.y - IVF_Q[1]) < Math.hypot(b.x - IVF_Q[0], b.y - IVF_Q[1]) ? p : b))
  const found = probed.has(nn.c)
  const cells: ReactNode[] = []
  for (let gx = 0; gx < 520; gx += 13) {
    for (let gy = 0; gy < 320; gy += 13) {
      const c = nearestC(gx + 6.5, gy + 6.5)
      cells.push(<rect key={`${gx}-${gy}`} x={gx} y={gy} width={13} height={13} fill={CL_COLORS[c]} opacity={probed.has(c) ? 0.14 : 0.04} />)
    }
  }

  return (
    <Card title="IVF: only search the closest few clusters" footer="Illustrative. Each coloured region is one IVF list (a Voronoi cell around a centroid ◆). The ★ query sits near a border, so its true nearest neighbour (ringed) lives in the second-closest cluster.">
      <div className="grid gap-5 md:grid-cols-[1fr_240px]">
        <svg viewBox="0 0 520 320" className="w-full rounded-2xl bg-paper" role="img" aria-label="IVF clusters with a query point; probed clusters are highlighted">
          {cells}
          {IVF_POINTS.map((p, i) => (
            <circle key={i} cx={p.x} cy={p.y} r={3.4} fill={CL_COLORS[p.c]} opacity={probed.has(p.c) ? 0.95 : 0.25} />
          ))}
          {CENTROIDS.map(([cx, cy], i) => (
            <g key={i}>
              <rect x={cx - 7} y={cy - 7} width={14} height={14} transform={`rotate(45 ${cx} ${cy})`} fill={CL_COLORS[i]} stroke="var(--color-ink)" strokeWidth={1.5} />
              {probed.has(i) && <line x1={IVF_Q[0]} y1={IVF_Q[1]} x2={cx} y2={cy} stroke="var(--color-ink)" strokeOpacity={0.35} strokeDasharray="3 3" />}
            </g>
          ))}
          <circle cx={nn.x} cy={nn.y} r={9} fill="none" stroke={found ? '#008a17' : '#ec4647'} strokeWidth={2.5} />
          <path d={`M ${IVF_Q[0]} ${IVF_Q[1] - 10} l 3.3 6.6 7.7 1.1 -5.5 5.5 1.1 7.7 -6.6 -3.3 -6.6 3.3 1.1 -7.7 -5.5 -5.5 7.7 -1.1 z`} fill="var(--color-red)" stroke="#fff" strokeWidth={1} />
        </svg>
        <div className="flex flex-col gap-4 text-sm">
          <label className="block">
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-ink">
                <code>nprobe</code> (clusters searched)
              </span>
              <span className="font-mono font-semibold text-accent">{nprobe}</span>
            </div>
            <input type="range" min={1} max={6} value={nprobe} onChange={(e) => setNprobe(Number(e.target.value))} className="mt-2 w-full cursor-pointer" style={{ accentColor: COLORS.accent }} />
            <div className="text-xs text-muted">
              <code>nlist</code> = 6 clusters here (thousands in real life)
            </div>
          </label>
          <div className="rounded-xl bg-paper p-3">
            <div className="text-xs font-bold uppercase tracking-wide text-muted">Vectors compared</div>
            <div className="font-mono text-2xl font-semibold text-ink">
              {scanned.length} <span className="text-sm text-muted">/ {IVF_POINTS.length}</span>
            </div>
            <div className="text-xs text-muted">{Math.round((scanned.length / IVF_POINTS.length) * 100)}% of the work of brute force</div>
          </div>
          <div className={`rounded-xl p-3 text-sm font-semibold ${found ? 'bg-green-soft text-green' : 'bg-red-soft text-red'}`}>
            {found ? '✓ True nearest neighbour found' : '✕ Missed the true nearest neighbour'}
          </div>
          <p className="text-xs leading-relaxed text-muted">More probes = higher recall, more latency. The art is the smallest nprobe that hits your recall target.</p>
        </div>
      </div>
    </Card>
  )
}

/* -------------------------------------------------------------------------- */
/*  3. Product quantization, drawn                                            */
/* -------------------------------------------------------------------------- */

const PQ_VEC = [0.12, -0.4, 0.33, 0.9, 0.05, -0.2, -0.7, 0.44, 0.18, 0.02, -0.15, 0.61]
const PQ_CODES = [17, 203, 88, 4]
const SUB_COLORS = ['#257de0', '#f47230', '#00b894', '#6a4ce2']

export function PqDiagram() {
  return (
    <Card title="Product quantization in one picture" footer="Toy numbers: 12 dims, 4 sub-vectors. Real example: 1,024 dims × 4 bytes = 4 KB → 64 sub-vectors × 1 byte = 64 bytes (64× smaller).">
      <div className="space-y-5 text-sm">
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">① Original vector — 12 floats × 4 bytes = 48 bytes</div>
          <div className="flex flex-wrap gap-1.5">
            {PQ_VEC.map((v, i) => (
              <div key={i} className="flex h-10 w-14 items-center justify-center rounded-md font-mono text-xs text-white" style={{ background: SUB_COLORS[Math.floor(i / 3)] }}>
                {v.toFixed(2)}
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">② Split into m = 4 sub-vectors; each has its own codebook of 256 centroids (learned with k-means)</div>
          <div className="grid gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((g) => (
              <div key={g} className="rounded-xl border-2 p-2.5" style={{ borderColor: SUB_COLORS[g] }}>
                <div className="font-mono text-xs text-ink-soft">[{PQ_VEC.slice(g * 3, g * 3 + 3).map((v) => v.toFixed(2)).join(', ')}]</div>
                <div className="mt-1.5 text-xs text-muted">
                  nearest of 256 centroids in codebook {g + 1} → <strong className="text-ink">#{PQ_CODES[g]}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">③ Store only the centroid ids — 4 × 1 byte = 4 bytes (12× smaller)</div>
          <div className="flex gap-1.5">
            {PQ_CODES.map((c, g) => (
              <div key={g} className="flex h-10 w-16 items-center justify-center rounded-md font-mono text-sm font-bold text-white" style={{ background: SUB_COLORS[g] }}>
                {c}
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            At query time you precompute a small table: distance from each query sub-vector to all 256 centroids of its codebook. Then the distance to
            any stored vector is just 4 table look-ups added together (<em>asymmetric distance computation</em>). Super fast, but approximate.
          </p>
        </div>
      </div>
    </Card>
  )
}

/* -------------------------------------------------------------------------- */
/*  4. Late interaction (ColBERT) MaxSim grid                                  */
/* -------------------------------------------------------------------------- */

const Q_TOK = ['refund', 'window', 'EU']
const D_TOK = ['Customers', 'in', 'Europe', 'may', 'return', 'items', 'within', '30', 'days']
const SIM = [
  [0.21, 0.05, 0.12, 0.1, 0.71, 0.33, 0.18, 0.2, 0.15],
  [0.08, 0.06, 0.05, 0.12, 0.22, 0.1, 0.58, 0.41, 0.64],
  [0.31, 0.09, 0.88, 0.07, 0.11, 0.08, 0.06, 0.04, 0.05],
]

export function MaxSimGrid() {
  const maxes = SIM.map((row) => Math.max(...row))
  return (
    <Card title="Late interaction: every query token finds its best match" footer="Illustrative similarities. ColBERT stores one small vector per document token; at query time each query token takes its MAX similarity over the doc tokens, and those maxima are summed.">
      <div className="overflow-x-auto">
        <table className="mx-auto border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th />
              {D_TOK.map((t) => (
                <th key={t} className="px-1 pb-1 font-mono font-medium text-ink-soft">
                  {t}
                </th>
              ))}
              <th className="pl-3 text-left font-semibold text-accent">MaxSim</th>
            </tr>
          </thead>
          <tbody>
            {SIM.map((row, r) => (
              <tr key={r}>
                <td className="pr-2 text-right font-mono font-semibold text-ink">{Q_TOK[r]}</td>
                {row.map((v, c) => (
                  <td
                    key={c}
                    className={`h-9 w-12 rounded-md text-center font-mono ${v === maxes[r] ? 'font-bold text-white ring-2 ring-ink' : 'text-ink-soft'}`}
                    style={{ background: `rgba(106,76,226,${0.08 + v * 0.85})` }}
                  >
                    {v.toFixed(2)}
                  </td>
                ))}
                <td className="pl-3 font-mono font-semibold text-accent">{maxes[r].toFixed(2)}</td>
              </tr>
            ))}
            <tr>
              <td />
              <td colSpan={D_TOK.length} className="pt-2 text-right text-ink-soft">
                document score = sum of maxima →
              </td>
              <td className="pl-3 pt-2 font-mono text-sm font-bold text-ink">{maxes.reduce((a, b) => a + b, 0).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  )
}
