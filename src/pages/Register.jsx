import { useState } from "react"
import Field from "../components/Field"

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
    const res = await fetch("http://localhost:3000/api/auth/register", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        name:     form.name,
        email:    form.email,
        password: form.password,
        role:     form.role
      })
    })
    const data = await res.json()
    setLoading(false)

    if (data.error) {
      setError(data.error)
      return
    }

    setSuccess(`Account created for ${form.name} successfully!`)
    setForm({ name: "", email: "", password: "", confirmPassword: "", role: "teacher" })
  }

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl border border-gray-200 p-8 w-[420px] max-w-[95vw]">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-gray-800">Create Account</h1>
          <p className="text-sm text-gray-400 mt-1">Add a new user to EduTrack</p>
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
    placeholder="kofi@edutrack.com"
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
    Back to login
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