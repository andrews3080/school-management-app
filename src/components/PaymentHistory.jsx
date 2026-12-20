import { useState, useEffect } from "react"
import { Receipt, Undo2, Banknote, Smartphone, Landmark, FileCheck, History } from "lucide-react"
import Modal from "./Modal"
import { getPayments, reversePayment } from "../api/students"
import { downloadReceipt } from "../utils/receipt"
import { cedis, num } from "../utils/constants"

// Icon for each payment method
const methodIcon = { "Cash": Banknote, "Mobile Money": Smartphone, "Bank": Landmark, "Cheque": FileCheck }

// ─────────────────────────────────────────────
// PaymentHistory — every payment one student made in one term.
//   • Download a receipt for any payment (reprints show the balance at that time)
//   • Reverse a mistaken payment (needs a reason; it stays in the history)
//
// Props:
//   fee       – the student's fee record (student_id, fname, lname, cls, amount_due, amount_paid)
//   termLabel – e.g. "Term 2 · 2024/2025"
//   termId    – the term
//   onClose, showToast
//   onChanged – runs after a reversal, so the page can reload totals
// ─────────────────────────────────────────────
function PaymentHistory({ fee, termId, termLabel, onClose, onChanged, showToast }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading]   = useState(true)
  const [reversingId, setReversingId] = useState(null)   // payment whose reason box is open
  const [reason, setReason]     = useState("")
  const [busy, setBusy]         = useState(false)

  const load = async () => {
    // Oldest first, so "paid to date" can be added up in order
    const list = await getPayments({ termId, studentId: fee.student_id })
    setPayments([...list].reverse())
    setLoading(false)
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Running total of non-reversed payments, up to and including each one
  // (used so a reprinted old receipt shows the balance at that time)
  const rows = payments.reduce((list, p) => {
    const before = list.length ? list[list.length - 1].paidToDate : 0
    return [...list, { ...p, paidToDate: before + (p.reversed_at ? 0 : num(p.amount)) }]
  }, [])
  const totalPaid = rows.length ? rows[rows.length - 1].paidToDate : 0
  const balance   = Math.max(0, num(fee.amount_due) - totalPaid)

  const handleReverse = async (p) => {
    if (reason.trim().length < 3) {
      showToast("Please give a reason (at least 3 letters)", "error")
      return
    }
    setBusy(true)
    const res = await reversePayment(p.id, reason.trim())
    setBusy(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${p.receipt_no} reversed`, "info")
    setReversingId(null)
    setReason("")
    load()
    onChanged?.()
  }

  return (
    <Modal
      title={`Payments: ${fee.fname} ${fee.lname}`}
      subtitle={`${fee.cls} · ${termLabel}`}
      onClose={onClose}
      width="620px"
    >
      {/* Totals */}
      <div className="grid grid-cols-3 gap-2 mb-5 p-3 bg-slate-50 rounded-xl text-center">
        <div>
          <p className="text-xs text-slate-500">Term fees</p>
          <p className="font-semibold text-slate-800 tabular-nums">{cedis(fee.amount_due)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Paid</p>
          <p className="font-semibold text-green-700 tabular-nums">{cedis(totalPaid)}</p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Balance</p>
          <p className={`font-semibold tabular-nums ${balance > 0 ? "text-red-600" : "text-slate-400"}`}>{cedis(balance)}</p>
        </div>
      </div>

      {loading ? (
        <p className="text-center text-slate-500 text-sm py-8">Loading payments...</p>
      ) : rows.length === 0 ? (
        <div className="text-center py-10">
          <History size={32} className="mx-auto text-slate-300 mb-2" aria-hidden="true" />
          <p className="font-semibold text-slate-700">No payments yet this term</p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 -mx-1">
          {[...rows].reverse().map(p => {   // newest at the top
            const Icon = methodIcon[p.method] || Receipt
            const reversed = !!p.reversed_at
            return (
              <li key={p.id} className="py-3 px-1">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${reversed ? "bg-slate-100 text-slate-400" : "bg-green-50 text-green-700"}`}>
                    <Icon size={19} aria-hidden="true" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className={`font-semibold tabular-nums ${reversed ? "text-slate-400 line-through" : "text-slate-800"}`}>
                        {cedis(p.amount)}
                      </p>
                      <span className="text-xs font-mono text-slate-500">{p.receipt_no}</span>
                      {reversed && (
                        <span className="text-xs font-semibold text-red-700 bg-red-50 ring-1 ring-inset ring-red-600/20 px-1.5 py-px rounded-full">Reversed</span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500">
                      {p.method}{p.reference ? ` · Ref ${p.reference}` : ""} ·{" "}
                      {new Date(p.paid_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
                      {p.recorded_by_name ? ` · by ${p.recorded_by_name}` : ""}
                    </p>
                    {p.note && <p className="text-sm text-slate-600 mt-0.5">{p.note}</p>}
                    {reversed && (
                      <p className="text-sm text-red-700 mt-0.5">
                        Reversed by {p.reversed_by_name || "—"}: {p.reverse_reason}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => downloadReceipt(p, p.paidToDate)}
                      aria-label={`Download receipt ${p.receipt_no}`}
                      title="Download receipt"
                      className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                    >
                      <Receipt size={17} />
                    </button>
                    {!reversed && (
                      <button
                        onClick={() => { setReversingId(reversingId === p.id ? null : p.id); setReason("") }}
                        aria-label={`Reverse payment ${p.receipt_no}`}
                        title="Reverse (undo) this payment"
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Undo2 size={17} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Reason box for reversing */}
                {reversingId === p.id && (
                  <form
                    onSubmit={(e) => { e.preventDefault(); handleReverse(p) }}
                    className="mt-3 ml-13 p-3 rounded-xl bg-red-50/60 ring-1 ring-red-100"
                  >
                    <label className="block">
                      <span className="text-sm font-medium text-slate-700 mb-1.5 block">
                        Why are you reversing {cedis(p.amount)}?
                      </span>
                      <input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="e.g. Entered twice by mistake"
                        autoFocus
                        className="input-base py-2"
                      />
                    </label>
                    <div className="flex justify-end gap-2 mt-2.5">
                      <button type="button" onClick={() => setReversingId(null)} className="btn-secondary py-1.5">Cancel</button>
                      <button type="submit" disabled={busy} className="btn-danger py-1.5">
                        {busy ? "Reversing..." : "Reverse payment"}
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      The payment stays in the history marked "Reversed", and the balance goes back up.
                    </p>
                  </form>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Modal>
  )
}

export default PaymentHistory
