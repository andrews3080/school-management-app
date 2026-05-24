import { useEffect } from "react"

const toastStyles = {
  success: "bg-green-500",
  error:   "bg-red-500",
  info:    "bg-blue-500",
}

function Toast({ message, type = "success", onClose }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-xl text-white text-sm shadow-lg ${toastStyles[type]}`}>
      <span>
        {type === "success" && "✓"}
        {type === "error"   && "✕"}
        {type === "info"    && "ℹ"}
      </span>
      <span>{message}</span>
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100">✕</button>
    </div>
  )
}


export default Toast