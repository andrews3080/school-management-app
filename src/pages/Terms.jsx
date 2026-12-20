import { useState, useEffect } from "react"
import {
  Wallet, ClipboardList, Settings2, HandCoins, Banknote, CircleAlert, Percent,
  Plus, Search, SearchX, BookOpen, Award, CalendarRange, History, Pencil,
  FileText, FileDown, CircleCheck, Receipt, SlidersHorizontal,
} from "lucide-react"
import YearsManager from "../components/YearsManager"
import PaymentHistory from "../components/PaymentHistory"
import ScoreSplitModal from "../components/ScoreSplitModal"
import { downloadReportCards } from "../utils/reportCard"
import { downloadReceipt } from "../utils/receipt"
import { generateFeesReport } from "../utils/generateReport"
import {
  getYears, getTerms, getSubjects,
  getTermFees, setupTermFees, recordPayment,
  getTermAssessments, saveAssessment, getScoreSettings,
} from "../api/students"
import Modal from "../components/Modal"
import Field from "../components/Field"
import StatCard from "../components/StatCard"
import { useClasses } from "../utils/useClasses"
import {
  num, cedis, feeStatus, feeStatusStyles, initials, avatarColor,
  teacherClasses, teacherSubjectsIn, CLASS_MAX, EXAM_MAX, splitFor,
} from "../utils/constants"

// Badge colors for grades A–F
const gradeStyles = {
  A: "bg-green-50 text-green-700 ring-green-600/20",
  B: "bg-blue-50 text-blue-700 ring-blue-600/20",
  C: "bg-amber-50 text-amber-700 ring-amber-600/20",
  D: "bg-orange-50 text-orange-700 ring-orange-600/20",
}
const gradeStyle = (g) => gradeStyles[g] || "bg-red-50 text-red-700 ring-red-600/20"

// classScore + examScore = total out of 100 (the split is chosen per subject + class: "Score split")
const emptyAssessForm = { studentId: "", subjectId: "", classScore: "", examScore: "", remarks: "" }

// ─────────────────────────────────────────────
// Small reusable pieces for this page
// ─────────────────────────────────────────────

