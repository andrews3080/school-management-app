import { useState } from "react"
import ConfirmModal from "../components/ConfirmModal"
import { addStudent,updateStudent,deleteStudent } from "../api/students"
import Modal from "../components/Modal"
import Field from "../components/Field"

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
  gender: "Male", contact: ""
}

function Students({ students, setStudents, showToast , user}) {
    //console.log("Students prop: " ,students);
  const [search, setSearch]     = useState("")
  const [showModal, setShowModal] = useState(false)
  const [form, setForm]         = useState(emptyForm)
  const [errors, setErrors]     = useState({})
  const [editId,setEditId] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [confirmName, setConfirmName] = useState("")
  const [classFilter, setClassFilter] =useState("")
  const isAdmin = user?.role === "admin"
  //console.log("user:", user) 
  //console.log("isAdmin:", isAdmin)

  // Filter students by search
 // Filter students by search and class
  const filtered = students.filter(s => {
    const matchSearch = `${s.fname} ${s.lname} ${s.cls}`.toLowerCase().includes(search.toLowerCase())
    const matchClass  = !classFilter || s.cls === classFilter
    return matchSearch && matchClass
})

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
    return newErrors
  }

  // Add student
      const handleAdd = async () => {
      const newErrors = validate()
      if (Object.keys(newErrors).length > 0) {
        setErrors(newErrors)
        return
      }

      if (editId) {
        // Update existing student
        const updated = await updateStudent(editId, {
          fname:   form.fname.trim(),
          lname:   form.lname.trim(),
          cls:     form.cls,
          gender:  form.gender,
          contact: form.contact.trim(),
          feesDue: parseInt(form.feesDue),
        })
        setStudents(students.map(s => s.id === editId ? { ...s, ...updated } : s))
        showToast(`${form.fname} ${form.lname} updated successfully`, "info")
      } else {
        // Add new student
        const newStudent = await addStudent({
          fname:   form.fname.trim(),
          lname:   form.lname.trim(),
          cls:     form.cls,
          gender:  form.gender,
          contact: form.contact.trim(),
        })

        setStudents([...students, newStudent])
        showToast(`${form.fname} ${form.lname} added successfully`)
      }

      setForm(emptyForm)
      setErrors({})
      setEditId(null)
      setShowModal(false)
    }

  // Delete student
  // Step 1 — open the confirm modal
const handleDeleteClick = (id, name) => {
  setConfirmId(id)
  setConfirmName(name)
}

// Step 2 — actually delete after confirmation
const handleConfirmDelete = async () => {
  await deleteStudent(confirmId)
  setStudents(students.filter(s => s.id !== confirmId))
  showToast(`${confirmName} removed successfully`, "error")
  setConfirmId(null)
  setConfirmName("")

}

const handleEdit = (s) => {
  setEditId(s.id)
  setForm({
    fname:   s.fname,
    lname:   s.lname,
    cls:     s.cls,
    gender:  s.gender,
    contact: s.contact,
    
  })
  setShowModal(true)
}

  return (

    <div>
      
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-semibold text-gray-800">Students</h1>
            <p className="text-sm text-gray-400 mt-0.5">All enrolled students</p>
          </div>

          {isAdmin && (
            <button onClick={() => setShowModal(true)} className="btn-primary">
              + Add student
            </button>
          )}
        </div>

      {/* Table card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        {/* Search */}
       <div className="flex gap-3 mb-4">
          <input
            type="text"
            placeholder="Search by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-base flex-1"
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="input-base"
            style={{ width: "auto" }}
          >
            <option value="">All classes</option>
            {["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6"].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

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
                      {isAdmin && (
                        <div className="flex items-center justify-end gap-3">
                          <button
                            onClick={() => handleEdit(s)}
                            className="text-xs text-blue-400 hover:text-blue-600 transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteClick(s.id, `${s.fname} ${s.lname}`)}
                            className="text-xs text-red-400 hover:text-red-600 transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

     
      {/* Add Student Modal */}
      {showModal && (
  <Modal
    title={editId ? "Edit student" : "Add new student"}
    subtitle={editId ? "Update the student's information" : "Enter the student's details below"}
    onClose={() => { setShowModal(false); setForm(emptyForm); setErrors({}); setEditId(null) }}
    width="440px"
  >
    <div className="grid grid-cols-2 gap-3">
      <Field label="First name" error={errors.fname}>
        <input
          name="fname"
          value={form.fname}
          onChange={handleChange}
          placeholder="Kofi"
          className={`input-base ${errors.fname ? "input-error" : ""}`}
        />
      </Field>
      <Field label="Last name" error={errors.lname}>
        <input
          name="lname"
          value={form.lname}
          onChange={handleChange}
          placeholder="Mensah"
          className={`input-base ${errors.lname ? "input-error" : ""}`}
        />
      </Field>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <Field label="Class">
        <select name="cls" value={form.cls} onChange={handleChange} className="input-base">
          {["Class 1","Class 2","Class 3","Class 4","Class 5","Class 6"].map(c => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Gender">
        <select name="gender" value={form.gender} onChange={handleChange} className="input-base">
          <option>Male</option>
          <option>Female</option>
        </select>
      </Field>
    </div>

    <Field label="Guardian contact" error={errors.contact}>
      <input
        name="contact"
        value={form.contact}
        onChange={handleChange}
        placeholder="0244 000 000"
        className={`input-base ${errors.contact ? "input-error" : ""}`}
      />
    </Field>

    <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-gray-100">
      <button
        onClick={() => { setShowModal(false); setForm(emptyForm); setErrors({}); setEditId(null) }}
        className="btn-secondary"
      >
        Cancel
      </button>
      <button onClick={handleAdd} className="btn-primary">
        {editId ? "Save changes" : "Add student"}
      </button>
    </div>
  </Modal>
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