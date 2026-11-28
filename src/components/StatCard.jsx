// ─────────────────────────────────────────────
// StatCard — a small box showing one big number.
//
// Props:
//   label   – what the number is, e.g. "Students"
//   value   – the big number, e.g. 120 or "GH₵45,000"
//   sub     – small grey text under the number (optional)
//   icon    – a Lucide icon component, e.g. Users (optional)
//   tone    – color of the icon tile: "blue" | "teal" | "green" | "amber" | "red" | "violet"
//   onClick – if given, the whole card becomes a button
// ─────────────────────────────────────────────
const tones = {
  blue:   "bg-blue-50 text-blue-600 ring-blue-100",
  teal:   "bg-teal-50 text-teal-600 ring-teal-100",
  green:  "bg-green-50 text-green-600 ring-green-100",
  amber:  "bg-amber-50 text-amber-600 ring-amber-100",
  red:    "bg-red-50 text-red-600 ring-red-100",
  violet: "bg-violet-50 text-violet-600 ring-violet-100",
}

function StatCard({ label, value, sub, icon: Icon, tone = "blue", onClick }) {
  // Use a <button> when clickable, otherwise a plain <div>
  const Wrapper = onClick ? "button" : "div"

  return (
    <Wrapper
      onClick={onClick}
      className={`card p-5 text-left w-full flex items-start gap-4
        ${onClick ? "hover:shadow-md hover:-translate-y-0.5 transition-all duration-200" : ""}`}
    >
      {Icon && (
        <div className={`w-11 h-11 rounded-xl ring-1 flex items-center justify-center flex-shrink-0 ${tones[tone]}`}>
          <Icon size={22} aria-hidden="true" />
        </div>
      )}
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="font-display text-2xl font-semibold text-slate-900 mt-0.5 truncate">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
    </Wrapper>
  )
}

export default StatCard
