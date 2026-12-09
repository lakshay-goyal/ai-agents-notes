import { useId, type ReactNode } from 'react'
import { LabelSlot, useIso } from './IsoScene'
import { faceColors, project, pts, resolveColor, shade, surfaceForTheme, textColorForTheme, COS30, type IsoBox, type IsoColor, type Vec3 } from './iso'
import { useTheme } from '@/lib/theme'

/* -------------------------------------------------------------------------- */
/*  Shared bits                                                               */
/* -------------------------------------------------------------------------- */

type Interactive = {
  /** highlight: glowing outline + lifts a little */
  active?: boolean
  /** fade it out (use when another thing is highlighted) */
  dim?: boolean
  /** gentle bobbing animation */
  float?: boolean
  onClick?: () => void
  /** native tooltip on hover */
  title?: string
  /** override depth-sorting layer */
  layer?: number
}

function wrapStyle(active?: boolean, dim?: boolean): React.CSSProperties {
  return {
    transition: 'transform 400ms cubic-bezier(.2,.8,.2,1), opacity 400ms ease',
    transform: active ? 'translateY(-6px)' : 'translateY(0)',
    opacity: dim ? 0.28 : 1,
  }
}

export function Pill({
  at,
  text,
  sub,
  color,
  variant = 'pill',
}: {
  at: [number, number]
  text: ReactNode
  sub?: ReactNode
  color?: string
  variant?: 'pill' | 'plain' | 'dark'
}) {
  const [cx, cy] = at
  const { isDark } = useTheme()
  const textLen = typeof text === 'string' ? text.length : 8
  const subLen = typeof sub === 'string' ? sub.length : 0
  const w = Math.max(textLen * 7.4, subLen * 6) + 22
  const h = sub ? 38 : 24
  if (variant === 'plain') {
    return (
      <g>
        <text x={cx} y={cy + 4} textAnchor="middle" fontSize={13} fontWeight={600} fill={isDark ? '#e9e4f2' : '#1d1b26'} fontFamily="Inter Variable, sans-serif">
          {text}
        </text>
        {sub && (
          <text x={cx} y={cy + 20} textAnchor="middle" fontSize={11} fill={isDark ? '#aaa3bb' : '#6b6878'} fontFamily="Inter Variable, sans-serif">
            {sub}
          </text>
        )}
      </g>
    )
  }
  const emphasis = variant === 'dark'
  const fill = emphasis ? (isDark ? '#f3eff8' : '#1d1b26') : isDark ? '#241f30' : '#ffffff'
  const border = color ?? (emphasis ? (isDark ? '#f3eff8' : '#1d1b26') : isDark ? '#443d55' : '#e3dccf')
  const labelFill = emphasis ? (isDark ? '#17141d' : '#ffffff') : isDark ? '#f3eff8' : '#1d1b26'
  const subFill = emphasis ? (isDark ? '#5b5468' : '#c9c5d6') : isDark ? '#aaa3bb' : '#6b6878'
  return (
    <g>
      <rect
        x={cx - w / 2}
        y={cy - 12}
        width={w}
        height={h}
        rx={12}
        fill={fill}
        stroke={border}
        strokeWidth={1.2}
        style={{ filter: isDark ? 'drop-shadow(0 2px 3px rgb(0 0 0 / 0.45))' : 'drop-shadow(0 2px 3px rgb(29 27 38 / 0.10))' }}
      />
      <text
        x={cx}
        y={cy + 4.5}
        textAnchor="middle"
        fontSize={12.5}
        fontWeight={600}
        fill={labelFill}
        fontFamily="Inter Variable, sans-serif"
      >
        {text}
      </text>
      {sub && (
        <text x={cx} y={cy + 19} textAnchor="middle" fontSize={10.5} fill={subFill} fontFamily="Inter Variable, sans-serif">
          {sub}
        </text>
      )}
    </g>
  )
}

