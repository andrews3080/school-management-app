import { useEffect } from "react"
import { X } from "lucide-react"

// ─────────────────────────────────────────────
// Modal — a pop-up box over the page.
//   title, subtitle – text at the top
//   onClose         – runs when you click X or press Escape
//                     (clicking outside does NOT close it, so a half-filled
//                      form isn't lost by accident)
//   width           – max width, e.g. "420px"
// ─────────────────────────────────────────────
function Modal({ title, subtitle, children, onClose, width = "420px" }) {
  // Close when the Escape key is pressed
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="bg-white rounded-2xl shadow-2xl w-full max-h-[90vh] overflow-y-auto animate-in"
        style={{ maxWidth: width }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-800">{title}</h2>
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg p-2 transition-colors -mt-1 -mr-2"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          {children}
        </div>
      </div>
    </div>
  )
}

export default Modal
