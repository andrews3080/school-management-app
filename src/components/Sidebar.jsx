const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "students",  label: "Students",  icon: "◎" },
  { id: "fees",      label: "Fees",      icon: "◈" },
  { id: "classes",   label: "Classes",   icon: "▣" },
]

function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="w-52 h-screen bg-white border-r border-gray-200 flex flex-col py-5 flex-shrink-0">
      
      {/* Brand */}
      <div className="px-5 pb-5 border-b border-gray-200 mb-3">
        <p className="text-sm font-semibold text-gray-800">EduTrack</p>
        <p className="text-xs text-gray-400 mt-0.5">School Management</p>
      </div>

      {/* Nav links */}
      {navItems.map(item => (
        <button
          key={item.id}
          onClick={() => onNavigate(item.id)}
          className={`flex items-center gap-3 px-5 py-2.5 text-sm text-left transition-all border-l-2
            ${activePage === item.id
              ? "bg-gray-100 text-gray-900 font-medium border-blue-500"
              : "text-gray-500 border-transparent hover:bg-gray-50 hover:text-gray-800"
            }`}
        >
          <span>{item.icon}</span>
          {item.label}
        </button>
      ))}

    </aside>
  )
}

export default Sidebar