/** A Pill rendered in the scene's top label layer. */
export function SlotPill({ dim, ...p }: Parameters<typeof Pill>[0] & { dim?: boolean }) {
  return (
    <LabelSlot dim={dim}>
      <Pill {...p} />
    </LabelSlot>
  )
}

/* -------------------------------------------------------------------------- */
/*  IsoBlock — the workhorse box                                              */
/* -------------------------------------------------------------------------- */

export type IsoBlockProps = Interactive & {
  x: number
  y: number
  z?: number
  /** size along x (default 1) */
  w?: number
  /** size along y (default 1) */
  d?: number
  /** height (default 1) */
  h?: number
  color?: IsoColor
  /** emoji (or short text) drawn standing on the top face */
  icon?: string
  /** label pill */
  label?: string
  sublabel?: string
  /** where the label pill goes. default: 'bottom' (under the front corner) */
  labelPos?: 'top' | 'bottom' | 'none'
  /** text painted flat onto the top face (keep it short) */
  topText?: string
  /** draws the block as see-through glass */
  glass?: boolean
  /** override outline colour */
  stroke?: string
  /** corner radius-ish look: adds subtle top highlight line */
  shine?: boolean
}

export function IsoBlock(props: IsoBlockProps) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const {
    x,
    y,
    z = 0,
    w = 1,
    d = 1,
    h = 1,
    color,
    icon,
    label,
    sublabel,
    labelPos = 'bottom',
    topText,
    glass,
    active,
    dim,
    float,
    onClick,
    title,
    stroke,
    shine = true,
  } = props
  const base = surfaceForTheme(resolveColor(color), isDark)
  const f = faceColors(base)
  const P = (a: number, b: number, c: number) => project(a, b, c, unit)

  const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]
  const left = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)]
  const right = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)]
  const outline = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z), P(x, y + d, z + h)]

  const topC = P(x + w / 2, y + d / 2, z + h)
  const front = P(x + w, y + d, z)
  const st = stroke ?? f.stroke
  const op = glass ? 0.35 : 1
  const iconSize = Math.min(w, d) * unit * 0.62

  return (
    <g
      style={{ ...wrapStyle(active, dim), cursor: onClick ? 'pointer' : undefined }}
      onClick={onClick}
      className={float ? 'iso-float' : undefined}
    >
      {title && <title>{title}</title>}
      {active && (
        <polygon
          points={pts(outline)}
          fill="none"
          stroke={base}
          strokeWidth={10}
          strokeLinejoin="round"
          opacity={0.25}
          className="iso-pulse"
        />
      )}
      <polygon points={pts(left)} fill={f.left} fillOpacity={op} stroke={st} strokeWidth={1} strokeLinejoin="round" />
      <polygon points={pts(right)} fill={f.right} fillOpacity={op} stroke={st} strokeWidth={1} strokeLinejoin="round" />
      <polygon points={pts(top)} fill={f.top} fillOpacity={glass ? 0.45 : 1} stroke={st} strokeWidth={1} strokeLinejoin="round" />
      {shine && !glass && (
        <polyline points={pts([top[3], top[0], top[1]])} fill="none" stroke="#ffffff" strokeOpacity={isDark ? 0.22 : 0.55} strokeWidth={1.4} />
      )}
      {topText && (
        <text
          transform={`matrix(${COS30},0.5,${-COS30},0.5,${topC[0]},${topC[1]})`}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={Math.min(14, (w * unit) / Math.max(4, topText.length) * 1.5)}
          fontWeight={700}
          fill={shade(base, -0.55)}
          fontFamily="Inter Variable, sans-serif"
        >
          {topText}
        </text>
      )}
      {icon && (
        <text
          x={topC[0]}
          y={topC[1] - iconSize * 0.18}
          textAnchor="middle"
          fontSize={iconSize}
          style={{ filter: 'drop-shadow(0 3px 2px rgb(0 0 0 / 0.18))' }}
        >
          {icon}
        </text>
      )}
      {label && labelPos !== 'none' && (
        <SlotPill dim={dim}
          at={labelPos === 'top' ? [topC[0], topC[1] - (icon ? iconSize + 16 : 22)] : [front[0], front[1] + 22]}
          text={label}
          sub={sublabel}
          color={active ? base : undefined}
        />
      )}
    </g>
  )
}
IsoBlock.isoBox = (p: IsoBlockProps): IsoBox => ({
  x0: p.x,
  x1: p.x + (p.w ?? 1),
  y0: p.y,
  y1: p.y + (p.d ?? 1),
  z0: p.z ?? 0,
  z1: (p.z ?? 0) + (p.h ?? 1),
})

