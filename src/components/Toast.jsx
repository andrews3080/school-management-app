import { useEffect } from "react"
import { CircleCheck, CircleAlert, Info, X } from "lucide-react"

// Icon + colors for each kind of message
const styles = {
  success: { icon: CircleCheck, iconCls: "text-green-600", bar: "bg-green-500" },
  error:   { icon: CircleAlert, iconCls: "text-red-600",   bar: "bg-red-500"   },
  info:    { icon: Info,        iconCls: "text-blue-600",  bar: "bg-blue-500"  },
}

// ─────────────────────────────────────────────
// Toast — small message in the bottom-right corner.
// Disappears by itself after 3.5 seconds.
// ─────────────────────────────────────────────
function Toast({ message, type = "success", onClose }) {
  // Start (or restart) the timer whenever a new message arrives
  useEffect(() => {
    const timer = setTimeout(onClose, 3500)
    return () => clearTimeout(timer)
    // onClose is left out on purpose: App.jsx makes a new one every render,
    // which would restart the timer constantly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message, type])

  const { icon: Icon, iconCls, bar } = styles[type] || styles.success

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:bottom-6 sm:right-6 z-[60] sm:max-w-sm
                 flex items-start gap-3 pl-5 pr-3 py-3.5 rounded-xl bg-white text-sm text-slate-700
                 shadow-xl ring-1 ring-slate-200 overflow-hidden animate-in"
    >
      {/* Colored strip on the left edge */}
      <span className={`absolute left-0 top-0 bottom-0 w-1 ${bar}`} aria-hidden="true" />

      <Icon size={20} className={`flex-shrink-0 mt-px ${iconCls}`} aria-hidden="true" />
      <span className="flex-1 font-medium leading-snug">{message}</span>
      <button
        onClick={onClose}
        aria-label="Dismiss message"
        className="p-1 -m-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
      >
        <X size={16} />
      </button>
    </div>
  )
}

export default Toast
