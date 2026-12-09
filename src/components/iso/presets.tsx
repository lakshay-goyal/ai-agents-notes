import { useIso } from './IsoScene'
import { IsoBlock, IsoCylinder, SlotPill } from './shapes'
import { project, resolveColor, shade, surfaceForTheme, type IsoBox, type IsoColor } from './iso'
import { useTheme } from '@/lib/theme'

type Common = {
  x: number
  y: number
  z?: number
  /** overall size multiplier (default 1 ≈ one grid cell) */
  s?: number
  color?: IsoColor
  label?: string
  sublabel?: string
  labelPos?: 'top' | 'bottom' | 'none'
  active?: boolean
  dim?: boolean
  float?: boolean
  onClick?: () => void
  title?: string
  layer?: number
}

/* ------------------------------ IsoAgent (robot) ------------------------------ */

/** A cute little robot = "the agent". */
export function IsoAgent({ x, y, z = 0, s = 1, color = 'violet', label, sublabel, labelPos = 'bottom', active, dim, float, onClick, title }: Common) {
  const { unit } = useIso()
  const base = resolveColor(color)
  const bodyH = 0.7 * s
  const hx = x + 0.12 * s
  const hy = y + 0.12 * s
  const hz = z + bodyH + 0.04 * s
  const hw = 0.76 * s
  const hh = 0.55 * s
  const faceY = hy + hw
  const eye = (ex: number) => project(hx + ex * hw, faceY, hz + hh * 0.55, unit)
  const e1 = eye(0.3)
  const e2 = eye(0.7)
  const mouthA = project(hx + 0.35 * hw, faceY, hz + hh * 0.25, unit)
  const mouthB = project(hx + 0.65 * hw, faceY, hz + hh * 0.25, unit)
  const topC = project(hx + hw / 2, hy + hw / 2, hz + hh, unit)
  const front = project(x + s, y + s, z, unit)
  const er = unit * s * 0.075
  return (
    <g
      style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 400ms, transform 400ms', transform: active ? 'translateY(-6px)' : undefined, cursor: onClick ? 'pointer' : undefined }}
      onClick={onClick}
    >
      {title && <title>{title}</title>}
      <g className={float ? 'iso-float' : undefined}>
        <IsoBlock x={x} y={y} z={z} w={s} d={s} h={bodyH} color={color} active={active} labelPos="none" />
        <IsoBlock x={hx} y={hy} z={hz} w={hw} d={hw} h={hh} color={shade(base, 0.35)} labelPos="none" />
        {/* eyes */}
        {[e1, e2].map(([ex, ey], i) => (
          <g key={i}>
            <ellipse cx={ex} cy={ey} rx={er} ry={er * 1.15} fill="#1d1b26" />
            <circle cx={ex - er * 0.3} cy={ey - er * 0.4} r={er * 0.35} fill="#fff" />
          </g>
        ))}
        <path d={`M ${mouthA[0]} ${mouthA[1]} Q ${(mouthA[0] + mouthB[0]) / 2} ${(mouthA[1] + mouthB[1]) / 2 + er * 1.3} ${mouthB[0]} ${mouthB[1]}`} stroke="#1d1b26" strokeWidth={1.6} fill="none" strokeLinecap="round" />
        {/* antenna */}
        <line x1={topC[0]} y1={topC[1]} x2={topC[0]} y2={topC[1] - unit * 0.35 * s} stroke={shade(base, -0.4)} strokeWidth={2} />
        <circle cx={topC[0]} cy={topC[1] - unit * 0.38 * s} r={unit * 0.08 * s} fill={resolveColor('yellow')} className="iso-pulse" />
      </g>
      {label && labelPos !== 'none' && (
        <SlotPill dim={dim} at={labelPos === 'top' ? [topC[0], topC[1] - unit * 0.6 * s - 12] : [front[0], front[1] + 22]} text={label} sub={sublabel} color={active ? base : undefined} />
      )}
    </g>
  )
}
IsoAgent.isoBox = (p: Common): IsoBox => {
  const s = p.s ?? 1
  return { x0: p.x, x1: p.x + s, y0: p.y, y1: p.y + s, z0: p.z ?? 0, z1: (p.z ?? 0) + 1.3 * s }
}

/* ------------------------------ IsoServer ------------------------------ */

