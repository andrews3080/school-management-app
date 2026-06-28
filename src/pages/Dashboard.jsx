import { useState, useEffect } from "react"
import StatCard from "../components/StatCard"
import { getTermStats } from "../api/students"

function Dashboard({ students }) {
  const [stats, setStats] = useState(null)

  useEffect(() => {
    const load = async () => {
      const data = await getTermStats()
      setStats(data)
    }
    load()
  }, [])

  const getInitials    = (s) => `${s.fname[0]}${s.lname[0]}`.toUpperCase()
  const avatarColors   = [
    "bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700",
    "bg-teal-100 text-teal-700", "bg-pink-100 text-pink-700",
    "bg-orange-100 text-orange-700"
  ]
  const getAvatarColor = (s) => avatarColors[s.fname.charCodeAt(0) % avatarColors.length]

  const getFeeStatus = (s) => {
    if (s.feesPaid >= s.feesDue) return "paid"
    if (s.feesPaid > 0) return "partial"
    return "unpaid"
  }

  const statusStyles = {
    paid:    "bg-green-50 text-green-700",
    partial: "bg-amber-50 text-amber-700",
    unpaid:  "bg-red-50 text-red-700",
  }

  if (!students || students.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">Loading dashboard...</p>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Dashboard</h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {stats?.termName ? `Overview for ${stats.termName}` : "Overview for this term"}
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        <StatCard
          label="Total students"
          value={students.length}
          badge="All classes"
          badgeColor="blue"
        />
        <StatCard
          label="Fees collected"
          value={stats ? `GH₵${stats.totalCollected.toLocaleString()}` : "—"}
          badge="Paid"
          badgeColor="green"
        />
        <StatCard
          label="Outstanding"
          value={stats ? `GH₵${stats.outstanding.toLocaleString()}` : "—"}
          badge="Unpaid"
          badgeColor="red"
        />
        <StatCard
          label="Payment rate"
          value={stats ? `${stats.paymentRate}%` : "—"}
          badge="This term"
          badgeColor="amber"
        />
      </div>

      {/* Recent students table */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Recent students</h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Class</th>
              <th className="pb-2 font-medium">Gender</th>
              <th className="pb-2 font-medium">Contact</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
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
                <td className="py-3 text-gray-500">{s.gender}</td>
                <td className="py-3 text-gray-500">{s.contact}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default Dashboard