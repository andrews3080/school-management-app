// Where the backend lives.
//   On your laptop: http://localhost:3000/api (the default below)
//   Online: set VITE_API_URL on Vercel, e.g. https://assk-tec-api.onrender.com/api
//   (Vite only reads settings that start with VITE_, when the site is BUILT)
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api"

// Get token from localStorage
const getToken = () => localStorage.getItem("token")

// ─────────────────────────────────────────────
// request() — every API call below goes through this one function.
//
// It does 3 jobs so the pages don't have to:
//  1. Adds the "Authorization: Bearer <token>" header automatically.
//  2. If the server says 401 (token missing/expired), it clears the saved
//     login and tells App.jsx to log out (App listens for "auth:expired").
//  3. If the server can't be reached at all (backend not running, no
//     internet), it returns { error: "..." } instead of crashing.
//
// It NEVER throws, so code like `if (data.error)` always gets a chance to run
// and buttons like "Creating..." never get stuck.
// ─────────────────────────────────────────────
const request = async (path, { method = "GET", body, auth = true } = {}) => {
  const headers = {}
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (auth)               headers["Authorization"] = `Bearer ${getToken()}`

  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    // fetch only fails like this when the server can't be reached
    const message = "Cannot reach the server. Is the backend running?"
    window.dispatchEvent(new CustomEvent("api:error", { detail: message }))
    return { error: message }
  }

  // Token expired or missing → log out (but not for the login request itself,
  // where 401 just means "wrong email or password")
  if (res.status === 401 && auth) {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    window.dispatchEvent(new Event("auth:expired"))
    return { error: "Your session has expired. Please log in again." }
  }

  // Turn the response into a JS object. If the server sent something that
  // isn't JSON (rare, e.g. a wrong URL), return an error instead of crashing.
  try {
    return await res.json()
  } catch {
    return { error: `Unexpected server response (${res.status})` }
  }
}

// ─────────────────────────────────────────────
// requestList() — for calls that should give back a LIST (array).
// If anything goes wrong it returns [] so pages doing `.map()` or
// `.filter()` on the result don't crash with a white screen.
// ─────────────────────────────────────────────
const requestList = async (path) => {
  const data = await request(path)
  if (Array.isArray(data)) return data
  console.error(`Expected a list from ${path} but got:`, data)
  return []
}

// AUTH
export const loginUser = (email, password) =>
  request("/auth/login", { method: "POST", body: { email, password }, auth: false })

// Admin only — creates a new user account
export const registerUser = (name, email, password, role) =>
  request("/auth/register", { method: "POST", body: { name, email, password, role } })

// STUDENTS
// status: "active" (default) or "withdrawn"
export const getStudents   = (status = "active") => requestList(`/students?status=${status}`)
export const addStudent    = (student)     => request("/students", { method: "POST", body: student })
export const updateStudent = (id, student) => request(`/students/${id}`, { method: "PUT", body: student })
// Only works for students with no payments or scores (added by mistake)
export const deleteStudent = (id)          => request(`/students/${id}`, { method: "DELETE" })
// A student who left: keeps their records, hides them from lists
export const withdrawStudent  = (id, reason, date) =>
  request(`/students/${id}/withdraw`, { method: "PUT", body: { reason, date } })
export const reinstateStudent = (id) => request(`/students/${id}/reinstate`, { method: "PUT" })

// TERMS
export const getYears       = ()       => requestList("/terms/years")
export const getTerms       = (yearId) => requestList(`/terms/years/${yearId}/terms`)
export const getCurrentTerm = ()       => request("/terms/current")

// Admin only: create a year (e.g. "2025/2026") with Term 1–3.
// terms = [{ start_date, end_date }, ...] — dates are optional
export const createYear = (year, terms) =>
  request("/terms/years", { method: "POST", body: { year, terms } })

// Admin only: make a term the current one for the whole app
export const setCurrentTerm = (termId) =>
  request(`/terms/${termId}/set-current`, { method: "PUT" })
export const getChartData   = ()       => requestList("/terms/chart-data")   // dashboard bar chart
export const getSubjects    = ()       => requestList("/terms/subjects")

// Admin only: add, rename or delete a subject
export const addSubject    = (name)     => request("/terms/subjects", { method: "POST", body: { name } })
export const renameSubject = (id, name) => request(`/terms/subjects/${id}`, { method: "PUT", body: { name } })
export const deleteSubject = (id)       => request(`/terms/subjects/${id}`, { method: "DELETE" })
export const getClassSummary = ()      => requestList("/terms/class-summary")