/** A server rack: stacked slabs with blinking LEDs. */
export function IsoServer({ x, y, z = 0, s = 1, color = 'ink', label, sublabel, labelPos = 'bottom', active, dim, float, onClick, title, units = 3 }: Common & { units?: number }) {
  const { unit } = useIso()
  const slab = 0.32 * s
  const gap = 0.05 * s
  const front = project(x + s, y + s, z, unit)
  const topC = project(x + s / 2, y + s / 2, z + units * (slab + gap), unit)
  const base = resolveColor(color)
  return (
    <g style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 400ms, transform 400ms', transform: active ? 'translateY(-6px)' : undefined, cursor: onClick ? 'pointer' : undefined }} onClick={onClick}>
      {title && <title>{title}</title>}
      <g className={float ? 'iso-float' : undefined}>
        {Array.from({ length: units }).map((_, i) => {
          const zz = z + i * (slab + gap)
          const led1 = project(x + 0.18 * s, y + s, zz + slab / 2, unit)
          const led2 = project(x + 0.32 * s, y + s, zz + slab / 2, unit)
          const slot1 = project(x + 0.5 * s, y + s, zz + slab / 2, unit)
          const slot2 = project(x + 0.9 * s, y + s, zz + slab / 2, unit)
          return (
            <g key={i}>
              <IsoBlock x={x} y={y} z={zz} w={s} d={s} h={slab} color={color} active={active && i === units - 1} labelPos="none" />
              <circle cx={led1[0]} cy={led1[1]} r={2.6} fill="#2fe08a" className="iso-pulse" style={{ animationDelay: `${i * 0.3}s` }} />
              <circle cx={led2[0]} cy={led2[1]} r={2.6} fill="#f4b41a" className="iso-pulse" style={{ animationDelay: `${i * 0.5 + 0.2}s` }} />
              <line x1={slot1[0]} y1={slot1[1]} x2={slot2[0]} y2={slot2[1]} stroke={shade(base, 0.5)} strokeWidth={2} strokeLinecap="round" />
            </g>
          )
        })}
      </g>
      {label && labelPos !== 'none' && <SlotPill dim={dim} at={labelPos === 'top' ? [topC[0], topC[1] - 22] : [front[0], front[1] + 22]} text={label} sub={sublabel} color={active ? base : undefined} />}
    </g>
  )
}
IsoServer.isoBox = (p: Common & { units?: number }): IsoBox => {
  const s = p.s ?? 1
  return { x0: p.x, x1: p.x + s, y0: p.y, y1: p.y + s, z0: p.z ?? 0, z1: (p.z ?? 0) + (p.units ?? 3) * 0.37 * s }
}

/* ------------------------------ IsoDatabase ------------------------------ */

/** Classic database cylinder. x/y is the CENTRE. */
export function IsoDatabase({ x, y, z = 0, s = 1, color = 'aqua', icon, ...rest }: Common & { icon?: string }) {
  return <IsoCylinder x={x} y={y} z={z} r={0.45 * s} h={0.95 * s} color={color} rings={2} icon={icon} {...rest} />
}
IsoDatabase.isoBox = (p: Common): IsoBox => {
  const s = p.s ?? 1
  return { x0: p.x - 0.45 * s, x1: p.x + 0.45 * s, y0: p.y - 0.45 * s, y1: p.y + 0.45 * s, z0: p.z ?? 0, z1: (p.z ?? 0) + 0.95 * s }
}

/* ------------------------------ IsoPerson ------------------------------ */

/** A simple person (the user / a human reviewer). x/y is the CENTRE. */
export function IsoPerson({ x, y, z = 0, s = 1, color = 'orange', label, sublabel, labelPos = 'bottom', active, dim, float, onClick, title }: Common) {
  const { unit } = useIso()
  const bodyH = 0.55 * s
  const [hx, hy] = project(x, y, z + bodyH + 0.26 * s, unit)
  const hr = 0.22 * s * unit
  const [fx, fy] = project(x, y, z, unit)
  return (
    <g style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 400ms, transform 400ms', transform: active ? 'translateY(-6px)' : undefined, cursor: onClick ? 'pointer' : undefined }} onClick={onClick}>
      {title && <title>{title}</title>}
      <g className={float ? 'iso-float' : undefined}>
        <IsoCylinder x={x} y={y} z={z} r={0.3 * s} h={bodyH} color={color} active={active} labelPos="none" float={false} />
        <circle cx={hx} cy={hy} r={hr} fill="#f6cfa8" stroke="#c99a6c" strokeWidth={1} />
        <path d={`M ${hx - hr} ${hy - hr * 0.1} Q ${hx} ${hy - hr * 1.6} ${hx + hr} ${hy - hr * 0.1} Q ${hx} ${hy - hr * 0.7} ${hx - hr} ${hy - hr * 0.1}`} fill="#3d3a4b" />
        <circle cx={hx - hr * 0.35} cy={hy + hr * 0.15} r={1.6} fill="#1d1b26" />
        <circle cx={hx + hr * 0.35} cy={hy + hr * 0.15} r={1.6} fill="#1d1b26" />
      </g>
      {label && labelPos !== 'none' && <SlotPill dim={dim} at={labelPos === 'top' ? [hx, hy - hr - 18] : [fx, fy + 0.3 * s * unit + 18]} text={label} sub={sublabel} />}
    </g>
  )
}
IsoPerson.isoBox = (p: Common): IsoBox => {
  const s = p.s ?? 1
  return { x0: p.x - 0.3 * s, x1: p.x + 0.3 * s, y0: p.y - 0.3 * s, y1: p.y + 0.3 * s, z0: p.z ?? 0, z1: (p.z ?? 0) + 1.05 * s }
}

