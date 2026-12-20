import { useState } from "react"
import { GraduationCap, Mail, Lock, Eye, EyeOff, CircleAlert, ArrowRight } from "lucide-react"
import { loginUser } from "../api/students"
import LoginShowcase from "../components/LoginShowcase"
import { APP_NAME, APP_TAGLINE } from "../utils/constants"

// ─────────────────────────────────────────────
// Login page
//   Left half  → slideshow about the app (src/components/LoginShowcase.jsx)
//   Right half → the sign-in form
// ─────────────────────────────────────────────
function Login({ onLogin }) {
  const [form, setForm]         = useState({ email: "", password: "" })
  const [error, setError]       = useState("")
  const [loading, setLoading]   = useState(false)
  const [showPass, setShowPass] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError("")
  }

  // Runs when you click "Sign in" OR press Enter (because it's a <form>)
  const handleSubmit = async (e) => {
    e.preventDefault()   // stop the browser from reloading the page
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
    <div className="min-h-screen flex bg-white">

      {/* ── Left side: slideshow (big screens only) ── */}
      <LoginShowcase />

      {/* ── Right side: the sign-in form ── */}
      <div className="relative w-full lg:w-1/2 flex items-center justify-center bg-slate-50 px-4 py-10 sm:p-8 overflow-hidden">
        {/* Soft colored glows behind the card */}
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-blue-200/50 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-200/40 blur-3xl" aria-hidden="true" />

        {/* Raised white card holding the form */}
        <div className="relative w-full max-w-[440px] bg-white rounded-3xl p-6 sm:p-10 shadow-[0_30px_60px_-20px_rgba(30,58,138,0.25),0_0_0_1px_rgba(15,23,42,0.04)]">

          {/* Logo for phones (the slideshow is hidden on small screens) */}
          <div className="lg:hidden flex items-center gap-3 mb-10">
            <div className="w-11 h-11 rounded-xl bg-linear-to-br from-blue-500 to-blue-700 flex items-center justify-center shadow-lg shadow-blue-900/20">
              <GraduationCap size={24} className="text-white" aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-xl font-semibold text-slate-900 leading-tight">{APP_NAME}</p>
              <p className="text-slate-500 text-sm">{APP_TAGLINE}</p>
            </div>
          </div>

          <h1 className="text-3xl font-semibold text-slate-900">Welcome back</h1>
          <p className="text-slate-500 mt-2 mb-8">Sign in to your account to continue</p>

          {/* Error message */}
          {error && (
            <div role="alert" className="flex items-start gap-2 bg-red-50 ring-1 ring-red-100 text-red-700 text-sm px-4 py-3 rounded-xl mb-5">
              <CircleAlert size={17} className="flex-shrink-0 mt-px" aria-hidden="true" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            {/* Email */}
            <label className="block mb-4">
              <span className="text-sm font-medium text-slate-700 mb-1.5 block">Email address</span>
              <div className="relative">
                <Mail size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="you@school.com"
                  autoComplete="email"
                  autoFocus
                  className="input-base pl-10 py-3"
                />
              </div>
            </label>

            {/* Password with show/hide */}
            <label className="block mb-6">
              <span className="text-sm font-medium text-slate-700 mb-1.5 block">Password</span>
              <div className="relative">
                <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" aria-hidden="true" />
                <input
                  name="password"
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="input-base pl-10 pr-11 py-3"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            {/* Submit */}
            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base">
              {loading ? "Signing in..." : <>Sign in <ArrowRight size={18} aria-hidden="true" /></>}
            </button>
          </form>

          {/* No "Create account" link here: only a logged-in admin can add
              users, using "Add User" in the sidebar. */}
          <p className="text-sm text-slate-500 text-center mt-8">
            Need an account? Ask your school administrator.
          </p>
        </div>
      </div>
    </div>
  )
}

export default Login
