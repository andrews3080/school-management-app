import { useState, useEffect } from "react"
import {
  CalendarDays, ClipboardList, UsersRound, School, Award, ArrowRight,
  BookOpen, CircleAlert, CircleCheck, Info,
} from "lucide-react"
import { getTermAssessments } from "../api/students"
import StatCard from "../components/StatCard"
import {
  num, initials, avatarColor, teacherClasses, assignmentsBySubject,
} from "../utils/constants"

// "Good morning" / "Good afternoon" / "Good evening"
const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}

// White box with a title row
function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

// ─────────────────────────────────────────────
// TeacherDashboard — what a TEACHER sees on the Dashboard.
// Everything here is about the subjects/classes they teach.
// No fee information (the server doesn't send any to teachers either).
// ─────────────────────────────────────────────
function TeacherDashboard({ students, user, currentTerm, onNavigate }) {
  const [assessments, setAssessments] = useState([])  // only THEIR subjects (server filters)
  const [loading, setLoading]         = useState(true)

  useEffect(() => {
    if (!currentTerm?.id) { setLoading(false); return }
    getTermAssessments(currentTerm.id).then(a => {
      setAssessments(a)
      setLoading(false)
    })
  }, [currentTerm])

  const assignments = user?.assignments || []
  const classes     = teacherClasses(user)
  const bySubject   = assignmentsBySubject(assignments)
  const firstName   = user?.name?.split(" ")[0] || ""

  // Scores I should enter this term = for every class I teach a subject in,
  // every student in that class needs a score for that subject.
  const expected = assignments.reduce(
    (sum, a) => sum + students.filter(s => s.cls === a.cls).length, 0
  )
  const recorded = assessments.length
  const progress = expected > 0 ? Math.min(100, Math.round((recorded / expected) * 100)) : 0
  const average  = recorded ? Math.round(assessments.reduce((s, a) => s + num(a.score), 0) / recorded) : 0

  // Which (subject, class) pairs still have students without a score?
  const todo = assignments.map(a => {
    const inClass = students.filter(s => s.cls === a.cls)
    const done    = assessments.filter(x => x.cls === a.cls && x.subject_id === a.subject_id).length
    return { ...a, total: inClass.length, done, missing: inClass.length - done }
  }).filter(t => t.total > 0)

  const missingTotal = todo.reduce((s, t) => s + Math.max(0, t.missing), 0)

  // ── Teacher with nothing assigned yet ──
  if (assignments.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold text-slate-900">{greeting()}, {firstName}</h1>
        <div className="card px-6 py-16 text-center">
          <BookOpen size={40} className="mx-auto text-slate-300 mb-4" aria-hidden="true" />
          <p className="text-lg font-semibold text-slate-800">You haven't been assigned any subjects yet</p>
          <p className="text-slate-500 mt-1 max-w-md mx-auto">
            Ask your school administrator to assign the subjects and classes you teach.
            They'll appear here once that's done.
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">

      {/* ── Welcome banner ── */}
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-br from-teal-600 via-teal-700 to-blue-800 p-6 sm:p-8 text-white shadow-lg shadow-teal-900/20">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" aria-hidden="true" />
        <div className="absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-white/5" aria-hidden="true" />

        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div>
            <p className="text-teal-100 text-sm font-medium flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden="true" />
              {currentTerm ? `${currentTerm.name} · ${currentTerm.year}` : "No current term set"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold mt-2">{greeting()}, {firstName}</h1>
            <p className="text-teal-50 mt-1.5 max-w-lg">
              {missingTotal > 0
                ? `You have ${missingTotal} score${missingTotal === 1 ? "" : "s"} left to enter this term.`
                : "All your scores for this term are entered. Well done!"}
            </p>
          </div>
          <button
            onClick={() => onNavigate("terms")}
            className="inline-flex items-center gap-2 bg-white text-teal-800 font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm hover:bg-teal-50 active:scale-[0.98] transition-all self-start sm:self-auto"
          >
            <ClipboardList size={17} aria-hidden="true" /> Enter scores
          </button>
        </div>
      </section>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="My classes"   value={classes.length}   sub={classes.join(", ")}           icon={School}        tone="violet" />
        <StatCard label="My students"  value={students.length}  sub="In the classes you teach"     icon={UsersRound}    tone="blue"
          onClick={() => onNavigate("students")} />
        <StatCard label="Scores entered" value={`${recorded} / ${expected}`} sub={`${progress}% complete`} icon={ClipboardList} tone="teal"
          onClick={() => onNavigate("terms")} />
        <StatCard label="Average score" value={recorded ? `${average}%` : "—"} sub="Across your subjects" icon={Award} tone="amber" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* ── Progress per subject & class ── */}
        <Panel
          title="Score entry progress"
          subtitle="Students with a score this term, per subject and class"
          action={
            <button
              onClick={() => onNavigate("terms")}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 rounded-lg px-2 py-1 -mr-2 hover:bg-brand-50 transition-colors"
            >
              Open <ArrowRight size={15} aria-hidden="true" />
            </button>
          }
          className="xl:col-span-2"
        >
          {loading ? (
            <p className="text-sm text-slate-500 text-center py-10">Loading...</p>
          ) : todo.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-10">No students in your classes yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100 -my-2">
              {todo.map(t => {
                const pct  = t.total > 0 ? Math.round((t.done / t.total) * 100) : 0
                const done = t.missing <= 0
                return (
                  <li key={`${t.cls}-${t.subject_id}`} className="py-3.5">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{t.subject_name}</p>
                        <p className="text-xs text-slate-500">{t.cls}</p>
                      </div>
                      <span className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap ${done ? "text-green-700" : "text-slate-700"}`}>
                        {done
                          ? <><CircleCheck size={16} aria-hidden="true" /> Complete</>
                          : <>{t.done} / {t.total} <span className="font-normal text-slate-500">entered</span></>}
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden" aria-hidden="true">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${done ? "bg-green-500" : "bg-teal-600"}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        {/* ── What I teach ── */}
        <Panel title="What I teach" subtitle="Set by your administrator">
          <ul className="space-y-4">
            {Object.entries(bySubject).map(([subject, cls]) => (
              <li key={subject}>
                <p className="font-semibold text-slate-800 flex items-center gap-2">
                  <BookOpen size={16} className="text-teal-600" aria-hidden="true" />
                  {subject}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {cls.map(c => (
                    <span key={c} className="text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">{c}</span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-slate-500 mt-6 flex items-start gap-1.5">
            <Info size={14} className="flex-shrink-0 mt-px" aria-hidden="true" />
            Something wrong here? Ask your administrator to update it.
          </p>
        </Panel>
      </div>

      {/* ── Lowest scores (students who may need help) ── */}
      {assessments.length > 0 && (
        <Panel title="May need extra help" subtitle="Your lowest scores this term (below 50%)">
          {assessments.filter(a => num(a.score) < 50).length === 0 ? (
            <p className="text-sm text-slate-500 flex items-center gap-2">
              <CircleCheck size={16} className="text-green-600" aria-hidden="true" />
              No scores below 50% this term.
            </p>
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {assessments
                .filter(a => num(a.score) < 50)
                .sort((a, b) => num(a.score) - num(b.score))
                .slice(0, 6)
                .map(a => (
                  <li key={a.id} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${avatarColor(a)}`}>
                      {initials(a)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{a.fname} {a.lname}</p>
                      <p className="text-xs text-slate-500">{a.subject_name} · {a.cls}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-red-700">
                      <CircleAlert size={15} aria-hidden="true" /> {num(a.score)}%
                    </span>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
      )}
    </div>
  )
}

export default TeacherDashboard
