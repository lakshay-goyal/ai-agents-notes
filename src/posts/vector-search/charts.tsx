import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { ChartCard, SERIES, axisProps, gridProps, legendProps, tooltipProps } from '@/kit'

/* Brute force vs HNSW latency as the corpus grows (log scale). */
const scale = [
  { n: '100K', brute: 4, hnsw: 0.6 },
  { n: '1M', brute: 40, hnsw: 1 },
  { n: '10M', brute: 400, hnsw: 2 },
  { n: '100M', brute: 4000, hnsw: 3.5 },
  { n: '1B', brute: 40000, hnsw: 6 },
]
export function BruteForceChart() {
  return (
    <ChartCard
      title="One query, growing corpus: exact scan vs HNSW"
      subtitle="Illustrative, single node, 1,024-dim float32. Brute force ≈ reading every vector (~100 GB/s memory bandwidth); HNSW ≈ log(N) hops. Log scale!"
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={scale} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="n" {...axisProps} />
          <YAxis {...axisProps} scale="log" domain={[0.3, 100000]} allowDataOverflow ticks={[1, 10, 100, 1000, 10000, 100000]} tickFormatter={(v: number) => (v >= 1000 ? `${v / 1000}s` : `${v}ms`)} width={52} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v} ms`} />
          <Legend {...legendProps} />
          <Line isAnimationActive={false} type="monotone" dataKey="brute" name="Exact kNN (brute force)" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
          <Line isAnimationActive={false} type="monotone" dataKey="hnsw" name="HNSW (ANN, in RAM)" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* Recall vs latency vs memory for index families. */
const families = [
  { name: 'Flat (exact)', lat: 400, recall: 100, mem: 41 },
  { name: 'HNSW fp32', lat: 2.5, recall: 98.5, mem: 43 },
  { name: 'HNSW + int8 (rescored)', lat: 2, recall: 98, mem: 12 },
  { name: 'HNSW + binary (rescored)', lat: 1.8, recall: 95, mem: 3 },
  { name: 'IVF-Flat', lat: 12, recall: 95, mem: 41 },
  { name: 'IVF-PQ (+ refine)', lat: 5, recall: 92, mem: 1.5 },
  { name: 'DiskANN (SSD)', lat: 6, recall: 96, mem: 3.5 },
]
export function TradeoffChart() {
  return (
    <ChartCard
      title="The triangle you can’t escape: recall × latency × memory"
      subtitle="Illustrative ballpark for 10M × 1,024-dim vectors at recall@10. Bubble size = RAM needed (GB). Real numbers depend on data, parameters and hardware — benchmark yours."
      wide
    >
      <ResponsiveContainer width="100%" height={330}>
        <ScatterChart margin={{ top: 10, right: 20, left: 4, bottom: 10 }}>
          <CartesianGrid {...gridProps} vertical />
          <XAxis type="number" dataKey="lat" name="p50 latency" scale="log" domain={[1, 1000]} ticks={[1, 3, 10, 30, 100, 300, 1000]} unit=" ms" {...axisProps} />
          <YAxis type="number" dataKey="recall" name="recall@10" domain={[88, 101]} ticks={[88, 91, 94, 97, 100]} unit="%" {...axisProps} width={48} />
          <ZAxis type="number" dataKey="mem" range={[60, 900]} name="RAM (GB)" />
          <Tooltip {...tooltipProps} cursor={{ strokeDasharray: '3 3' }} />
          <Legend {...legendProps} />
          {families.map((f, i) => (
            <Scatter key={f.name} name={f.name} data={[f]} fill={SERIES[i]} fillOpacity={0.75} isAnimationActive={false} />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* Memory for 10M × 1024 under different encodings. */
const mem = [
  { enc: 'float32', gb: 40.96 },
  { enc: 'float16 / halfvec', gb: 20.48 },
  { enc: 'int8 (scalar)', gb: 10.24 },
  { enc: 'PQ 128×8-bit', gb: 1.28 },
  { enc: 'binary (1-bit)', gb: 1.28 },
  { enc: 'PQ 64×8-bit', gb: 0.64 },
]
export function MemoryChart() {
  return (
    <ChartCard title="RAM for 10 million × 1,024-dim vectors" subtitle="Vectors only (computed: N × dims × bytes). Add ~1.3–2 GB for an HNSW graph with M = 16, plus payloads.">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart data={mem} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="enc" {...axisProps} interval={0} tick={{ fontSize: 11, fill: '#666' }} />
          <YAxis {...axisProps} unit=" GB" width={56} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v} GB`} />
          <Bar isAnimationActive={false} dataKey="gb" name="RAM" radius={[4, 4, 0, 0]}>
            {mem.map((_, i) => (
              <Cell key={i} fill={i === 0 ? SERIES[1] : SERIES[0]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* What happens to filtered search as the filter gets more selective. */
const filt = [
  { sel: '50%', post: 100, naive: 99, aware: 99 },
  { sel: '10%', post: 100, naive: 97, aware: 98 },
  { sel: '1%', post: 10, naive: 82, aware: 96 },
  { sel: '0.1%', post: 1, naive: 55, aware: 94 },
]
export function FilterRecallChart() {
  return (
    <ChartCard
      title="“The filter kills recall”: % of the true top-10 returned"
      subtitle="Illustrative. Post-filter fetches 100 ANN candidates then applies the WHERE. Selectivity = share of rows that match the filter."
    >
      <ResponsiveContainer width="100%" height={260}>
        <LineChart data={filt} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="sel" {...axisProps} />
          <YAxis {...axisProps} unit="%" domain={[0, 100]} width={48} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}%`} />
          <Legend {...legendProps} />
          <Line isAnimationActive={false} dataKey="post" name="Naive post-filter (top-100 → WHERE)" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
          <Line isAnimationActive={false} dataKey="naive" name="In-graph filter, plain HNSW" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 3 }} />
          <Line isAnimationActive={false} dataKey="aware" name="Filter-aware (ACORN / filterable HNSW / iterative scan)" stroke={SERIES[2]} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}

/* Matryoshka: quality retained as you truncate. */
const mrl = [
  { d: '64', q: 87 },
  { d: '128', q: 92.5 },
  { d: '256', q: 96 },
  { d: '512', q: 98.3 },
  { d: '1024', q: 99.5 },
  { d: '2048', q: 100 },
]
export function MatryoshkaChart() {
  return (
    <ChartCard title="Matryoshka truncation: most of the quality, a fraction of the bytes" subtitle="Illustrative shape (retrieval quality relative to full size). Measure on your own eval set before cutting dimensions.">
      <ResponsiveContainer width="100%" height={230}>
        <LineChart data={mrl} margin={{ top: 8, right: 16, left: 4, bottom: 0 }}>
          <CartesianGrid {...gridProps} />
          <XAxis dataKey="d" {...axisProps} label={{ value: 'dimensions kept', position: 'insideBottomRight', offset: -2, fontSize: 11, fill: '#666' }} />
          <YAxis {...axisProps} unit="%" domain={[80, 100]} width={48} />
          <Tooltip {...tooltipProps} formatter={(v) => `${v}% of full quality`} />
          <Line isAnimationActive={false} dataKey="q" name="quality" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </ChartCard>
  )
}
