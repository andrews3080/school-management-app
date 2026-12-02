import { useState, useEffect } from "react"
import { BookOpen, Plus, Pencil, Trash2, Check, X, GraduationCap, ClipboardList } from "lucide-react"
import { getSubjects, addSubject, renameSubject, deleteSubject } from "../api/students"
import ConfirmModal from "../components/ConfirmModal"
import StatCard from "../components/StatCard"

// ─────────────────────────────────────────────
// Subjects (admins only) — add, rename and delete the subjects the
// school offers. These appear in assessments and teacher assignments.
// ─────────────────────────────────────────────
function Subjects({ showToast }) {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading]   = useState(true)

  // "Add subject" box
  const [newName, setNewName] = useState("")
  const [adding, setAdding]   = useState(false)

  // Renaming one subject in place
  const [editId, setEditId]     = useState(null)
  const [editName, setEditName] = useState("")

  // Delete confirmation
  const [confirm, setConfirm] = useState(null)   // the subject to delete

  const load = async () => {
    setSubjects(await getSubjects())
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // ── Add ──
  const handleAdd = async (e) => {
    e.preventDefault()   // it's a <form>, so pressing Enter works
    if (newName.trim().length < 2) {
      showToast("Enter a subject name (at least 2 letters)", "error")
      return
    }
    setAdding(true)
    const res = await addSubject(newName)
    setAdding(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${res.name} added`)
    setNewName("")
    load()
  }

  // ── Rename ──
  const startEdit = (s) => {
    setEditId(s.id)
    setEditName(s.name)
  }

  const saveEdit = async () => {
    const res = await renameSubject(editId, editName)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`Renamed to ${res.name}`, "info")
    setEditId(null)
    load()
  }

  // ── Delete ──
  const handleDelete = async () => {
    const res = await deleteSubject(confirm.id)
    if (res.error) {
      showToast(res.error, "error")
    } else {
      showToast(`${confirm.name} deleted`, "info")
      load()
    }
    setConfirm(null)
  }

  const totalScores    = subjects.reduce((sum, s) => sum + (s.score_count || 0), 0)
  const unassignedCount = subjects.filter(s => !s.teacher_count).length

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Subjects</h1>
        <p className="text-sm text-slate-500 mt-1">The subjects your school teaches. Used for scores and teacher assignments.</p>
      </div>

      {/* ── Counts ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Subjects" value={subjects.length} icon={BookOpen} tone="teal" />
        <StatCard label="Scores recorded" value={totalScores} sub="Across all terms" icon={ClipboardList} tone="blue" />
        <StatCard label="Without a teacher" value={unassignedCount}
          sub={unassignedCount ? "Assign on User Management" : "Every subject has a teacher"}
          icon={GraduationCap} tone={unassignedCount ? "amber" : "green"} />
      </div>

      <section className="card overflow-hidden">

        {/* ── Add a subject ── */}
        <form onSubmit={handleAdd} className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
          <label className="flex-1">
            <span className="sr-only">New subject name</span>
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Ghanaian Language, Creative Arts, Career Technology"
              maxLength={100}
              className="input-base"
            />
          </label>
          <button type="submit" disabled={adding} className="btn-primary">
            <Plus size={18} aria-hidden="true" /> {adding ? "Adding..." : "Add subject"}
          </button>
        </form>

        {/* ── List ── */}
        {loading ? (
          <p className="text-center text-slate-500 text-sm py-16">Loading subjects...</p>
        ) : subjects.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <BookOpen size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
            <p className="font-semibold text-slate-700">No subjects yet</p>
            <p className="text-sm text-slate-500 mt-1">Add your first subject above.</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {subjects.map(s => (
              <li key={s.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/70 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 ring-1 ring-teal-100 flex items-center justify-center flex-shrink-0">
                  <BookOpen size={19} aria-hidden="true" />
                </div>

                {editId === s.id ? (
                  // ── Rename mode ──
                  <form
                    onSubmit={(e) => { e.preventDefault(); saveEdit() }}
                    className="flex-1 flex items-center gap-2"
                  >
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => e.key === "Escape" && setEditId(null)}
                      maxLength={100}
                      autoFocus
                      aria-label={`New name for ${s.name}`}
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
                      <p className="font-semibold text-slate-800 truncate">{s.name}</p>
                      <p className="text-sm text-slate-500">
                        {s.teacher_count
                          ? `${s.teacher_count} teacher${s.teacher_count === 1 ? "" : "s"}`
                          : <span className="text-amber-700">No teacher assigned</span>}
                        {" · "}
                        {s.score_count} score{s.score_count === 1 ? "" : "s"}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => startEdit(s)}
                        aria-label={`Rename ${s.name}`}
                        title="Rename"
                        className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        onClick={() => setConfirm(s)}
                        aria-label={`Delete ${s.name}`}
                        title={s.score_count ? "Has scores — can't be deleted" : "Delete"}
                        disabled={s.score_count > 0}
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
          Subjects with scores can't be deleted (that would lose students' results). Rename them instead.
        </p>
      </section>

      {/* ── Confirm delete ── */}
      {confirm && (
        <ConfirmModal
          message={`${confirm.name} will be removed${confirm.teacher_count ? `, and ${confirm.teacher_count} teacher(s) will no longer be assigned to it` : ""}.`}
          confirmText={`delete ${confirm.name}`}
          onConfirm={handleDelete}
          onCancel={() => setConfirm(null)}
        />
      )}
    </div>
  )
}

export default Subjects
