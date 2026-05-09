function StatCard({ label, value, badge, badgeColor }) {
  const colors = {
    blue:   "bg-blue-50 text-blue-700",
    green:  "bg-green-50 text-green-700",
    red:    "bg-red-50 text-red-700",
    amber:  "bg-amber-50 text-amber-700",
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-semibold text-gray-800">{value}</p>
      <span className={`text-xs px-2 py-0.5 rounded-full mt-2 inline-block font-medium ${colors[badgeColor]}`}>
        {badge}
      </span>
    </div>
  )
}

export default StatCard