// Search box + class filter row above each table
// classOptions = which classes appear in the class filter (default: every class)
function Toolbar({ search, setSearch, classFilter, setClassFilter, classOptions, children }) {
  const allClasses = useClasses()
  classOptions = classOptions || allClasses
  return (
    <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row gap-3">
      <div className="relative flex-1">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
        <input
          type="search"
          placeholder="Search student..."
          aria-label="Search student"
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
        <option value="">All classes</option>
        {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
      </select>
      {children}
    </div>
  )
}

// Big friendly message when a table is empty
function EmptyState({ icon: Icon = SearchX, title, text, action }) {
  return (
    <div className="px-5 py-16 text-center">
      <Icon size={36} className="mx-auto text-slate-300 mb-3" aria-hidden="true" />
      <p className="font-semibold text-slate-700">{title}</p>
      {text && <p className="text-sm text-slate-500 mt-1">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// Student name with colored initials circle
function StudentCell({ person }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold flex-shrink-0 ${avatarColor(person)}`}>
        {initials(person)}
      </div>
      <span className="font-semibold text-slate-800 whitespace-nowrap">{person.fname} {person.lname}</span>
    </div>
  )
}

// Grey class tag, e.g. "Class 2"
const ClassTag = ({ cls }) => (
  <span className="inline-block text-xs font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg whitespace-nowrap">
    {cls}
  </span>
)

// ─────────────────────────────────────────────
// Fees & Terms page
// ─────────────────────────────────────────────
// (For teachers this page is just "Assessments": no fees tab, and they only
//  see/enter scores for the subjects they teach, in the classes they teach them.)
function Terms({ user, students = [], showToast, onTermChanged, initialStatus = "" }) {
  const isAdmin = user?.role === "admin"
  const allClasses = useClasses()   // every class in the school, in the admin's order

  // Which year / term / tab is selected (teachers only have the assessments tab)
  const [years, setYears]               = useState([])
  const [terms, setTerms]               = useState([])
  const [subjects, setSubjects]         = useState([])
  const [selectedYear, setSelectedYear] = useState("")
  const [selectedTerm, setSelectedTerm] = useState("")
  const [activeTab, setActiveTab]       = useState(isAdmin ? "fees" : "assessments")
  const [subjectFilter, setSubjectFilter] = useState("")

  // Data for the selected term
  const [fees, setFees]               = useState([])
  const [assessments, setAssessments] = useState([])
  const [scoreSettings, setScoreSettings] = useState([])   // saved class/exam splits this term
  const [showSplitModal, setShowSplitModal] = useState(false)
  const [loading, setLoading]         = useState(false)

  // Filters (shared by both tabs)
  const [search, setSearch]             = useState("")
  const [classFilter, setClassFilter]   = useState("")
  const [statusFilter, setStatusFilter] = useState(initialStatus)   // e.g. "owing" when opened from the bell

  // Record payment form
  const [showFeeModal, setShowFeeModal]   = useState(false)
  const [selectedFee, setSelectedFee]     = useState(null)
  const [paymentAmount, setPaymentAmount] = useState("")
  const [payMethod, setPayMethod]         = useState("Cash")
  const [payReference, setPayReference]   = useState("")   // e.g. MoMo transaction ID
  const [payNote, setPayNote]             = useState("")
  const [lastReceipt, setLastReceipt]     = useState(null) // the payment just saved (shows "Download receipt")

  // Payment history pop-up (one student, this term)
  const [historyFee, setHistoryFee] = useState(null)

  // Add assessment form
  const [showAssessModal, setShowAssessModal] = useState(false)
  const [assessForm, setAssessForm]           = useState(emptyAssessForm)
  const [editingAssessment, setEditingAssessment] = useState(false)

  // Setup fees form: { "Class 1": 600, ... } — a class not typed in yet shows GH₵600
  const [showSetupModal, setShowSetupModal] = useState(false)
  const [classFees, setClassFees] = useState({})

  const [saving, setSaving] = useState(false)

  // Report cards pop-up
  const [showReportModal, setShowReportModal] = useState(false)
  const [reportClass, setReportClass]         = useState("")   // "" = all classes

  // Build the report cards PDF for the chosen class and the selected term
  const handlePrintReportCards = async () => {
    const list = reportClass ? students.filter(s => s.cls === reportClass) : students
    setSaving(true)
    const res = await downloadReportCards({
      students: list,
      term: { id: selectedTerm, name: currentTermName, year: selectedYearObj?.year || "" },
    })
    setSaving(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${res.count} report card${res.count === 1 ? "" : "s"} downloaded`)
    setShowReportModal(false)
  }

  // "Academic years" pop-up
  const [showYears, setShowYears]       = useState(false)
  const [yearsVersion, setYearsVersion] = useState(0)    // goes up after years/terms change → reload
  const [jumpTo, setJumpTo]             = useState(null) // { yearId, termId } to show after a change

  // ── 1. Load subjects once ──
  useEffect(() => {
    getSubjects().then(setSubjects)
  }, [])

  // ── 2. Load years (again after a change). Start on the CURRENT year. ──
  useEffect(() => {
    const load = async () => {
      const y = await getYears()
      setYears(y)
      if (y.length === 0) return
      const current = y.find(yr => yr.is_current) || y[0]
      setSelectedYear(jumpTo?.yearId ?? current.id)
    }
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearsVersion])

  // ── 3. Load terms when the year changes (pick the current term) ──
  useEffect(() => {
    if (!selectedYear) return
    // If the year changes again before this finishes, ignore this (older) answer
    let outdated = false
    const load = async () => {
      const t = await getTerms(selectedYear)
      if (outdated) return
      setTerms(t)
      const wanted  = jumpTo?.termId && t.find(term => term.id === jumpTo.termId)
      const current = wanted || t.find(term => term.is_current) || t[0]
      if (current) setSelectedTerm(current.id)
      setJumpTo(null)
    }
    load()
    return () => { outdated = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear, yearsVersion])

  // Called by the "Academic years" pop-up after a year is added or the
  // current term is switched: reload this page AND tell App.jsx (top bar,
  // Dashboard, Students all use the current term).
  const handleYearsChanged = (newCurrentTerm, createdYear) => {
    if (newCurrentTerm) {
      setJumpTo({ yearId: newCurrentTerm.academic_year_id, termId: newCurrentTerm.id })
    } else if (createdYear) {
      setJumpTo({ yearId: createdYear.id, termId: createdYear.terms?.[0]?.id })
    }
    setYearsVersion(v => v + 1)
    onTermChanged?.()
  }

  // ── 4. Load fees (admins only) and assessments when the term changes ──
  const loadTermData = async () => {
    setLoading(true)
    const [f, a, splits] = await Promise.all([
      isAdmin ? getTermFees(selectedTerm) : [],   // teachers get no fee information
      getTermAssessments(selectedTerm),           // server only sends a teacher their subjects
      getScoreSettings(selectedTerm),             // class % / exam % chosen per subject + class
    ])
    setFees(f)
    setAssessments(a)
    setScoreSettings(splits.settings || [])
    setLoading(false)
  }

  useEffect(() => {
    if (!selectedTerm) return
    loadTermData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTerm])

  const selectedTermObj = terms.find(t => t.id == selectedTerm)
  const currentTermName = selectedTermObj?.name || ""
  const selectedYearObj = years.find(y => y.id == selectedYear)
  // Are we looking at a term that is NOT the current one? (shows a notice)
  const viewingOtherTerm = selectedTermObj && !selectedTermObj.is_current

  // ── Filtering ──
  const matches = (row) =>
    `${row.fname} ${row.lname}`.toLowerCase().includes(search.toLowerCase()) &&
    (!classFilter || row.cls === classFilter)

  const filteredFees = fees.filter(f => {
    const status = feeStatus(f)
    const matchStatus = !statusFilter
      || status === statusFilter
      || (statusFilter === "owing" && (status === "partial" || status === "unpaid"))
    return matches(f) && matchStatus
  })
  const filteredAssessments = assessments.filter(a =>
    matches(a) && (!subjectFilter || a.subject_id == subjectFilter)
  )

  // ── What this user may pick in the assessment form & filters ──
  // Admin: every class and subject. Teacher: only what they teach.
  const myClasses = isAdmin ? allClasses : teacherClasses(user)
  const mySubjectIds = isAdmin
    ? subjects.map(s => s.id)
    : [...new Set((user?.assignments || []).map(a => a.subject_id))]
  const mySubjects = subjects.filter(s => mySubjectIds.includes(s.id))
  const canEnterScores = isAdmin || mySubjectIds.length > 0

  // Students the form can list (teachers: only their classes — the server
  // already sends only those, this is just a safety net)
  const formStudents = students.filter(s => myClasses.includes(s.cls))

  // Subjects allowed for the student picked in the form
  const formStudent = students.find(s => s.id == assessForm.studentId)
  const formSubjects = !formStudent
    ? []
    : isAdmin
      ? subjects
      : teacherSubjectsIn(user, formStudent.cls).map(a => ({ id: a.subject_id, name: a.subject_name }))

  // The split for the subject + class picked in the form (default 30 / 70)
  const formSplit = formStudent && assessForm.subjectId
    ? splitFor(scoreSettings, formStudent.cls, assessForm.subjectId)
    : { classMax: CLASS_MAX, examMax: EXAM_MAX }

  // Subject + class pairs this user may set a split for
  // (teacher: what they teach; admin: every class × every subject)
  const splitChoices = isAdmin
    ? allClasses.flatMap(c => subjects.map(s => ({ cls: c, subject_id: s.id, subject_name: s.name })))
    : (user?.assignments || [])

  // Open the assessment form — empty, or filled in to edit an existing score
  const openAssessment = (a = null) => {
    setAssessForm(a
      ? {
          studentId:  String(a.student_id),
          subjectId:  String(a.subject_id),
          // Older scores have only a total (no split) → boxes start empty
          classScore: a.class_score != null ? String(num(a.class_score)) : "",
          examScore:  a.exam_score  != null ? String(num(a.exam_score))  : "",
          remarks:    a.remarks || "",
        }
      : emptyAssessForm)
    setEditingAssessment(!!a)
    setShowAssessModal(true)
  }

  // ── Totals for the summary cards ──
  const totalDue       = fees.reduce((sum, f) => sum + num(f.amount_due), 0)
  const totalCollected = fees.reduce((sum, f) => sum + num(f.amount_paid), 0)
  const outstanding    = totalDue - totalCollected
  const rate           = totalDue > 0 ? Math.round((totalCollected / totalDue) * 100) : 0
  const avgScore       = assessments.length
    ? Math.round(assessments.reduce((sum, a) => sum + num(a.score), 0) / assessments.length)
    : 0

  // ── Record payment ──
  const openPayment = (fee = null) => {
    setSelectedFee(fee)
    setPaymentAmount("")
    setPayMethod("Cash")
    setPayReference("")
    setPayNote("")
    setLastReceipt(null)
    setShowFeeModal(true)
  }

  const balanceOf = (f) => (f ? num(f.amount_due) - num(f.amount_paid) : 0)

  const handleRecordPayment = async () => {
    const amount = Number(paymentAmount)
    if (!selectedFee) {
      showToast("Select a student", "error")
      return
    }
    if (!amount || amount <= 0) {
      showToast("Enter a valid amount", "error")
      return
    }
    // Fees are stored as whole cedis in the database
    if (!Number.isInteger(amount)) {
      showToast("Enter a whole amount in cedis (no pesewas)", "error")
      return
    }
    if (amount > balanceOf(selectedFee)) {
      showToast(`Amount is more than the balance of ${cedis(balanceOf(selectedFee))}`, "error")
      return
    }

    setSaving(true)
    const res = await recordPayment({
      studentId: selectedFee.student_id,
      termId:    selectedTerm,
      amount,
      method:    payMethod,
      reference: payReference,
      note:      payNote,
    })
    setSaving(false)
    // If the server said no, show why and keep the payment form open
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(`${cedis(amount)} recorded for ${selectedFee.fname} ${selectedFee.lname} (${res.receipt_no})`)
    setLastReceipt(res)   // the form now shows "Payment recorded" + Download receipt
    loadTermData()
  }

  // ── Save assessment ──
  const handleSaveAssessment = async () => {
    if (!assessForm.studentId || !assessForm.subjectId || assessForm.classScore === "" || assessForm.examScore === "") {
      showToast("Please fill in the student, subject, class score and exam score", "error")
      return
    }
    const classScore = parseFloat(assessForm.classScore)
    const examScore  = parseFloat(assessForm.examScore)
    // Check against the split chosen for this subject + class
    if (!(classScore >= 0 && classScore <= formSplit.classMax)) {
      showToast(`Class score must be from 0 to ${formSplit.classMax}`, "error")
      return
    }
    if (!(examScore >= 0 && examScore <= formSplit.examMax)) {
      showToast(`Exam score must be from 0 to ${formSplit.examMax}`, "error")
      return
    }
    setSaving(true)
    const res = await saveAssessment(selectedTerm, {
      studentId: parseInt(assessForm.studentId),
      subjectId: parseInt(assessForm.subjectId),
      classScore,
      examScore,
      remarks:   assessForm.remarks,
    })
    setSaving(false)
    // If the server said no, show why and keep the assessment form open
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast(editingAssessment ? "Score updated" : "Score saved")
    setShowAssessModal(false)
    setAssessForm(emptyAssessForm)
    loadTermData()
  }

  // ── Setup term fees ──
  const handleSetupFees = async () => {
    setSaving(true)
    // Send a fee for every class (GH₵600 for any the admin didn't change)
    const fees = Object.fromEntries(allClasses.map(c => [c, classFees[c] ?? 600]))
    const res = await setupTermFees(selectedTerm, fees)
    setSaving(false)
    // If the server said no, show why and keep the setup form open
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    showToast("Term fees set up successfully")
    setShowSetupModal(false)
    loadTermData()
  }

  return (
    <div className="space-y-6">

      {/* ── Page header + year/term pickers ── */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">{isAdmin ? "Fees & Terms" : "Assessments"}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {isAdmin ? "Fee collection and assessments for each term" : "Enter and update scores for the subjects you teach"}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <label className="flex-1 lg:flex-none">
            <span className="sr-only">Academic year</span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="input-base lg:w-48"
            >
              {years.map(y => (
                <option key={y.id} value={y.id}>
                  {y.year}{y.is_current ? " (Current)" : ""}
                </option>
              ))}
            </select>
          </label>
          <label className="flex-1 lg:flex-none">
            <span className="sr-only">Term</span>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="input-base lg:w-48"
            >
              {terms.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name}{t.is_current ? " (Current)" : ""}
                </option>
              ))}
            </select>
          </label>

          {/* Manage years — admins only */}
          {isAdmin && (
            <button onClick={() => setShowYears(true)} className="btn-secondary w-full sm:w-auto">
              <CalendarRange size={17} aria-hidden="true" /> Academic years
            </button>
          )}
        </div>
      </div>

      {/* Notice when looking at a past (or future) term */}
      {viewingOtherTerm && (
        <div role="status" className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 py-3 rounded-xl bg-amber-50 ring-1 ring-amber-200 text-sm text-amber-900">
          <History size={18} className="flex-shrink-0 text-amber-600" aria-hidden="true" />
          <p className="flex-1">
            You're viewing <span className="font-semibold">{currentTermName} · {selectedYearObj?.year}</span>,
            which is not the current term.
          </p>
          <button
            onClick={() => setYearsVersion(v => v + 1)}
            className="font-semibold text-amber-800 hover:text-amber-950 underline underline-offset-2 self-start sm:self-auto"
          >
            Go to current term
          </button>
        </div>
      )}

      {/* ── Tabs (admins only — teachers just have assessments) ── */}
      {isAdmin && <div className="flex gap-1 p-1 bg-slate-200/60 rounded-xl w-full sm:w-fit" role="tablist">
        {[
          { id: "fees",        label: "Fees",        icon: Wallet },
          { id: "assessments", label: "Assessments", icon: ClipboardList },
        ].map(tab => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => { setActiveTab(tab.id); setStatusFilter("") }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-150
              ${activeTab === tab.id
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-500 hover:text-slate-700"}`}
          >
            <tab.icon size={17} aria-hidden="true" />
            {tab.label}
          </button>
        ))}
      </div>}

      {/* ═════════════ FEES TAB (admins only) ═════════════ */}
      {isAdmin && activeTab === "fees" && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Total due"      value={cedis(totalDue)}       sub={`${fees.length} students`}     icon={Banknote}    tone="blue" />
            <StatCard label="Collected"      value={cedis(totalCollected)} sub={currentTermName}               icon={HandCoins}   tone="green" />
            <StatCard label="Outstanding"    value={cedis(outstanding)}    sub="Still to be paid"              icon={CircleAlert} tone="amber"
              onClick={() => setStatusFilter("owing")} />
            <StatCard label="Collection rate" value={`${rate}%`}           sub="Of total fees"                 icon={Percent}     tone="violet" />
          </div>

          <section className="card overflow-hidden">
            {/* Card header with actions */}
            <div className="px-5 pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-800">Fee collection</h2>
                <p className="text-sm text-slate-500">{currentTermName}</p>
              </div>
              {isAdmin && (
                <div className="flex flex-wrap gap-2">
                  {/* Download the fee list as a PDF (uses the filters above the table) */}
                  {fees.length > 0 && (
                    <button
                      onClick={() => generateFeesReport(filteredFees, `${currentTermName} ${selectedYearObj?.year || ""}`.trim())}
                      className="btn-secondary"
                      title="Download the fee list shown below as a PDF"
                    >
                      <FileDown size={17} aria-hidden="true" /> Export PDF
                    </button>
                  )}
                  <button onClick={() => setShowSetupModal(true)} className="btn-secondary">
                    <Settings2 size={17} aria-hidden="true" /> Setup fees
                  </button>
                  <button onClick={() => openPayment()} className="btn-primary">
                    <Plus size={17} aria-hidden="true" /> Record payment
                  </button>
                </div>
              )}
            </div>

            <Toolbar search={search} setSearch={setSearch} classFilter={classFilter} setClassFilter={setClassFilter}>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="input-base lg:w-40"
              >
                <option value="">All statuses</option>
                <option value="owing">Still owing</option>
                <option value="paid">Paid</option>
                <option value="partial">Partial</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </Toolbar>

            {loading ? (
              <p className="text-center text-slate-500 text-sm py-16">Loading...</p>
            ) : fees.length === 0 ? (
              <EmptyState
                icon={Wallet}
                title="No fee records for this term yet"
                text="Set the fee for each class to create a record for every student."
                action={isAdmin && (
                  <button onClick={() => setShowSetupModal(true)} className="btn-primary">
                    <Settings2 size={17} aria-hidden="true" /> Set up fees
                  </button>
                )}
              />
            ) : filteredFees.length === 0 ? (
              <EmptyState title="No matching students" text="Try a different search or filter." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/80">
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Class</th>
                      <th className="px-5 py-3 text-right">Due</th>
                      <th className="px-5 py-3">Paid</th>
                      <th className="px-5 py-3 text-right">Balance</th>
                      <th className="px-5 py-3">Status</th>
                      {isAdmin && <th className="px-5 py-3"><span className="sr-only">Actions</span></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredFees.map(f => {
                      const due     = num(f.amount_due)
                      const paid    = num(f.amount_paid)
                      const balance = due - paid
                      const pct     = due > 0 ? Math.min(100, Math.round((paid / due) * 100)) : 0
                      const status  = feeStatus(f)
                      return (
                        <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-2">
                              <StudentCell person={f} />
                              {/* Left the school — their fees for this term are still shown */}
                              {f.status === "withdrawn" && (
                                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded-md">Withdrawn</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-3.5"><ClassTag cls={f.cls} /></td>
                          <td className="px-5 py-3.5 text-right text-slate-700 tabular-nums">{cedis(due)}</td>
                          <td className="px-5 py-3.5 min-w-36">
                            <p className="text-slate-700 tabular-nums">{cedis(paid)}</p>
                            <div className="h-1.5 w-28 bg-slate-100 rounded-full mt-1.5 overflow-hidden" aria-hidden="true">
                              <div
                                className={`h-full rounded-full ${status === "paid" ? "bg-green-500" : status === "partial" ? "bg-amber-500" : "bg-red-400"}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className={`px-5 py-3.5 text-right font-semibold tabular-nums ${balance > 0 ? "text-red-600" : "text-slate-400"}`}>
                            {cedis(balance)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset whitespace-nowrap ${feeStatusStyles[status].cls}`}>
                              {feeStatusStyles[status].label}
                            </span>
                          </td>
                          {isAdmin && (
                            <td className="px-5 py-3.5">
                              <div className="flex items-center justify-end gap-1">
                                {/* Every payment + receipts for this student */}
                                <button
                                  onClick={() => setHistoryFee(f)}
                                  aria-label={`Payment history for ${f.fname} ${f.lname}`}
                                  title="Payment history & receipts"
                                  className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                                >
                                  <History size={17} />
                                </button>
                                {balance > 0 && (
                                  <button
                                    onClick={() => openPayment(f)}
                                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
                                  >
                                    <HandCoins size={16} aria-hidden="true" /> Pay
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* ═════════════ ASSESSMENTS TAB ═════════════ */}
      {activeTab === "assessments" && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard label={isAdmin ? "Assessments recorded" : "Scores entered"} value={assessments.length} sub={currentTermName} icon={ClipboardList} tone="blue" />
            <StatCard label="Average score" value={assessments.length ? `${avgScore}%` : "—"} sub={isAdmin ? "Across all subjects" : "Across your subjects"} icon={Award} tone="violet" />
            <StatCard label={isAdmin ? "Subjects" : "My subjects"} value={mySubjects.length}
              sub={isAdmin ? "Offered this term" : mySubjects.map(s => s.name).join(", ")} icon={BookOpen} tone="teal" />
          </div>

          {/* Teacher with no subjects assigned */}
          {!canEnterScores && (
            <div role="status" className="flex items-start gap-3 px-4 py-3 rounded-xl bg-blue-50 ring-1 ring-blue-200 text-sm text-blue-900">
              <BookOpen size={18} className="flex-shrink-0 mt-px text-blue-600" aria-hidden="true" />
              You haven't been assigned any subjects yet. Ask your administrator to assign the subjects and classes you teach.
            </div>
          )}

          <section className="card overflow-hidden">
            <div className="px-5 pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-800">Assessments</h2>
                <p className="text-sm text-slate-500">{currentTermName}</p>
              </div>
              <div className="flex flex-wrap gap-2 self-start sm:self-auto">
                {/* Report cards for a whole class — admins only (they include fees) */}
                {isAdmin && (
                  <button onClick={() => setShowReportModal(true)} className="btn-secondary">
                    <FileText size={17} aria-hidden="true" /> Report cards
                  </button>
                )}
                {/* Choose the class % / exam % for a subject in a class */}
                {canEnterScores && (
                  <button onClick={() => setShowSplitModal(true)} className="btn-secondary">
                    <SlidersHorizontal size={17} aria-hidden="true" /> Score split
                  </button>
                )}
                {canEnterScores && (
                  <button onClick={() => openAssessment()} className="btn-primary">
                    <Plus size={17} aria-hidden="true" /> {isAdmin ? "Add assessment" : "Add score"}
                  </button>
                )}
              </div>
            </div>

            {/* Custom splits set this term, as small chips */}
            {scoreSettings.length > 0 && (
              <div className="px-5 pt-3 flex flex-wrap gap-1.5">
                {scoreSettings.map(s => (
                  <span key={`${s.cls}-${s.subject_id}`} className="text-xs text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
                    {s.subject_name} · {s.cls}: <span className="font-semibold text-slate-800">{num(s.class_max)} / {num(s.exam_max)}</span>
                  </span>
                ))}
                <span className="text-xs text-slate-500 px-1 py-1">Others: {CLASS_MAX} / {EXAM_MAX}</span>
              </div>
            )}

            <Toolbar search={search} setSearch={setSearch} classFilter={classFilter} setClassFilter={setClassFilter} classOptions={myClasses}>
              {/* Subject filter */}
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="input-base lg:w-52"
              >
                <option value="">All subjects</option>
                {mySubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Toolbar>

            {loading ? (
              <p className="text-center text-slate-500 text-sm py-16">Loading...</p>
            ) : assessments.length === 0 ? (
              <EmptyState
                icon={ClipboardList}
                title="No assessments recorded for this term yet"
                action={canEnterScores && (
                  <button onClick={() => openAssessment()} className="btn-primary">
                    <Plus size={17} aria-hidden="true" /> Add the first one
                  </button>
                )}
              />
            ) : filteredAssessments.length === 0 ? (
              <EmptyState title="No matching students" text="Try a different search or filter." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/80">
                      <th className="px-5 py-3">Student</th>
                      <th className="px-5 py-3">Class</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3 text-center hidden sm:table-cell">Class score</th>
                      <th className="px-5 py-3 text-center hidden sm:table-cell">Exam score</th>
                      <th className="px-5 py-3">Total</th>
                      <th className="px-5 py-3">Grade</th>
                      <th className="px-5 py-3 hidden md:table-cell">Remarks</th>
                      {canEnterScores && <th className="px-5 py-3"><span className="sr-only">Actions</span></th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAssessments.map(a => (
                      <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-3.5"><StudentCell person={a} /></td>
                        <td className="px-5 py-3.5"><ClassTag cls={a.cls} /></td>
                        <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">{a.subject_name}</td>
                        {/* Older scores have no split → "—" */}
                        <td className="px-5 py-3.5 text-center text-slate-700 tabular-nums hidden sm:table-cell">
                          {a.class_score != null ? <>{num(a.class_score)}<span className="text-slate-400"> / {num(a.class_max ?? CLASS_MAX)}</span></> : "—"}
                        </td>
                        <td className="px-5 py-3.5 text-center text-slate-700 tabular-nums hidden sm:table-cell">
                          {a.exam_score != null ? <>{num(a.exam_score)}<span className="text-slate-400"> / {num(a.exam_max ?? EXAM_MAX)}</span></> : "—"}
                        </td>
                        <td className="px-5 py-3.5 min-w-32">
                          <p className="font-semibold text-slate-800 tabular-nums">{num(a.score)}%</p>
                          <div className="h-1.5 w-24 bg-slate-100 rounded-full mt-1.5 overflow-hidden" aria-hidden="true">
                            <div className="h-full bg-brand-600 rounded-full" style={{ width: `${Math.min(100, num(a.score))}%` }} />
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex w-8 h-8 items-center justify-center text-sm font-bold rounded-lg ring-1 ring-inset ${gradeStyle(a.grade)}`}>
                            {a.grade}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-slate-500 hidden md:table-cell">{a.remarks || "—"}</td>
                        {canEnterScores && (
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => openAssessment(a)}
                              aria-label={`Edit ${a.subject_name} score for ${a.fname} ${a.lname}`}
                              title="Edit score"
                              className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                            >
                              <Pencil size={17} />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* ═════════════ POP-UP FORMS ═════════════ */}

      {/* Report cards for a class */}
      {showReportModal && (
        <Modal
          title="Report cards"
          subtitle={`One page per student for ${currentTermName} · ${selectedYearObj?.year || ""}`}
          onClose={() => setShowReportModal(false)}
          width="440px"
        >
          <Field label="Class">
            <select
              value={reportClass}
              onChange={(e) => setReportClass(e.target.value)}
              className="input-base"
            >
              <option value="">All classes ({students.length} students)</option>
              {allClasses.filter(c => students.some(s => s.cls === c)).map(c => (
                <option key={c} value={c}>
                  {c} ({students.filter(s => s.cls === c).length} students)
                </option>
              ))}
            </select>
          </Field>

          <p className="text-sm text-slate-500 -mt-1 mb-2">
            Each report card shows the student's scores and grades, position in class,
            fees for the term, and space for remarks and signatures.
          </p>

          <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-slate-100">
            <button onClick={() => setShowReportModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handlePrintReportCards} disabled={saving} className="btn-primary">
              <FileDown size={17} aria-hidden="true" />
              {saving ? "Preparing..." : "Download PDF"}
            </button>
          </div>
        </Modal>
      )}

      {/* Class % / exam % for a subject in a class */}
      {showSplitModal && (
        <ScoreSplitModal
          termId={selectedTerm}
          termLabel={`${currentTermName} · ${selectedYearObj?.year || ""}`}
          choices={splitChoices}
          settings={scoreSettings}
          assessments={assessments}
          onClose={() => setShowSplitModal(false)}
          onSaved={() => { setShowSplitModal(false); loadTermData() }}
          showToast={showToast}
        />
      )}

      {/* Academic years manager */}
      {showYears && (
        <YearsManager
          onClose={() => setShowYears(false)}
          onChanged={handleYearsChanged}
          showToast={showToast}
        />
      )}

      {/* Setup fees */}
      {showSetupModal && (
        <Modal
          title="Set up term fees"
          subtitle={`Fee per class for ${currentTermName}. Every student gets their class's fee.`}
          onClose={() => setShowSetupModal(false)}
          width="480px"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allClasses.map(cls => (
              <label key={cls} className="block">
                <span className="text-sm font-medium text-slate-700 mb-1.5 block">{cls}</span>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-medium">GH₵</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={classFees[cls] ?? 600}
                    onChange={(e) => setClassFees({ ...classFees, [cls]: parseInt(e.target.value) || 0 })}
                    className="input-base pl-12 tabular-nums"
                  />
                </div>
              </label>
            ))}
          </div>

          <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-slate-100">
            <button onClick={() => setShowSetupModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSetupFees} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Save fees"}
            </button>
          </div>
        </Modal>
      )}

      {/* Record payment */}
      {showFeeModal && (
        <Modal
          title={lastReceipt ? "Payment recorded" : "Record payment"}
          subtitle={lastReceipt ? `Receipt ${lastReceipt.receipt_no}` : "Select a student and enter the amount received"}
          onClose={() => setShowFeeModal(false)}
          width="460px"
        >
          {lastReceipt ? (
            // ── Saved: show a summary and the receipt button ──
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-green-50 ring-8 ring-green-50/50 flex items-center justify-center mb-4">
                <CircleCheck size={28} className="text-green-600" aria-hidden="true" />
              </div>
              <p className="font-display text-3xl font-semibold text-slate-900">{cedis(lastReceipt.amount)}</p>
              <p className="text-slate-600 mt-1">
                from {lastReceipt.fname} {lastReceipt.lname} · {lastReceipt.method}
              </p>
              <p className="text-sm mt-3">
                {num(lastReceipt.amount_due) - num(lastReceipt.total_paid) > 0
                  ? <span className="text-red-600 font-semibold">Balance remaining: {cedis(num(lastReceipt.amount_due) - num(lastReceipt.total_paid))}</span>
                  : <span className="text-green-700 font-semibold">Fees for this term are fully paid</span>}
              </p>
              <div className="flex flex-col sm:flex-row gap-2 justify-center mt-6 pt-4 border-t border-slate-100">
                <button onClick={() => openPayment()} className="btn-secondary">
                  <Plus size={17} aria-hidden="true" /> Record another
                </button>
                <button onClick={() => downloadReceipt(lastReceipt)} className="btn-primary">
                  <Receipt size={17} aria-hidden="true" /> Download receipt
                </button>
              </div>
            </div>
          ) : (<>
          <Field label="Student">
            <select
              value={selectedFee?.student_id || ""}
              onChange={(e) => setSelectedFee(fees.find(f => f.student_id == e.target.value) || null)}
              className="input-base"
            >
              <option value="">Select student</option>
              {/* Only students who still owe something */}
              {fees.filter(f => balanceOf(f) > 0).map(f => (
                <option key={f.student_id} value={f.student_id}>
                  {f.fname} {f.lname} ({f.cls})
                </option>
              ))}
            </select>
          </Field>

          {/* Due / paid / balance summary for the chosen student */}
          {selectedFee && (
            <div className="grid grid-cols-3 gap-2 mb-4 p-3 bg-slate-50 rounded-xl text-center">
              <div>
                <p className="text-xs text-slate-500">Due</p>
                <p className="font-semibold text-slate-800 tabular-nums">{cedis(selectedFee.amount_due)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Paid</p>
                <p className="font-semibold text-slate-800 tabular-nums">{cedis(selectedFee.amount_paid)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Balance</p>
                <p className="font-semibold text-red-600 tabular-nums">{cedis(balanceOf(selectedFee))}</p>
              </div>
            </div>
          )}

          <Field label="Amount received">
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 text-sm font-medium">GH₵</span>
              <input
                type="number"
                min="1"
                step="1"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                placeholder="250"
                className="input-base pl-12 tabular-nums"
              />
            </div>
          </Field>

          {/* Shortcut: fill in the full balance */}
          {selectedFee && balanceOf(selectedFee) > 0 && (
            <button
              onClick={() => setPaymentAmount(String(balanceOf(selectedFee)))}
              className="-mt-2 mb-2 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              Pay full balance ({cedis(balanceOf(selectedFee))})
            </button>
          )}

          {/* How it was paid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3">
            <Field label="Payment method">
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="input-base">
                <option>Cash</option>
                <option>Mobile Money</option>
                <option>Bank</option>
                <option>Cheque</option>
              </select>
            </Field>
            {payMethod !== "Cash" && (
              <Field label={payMethod === "Mobile Money" ? "Transaction ID" : payMethod === "Cheque" ? "Cheque number" : "Reference"}>
                <input
                  value={payReference}
                  onChange={(e) => setPayReference(e.target.value)}
                  maxLength={100}
                  placeholder={payMethod === "Mobile Money" ? "e.g. 1234567890" : "Optional"}
                  className="input-base"
                />
              </Field>
            )}
          </div>

          <Field label="Note (optional)">
            <input
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="e.g. Paid by uncle"
              className="input-base"
            />
          </Field>

          <div className="flex gap-2 justify-end mt-4 pt-4 border-t border-slate-100">
            <button onClick={() => setShowFeeModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleRecordPayment} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Record payment"}
            </button>
          </div>
          </>)}
        </Modal>
      )}

      {/* Payment history for one student */}
      {historyFee && (
        <PaymentHistory
          fee={historyFee}
          termId={selectedTerm}
          termLabel={`${currentTermName} · ${selectedYearObj?.year || ""}`}
          onClose={() => setHistoryFee(null)}
          onChanged={loadTermData}
          showToast={showToast}
        />
      )}

      {/* Add / edit a score */}
      {showAssessModal && (
        <Modal
          title={editingAssessment ? "Edit score" : isAdmin ? "Add assessment" : "Add score"}
          subtitle={`${editingAssessment ? "Update" : "Record"} a subject score for ${currentTermName}`}
          onClose={() => setShowAssessModal(false)}
          width="460px"
        >
          {/* When editing, student and subject are fixed (only score/remarks change) */}
          <Field label="Student">
            <select
              value={assessForm.studentId}
              disabled={editingAssessment}
              onChange={(e) => {
                // A different student may be in a class where this teacher
                // teaches other subjects, so clear the subject choice
                setAssessForm({ ...assessForm, studentId: e.target.value, subjectId: "" })
              }}
              className="input-base disabled:bg-slate-50 disabled:text-slate-500"
            >
              <option value="">Select student</option>
              {formStudents.map(s => (
                <option key={s.id} value={s.id}>
                  {s.fname} {s.lname} ({s.cls})
                </option>
              ))}
            </select>
          </Field>

          <Field label="Subject">
            <select
              value={assessForm.subjectId}
              disabled={editingAssessment || !formStudent}
              onChange={(e) => setAssessForm({ ...assessForm, subjectId: e.target.value })}
              className="input-base disabled:bg-slate-50 disabled:text-slate-500"
            >
              <option value="">{formStudent ? "Select subject" : "Select a student first"}</option>
              {formSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>

          {/* Which split applies (set with "Score split") */}
          {formStudent && assessForm.subjectId && (
            <p className="text-sm text-slate-500 -mt-1 mb-3">
              Split for this subject in {formStudent.cls}:{" "}
              <span className="font-semibold text-slate-800">{formSplit.classMax} / {formSplit.examMax}</span>
              {" "}(change it with <span className="font-semibold">Score split</span>)
            </p>
          )}

          {/* Class score + exam score → total and grade shown live */}
          <div className="grid grid-cols-2 gap-x-3">
            <Field label={`Class score (out of ${formSplit.classMax})`}>
              <input
                type="number"
                min="0"
                max={formSplit.classMax}
                step="0.5"
                value={assessForm.classScore}
                onChange={(e) => setAssessForm({ ...assessForm, classScore: e.target.value })}
                placeholder="e.g. 24"
                className="input-base tabular-nums"
              />
            </Field>
            <Field label={`Exam score (out of ${formSplit.examMax})`}>
              <input
                type="number"
                min="0"
                max={formSplit.examMax}
                step="0.5"
                value={assessForm.examScore}
                onChange={(e) => setAssessForm({ ...assessForm, examScore: e.target.value })}
                placeholder="e.g. 52"
                className="input-base tabular-nums"
              />
            </Field>
          </div>

          {/* Live total */}
          {(assessForm.classScore !== "" || assessForm.examScore !== "") && (() => {
            const total = num(assessForm.classScore) + num(assessForm.examScore)
            const grade = total >= 80 ? "A" : total >= 70 ? "B" : total >= 60 ? "C" : total >= 50 ? "D" : "F"
            const over  = num(assessForm.classScore) > formSplit.classMax || num(assessForm.examScore) > formSplit.examMax
            return (
              <div className={`-mt-1 mb-4 flex items-center justify-between rounded-xl px-4 py-2.5 ${over ? "bg-red-50 text-red-700" : "bg-slate-50"}`}>
                <span className="text-sm text-slate-600">{over ? "A score is above its maximum" : "Total"}</span>
                <span className="flex items-center gap-2">
                  <span className="font-display text-lg font-semibold text-slate-900 tabular-nums">{Math.round(total * 100) / 100} / 100</span>
                  {!over && (
                    <span className={`inline-flex w-7 h-7 items-center justify-center text-sm font-bold rounded-lg ring-1 ring-inset ${gradeStyle(grade)}`}>{grade}</span>
                  )}
                </span>
              </div>
            )
          })()}

          <Field label="Remarks (optional)">
            <input
              type="text"
              value={assessForm.remarks}
              onChange={(e) => setAssessForm({ ...assessForm, remarks: e.target.value })}
              placeholder="Good performance"
              className="input-base"
            />
          </Field>

          <div className="flex gap-2 justify-end mt-2 pt-4 border-t border-slate-100">
            <button onClick={() => setShowAssessModal(false)} className="btn-secondary">Cancel</button>
            <button onClick={handleSaveAssessment} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : editingAssessment ? "Save changes" : "Save score"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

export default Terms
