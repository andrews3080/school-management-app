import { useState } from "react"
import Field from "../components/Field"
import { registerUser } from "../api/students"
import { UserPlus } from "lucide-react"
import { APP_NAME } from "../utils/constants"

function Register({ onBack }) {
  const [form, setForm]       = useState({ name: "", email: "", password: "", confirmPassword: "", role: "teacher" })
  const [error, setError]     = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError("")
  }

  const handleSubmit = async () => {
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      setError("Please fill in all fields")
      return
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match")
      return
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }

    setLoading(true)
    // registerUser (in src/api/students.js) adds the login token for us
    // and returns { error } instead of crashing if the server is down
    const data = await registerUser(form.name, form.email, form.password, form.role)
    setLoading(false)

    if (data.error) {
      setError(data.error)
      return
    }

    setSuccess(`Account created for ${form.name} successfully!`)
    setForm({ name: "", email: "", password: "", confirmPassword: "", role: "teacher" })
  }

  return (
    // App.jsx already draws the white pop-up box, so we only add padding here
    <div className="p-6 sm:p-8">
      <div>

        {/* Header */}
        <div className="mb-6 flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center flex-shrink-0">
            <UserPlus size={22} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-800">Create Account</h1>
            <p className="text-sm text-slate-500 mt-0.5">Add a new teacher or admin to {APP_NAME}</p>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="bg-green-50 text-green-600 text-sm px-4 py-3 rounded-lg mb-4">
            {success}
          </div>
        )}

        {/* Form */}
        <Field label="Full name" error={error && !form.name ? "Required" : ""}>
  <input
    name="name"
    value={form.name}
    onChange={handleChange}
    placeholder="Kofi Mensah"
    className="input-base"
  />
</Field>

<Field label="Email">
  <input
    name="email"
    type="email"
    value={form.email}
    onChange={handleChange}
    placeholder="kofi@school.com"
    className="input-base"
  />
</Field>

<Field label="Role">
  <select name="role" value={form.role} onChange={handleChange} className="input-base">
    <option value="teacher">Teacher</option>
    <option value="admin">Admin</option>
  </select>
</Field>

<Field label="Password">
  <input
    name="password"
    type="password"
    value={form.password}
    onChange={handleChange}
    placeholder="••••••••"
    className="input-base"
  />
</Field>

<Field label="Confirm password">
  <input
    name="confirmPassword"
    type="password"
    value={form.confirmPassword}
    onChange={handleChange}
    placeholder="••••••••"
    className="input-base"
  />
</Field>

<div className="flex gap-3 pt-2">
  <button onClick={onBack} className="btn-secondary flex-1">
    Close
  </button>
  <button onClick={handleSubmit} disabled={loading} className="btn-primary flex-1">
    {loading ? "Creating..." : "Create account"}
  </button>
</div>

      </div>
    </div>
  )
}

export default Register