/* -------------------------------------------------------------------------- */
/*  IsoPlatform — a thin floor slab to group things                           */
/* -------------------------------------------------------------------------- */

export type IsoPlatformProps = Omit<IsoBlockProps, 'icon' | 'float'>

export function IsoPlatform({ h = 0.25, color = 'paper', labelPos = 'bottom', shine = false, ...rest }: IsoPlatformProps) {
  return <IsoBlock h={h} color={color} labelPos={labelPos} shine={shine} {...rest} />
}
IsoPlatform.isoBox = (p: IsoPlatformProps): IsoBox => IsoBlock.isoBox({ ...p, h: p.h ?? 0.25 })
IsoPlatform.isoLayer = -1

/* -------------------------------------------------------------------------- */
/*  IsoGrid — a dotted floor grid                                             */
/* -------------------------------------------------------------------------- */

export function IsoGrid({ x = 0, y = 0, cols = 8, rows = 8, z = 0, color }: { x?: number; y?: number; cols?: number; rows?: number; z?: number; color?: string; layer?: number }) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const stroke = color ? textColorForTheme(color, isDark) : isDark ? '#3a3547' : '#d9d1c3'
  const lines: ReactNode[] = []
  for (let i = 0; i <= cols; i++) {
    const a = project(x + i, y, z, unit)
    const b = project(x + i, y + rows, z, unit)
    lines.push(<line key={`c${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)
  }
  for (let j = 0; j <= rows; j++) {
    const a = project(x, y + j, z, unit)
    const b = project(x + cols, y + j, z, unit)
    lines.push(<line key={`r${j}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />)
  }
  return (
    <g stroke={stroke} strokeWidth={1} strokeDasharray="2 5" opacity={0.9}>
      {lines}
    </g>
  )
}
IsoGrid.isoLayer = -2

/* -------------------------------------------------------------------------- */
/*  IsoCylinder — databases, memory stores, coins                             */
/* -------------------------------------------------------------------------- */

export type IsoCylinderProps = Interactive & {
  /** centre of the base circle */
  x: number
  y: number
  z?: number
  r?: number
  h?: number
  color?: IsoColor
  icon?: string
  label?: string
  sublabel?: string
  labelPos?: 'top' | 'bottom' | 'none'
  /** draw horizontal "disk" rings (database look). default 0 */
  rings?: number
}

