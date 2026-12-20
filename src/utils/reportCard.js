import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { getSubjects, getTermAssessments, getTermFees, getAttendanceSummary } from "../api/students"
import { CLASS_MAX, EXAM_MAX, ageFrom, APP_NAME } from "./constants"

// ─────────────────────────────────────────────
// Report cards (PDF) — one A4 page per student, for one term.
//
// Usage:
//   await downloadReportCards({ students, term })
//     students – the students to print (one, or a whole class)
//     term     – { id, name, year }  e.g. { id: 2, name: "Term 2", year: "2024/2025" }
//
// Note: jsPDF's built-in fonts can't draw "₵", so money shows as "GHS".
// ─────────────────────────────────────────────

// ✏️ Your school's name, shown at the top of every report card
export const SCHOOL_NAME = "AsSK-Tec Demo School"

// Same grading as the server (routes/terms.js)
const gradeFor = (score) =>
  score >= 80 ? "A" : score >= 70 ? "B" : score >= 60 ? "C" : score >= 50 ? "D" : "F"

const gradeMeaning = { A: "Excellent", B: "Very good", C: "Good", D: "Pass", F: "Fail" }

// 1 → "1st", 2 → "2nd", 3 → "3rd", 11 → "11th", 22 → "22nd"
const ordinal = (n) => {
  const s = ["th", "st", "nd", "rd"], v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

const money = (v) => `GHS ${(Number(v) || 0).toLocaleString()}`

// Colours (RGB) — matches the app's blue
const BLUE  = [37, 99, 235]
const DARK  = [15, 23, 42]
const MUTED = [100, 116, 139]
const LIGHT = [241, 245, 249]

// ─────────────────────────────────────────────
// Work out each student's average and position in their class.
// Students with no scores get no position.
// Returns a Map: studentId → { average, position, classSize }
// ─────────────────────────────────────────────
const classPositions = (assessments) => {
  // Group scores by class, then by student
  const byClass = {}
  for (const a of assessments) {
    ((byClass[a.cls] ||= {})[a.student_id] ||= []).push(Number(a.score) || 0)
  }

  const result = new Map()
  for (const studentsInClass of Object.values(byClass)) {
    const ranked = Object.entries(studentsInClass)
      .map(([id, scores]) => ({ id: Number(id), average: scores.reduce((s, x) => s + x, 0) / scores.length }))
      .sort((a, b) => b.average - a.average)

    // Equal averages share a position (e.g. two students both "2nd")
    ranked.forEach((r, i) => {
      const position = i > 0 && r.average === ranked[i - 1].average
        ? result.get(ranked[i - 1].id).position
        : i + 1
      result.set(r.id, { average: r.average, position, classSize: ranked.length })
    })
  }
  return result
}

// ─────────────────────────────────────────────
// Draw ONE student's report card on the current page
// ─────────────────────────────────────────────
const drawReportCard = (doc, { student, term, subjects, scores, fee, rank, attendance }) => {
  const W = doc.internal.pageSize.getWidth()
  const M = 14   // page margin (mm)

  // ── Blue header band ──
  doc.setFillColor(...BLUE)
  doc.rect(0, 0, W, 30, "F")
  doc.setTextColor(255)
  doc.setFont("helvetica", "bold")
  doc.setFontSize(18)
  doc.text(SCHOOL_NAME, M, 14)
  doc.setFont("helvetica", "normal")
  doc.setFontSize(10)
  doc.text("Terminal Report", M, 21)
  doc.setFont("helvetica", "bold")
  doc.text(`${term.name}  |  ${term.year}`, W - M, 14, { align: "right" })
  doc.setFont("helvetica", "normal")
  doc.setFontSize(9)
  doc.text(`Printed ${new Date().toLocaleDateString("en-GB")}`, W - M, 21, { align: "right" })

  // ── Student details box ──
  let y = 38
  doc.setFillColor(...LIGHT)
  doc.roundedRect(M, y, W - 2 * M, 49, 2, 2, "F")
  const detail = (label, value, x, yy, maxWidth) => {
    doc.setFontSize(8); doc.setTextColor(...MUTED); doc.setFont("helvetica", "normal")
    doc.text(label.toUpperCase(), x, yy)
    doc.setFontSize(11); doc.setTextColor(...DARK); doc.setFont("helvetica", "bold")
    // Long values (e.g. a guardian's full name) are shortened to fit
    let text = String(value)
    while (maxWidth && text.length > 3 && doc.getTextWidth(text) > maxWidth) text = text.slice(0, -2)
    doc.text(text === String(value) ? text : text + "…", x, yy + 6)
  }
  const col = (W - 2 * M) / 4
  const age = ageFrom(student.date_of_birth)
  const dob = student.date_of_birth
    ? `${new Date(student.date_of_birth).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}${age != null ? ` (${age})` : ""}`
    : "—"
  // Row 1
  detail("Student",  `${student.fname} ${student.lname}`, M + 5, y + 9, col * 2 - 8)
  detail("Class",    student.cls,                          M + 5 + col * 2, y + 9, col - 8)
  detail("Gender",   student.gender || "—",                M + 5 + col * 3, y + 9, col - 8)
  // Row 2
  detail("Admission no.", student.admission_no || "—", M + 5, y + 23, col - 8)
  detail("Date of birth", dob,                          M + 5 + col, y + 23, col - 8)
  detail("Guardian", student.guardian_name || "—",      M + 5 + col * 2, y + 23, col * 2 - 8)
  // Row 3
  detail("Position in class",
    rank ? `${ordinal(rank.position)} of ${rank.classSize}` : "—", M + 5, y + 37, col - 8)
  detail("Attendance",
    attendance?.days ? `${attendance.present + attendance.late} of ${attendance.days} days` : "—", M + 5 + col, y + 37, col - 8)
  detail("Average",  rank ? `${rank.average.toFixed(1)}%` : "—", M + 5 + col * 2, y + 37, col - 8)
  detail("Overall grade", rank ? gradeFor(rank.average) : "—",   M + 5 + col * 3, y + 37, col - 8)

  // ── Results table: every subject ──
  // Class score + exam score = total. Older scores have only a total ("—" for the parts).
  const fmt  = (v) => (v == null ? "—" : (Number(v) % 1 ? Number(v).toFixed(1) : Number(v)))
  const rows = subjects.map((s, i) => {
    const a = scores.find(x => x.subject_id === s.id)
    if (!a) return [i + 1, s.name, "—", "—", "—", "—", "Not assessed"]
    const score = Number(a.score) || 0
    const grade = a.grade || gradeFor(score)
    // Each subject can have its own split (chosen by its teacher), so show the maximum too: "32/40"
    const part = (v, max) => (v == null ? "—" : `${fmt(v)}/${fmt(max)}`)
    return [i + 1, s.name, part(a.class_score, a.class_max ?? CLASS_MAX), part(a.exam_score, a.exam_max ?? EXAM_MAX), fmt(score), grade, a.remarks || gradeMeaning[grade]]
  })
  const total = scores.reduce((s, a) => s + (Number(a.score) || 0), 0)

  autoTable(doc, {
    startY: y + 56,
    margin: { left: M, right: M },
    head: [["#", "Subject", "Class score", "Exam score", "Total (100)", "Grade", "Remarks"]],
    body: rows,
    foot: [["", "Total", "", "", fmt(total), "", `${scores.length} of ${subjects.length} subjects assessed`]],
    theme: "grid",
    styles:     { fontSize: 9.5, cellPadding: 2.3, lineColor: [226, 232, 240], lineWidth: 0.2, textColor: DARK },
    headStyles: { fillColor: BLUE, textColor: 255, fontStyle: "bold", fontSize: 9 },
    footStyles: { fillColor: LIGHT, textColor: DARK, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: 9,  halign: "center" },
      2: { cellWidth: 20, halign: "center" },
      3: { cellWidth: 20, halign: "center" },
      4: { cellWidth: 22, halign: "center", fontStyle: "bold" },
      5: { cellWidth: 15, halign: "center", fontStyle: "bold" },
    },
  })
  y = doc.lastAutoTable.finalY + 8

  // ── Grading key ──
  doc.setFontSize(8); doc.setTextColor(...MUTED); doc.setFont("helvetica", "normal")
  doc.text(
    "Grading:  A 80-100 Excellent   B 70-79 Very good   C 60-69 Good   D 50-59 Pass   F 0-49 Fail",
    M, y
  )
  y += 8

  // ── Fees for this term ──
  doc.setFontSize(11); doc.setTextColor(...DARK); doc.setFont("helvetica", "bold")
  doc.text("School fees this term", M, y)
  y += 3
  const due = Number(fee?.amount_due) || 0, paid = Number(fee?.amount_paid) || 0
  const status = !fee || due === 0 ? "No fee set" : paid >= due ? "Fully paid" : paid > 0 ? "Part payment" : "Not paid"
  autoTable(doc, {
    startY: y,
    margin: { left: M, right: M },
    head: [["Amount due", "Amount paid", "Balance", "Status"]],
    body: [[money(due), money(paid), money(Math.max(0, due - paid)), status]],
    theme: "grid",
    styles:     { fontSize: 10, cellPadding: 2.5, lineColor: [226, 232, 240], lineWidth: 0.2, textColor: DARK, halign: "center" },
    headStyles: { fillColor: LIGHT, textColor: MUTED, fontStyle: "bold" },
  })
  y = doc.lastAutoTable.finalY + 12

  // Not enough room left for remarks + signatures? Continue on a new page.
  if (y + 60 > doc.internal.pageSize.getHeight() - 15) {
    doc.addPage()
    y = 20
  }

  // ── Remarks + signatures ──
  const line = (label, yy) => {
    doc.setFontSize(10); doc.setTextColor(...DARK); doc.setFont("helvetica", "bold")
    doc.text(label, M, yy)
    doc.setDrawColor(203, 213, 225); doc.setLineWidth(0.3)
    doc.line(M + 48, yy + 1, W - M, yy + 1)
    doc.line(M, yy + 9, W - M, yy + 9)
  }
  line("Class teacher's remarks:", y)
  line("Headteacher's remarks:", y + 20)

  const sigY = y + 46
  doc.setDrawColor(148, 163, 184)
  doc.line(M, sigY, M + 60, sigY)
  doc.line(W - M - 60, sigY, W - M, sigY)
  doc.setFontSize(9); doc.setTextColor(...MUTED); doc.setFont("helvetica", "normal")
  doc.text("Class teacher's signature", M, sigY + 5)
  doc.text("Headteacher's signature & stamp", W - M - 60, sigY + 5)

  // ── Footer ──
  doc.setFontSize(8)
  doc.text(`${SCHOOL_NAME}  |  Generated with ${APP_NAME}`, M, doc.internal.pageSize.getHeight() - 10)
}

