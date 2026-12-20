import { useState, useEffect } from "react"
import {
  GraduationCap, UsersRound, CalendarDays, Wallet, ClipboardList, ShieldCheck,
  Quote, BookOpen, Award, TrendingUp,
} from "lucide-react"
import { APP_NAME, APP_TAGLINE } from "../utils/constants"

// ─────────────────────────────────────────────
// LoginShowcase — the left half of the login page.
// A slideshow ("flash page") that changes every few seconds:
//   1. 3D floating dashboard
//   2. Nelson Mandela quote
//   3. Students photo
//   4. Teachers photo
//   5. App features
//   6. Happy student photo
//
// PHOTOS live in the project's  public/login/  folder (free CC0 photos from a
// Ghanaian school — see public/login/CREDITS.md). To use your own school's
// photos, replace those files and keep the same names. If a photo is ever
// missing, that slide shows a coloured background instead.
// ─────────────────────────────────────────────

// ⏱ HOW LONG EACH SLIDE STAYS ON SCREEN (in seconds) — change these freely
const TIMES = {
  dashboard: 7,
  quote:     6,
  students:  5,
  teachers:  5,
  features:  7,
  happy:     5,
}

// All the photos used, so they can be loaded in advance (no blank flashes)
const PHOTOS = ["/login/blackboard.jpg", "/login/students.jpg", "/login/teachers.jpg", "/login/happy-student.jpg"]

// Does this person's computer ask for less animation? (Windows/Mac setting)
const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

// ── Small building blocks ────────────────────

// Frosted-glass card floating in 3D space. depth = how close to you (px).
function GlassCard({ depth, float, className = "", children }) {
  return (
    <div
      className={`absolute ${className}`}
      style={{ transform: `translateZ(${depth}px)`, transformStyle: "preserve-3d" }}
    >
      <div className={`${float} rounded-2xl bg-white/10 backdrop-blur-md ring-1 ring-white/25 shadow-2xl shadow-blue-950/50 p-4 text-white`}>
        {children}
      </div>
    </div>
  )
}

