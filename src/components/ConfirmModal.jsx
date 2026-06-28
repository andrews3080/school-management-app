function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl p-6 w-[380px] max-w-full">

        {/* Icon */}
        <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-red-500">
            <path d="M12 9v4M12 17h.01M10.29 3.86l-8.18 14.18A1 1 0 0 0 3 19.5h18a1 1 0 0 0 .89-1.46L13.71 3.86a1 1 0 0 0-1.42 0z" />
          </svg>
        </div>

        {/* Message */}
        <h2 className="text-base font-semibold text-gray-800 mb-1">Are you sure?</h2>
        <p className="text-sm text-gray-400 mb-6 leading-relaxed">{message}</p>

        {/* Actions */}
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-secondary flex-1">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 bg-red-500 hover:bg-red-600 active:bg-red-700 text-white font-medium text-sm px-4 py-2.5 rounded-xl transition-colors"
          >
            Yes, remove
          </button>
        </div>

      </div>
    </div>
  )
}

export default ConfirmModal