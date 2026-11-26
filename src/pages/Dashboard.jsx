import { useState, useEffect } from "react"
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts"
import { getTermStats, getChartData, getTermFees, getCurrentTerm } from "../api/students"

// Avatar helpers
const avatarColors = [
  "bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700",
  "bg-teal-100 text-teal-700",  "bg-pink-100 text-pink-700",
  "bg-orange-100 text-orange-700"
]
const getInitials    = (s) => `${s.fname[0]}${s.lname[0]}`.toUpperCase()
const getAvatarColor = (s) => avatarColors[s.fname.charCodeAt(0) % avatarColors.length]

function Dashboard({ students }) {
  const [stats, setStats]         = useState(null)
  const [chartData, setChartData] = useState([])
  const [recentFees, setRecentFees] = useState([])

  useEffect(() => {
    const load = async () => {
      try {
        const [s, c] = await Promise.all([getTermStats(), getChartData()])
        setStats(s)
        setChartData(c.map(item => ({
          class:     item.cls,
          students:  parseInt(item.student_count) || 0,
          due:       parseInt(item.total_due)      || 0,
          collected: parseInt(item.total_collected) || 0,
        })))

        // Get current term fees for recent fees table
        const termRes = await getCurrentTerm()
        if (termRes.id) {
          const { getTermFees } = await import("../api/students")
          const fees = await getTermFees(termRes.id)
          setRecentFees(fees.slice(0, 5))
        }
      } catch (error) {
        console.error(error)
      }
    }
    load()
  }, [])

  if (!students || students.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">Loading dashboard...</p>
      </div>
    )
  }

  // Fee status counts
  const paidCount    = recentFees.filter(f => f.amount_paid >= f.amount_due).length
  const pendingCount = recentFees.filter(f => f.amount_paid < f.amount_due).length

  return (
    <div>
      {/* Page title + breadcrumb */}
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-gray-800">Dashboard</h1>
      </div>

      {/* 3-column main section */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">

        {/* Col 1 — Enrollment summary */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-semibold text-gray-700">Enrollment Summary</h2>
            <button className="text-xs text-blue-500 hover:text-blue-600">View</button>
          </div>
          <p className="text-xs text-gray-400 mb-4">Students per class</p>

          {/* Overall bar */}
          <div className="mb-4">
            <div className="flex justify-between text-xs text-gray-500 mb-1">
              <span>Overall enrollment</span>
              <span>{students.length} students</span>
            </div>
            <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full" style={{ width: "100%" }} />
            </div>
          </div>

          {/* Per class breakdown */}
          <div className="space-y-3">
            {chartData.map((c, i) => {
              const pct = students.length > 0 ? Math.round((c.students / students.length) * 100) : 0
              return (
                <div key={i}>
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{c.class}</span>
                    <span>{c.students}</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-500 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Col 2 — Recent fees */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-semibold text-gray-700">Recent Fees</h2>
            <button className="text-xs text-blue-500 hover:text-blue-600">View</button>
          </div>
          <p className="text-xs text-gray-400 mb-4">Latest fee records</p>

          <div className="space-y-3">
            {recentFees.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-4">No fee records yet</p>
            ) : (
              recentFees.map((f, i) => {
                const isPaid = f.amount_paid >= f.amount_due
                return (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-semibold text-gray-600 flex-shrink-0">
                      #{String(i + 1).padStart(3, "0")}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-700 truncate">{f.fname} {f.lname}</p>
                      <p className="text-[11px] text-gray-400">{f.cls}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-semibold text-gray-700">GH₵{f.amount_due.toLocaleString()}</p>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${isPaid ? "bg-green-50 text-green-600" : "bg-amber-50 text-amber-600"}`}>
                        {isPaid ? "Paid" : "Pending"}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Col 3 — Insights */}
        <div className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
          <div className="mb-1">
            <h2 className="text-sm font-semibold text-gray-700">Insights</h2>
            <p className="text-xs text-gray-400 mb-4">Current term overview</p>
          </div>

          {/* Enrollment by class chart */}
          <p className="text-xs font-medium text-gray-600 mb-2">Enrollment by Class</p>
          <div className="space-y-2 mb-5">
            {chartData.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="text-[11px] text-gray-500 w-14 flex-shrink-0">{c.class}</span>
                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full"
                    style={{ width: `${students.length > 0 ? (c.students / students.length) * 100 : 0}%` }}
                  />
                </div>
                <span className="text-[11px] text-gray-400 w-4 text-right">{c.students}</span>
              </div>
            ))}
          </div>

          {/* Fees by status */}
          <p className="text-xs font-medium text-gray-600 mb-2">Fees by Status</p>
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500 w-14 flex-shrink-0">Paid</span>
              <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-green-500 rounded-full" style={{ width: `${stats?.paymentRate || 0}%` }} />
              </div>
              <span className="text-[11px] text-gray-400 w-4 text-right">{paidCount}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-gray-500 w-14 flex-shrink-0">Pending</span>
              <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full bg-amber-400 rounded-full" style={{ width: `${100 - (stats?.paymentRate || 0)}%` }} />
              </div>
              <span className="text-[11px] text-gray-400 w-4 text-right">{pendingCount}</span>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom stat cards */}
     {[
      { 
        label: "Students", 
        value: students.length, 
        sub: "Click to view details",
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="1.5">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
        )
      },
      { 
        label: "Classes", 
        value: chartData.length, 
        sub: "Click to view details",
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" strokeWidth="1.5">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
            <polyline points="9 22 9 12 15 12 15 22"/>
          </svg>
        )
      },
      { 
        label: "Fees Collected", 
        value: stats ? `GH₵${stats.totalCollected.toLocaleString()}` : "—",
        sub: "This term",
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="1.5">
            <line x1="12" y1="1" x2="12" y2="23"/>
            <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
          </svg>
        )
      },
      { 
        label: "Outstanding", 
        value: stats ? `GH₵${stats.outstanding.toLocaleString()}` : "—",
        sub: "This term",
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        )
      },
].map((card, i) => (
  <div key={i} className="bg-white rounded-xl border border-gray-100 p-5 shadow-sm">
    <div className="flex items-start justify-between mb-3">
      <p className="text-sm text-gray-500">{card.label}</p>
      {card.icon}
    </div>
    <p className="text-2xl font-bold text-gray-800 mb-1">{card.value}</p>
    <p className="text-xs text-gray-400">{card.sub}</p>
  </div>
))}

    </div>
  )
}

export default Dashboard