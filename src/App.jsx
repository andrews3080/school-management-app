import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import Dashboard from "./pages/Dashboard"
import Students from "./pages/Students"
import Classes from "./pages/Classes"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Toast from "./components/Toast"
import { getStudents } from "./api/students"
import Terms from "./pages/Terms"

function App() {
  const [activePage, setActivePage] = useState("dashboard")
  const [students, setStudents]     = useState([])
  const [loading, setLoading]       = useState(true)
  const [toast, setToast]           = useState(null)
  const [page, setPage]             = useState("login") // login, register, app
  const [user, setUser]             = useState(() => {
  const saved = localStorage.getItem("user")
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    setPage("app")
    const fetchStudents = async () => {
      try {
        const data = await getStudents()
        setStudents(data)
      } catch (error) {
        showToast("Failed to load students", "error")
      } finally {
        setLoading(false)
      }
    }
    fetchStudents()
  }, [user])

  const showToast = (message, type = "success") => {
    setToast({ message, type })
  }

  const hideToast = () => setToast(null)

  const handleLogin = (userData) => {
    setUser(userData)
    setPage("app")
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    setUser(null)
    setStudents([])
    setPage("login")
  }

  // Show login or register page
  if (page === "login")    return <Login onLogin={handleLogin} onRegister={() => setPage("register")} />
  if (page === "register") return <Register onBack={() => setPage("login")} />

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-gray-100">
      <p className="text-gray-400 text-sm">Loading EduTrack...</p>
    </div>
  )

 const renderPage = () => {
  if (activePage === "dashboard") return <Dashboard students={students} />
  if (activePage === "students")  return <Students students={students} setStudents={setStudents} showToast={showToast} user={user} />
  if (activePage === "classes")   return <Classes />
  if (activePage === "terms") return <Terms user={user} showToast={showToast} />
}

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar activePage={activePage} onNavigate={setActivePage} user={user} onLogout={handleLogout} onRegister={() => setPage("register")} />
      <main className="flex-1 overflow-y-auto p-6">
        {renderPage()}
      </main>
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  )
}

export default App