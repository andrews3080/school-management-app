const navItems = [
  { id: "dashboard", label: "Dashboard",  icon: "⊞" },
  { id: "students",  label: "Student List", icon: "•" },
  { id: "classes",   label: "All Classes",  icon: "•" },
  { id: "terms",     label: "Fees Collection", icon: "•" },
]

function Sidebar({ activePage, onNavigate, user, onLogout, onRegister }) {
  return (
    <aside className="w-52 h-screen bg-white border-r border-gray-100 flex flex-col flex-shrink-0">

      {/* Brand */}
      <div className="px-5 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-blue-500 rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">E</span>
          </div>
          <p className="text-sm font-bold text-gray-800">EduTrack</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-5 py-4 space-y-1">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left rounded-lg transition-all
              ${activePage === item.id
                ? "bg-blue-50 text-blue-600 font-medium"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
              }`}
          >
            <span className={`text-xs ${activePage === item.id ? "text-blue-500" : "text-gray-400"}`}>
              {item.icon}
            </span>
            {item.label}
          </button>
        ))}

        {/* Admin only */}
        {user?.role === "admin" && (
          <button
            onClick={onRegister}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left rounded-lg text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-all"
          >
            <span className="text-xs text-gray-400">+</span>
            Add User
          </button>
        )}

        {/* Users — admin only */}
          {user?.role === "admin" && (
            <button
              onClick={() => onNavigate("users")}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-left rounded-lg transition-all
                ${activePage === "users"
                  ? "bg-blue-50 text-blue-600 font-medium"
                  : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
                }`}
            >
              <span className={`text-xs ${activePage === "users" ? "text-blue-500" : "text-gray-400"}`}>•</span>
              User Management
            </button>
          )}
      </nav>

      {/* User info + logout */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-semibold">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-gray-700 truncate">{user?.name}</p>
            <p className="text-[11px] text-gray-400 capitalize">{user?.role}</p>
          </div>
        </div>
        <button
          onClick={() => onNavigate("profile")}
          className={`w-full flex items-center gap-2 px-1 py-2 text-xs transition-colors
            ${activePage === "profile" ? "text-blue-500" : "text-gray-400 hover:text-gray-600"}`}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
          My Profile
        </button>

        <button
          onClick={onLogout}
          className="flex items-center gap-2 text-xs text-gray-400 hover:text-red-400 transition-colors"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
          </svg>
          Sign out
        </button>
      </div>

    </aside>
  )
}

export default Sidebar