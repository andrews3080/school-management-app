import {
  LayoutDashboard, Users, School, Wallet, ClipboardList, BookOpen, CalendarCheck,
  UserCog, UserPlus, CircleUser, LogOut, GraduationCap, X,
} from "lucide-react"
import { APP_NAME, APP_TAGLINE } from "../utils/constants"

// Main menu for admins
const adminNav = [
  { id: "dashboard", label: "Dashboard",    icon: LayoutDashboard },
  { id: "students",  label: "Students",     icon: Users },
  { id: "classes",   label: "Classes",      icon: School },
  { id: "terms",     label: "Fees & Terms", icon: Wallet },
  { id: "attendance", label: "Attendance",  icon: CalendarCheck },
]

// Main menu for teachers — no fee pages
const teacherNav = [
  { id: "dashboard", label: "Dashboard",   icon: LayoutDashboard },
  { id: "students",  label: "My Students", icon: Users },
  { id: "terms",     label: "Assessments", icon: ClipboardList },
  { id: "attendance", label: "Attendance", icon: CalendarCheck },
]

// ─────────────────────────────────────────────
// One menu button. "active" = the page you are on right now.
// ─────────────────────────────────────────────
function NavButton({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-150
        ${active
          ? "bg-sidebar-active text-white shadow-inner"
          : "text-slate-400 hover:bg-sidebar-hover hover:text-white"
        }`}
    >
      <Icon
        size={18}
        aria-hidden="true"
        className={active ? "text-blue-300" : "text-slate-500 group-hover:text-slate-300"}
      />
      {label}
    </button>
  )
}

// Small grey heading above a group of menu items
function SectionLabel({ children }) {
  return (
    <p className="px-3 pt-5 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
      {children}
    </p>
  )
}

// ─────────────────────────────────────────────
// Sidebar
//  - On big screens it is always visible on the left.
//  - On phones it is hidden and slides in when "open" is true
//    (the ☰ button in App.jsx's top bar sets "open").
// ─────────────────────────────────────────────
function Sidebar({ activePage, onNavigate, user, onLogout, onRegister, open, onClose }) {
  // Go to a page, and close the phone menu at the same time
  const go = (page) => {
    onNavigate(page)
    onClose?.()
  }

  const isAdmin = user?.role === "admin"

  return (
    <>
      {/* Dark see-through background behind the menu on phones (tap to close) */}
      {open && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 h-screen bg-sidebar flex flex-col flex-shrink-0
          transition-transform duration-200 ease-out
          ${open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        {/* Brand / logo */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-linear-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/40">
              <GraduationCap size={20} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-base font-semibold text-white leading-tight">{APP_NAME}</p>
              <p className="text-xs text-slate-500 leading-tight">{APP_TAGLINE}</p>
            </div>
          </div>

          {/* Close (X) button — phones only */}
          <button
            onClick={onClose}
            aria-label="Close menu"
            className="lg:hidden p-2 -mr-2 rounded-lg text-slate-400 hover:text-white hover:bg-sidebar-hover"
          >
            <X size={18} />
          </button>
        </div>

        {/* Menu */}
        {/* no-scrollbar: still scrolls on short screens, but the bar is hidden */}
        <nav className="flex-1 overflow-y-auto no-scrollbar px-3 py-2" aria-label="Main menu">
          <SectionLabel>Menu</SectionLabel>
          <div className="space-y-1">
            {(isAdmin ? adminNav : teacherNav).map(item => (
              <NavButton
                key={item.id}
                icon={item.icon}
                label={item.label}
                active={activePage === item.id}
                onClick={() => go(item.id)}
              />
            ))}
          </div>

          {/* Admin-only section */}
          {isAdmin && (
            <>
              <SectionLabel>Administration</SectionLabel>
              <div className="space-y-1">
                <NavButton
                  icon={UserCog}
                  label="User Management"
                  active={activePage === "users"}
                  onClick={() => go("users")}
                />
                <NavButton
                  icon={BookOpen}
                  label="Subjects"
                  active={activePage === "subjects"}
                  onClick={() => go("subjects")}
                />
                <NavButton
                  icon={UserPlus}
                  label="Add User"
                  active={false}
                  onClick={() => { onRegister(); onClose?.() }}
                />
              </div>
            </>
          )}
        </nav>

        {/* Logged-in user + profile + sign out */}
        <div className="p-3 border-t border-white/5">
          <div className="flex items-center gap-3 px-2 py-2 mb-1">
            <div className="w-9 h-9 rounded-full bg-linear-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
            </div>
          </div>

          <NavButton
            icon={CircleUser}
            label="My Profile"
            active={activePage === "profile"}
            onClick={() => go("profile")}
          />
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors duration-150"
          >
            <LogOut size={18} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
