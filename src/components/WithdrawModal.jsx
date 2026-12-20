import { useState } from "react"
import { UserMinus } from "lucide-react"
import Modal from "./Modal"
import Field from "./Field"
import { withdrawStudent, deleteStudent } from "../api/students"

// Common reasons a student leaves (the admin can also type their own)
const REASONS = [
  "Transferred to another school",
  "Completed school",
  "Family moved away",
  "Fees not paid",
  "Other",
]

// Today as "2026-12-20" (for the date box)
const todayISO = () => new Date().toISOString().slice(0, 10)

// ─────────────────────────────────────────────
// WithdrawModal — mark a student as having left the school.
// Their payments and scores are KEPT; they just leave the active lists.
// (A student added by mistake, with no payments or scores, can be deleted
//  instead — the server refuses if they have any records.)
//
// Props: student, onClose, onDone(studentId) – removes them from the list, showToast
// ─────────────────────────────────────────────
function WithdrawModal({ student, onClose, onDone, showToast }) {
  const [reason, setReason] = useState(REASONS[0])
  const [other, setOther]   = useState("")
  const [date, setDate]     = useState(todayISO())
  const [busy, setBusy]     = useState(false)

  const name = `${student.fname} ${student.lname}`

  const handleWithdraw = async () => {
    const finalReason = reason === "Other" ? other.trim() : reason
    if (!finalReason) {
      showToast("Please type the reason", "error")
      return
    }
    setBusy(true)
    const res = await withdrawStudent(student.id, finalReason, date)
    setBusy(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${name} marked as withdrawn. Their records are kept.`, "info")
    onDone(student.id)
  }

  // For mistakes only — the server refuses if the student has payments or scores
  const handleDelete = async () => {
    setBusy(true)
    const res = await deleteStudent(student.id)
    setBusy(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${name} deleted`, "info")
    onDone(student.id)
  }

  return (
    <Modal title={`Withdraw ${name}`} subtitle={`${student.cls} · for students who have left the school`} onClose={onClose} width="460px">
      <p className="text-sm text-slate-600 mb-4 -mt-1">
        {name} will be removed from class lists, but their <strong>payments, receipts and scores are kept</strong>.
        You can bring them back at any time.
      </p>

      <Field label="Reason for leaving">
        <select value={reason} onChange={(e) => setReason(e.target.value)} className="input-base">
          {REASONS.map(r => <option key={r}>{r}</option>)}
        </select>
      </Field>

      {reason === "Other" && (
        <Field label="Please describe">
          <input value={other} onChange={(e) => setOther(e.target.value)} autoFocus className="input-base" placeholder="e.g. Health reasons" />
        </Field>
      )}

      <Field label="Date they left">
        <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} className="input-base" />
      </Field>

      <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-slate-100">
        <button onClick={onClose} className="btn-secondary">Cancel</button>
        <button onClick={handleWithdraw} disabled={busy} className="btn-primary">
          <UserMinus size={17} aria-hidden="true" /> {busy ? "Saving..." : "Withdraw student"}
        </button>
      </div>

      {/* Mistakes only */}
      <p className="text-xs text-slate-500 mt-4 text-center">
        Added this student by mistake?{" "}
        <button onClick={handleDelete} disabled={busy} className="font-semibold text-red-600 hover:text-red-700 underline underline-offset-2">
          Delete permanently
        </button>{" "}
        (only possible if they have no payments or scores)
      </p>
    </Modal>
  )
}

export default WithdrawModal
