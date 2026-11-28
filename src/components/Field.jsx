import { CircleAlert } from "lucide-react"

// ─────────────────────────────────────────────
// Field — a label + an input + an error message under it.
// Wrapping the input inside <label> links them, so clicking the
// label focuses the input and screen readers read the label.
// ─────────────────────────────────────────────
function Field({ label, error, children }) {
  return (
    <div className="mb-4">
      <label className="block">
        <span className="text-sm font-medium text-slate-700 mb-1.5 block">{label}</span>
        {children}
      </label>
      {error && (
        <p className="text-sm text-red-600 mt-1.5 flex items-center gap-1.5" role="alert">
          <CircleAlert size={14} aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}

export default Field
