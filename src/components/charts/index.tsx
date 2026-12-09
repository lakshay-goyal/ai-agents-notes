import type { ReactNode } from 'react'

/**
 * Chart conventions (validated categorical palette — assign in this FIXED order, never cycle):
 *   SERIES[0] blue, [1] orange, [2] aqua, [3] yellow, [4] magenta, [5] green, [6] violet, [7] red
 * Rules: one y-axis only; ≥2 series → show a <Legend/>; thin marks; recessive grid; always a <Tooltip/>.
 * For scatter/bubble charts use at most the first 3 colours.
 */
/** Chart palette — the CSS variables flip automatically with the page theme. */
export const SERIES = [
  'var(--chart-series-1)',
  'var(--chart-series-2)',
  'var(--chart-series-3)',
  'var(--chart-series-4)',
  'var(--chart-series-5)',
  'var(--chart-series-6)',
  'var(--chart-series-7)',
  'var(--chart-series-8)',
] as const

/** Sequential (one hue, light → dark) for magnitude / heatmaps. */
export const SEQUENTIAL = [
  'var(--chart-seq-1)',
  'var(--chart-seq-2)',
  'var(--chart-seq-3)',
  'var(--chart-seq-4)',
  'var(--chart-seq-5)',
  'var(--chart-seq-6)',
  'var(--chart-seq-7)',
] as const

export const STATUS = {
  good: 'var(--chart-status-good)',
  warning: 'var(--chart-status-warning)',
  serious: 'var(--chart-status-serious)',
  critical: 'var(--chart-status-critical)',
} as const

export const INK = {
  primary: 'var(--chart-ink)',
  secondary: 'var(--chart-ink-secondary)',
  grid: 'var(--chart-grid)',
  axis: 'var(--chart-axis)',
} as const

/** Spread onto <XAxis {...axisProps} /> and <YAxis {...axisProps} /> */
export const axisProps = {
  stroke: INK.axis,
  tick: { fill: INK.secondary, fontSize: 12 },
  tickLine: false,
} as const

/** Spread onto <CartesianGrid {...gridProps} /> */
export const gridProps = { stroke: INK.grid, strokeDasharray: '0', vertical: false } as const

/** Spread onto <Tooltip {...tooltipProps} /> */
export const tooltipProps = {
  contentStyle: {
    borderRadius: 12,
    border: '1px solid var(--color-line)',
    background: 'var(--color-card)',
    boxShadow: '0 8px 24px -12px rgb(0 0 0 / 0.45)',
    fontSize: 13,
    color: 'var(--chart-ink)',
  },
  cursor: { stroke: 'var(--chart-axis)', strokeWidth: 1, fill: 'var(--chart-cursor-fill)' },
} as const

/** Spread onto <Legend {...legendProps} /> — legend text stays in ink colour, never the series colour. */
export const legendProps = {
  iconType: 'circle' as const,
  iconSize: 9,
  wrapperStyle: { fontSize: 13, paddingTop: 8 },
  formatter: (value: string) => <span style={{ color: INK.secondary }}>{value}</span>,
}

/** Card with title + subtitle around a chart. Put a <ResponsiveContainer height={...}> inside. */
export function ChartCard({ title, subtitle, children, caption, wide }: { title: ReactNode; subtitle?: ReactNode; children: ReactNode; caption?: ReactNode; wide?: boolean }) {
  return (
    <figure className={`not-prose my-10 ${wide ? 'lg:-mx-8 2xl:-mx-16' : ''}`}>
      <div className="rounded-3xl border border-line bg-card p-5 shadow-soft sm:p-6">
        <div className="mb-4">
          <div className="font-display text-lg font-semibold text-ink">{title}</div>
          {subtitle && <div className="mt-0.5 text-sm text-muted">{subtitle}</div>}
        </div>
        {children}
      </div>
      {caption && <figcaption className="mx-auto mt-3 max-w-2xl text-center text-sm text-muted">{caption}</figcaption>}
    </figure>
  )
}
