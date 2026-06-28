import { useState } from "react"
import { loginUser } from "../api/students"

function Login({ onLogin, onRegister }) {
  const [form, setForm]       = useState({ email: "", password: "" })
  const [error, setError]     = useState("")
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError("")
  }

  const handleSubmit = async () => {
    if (!form.email || !form.password) {
      setError("Please fill in all fields")
      return
    }
    setLoading(true)
    const data = await loginUser(form.email, form.password)
    setLoading(false)

    if (data.error) {
      setError(data.error)
      return
    }

    localStorage.setItem("token", data.token)
    localStorage.setItem("user", JSON.stringify(data.user))
    onLogin(data.user)
  }

  return (
    <div className="min-h-screen flex">

      {/* Left side — background image */}
      <div
        className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12"
        style={{
          backgroundImage: "url('https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=1200&q=80')",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        {/* Dark overlay */}
        <div className="absolute inset-0 bg-blue-900/70" />

        {/* Content over image */}
        <div className="relative z-10">
          <h1 className="text-3xl font-bold text-white">EduTrack</h1>
          <p className="text-blue-200 mt-1 text-sm">School Management System</p>
        </div>

        <div className="relative z-10">
          <blockquote className="text-white text-xl font-medium leading-relaxed">
            "Education is the most powerful weapon which you can use to change the world."
          </blockquote>
          <p className="text-blue-200 mt-3 text-sm">— Nelson Mandela</p>
        </div>

        <div className="relative z-10 flex gap-6">
          <div>
            <p className="text-2xl font-bold text-white">100%</p>
            <p className="text-blue-200 text-xs mt-0.5">Secure & Private</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">3</p>
            <p className="text-blue-200 text-xs mt-0.5">Terms Tracked</p>
          </div>
          <div>
            <p className="text-2xl font-bold text-white">∞</p>
            <p className="text-blue-200 text-xs mt-0.5">Students Managed</p>
          </div>
        </div>
      </div>

      {/* Right side — login form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-gray-50 p-8">
        <div className="w-full max-w-[380px]">

          {/* Mobile logo — only shows on small screens */}
          <div className="lg:hidden mb-8">
            <h1 className="text-2xl font-bold text-gray-800">EduTrack</h1>
            <p className="text-gray-400 text-sm mt-1">School Management System</p>
          </div>

          <h2 className="text-2xl font-semibold text-gray-800 mb-1">Welcome back</h2>
          <p className="text-sm text-gray-400 mb-8">Sign in to your account to continue</p>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 text-sm px-4 py-3 rounded-xl mb-5">
              {error}
            </div>
          )}

          <div className="mb-4">
      <label className="text-xs font-medium text-gray-600 mb-1.5 block">
        Email address
      </label>
      <input
        name="email"
        type="email"
        value={form.email}
        onChange={handleChange}
        placeholder="you@edutrack.com"
        className="input-base"
      />
    </div>

    <div className="mb-6">
      <label className="text-xs font-medium text-gray-600 mb-1.5 block">
        Password
      </label>
      <input
        name="password"
        type="password"
        value={form.password}
        onChange={handleChange}
        placeholder="••••••••"
        className="input-base"
      />
    </div>

    {/* Submit */}
    <button onClick={handleSubmit} disabled={loading} className="btn-primary w-full">
      {loading ? "Signing in..." : "Sign in →"}
    </button>

        

          {/* Register link */}
          <p className="text-xs text-center text-gray-400 mt-6">
            Need to add a user?{" "}
            <button
              onClick={onRegister}
              className="text-blue-500 hover:text-blue-600 font-medium"
            >
              Create account
            </button>
          </p>

        </div>
      </div>

    </div>
  )
}

export default Login