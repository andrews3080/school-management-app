import { useState, useEffect } from "react"
import { UserCheck, Trash2, UserMinus, Search } from "lucide-react"
import { getStudents, reinstateStudent, deleteStudent } from "../api/students"
import ConfirmModal from "./ConfirmModal"
import { initials, avatarColor } from "../utils/constants"

// ─────────────────────────────────────────────
// WithdrawnStudents (admins only) — students who have left the school.
// Their records are kept. From here you can:
//   • Reinstate (bring them back into the active lists)
//   • Delete permanently — only allowed if they have no payments or scores
//
// Props: showToast, onReinstated(student) – adds them back to the active list
// ─────────────────────────────────────────────
function WithdrawnStudents({ showToast, onReinstated }) {
  const [list, setList]       = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState("")
  const [confirm, setConfirm] = useState(null)   // student to delete
  const [busyId, setBusyId]   = useState(null)

  useEffect(() => {
    getStudents("withdrawn").then(s => { setList(s); setLoading(false) })
  }, [])

  const handleReinstate = async (s) => {
    setBusyId(s.id)
    const res = await reinstateStudent(s.id)
    setBusyId(null)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    setList(list.filter(x => x.id !== s.id))
    onReinstated(res)
    showToast(`${s.fname} ${s.lname} is back in ${s.cls}`)
  }

  const handleDelete = async () => {
    const res = await deleteStudent(confirm.id)
    if (res.error) {
      showToast(res.error, "error")
    } else {
      setList(list.filter(x => x.id !== confirm.id))
      showToast(`${confirm.fname} ${confirm.lname} deleted`, "info")
    }
    setConfirm(null)
  }

  const shown = list.filter(s =>
    `${s.fname} ${s.lname} ${s.cls} ${s.left_reason || ""}`.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <section className="card overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-slate-100">
        <div className="relative">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search withdrawn students..."
            aria-label="Search withdrawn students"
            className="input-base pl-10"
          />
        </div>
      </div>

      {loading ? (
        <p className="text-center text-slate-500 text-sm py-16">Loading...</p>
      ) : shown.length === 0 ? (
        <div className="px-5 py-16 text-center">
          <UserMinus size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
          <p className="font-semibold text-slate-700">{list.length ? "No matches" : "No withdrawn students"}</p>
          <p className="text-sm text-slate-500 mt-1">Students who leave the school will appear here, with their records kept.</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {shown.map(s => (
            <li key={s.id} className="flex items-center gap-3 px-5 py-3.5">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 opacity-70 ${avatarColor(s)}`}>
                {initials(s)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-800 truncate">{s.fname} {s.lname}</p>
                <p className="text-sm text-slate-500">
                  {s.cls} · Left {s.left_on ? new Date(s.left_on).toLocaleDateString("en-GB", { dateStyle: "medium" }) : "—"}
                  {s.left_reason ? ` · ${s.left_reason}` : ""}
                </p>
              </div>
              <button
                onClick={() => handleReinstate(s)}
                disabled={busyId === s.id}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <UserCheck size={16} aria-hidden="true" /> Reinstate
              </button>
              <button
                onClick={() => setConfirm(s)}
                aria-label={`Delete ${s.fname} ${s.lname} permanently`}
                title="Delete permanently (only if no payments or scores)"
                className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 size={17} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {confirm && (
        <ConfirmModal
          message={`${confirm.fname} ${confirm.lname} will be deleted permanently. This only works if they have no payments or scores; otherwise keep them as withdrawn.`}
          onConfirm={handleDelete}
          onCancel={() => setConfirm(null)}
        />
      )}
    </section>
  )
}

export default WithdrawnStudents
