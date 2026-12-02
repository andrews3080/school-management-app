import { useEffect, useSyncExternalStore } from "react"
import { getClasses } from "../api/students"

// ─────────────────────────────────────────────
// useClasses() — the school's classes, loaded from the server.
//
//   const classNames = useClasses()          // ["KG 1", "Class 1", "JHS 1", ...]
//   const classes    = useClasses(true)      // full rows: [{ id, name, student_count, ... }]
//
// The list is loaded ONCE and shared by every page. After an admin adds,
// renames, reorders or deletes a class, call refreshClasses() and every
// page using this hook updates at the same time.
// ─────────────────────────────────────────────

const EMPTY = []
let rows    = EMPTY          // full rows from the server
let names   = EMPTY          // just the names (kept so it's the same array until the list changes)
let loaded  = false          // false = load it the next time a page needs it
let loading = false          // a request is in progress, so don't send another
const listeners = new Set()

export const refreshClasses = async () => {
  loading = true
  const list = await getClasses()
  loading = false
  // An empty list may mean the request failed (e.g. logged out), so don't
  // treat it as final: the next page that needs classes will ask again.
  loaded = list.length > 0
  rows   = list
  names  = list.map(c => c.name)
  listeners.forEach(fn => fn())
  return list
}

const subscribe = (fn) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useClasses(fullRows = false) {
  const value = useSyncExternalStore(subscribe, () => (fullRows ? rows : names))

  useEffect(() => {
    if (!loaded && !loading) refreshClasses()
  }, [])

  return value
}
