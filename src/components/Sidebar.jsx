const navItems = [
  { id: "dashboard", label: "Dashboard", icon: "▦" },
  { id: "students",  label: "Students",  icon: "◎" },
  { id: "classes",   label: "Classes",   icon: "▣" },
  { id: "terms",     label: "Terms",     icon: "◉" },
]

function Sidebar({ activePage, onNavigate, user, onLogout, onRegister }) {
  return (
    <aside className="w-60 h-screen bg-gray-900 flex flex-col py-6 flex-shrink-0">

      {/* Brand */}
      <div className="px-6 pb-6 mb-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-bold">E</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-white">EduTrack</p>
            <p className="text-[11px] text-gray-500">School Management</p>
          </div>
        </div>
      </div>

      {/* Nav links */}
      <nav className="flex-1 px-3 space-y-0.5">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-left rounded-xl transition-all
              ${activePage === item.id
                ? "bg-blue-500 text-white font-medium shadow-sm"
                : "text-gray-400 hover:bg-gray-800 hover:text-gray-200"
              }`}
          >
            <span className="text-base opacity-90">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>

      {/* Admin only — create account */}
      {user?.role === "admin" && (
        <div className="px-3 mb-2">
          <button
            onClick={onRegister}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm text-left rounded-xl text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition-all"
          >
            <span className="text-base opacity-90">+</span>
            Create account
          </button>
        </div>
      )}

      {/* User info + logout */}
      <div className="px-3 pt-4 mx-3 border-t border-gray-800">
        <div className="flex items-center gap-2.5 px-1 py-2">
          <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-semibold text-gray-300 flex-shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-200 truncate">{user?.name}</p>
            <p className="text-[11px] text-gray-500 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-1 py-2 text-xs text-gray-500 hover:text-red-400 transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          Sign out
        </button>
      </div>

    </aside>
  )
}

export default Sidebar