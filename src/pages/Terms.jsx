import { useState, useEffect } from "react"
import {
  getYears, getTerms, getSubjects,
  getTermFees, setupTermFees, recordTermPayment,
  getTermAssessments, saveAssessment
} from "../api/students"

import Modal from "../components/Modal"
import Field from "../components/Field"

const CLASSES = ["Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6"]
const statusStyles = {
  paid:    "bg-green-50 text-green-700",
  partial: "bg-amber-50 text-amber-700",
  unpaid:  "bg-red-50 text-red-700",
}

const getFeeStatus = (f) => {
  if (f.amount_paid >= f.amount_due) return "paid"
  if (f.amount_paid > 0) return "partial"
  return "unpaid"
}




function Terms({ user, showToast }) {
  const isAdmin = user?.role === "admin"

  const [classFilter, setClassFilter] = useState("")
  const [feeSearch, setFeeSearch]     = useState("")
  const [years, setYears]           = useState([])
  const [terms, setTerms]           = useState([])
  const [subjects, setSubjects]     = useState([])
  const [selectedYear, setSelectedYear] = useState("")
  const [selectedTerm, setSelectedTerm] = useState("")
  const [activeTab, setActiveTab]   = useState("fees")
  const [fees, setFees]             = useState([])
  const [assessments, setAssessments] = useState([])
  const [loading, setLoading]       = useState(false)

   // Load fees and assessments when term changes
  useEffect(() => {
    if (!selectedTerm) return
    loadTermData()
  }, [selectedTerm, activeTab])
  
  const filteredFees = fees.filter(f => {
    const matchSearch = `${f.fname} ${f.lname}`.toLowerCase().includes(feeSearch.toLowerCase())
    const matchClass  = !classFilter || f.cls === classFilter
    return matchSearch && matchClass
  })
const filteredAssessments = assessments.filter(a => {
  const matchSearch = `${a.fname} ${a.lname}`.toLowerCase().includes(feeSearch.toLowerCase())
  const matchClass  = !classFilter || a.cls === classFilter
  return matchSearch && matchClass
})

  // Fee payment modal
  const [showFeeModal, setShowFeeModal]     = useState(false)
  const [selectedFee, setSelectedFee]       = useState(null)
  const [paymentAmount, setPaymentAmount]   = useState("")

  // Assessment modal
  const [showAssessModal, setShowAssessModal] = useState(false)
  const [assessForm, setAssessForm] = useState({
    studentId: "", subjectId: "", score: "", remarks: ""
  })

  // Setup fees modal
  const [showSetupModal, setShowSetupModal] = useState(false)
  const [classFees, setClassFees] = useState({
  "Class 1": 600, "Class 2": 600, "Class 3": 600,
  "Class 4": 600, "Class 5": 600, "Class 6": 600,
  })

  // Load years and subjects on mount
  useEffect(() => {
    const load = async () => {
      const [y, s] = await Promise.all([getYears(), getSubjects()])
      setYears(y)
      setSubjects(s)
      if (y.length > 0) {
        setSelectedYear(y[0].id)
      }
    }
    load()
  }, [])

  // Load terms when year changes
  useEffect(() => {
    if (!selectedYear) return
    const load = async () => {
      const t = await getTerms(selectedYear)
      setTerms(t)
      const current = t.find(t => t.is_current) || t[0]
      if (current) setSelectedTerm(current.id)
    }
    load()
  }, [selectedYear])

  // Load fees and assessments when term changes
  useEffect(() => {
    if (!selectedTerm) return
    loadTermData()
  }, [selectedTerm, activeTab])

  const loadTermData = async () => {
    setLoading(true)
    try {
      if (activeTab === "fees") {
        const data = await getTermFees(selectedTerm)
        setFees(data)
      } else {
        const data = await getTermAssessments(selectedTerm)
        setAssessments(data)
      }
    } catch (error) {
      showToast("Failed to load data", "error")
    } finally {
      setLoading(false)
    }
  }

  // Record fee payment
  const handleRecordPayment = async () => {
    if (!paymentAmount || parseFloat(paymentAmount) <= 0) {
      showToast("Enter a valid amount", "error")
      return
    }
    await recordTermPayment(selectedTerm, selectedFee.student_id, parseFloat(paymentAmount))
    showToast(`Payment recorded for ${selectedFee.fname} ${selectedFee.lname}`, "info")
    setShowFeeModal(false)
    setPaymentAmount("")
    loadTermData()
  }

  // Save assessment
  const handleSaveAssessment = async () => {
    if (!assessForm.studentId || !assessForm.subjectId || !assessForm.score) {
      showToast("Please fill in all fields", "error")
      return
    }
    if (parseFloat(assessForm.score) < 0 || parseFloat(assessForm.score) > 100) {
      showToast("Score must be between 0 and 100", "error")
      return
    }
    await saveAssessment(selectedTerm, {
      studentId:  parseInt(assessForm.studentId),
      subjectId:  parseInt(assessForm.subjectId),
      score:      parseFloat(assessForm.score),
      remarks:    assessForm.remarks
    })
    showToast("Assessment saved successfully")
    setShowAssessModal(false)
    setAssessForm({ studentId: "", subjectId: "", score: "", remarks: "" })
    loadTermData()
  }

  // Setup term fees
  const handleSetupFees = async () => {
  await setupTermFees(selectedTerm, classFees)
  showToast("Term fees set up successfully")
  setShowSetupModal(false)
  loadTermData()
  }

  const gradeColor = (grade) => {
    if (grade === "A") return "bg-green-50 text-green-700"
    if (grade === "B") return "bg-blue-50 text-blue-700"
    if (grade === "C") return "bg-amber-50 text-amber-700"
    if (grade === "D") return "bg-orange-50 text-orange-700"
    return "bg-red-50 text-red-700"
  }

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Academic Terms</h1>
          <p className="text-sm text-gray-400 mt-0.5">Fees and assessments per term</p>
        </div>

        {/* Year + Term selectors */}
        <div className="flex gap-3">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            {years.map(y => (
              <option key={y.id} value={y.id}>{y.year}</option>
            ))}
          </select>
          <select
            value={selectedTerm}
            onChange={(e) => setSelectedTerm(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            {terms.map(t => (
              <option key={t.id} value={t.id}>
                {t.name} {t.is_current ? "(Current)" : ""}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl mb-6 w-fit">
        {["fees", "assessments"].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
              activeTab === tab
                ? "bg-white text-gray-800 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* FEES TAB */}
      {activeTab === "fees" && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">
              Fee Collection — {terms.find(t => t.id == selectedTerm)?.name}
            </h2>
            {isAdmin && (
              <div className="flex gap-2">
                <button
                  onClick={() => setShowSetupModal(true)}
                  className="border border-gray-200 text-sm px-3 py-1.5 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Setup fees
                </button>
                <button
                  onClick={() => setShowFeeModal(true)}
                  className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg transition-colors"
                >
                  + Record payment
                </button>
              </div>
            )}
          </div>

          <div className="flex gap-3 mb-4">
            <input
              type="text"
              placeholder="Search student..."
              value={feeSearch}
              onChange={(e) => setFeeSearch(e.target.value)}
              className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            >
              <option value="">All classes</option>
              {["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6"].map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          {loading ? (
            <p className="text-center text-gray-400 text-sm py-8">Loading...</p>
          ) : filteredFees.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 text-sm">No fee records for this term yet.</p>
              {isAdmin && (
                <button
                  onClick={() => setShowSetupModal(true)}
                  className="mt-3 text-blue-500 text-sm hover:text-blue-600"
                >
                  Click here to set up fees for this term →
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                  <th className="pb-2 font-medium">Student</th>
                  <th className="pb-2 font-medium">Class</th>
                  <th className="pb-2 font-medium">Amount Due</th>
                  <th className="pb-2 font-medium">Paid</th>
                  <th className="pb-2 font-medium">Balance</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredFees.map(f => (
                  <tr key={f.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3">{f.fname} {f.lname}</td>
                    <td className="py-3 text-gray-500">{f.cls}</td>
                    <td className="py-3">GH₵{f.amount_due.toLocaleString()}</td>
                    <td className="py-3">
                      GH₵{f.amount_paid.toLocaleString()}
                      <div className="w-20 h-1.5 bg-gray-100 rounded-full mt-1 overflow-hidden">
                        <div
                          className="h-full bg-blue-400 rounded-full"
                          style={{ width: `${Math.round(f.amount_paid / f.amount_due * 100)}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3">GH₵{(f.amount_due - f.amount_paid).toLocaleString()}</td>
                    <td className="py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusStyles[getFeeStatus(f)]}`}>
                        {getFeeStatus(f)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      

      {/* ASSESSMENTS TAB */}
      {activeTab === "assessments" && (
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">
              Assessments — {terms.find(t => t.id == selectedTerm)?.name}
            </h2>
            {isAdmin && (
              <button
                onClick={() => setShowAssessModal(true)}
                className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg transition-colors"
              >
                + Add assessment
              </button>
            )}
          </div>

          <div className="flex gap-3 mb-4">
          <input
            type="text"
            placeholder="Search student..."
            value={feeSearch}
            onChange={(e) => setFeeSearch(e.target.value)}
            className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
          >
            <option value="">All classes</option>
            {["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6"].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

          {loading ? (
            <p className="text-center text-gray-400 text-sm py-8">Loading...</p>
          ) : filteredAssessments.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-400 text-sm">No assessments recorded for this term yet.</p>
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
                  <th className="pb-2 font-medium">Student</th>
                  <th className="pb-2 font-medium">Class</th>
                  <th className="pb-2 font-medium">Subject</th>
                  <th className="pb-2 font-medium">Score</th>
                  <th className="pb-2 font-medium">Grade</th>
                  <th className="pb-2 font-medium">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredAssessments.map(a => (
                  <tr key={a.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                    <td className="py-3">{a.fname} {a.lname}</td>
                    <td className="py-3 text-gray-500">{a.cls}</td>
                    <td className="py-3 text-gray-500">{a.subject_name}</td>
                    <td className="py-3">{a.score}%</td>
                    <td className="py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${gradeColor(a.grade)}`}>
                        {a.grade}
                      </span>
                    </td>
                    <td className="py-3 text-gray-400">{a.remarks || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Setup Fees Modal */}
  {showSetupModal && (
  <Modal
    title="Setup term fees"
    subtitle="Set the fee amount for each class — students will be assigned their class fee"
    onClose={() => setShowSetupModal(false)}
    width="440px"
  >
    <div className="space-y-3">
      {CLASSES.map(cls => (
        <div key={cls} className="flex items-center gap-3">
          <label className="text-sm text-gray-600 w-20 flex-shrink-0">{cls}</label>
          <div className="relative flex-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-sm">GH₵</span>
            <input
              type="number"
              value={classFees[cls]}
              onChange={(e) => setClassFees({ ...classFees, [cls]: parseInt(e.target.value) || 0 })}
              className="input-base pl-11"
            />
          </div>
        </div>
      ))}
    </div>

    <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-gray-100">
      <button onClick={() => setShowSetupModal(false)} className="btn-secondary">
        Cancel
      </button>
      <button onClick={handleSetupFees} className="btn-primary">
        Setup fees
      </button>
    </div>
  </Modal>
)}

      {/* Record Fee Payment Modal */}
      {showFeeModal && (
  <Modal
      title="Record payment"
      subtitle="Select a student and enter the amount received"
      onClose={() => setShowFeeModal(false)}
      width="400px"
    >
      <Field label="Student">
        <select
          value={selectedFee?.student_id || ""}
          onChange={(e) => setSelectedFee(fees.find(f => f.student_id == e.target.value))}
          className="input-base"
        >
          <option value="">Select student</option>
          {fees.map(f => (
            <option key={f.student_id} value={f.student_id}>
              {f.fname} {f.lname} — Balance: GH₵{(f.amount_due - f.amount_paid).toLocaleString()}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Amount paid (GH₵)">
        <input
          type="number"
          value={paymentAmount}
          onChange={(e) => setPaymentAmount(e.target.value)}
          placeholder="250"
          className="input-base"
        />
      </Field>

      <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-gray-100">
        <button onClick={() => setShowFeeModal(false)} className="btn-secondary">
          Cancel
        </button>
        <button onClick={handleRecordPayment} className="btn-primary">
          Record payment
        </button>
      </div>
    </Modal>
    )}

    {/* Add Assessment Modal */}
      {showAssessModal && (
  <Modal
    title="Add assessment"
    subtitle="Record a subject score for a student this term"
    onClose={() => setShowAssessModal(false)}
    width="440px"
  >
    <Field label="Student">
      <select
        value={assessForm.studentId}
        onChange={(e) => setAssessForm({ ...assessForm, studentId: e.target.value })}
        className="input-base"
      >
        <option value="">Select student</option>
        {fees.map(f => (
          <option key={f.student_id} value={f.student_id}>
            {f.fname} {f.lname} — {f.cls}
          </option>
        ))}
      </select>
    </Field>

    <Field label="Subject">
      <select
        value={assessForm.subjectId}
        onChange={(e) => setAssessForm({ ...assessForm, subjectId: e.target.value })}
        className="input-base"
      >
        <option value="">Select subject</option>
        {subjects.map(s => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
    </Field>

    <Field label="Score (0 - 100)">
      <input
        type="number"
        value={assessForm.score}
        onChange={(e) => setAssessForm({ ...assessForm, score: e.target.value })}
        placeholder="75"
        className="input-base"
      />
    </Field>

    <Field label="Remarks (optional)">
      <input
        type="text"
        value={assessForm.remarks}
        onChange={(e) => setAssessForm({ ...assessForm, remarks: e.target.value })}
        placeholder="Good performance"
        className="input-base"
      />
    </Field>

    <div className="flex gap-2 justify-end mt-2 pt-4 border-t border-gray-100">
      <button onClick={() => setShowAssessModal(false)} className="btn-secondary">
        Cancel
      </button>
      <button onClick={handleSaveAssessment} className="btn-primary">
        Save assessment
      </button>
    </div>
  </Modal>
)}

    </div>
  )
}

export default Terms