// ─────────────────────────────────────────────
// Main function: fetch the term's data, build the PDF and download it.
// Returns { error } if something went wrong, otherwise { count }.
// ─────────────────────────────────────────────
export const downloadReportCards = async ({ students, term }) => {
  if (!students?.length) return { error: "No students to print" }
  if (!term?.id)         return { error: "Choose a term first" }

  const [subjects, assessments, fees, attendanceList] = await Promise.all([
    getSubjects(),
    getTermAssessments(term.id),
    getTermFees(term.id),
    getAttendanceSummary(term.id),
  ])
  // studentId → { days, present, late, absent }
  const attendanceOf = new Map(attendanceList.map(a => [a.student_id, a]))
  if (subjects.length === 0) return { error: "Add some subjects first" }

  const ranks = classPositions(assessments)
  const doc   = new jsPDF({ unit: "mm", format: "a4" })

  // Sort by class, then name, so a class prints in register order.
  // Classes keep the order they arrive in (the server sends students in the
  // admin's class order), instead of A–Z which would put "JHS 1" before "KG 1".
  const classOrder = new Map()
  students.forEach(s => { if (!classOrder.has(s.cls)) classOrder.set(s.cls, classOrder.size) })
  const sorted = [...students].sort((a, b) =>
    classOrder.get(a.cls) - classOrder.get(b.cls) || `${a.fname} ${a.lname}`.localeCompare(`${b.fname} ${b.lname}`)
  )

  sorted.forEach((student, i) => {
    if (i > 0) doc.addPage()
    drawReportCard(doc, {
      student,
      term,
      subjects,
      scores: assessments.filter(a => a.student_id === student.id),
      fee:    fees.find(f => f.student_id === student.id),
      rank:   ranks.get(student.id),
      attendance: attendanceOf.get(student.id),
    })
  })

  // File name, e.g. "Report-Card-Ama-Boateng-Term-2-2024-2025.pdf"
  // or "Report-Cards-Class-2-Term-2-2024-2025.pdf" for a whole class
  const who = sorted.length === 1
    ? `Report-Card-${sorted[0].fname}-${sorted[0].lname}`
    : `Report-Cards-${[...new Set(sorted.map(s => s.cls))].join("-")}`
  doc.save(`${who}-${term.name}-${term.year}.pdf`.replace(/[\s/]+/g, "-"))

  return { count: sorted.length }
}
