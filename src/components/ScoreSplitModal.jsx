import { useState } from "react"
import { SlidersHorizontal, TriangleAlert } from "lucide-react"
import Modal from "./Modal"
import Field from "./Field"
import { setScoreSplit } from "../api/students"
import { splitFor, num } from "../utils/constants"

// Common splits as one-tap buttons (class % / exam %)
const PRESETS = [30, 40, 50]

// ─────────────────────────────────────────────
// ScoreSplitModal — choose how a subject is marked in a class this term:
//   class score %  +  exam score %  =  100
// e.g. 40 / 60 means class work is out of 40 and the exam out of 60.
//
// Changing it RESCALES scores already entered, keeping each mark's
// proportion (24/30 → 32/40). The teacher sees how many first.
//
// Props:
//   termId, termLabel
//   choices    – [{ cls, subject_id, subject_name }] the user may set
//                (teacher: what they teach; admin: every class × subject)
//   settings   – saved splits for this term (from getScoreSettings)
//   assessments – this term's scores (to count how many will be rescaled)
//   onClose, onSaved, showToast
// ─────────────────────────────────────────────
function ScoreSplitModal({ termId, termLabel, choices, settings, assessments, onClose, onSaved, showToast }) {
  const classes = [...new Set(choices.map(c => c.cls))]
  const [cls, setCls] = useState(classes[0] || "")
  const subjectsInClass = choices.filter(c => c.cls === cls)
  const [subjectId, setSubjectId] = useState(subjectsInClass[0]?.subject_id || "")

  const current = splitFor(settings, cls, subjectId)
  const [classPct, setClassPct] = useState(String(current.classMax))
  const [saving, setSaving] = useState(false)

  // When the class or subject changes, show that subject's current split
  const pick = (newCls, newSubject) => {
    setCls(newCls)
    setSubjectId(newSubject)
    setClassPct(String(splitFor(settings, newCls, newSubject).classMax))
  }

  const classMax = Number(classPct)
  const valid    = classPct !== "" && Number.isInteger(classMax) && classMax >= 0 && classMax <= 100
  const examMax  = valid ? 100 - classMax : null
  const changed  = valid && classMax !== current.classMax

  // Scores that will be rescaled (entered with a split, in this class + subject)
  const affected = assessments.filter(a =>
    a.cls === cls && Number(a.subject_id) === Number(subjectId) && a.class_score != null
  )
  const example = affected[0]

  const handleSave = async () => {
    if (!valid) {
      showToast("Class score % must be a whole number from 0 to 100", "error")
      return
    }
    setSaving(true)
    const res = await setScoreSplit(termId, cls, Number(subjectId), classMax)
    setSaving(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(
      `Split for ${subjectsInClass.find(s => Number(s.subject_id) === Number(subjectId))?.subject_name} in ${cls} set to ${classMax} / ${examMax}` +
      (res.rescaled ? `. ${res.rescaled} score${res.rescaled === 1 ? "" : "s"} rescaled.` : "")
    )
    onSaved()
  }

  if (choices.length === 0) {
    return (
      <Modal title="Score split" onClose={onClose} width="440px">
        <p className="text-slate-600">You haven't been assigned any subjects yet, so there's nothing to set.</p>
      </Modal>
    )
  }

  return (
    <Modal
      title="Score split"
      subtitle={`How a subject is marked in a class · ${termLabel}`}
      onClose={onClose}
      width="480px"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
        <Field label="Class">
          <select
            value={cls}
            onChange={(e) => {
              const first = choices.find(c => c.cls === e.target.value)
              pick(e.target.value, first?.subject_id || "")
            }}
            className="input-base"
          >
            {classes.map(c => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Subject">
          <select value={subjectId} onChange={(e) => pick(cls, e.target.value)} className="input-base">
            {subjectsInClass.map(s => <option key={s.subject_id} value={s.subject_id}>{s.subject_name}</option>)}
          </select>
        </Field>
      </div>

      <p className="text-sm text-slate-500 -mt-1 mb-4">
        Currently <span className="font-semibold text-slate-800">{current.classMax} / {current.examMax}</span>
        {settings.some(s => s.cls === cls && Number(s.subject_id) === Number(subjectId)) ? "" : " (the default)"}
      </p>

      {/* Quick choices */}
      <p className="text-sm font-medium text-slate-700 mb-1.5">New split</p>
      <div className="flex gap-2 mb-3">
        {PRESETS.map(p => (
          <button
            key={p}
            onClick={() => setClassPct(String(p))}
            aria-pressed={classMax === p}
            className={`flex-1 px-3 py-2 rounded-xl text-sm font-semibold ring-1 transition-colors
              ${classMax === p ? "bg-brand-600 text-white ring-brand-600" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"}`}
          >
            {p} / {100 - p}
          </button>
        ))}
      </div>

      {/* Any split */}
      <div className="grid grid-cols-2 gap-x-3">
        <Field label="Class score %">
          <input
            type="number" min="0" max="100" step="1"
            value={classPct}
            onChange={(e) => setClassPct(e.target.value)}
            className={`input-base tabular-nums ${valid ? "" : "input-error"}`}
          />
        </Field>
        <Field label="Exam score %">
          <input value={valid ? examMax : "—"} readOnly tabIndex={-1} className="input-base tabular-nums bg-slate-50 text-slate-600" />
        </Field>
      </div>

      {/* What happens to scores already entered */}
      {changed && affected.length > 0 && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 ring-1 ring-amber-200 text-sm text-amber-900">
          <TriangleAlert size={17} className="flex-shrink-0 mt-px text-amber-600" aria-hidden="true" />
          <p>
            <strong>{affected.length} score{affected.length === 1 ? "" : "s"}</strong> already entered will be rescaled to the new split,
            keeping each mark's proportion
            {example && example.class_max != null && Number(example.class_max) > 0 && (
              <> (e.g. {example.fname}'s class score {num(example.class_score)}/{num(example.class_max)} →{" "}
              {Math.round((num(example.class_score) * classMax / num(example.class_max)) * 100) / 100}/{classMax})</>
            )}. Totals and grades will be recalculated.
          </p>
        </div>
      )}

      <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-slate-100">
        <button onClick={onClose} className="btn-secondary">Cancel</button>
        <button onClick={handleSave} disabled={saving || !changed} className="btn-primary">
          <SlidersHorizontal size={17} aria-hidden="true" />
          {saving ? "Saving..." : affected.length && changed ? `Save & rescale ${affected.length}` : "Save split"}
        </button>
      </div>
    </Modal>
  )
}

export default ScoreSplitModal
