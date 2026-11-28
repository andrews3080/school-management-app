import { useState } from "react"
import { UserRound, KeyRound, Mail, ShieldCheck, Eye, EyeOff, CircleAlert } from "lucide-react"
import { updateProfile, updatePassword } from "../api/students"
import Field from "../components/Field"
import { assignmentsBySubject } from "../utils/constants"

// Password box with a show/hide (eye) button
function PasswordInput({ name, value, onChange, show, onToggle }) {
  return (
    <div className="relative">
      <input
        name={name}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        className="input-base pr-11"
        placeholder="••••••••"
        autoComplete={name === "currentPassword" ? "current-password" : "new-password"}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
      >
        {show ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  )
}

// Red error box shown at the top of a form
function ErrorBox({ children }) {
  if (!children) return null
  return (
    <div role="alert" className="flex items-start gap-2 bg-red-50 ring-1 ring-red-100 text-red-700 text-sm px-4 py-3 rounded-xl mb-4">
      <CircleAlert size={17} className="flex-shrink-0 mt-px" aria-hidden="true" />
      {children}
    </div>
  )
}

// Card header with an icon, title and description
function SectionHeader({ icon: Icon, title, text }) {
  return (
    <div className="flex items-start gap-3 mb-5">
      <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0">
        <Icon size={20} aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-base font-semibold text-slate-800">{title}</h2>
        <p className="text-sm text-slate-500">{text}</p>
      </div>
    </div>
  )
}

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
  const [showPasswords, setShowPasswords]     = useState(false)
  const [profileLoading, setProfileLoading]   = useState(false)
  const [passwordLoading, setPasswordLoading] = useState(false)
  const [profileError, setProfileError]       = useState("")
  const [passwordError, setPasswordError]     = useState("")

  const handleProfileChange = (e) => {
    setProfileForm({ ...profileForm, [e.target.name]: e.target.value })
    setProfileError("")
  }

  const handlePasswordChange = (e) => {
    setPasswordForm({ ...passwordForm, [e.target.name]: e.target.value })
    setPasswordError("")
  }

  // ── Save name + email ──
  const handleUpdateProfile = async () => {
    if (!profileForm.name.trim() || !profileForm.email.trim()) {
      setProfileError("Name and email are required")
      return
    }
    setProfileLoading(true)
    const data = await updateProfile(profileForm.name.trim(), profileForm.email.trim())
    setProfileLoading(false)

    if (data.error) {
      setProfileError(data.error)
      return
    }

    // Update the saved user so the sidebar and top bar show the new name
    const updatedUser = { ...user, name: data.name, email: data.email }
    localStorage.setItem("user", JSON.stringify(updatedUser))
    setUser(updatedUser)
    showToast("Profile updated successfully")
  }

  // ── Change password ──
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

  // Has anything changed in the profile form? (disables "Save" if not)
  const profileChanged = profileForm.name !== user?.name || profileForm.email !== user?.email

  return (
    <div className="space-y-6">

      {/* ── Header ── */}
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">My Profile</h1>
        <p className="text-sm text-slate-500 mt-1">Manage your account details and password</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">

        {/* ── Left: who you are ── */}
        <section className="card overflow-hidden">
          <div className="h-24 bg-linear-to-br from-blue-600 to-indigo-700" aria-hidden="true" />
          <div className="px-6 pb-6 -mt-10">
            <div className="w-20 h-20 rounded-full bg-linear-to-br from-blue-400 to-indigo-500 ring-4 ring-white flex items-center justify-center text-white text-3xl font-semibold font-display shadow-md">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <h2 className="text-xl font-semibold text-slate-900 mt-4">{user?.name}</h2>
            <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-brand-700 bg-brand-50 ring-1 ring-inset ring-brand-600/20 px-2.5 py-1 rounded-full capitalize">
              <ShieldCheck size={13} aria-hidden="true" /> {user?.role}
            </span>

            <dl className="mt-6 space-y-3 text-sm">
              <div className="flex items-center gap-3 text-slate-600">
                <Mail size={17} className="text-slate-400" aria-hidden="true" />
                <dt className="sr-only">Email</dt>
                <dd className="truncate">{user?.email}</dd>
              </div>
              <div className="flex items-center gap-3 text-slate-600">
                <ShieldCheck size={17} className="text-slate-400" aria-hidden="true" />
                <dt className="sr-only">Access</dt>
                <dd>{user?.role === "admin" ? "Full access (add, edit, delete)" : "Enter scores for the subjects you teach"}</dd>
              </div>
            </dl>

            {/* Teachers: list what they teach */}
            {user?.role === "teacher" && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-3">What I teach</p>
                {(user.assignments || []).length === 0 ? (
                  <p className="text-sm text-amber-700">Nothing assigned yet. Ask your administrator.</p>
                ) : (
                  <ul className="space-y-2">
                    {Object.entries(assignmentsBySubject(user.assignments)).map(([subject, cls]) => (
                      <li key={subject} className="text-sm">
                        <p className="font-semibold text-slate-800">{subject}</p>
                        <p className="text-slate-500">{cls.join(", ")}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </section>

        {/* ── Right: the two forms ── */}
        <div className="xl:col-span-2 space-y-6">

          {/* Update name + email */}
          <section className="card p-6">
            <SectionHeader icon={UserRound} title="Personal information" text="Your name and email address" />
            <ErrorBox>{profileError}</ErrorBox>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <Field label="Full name">
                <input
                  name="name"
                  value={profileForm.name}
                  onChange={handleProfileChange}
                  className="input-base"
                  placeholder="Your name"
                  autoComplete="name"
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
                  autoComplete="email"
                />
              </Field>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleUpdateProfile}
                disabled={profileLoading || !profileChanged}
                className="btn-primary"
              >
                {profileLoading ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>

          {/* Change password */}
          <section className="card p-6">
            <SectionHeader icon={KeyRound} title="Change password" text="Use at least 6 characters" />
            <ErrorBox>{passwordError}</ErrorBox>

            <Field label="Current password">
              <PasswordInput
                name="currentPassword"
                value={passwordForm.currentPassword}
                onChange={handlePasswordChange}
                show={showPasswords}
                onToggle={() => setShowPasswords(!showPasswords)}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <Field label="New password">
                <PasswordInput
                  name="newPassword"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                  show={showPasswords}
                  onToggle={() => setShowPasswords(!showPasswords)}
                />
              </Field>
              <Field label="Confirm new password">
                <PasswordInput
                  name="confirmPassword"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                  show={showPasswords}
                  onToggle={() => setShowPasswords(!showPasswords)}
                />
              </Field>
            </div>

            <div className="flex justify-end pt-2">
              <button onClick={handleUpdatePassword} disabled={passwordLoading} className="btn-primary">
                {passwordLoading ? "Updating..." : "Update password"}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default Profile
