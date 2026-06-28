import { useState, useEffect } from "react"
import { getClassSummary } from "../api/students"
import { generateClassReport } from "../utils/generateReport"

function Classes() {
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      const data = await getClassSummary()
      setClasses(data)
      setLoading(false)
    }
    load()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 text-sm">Loading classes...</p>
      </div>
    )
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Classes</h1>
          <p className="text-sm text-gray-400 mt-0.5">Fee collection summary per class — current term</p>
        </div>
        {classes.length > 0 && (
          <button
            onClick={() => generateClassReport(classes)}
            className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
          >
            Export PDF
          </button>
        )}
      </div>

      {/* Class cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {classes.map((c) => {
          const due       = parseInt(c.total_due)       || 0
          const collected = parseInt(c.total_collected) || 0
          const pct       = due > 0 ? Math.round((collected / due) * 100) : 0

          return (
            <div key={c.cls} className="bg-white rounded-xl border border-gray-200 p-5">

              {/* Class name + student count */}
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-gray-800">{c.cls}</h2>
                <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                  {c.student_count} student{c.student_count !== "1" ? "s" : ""}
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
              <div className="flex justify-between text-sm">
                <div>
                  <p className="text-xs text-gray-400">Collected</p>
                  <p className="font-semibold text-gray-800">GH₵{collected.toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-gray-400">Outstanding</p>
                  <p className="font-semibold text-gray-800">GH₵{(due - collected).toLocaleString()}</p>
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