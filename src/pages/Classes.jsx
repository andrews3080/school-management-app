const getFeeStatus = (s) => {
  if (s.feesPaid >= s.feesDue) return "paid"
  if (s.feesPaid > 0) return "partial"
  return "unpaid"
}


function Classes({ students }) {

  // Group students by class
  const classMap = students.reduce((acc, s) => {
    if (!acc[s.cls]) {
      acc[s.cls] = { students: [], collected: 0, due: 0 }
    }
    acc[s.cls].students.push(s)
    acc[s.cls].collected += s.feesPaid
    acc[s.cls].due       += s.feesDue
    return acc
  }, {})

  // Sort classes alphabetically
  const classes = Object.entries(classMap).sort()

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Classes</h1>
        <p className="text-sm text-gray-400 mt-0.5">Fee collection summary per class</p>
      </div>

      {/* Class cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {classes.map(([className, data]) => {
          const pct      = Math.round((data.collected / data.due) * 100)
          const paid     = data.students.filter(s => getFeeStatus(s) === "paid").length
          const partial  = data.students.filter(s => getFeeStatus(s) === "partial").length
          const unpaid   = data.students.filter(s => getFeeStatus(s) === "unpaid").length

          return (
            <div key={className} className="bg-white rounded-xl border border-gray-200 p-5">

              {/* Class name + student count */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-gray-800">{className}</h2>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  {data.students.length} student{data.students.length !== 1 ? "s" : ""}
                </span>
              </div>

              {/* Fee collection progress */}
              <div className="mb-3">
                <div className="flex justify-between text-xs text-gray-400 mb-1">
                  <span>Fee collection</span>
                  <span>{pct}%</span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct === 100 ? "bg-green-400" : pct >= 50 ? "bg-blue-400" : "bg-amber-400"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>

              {/* Collected vs outstanding */}
              <div className="flex justify-between text-sm mb-4">
                <div>
                  <p className="text-xs text-gray-400">Collected</p>
                  <p className="font-semibold text-gray-800">GH₵{data.collected.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Outstanding</p>
                  <p className="font-semibold text-gray-800">GH₵{(data.due - data.collected).toLocaleString()}</p>
                </div>
              </div>

              {/* Status breakdown */}
              <div className="flex gap-2 border-t border-gray-100 pt-3">
                <div className="flex-1 text-center">
                  <p className="text-base font-semibold text-green-600">{paid}</p>
                  <p className="text-xs text-gray-400">Paid</p>
                </div>
                <div className="flex-1 text-center border-x border-gray-100">
                  <p className="text-base font-semibold text-amber-500">{partial}</p>
                  <p className="text-xs text-gray-400">Partial</p>
                </div>
                <div className="flex-1 text-center">
                  <p className="text-base font-semibold text-red-500">{unpaid}</p>
                  <p className="text-xs text-gray-400">Unpaid</p>
                </div>
              </div>

            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Classes