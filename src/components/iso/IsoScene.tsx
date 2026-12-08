import {
  Children,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  Fragment,
  type ReactElement,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import type { IsoBox } from './iso'

type IsoCtx = { unit: number; labelLayer: SVGGElement | null }
const Ctx = createContext<IsoCtx>({ unit: 44, labelLayer: null })
export const useIso = () => useContext(Ctx)

/** Renders its children in the scene's top-most label layer so labels are never hidden behind objects. */
export function LabelSlot({ children, dim }: { children: ReactNode; dim?: boolean }) {
  const { labelLayer } = useIso()
  if (!labelLayer) return null
  return createPortal(<g style={{ opacity: dim ? 0.28 : 1, transition: 'opacity 400ms ease' }}>{children}</g>, labelLayer)
}

/**
 * Any iso component can declare static helpers so the scene can depth-sort it:
 *   Comp.isoBox   = (props) => IsoBox     (3D bounds)
 *   Comp.isoLayer = number | (props)=>number   (-2 floor, -1 platforms, -0.5 connectors, 0 objects, 5 labels)
 * A child can also pass `layer={n}` to override.
 */
type Sortable = {
  isoBox?: (p: any) => IsoBox | null
  isoLayer?: number | ((p: any) => number)
}

function layerOf(el: ReactElement): number {
  const p = el.props as { layer?: number }
  if (typeof p.layer === 'number') return p.layer
  const t = el.type as Sortable
  if (typeof t.isoLayer === 'function') return t.isoLayer(el.props)
  if (typeof t.isoLayer === 'number') return t.isoLayer
  return 0
}

function boxOf(el: ReactElement): IsoBox | null {
  const t = el.type as Sortable
  return t.isoBox ? t.isoBox(el.props) : null
}

/** A must be painted before B (A is behind / below B). */
function behind(a: IsoBox, b: IsoBox): boolean {
  const e = 1e-6
  return a.x1 <= b.x0 + e || a.y1 <= b.y0 + e || a.z1 <= b.z0 + e
}

/** Flatten arrays and <>fragments</> so every iso object is sorted individually. */
function flatten(children: ReactNode, prefix = ''): ReactNode[] {
  const out: ReactNode[] = []
  Children.toArray(children).forEach((c, i) => {
    if (isValidElement(c) && c.type === Fragment) {
      out.push(...flatten((c.props as { children?: ReactNode }).children, `${prefix}${c.key ?? i}.`))
    } else if (isValidElement(c) && prefix) {
      out.push(cloneElement(c, { key: `${prefix}${c.key ?? i}` }))
    } else out.push(c)
  })
  return out
}

function depthSort(children: ReactNode): ReactNode[] {
  const items = flatten(children)
  const els = items.map((c, i) => ({
    node: c,
    i,
    layer: isValidElement(c) ? layerOf(c) : 0,
    box: isValidElement(c) ? boxOf(c) : null,
  }))
  const layers = [...new Set(els.map((e) => e.layer))].sort((a, b) => a - b)
  const out: ReactNode[] = []
  for (const L of layers) {
    const group = els.filter((e) => e.layer === L)
    // topological sort inside the layer
    const remaining = [...group]
    while (remaining.length) {
      let pick = remaining.findIndex(
        (cand) =>
          !remaining.some(
            (other) => other !== cand && other.box && cand.box && behind(other.box, cand.box) && !behind(cand.box, other.box),
          ),
      )
      if (pick < 0) pick = 0
      out.push(remaining[pick].node)
      remaining.splice(pick, 1)
    }
  }
  return out
}

export type IsoSceneProps = {
  children: ReactNode
  /** pixels per iso unit (default 44). Bigger = chunkier objects. */
  unit?: number
  /** max rendered height in px (scene scales down to fit width). Default 440 */
  maxHeight?: number
  /** extra space around the auto-fitted drawing, px. Default 28 */
  padding?: number
  /** set false to keep children in the exact order you wrote them */
  sort?: boolean
  className?: string
  /** accessible description of the picture */
  label?: string
  /** change this value to force the scene to re-measure its bounds */
  fitKey?: unknown
}

/**
 * The canvas for isometric drawings. It auto-fits its viewBox to whatever you draw,
 * depth-sorts children, and scales responsively.
 *
 * <IsoScene label="An agent talking to tools">
 *   <IsoPlatform x={0} y={0} w={6} d={4} />
 *   <IsoBlock x={1} y={1} z={0.25} color="blue" icon="🧠" label="LLM" />
 * </IsoScene>
 */
export function IsoScene({
  children,
  unit = 44,
  maxHeight = 440,
  padding = 28,
  sort = true,
  className = '',
  label,
  fitKey,
}: IsoSceneProps) {
  const gRef = useRef<SVGGElement>(null)
  const [vb, setVb] = useState<[number, number, number, number] | null>(null)
  const [labelLayer, setLabelLayer] = useState<SVGGElement | null>(null)

  useLayoutEffect(() => {
    let alive = true
    const fit = () => {
      const g = gRef.current
      if (!g || !alive) return
      try {
        const b = g.getBBox()
        if (b.width === 0 && b.height === 0) return
        setVb([b.x - padding, b.y - padding, b.width + padding * 2, b.height + padding * 2])
      } catch {
        /* not rendered yet */
      }
    }
    fit()
    document.fonts?.ready.then(fit)
    const t = window.setTimeout(fit, 400)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unit, padding, fitKey, labelLayer])

  const ordered = sort ? depthSort(children) : flatten(children)
  const view = vb ?? [-300, -200, 600, 400]

  return (
    <Ctx.Provider value={{ unit, labelLayer }}>
      <motion.div
        className={`not-prose relative w-full flex justify-center ${className}`}
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-40px' }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <svg
          viewBox={view.join(' ')}
          role="img"
          aria-label={label}
          style={{ width: '100%', maxHeight, height: 'auto', overflow: 'visible', visibility: vb ? 'visible' : 'hidden' }}
          preserveAspectRatio="xMidYMid meet"
        >
          <g ref={gRef}>
            {ordered}
            <g ref={setLabelLayer} />
          </g>
        </svg>
      </motion.div>
    </Ctx.Provider>
  )
}
