import { useState, useEffect } from "react"
import { FileDown, School, UsersRound, HandCoins, CircleAlert } from "lucide-react"
import { getClassSummary } from "../api/students"
import { generateClassReport } from "../utils/generateReport"
import StatCard from "../components/StatCard"
import ClassesManager from "../components/ClassesManager"
import { useClasses } from "../utils/useClasses"
import { num, cedis } from "../utils/constants"

// Progress bar color + label by how much of the class's fees is collected
const progressStyle = (pct) => {
  if (pct >= 100) return { bar: "bg-green-500", text: "text-green-700", label: "Complete" }
  if (pct >= 50)  return { bar: "bg-brand-600", text: "text-brand-700", label: "On track" }
  return            { bar: "bg-amber-500", text: "text-amber-700", label: "Behind" }
}

// Props: showToast, onClassesChanged (App reloads its student list, since a
//        rename changes the class name on every student in that class)
function Classes({ showToast, onClassesChanged }) {
  const [classes, setClasses] = useState([])   // fee summary, one row per class with students
  const [loading, setLoading] = useState(true)
  const allClasses = useClasses()              // every class, including empty ones

  // Reloaded after a class is renamed / reordered / deleted
  const loadSummary = async () => {
    setClasses(await getClassSummary())
    setLoading(false)
  }

  useEffect(() => {
    getClassSummary().then(list => {
      setClasses(list)
      setLoading(false)
    })
  }, [])

  // School-wide totals for the cards at the top
  const totalStudents  = classes.reduce((s, c) => s + num(c.student_count), 0)
  const totalDue       = classes.reduce((s, c) => s + num(c.total_due), 0)
  const totalCollected = classes.reduce((s, c) => s + num(c.total_collected), 0)

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Classes</h1>
          <p className="text-sm text-slate-500 mt-1">Manage your classes and see fee collection per class for the current term</p>
        </div>
        {classes.length > 0 && (
          <button onClick={() => generateClassReport(classes)} className="btn-primary self-start sm:self-auto">
            <FileDown size={18} aria-hidden="true" /> Export PDF
          </button>
        )}
      </div>

      {/* ── Totals ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Classes"     value={allClasses.length}                icon={School}      tone="violet" />
        <StatCard label="Students"    value={totalStudents}                    icon={UsersRound}  tone="blue" />
        <StatCard label="Collected"   value={cedis(totalCollected)}            icon={HandCoins}   tone="green" sub={`of ${cedis(totalDue)} due`} />
        <StatCard label="Outstanding" value={cedis(totalDue - totalCollected)} icon={CircleAlert} tone="amber" />
      </div>

      {/* ── Add / rename / reorder / delete classes ── */}
      <ClassesManager showToast={showToast} onChanged={() => { loadSummary(); onClassesChanged?.() }} />

      {/* ── One card per class ── */}
      {loading ? (
        <p className="text-center text-slate-500 text-sm py-16">Loading classes...</p>
      ) : classes.length === 0 ? (
        <div className="card px-5 py-16 text-center">
          <School size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
          <p className="font-semibold text-slate-700">No class data for the current term</p>
          <p className="text-sm text-slate-500 mt-1">Set up fees on the Fees &amp; Terms page first.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {classes.map((c) => {
            const due       = num(c.total_due)
            const collected = num(c.total_collected)
            const count     = num(c.student_count)
            const pct       = due > 0 ? Math.round((collected / due) * 100) : 0
            const style     = progressStyle(pct)

            return (
              <article key={c.cls} className="card p-5 hover:shadow-md transition-shadow duration-200">
                {/* Class name + student count */}
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-100 flex items-center justify-center">
                    <School size={22} aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <h2 className="text-lg font-semibold text-slate-800">{c.cls}</h2>
                    <p className="text-sm text-slate-500">{count} {count === 1 ? "student" : "students"}</p>
                  </div>
                  <span className={`text-xs font-semibold ${style.text}`}>{style.label}</span>
                </div>

                {/* Progress */}
                <div className="flex justify-between items-baseline mb-1.5">
                  <span className="text-sm text-slate-600">Fee collection</span>
                  <span className="font-display text-lg font-semibold text-slate-900">{pct}%</span>
                </div>
                <div
                  className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden"
                  role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}
                  aria-label={`${c.cls} fee collection`}
                >
                  <div className={`h-full rounded-full transition-all duration-700 ${style.bar}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>

                {/* Collected vs outstanding */}
                <div className="grid grid-cols-2 gap-3 mt-5 pt-4 border-t border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Collected</p>
                    <p className="font-semibold text-slate-800 tabular-nums">{cedis(collected)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">Outstanding</p>
                    <p className={`font-semibold tabular-nums ${due - collected > 0 ? "text-red-600" : "text-slate-400"}`}>
                      {cedis(due - collected)}
                    </p>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Classes
