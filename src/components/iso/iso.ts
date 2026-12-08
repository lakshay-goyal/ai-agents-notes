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
