function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl border border-gray-200 p-6 w-[380px] max-w-[95vw]">
        
        {/* Icon */}
        <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mb-4">
          <span className="text-red-500 text-xl">!</span>
        </div>

        {/* Message */}
        <h2 className="text-base font-semibold text-gray-800 mb-1">Are you sure?</h2>
        <p className="text-sm text-gray-400 mb-6">{message}</p>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 border border-gray-200 text-sm px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            Yes, remove
          </button>
        </div>

      </div>
    </div>
  )
}

export default ConfirmModal