export function IsoCylinder(props: IsoCylinderProps) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const uid = useId().replace(/:/g, '')
  const { x, y, z = 0, r = 0.5, h = 1, color = 'aqua', icon, label, sublabel, labelPos = 'bottom', rings = 0, active, dim, float, onClick, title } = props
  const base = surfaceForTheme(resolveColor(color), isDark)
  const f = faceColors(base)
  const rx = r * 1.2247 * unit
  const ry = r * 0.7071 * unit
  const [cx, cyTop] = project(x, y, z + h, unit)
  const [, cyBot] = project(x, y, z, unit)
  const body = `M ${cx - rx} ${cyTop} L ${cx - rx} ${cyBot} A ${rx} ${ry} 0 0 0 ${cx + rx} ${cyBot} L ${cx + rx} ${cyTop} Z`
  const ringYs = Array.from({ length: rings }, (_, i) => cyTop + ((cyBot - cyTop) * (i + 1)) / (rings + 1))
  const iconSize = r * 2 * unit * 0.55
  return (
    <g style={{ ...wrapStyle(active, dim), cursor: onClick ? 'pointer' : undefined }} onClick={onClick} className={float ? 'iso-float' : undefined}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={`cyl${uid}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={shade(base, 0.1)} />
          <stop offset="0.55" stopColor={base} />
          <stop offset="1" stopColor={f.right} />
        </linearGradient>
      </defs>
      {active && (
        <ellipse cx={cx} cy={(cyTop + cyBot) / 2} rx={rx + 10} ry={(cyBot - cyTop) / 2 + ry + 10} fill={base} opacity={0.18} className="iso-pulse" />
      )}
      <path d={body} fill={`url(#cyl${uid})`} stroke={f.stroke} strokeWidth={1} />
      {ringYs.map((ry2, i) => (
        <path key={i} d={`M ${cx - rx} ${ry2} A ${rx} ${ry} 0 0 0 ${cx + rx} ${ry2}`} fill="none" stroke={f.stroke} strokeOpacity={0.6} strokeWidth={1} />
      ))}
      <ellipse cx={cx} cy={cyTop} rx={rx} ry={ry} fill={f.top} stroke={f.stroke} strokeWidth={1} />
      {icon && (
        <text x={cx} y={cyTop + iconSize * 0.05} textAnchor="middle" fontSize={iconSize} style={{ filter: 'drop-shadow(0 3px 2px rgb(0 0 0 / 0.18))' }}>
          {icon}
        </text>
      )}
      {label && labelPos !== 'none' && (
        <SlotPill dim={dim} at={labelPos === 'top' ? [cx, cyTop - (icon ? iconSize + 10 : ry + 16)] : [cx, cyBot + ry + 20]} text={label} sub={sublabel} color={active ? base : undefined} />
      )}
    </g>
  )
}
IsoCylinder.isoBox = (p: IsoCylinderProps): IsoBox => {
  const r = p.r ?? 0.5
  return { x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r, z0: p.z ?? 0, z1: (p.z ?? 0) + (p.h ?? 1) }
}

/* -------------------------------------------------------------------------- */
/*  IsoOrb — a glowing sphere (great for "the LLM brain")                     */
/* -------------------------------------------------------------------------- */

export type IsoOrbProps = Interactive & {
  x: number
  y: number
  /** height of the sphere's bottom above ground */
  z?: number
  r?: number
  color?: IsoColor
  icon?: string
  label?: string
  sublabel?: string
  labelPos?: 'top' | 'bottom' | 'none'
}

export function IsoOrb(props: IsoOrbProps) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const uid = useId().replace(/:/g, '')
  const { x, y, z = 0.4, r = 0.6, color = 'violet', icon, label, sublabel, labelPos = 'bottom', active, dim, float = true, onClick, title } = props
  const base = surfaceForTheme(resolveColor(color), isDark)
  const R = r * unit * 1.05
  const [gx, gy] = project(x, y, 0, unit)
  const [cx, cy] = project(x, y, z + r, unit)
  return (
    <g style={{ ...wrapStyle(active, dim), cursor: onClick ? 'pointer' : undefined }} onClick={onClick}>
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`orb${uid}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor={shade(base, 0.75)} />
          <stop offset="0.45" stopColor={base} />
          <stop offset="1" stopColor={shade(base, -0.45)} />
        </radialGradient>
      </defs>
      <ellipse cx={gx} cy={gy} rx={R * 0.9} ry={R * 0.45} fill="#1d1b26" opacity={0.12} />
      <g className={float ? 'iso-float' : undefined}>
        <circle cx={cx} cy={cy} r={R + 10} fill={base} opacity={active ? 0.3 : 0.12} className="iso-pulse" />
        <circle cx={cx} cy={cy} r={R} fill={`url(#orb${uid})`} />
        <ellipse cx={cx - R * 0.3} cy={cy - R * 0.42} rx={R * 0.28} ry={R * 0.14} fill="#fff" opacity={0.6} transform={`rotate(-25 ${cx - R * 0.3} ${cy - R * 0.42})`} />
        {icon && (
          <text x={cx} y={cy + R * 0.3} textAnchor="middle" fontSize={R * 0.95}>
            {icon}
          </text>
        )}
      </g>
      {label && labelPos !== 'none' && (
        <SlotPill dim={dim} at={labelPos === 'top' ? [cx, cy - R - 24] : [gx, gy + R * 0.45 + 20]} text={label} sub={sublabel} color={active ? base : undefined} />
      )}
    </g>
  )
}
IsoOrb.isoBox = (p: IsoOrbProps): IsoBox => {
  const r = p.r ?? 0.6
  return { x0: p.x - r, x1: p.x + r, y0: p.y - r, y1: p.y + r, z0: 0, z1: (p.z ?? 0.4) + 2 * r }
}

/* -------------------------------------------------------------------------- */
/*  IsoConnector — pipes / arrows with flowing "data packets"                 */
/* -------------------------------------------------------------------------- */

export type IsoConnectorProps = {
  from: Vec3
  to: Vec3
  /** 'straight' line, or an L-shaped pipe that first travels along x ('elbow-x') or y ('elbow-y') */
  route?: 'straight' | 'elbow-x' | 'elbow-y'
  /** extra iso points to pass through (overrides route) */
  via?: Vec3[]
  color?: IsoColor
  /** show moving packets (default true) */
  animated?: boolean
  /** number of packets in flight (default 1) */
  packets?: number
  /** seconds for one packet trip (default 2.2) */
  duration?: number
  /** draw arrow head at `to` (default true) */
  arrow?: boolean
  /** packets travel both ways */
  bidirectional?: boolean
  dashed?: boolean
  label?: string
  active?: boolean
  dim?: boolean
  width?: number
  layer?: number
}

export function IsoConnector(props: IsoConnectorProps) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const uid = useId().replace(/:/g, '')
  const {
    from,
    to,
    route = 'straight',
    via,
    color = 'ink',
    animated = true,
    packets = 1,
    duration = 2.2,
    arrow = true,
    bidirectional,
    dashed = true,
    label,
    active,
    dim,
    width = 2,
  } = props
  const base = color === 'ink' && isDark ? '#c5bfd4' : resolveColor(color)
  let path3: Vec3[]
  if (via) path3 = [from, ...via, to]
  else if (route === 'elbow-x') path3 = [from, [to[0], from[1], from[2]], [to[0], to[1], to[2]]]
  else if (route === 'elbow-y') path3 = [from, [from[0], to[1], from[2]], [to[0], to[1], to[2]]]
  else path3 = [from, to]
  const p2 = path3.map((v) => project(v[0], v[1], v[2], unit))
  const d = 'M ' + p2.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L ')
  const rev = 'M ' + [...p2].reverse().map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L ')
  const last = p2[p2.length - 1]
  const prev = p2[p2.length - 2]
  const ang = (Math.atan2(last[1] - prev[1], last[0] - prev[0]) * 180) / Math.PI
  const mid = p2[Math.floor((p2.length - 1) / 2)]
  const mid2 = p2[Math.ceil((p2.length - 1) / 2)]
  const lab: [number, number] = p2.length === 2 ? [(p2[0][0] + p2[1][0]) / 2, (p2[0][1] + p2[1][1]) / 2] : [(mid[0] + mid2[0]) / 2, (mid[1] + mid2[1]) / 2]
  const showPackets = animated && !dim
  return (
    <g style={{ opacity: dim ? 0.2 : 1, transition: 'opacity 400ms' }}>
      <defs>
        <path id={`cp${uid}`} d={d} />
        <path id={`cr${uid}`} d={rev} />
      </defs>
      {active && <path d={d} fill="none" stroke={base} strokeWidth={width + 8} strokeOpacity={0.18} strokeLinecap="round" strokeLinejoin="round" />}
      <path
        d={d}
        fill="none"
        stroke={base}
        strokeWidth={active ? width + 1 : width}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashed ? '6 6' : undefined}
        className={dashed && animated ? 'iso-dash' : undefined}
        opacity={0.85}
      />
      {arrow && <polygon points="0,-5 10,0 0,5" fill={base} transform={`translate(${last[0]},${last[1]}) rotate(${ang}) translate(-9,0)`} />}
      {showPackets &&
        Array.from({ length: packets }).map((_, i) => (
          <circle key={`f${i}`} r={active ? 5.5 : 4.5} fill={base} stroke="#fff" strokeWidth={1.5}>
            <animateMotion dur={`${duration}s`} repeatCount="indefinite" begin={`${(i * duration) / packets}s`} rotate="auto">
              <mpath href={`#cp${uid}`} />
            </animateMotion>
          </circle>
        ))}
      {showPackets &&
        bidirectional &&
        Array.from({ length: packets }).map((_, i) => (
          <circle key={`b${i}`} r={4} fill="#fff" stroke={base} strokeWidth={2}>
            <animateMotion dur={`${duration}s`} repeatCount="indefinite" begin={`${(i * duration) / packets + duration / 2}s`}>
              <mpath href={`#cr${uid}`} />
            </animateMotion>
          </circle>
        ))}
      {label && <SlotPill dim={dim} at={[lab[0], lab[1] - 4]} text={label} variant="pill" />}
    </g>
  )
}
IsoConnector.isoLayer = (p: IsoConnectorProps) => p.layer ?? -0.5

