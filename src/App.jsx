import { useState } from "react"
import Sidebar from "./components/Sidebar"
import Dashboard from "./pages/Dashboard"
import Students from "./pages/Students"
import Fees from "./pages/Fees"
import Classes from "./pages/Classes"
import { students as initialStudents } from "./data/mockData"
function App(){
  const [activePage, setActivePage] = useState("dashboard")
  const [students, setStudents] = useState(initialStudents)
 

  const renderPage = () => {
    if(activePage === "dashboard") return <Dashboard students = {students}/>
    if (activePage === "students")  return <Students students = {students} setStudents = {setStudents}/>
    if (activePage === "fees")      return <Fees students = {students} setStudents = {setStudents} />
    if (activePage === "classes")   return <Classes students = {students} />
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar activePage={activePage} onNavigate={setActivePage} />
      <main className="flex-1 overflow-y-auto p-6">
        {renderPage()}
      </main>
    </div>
  )
  }




export default App