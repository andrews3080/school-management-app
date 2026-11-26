const BASE_URL = "http://localhost:3000/api"

// Get token from localStorage
const getToken = () => localStorage.getItem("token")

// AUTH
export const loginUser = async (email, password) => {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify({ email, password })
  })
  return res.json()
}

// GET all students
export const getStudents = async () => {
  const res = await fetch(`${BASE_URL}/students`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

// POST add new student
export const addStudent = async (student) => {
  const res = await fetch(`${BASE_URL}/students`, {
    method:  "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify(student)
  })
  return res.json()
}

// PUT update student
export const updateStudent = async (id, student) => {
  const res = await fetch(`${BASE_URL}/students/${id}`, {
    method:  "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify(student)
  })
  return res.json()
}

// PATCH record fee payment
export const recordPayment = async (id, amount) => {
  const res = await fetch(`${BASE_URL}/students/${id}/fees`, {
    method:  "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ amount })
  })
  return res.json()
}

// DELETE student
export const deleteStudent = async (id) => {
  const res = await fetch(`${BASE_URL}/students/${id}`, {
    method:  "DELETE",
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

// TERMS
export const getYears = async () => {
  const res = await fetch(`${BASE_URL}/terms/years`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const getTerms = async (yearId) => {
  const res = await fetch(`${BASE_URL}/terms/years/${yearId}/terms`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const getCurrentTerm = async () => {
  const res = await fetch(`${BASE_URL}/terms/current`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

// GET chart data for dashboard bar chart
export const getChartData = async () => {
  const res = await fetch(`${BASE_URL}/terms/chart-data`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const getSubjects = async () => {
  const res = await fetch(`${BASE_URL}/terms/subjects`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const setupTermFees = async (termId, classFees) => {
  const res = await fetch(`${BASE_URL}/terms/${termId}/fees/setup`, {
    method:  "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ classFees })
  })
  return res.json()
}

export const getTermFees = async (termId) => {
  const res = await fetch(`${BASE_URL}/terms/${termId}/fees`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const getClassSummary = async () => {
  const res = await fetch(`${BASE_URL}/terms/class-summary`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const recordTermPayment = async (termId, studentId, amount) => {
  const res = await fetch(`${BASE_URL}/terms/${termId}/fees/${studentId}`, {
    method:  "PATCH",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ amount })
  })
  return res.json()
}

export const getTermAssessments = async (termId) => {
  const res = await fetch(`${BASE_URL}/terms/${termId}/assessments`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const saveAssessment = async (termId, data) => {
  const res = await fetch(`${BASE_URL}/terms/${termId}/assessments`, {
    method:  "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify(data)
  })
  return res.json()
}

export const getStudentAssessments = async (termId, studentId) => {
  const res = await fetch(`${BASE_URL}/terms/${termId}/assessments/${studentId}`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const getTermStats = async () => {
  const res = await fetch(`${BASE_URL}/terms/stats`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

// USERS
export const getUsers = async () => {
  const res = await fetch(`${BASE_URL}/users`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const updateUserRole = async (id, role) => {
  const res = await fetch(`${BASE_URL}/users/${id}/role`, {
    method:  "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ role })
  })
  return res.json()
}

export const deleteUser = async (id) => {
  const res = await fetch(`${BASE_URL}/users/${id}`, {
    method:  "DELETE",
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

// PROFILE
export const getProfile = async () => {
  const res = await fetch(`${BASE_URL}/profile`, {
    headers: { "Authorization": `Bearer ${getToken()}` }
  })
  return res.json()
}

export const updateProfile = async (name, email) => {
  const res = await fetch(`${BASE_URL}/profile`, {
    method:  "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ name, email })
  })
  return res.json()
}

export const updatePassword = async (currentPassword, newPassword) => {
  const res = await fetch(`${BASE_URL}/profile/password`, {
    method:  "PUT",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${getToken()}`
    },
    body: JSON.stringify({ currentPassword, newPassword })
  })
  return res.json()
}


