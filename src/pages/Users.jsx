import { useState, useEffect } from "react"
import { getUsers, updateUserRole, deleteUser } from "../api/students"
import ConfirmModal from "../components/ConfirmModal"

function Users({ user, showToast }) {
  const [users, setUsers]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [confirmId, setConfirmId]   = useState(null)
  const [confirmName, setConfirmName] = useState("")

  useEffect(() => {
    const load = async () => {
      const data = await getUsers()
      setUsers(data)
      setLoading(false)
    }
    load()
  }, [])

  // Change user role
  const handleRoleChange = async (id, newRole) => {
    const updated = await updateUserRole(id, newRole)
    if (updated.error) {
      showToast(updated.error, "error")
      return
    }
    setUsers(users.map(u => u.id === id ? { ...u, role: updated.role } : u))
    showToast(`Role updated to ${newRole} successfully`, "info")
  }

  // Open confirm modal
  const handleDeleteClick = (id, name) => {
    setConfirmId(id)
    setConfirmName(name)
  }

  // Actually delete
  const handleConfirmDelete = async () => {
    const res = await deleteUser(confirmId)
    if (res.error) {
      showToast(res.error, "error")
      setConfirmId(null)
      setConfirmName("")
      return
    }
    setUsers(users.filter(u => u.id !== confirmId))
    showToast(`${confirmName} deleted successfully`, "error")
    setConfirmId(null)
    setConfirmName("")
  }

  const roleStyles = {
    admin:   "bg-blue-50 text-blue-700",
    teacher: "bg-green-50 text-green-700",
  }

  const avatarColors = [
    "bg-blue-100 text-blue-700", "bg-purple-100 text-purple-700",
    "bg-teal-100 text-teal-700",  "bg-pink-100 text-pink-700",
    "bg-orange-100 text-orange-700"
  ]
  const getAvatarColor = (name) => avatarColors[name?.charCodeAt(0) % avatarColors.length]

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <p className="text-gray-400 text-sm">Loading users...</p>
    </div>
  )

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">User Management</h1>
          <p className="text-sm text-gray-400 mt-0.5">Manage staff accounts and roles</p>
        </div>
        <span className="text-xs bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full font-medium">
          {users.length} accounts
        </span>
      </div>

      {/* Users table */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-gray-400 border-b border-gray-100">
              <th className="pb-3 font-medium">User</th>
              <th className="pb-3 font-medium">Email</th>
              <th className="pb-3 font-medium">Role</th>
              <th className="pb-3 font-medium">Change role</th>
              <th className="pb-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                {/* Name + avatar */}
                <td className="py-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold ${getAvatarColor(u.name)}`}>
                      {u.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{u.name}</p>
                      {u.id === user.id && (
                        <p className="text-[11px] text-blue-500">You</p>
                      )}
                    </div>
                  </div>
                </td>

                {/* Email */}
                <td className="py-3 text-gray-500">{u.email}</td>

                {/* Role badge */}
                <td className="py-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium capitalize ${roleStyles[u.role]}`}>
                    {u.role}
                  </span>
                </td>

                {/* Role change dropdown */}
                <td className="py-3">
                  {u.id !== user.id ? (
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="border border-gray-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-300"
                    >
                      <option value="teacher">Teacher</option>
                      <option value="admin">Admin</option>
                    </select>
                  ) : (
                    <span className="text-xs text-gray-400">—</span>
                  )}
                </td>

                {/* Delete button */}
                <td className="py-3 text-right">
                  {u.id !== user.id ? (
                    <button
                      onClick={() => handleDeleteClick(u.id, u.name)}
                      className="text-xs text-red-400 hover:text-red-600 transition-colors"
                    >
                      Delete
                    </button>
                  ) : (
                    <span className="text-xs text-gray-300">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Confirm delete modal */}
      {confirmId && (
        <ConfirmModal
          message={`${confirmName}'s account will be permanently deleted.`}
          onConfirm={handleConfirmDelete}
          onCancel={() => { setConfirmId(null); setConfirmName("") }}
        />
      )}
    </div>
  )
}

export default Users