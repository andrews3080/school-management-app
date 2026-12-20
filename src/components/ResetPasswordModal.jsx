import { useState } from "react"
import { KeyRound, Wand2, Copy, Check, Eye, EyeOff } from "lucide-react"
import Modal from "./Modal"
import Field from "./Field"
import { resetUserPassword } from "../api/students"

// A password that's easy to read out or write down, e.g. "Mango-4827"
// (no look-alike letters such as l/1 or O/0)
const WORDS = ["Mango", "River", "Palm", "Sunny", "Kente", "Cocoa", "Ocean", "Tiger", "Eagle", "Lemon", "Star", "Maple"]
const suggestPassword = () => {
  const word   = WORDS[Math.floor(Math.random() * WORDS.length)]
  const digits = String(Math.floor(1000 + Math.random() * 9000))   // 4 digits
  return `${word}-${digits}`
}

// ─────────────────────────────────────────────
// ResetPasswordModal (admins) — set a new password for a staff member
// who has forgotten theirs. Tell them the new password; they can change
// it themselves afterwards on their My Profile page.
//
// Props: user ({ id, name }), onClose, showToast
// ─────────────────────────────────────────────
function ResetPasswordModal({ user, onClose, showToast }) {
  const [password, setPassword] = useState("")
  const [show, setShow]         = useState(false)
  const [busy, setBusy]         = useState(false)
  const [done, setDone]         = useState(false)
  const [copied, setCopied]     = useState(false)

  const handleSave = async () => {
    if (password.length < 6) {
      showToast("Password must be at least 6 characters", "error")
      return
    }
    setBusy(true)
    const res = await resetUserPassword(user.id, password)
    setBusy(false)
    if (res.error) {
      showToast(res.error, "error")
      return
    }
    setDone(true)
    showToast(`Password reset for ${user.name}`)
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked — they can read it off the screen */ }
  }

  return (
    <Modal title={`Reset password: ${user.name}`} subtitle="For staff who have forgotten their password" onClose={onClose} width="440px">
      {done ? (
        // ── Saved: show the new password once so the admin can pass it on ──
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-green-50 flex items-center justify-center mb-3">
            <KeyRound size={22} className="text-green-600" aria-hidden="true" />
          </div>
          <p className="text-slate-700">Give {user.name} this new password:</p>
          <div className="mt-3 inline-flex items-center gap-2 bg-slate-100 rounded-xl px-4 py-2.5">
            <span className="font-mono text-lg font-semibold text-slate-900 select-all">{password}</span>
            <button onClick={copy} aria-label="Copy password" className="p-1.5 rounded-lg text-slate-500 hover:text-brand-600 hover:bg-white">
              {copied ? <Check size={17} className="text-green-600" /> : <Copy size={17} />}
            </button>
          </div>
          <p className="text-sm text-slate-500 mt-4">
            They can change it to their own on their <strong>My Profile</strong> page after logging in.
          </p>
          <div className="mt-6 pt-4 border-t border-slate-100">
            <button onClick={onClose} className="btn-primary">Done</button>
          </div>
        </div>
      ) : (
        <>
          <Field label="New password">
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                autoFocus
                className="input-base pr-11 font-mono"
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                {show ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </Field>

          <button
            onClick={() => { setPassword(suggestPassword()); setShow(true) }}
            className="-mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            <Wand2 size={15} aria-hidden="true" /> Suggest a password
          </button>

          <div className="flex gap-2 justify-end mt-6 pt-4 border-t border-slate-100">
            <button onClick={onClose} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} disabled={busy} className="btn-primary">
              <KeyRound size={17} aria-hidden="true" /> {busy ? "Saving..." : "Reset password"}
            </button>
          </div>
        </>
      )}
    </Modal>
  )
}

export default ResetPasswordModal
