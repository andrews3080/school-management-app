import { useState } from "react"
import { recordPayment } from "../api/students"

const statusStyles = {
  paid:    "bg-green-50 text-green-700",
  partial: "bg-amber-50 text-amber-700",
  unpaid:  "bg-red-50 text-red-700",
}

const getFeeStatus = (s) => {
  if (s.feesPaid >= s.feesDue) return "paid"
  if (s.feesPaid > 0) return "partial"
  return "unpaid"
}

const avatarColors = [
  "bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700",
  "bg-teal-100 text-teal-700", "bg-pink-100 text-pink-700",
  "bg-orange-100 text-orange-700"
]
const getInitials    = (s) => `${s.fname[0]}${s.lname[0]}`.toUpperCase()
const getAvatarColor = (s) => avatarColors[s.fname.charCodeAt(0) % avatarColors.length]

function Fees({ students, setStudents, showToast, user}) {
  const [search, setSearch]       = useState("")
  const [filter, setFilter]       = useState("all")
  const [showModal, setShowModal] = useState(false)
  const [selectedId, setSelectedId] = useState("")
  const [amount, setAmount]       = useState("")
  const [error, setError]         = useState("")
  const isAdmin = user?.role === "admin"
  //console.log("user:", user)        
  //console.log("isAdmin:", isAdmin)

  // Filter students by search and status
  const filtered = students.filter(s => {
    const matchSearch = `${s.fname} ${s.lname}`.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === "all" || getFeeStatus(s) === filter
    return matchSearch && matchFilter
  })

  // Open modal and preselect first student
  const openModal = () => {
    if (!isAdmin) return
    setSelectedId(students[0]?.id || "")
    setAmount("")
    setError("")
    setShowModal(true)
  }

  // Record a payment
  const handleRecord = async () => {
  if (!amount || parseFloat(amount) <= 0) {
    setError("Enter a valid amount")
    return
  }

  const student = students.find(s => s.id === parseInt(selectedId))
  const updated = await recordPayment(parseInt(selectedId), parseFloat(amount))

  setStudents(students.map(s =>
    s.id === parseInt(selectedId) ? { ...s, ...updated } : s
  ))

  showToast(`Payment recorded for ${student.fname} ${student.lname}`, "info")
  setShowModal(false)
  setAmount("")
  setError("")
}

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Fees</h1>
          <p className="text-sm text-gray-400 mt-0.5">Track payments and outstanding balances</p>
        </div>
        {isAdmin && (
          <button
            onClick={openModal}
            className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            + Record payment
          </button>
        )}
      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">

        {/* Search + Filter */}
        <div className="flex gap-3 mb-4">
          <input
            type="text"
            placeholder="Search student..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            <option value="all">All status</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="unpaid">Unpaid</option>
          </select>
        </div>

        {/* Table */}
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
              <th className="pb-2 font-medium">Student</th>
              <th className="pb-2 font-medium">Class</th>
              <th className="pb-2 font-medium">Amount due</th>
              <th className="pb-2 font-medium">Paid</th>
              <th className="pb-2 font-medium">Balance</th>
              <th className="pb-2 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400">
                  No students found
                </td>
              </tr>
            )}
            {filtered.map((s) => {
              const balance = s.feesDue - s.feesPaid
              const pct     = Math.round((s.feesPaid / s.feesDue) * 100)

              return (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold ${getAvatarColor(s)}`}>
                        {getInitials(s)}
                      </div>
                      {s.fname} {s.lname}
                    </div>
                  </td>
                  <td className="py-3 text-gray-500">{s.cls}</td>
                  <td className="py-3 text-gray-800">GH₵{s.feesDue.toLocaleString()}</td>
                  <td className="py-3">
                    <div>
                      <span className="text-gray-800">GH₵{s.feesPaid.toLocaleString()}</span>
                      {/* Progress bar */}
                      <div className="w-24 h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full bg-blue-400 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-3 text-gray-800">GH₵{balance.toLocaleString()}</td>
                  <td className="py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusStyles[getFeeStatus(s)]}`}>
                      {getFeeStatus(s)}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Record Payment Modal */}
      {showModal && showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 w-[400px] max-w-[95vw]">
            <h2 className="text-base font-semibold text-gray-800 mb-5">Record fee payment</h2>

            <div className="mb-4">
              <label className="text-xs text-gray-500 mb-1 block">Select student</label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              >
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.fname} {s.lname} — {s.cls} — Balance: GH₵{(s.feesDue - s.feesPaid).toLocaleString()}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="text-xs text-gray-500 mb-1 block">Amount paid (GH₵)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => { setAmount(e.target.value); setError("") }}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="250"
              />
              {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
            </div>

            <div className="flex gap-2 justify-end mt-5">
              <button
                onClick={() => setShowModal(false)}
                className="border border-gray-200 text-sm px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRecord}
                className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
              >
                Record payment
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Fees