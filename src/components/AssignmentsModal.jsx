import { useState, useEffect } from "react"
import Modal from "./Modal"
import { getSubjects, updateAssignments } from "../api/students"
import { useClasses } from "../utils/useClasses"

// A key for one tick box, e.g. "Class 3|1" (class 3, subject id 1)
const keyOf = (cls, subjectId) => `${cls}|${subjectId}`

// ─────────────────────────────────────────────
// AssignmentsModal — admin chooses what a teacher teaches.
// A grid: one row per class, one column per subject. Tick a box =
// "this teacher teaches this subject in this class".
//
//   Subject teacher (e.g. Maths in Class 3–6) → tick the Maths column for those classes
//   Class teacher (everything in Class 2)     → click "All" on the Class 2 row
//
// Props: teacher ({ id, name, assignments }), onClose, onSaved, showToast
// ─────────────────────────────────────────────
function AssignmentsModal({ teacher, onClose, onSaved, showToast }) {
  const CLASSES = useClasses()   // one grid row per class, in the admin's order
  const [subjects, setSubjects] = useState([])
  const [saving, setSaving]     = useState(false)
  // Set of ticked boxes, starting from the teacher's current assignments
  const [ticked, setTicked] = useState(
    () => new Set((teacher.assignments || []).map(a => keyOf(a.cls, a.subject_id)))
  )

  useEffect(() => {
    getSubjects().then(setSubjects)
  }, [])

  // Tick / untick one box
  const toggle = (cls, subjectId) => {
    const next = new Set(ticked)
    const k = keyOf(cls, subjectId)
    next.has(k) ? next.delete(k) : next.add(k)
    setTicked(next)
  }

  // Tick a whole row (class teacher) — or untick it if it's already full
  const toggleRow = (cls) => {
    const next = new Set(ticked)
    const full = subjects.every(s => ticked.has(keyOf(cls, s.id)))
    subjects.forEach(s => full ? next.delete(keyOf(cls, s.id)) : next.add(keyOf(cls, s.id)))
    setTicked(next)
  }

  // Tick a whole column (this subject in every class) — or untick it
  const toggleColumn = (subjectId) => {
    const next = new Set(ticked)
    const full = CLASSES.every(c => ticked.has(keyOf(c, subjectId)))
    CLASSES.forEach(c => full ? next.delete(keyOf(c, subjectId)) : next.add(keyOf(c, subjectId)))
    setTicked(next)
  }

  const handleSave = async () => {
    // Turn the ticked boxes back into [{ cls, subject_id }, ...]
    const list = [...ticked].map(k => {
      const [cls, id] = k.split("|")
      return { cls, subject_id: Number(id) }
    })
    setSaving(true)
    const res = await updateAssignments(teacher.id, list)
    setSaving(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`Saved what ${teacher.name} teaches`)
    onSaved()
  }

  return (
    <Modal
      title={`What does ${teacher.name} teach?`}
      subtitle="Tick each subject they teach in each class. They'll only see those students and enter those scores."
      onClose={onClose}
      width="860px"
    >
      {subjects.length === 0 ? (
        <p className="text-center text-slate-500 text-sm py-10">Loading subjects...</p>
      ) : (
        <>
          {/* The grid scrolls sideways inside the pop-up on small screens */}
          <div className="overflow-x-auto -mx-6 px-6">
            <table className="w-full text-sm border-separate border-spacing-0">
              <thead>
                <tr>
                  <th className="text-left px-2 py-2 sticky left-0 bg-white" />
                  {subjects.map(s => (
                    <th key={s.id} className="px-1 py-2 align-bottom">
                      {/* Click a subject name to tick/untick it in every class */}
                      <button
                        onClick={() => toggleColumn(s.id)}
                        title={`Tick ${s.name} for every class`}
                        className="text-xs font-semibold text-slate-600 hover:text-brand-700 hover:bg-brand-50 rounded-md px-1.5 py-1 leading-tight w-20"
                      >
                        {s.name}
                      </button>
                    </th>
                  ))}
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody>
                {CLASSES.map(cls => {
                  const rowFull = subjects.every(s => ticked.has(keyOf(cls, s.id)))
                  return (
                    <tr key={cls} className="hover:bg-slate-50">
                      <th scope="row" className="text-left px-2 py-2 font-semibold text-slate-700 whitespace-nowrap sticky left-0 bg-white">
                        {cls}
                      </th>
                      {subjects.map(s => (
                        <td key={s.id} className="text-center px-1 py-2">
                          <input
                            type="checkbox"
                            checked={ticked.has(keyOf(cls, s.id))}
                            onChange={() => toggle(cls, s.id)}
                            aria-label={`${s.name} in ${cls}`}
                            className="w-5 h-5 accent-brand-600 cursor-pointer"
                          />
                        </td>
                      ))}
                      <td className="px-2 py-2 text-right">
                        <button
                          onClick={() => toggleRow(cls)}
                          className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-2 py-1 rounded-md whitespace-nowrap"
                        >
                          {rowFull ? "Clear" : "All"}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500 mt-4">
            Tip: click a <span className="font-semibold">subject name</span> to tick it for every class,
            or <span className="font-semibold">All</span> on a row for a class teacher who teaches everything.
          </p>

          <div className="flex items-center justify-between gap-3 mt-6 pt-4 border-t border-slate-100">
            <span className="text-sm text-slate-500">{ticked.size} selected</span>
            <div className="flex gap-2">
              <button onClick={onClose} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </>
      )}
    </Modal>
  )
}

export default AssignmentsModal