/* -------------------------------------------------------------------------- */
/*  IsoLabel — a floating label / speech bubble at any 3D point                */
/* -------------------------------------------------------------------------- */

export function IsoLabel({
  x,
  y,
  z = 0,
  text,
  sub,
  variant = 'pill',
  color,
  dy = 0,
}: {
  x: number
  y: number
  z?: number
  text: string
  sub?: string
  variant?: 'pill' | 'plain' | 'dark'
  color?: IsoColor
  /** extra vertical offset in px (negative = up) */
  dy?: number
  layer?: number
}) {
  const { unit } = useIso()
  const [sx, sy] = project(x, y, z, unit)
  return <Pill at={[sx, sy + dy]} text={text} sub={sub} variant={variant} color={color ? resolveColor(color) : undefined} />
}
IsoLabel.isoLayer = 5

/* -------------------------------------------------------------------------- */
/*  IsoText — text lying flat on the floor (iso-skewed), for big area titles   */
/* -------------------------------------------------------------------------- */

export function IsoText({
  x,
  y,
  z = 0,
  text,
  size = 16,
  color,
  axis = 'x',
  weight = 700,
}: {
  x: number
  y: number
  z?: number
  text: string
  size?: number
  color?: string
  /** which iso axis the text runs along */
  axis?: 'x' | 'y'
  weight?: number
  layer?: number
}) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const [sx, sy] = project(x, y, z, unit)
  const fill = color ? textColorForTheme(color, isDark) : isDark ? '#a49bb5' : '#6b6878'
  const m = axis === 'x' ? `matrix(${COS30},0.5,${-COS30},0.5,${sx},${sy})` : `matrix(${COS30},-0.5,${COS30},0.5,${sx},${sy})`
  return (
    <text transform={m} fontSize={size} fontWeight={weight} fill={fill} fontFamily="Inter Variable, sans-serif" letterSpacing={1}>
      {text}
    </text>
  )
}
IsoText.isoLayer = -0.8
