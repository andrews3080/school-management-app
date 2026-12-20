import { useState, useEffect } from "react"
import { UserPlus, Trash2, ShieldCheck, UsersRound, GraduationCap, BookOpen, KeyRound } from "lucide-react"
import ResetPasswordModal from "../components/ResetPasswordModal"
import { getUsers, updateUserRole, deleteUser } from "../api/students"
import ConfirmModal from "../components/ConfirmModal"
import StatCard from "../components/StatCard"
import AssignmentsModal from "../components/AssignmentsModal"
import { assignmentsBySubject } from "../utils/constants"

// Badge colors for each role
const roleStyles = {
  admin:   "bg-blue-50 text-blue-700 ring-blue-600/20",
  teacher: "bg-teal-50 text-teal-700 ring-teal-600/20",
}

// Colored circle for each person's first letter
const avatarColors = [
  "bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700", "bg-pink-100 text-pink-700",
  "bg-orange-100 text-orange-700",
]
const avatarColor = (name) => avatarColors[(name?.charCodeAt(0) || 0) % avatarColors.length]

// ─────────────────────────────────────────────
// User Management (admins only)
//   onAddUser  – opens the "Create Account" pop-up in App.jsx
//   refreshKey – App.jsx changes this after a user is added, so we reload
// ─────────────────────────────────────────────
function Users({ user, showToast, onAddUser, refreshKey }) {
  const [users, setUsers]             = useState([])
  const [loading, setLoading]         = useState(true)
  const [confirmId, setConfirmId]     = useState(null)
  const [confirmName, setConfirmName] = useState("")
  const [assigning, setAssigning]     = useState(null)   // teacher whose subjects are being edited
  const [resetting, setResetting]     = useState(null)   // user whose password is being reset

  // Load (or reload) the list of users with what they teach
  const load = async () => {
    setUsers(await getUsers())
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [refreshKey])

  // Change someone's role
  const handleRoleChange = async (id, newRole) => {
    const updated = await updateUserRole(id, newRole)
    if (updated.error) {
      showToast(updated.error, "error")
      return
    }
    setUsers(users.map(u => u.id === id ? { ...u, role: updated.role } : u))
    showToast(`Role changed to ${newRole}`, "info")
  }

  // Delete after confirming
  const handleConfirmDelete = async () => {
    const res = await deleteUser(confirmId)
    if (res.error) {
      showToast(res.error, "error")
    } else {
      setUsers(users.filter(u => u.id !== confirmId))
      showToast(`${confirmName}'s account was deleted`, "info")
    }
    setConfirmId(null)
    setConfirmName("")
  }

  const adminCount   = users.filter(u => u.role === "admin").length
  const teacherCount = users.filter(u => u.role === "teacher").length

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">User Management</h1>
          <p className="text-sm text-slate-500 mt-1">Staff accounts and what they're allowed to do</p>
        </div>
        <button onClick={onAddUser} className="btn-primary self-start sm:self-auto">
          <UserPlus size={18} aria-hidden="true" /> Add user
        </button>
      </div>

      {/* ── Counts ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total accounts" value={users.length} icon={UsersRound} tone="blue" />
        <StatCard label="Admins"   value={adminCount}   sub="Can add, edit and delete"  icon={ShieldCheck}   tone="violet" />
        <StatCard label="Teachers" value={teacherCount} sub="Enter scores for their subjects" icon={GraduationCap} tone="teal" />
      </div>

      {/* ── Table ── */}
      <section className="card overflow-hidden">
        {loading ? (
          <p className="text-center text-slate-500 text-sm py-16">Loading users...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500 bg-slate-50/80">
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3 hidden md:table-cell">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Teaches</th>
                  <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(u => {
                  const isMe = u.id === user.id
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Name + avatar (email shows here on small screens) */}
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${avatarColor(u.name)}`}>
                            {u.name?.[0]?.toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 flex items-center gap-2">
                              {u.name}
                              {isMe && (
                                <span className="text-xs font-semibold text-brand-700 bg-brand-50 px-1.5 py-0.5 rounded-md">You</span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500 md:hidden truncate">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-slate-600 hidden md:table-cell">{u.email}</td>

                      {/* Role: dropdown for others, plain badge for yourself
                          (so you can't remove your own admin access by mistake) */}
                      <td className="px-5 py-3.5">
                        {isMe ? (
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ring-1 ring-inset capitalize ${roleStyles[u.role]}`}>
                            {u.role}
                          </span>
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            aria-label={`Role for ${u.name}`}
                            className="input-base py-1.5 w-32"
                          >
                            <option value="teacher">Teacher</option>
                            <option value="admin">Admin</option>
                          </select>
                        )}
                      </td>

                      {/* What they teach — teachers only (admins can do everything) */}
                      <td className="px-5 py-3.5 min-w-56">
                        {u.role !== "teacher" ? (
                          <span className="text-sm text-slate-500">All classes &amp; subjects</span>
                        ) : (
                          <div className="flex items-start gap-2">
                            <div className="flex-1 min-w-0">
                              {u.assignments.length === 0 ? (
                                <span className="text-sm font-medium text-amber-700">Nothing assigned yet</span>
                              ) : (
                                <ul className="space-y-1">
                                  {Object.entries(assignmentsBySubject(u.assignments)).map(([subject, cls]) => (
                                    <li key={subject} className="text-sm text-slate-700">
                                      <span className="font-semibold">{subject}</span>
                                      <span className="text-slate-500"> · {cls.join(", ")}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                            <button
                              onClick={() => setAssigning(u)}
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700 hover:bg-brand-50 px-2.5 py-1 rounded-lg whitespace-nowrap"
                            >
                              <BookOpen size={15} aria-hidden="true" /> Assign
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        {!isMe && (
                          <div className="flex items-center justify-end gap-1">
                            {/* Forgotten password → set a new one */}
                            <button
                              onClick={() => setResetting(u)}
                              aria-label={`Reset password for ${u.name}`}
                              title="Reset password"
                              className="p-2 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                            >
                              <KeyRound size={17} />
                            </button>
                            <button
                              onClick={() => { setConfirmId(u.id); setConfirmName(u.name) }}
                              aria-label={`Delete ${u.name}`}
                              title="Delete"
                              className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Assign subjects & classes to a teacher ── */}
      {assigning && (
        <AssignmentsModal
          teacher={assigning}
          onClose={() => setAssigning(null)}
          onSaved={() => { setAssigning(null); load() }}
          showToast={showToast}
        />
      )}

      {/* ── Reset a staff member's password ── */}
      {resetting && (
        <ResetPasswordModal user={resetting} onClose={() => setResetting(null)} showToast={showToast} />
      )}

      {/* ── Confirm delete ── */}
      {confirmId && (
        <ConfirmModal
          message={`${confirmName}'s account will be permanently deleted.`}
          confirmText={`delete ${confirmName}`}
          onConfirm={handleConfirmDelete}
          onCancel={() => { setConfirmId(null); setConfirmName("") }}
        />
      )}
    </div>
  )
}

export default Users
