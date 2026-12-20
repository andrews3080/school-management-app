import { useState, useEffect } from "react"
import { CalendarCheck, CheckCheck, Save, UsersRound, CircleCheck, Clock, CircleX, ClipboardCheck, BarChart3 } from "lucide-react"
import { getAttendance, saveAttendance, getAttendanceSummary } from "../api/students"
import { useClasses } from "../utils/useClasses"
import { teacherClasses, initials, avatarColor } from "../utils/constants"
import StatCard from "../components/StatCard"

// Today as "2026-12-20" (local date, not UTC)
const todayISO = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

// The three marks and how each looks
const MARKS = [
  { id: "present", label: "Present", icon: CircleCheck, on: "bg-green-600 text-white ring-green-600",  off: "text-green-700 ring-slate-200 hover:bg-green-50" },
  { id: "late",    label: "Late",    icon: Clock,       on: "bg-amber-500 text-white ring-amber-500",  off: "text-amber-700 ring-slate-200 hover:bg-amber-50" },
  { id: "absent",  label: "Absent",  icon: CircleX,     on: "bg-red-600 text-white ring-red-600",      off: "text-red-700 ring-slate-200 hover:bg-red-50" },
]

// ─────────────────────────────────────────────
// Attendance — daily register per class + a term summary.
//   admin   → any class
//   teacher → only classes they teach in (the server checks this too)
// ─────────────────────────────────────────────
function Attendance({ user, currentTerm, showToast }) {
  const isAdmin    = user?.role === "admin"
  const allClasses = useClasses()
  const myClasses  = isAdmin ? allClasses : teacherClasses(user)

  const [tab, setTab]   = useState("register")   // "register" | "summary"
  const [cls, setCls]   = useState("")
  const [date, setDate] = useState(todayISO())

  // Register for the chosen class + date
  const [rows, setRows]       = useState([])   // [{ student_id, fname, lname, status, ... }]
  const [marks, setMarks]     = useState({})   // { studentId: "present" | "late" | "absent" }
  const [loading, setLoading] = useState(false)
  const [saving, setSaving]   = useState(false)
  const [dirty, setDirty]     = useState(false) // unsaved changes?

  // Term summary
  const [summary, setSummary] = useState([])

  // Pick the first class once the list is loaded
  useEffect(() => {
    if (!cls && myClasses.length) setCls(myClasses[0])
  }, [myClasses, cls])

  // Load the register whenever the class or date changes
  useEffect(() => {
    if (!cls || tab !== "register") return
    let outdated = false
    setLoading(true)
    getAttendance(cls, date).then(list => {
      if (outdated) return
      setRows(list)
      setMarks(Object.fromEntries(list.filter(r => r.status).map(r => [r.student_id, r.status])))
      setDirty(false)
      setLoading(false)
    })
    return () => { outdated = true }
  }, [cls, date, tab])

  // Load the term summary
  useEffect(() => {
    if (!cls || tab !== "summary" || !currentTerm?.id) return
    getAttendanceSummary(currentTerm.id, cls).then(setSummary)
  }, [cls, tab, currentTerm])

  const mark = (studentId, status) => {
    setMarks({ ...marks, [studentId]: status })
    setDirty(true)
  }

  const markAllPresent = () => {
    setMarks(Object.fromEntries(rows.map(r => [r.student_id, "present"])))
    setDirty(true)
  }

  const handleSave = async () => {
    const unmarked = rows.filter(r => !marks[r.student_id])
    if (unmarked.length) {
      showToast(`Mark every student first (${unmarked.length} left)`, "error")
      return
    }
    setSaving(true)
    const res = await saveAttendance(cls, date, rows.map(r => ({ studentId: r.student_id, status: marks[r.student_id] })))
    setSaving(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    setDirty(false)
    showToast(`Attendance saved for ${cls}`)
  }

  const count = (s) => rows.filter(r => marks[r.student_id] === s).length
  const alreadyTaken = rows.some(r => r.status)   // was this day saved before?
  const takenBy = rows.find(r => r.recorded_by_name)?.recorded_by_name
  const prettyDate = new Date(date + "T00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })

  // ── No classes (teacher with nothing assigned) ──
  if (!isAdmin && myClasses.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">Attendance</h1>
        <div className="card px-6 py-16 text-center">
          <ClipboardCheck size={40} className="mx-auto text-slate-300 mb-4" aria-hidden="true" />
          <p className="text-lg font-semibold text-slate-800">You haven't been assigned any classes yet</p>
          <p className="text-slate-500 mt-1">Ask your administrator to assign the subjects and classes you teach.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Attendance</h1>
          <p className="text-sm text-slate-500 mt-1">Take the daily register and see each student's attendance this term</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="flex-1 lg:flex-none">
            <span className="sr-only">Class</span>
            <select value={cls} onChange={(e) => setCls(e.target.value)} className="input-base lg:w-44">
              {myClasses.map(c => <option key={c}>{c}</option>)}
            </select>
          </label>
          {tab === "register" && (
            <label className="flex-1 lg:flex-none">
              <span className="sr-only">Date</span>
              <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="input-base lg:w-44" />
            </label>
          )}
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-1 p-1 bg-slate-200/60 rounded-xl w-full sm:w-fit" role="tablist">
        {[
          { id: "register", label: "Take register", icon: CalendarCheck },
          { id: "summary",  label: "Term summary",  icon: BarChart3 },
        ].map(t => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-150
              ${tab === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
          >
            <t.icon size={17} aria-hidden="true" /> {t.label}
          </button>
        ))}
      </div>

      {/* ═════════════ TAKE REGISTER ═════════════ */}
      {tab === "register" && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard label="Students" value={rows.length}       icon={UsersRound}  tone="blue" />
            <StatCard label="Present"  value={count("present")}  icon={CircleCheck} tone="green" />
            <StatCard label="Late"     value={count("late")}     icon={Clock}       tone="amber" />
            <StatCard label="Absent"   value={count("absent")}   icon={CircleX}     tone="red" />
          </div>

          <section className="card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-800">{cls} · {prettyDate}</h2>
                <p className="text-sm text-slate-500">
                  {alreadyTaken
                    ? `Already taken${takenBy ? ` by ${takenBy}` : ""}. You can still make changes.`
                    : "Not taken yet for this day."}
                </p>
              </div>
              {rows.length > 0 && (
                <button onClick={markAllPresent} className="btn-secondary self-start sm:self-auto">
                  <CheckCheck size={17} aria-hidden="true" /> Mark all present
                </button>
              )}
            </div>

            {loading ? (
              <p className="text-center text-slate-500 text-sm py-16">Loading register...</p>
            ) : rows.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <UsersRound size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
                <p className="font-semibold text-slate-700">No students in {cls}</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {rows.map(r => (
                  <li key={r.student_id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${avatarColor(r)}`}>
                        {initials(r)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{r.fname} {r.lname}</p>
                        <p className="text-xs text-slate-500 font-mono">{r.admission_no}</p>
                      </div>
                    </div>

                    {/* Present / Late / Absent */}
                    <div className="flex gap-2" role="radiogroup" aria-label={`Attendance for ${r.fname} ${r.lname}`}>
                      {MARKS.map(m => {
                        const on = marks[r.student_id] === m.id
                        return (
                          <button
                            key={m.id}
                            role="radio"
                            aria-checked={on}
                            onClick={() => mark(r.student_id, m.id)}
                            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-semibold ring-1 transition-colors duration-150 ${on ? m.on : m.off}`}
                          >
                            <m.icon size={16} aria-hidden="true" /> {m.label}
                          </button>
                        )
                      })}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {/* Save bar */}
            {rows.length > 0 && (
              <div className="px-5 py-4 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-sm text-slate-500">
                  {Object.keys(marks).length} of {rows.length} marked
                  {dirty && <span className="ml-2 font-semibold text-amber-700">· Unsaved changes</span>}
                </span>
                <button onClick={handleSave} disabled={saving} className="btn-primary self-start sm:self-auto">
                  <Save size={17} aria-hidden="true" /> {saving ? "Saving..." : "Save attendance"}
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {/* ═════════════ TERM SUMMARY ═════════════ */}
      {tab === "summary" && (
        <section className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-semibold text-slate-800">{cls} · {currentTerm ? `${currentTerm.name} ${currentTerm.year}` : "No current term"}</h2>
            <p className="text-sm text-slate-500">"Present" counts late arrivals too: they came to school.</p>
          </div>
          {summary.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <BarChart3 size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
              <p className="font-semibold text-slate-700">No attendance taken this term yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/80">
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3 text-center">Days</th>
                    <th className="px-5 py-3 text-center">Present</th>
                    <th className="px-5 py-3 text-center">Late</th>
                    <th className="px-5 py-3 text-center">Absent</th>
                    <th className="px-5 py-3">Attendance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {summary.map(s => {
                    const came = s.present + s.late
                    const pct  = s.days ? Math.round((came / s.days) * 100) : 0
                    return (
                      <tr key={s.student_id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3 font-semibold text-slate-800 whitespace-nowrap">{s.fname} {s.lname}</td>
                        <td className="px-5 py-3 text-center tabular-nums">{s.days}</td>
                        <td className="px-5 py-3 text-center tabular-nums text-green-700">{s.present}</td>
                        <td className="px-5 py-3 text-center tabular-nums text-amber-700">{s.late}</td>
                        <td className="px-5 py-3 text-center tabular-nums text-red-700">{s.absent}</td>
                        <td className="px-5 py-3 min-w-40">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden" aria-hidden="true">
                              <div className={`h-full rounded-full ${pct >= 90 ? "bg-green-500" : pct >= 75 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="font-semibold text-slate-800 tabular-nums w-11 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default Attendance
