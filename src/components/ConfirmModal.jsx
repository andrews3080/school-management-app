import { TriangleAlert } from "lucide-react"

// ─────────────────────────────────────────────
// ConfirmModal — "Are you sure?" box before deleting something.
//   message   – explains what will happen
//   onConfirm – runs when "Yes, remove" is clicked
//   onCancel  – runs when "Cancel" is clicked
// ─────────────────────────────────────────────
function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="bg-white rounded-2xl shadow-2xl p-6 w-[400px] max-w-full animate-in"
      >
        {/* Warning icon */}
        <div className="w-12 h-12 bg-red-50 ring-8 ring-red-50/50 rounded-full flex items-center justify-center mb-4">
          <TriangleAlert size={22} className="text-red-600" aria-hidden="true" />
        </div>

        {/* Message */}
        <h2 id="confirm-title" className="text-lg font-semibold text-slate-800 mb-1">Are you sure?</h2>
        <p className="text-sm text-slate-500 mb-6 leading-relaxed">{message}</p>

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-secondary flex-1">
            Cancel
          </button>
          <button onClick={onConfirm} className="btn-danger flex-1">
            Yes, remove
          </button>
        </div>
      </div>
    </div>
  )
}

export default ConfirmModal
