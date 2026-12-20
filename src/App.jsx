import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import Dashboard from "./pages/Dashboard"
import Students from "./pages/Students"
import Classes from "./pages/Classes"
import Login from "./pages/Login"
import Register from "./pages/Register"
import Toast from "./components/Toast"
import Terms from "./pages/Terms"
import { getStudents, getCurrentTerm, getProfile } from "./api/students"
import TeacherDashboard from "./pages/TeacherDashboard"
import Users from "./pages/Users"
import Profile from "./pages/Profile"
import Subjects from "./pages/Subjects"
import Attendance from "./pages/Attendance"
import NotificationBell from "./components/NotificationBell"
import { Menu, CalendarDays } from "lucide-react"
import { APP_NAME } from "./utils/constants"

// Name shown in the top bar for each page
const pageTitles = {
  dashboard: "Dashboard",
  students:  "Students",
  classes:   "Classes",
  terms:     "Fees & Terms",
  users:     "User Management",
  subjects:  "Subjects",
  attendance: "Attendance",
  profile:   "My Profile",
}

function App() {
  const [activePage, setActivePage]     = useState("dashboard")
  const [students, setStudents]         = useState([])
  const [loading, setLoading]           = useState(true)
  const [toast, setToast]               = useState(null)
  const [showRegister, setShowRegister] = useState(false)
  const [menuOpen, setMenuOpen]         = useState(false)   // phone menu open?
  const [usersVersion, setUsersVersion] = useState(0)       // goes up after a user is added
  const [termsFilter, setTermsFilter]   = useState("")      // fee filter to open Fees & Terms with
  const [termsKey, setTermsKey]         = useState(0)       // changing it reopens Fees & Terms fresh
  const [currentTerm, setCurrentTerm]   = useState(null)    // e.g. { name: "Term 1", year: "2026/2027" }
  const [user, setUser]  = useState(() => {
  const saved = localStorage.getItem("user")
    return saved ? JSON.parse(saved) : null
  })

  // When someone logs in (or the page reloads while logged in):
  //  • load students (the server only sends a teacher their own classes)
  //  • load the current term
  //  • load the latest profile, including what a teacher teaches
  //    (the admin may have changed it since they last logged in)
  // Runs again only when a DIFFERENT user logs in (user?.id changes).
  useEffect(() => {
    if (!user) {
      setLoading(false)
      return
    }
    const load = async () => {
      const [studentList, profile] = await Promise.all([getStudents(), getProfile()])
      setStudents(studentList)
      if (!profile.error) {
        setUser(u => {
          const fresh = { ...u, ...profile }
          localStorage.setItem("user", JSON.stringify(fresh))
          return fresh
        })
      }
      setLoading(false)
    }
    load()
    refreshCurrentTerm()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id])

  // Load the current term (top bar chip, Dashboard, Students use it).
  // Also called by the Fees & Terms page after the current term is switched.
  function refreshCurrentTerm() {
    getCurrentTerm().then(term => setCurrentTerm(term.id ? term : null))
  }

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
    setShowRegister(false)
  }

  // Listen for signals sent by src/api/students.js:
  //  "auth:expired" → the token ran out, so log out and say why
  //  "api:error"    → the server couldn't be reached, so show a red toast
  useEffect(() => {
    const onExpired = () => {
      handleLogout()
      showToast("Your session has expired. Please log in again.", "error")
    }
    const onApiError = (e) => showToast(e.detail, "error")

    window.addEventListener("auth:expired", onExpired)
    window.addEventListener("api:error", onApiError)

    // Clean up the listeners if App is ever removed from the screen
    return () => {
      window.removeEventListener("auth:expired", onExpired)
      window.removeEventListener("api:error", onApiError)
    }
  }, [])

  // Show login page if not logged in (with toasts, so the
  // "session expired" message is visible on the login screen too)
  if (!user) return (
    <>
      <Login onLogin={handleLogin} />
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </>
  )

  // Show loading screen while fetching students
  if (loading) return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 bg-slate-50">
      <div className="w-10 h-10 rounded-full border-4 border-brand-100 border-t-brand-600 animate-spin" />
      <p className="text-slate-500 text-sm">Loading {APP_NAME}...</p>
    </div>
  )

  const isAdmin = user.role === "admin"

  // Normal navigation (sidebar, dashboard links): open pages without any
  // filter left over from the notification bell
  const navigate = (page) => {
    setTermsFilter("")
    setActivePage(page)
  }

  // Teachers see different names for some pages
  const titles = isAdmin
    ? pageTitles
    : { ...pageTitles, students: "My Students", terms: "Assessments" }

  const renderPage = () => {
    // Admin-only pages: send teachers back to their dashboard
    const page = !isAdmin && ["classes", "users", "subjects"].includes(activePage) ? "dashboard" : activePage

    if (page === "dashboard") {
      return isAdmin
        ? <Dashboard students={students} user={user} currentTerm={currentTerm} onNavigate={navigate} />
        : <TeacherDashboard students={students} user={user} currentTerm={currentTerm} onNavigate={navigate} />
    }
    if (page === "students") return <Students students={students} setStudents={setStudents} showToast={showToast} user={user} currentTerm={currentTerm} />
    if (page === "classes")  return <Classes showToast={showToast} onClassesChanged={() => getStudents().then(setStudents)} />
    if (page === "terms")    return <Terms key={termsKey} user={user} students={students} showToast={showToast} onTermChanged={refreshCurrentTerm} initialStatus={termsFilter} />
    if (page === "users")    return <Users user={user} showToast={showToast} onAddUser={() => setShowRegister(true)} refreshKey={usersVersion} />
    if (page === "subjects") return <Subjects showToast={showToast} />
    if (page === "attendance") return <Attendance user={user} currentTerm={currentTerm} showToast={showToast} />
    if (page === "profile")  return <Profile user={user} setUser={setUser} showToast={showToast} />
  }

  // Today's date, e.g. "Friday, 27 November 2026"
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  })

  return (
    <div className="flex h-screen bg-slate-50">
      <Sidebar
        activePage={activePage}
        onNavigate={navigate}
        user={user}
        onLogout={handleLogout}
        onRegister={() => setShowRegister(true)}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* ── Top bar ──
            relative z-30: backdrop-blur makes the header its own layer, so the
            notifications dropdown inside it can only be as high as the header.
            This lifts the whole header (and its dropdown) above the page content. */}
        <header className="relative z-30 h-16 bg-white/80 backdrop-blur border-b border-slate-200/70 flex items-center gap-3 px-4 sm:px-6 flex-shrink-0">
          {/* ☰ menu button — phones/tablets only */}
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Menu size={20} />
          </button>

          {/* Current page name — phones/tablets only (big screens already show
              the page's own large title, so it would appear twice) */}
          <p className="lg:hidden font-display font-semibold text-slate-800 truncate">
            {titles[activePage]}
          </p>

          <div className="ml-auto flex items-center gap-3">
            {/* Fee notifications bell — admins only */}
            {isAdmin && (
              <NotificationBell
                currentTerm={currentTerm}
                students={students}
                onViewAll={() => {
                  setTermsFilter("owing")
                  setTermsKey(k => k + 1)   // reopen Fees & Terms fresh, with the filter
                  setActivePage("terms")
                }}
              />
            )}

            {/* Current term chip, e.g. "Term 1 · 2026/2027" */}
            {currentTerm && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-100 px-2.5 py-1 rounded-full">
                <CalendarDays size={14} aria-hidden="true" />
                {currentTerm.name} · {currentTerm.year}
              </span>
            )}

            {/* Today's date — wide screens only */}
            <span className="hidden md:block text-sm text-slate-500">{today}</span>

            {/* Avatar — click to open your profile */}
            <button
              onClick={() => setActivePage("profile")}
              aria-label="My profile"
              className="w-9 h-9 rounded-full bg-linear-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-sm font-semibold ring-2 ring-white shadow-sm hover:ring-brand-100 transition"
            >
              {user?.name?.[0]?.toUpperCase()}
            </button>
          </div>
        </header>

        {/* ── Page content ── */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {renderPage()}
          </div>
        </main>
      </div>

      {/* Toast notifications */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}

      {/* Register modal — admin only */}
      {showRegister && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[440px] max-h-[90vh] overflow-y-auto animate-in">
            {/* When the pop-up closes, bump usersVersion so the Users page reloads */}
            <Register onBack={() => { setShowRegister(false); setUsersVersion(v => v + 1) }} />
          </div>
        </div>
      )}
    </div>
  )
}

export default App