// CLASSES (KG 1, Class 1, JHS 1, ...) — list for everyone, changes for admins only
export const getClasses     = ()         => requestList("/classes")
export const addClass       = (name)     => request("/classes", { method: "POST", body: { name } })
export const renameClass    = (id, name) => request(`/classes/${id}`, { method: "PUT", body: { name } })
export const deleteClass    = (id)       => request(`/classes/${id}`, { method: "DELETE" })
export const reorderClasses = (ids)      => request("/classes/order", { method: "PUT", body: { ids } })
// Put every class back in school order: KG → Class → JHS (others last)
export const autoSortClasses = ()        => request("/classes/order/auto", { method: "PUT" })
export const getTermStats   = ()       => request("/terms/stats")

export const setupTermFees = (termId, classFees) =>
  request(`/terms/${termId}/fees/setup`, { method: "POST", body: { classFees } })

export const getTermFees = (termId) => requestList(`/terms/${termId}/fees`)

// PAYMENTS (admin only) — every payment has its own receipt number
// p = { studentId, termId, amount, method, reference, note } → returns the receipt data
export const recordPayment  = (p)  => request("/payments", { method: "POST", body: p })
// Filter by term and/or student: getPayments({ termId: 2, studentId: 5 })
export const getPayments    = ({ termId, studentId } = {}) =>
  requestList(`/payments?${new URLSearchParams({ ...(termId && { termId }), ...(studentId && { studentId }) })}`)
// Undo a mistaken payment (kept in history, marked "Reversed")
export const reversePayment = (id, reason) =>
  request(`/payments/${id}/reverse`, { method: "POST", body: { reason } })

export const getTermAssessments = (termId) => requestList(`/terms/${termId}/assessments`)

export const saveAssessment = (termId, data) =>
  request(`/terms/${termId}/assessments`, { method: "POST", body: data })

// SCORE SPLITS — class % / exam % per subject + class + term (set by the teacher)
// → { default: { class_max, exam_max }, settings: [{ cls, subject_id, class_max, exam_max, ... }] }
export const getScoreSettings = (termId) => request(`/terms/${termId}/score-settings`)
// Changing it rescales scores already entered (the result says how many)
export const setScoreSplit = (termId, cls, subjectId, classMax) =>
  request(`/terms/${termId}/score-settings`, { method: "PUT", body: { cls, subjectId, classMax } })

export const getStudentAssessments = (termId, studentId) =>
  requestList(`/terms/${termId}/assessments/${studentId}`)

// ATTENDANCE — admins (any class) and teachers (their classes)
// The register for one class on one day: [{ student_id, fname, lname, status | null }, ...]
export const getAttendance  = (cls, date) =>
  requestList(`/attendance?${new URLSearchParams({ cls, date })}`)
// records = [{ studentId, status: "present" | "late" | "absent" }, ...]
export const saveAttendance = (cls, date, records) =>
  request("/attendance", { method: "POST", body: { cls, date, records } })
// Days present / late / absent per student for a term (optionally one class)
export const getAttendanceSummary = (termId, cls) =>
  requestList(`/attendance/summary?${new URLSearchParams({ termId, ...(cls && { cls }) })}`)

// USERS
export const getUsers       = ()         => requestList("/users")
export const updateUserRole = (id, role) => request(`/users/${id}/role`, { method: "PUT", body: { role } })
export const deleteUser     = (id)       => request(`/users/${id}`, { method: "DELETE" })
// Admin only: set a new password for a staff member who forgot theirs
export const resetUserPassword = (id, newPassword) =>
  request(`/users/${id}/password`, { method: "PUT", body: { newPassword } })

// Admin only: set what a teacher teaches.
// assignments = [{ cls: "Class 3", subject_id: 1 }, ...]  (replaces the old list)
export const updateAssignments = (id, assignments) =>
  request(`/users/${id}/assignments`, { method: "PUT", body: { assignments } })

// PROFILE
export const getProfile = () => request("/profile")

export const updateProfile = (name, email) =>
  request("/profile", { method: "PUT", body: { name, email } })

export const updatePassword = (currentPassword, newPassword) =>
  request("/profile/password", { method: "PUT", body: { currentPassword, newPassword } })
