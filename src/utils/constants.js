// ─────────────────────────────────────────────
// Values shared by many pages. Change them HERE only.
// ─────────────────────────────────────────────

// ✏️ The app's brand — shown on the login page, sidebar, browser tab and PDFs.
//    Change it here (and the <title> in index.html) to rename the app.
export const APP_NAME    = "AsSK-Tec"
export const APP_TAGLINE = "School Management System"

// The school's classes are NOT listed here any more: admins manage them on
// the Classes page, and pages get them with useClasses() (utils/useClasses.js).

// Class score + exam score = total out of 100.
// Teachers choose the split for each subject + class + term ("Score split" on
// the Assessments page). These are only the DEFAULT when none is chosen —
// they match DEFAULT_CLASS_MAX / DEFAULT_EXAM_MAX in the backend's helpers/grading.js.
export const CLASS_MAX = 30
export const EXAM_MAX  = 70

// The split for one subject in one class, from the list of saved splits
// → { classMax, examMax }  (falls back to the default 30 + 70)
export const splitFor = (settings, cls, subjectId) => {
  const s = (settings || []).find(x => x.cls === cls && Number(x.subject_id) === Number(subjectId))
  return s
    ? { classMax: Number(s.class_max), examMax: Number(s.exam_max) }
    : { classMax: CLASS_MAX, examMax: EXAM_MAX }
}

// Age in years from a date of birth ("2016-03-14" → 10), or null
export const ageFrom = (dob) => {
  if (!dob) return null
  const d = new Date(dob), now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) age--
  return age
}

// The database sends money as text (e.g. "1500.00"), so turn it into a number first
export const num = (v) => Number(v) || 0

// 1500 → "GH₵1,500"
export const cedis = (v) => `GH₵${num(v).toLocaleString()}`

// Fee status from a term_fees record → "paid" | "partial" | "unpaid" | "none"
export const feeStatus = (fee) => {
  if (!fee) return "none"                        // no fee record for this term
  const due  = num(fee.amount_due)
  const paid = num(fee.amount_paid)
  if (due === 0)    return "none"                // fee not set up yet
  if (paid >= due)  return "paid"
  if (paid > 0)     return "partial"
  return "unpaid"
}

// Label + badge colors for each status (always text + color, never color alone)
export const feeStatusStyles = {
  paid:    { label: "Paid",       cls: "bg-green-50 text-green-700 ring-green-600/20" },
  partial: { label: "Partial",    cls: "bg-amber-50 text-amber-700 ring-amber-600/20" },
  unpaid:  { label: "Unpaid",     cls: "bg-red-50 text-red-700 ring-red-600/20" },
  none:    { label: "No fee set", cls: "bg-slate-50 text-slate-600 ring-slate-500/20" },
}

// ─────────────────────────────────────────────
// Teacher assignments helpers.
// user.assignments looks like:
//   [{ cls: "Class 3", subject_id: 1, subject_name: "Mathematics" }, ...]
// ─────────────────────────────────────────────

// Classes a teacher teaches in, e.g. ["KG 1", "Class 3"]
// (No .sort(): the server already sends assignments in the admin's class
//  order, and sorting A–Z would put "JHS 1" before "KG 1".)
export const teacherClasses = (user) =>
  [...new Set((user?.assignments || []).map(a => a.cls))]

// Subjects a teacher teaches in ONE class: [{ subject_id, subject_name }, ...]
export const teacherSubjectsIn = (user, cls) =>
  (user?.assignments || []).filter(a => a.cls === cls)

// Group assignments by subject for display:
//   { "Mathematics": ["Class 3", "Class 4"], "Science": ["Class 5"] }
export const assignmentsBySubject = (assignments = []) =>
  assignments.reduce((groups, a) => {
    (groups[a.subject_name] ||= []).push(a.cls)
    return groups
  }, {})

// Colored circle with initials for a person
const avatarColors = [
  "bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700", "bg-pink-100 text-pink-700",
  "bg-orange-100 text-orange-700",
]
export const initials = (p) =>
  (p?.fname && p?.lname) ? `${p.fname[0]}${p.lname[0]}`.toUpperCase() : "?"
export const avatarColor = (p) =>
  avatarColors[(p?.fname?.charCodeAt(0) || 0) % avatarColors.length]
