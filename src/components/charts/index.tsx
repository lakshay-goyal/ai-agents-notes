import type { ReactNode } from 'react'

/**
 * Chart conventions (validated categorical palette — assign in this FIXED order, never cycle):
 *   SERIES[0] blue, [1] orange, [2] aqua, [3] yellow, [4] magenta, [5] green, [6] violet, [7] red
 * Rules: one y-axis only; ≥2 series → show a <Legend/>; thin marks; recessive grid; always a <Tooltip/>.
 * For scatter/bubble charts use at most the first 3 colours.
 */
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const

/** Sequential (one hue, light → dark) for magnitude / heatmaps. */
export const SEQUENTIAL = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'] as const

export const STATUS = { good: '#0aac23', warning: '#fbb315', serious: '#f18a59', critical: '#dc3c3d' } as const

export const INK = { primary: '#191919', secondary: '#666666', grid: '#e7e7e7', axis: '#c2c2c2' } as const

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
    border: '1px solid #ebe5da',
    boxShadow: '0 8px 24px -12px rgb(29 27 38 / 0.25)',
    fontSize: 13,
    color: INK.primary,
  },
  cursor: { stroke: INK.axis, strokeWidth: 1, fill: 'rgb(29 27 38 / 0.04)' },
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