// A 3D "stage" that tilts towards the mouse. tilt.x / tilt.y go from -1 to 1.
function Stage({ tilt, className = "", children }) {
  return (
    <div className={`relative ${className}`} style={{ perspective: "1200px" }} aria-hidden="true">
      <div
        className="absolute inset-0 transition-transform duration-300 ease-out"
        style={{
          transformStyle: "preserve-3d",
          transform: `rotateX(${8 - tilt.y * 10}deg) rotateY(${-12 + tilt.x * 10}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  )
}

// Full-size background photo with a dark overlay. If the file is missing,
// it quietly shows the fallback gradient instead of a broken image.
function PhotoBackground({ src, fallback, position = "center" }) {
  const [failed, setFailed] = useState(false)
  return (
    <>
      {failed ? (
        <div className={`absolute inset-0 ${fallback}`} />
      ) : (
        <img
          src={src}
          alt=""
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ objectPosition: position }}
        />
      )}
      {/* Darker at the bottom so the caption is easy to read */}
      <div className="absolute inset-0 bg-linear-to-t from-slate-950/95 via-slate-950/55 to-slate-950/30" />
    </>
  )
}

// Dark blue background with a faint grid (for the non-photo slides)
function GridBackground() {
  return (
    <>
      <div className="absolute inset-0 bg-linear-to-br from-slate-950 via-blue-950 to-indigo-950" />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: "linear-gradient(white 1px, transparent 1px), linear-gradient(90deg, white 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
      <div className="absolute left-1/2 top-1/2 w-[520px] h-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/20 blur-3xl" />
    </>
  )
}

// Small label above each slide's headline
function Eyebrow({ icon: Icon, children }) {
  return (
    <p className="inline-flex items-center gap-2 text-sm font-semibold text-blue-200 bg-white/10 ring-1 ring-white/15 backdrop-blur px-3 py-1 rounded-full">
      <Icon size={15} aria-hidden="true" /> {children}
    </p>
  )
}

// ── The slides ───────────────────────────────

// 1. 3D floating dashboard
function DashboardSlide({ tilt }) {
  return (
    <>
      <GridBackground />
      <div className="relative h-full flex flex-col justify-center">
        <Eyebrow icon={TrendingUp}>All in one place</Eyebrow>
        <h2 className="text-3xl xl:text-4xl font-semibold text-white leading-tight max-w-md mt-4">
          Run your school's fees and records in one place.
        </h2>
        <Stage tilt={tilt} className="h-[280px] [@media(min-height:860px)]:h-[340px] mt-4">
          <div className="absolute left-1/2 top-1/2 w-[420px] h-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-500/30 blur-3xl" style={{ transform: "translateZ(-120px)" }} />

          <GlassCard depth={20} float="float-slow" className="left-[8%] top-[10%] w-[290px]">
            <div className="flex items-center justify-between">
              <p className="text-sm text-blue-100">Fee collection</p>
              <span className="inline-flex items-center gap-1 text-xs text-blue-100 bg-white/10 px-2 py-0.5 rounded-full">
                <CalendarDays size={12} /> This term
              </span>
            </div>
            <p className="font-display text-3xl font-semibold mt-2">GH₵ 48,600</p>
            <div className="mt-3 h-2 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full w-[72%] rounded-full bg-linear-to-r from-teal-300 to-teal-400" />
            </div>
            <div className="mt-4 flex items-end gap-2 h-12">
              {[45, 70, 55, 90, 65, 80].map((h, i) => (
                <div key={i} className="flex-1 rounded-t-md bg-linear-to-t from-blue-400/60 to-blue-200/90" style={{ height: `${h}%` }} />
              ))}
            </div>
          </GlassCard>

          <GlassCard depth={110} float="float-mid" className="right-[4%] top-[4%] w-[200px]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-green-400/90 text-green-950 flex items-center justify-center font-display text-xl font-bold shadow-lg">A</div>
              <div>
                <p className="text-sm font-semibold">Mathematics</p>
                <p className="text-xs text-blue-100">Score 86%</p>
              </div>
            </div>
          </GlassCard>

          <GlassCard depth={70} float="float-fast" className="right-[10%] bottom-[6%] w-[220px]">
            <div className="flex items-center gap-2 text-sm text-blue-100">
              <UsersRound size={16} /> Students enrolled
            </div>
            <div className="mt-3 flex items-center">
              {["bg-pink-300", "bg-amber-300", "bg-teal-300", "bg-violet-300"].map((c, i) => (
                <div key={i} className={`w-8 h-8 rounded-full ${c} ring-2 ring-blue-900 ${i ? "-ml-2" : ""}`} />
              ))}
              <span className="ml-3 font-display text-lg font-semibold">+420</span>
            </div>
          </GlassCard>

          <GlassCard depth={150} float="float-mid" className="left-[2%] bottom-[4%]">
            <div className="w-14 h-14 -m-1 rounded-2xl bg-linear-to-br from-blue-400 to-indigo-600 flex items-center justify-center shadow-xl shadow-indigo-950/60">
              <GraduationCap size={28} className="text-white" />
            </div>
          </GlassCard>
        </Stage>
      </div>
    </>
  )
}

// 2. Nelson Mandela quote over the chalkboard photo
function QuoteSlide() {
  return (
    <>
      <PhotoBackground
        src="/login/blackboard.jpg"
        position="75% center"
        fallback="bg-linear-to-br from-slate-950 via-blue-950 to-indigo-950"
      />
      <div className="relative h-full flex flex-col justify-center max-w-lg">
        <Quote size={56} className="text-blue-300/70" aria-hidden="true" />
        <blockquote className="font-display text-3xl xl:text-4xl font-medium text-white leading-snug mt-4">
          Education is the most powerful weapon which you can use to change the world.
        </blockquote>
        <p className="text-blue-200 text-lg mt-6">— Nelson Mandela</p>
      </div>
    </>
  )
}

// 3 & 4. A photo with a caption and one floating glass card
function PhotoSlide({ src, position, eyebrowIcon, eyebrow, title, text, card }) {
  return (
    <>
      <PhotoBackground
        src={src}
        position={position}
        fallback="bg-linear-to-br from-teal-800 via-blue-900 to-indigo-950"
      />
      <div className="relative h-full flex flex-col justify-end pb-4">
        {/* Floating card, top-right, for a bit of depth */}
        <div className="absolute right-0 top-6 float-mid">
          <div className="rounded-2xl bg-white/10 backdrop-blur-md ring-1 ring-white/25 shadow-2xl p-4 text-white w-56">
            {card}
          </div>
        </div>

        <Eyebrow icon={eyebrowIcon}>{eyebrow}</Eyebrow>
        <h2 className="text-3xl xl:text-4xl font-semibold text-white leading-tight max-w-md mt-4">{title}</h2>
        <p className="text-blue-100/90 text-lg mt-3 max-w-md">{text}</p>
      </div>
    </>
  )
}

// 5. Features
const features = [
  { icon: Wallet,        title: "Fee tracking",    text: "Record payments per term and see who still owes at a glance.", tone: "from-blue-400 to-blue-600" },
  { icon: ClipboardList, title: "Assessments",     text: "Scores and A–F grades for every subject, every term.",         tone: "from-teal-400 to-teal-600" },
  { icon: ShieldCheck,   title: "Safe roles",      text: "Admins manage the school. Teachers only see their own classes.", tone: "from-violet-400 to-indigo-600" },
]

function FeaturesSlide({ tilt }) {
  return (
    <>
      <GridBackground />
      <div className="relative h-full flex flex-col justify-center">
        <Eyebrow icon={GraduationCap}>Built for Ghanaian schools</Eyebrow>
        <h2 className="text-3xl xl:text-4xl font-semibold text-white leading-tight max-w-md mt-4">
          Everything your school office needs.
        </h2>
        {/* The three cards sit at different depths and tilt with the mouse */}
        <div className="mt-8" style={{ perspective: "1200px" }}>
          <ul
            className="space-y-3 transition-transform duration-300 ease-out"
            style={{ transformStyle: "preserve-3d", transform: `rotateX(${4 - tilt.y * 6}deg) rotateY(${-8 + tilt.x * 8}deg)` }}
          >
            {features.map((f, i) => (
              <li
                key={f.title}
                className="flex items-start gap-4 rounded-2xl bg-white/10 backdrop-blur-md ring-1 ring-white/20 p-4 shadow-xl"
                style={{ transform: `translateZ(${30 + i * 25}px)` }}
              >
                <div className={`w-11 h-11 rounded-xl bg-linear-to-br ${f.tone} flex items-center justify-center flex-shrink-0 shadow-lg`}>
                  <f.icon size={22} className="text-white" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-semibold text-white">{f.title}</p>
                  <p className="text-blue-100/85 text-sm mt-0.5">{f.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  )
}

// ── The slideshow itself ─────────────────────

function LoginShowcase() {
  const [index, setIndex] = useState(0)      // slide on screen now
  const [prev, setPrev]   = useState(null)   // slide fading out (kept drawn for a smooth crossfade)
  const [tilt, setTilt]   = useState({ x: 0, y: 0 })

  // Go to a slide (remembering the old one so it can fade out)
  const goTo = (n) => {
    setPrev(index)
    setIndex(n)
  }

  // Load all photos in the background straight away, so every slide
  // appears instantly instead of flashing blank while its photo downloads
  useEffect(() => {
    PHOTOS.forEach(src => { const img = new Image(); img.src = src })
  }, [])

  // The list of slides: how long each stays (seconds) + what it shows.
  // (title is read out to screen readers)
  const slides = [
    { title: `${APP_NAME} dashboard`,      seconds: TIMES.dashboard, render: () => <DashboardSlide tilt={tilt} /> },
    { title: "Quote by Nelson Mandela", seconds: TIMES.quote,     render: () => <QuoteSlide /> },
    {
      title: "Students",
      seconds: TIMES.students,
      render: () => (
        <PhotoSlide
          src="/login/students.jpg"
          position="center 30%"
          eyebrowIcon={UsersRound}
          eyebrow="For students"
          title="Every student's progress, term by term."
          text="Scores, grades and fee status, all kept safely in one place."
          card={
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-green-400/90 text-green-950 flex items-center justify-center font-display text-lg font-bold">A</div>
              <div>
                <p className="text-sm font-semibold">English Language</p>
                <p className="text-xs text-blue-100">Excellent work</p>
              </div>
            </div>
          }
        />
      ),
    },
    {
      title: "Teachers",
      seconds: TIMES.teachers,
      render: () => (
        <PhotoSlide
          src="/login/teachers.jpg"
          position="center 35%"
          eyebrowIcon={BookOpen}
          eyebrow="For teachers"
          title="Teachers focus on teaching."
          text="Each teacher sees just their own subjects and classes, and enters scores in seconds."
          card={
            <div>
              <p className="text-sm text-blue-100 flex items-center gap-1.5"><Award size={15} /> Scores entered</p>
              <p className="font-display text-2xl font-semibold mt-1">32 / 32</p>
              <div className="mt-2 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div className="h-full w-full rounded-full bg-green-400" />
              </div>
            </div>
          }
        />
      ),
    },
    { title: "Features", seconds: TIMES.features, render: () => <FeaturesSlide tilt={tilt} /> },
    {
      title: "A happy student",
      seconds: TIMES.happy,
      render: () => (
        <PhotoSlide
          src="/login/happy-student.jpg"
          position="center 35%"
          eyebrowIcon={GraduationCap}
          eyebrow="Our why"
          title="A brighter future for every child."
          text="Less paperwork for the school office means more time for learning."
          card={
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-300/90 text-teal-950 flex items-center justify-center">
                <TrendingUp size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold">Term report ready</p>
                <p className="text-xs text-blue-100">Shared with parents</p>
              </div>
            </div>
          }
        />
      ),
    },
  ]

  const seconds = slides[index].seconds

  // Move to the next slide by itself after this slide's time is up.
  // (Turned off only for people who switched off animations in their
  //  computer settings — they can still use the dots.)
  useEffect(() => {
    if (prefersReducedMotion()) return
    const timer = setTimeout(() => goTo((index + 1) % slides.length), seconds * 1000)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, seconds, slides.length])

  // Mouse position → 3D tilt (from -1 to 1)
  const handleMouseMove = (e) => {
    if (prefersReducedMotion()) return
    const r = e.currentTarget.getBoundingClientRect()
    setTilt({
      x: ((e.clientX - r.left) / r.width) * 2 - 1,
      y: ((e.clientY - r.top) / r.height) * 2 - 1,
    })
  }

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ x: 0, y: 0 })}
      className="hidden lg:block lg:w-1/2 relative overflow-hidden bg-slate-950"
      role="region"
      aria-roledescription="carousel"
      aria-label={`About ${APP_NAME}`}
    >
      {/* All slides are stacked; only the active one is visible */}
      {slides.map((s, i) => {
        const active = i === index
        return (
          <section
            key={s.title}
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}: ${s.title}`}
            aria-hidden={!active}
            className={`absolute inset-0 px-12 xl:px-16 pt-28 pb-28 transition-all duration-700 ease-out
              ${active ? "opacity-100 scale-100" : "opacity-0 scale-[1.03] pointer-events-none"}`}
          >
            {/* Only build the slide on screen and the one fading out */}
            {(active || i === prev) && s.render()}
          </section>
        )
      })}

      {/* Logo — always on top */}
      <div className="absolute top-10 left-12 xl:left-16 flex items-center gap-3 z-10">
        <div className="w-11 h-11 rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur flex items-center justify-center">
          <GraduationCap size={24} className="text-white" aria-hidden="true" />
        </div>
        <div>
          <p className="font-display text-xl font-semibold text-white leading-tight">{APP_NAME}</p>
          <p className="text-blue-200 text-sm">{APP_TAGLINE}</p>
        </div>
      </div>

      {/* Dots + progress bar — always on top */}
      <div className="absolute bottom-10 left-12 xl:left-16 right-12 z-10 flex items-center gap-4">
        <div className="flex items-center gap-2">
          {slides.map((s, i) => (
            <button
              key={s.title}
              onClick={() => i !== index && goTo(i)}
              aria-label={`Show slide ${i + 1}: ${s.title}`}
              aria-current={i === index}
              className={`h-2.5 rounded-full transition-all duration-300
                ${i === index ? "w-8 bg-white" : "w-2.5 bg-white/40 hover:bg-white/70"}`}
            />
          ))}
        </div>
        {/* Thin bar that fills up until the next slide */}
        <div className="flex-1 max-w-40 h-0.5 bg-white/15 rounded-full overflow-hidden" aria-hidden="true">
          <div
            key={index}
            className="h-full bg-white/70 rounded-full slide-progress"
            style={{ animationDuration: `${seconds}s` }}
          />
        </div>
      </div>
    </div>
  )
}

export default LoginShowcase
