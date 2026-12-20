import { useState } from "react"
import { School, Plus, Pencil, Trash2, Check, X, ChevronUp, ChevronDown, ArrowDownWideNarrow } from "lucide-react"
import { addClass, renameClass, deleteClass, reorderClasses, autoSortClasses } from "../api/students"
import { useClasses, refreshClasses } from "../utils/useClasses"
import ConfirmModal from "./ConfirmModal"

// ─────────────────────────────────────────────
// ClassesManager (admins only) — add, rename, reorder and delete the
// school's classes (KG 1, Class 1, JHS 1, ...).
//
// The order set here is the order classes appear everywhere in the app.
// Renaming a class moves its students and teacher assignments along with it.
// A class with students can't be deleted: move the students first.
//
// Props: showToast, onChanged (called after any change, so the page can reload)
// ─────────────────────────────────────────────
function ClassesManager({ showToast, onChanged }) {
  const classes = useClasses(true)

  // "Add class" box
  const [newName, setNewName] = useState("")
  const [adding, setAdding]   = useState(false)

  // Renaming one class in place
  const [editId, setEditId]     = useState(null)
  const [editName, setEditName] = useState("")

  const [moving, setMoving]   = useState(false)   // a reorder is being saved
  const [confirm, setConfirm] = useState(null)    // the class to delete

  // Reload the shared list (updates every page) and tell the parent
  const reload = async () => {
    await refreshClasses()
    onChanged?.()
  }

  // ── Sort by school level (KG → Class → JHS → SHS) ──
  const [sorting, setSorting] = useState(false)
  const handleAutoSort = async () => {
    setSorting(true)
    const res = await autoSortClasses()
    setSorting(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast("Classes sorted by school level")
    reload()
  }

  // ── Add ──
  const handleAdd = async (e) => {
    e.preventDefault()   // it's a <form>, so pressing Enter works
    if (!newName.trim()) {
      showToast("Enter a class name, e.g. KG 1 or JHS 1", "error")
      return
    }
    setAdding(true)
    const res = await addClass(newName)
    setAdding(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    // The server places it by level (KG before Class 1, JHS after Class 6)
    showToast(res.placed_before
      ? `${res.name} added before ${res.placed_before}`
      : `${res.name} added at the end of the list`)
    setNewName("")
    reload()
  }

  // ── Rename ──
  const startEdit = (c) => {
    setEditId(c.id)
    setEditName(c.name)
  }

  const saveEdit = async () => {
    const res = await renameClass(editId, editName)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`Renamed to ${res.name}`, "info")
    setEditId(null)
    reload()
  }

  // ── Move up / down ──
  const move = async (index, step) => {
    const ids = classes.map(c => c.id)
    const target = index + step
    if (target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target], ids[index]]   // swap the two
    setMoving(true)
    const res = await reorderClasses(ids)
    setMoving(false)
    if (res.error) {
      showToast(res.error, "error")
    }
    reload()
  }

  // ── Delete ──
  const handleDelete = async () => {
    const res = await deleteClass(confirm.id)
    if (res.error) {
      showToast(res.error, "error")
    } else {
      showToast(`${confirm.name} deleted`, "info")
      reload()
    }
    setConfirm(null)
  }

  return (
    <section className="card overflow-hidden">
      <div className="px-5 pt-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Manage classes</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Add classes like KG 1 or JHS 1. They're placed in order automatically
            (Nursery → KG → Class → JHS → SHS). Use the arrows to adjust the order if needed.
          </p>
        </div>
        {/* Undo any manual moves: KG 1, KG 2, Class 1–6, JHS 1–3, ... */}
        <button
          onClick={handleAutoSort}
          disabled={sorting || classes.length < 2}
          className="btn-secondary whitespace-nowrap self-start"
          title="Put every class back in order: KG → Class → JHS"
        >
          <ArrowDownWideNarrow size={17} aria-hidden="true" />
          {sorting ? "Sorting..." : "Sort by school level"}
        </button>
      </div>

      {/* ── Add a class ── */}
      <form onSubmit={handleAdd} className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
        <label className="flex-1">
          <span className="sr-only">New class name</span>
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Nursery 1, KG 2, JHS 3"
            maxLength={50}
            className="input-base"
          />
        </label>
        <button type="submit" disabled={adding} className="btn-primary">
          <Plus size={18} aria-hidden="true" /> {adding ? "Adding..." : "Add class"}
        </button>
      </form>

      {/* ── List ── */}
      {classes.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <School size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
          <p className="font-semibold text-slate-700">No classes yet</p>
          <p className="text-sm text-slate-500 mt-1">Add your first class above.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {classes.map((c, i) => (
            <li key={c.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/70 transition-colors">

              {/* Order arrows */}
              <div className="flex flex-col">
                <button
                  onClick={() => move(i, -1)}
                  disabled={i === 0 || moving}
                  aria-label={`Move ${c.name} up`}
                  title="Move up"
                  className="p-0.5 rounded text-slate-400 hover:text-brand-600 hover:bg-brand-50 disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-slate-400 disabled:cursor-not-allowed"
                >
                  <ChevronUp size={16} />
                </button>
                <button
                  onClick={() => move(i, 1)}
                  disabled={i === classes.length - 1 || moving}
                  aria-label={`Move ${c.name} down`}
                  title="Move down"
                  className="p-0.5 rounded text-slate-400 hover:text-brand-600 hover:bg-brand-50 disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-slate-400 disabled:cursor-not-allowed"
                >
                  <ChevronDown size={16} />
                </button>
              </div>

              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100 flex items-center justify-center flex-shrink-0">
                <School size={19} aria-hidden="true" />
              </div>

              {editId === c.id ? (
                // ── Rename mode ──
                <form
                  onSubmit={(e) => { e.preventDefault(); saveEdit() }}
                  className="flex-1 flex items-center gap-2"
                >
                  <input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => e.key === "Escape" && setEditId(null)}
                    maxLength={50}
                    autoFocus
                    aria-label={`New name for ${c.name}`}
                    className="input-base py-2"
                  />
                  <button type="submit" aria-label="Save name" title="Save"
                    className="p-2 rounded-lg text-green-700 hover:bg-green-50">
                    <Check size={18} />
                  </button>
                  <button type="button" onClick={() => setEditId(null)} aria-label="Cancel rename" title="Cancel"
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100">
                    <X size={18} />
                  </button>
                </form>
              ) : (
                // ── Normal mode ──
                <>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-800 truncate">{c.name}</p>
                    <p className="text-sm text-slate-500">
                      {c.student_count} student{c.student_count === 1 ? "" : "s"}
                      {" · "}
                      {c.teacher_count
                        ? `${c.teacher_count} teacher${c.teacher_count === 1 ? "" : "s"}`
                        : <span className="text-amber-700">No teacher assigned</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => startEdit(c)}
                      aria-label={`Rename ${c.name}`}
                      title="Rename"
                      className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                    >
                      <Pencil size={17} />
                    </button>
                    <button
                      onClick={() => setConfirm(c)}
                      aria-label={`Delete ${c.name}`}
                      title={c.student_count ? "Has students — can't be deleted" : "Delete"}
                      disabled={c.student_count > 0}
                      className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 disabled:cursor-not-allowed"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <p className="px-5 py-3 border-t border-slate-100 text-xs text-slate-500">
        Classes with students can't be deleted. Move the students to another class first, or rename the class instead.
      </p>

      {/* ── Confirm delete ── */}
      {confirm && (
        <ConfirmModal
          message={`${confirm.name} will be removed${confirm.teacher_count ? `, and ${confirm.teacher_count} teacher(s) will no longer be assigned to it` : ""}.`}
          confirmText={`delete ${confirm.name}`}
          onConfirm={handleDelete}
          onCancel={() => setConfirm(null)}
        />
      )}
    </section>
  )
}

export default ClassesManager
