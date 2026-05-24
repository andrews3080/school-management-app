import { useState, useEffect } from "react"
import Sidebar from "./components/Sidebar"
import Dashboard from "./pages/Dashboard"
import Students from "./pages/Students"
import Fees from "./pages/Fees"
import Classes from "./pages/Classes"
import Toast from "./components/Toast"
import { students as initialStudents } from "./data/mockData"

function App() {
  const [activePage, setActivePage] = useState("dashboard")
  const [toast, setToast]           = useState(null)

  const [students, setStudents] = useState(() => {
    const saved = localStorage.getItem("students")
    return saved ? JSON.parse(saved) : initialStudents
  })

  useEffect(() => {
    localStorage.setItem("students", JSON.stringify(students))
  }, [students])

  const showToast = (message, type = "success") => {
    setToast({ message, type })
  }

  const hideToast = () => setToast(null)

  const renderPage = () => {
    if (activePage === "dashboard") return <Dashboard students={students} />
    if (activePage === "students")  return <Students students={students} setStudents={setStudents} showToast={showToast} />
    if (activePage === "fees")      return <Fees students={students} setStudents={setStudents} showToast={showToast} />
    if (activePage === "classes")   return <Classes students={students} />
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="flex-1 overflow-y-auto p-6">
        {renderPage()}
      </main>
      {toast && <Toast message={toast.message} type={toast.type} onClose={hideToast} />}
    </div>
  )
}

export default App