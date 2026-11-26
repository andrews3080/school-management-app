import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import Dashboard from "./pages/Dashboard"
import Students from "./pages/Students"
import Classes from "./pages/Classes"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Toast from "./components/Toast"
import Terms from "./pages/Terms"
import { getStudents } from "./api/students"
import Users from "./pages/Users"
import Profile from "./pages/Profile"

function App() {
  const [activePage, setActivePage]     = useState("dashboard")
  const [students, setStudents]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [toast, setToast]               = useState(null)
  const [showRegister, setShowRegister] = useState(false)
  const [user, setUser]  = useState(() => {
  const saved = localStorage.getItem("user")
    return saved ? JSON.parse(saved) : null
  })

  // Load students when user logs in
  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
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
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    setUser(null)
    setStudents([])
  }

  // Show login page if not logged in
  if (!user) return <Login onLogin={handleLogin} />

  // Show loading screen while fetching students
  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-gray-50">
      <p className="text-gray-400 text-sm">Loading EduTrack...</p>
    </div>
  )

  const renderPage = () => {
    if (activePage === "dashboard") return <Dashboard students={students} />
    if (activePage === "students")  return <Students students={students} setStudents={setStudents} showToast={showToast} user={user} />
    if (activePage === "classes")   return <Classes />
    if (activePage === "terms")     return <Terms user={user} showToast={showToast} />
    if (activePage === "users") return <Users user={user} showToast={showToast} />
    if (activePage === "profile") return <Profile user={user} setUser={setUser} showToast={showToast} />
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        user={user}
        onLogout={handleLogout}
        onRegister={() => setShowRegister(true)}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="h-14 bg-white border-b border-gray-100 flex items-center justify-end px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-400 hidden md:block">
              Dashboard • School • Overview
            </span>
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-semibold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </main>
      </div>

      {/* Toast notifications */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      {/* Register modal — admin only */}
      {showRegister && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-[420px]">
            <Register onBack={() => setShowRegister(false)} />
          </div>
        </div>
      )}
    </div>
  )
}

export default App