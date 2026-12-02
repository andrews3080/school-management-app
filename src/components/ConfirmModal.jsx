import { useState } from "react"
import { TriangleAlert } from "lucide-react"

// ─────────────────────────────────────────────
// ConfirmModal — "Are you sure?" box before deleting something.
//   message     – explains what will happen
//   onConfirm   – runs when the delete button is clicked
//   onCancel    – runs when "Cancel" is clicked (or Escape is pressed)
//   confirmText – OPTIONAL. For important deletes: the admin must type this
//                 exact phrase (e.g. "delete Class 2") before the delete
//                 button works. Upper/lower case and extra spaces don't matter.
// ─────────────────────────────────────────────

// "  Delete   class 2 " → "delete class 2"
const normalise = (s) => s.trim().replace(/\s+/g, " ").toLowerCase()

function ConfirmModal({ message, onConfirm, onCancel, confirmText }) {
  const [typed, setTyped] = useState("")
  const [busy, setBusy]   = useState(false)   // stops double clicks while deleting

  const matches = !confirmText || normalise(typed) === normalise(confirmText)

  const handleConfirm = async () => {
    if (!matches || busy) return
    setBusy(true)
    await onConfirm()
    setBusy(false)
  }

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onKeyDown={(e) => e.key === "Escape" && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="bg-white rounded-2xl shadow-2xl p-6 w-[400px] max-w-full animate-in"
      >
        {/* Warning icon */}
        <div className="w-12 h-12 bg-red-50 ring-8 ring-red-50/50 rounded-full flex items-center justify-center mb-4">
          <TriangleAlert size={22} className="text-red-600" aria-hidden="true" />
        </div>

        {/* Message */}
        <h2 id="confirm-title" className="text-lg font-semibold text-slate-800 mb-1">Are you sure?</h2>
        <p id="confirm-message" className="text-sm text-slate-500 mb-6 leading-relaxed">
          {message} <span className="font-medium text-red-700">This can't be undone.</span>
        </p>

        {/* Type-to-confirm box (important deletes only) */}
        {confirmText && (
          <form onSubmit={(e) => { e.preventDefault(); handleConfirm() }} className="mb-6 -mt-2">
            <label htmlFor="confirm-input" className="text-sm text-slate-700 block mb-1.5">
              To confirm, type{" "}
              <span className="font-mono font-semibold text-slate-900 bg-slate-100 rounded px-1.5 py-0.5">
                {confirmText}
              </span>
            </label>
            <input
              id="confirm-input"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoFocus
              autoComplete="off"
              spellCheck={false}
              onPaste={(e) => e.preventDefault()}   // make them actually type it
              className="input-base font-mono"
            />
          </form>
        )}

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-secondary flex-1" autoFocus={!confirmText}>
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!matches || busy}
            className="btn-danger flex-1 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {busy ? "Deleting..." : "Yes, delete"}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal
