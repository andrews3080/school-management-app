import { useState, useEffect } from "react"
import { Search, Plus, Pencil, UserMinus, Phone, UsersRound, UserRound, CircleCheck, CircleAlert, SearchX, FileText } from "lucide-react"
import { downloadReportCards } from "../utils/reportCard"
import Modal from "../components/Modal"
import Field from "../components/Field"
import StatCard from "../components/StatCard"
import WithdrawModal from "../components/WithdrawModal"
import WithdrawnStudents from "../components/WithdrawnStudents"
import { addStudent, updateStudent, getTermFees } from "../api/students"
import { useClasses } from "../utils/useClasses"
import {
  cedis, num, feeStatus, feeStatusStyles, initials, avatarColor, teacherClasses, ageFrom,
} from "../utils/constants"

const emptyForm = {
  fname: "", lname: "", cls: "",   // "" = first class in the list (classes load from the server)
  gender: "Male", contact: "",
  admission_no: "", date_of_birth: "", guardian_name: "",   // optional details
}

// Buttons for the fee-status filter above the table
const statusFilters = [
  { id: "",        label: "All" },
  { id: "paid",    label: "Paid" },
  { id: "partial", label: "Partial" },
  { id: "unpaid",  label: "Unpaid" },
]

function Students({ students, setStudents, showToast, user, currentTerm }) {
  const [search, setSearch]             = useState("")
  const [classFilter, setClassFilter]   = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [showModal, setShowModal]       = useState(false)
  const [form, setForm]                 = useState(emptyForm)
  const [errors, setErrors]             = useState({})
  const [editId, setEditId]             = useState(null)
  const [saving, setSaving]             = useState(false)
  const [view, setView]                 = useState("active")   // "active" or "withdrawn" (admins)
  const [withdrawing, setWithdrawing]   = useState(null)       // student being withdrawn
  const [feesByStudent, setFeesByStudent] = useState({})  // { studentId: term_fees record }
  const [printingId, setPrintingId]       = useState(null) // student whose report card is being made
  const isAdmin = user?.role === "admin"
  const allClasses = useClasses()   // every class in the school, in the admin's order

  // ── Load this term's fees so each student's badge is correct ──
  // (uses term_fees, NOT the old fees_due/fees_paid columns on students)
  const loadFees = async () => {
    // Teachers get no fee information (the server would refuse anyway)
    if (!isAdmin || !currentTerm?.id) return
    const fees = await getTermFees(currentTerm.id)
    const map = {}
    fees.forEach(f => { map[f.student_id] = f })
    setFeesByStudent(map)
  }

  useEffect(() => {
    loadFees()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTerm])

  // ── Filter by search text, class and fee status ──
  const filtered = students.filter(s => {
    const matchSearch = `${s.fname} ${s.lname} ${s.cls} ${s.contact} ${s.admission_no || ""} ${s.guardian_name || ""}`.toLowerCase().includes(search.toLowerCase())
    const matchClass  = !classFilter || s.cls === classFilter
    const status      = feeStatus(feesByStudent[s.id])
    const matchStatus = !statusFilter
      || status === statusFilter
      || (statusFilter === "owing" && (status === "partial" || status === "unpaid"))
    return matchSearch && matchClass && matchStatus
  })

  // Numbers for the summary cards
  const paidCount  = students.filter(s => feeStatus(feesByStudent[s.id]) === "paid").length
  const owingCount = students.filter(s => ["partial", "unpaid"].includes(feeStatus(feesByStudent[s.id]))).length

  // Teachers only see (and filter by) the classes they teach in
  const classOptions = isAdmin ? allClasses : teacherClasses(user)
  const boys  = students.filter(s => s.gender === "Male").length
  const girls = students.filter(s => s.gender === "Female").length

  // ── Form helpers ──
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: "" })
  }

  const validate = () => {
    const newErrors = {}
    if (!form.fname.trim())   newErrors.fname   = "First name is required"
    if (!form.lname.trim())   newErrors.lname   = "Last name is required"
    if (!form.contact.trim()) newErrors.contact = "Contact is required"
    return newErrors
  }

  const closeModal = () => {
    setShowModal(false)
    setForm(emptyForm)
    setErrors({})
    setEditId(null)
  }

  // ── Add or edit a student ──
  const handleSave = async () => {
    const newErrors = validate()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    const payload = {
      fname:   form.fname.trim(),
      lname:   form.lname.trim(),
      cls:     form.cls || allClasses[0],
      gender:  form.gender,
      contact: form.contact.trim(),
      admission_no:  form.admission_no.trim(),   // blank = made automatically (e.g. ADM-0007)
      date_of_birth: form.date_of_birth || null,
      guardian_name: form.guardian_name.trim(),
    }

    setSaving(true)
    if (editId) {
      const updated = await updateStudent(editId, payload)
      setSaving(false)
      // If the server said no, show why and keep the form open
      if (updated.error) {
        showToast(updated.error, "error")
        return
      }
      setStudents(students.map(s =>
        s.id === editId
          ? { ...s, fname: updated.fname, lname: updated.lname, cls: updated.cls, gender: updated.gender, contact: updated.contact }
          : s
      ))
      showToast(`${payload.fname} ${payload.lname} updated successfully`, "info")
    } else {
      const newStudent = await addStudent(payload)
      setSaving(false)
      // If the server said no, show why and keep the form open
      // (otherwise the error would be added to the list as a "student")
      if (newStudent.error) {
        showToast(newStudent.error, "error")
        return
      }
      setStudents([...students, newStudent])
      showToast(`${payload.fname} ${payload.lname} added successfully`)
      loadFees()  // the backend creates a fee record for the new student
    }
    closeModal()
  }

  // Download one student's report card for the current term (PDF)
  const handleReportCard = async (s) => {
    if (!currentTerm) {
      showToast("Set a current term first (Fees & Terms → Academic years)", "error")
      return
    }
    setPrintingId(s.id)
    const res = await downloadReportCards({ students: [s], term: currentTerm })
    setPrintingId(null)
    if (res.error) showToast(res.error, "error")
    else showToast(`Report card downloaded for ${s.fname} ${s.lname}`)
  }

  // Open edit form with the student's details filled in
  const handleEdit = (s) => {
    setEditId(s.id)
    setForm({
      fname: s.fname, lname: s.lname, cls: s.cls, gender: s.gender, contact: s.contact,
      admission_no:  s.admission_no || "",
      date_of_birth: s.date_of_birth ? String(s.date_of_birth).slice(0, 10) : "",
      guardian_name: s.guardian_name || "",
    })
    setShowModal(true)
  }

  return (
    <div className="space-y-6">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{isAdmin ? "Students" : "My Students"}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {!isAdmin
              ? `Students in the classes you teach: ${classOptions.join(", ") || "none yet"}`
              : currentTerm ? `Fee status for ${currentTerm.name} · ${currentTerm.year}` : "All enrolled students"}
          </p>
        </div>
        {isAdmin && (
          <div className="flex flex-wrap gap-2 self-start sm:self-auto">
            {/* Switch between current students and those who have left */}
            <div className="flex p-1 bg-slate-200/60 rounded-xl" role="group" aria-label="Which students">
              {[["active", "Active"], ["withdrawn", "Withdrawn"]].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setView(id)}
                  aria-pressed={view === id}
                  className={`px-3.5 py-1.5 text-sm font-semibold rounded-lg transition-all duration-150
                    ${view === id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            {view === "active" && (
              <button onClick={() => setShowModal(true)} className="btn-primary">
                <Plus size={18} aria-hidden="true" /> Add student
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Withdrawn students view (admins) ── */}
      {view === "withdrawn" ? (
        <WithdrawnStudents
          showToast={showToast}
          onReinstated={(s) => { setStudents([...students, s]); loadFees() }}
        />
      ) : (<>

      {/* ── Summary cards ── */}
      {isAdmin ? (
        // Admin: fee summary (click to filter)
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="Total students" value={students.length} icon={UsersRound} tone="blue"
            onClick={() => setStatusFilter("")} />
          <StatCard label="Fully paid" value={paidCount} icon={CircleCheck} tone="green"
            onClick={() => setStatusFilter("paid")} />
          <StatCard label="Still owing" value={owingCount} sub="Partial or unpaid" icon={CircleAlert} tone="amber"
            onClick={() => setStatusFilter("owing")} />
        </div>
      ) : (
        // Teacher: no fees, just their students
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard label="My students" value={students.length} sub={`${classOptions.length} classes`} icon={UsersRound} tone="blue" />
          <StatCard label="Boys"  value={boys}  icon={UserRound} tone="teal" />
          <StatCard label="Girls" value={girls} icon={UserRound} tone="violet" />
        </div>
      )}

      {/* ── Table card ── */}
      <section className="card overflow-hidden">

        {/* Toolbar: search, class filter, status filter */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name, admission no., class or guardian..."
              aria-label="Search students"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-base pl-10"
            />
          </div>

          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            aria-label="Filter by class"
            className="input-base lg:w-44"
          >
            <option value="">{isAdmin ? "All classes" : "All my classes"}</option>
            {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {/* Segmented buttons: All / Paid / Partial / Unpaid (admins only) */}
          {isAdmin && <div className="flex p-1 bg-slate-100 rounded-xl" role="group" aria-label="Filter by fee status">
            {statusFilters.map(f => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                aria-pressed={statusFilter === f.id}
                className={`flex-1 lg:flex-none px-3.5 py-1.5 text-sm font-semibold rounded-lg transition-all duration-150
                  ${statusFilter === f.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-700"}`}
              >
                {f.label}
              </button>
            ))}
          </div>}
        </div>

        {/* Table (scrolls sideways inside the card on very small screens) */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/80">
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Class</th>
                <th className="px-5 py-3 hidden md:table-cell">Gender</th>
                <th className="px-5 py-3 hidden lg:table-cell">Guardian</th>
                {isAdmin && <th className="px-5 py-3">Fees this term</th>}
                {isAdmin && <th className="px-5 py-3 text-right"><span className="sr-only">Actions</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">

              {/* Nothing matches */}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-16 text-center">
                    <SearchX size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
                    <p className="font-semibold text-slate-700">No students found</p>
                    <p className="text-sm text-slate-500 mt-1">
                      {students.length > 0
                        ? "Try a different search or filter."
                        : isAdmin
                          ? "Add your first student to get started."
                          : "No students in your classes yet."}
                    </p>
                  </td>
                </tr>
              )}

              {filtered.map((s) => {
                const fee    = feesByStudent[s.id]
                const status = feeStatus(fee)
                const due    = num(fee?.amount_due)
                const paid   = num(fee?.amount_paid)
                const pct    = due > 0 ? Math.min(100, Math.round((paid / due) * 100)) : 0

                return (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name + avatar (contact shows here on small screens) */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${avatarColor(s)}`}>
                          {initials(s)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{s.fname} {s.lname}</p>
                          {/* Admission number + age */}
                          <p className="text-xs text-slate-500">
                            <span className="font-mono">{s.admission_no}</span>
                            {ageFrom(s.date_of_birth) != null && ` · ${ageFrom(s.date_of_birth)} yrs`}
                          </p>
                          <p className="text-xs text-slate-500 lg:hidden flex items-center gap-1">
                            <Phone size={12} aria-hidden="true" /> {s.contact}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-3.5">
                      <span className="inline-block text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg whitespace-nowrap">
                        {s.cls}
                      </span>
                    </td>

                    <td className="px-5 py-3.5 text-slate-600 hidden md:table-cell">{s.gender}</td>

                    <td className="px-5 py-3.5 text-slate-600 hidden lg:table-cell whitespace-nowrap">
                      {s.guardian_name && <p className="text-slate-800">{s.guardian_name}</p>}
                      <p className={s.guardian_name ? "text-xs text-slate-500" : ""}>{s.contact}</p>
                    </td>

                    {/* Fee badge + amount + small progress bar (admins only) */}
                    {isAdmin && <td className="px-5 py-3.5 min-w-44">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset whitespace-nowrap ${feeStatusStyles[status].cls}`}>
                          {feeStatusStyles[status].label}
                        </span>
                        {due > 0 && (
                          <span className="text-xs text-slate-500 whitespace-nowrap">
                            {cedis(paid)} / {cedis(due)}
                          </span>
                        )}
                      </div>
                      {due > 0 && (
                        <div className="h-1.5 w-full max-w-40 bg-slate-100 rounded-full overflow-hidden" aria-hidden="true">
                          <div
                            className={`h-full rounded-full ${status === "paid" ? "bg-green-500" : status === "partial" ? "bg-amber-500" : "bg-red-400"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </td>}

                    {/* Edit / delete (admins only) */}
                    {isAdmin && (
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleReportCard(s)}
                            disabled={printingId === s.id}
                            aria-label={`Download report card for ${s.fname} ${s.lname}`}
                            title={currentTerm ? `Report card (${currentTerm.name})` : "Report card"}
                            className="p-2 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition-colors disabled:opacity-40"
                          >
                            <FileText size={17} />
                          </button>
                          <button
                            onClick={() => handleEdit(s)}
                            aria-label={`Edit ${s.fname} ${s.lname}`}
                            title="Edit"
                            className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          >
                            <Pencil size={17} />
                          </button>
                          {/* Withdraw (left the school) — records are kept */}
                          <button
                            onClick={() => setWithdrawing(s)}
                            aria-label={`Withdraw ${s.fname} ${s.lname}`}
                            title="Withdraw (left the school)"
                            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <UserMinus size={17} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Footer: how many are showing */}
        {students.length > 0 && (
          <div className="px-5 py-3 border-t border-slate-100 text-sm text-slate-500">
            Showing <span className="font-semibold text-slate-700">{filtered.length}</span> of {students.length} students
          </div>
        )}
      </section>
      </>)}

      {/* ── Add / Edit student form ── */}
      {showModal && (
        <Modal
          title={editId ? "Edit student" : "Add new student"}
          subtitle={editId ? "Update the student's information" : "Enter the student's details below"}
          onClose={closeModal}
          width="480px"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Field label="First name" error={errors.fname}>
              <input
                name="fname"
                value={form.fname}
                onChange={handleChange}
                placeholder="Kofi"
                autoFocus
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Field label="Class">
              <select name="cls" value={form.cls || allClasses[0] || ""} onChange={handleChange} className="input-base">
                {allClasses.map(c => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Gender">
              <select name="gender" value={form.gender} onChange={handleChange} className="input-base">
                <option>Male</option>
                <option>Female</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Field label="Date of birth (optional)">
              <input
                name="date_of_birth"
                type="date"
                value={form.date_of_birth}
                max={new Date().toISOString().slice(0, 10)}
                onChange={handleChange}
                className="input-base"
              />
            </Field>
            <Field label="Admission number">
              <input
                name="admission_no"
                value={form.admission_no}
                onChange={handleChange}
                maxLength={30}
                placeholder={editId ? "" : "Leave blank to create one"}
                className="input-base"
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Field label="Guardian name (optional)">
              <input
                name="guardian_name"
                value={form.guardian_name}
                onChange={handleChange}
                maxLength={100}
                placeholder="e.g. Mrs. Akosua Mensah"
                className="input-base"
              />
            </Field>
            <Field label="Guardian contact" error={errors.contact}>
              <input
                name="contact"
                type="tel"
                value={form.contact}
                onChange={handleChange}
                placeholder="0244 000 000"
                className={`input-base ${errors.contact ? "input-error" : ""}`}
              />
            </Field>
          </div>

          <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-slate-100">
            <button onClick={closeModal} className="btn-secondary">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : editId ? "Save changes" : "Add student"}
            </button>
          </div>
        </Modal>
      )}

      {/* ── Withdraw a student (records are kept) ── */}
      {withdrawing && (
        <WithdrawModal
          student={withdrawing}
          onClose={() => setWithdrawing(null)}
          onDone={(id) => {
            setStudents(students.filter(s => s.id !== id))
            setWithdrawing(null)
          }}
          showToast={showToast}
        />
      )}
    </div>
  )
}

export default Students
