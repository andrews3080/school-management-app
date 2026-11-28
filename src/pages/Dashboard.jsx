import { useState, useEffect } from "react"
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer,
} from "recharts"
import {
  Users, School, Banknote, CircleAlert, ArrowRight, Wallet, CalendarDays,
} from "lucide-react"
import { getTermStats, getChartData, getTermFees } from "../api/students"
import StatCard from "../components/StatCard"

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

// The database sends money as text (e.g. "1500.00"), so turn it into a number first
const num = (v) => Number(v) || 0

// 1500 → "GH₵1,500"
const cedis = (v) => `GH₵${num(v).toLocaleString()}`

// Chart colors — checked with the dataviz palette validator
// (colour-blind safe, readable on white). Text never uses these colors.
const COLOR_DUE       = "#2563eb"  // blue
const COLOR_COLLECTED = "#0d9488"  // teal

// "Good morning" / "Good afternoon" / "Good evening"
const greeting = () => {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  return "Good evening"
}

// Colored circle with initials for each student
const avatarColors = [
  "bg-blue-100 text-blue-700", "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700", "bg-pink-100 text-pink-700",
  "bg-orange-100 text-orange-700",
]
const initials    = (f) => `${f.fname?.[0] ?? ""}${f.lname?.[0] ?? ""}`.toUpperCase()
const avatarColor = (f) => avatarColors[(f.fname?.charCodeAt(0) || 0) % avatarColors.length]

// Box that appears when you hover a bar in the chart
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg px-3.5 py-2.5 text-sm">
      <p className="font-semibold text-slate-800 mb-1">{label}</p>
      {payload.map(p => (
        <p key={p.dataKey} className="flex items-center gap-2 text-slate-600">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: p.color }} aria-hidden="true" />
          {p.name}: <span className="font-semibold text-slate-800">{cedis(p.value)}</span>
        </p>
      ))}
    </div>
  )
}

