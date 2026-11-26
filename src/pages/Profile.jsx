import { useState } from "react"
import { updateProfile, updatePassword } from "../api/students"
import Field from "../components/Field"

function Profile({ user, setUser, showToast }) {
  const [profileForm, setProfileForm] = useState({
    name:  user?.name  || "",
    email: user?.email || "",
  })
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword:     "",
    confirmPassword: "",
  })
  const [profileLoading, setProfileLoading] = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [profileError, setProfileError]   = useState("")
  const [passwordError, setPasswordError] = useState("")

  const handleProfileChange = (e) => {
    setProfileForm({ ...profileForm, [e.target.name]: e.target.value })
    setProfileError("")
  }

  const handlePasswordChange = (e) => {
    setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value })
    setPasswordError("")
  }

  // Update profile
  const handleUpdateProfile = async () => {
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      setProfileError("Name and email are required")
      return
    }
    setProfileLoading(true)
    const data = await updateProfile(profileForm.name, profileForm.email)
    setProfileLoading(false)

    if (data.error) {
      setProfileError(data.error)
      return
    }

    // Update user in localStorage and state
    const updatedUser = { ...user, name: data.name, email: data.email }
    localStorage.setItem("user", JSON.stringify(updatedUser))
    setUser(updatedUser)
    showToast("Profile updated successfully")
  }

  // Update password
  const handleUpdatePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordError("Please fill in all fields")
      return
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("New passwords do not match")
      return
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters")
      return
    }

    setPasswordLoading(true)
    const data = await updatePassword(passwordForm.currentPassword, passwordForm.newPassword)
    setPasswordLoading(false)

    if (data.error) {
      setPasswordError(data.error)
      return
    }

    showToast("Password updated successfully")
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" })
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-800">My Profile</h1>
        <p className="text-sm text-gray-400 mt-0.5">Manage your account details</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

        {/* Profile info card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
            <div className="w-16 h-16 rounded-full bg-blue-500 flex items-center justify-center text-white text-2xl font-bold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className="font-semibold text-gray-800">{user?.name}</p>
              <p className="text-sm text-gray-400">{user?.email}</p>
              <span className="text-xs bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-medium capitalize mt-1 inline-block">
                {user?.role}
              </span>
            </div>
          </div>

          <h2 className="text-sm font-semibold text-gray-700 mb-4">Update profile</h2>

          {profileError && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl mb-4">
              {profileError}
            </div>
          )}

          <Field label="Full name">
            <input
              name="name"
              value={profileForm.name}
              onChange={handleProfileChange}
              className="input-base"
              placeholder="Your name"
            />
          </Field>

          <Field label="Email address">
            <input
              name="email"
              type="email"
              value={profileForm.email}
              onChange={handleProfileChange}
              className="input-base"
              placeholder="your@email.com"
            />
          </Field>

          <button
            onClick={handleUpdateProfile}
            disabled={profileLoading}
            className="btn-primary w-full mt-2"
          >
            {profileLoading ? "Saving..." : "Save changes"}
          </button>
        </div>

        {/* Change password card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Change password</h2>

          {passwordError && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl mb-4">
              {passwordError}
            </div>
          )}

          <Field label="Current password">
            <input
              name="currentPassword"
              type="password"
              value={passwordForm.currentPassword}
              onChange={handlePasswordChange}
              className="input-base"
              placeholder="••••••••"
            />
          </Field>

          <Field label="New password">
            <input
              name="newPassword"
              type="password"
              value={passwordForm.newPassword}
              onChange={handlePasswordChange}
              className="input-base"
              placeholder="••••••••"
            />
          </Field>

          <Field label="Confirm new password">
            <input
              name="confirmPassword"
              type="password"
              value={passwordForm.confirmPassword}
              onChange={handlePasswordChange}
              className="input-base"
              placeholder="••••••••"
            />
          </Field>

          <button
            onClick={handleUpdatePassword}
            disabled={passwordLoading}
            className="btn-primary w-full mt-2"
          >
            {passwordLoading ? "Updating..." : "Update password"}
          </button>
        </div>

      </div>
    </div>
  )
}

export default Profile