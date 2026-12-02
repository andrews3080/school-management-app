import { useState, useEffect, useRef } from "react"
import { Bell, Copy, Check, Phone, PartyPopper, ArrowRight } from "lucide-react"
import { getTermFees } from "../api/students"
import { num, cedis, feeStatus, feeStatusStyles, initials, avatarColor } from "../utils/constants"

// The message copied by "Copy reminder" — paste it into WhatsApp or SMS
const reminderText = (fee, term) =>
  `Dear Parent/Guardian of ${fee.fname} ${fee.lname} (${fee.cls}),\n\n` +
  `This is a friendly reminder that school fees for ${term.name}, ${term.year} ` +
  `have an outstanding balance of ${cedis(num(fee.amount_due) - num(fee.amount_paid))}.\n\n` +
  `Kindly make payment at your earliest convenience. Thank you.\n` +
  `— School Administration`

// ─────────────────────────────────────────────
// NotificationBell (admins only) — top-bar bell showing how many students
// still owe fees this term. Click it for the list.
//
// Props:
//   currentTerm – the current term (from App.jsx)
//   students    – all students (for guardian phone numbers)
//   onViewAll   – opens Fees & Terms filtered to "Still owing"
// ─────────────────────────────────────────────
function NotificationBell({ currentTerm, students, onViewAll }) {
  const [open, setOpen]     = useState(false)
  const [owing, setOwing]   = useState([])     // fee records with a balance
  const [copied, setCopied] = useState(null)   // id of the reminder just copied
  const boxRef = useRef(null)

  // Load who still owes (again every time the panel opens, so it's fresh
  // after payments are recorded)
  const load = async () => {
    if (!currentTerm?.id) { setOwing([]); return }
    const fees = await getTermFees(currentTerm.id)
    setOwing(
      fees
        .filter(f => ["partial", "unpaid"].includes(feeStatus(f)))
        .sort((a, b) => (num(b.amount_due) - num(b.amount_paid)) - (num(a.amount_due) - num(a.amount_paid)))
    )
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTerm])

  // Close the panel when clicking outside it or pressing Escape
  useEffect(() => {
    if (!open) return
    const onClick = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false) }
    const onKey   = (e) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("mousedown", onClick)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onClick)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const toggle = () => {
    if (!open) load()
    setOpen(!open)
  }

  // Copy the reminder message for one student
  const copyReminder = async (fee) => {
    try {
      await navigator.clipboard.writeText(reminderText(fee, currentTerm))
      setCopied(fee.id)
      setTimeout(() => setCopied(null), 2000)
    } catch {
      // Clipboard can be blocked by the browser — rare; just ignore
    }
  }

  const totalOwed = owing.reduce((s, f) => s + num(f.amount_due) - num(f.amount_paid), 0)
  const phoneOf   = (studentId) => students.find(s => s.id === studentId)?.contact

  return (
    <div className="relative" ref={boxRef}>
      {/* The bell */}
      <button
        onClick={toggle}
        aria-label={`Fee notifications: ${owing.length} students owing`}
        aria-expanded={open}
        className="relative p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
      >
        <Bell size={20} />
        {owing.length > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-xs font-semibold flex items-center justify-center ring-2 ring-white">
            {owing.length > 99 ? "99+" : owing.length}
          </span>
        )}
      </button>

      {/* The panel */}
      {open && (
        <div
          role="dialog"
          aria-label="Unpaid fees"
          className="absolute right-0 top-full mt-2 w-[min(400px,calc(100vw-2rem))] bg-white rounded-2xl shadow-2xl ring-1 ring-slate-200 overflow-hidden z-40 animate-in"
        >
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-slate-100">
            <p className="font-display font-semibold text-slate-800">Unpaid fees</p>
            <p className="text-sm text-slate-500">
              {currentTerm
                ? owing.length
                  ? `${owing.length} student${owing.length === 1 ? "" : "s"} owe ${cedis(totalOwed)} · ${currentTerm.name}`
                  : `${currentTerm.name} · ${currentTerm.year}`
                : "No current term set"}
            </p>
          </div>

          {/* List */}
          {owing.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <PartyPopper size={32} className="mx-auto text-green-500 mb-2" aria-hidden="true" />
              <p className="font-semibold text-slate-700">Everyone has paid</p>
              <p className="text-sm text-slate-500">No outstanding fees this term.</p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100">
              {owing.map(f => {
                const status  = feeStatus(f)
                const balance = num(f.amount_due) - num(f.amount_paid)
                const phone   = phoneOf(f.student_id)
                return (
                  <li key={f.id} className="flex items-center gap-3 px-4 py-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${avatarColor(f)}`}>
                      {initials(f)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{f.fname} {f.lname}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-1.5">
                        {f.cls}
                        {phone && <><span aria-hidden="true">·</span><Phone size={11} aria-hidden="true" />{phone}</>}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-red-600 tabular-nums">{cedis(balance)}</p>
                      <span className={`text-xs font-semibold px-1.5 py-px rounded-full ring-1 ring-inset ${feeStatusStyles[status].cls}`}>
                        {feeStatusStyles[status].label}
                      </span>
                    </div>
                    <button
                      onClick={() => copyReminder(f)}
                      aria-label={`Copy fee reminder for ${f.fname} ${f.lname}`}
                      title="Copy reminder message (paste into WhatsApp or SMS)"
                      className={`p-2 rounded-lg transition-colors ${copied === f.id ? "text-green-600 bg-green-50" : "text-slate-500 hover:text-brand-600 hover:bg-brand-50"}`}
                    >
                      {copied === f.id ? <Check size={17} /> : <Copy size={17} />}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}

          {/* Footer */}
          {owing.length > 0 && (
            <div className="px-4 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                {copied ? "Reminder copied. Paste it into WhatsApp or SMS." : "Tap the copy icon for a reminder message."}
              </span>
              <button
                onClick={() => { setOpen(false); onViewAll() }}
                className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 whitespace-nowrap"
              >
                View all <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default NotificationBell