// White box with a title row — every dashboard section uses this
function Panel({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`card p-5 sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-800">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

// Small "View all →" link button used in panel headers
function ViewLink({ onClick, children = "View all" }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700 rounded-lg px-2 py-1 -mr-2 hover:bg-brand-50 transition-colors"
    >
      {children} <ArrowRight size={15} aria-hidden="true" />
    </button>
  )
}

// ─────────────────────────────────────────────
// Dashboard page
// ─────────────────────────────────────────────
function Dashboard({ students, user, currentTerm, onNavigate }) {
  const [stats, setStats]         = useState(null)
  const [chartData, setChartData] = useState([])
  const [fees, setFees]           = useState([])   // ALL fee records for the current term
  const [loading, setLoading]     = useState(true)

  useEffect(() => {
    const load = async () => {
      const [s, c] = await Promise.all([getTermStats(), getChartData()])
      setStats(s.error ? null : s)
      setChartData(c.map(item => ({
        class:     item.cls,
        students:  parseInt(item.student_count) || 0,
        due:       num(item.total_due),
        collected: num(item.total_collected),
      })))

      // Fee records for the current term (App.jsx already loaded which term that is)
      if (currentTerm?.id) {
        setFees(await getTermFees(currentTerm.id))
      }
      setLoading(false)
    }
    load()
  }, [currentTerm])

  // Paid vs not-paid counts across ALL students this term
  // (Number() matters: comparing "500" >= "1000" as text gives the wrong answer)
  const paidCount    = fees.filter(f => num(f.amount_paid) >= num(f.amount_due) && num(f.amount_due) > 0).length
  const partialCount = fees.filter(f => num(f.amount_paid) > 0 && num(f.amount_paid) < num(f.amount_due)).length
  const unpaidCount  = fees.filter(f => num(f.amount_paid) === 0 && num(f.amount_due) > 0).length
  const rate         = Math.round(num(stats?.paymentRate))

  const firstName = user?.name?.split(" ")[0] || ""

  return (
    <div className="space-y-6">

      {/* ── Welcome banner ── */}
      <section className="relative overflow-hidden rounded-2xl bg-linear-to-br from-blue-600 via-blue-700 to-indigo-800 p-6 sm:p-8 text-white shadow-lg shadow-blue-900/20">
        {/* Decorative circles in the background */}
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10" aria-hidden="true" />
        <div className="absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-white/5" aria-hidden="true" />

        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-5">
          <div>
            <p className="text-blue-100 text-sm font-medium flex items-center gap-1.5">
              <CalendarDays size={15} aria-hidden="true" />
              {currentTerm ? `${currentTerm.name} · ${currentTerm.year}` : "No current term set"}
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold mt-2">
              {greeting()}, {firstName}
            </h1>
            <p className="text-blue-100 mt-1.5 max-w-md">
              Here's how your school is doing this term.
            </p>
          </div>

          {/* Quick actions */}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => onNavigate("students")}
              className="inline-flex items-center gap-2 bg-white text-blue-700 font-semibold text-sm px-4 py-2.5 rounded-xl shadow-sm hover:bg-blue-50 active:scale-[0.98] transition-all"
            >
              <Users size={17} aria-hidden="true" /> Students
            </button>
            {/* Only admins can record payments, so only they see this button */}
            {user?.role === "admin" && (
              <button
                onClick={() => onNavigate("terms")}
                className="inline-flex items-center gap-2 bg-white/15 text-white font-semibold text-sm px-4 py-2.5 rounded-xl ring-1 ring-white/30 hover:bg-white/25 active:scale-[0.98] transition-all"
              >
                <Wallet size={17} aria-hidden="true" /> Record payment
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Students"
          value={students.length}
          sub="Enrolled in all classes"
          icon={Users}
          tone="blue"
          onClick={() => onNavigate("students")}
        />
        <StatCard
          label="Classes"
          value={chartData.length}
          sub="With students this term"
          icon={School}
          tone="violet"
          onClick={() => onNavigate("classes")}
        />
        <StatCard
          label="Fees collected"
          value={stats ? cedis(stats.totalCollected) : "—"}
          sub={stats ? `of ${cedis(stats.totalDue)} due this term` : "This term"}
          icon={Banknote}
          tone="green"
        />
        <StatCard
          label="Outstanding"
          value={stats ? cedis(stats.outstanding) : "—"}
          sub={`${unpaidCount + partialCount} students still owe`}
          icon={CircleAlert}
          tone="amber"
          onClick={() => onNavigate("terms")}
        />
      </div>

      {/* ── Chart + collection rate ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <Panel
          title="Fees by class"
          subtitle="Amount due vs collected this term (GH₵)"
          action={<ViewLink onClick={() => onNavigate("classes")}>Table</ViewLink>}
          className="xl:col-span-2"
        >
          {chartData.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-16">
              {loading ? "Loading chart..." : "No fee data for this term yet"}
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={2} barCategoryGap="28%">
                  <CartesianGrid vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="class"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: "#64748b", fontSize: 13 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={56}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                    tickFormatter={(v) => v >= 1000 ? `${v / 1000}k` : v}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: "#f1f5f9" }} />
                  <Legend
                    iconType="square"
                    iconSize={10}
                    wrapperStyle={{ fontSize: 13, color: "#475569", paddingTop: 8 }}
                  />
                  <Bar dataKey="due"       name="Fees due"  fill={COLOR_DUE}       radius={[4, 4, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="collected" name="Collected" fill={COLOR_COLLECTED} radius={[4, 4, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>

        <Panel title="Collection rate" subtitle="Share of this term's fees paid">
          {/* Big percentage */}
          <p className="font-display text-5xl font-semibold text-slate-900">
            {rate}<span className="text-2xl text-slate-500">%</span>
          </p>

          {/* Progress bar (with the number written out, so it's not color-only) */}
          <div
            className="mt-4 h-3 w-full rounded-full bg-slate-100 overflow-hidden"
            role="progressbar"
            aria-valuenow={rate}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Fee collection rate"
          >
            <div
              className="h-full rounded-full bg-linear-to-r from-teal-500 to-teal-600 transition-all duration-700"
              style={{ width: `${Math.min(rate, 100)}%` }}
            />
          </div>

          {/* Paid / partial / unpaid counts */}
          <ul className="mt-6 space-y-3">
            {[
              { label: "Fully paid",   count: paidCount,    dot: "bg-green-500" },
              { label: "Part payment", count: partialCount, dot: "bg-amber-500" },
              { label: "Not paid",     count: unpaidCount,  dot: "bg-red-500"   },
            ].map(row => (
              <li key={row.label} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2.5 text-slate-600">
                  <span className={`w-2.5 h-2.5 rounded-full ${row.dot}`} aria-hidden="true" />
                  {row.label}
                </span>
                <span className="font-semibold text-slate-800">
                  {row.count} {row.count === 1 ? "student" : "students"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      {/* ── Fee records + enrollment ── */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        <Panel
          title="Fee records"
          subtitle="Students' fee status this term"
          action={<ViewLink onClick={() => onNavigate("terms")} />}
          className="xl:col-span-2"
        >
          {fees.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-10">
              {loading ? "Loading..." : "No fee records yet"}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 -my-2">
              {fees.slice(0, 6).map(f => {
                const due  = num(f.amount_due)
                const paid = num(f.amount_paid)
                const status =
                  paid >= due && due > 0 ? { text: "Paid",    cls: "bg-green-50 text-green-700 ring-green-600/20" } :
                  paid > 0               ? { text: "Partial", cls: "bg-amber-50 text-amber-700 ring-amber-600/20" } :
                                           { text: "Unpaid",  cls: "bg-red-50 text-red-700 ring-red-600/20" }
                return (
                  <li key={f.id} className="flex items-center gap-3 py-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${avatarColor(f)}`}>
                      {initials(f)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-800 truncate">{f.fname} {f.lname}</p>
                      <p className="text-xs text-slate-500">{f.cls}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {cedis(paid)} <span className="font-normal text-slate-500">/ {cedis(due)}</span>
                      </p>
                      <span className={`inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded-full ring-1 ring-inset ${status.cls}`}>
                        {status.text}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>

        <Panel
          title="Enrollment"
          subtitle="Students per class"
          action={<ViewLink onClick={() => onNavigate("students")} />}
        >
          {chartData.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-10">
              {loading ? "Loading..." : "No classes yet"}
            </p>
          ) : (
            <ul className="space-y-4">
              {chartData.map(c => {
                const pct = students.length > 0 ? Math.round((c.students / students.length) * 100) : 0
                return (
                  <li key={c.class}>
                    <div className="flex justify-between text-sm mb-1.5">
                      <span className="font-medium text-slate-700">{c.class}</span>
                      <span className="text-slate-500">{c.students} · {pct}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-600 rounded-full transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  )
}

export default Dashboard
