import { useState, useEffect } from "react"
import { CalendarPlus, CalendarCheck, CircleCheck } from "lucide-react"
import Modal from "./Modal"
import { getYears, getTerms, createYear, setCurrentTerm } from "../api/students"

// "2024-09-01T00:00:00.000Z" → "1 Sep 2024"   (or "No dates" if empty)
const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : null

// The year after the newest one, e.g. "2024/2025" → "2025/2026"
const nextYearLabel = (years) => {
  const starts = years.map(y => parseInt(y.year)).filter(Boolean)
  const start  = starts.length ? Math.max(...starts) + 1 : new Date().getFullYear()
  return `${start}/${start + 1}`
}

const emptyDates = [{ start_date: "", end_date: "" }, { start_date: "", end_date: "" }, { start_date: "", end_date: "" }]

// ─────────────────────────────────────────────
// YearsManager — pop-up for admins to:
//   • see every academic year and its terms (past and future)
//   • make any term the "current" term
//   • add a new academic year (Term 1–3 are created automatically)
//
// Props:
//   onClose   – close the pop-up
//   onChanged – runs after something changed, so the page/app can reload
//   showToast – show a message
// ─────────────────────────────────────────────
function YearsManager({ onClose, onChanged, showToast }) {
  const [years, setYears]     = useState([])   // each year includes its .terms
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId]   = useState(null) // term being switched right now

  // New year form
  const [showForm, setShowForm]       = useState(false)
  const [newYear, setNewYear]         = useState("")
  const [dates, setDates]             = useState(emptyDates)
  const [makeCurrent, setMakeCurrent] = useState(true)
  const [saving, setSaving]           = useState(false)
  const [formError, setFormError]     = useState("")

  // Load all years, then the terms of each year
  const load = async () => {
    const ys = await getYears()
    const withTerms = await Promise.all(
      ys.map(async y => ({ ...y, terms: await getTerms(y.id) }))
    )
    setYears(withTerms)
    setNewYear(nextYearLabel(ys))
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  // ── Make a term current ──
  const handleSetCurrent = async (term, yearLabel) => {
    setBusyId(term.id)
    const res = await setCurrentTerm(term.id)
    setBusyId(null)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${term.name} · ${yearLabel} is now the current term`)
    await load()
    onChanged(term)
  }

  // ── Create a new year ──
  const updateDate = (i, field, value) =>
    setDates(dates.map((d, idx) => (idx === i ? { ...d, [field]: value } : d)))

  const handleCreate = async () => {
    setFormError("")
    if (!/^\d{4}\/\d{4}$/.test(newYear.trim())) {
      setFormError('Year must look like "2025/2026"')
      return
    }
    // If both dates are given, the end must be after the start
    const badTerm = dates.findIndex(d => d.start_date && d.end_date && d.end_date <= d.start_date)
    if (badTerm !== -1) {
      setFormError(`Term ${badTerm + 1}: the end date must be after the start date`)
      return
    }

    setSaving(true)
    const created = await createYear(newYear.trim(), dates)
    if (created.error) {
      setSaving(false)
      setFormError(created.error)
      return
    }

    // Optionally make Term 1 of the new year the current term
    if (makeCurrent && created.terms?.[0]) {
      const res = await setCurrentTerm(created.terms[0].id)
      if (res.error) showToast(res.error, "error")
    }
    setSaving(false)

    showToast(`${created.year} created${makeCurrent ? " — Term 1 is now current" : ""}`)
    setShowForm(false)
    setDates(emptyDates)
    await load()
    onChanged(makeCurrent ? created.terms[0] : null, created)
  }

  return (
    <Modal
      title="Academic years"
      subtitle="See past and upcoming years, and choose the current term"
      onClose={onClose}
      width="640px"
    >
      {/* ── Add a new year ── */}
      {!showForm ? (
        <button onClick={() => setShowForm(true)} className="btn-primary w-full mb-5">
          <CalendarPlus size={18} aria-hidden="true" /> Add new academic year
        </button>
      ) : (
        <div className="mb-6 p-4 rounded-2xl bg-brand-50/60 ring-1 ring-brand-100">
          <h3 className="font-semibold text-slate-800 mb-3">New academic year</h3>

          {formError && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 ring-1 ring-red-100 rounded-lg px-3 py-2 mb-3">
              {formError}
            </p>
          )}

          <label className="block mb-4">
            <span className="text-sm font-medium text-slate-700 mb-1.5 block">Year</span>
            <input
              value={newYear}
              onChange={(e) => setNewYear(e.target.value)}
              placeholder="2025/2026"
              className="input-base sm:w-48"
            />
          </label>

          {/* Optional dates for each term */}
          <p className="text-sm font-medium text-slate-700 mb-2">
            Term dates <span className="font-normal text-slate-500">(optional, you can leave these empty)</span>
          </p>
          <div className="space-y-2 mb-4">
            {dates.map((d, i) => (
              <div key={i} className="grid grid-cols-[4.5rem_1fr_1fr] items-center gap-2">
                <span className="text-sm font-semibold text-slate-600">Term {i + 1}</span>
                <input
                  type="date"
                  aria-label={`Term ${i + 1} start date`}
                  value={d.start_date}
                  onChange={(e) => updateDate(i, "start_date", e.target.value)}
                  className="input-base py-2"
                />
                <input
                  type="date"
                  aria-label={`Term ${i + 1} end date`}
                  value={d.end_date}
                  onChange={(e) => updateDate(i, "end_date", e.target.value)}
                  className="input-base py-2"
                />
              </div>
            ))}
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 mb-4 cursor-pointer">
            <input
              type="checkbox"
              checked={makeCurrent}
              onChange={(e) => setMakeCurrent(e.target.checked)}
              className="w-4 h-4 accent-brand-600"
            />
            Make Term 1 of this year the current term
          </label>

          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowForm(false); setFormError("") }} className="btn-secondary">Cancel</button>
            <button onClick={handleCreate} disabled={saving} className="btn-primary">
              {saving ? "Creating..." : "Create year"}
            </button>
          </div>
        </div>
      )}

      {/* ── List of years ── */}
      {loading ? (
        <p className="text-center text-slate-500 text-sm py-8">Loading years...</p>
      ) : (
        <div className="space-y-4">
          {years.map(y => (
            <section key={y.id} className={`rounded-2xl ring-1 overflow-hidden ${y.is_current ? "ring-brand-200" : "ring-slate-200"}`}>
              {/* Year heading */}
              <div className={`flex items-center justify-between px-4 py-3 ${y.is_current ? "bg-brand-50" : "bg-slate-50"}`}>
                <h3 className="font-semibold text-slate-800">{y.year}</h3>
                {y.is_current && (
                  <span className="text-xs font-semibold text-brand-700 bg-white ring-1 ring-brand-200 px-2 py-0.5 rounded-full">
                    Current year
                  </span>
                )}
              </div>

              {/* Its terms */}
              <ul className="divide-y divide-slate-100">
                {y.terms.map(t => {
                  const start = formatDate(t.start_date)
                  const end   = formatDate(t.end_date)
                  return (
                    <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-slate-800">{t.name}</p>
                        <p className="text-sm text-slate-500">
                          {start || end ? `${start || "?"} – ${end || "?"}` : "No dates set"}
                        </p>
                      </div>

                      {t.is_current ? (
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-700">
                          <CircleCheck size={17} aria-hidden="true" /> Current
                        </span>
                      ) : (
                        <button
                          onClick={() => handleSetCurrent(t, y.year)}
                          disabled={busyId !== null}
                          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                        >
                          <CalendarCheck size={16} aria-hidden="true" />
                          {busyId === t.id ? "Switching..." : "Set as current"}
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500 mt-5">
        Tip: after switching to a new term, use <span className="font-semibold">Setup fees</span> on the
        Fees tab to create that term's fee records for every student.
      </p>
    </Modal>
  )
}

export default YearsManager
