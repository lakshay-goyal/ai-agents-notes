import { useSyncExternalStore } from 'react'

const KEY = 'ai-agents-notes:read'
const listeners = new Set<() => void>()

function read(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}
let cache = read()

function emit() {
  cache = read()
  listeners.forEach((l) => l())
}

export function toggleRead(slug: string) {
  const set = new Set(read())
  if (set.has(slug)) set.delete(slug)
  else set.add(slug)
  localStorage.setItem(KEY, JSON.stringify([...set]))
  emit()
}

export function useReadPosts(): string[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => cache,
  )
}
