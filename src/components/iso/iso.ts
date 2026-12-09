/**
 * Isometric math + colour helpers.
 *
 * World axes (all in "iso units"):
 *   x → goes down-RIGHT on screen
 *   y → goes down-LEFT  on screen
 *   z → goes straight UP
 * Bigger x / y / z = closer to the viewer (drawn later).
 */
export const COS30 = Math.cos(Math.PI / 6) // 0.866
export const SIN30 = 0.5

export type Vec3 = [number, number, number]
export type Pt = [number, number]

export function project(x: number, y: number, z: number, unit: number): Pt {
  return [(x - y) * COS30 * unit, (x + y) * SIN30 * unit - z * unit]
}

export function pts(points: Pt[]): string {
  return points.map(([a, b]) => `${a.toFixed(2)},${b.toFixed(2)}`).join(' ')
}

/** Named colours shared by every iso object. Pass one of these names, or any hex string. */
export const ISO_COLORS = {
  violet: '#7b61ea',
  blue: '#3b8ee6',
  orange: '#f47c3c',
  aqua: '#14bf9b',
  yellow: '#f4b41a',
  pink: '#ee86b2',
  green: '#2f9e44',
  red: '#ec5a5b',
  slate: '#8a8fa3',
  ink: '#3d3a4b',
  paper: '#efe8dc',
  white: '#fbfaf7',
} as const

export type IsoColorName = keyof typeof ISO_COLORS
export type IsoColor = IsoColorName | (string & {})

export function resolveColor(c: IsoColor | undefined, fallback: IsoColorName = 'violet'): string {
  if (!c) return ISO_COLORS[fallback]
  return (ISO_COLORS as Record<string, string>)[c] ?? c
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '')
  if (h.length === 3) h = h.split('').map((ch) => ch + ch).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

/** amount > 0 → mix towards white, amount < 0 → mix towards black. Range -1..1. */
export function shade(hex: string, amount: number): string {
  if (!hex.startsWith('#')) return hex
  const [r, g, b] = hexToRgb(hex)
  const t = amount < 0 ? 0 : 255
  const p = Math.abs(amount)
  return rgbToHex(r + (t - r) * p, g + (t - g) * p, b + (t - b) * p)
}

function hexToHsl(hex: string): [number, number, number] {
  const [r255, g255, b255] = hexToRgb(hex)
  const r = r255 / 255
  const g = g255 / 255
  const b = b255 / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return [h, s, l]
}

function hslToHex(h: number, s: number, l: number): string {
  if (s === 0) {
    const v = Math.round(l * 255)
    return rgbToHex(v, v, v)
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const hue = (t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  return rgbToHex(hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255)
}

/**
 * In dark mode, very light surfaces (paper slabs, white boxes, pastel "soft" tints)
 * are folded down into a deep, lightly tinted charcoal so the isometric scenes stop
 * looking like a lamp turned on inside a dark room. Vivid colours are left alone.
 */
export function surfaceForTheme(hex: string, dark: boolean): string {
  if (!dark || !hex.startsWith('#')) return hex
  const [h, s, l] = hexToHsl(hex)
  if (l < 0.85) return hex
  const targetL = Math.min(0.24, 0.16 + (1 - s) * 0.025 + Math.min(s, 0.7) * 0.055)
  const targetS = Math.min(s * 0.9, 0.45)
  return hslToHex(h, targetS, targetL)
}

/** Lighten dark label/text colours so they stay readable on a dark page. */
export function textColorForTheme(hex: string, dark: boolean): string {
  if (!dark || !hex.startsWith('#')) return hex
  const [h, s, l] = hexToHsl(hex)
  if (l >= 0.55) return hex
  return hslToHex(h, Math.min(s, 0.35), 0.72)
}


/** The three visible faces of a box, light → dark. */
export function faceColors(base: string) {
  return {
    top: shade(base, 0.28),
    left: base,
    right: shade(base, -0.22),
    stroke: shade(base, -0.38),
  }
}

/** Axis-aligned bounding box used for depth sorting. */
export type IsoBox = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number }
