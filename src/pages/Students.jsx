import { useState } from "react"
import ConfirmModal from "../components/ConfirmModal"

// Avatar helpers
const avatarColors = [
  "bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700",
  "bg-teal-100 text-teal-700", "bg-pink-100 text-pink-700",
  "bg-orange-100 text-orange-700"
]
const getInitials   = (s) => `${s.fname[0]}${s.lname[0]}`.toUpperCase()
const getAvatarColor = (s) => avatarColors[s.fname.charCodeAt(0) % avatarColors.length]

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

// Empty form state — we'll reuse this to reset the form
const emptyForm = {
  fname: "", lname: "", cls: "Class 1",
  gender: "Male", contact: "", feesDue: 600
}

function Students({ students, setStudents, showToast }) {
    //console.log("Students prop: " ,students);
  const [search, setSearch]     = useState("")
  const [showModal, setShowModal] = useState(false)
  const [form, setForm]         = useState(emptyForm)
  const [errors, setErrors]     = useState({})
  const [confirmId, setConfirmId] = useState(null)
  const [confirmName, setConfirmName] = useState("")

  // Filter students by search
  const filtered = students.filter(s =>
    `${s.fname} ${s.lname} ${s.cls}`.toLowerCase().includes(search.toLowerCase())
  )

  // Handle any form input change
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: "" }) // clear error on type
  }

  // Validate form
  const validate = () => {
    const newErrors = {}
    if (!form.fname.trim())   newErrors.fname   = "First name is required"
    if (!form.lname.trim())   newErrors.lname   = "Last name is required"
    if (!form.contact.trim()) newErrors.contact = "Contact is required"
    if (!form.feesDue || form.feesDue <= 0) newErrors.feesDue = "Enter a valid fee amount"
    return newErrors
  }

  // Add student
  const handleAdd = () => {
    const newErrors = validate()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }
    const newStudent = {
      id: students.length + 1,
      fname:    form.fname.trim(),
      lname:    form.lname.trim(),
      cls:      form.cls,
      gender:   form.gender,
      contact:  form.contact.trim(),
      feesDue:  parseInt(form.feesDue),
      feesPaid: 0,
    }
    setStudents([...students, newStudent])
    setForm(emptyForm)
    setErrors({})
    setShowModal(false)
    showToast(`${form.fname} ${form.lname} added successfully`)
  }

  // Delete student
  // Step 1 — open the confirm modal
const handleDeleteClick = (id, name) => {
  setConfirmId(id)
  setConfirmName(name)
}

// Step 2 — actually delete after confirmation
const handleConfirmDelete = () => {
  setStudents(students.filter(s => s.id !== confirmId))
  showToast(`${confirmName} removed successfully`, "error")
  setConfirmId(null)
  setConfirmName("")
}

  return (

    <div>
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Students</h1>
          <p className="text-sm text-gray-400 mt-0.5">All enrolled students</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded-lg transition-colors"
        >
          + Add student
        </button>

      </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        {/* Search */}
        <input
          type="text"
          placeholder="Search by name or class..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-blue-300"
        />

        {/* Table */}
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
              <th className="pb-2 font-medium">Name</th>
              <th className="pb-2 font-medium">Class</th>
              <th className="pb-2 font-medium">Gender</th>
              <th className="pb-2 font-medium">Contact</th>
              <th className="pb-2 font-medium">Status</th>
              <th className="pb-2 font-medium"></th>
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
            {filtered.map((s) => (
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
                <td className="py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusStyles[getFeeStatus(s)]}`}>
                    {getFeeStatus(s)}
                  </span>
                </td>
                <td className="py-3 text-right">
                  <button
                    onClick={() => handleDeleteClick(s.id, `${s.fname} ${s.lname}`)}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors"
                    >
                    Remove
                </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

     
      {/* Add Student Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 w-[420px] max-w-[95vw]">
            <h2 className="text-base font-semibold text-gray-800 mb-5">Add new student</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">First name</label>
                <input name="fname" value={form.fname} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  placeholder="Kofi" />
                {errors.fname && <p className="text-xs text-red-500 mt-1">{errors.fname}</p>}
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Last name</label>
                <input name="lname" value={form.lname} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  placeholder="Mensah" />
                {errors.lname && <p className="text-xs text-red-500 mt-1">{errors.lname}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Class</label>
                <select name="cls" value={form.cls} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  {["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6"].map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs text-gray-500 mb-1 block">Gender</label>
                <select name="gender" value={form.gender} onChange={handleChange}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300">
                  <option>Male</option>
                  <option>Female</option>
                </select>
              </div>
            </div>

            <div className="mt-3">
              <label className="text-xs text-gray-500 mb-1 block">Guardian contact</label>
              <input name="contact" value={form.contact} onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="0244 000 000" />
              {errors.contact && <p className="text-xs text-red-500 mt-1">{errors.contact}</p>}
            </div>

            <div className="mt-3">
              <label className="text-xs text-gray-500 mb-1 block">Term fees due (GH₵)</label>
              <input name="feesDue" type="number" value={form.feesDue} onChange={handleChange}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                placeholder="600" />
              {errors.feesDue && <p className="text-xs text-red-500 mt-1">{errors.feesDue}</p>}
            </div>

            <div className="flex gap-2 justify-end mt-5">
              <button onClick={() => { setShowModal(false); setForm(emptyForm); setErrors({}) }}
                className="border border-gray-200 text-sm px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button onClick={handleAdd}
                className="bg-blue-500 hover:bg-blue-600 text-white text-sm px-4 py-2 rounded-lg transition-colors">
                Add student
              </button>
            </div>
          </div>
        </div>
      )}
      {confirmId && (
  <ConfirmModal
    message={`${confirmName} will be permanently removed from the system.`}
    onConfirm={handleConfirmDelete}
    onCancel={() => { setConfirmId(null); setConfirmName("") }}
  />
)}
    </div>
  )
}

export default Students