/* ------------------------------ IsoCloud ------------------------------ */

/** A floating cloud (cloud providers, the internet, "the API"). x/y/z is the centre point. */
export function IsoCloud({ x, y, z = 1.5, s = 1, color = 'white', label, sublabel, icon, active, dim, title }: Common & { icon?: string }) {
  const { unit } = useIso()
  const { isDark } = useTheme()
  const [cx, cy] = project(x, y, z, unit)
  const k = unit * s
  const base = isDark ? shade(surfaceForTheme(resolveColor(color), isDark), 0.22) : resolveColor(color)
  const [gx, gy] = project(x, y, 0, unit)
  return (
    <g style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 400ms' }}>
      {title && <title>{title}</title>}
      <ellipse cx={gx} cy={gy} rx={k * 0.9} ry={k * 0.35} fill="#1d1b26" opacity={0.07} />
      <g className="iso-float" style={{ filter: 'drop-shadow(0 6px 8px rgb(29 27 38 / 0.12))' }}>
        {[
          [-0.55, 0.12, 0.42],
          [0.55, 0.12, 0.42],
          [-0.2, -0.18, 0.5],
          [0.25, -0.12, 0.45],
          [0, 0.15, 0.48],
        ].map(([dx, dy, r], i) => (
          <circle key={i} cx={cx + dx * k} cy={cy + dy * k} r={r * k} fill={base} stroke={active ? resolveColor('blue') : isDark ? shade(base, 0.3) : shade(base, -0.15)} strokeWidth={1.2} />
        ))}
        <rect x={cx - 0.75 * k} y={cy + 0.05 * k} width={1.5 * k} height={0.5 * k} rx={0.25 * k} fill={base} />
        {icon && (
          <text x={cx} y={cy + 0.32 * k} textAnchor="middle" fontSize={0.55 * k}>
            {icon}
          </text>
        )}
      </g>
      {label && <SlotPill dim={dim} at={[cx, cy + 0.85 * k]} text={label} sub={sublabel} />}
    </g>
  )
}
IsoCloud.isoBox = (p: Common): IsoBox => ({ x0: p.x, x1: p.x, y0: p.y, y1: p.y, z0: p.z ?? 1.5, z1: (p.z ?? 1.5) + 0.5 })
IsoCloud.isoLayer = 3

/* ------------------------------ IsoDocs ------------------------------ */

/** A little stack of paper documents (knowledge base, prompts, logs). */
export function IsoDocs({ x, y, z = 0, s = 1, count = 3, color = 'white', label, sublabel, labelPos = 'bottom', active, dim, float, title }: Common & { count?: number }) {
  const { unit } = useIso()
  const w = 0.8 * s
  const d = 1 * s
  const front = project(x + w, y + d, z, unit)
  return (
    <g style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 400ms, transform 400ms', transform: active ? 'translateY(-6px)' : undefined }}>
      {title && <title>{title}</title>}
      <g className={float ? 'iso-float' : undefined}>
        {Array.from({ length: count }).map((_, i) => {
          const zz = z + i * 0.09 * s
          const ox = i * 0.04 * s
          const isTop = i === count - 1
          const lines = isTop
            ? [0.25, 0.42, 0.59, 0.76].map((t, j) => {
                const a = project(x + ox + 0.15 * w, y + t * d, zz + 0.05 * s, unit)
                const b = project(x + ox + (j === 3 ? 0.55 : 0.85) * w, y + t * d, zz + 0.05 * s, unit)
                return <line key={j} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#b7b0c4" strokeWidth={1.6} strokeLinecap="round" />
              })
            : null
          return (
            <g key={i}>
              <IsoBlock x={x + ox} y={y} z={zz} w={w} d={d} h={0.05 * s} color={color} labelPos="none" shine={false} active={active && isTop} />
              {lines}
            </g>
          )
        })}
      </g>
      {label && labelPos !== 'none' && <SlotPill dim={dim} at={[front[0], front[1] + 22]} text={label} sub={sublabel} />}
    </g>
  )
}
IsoDocs.isoBox = (p: Common & { count?: number }): IsoBox => {
  const s = p.s ?? 1
  return { x0: p.x, x1: p.x + 0.9 * s, y0: p.y, y1: p.y + s, z0: p.z ?? 0, z1: (p.z ?? 0) + 0.35 * s }
}
