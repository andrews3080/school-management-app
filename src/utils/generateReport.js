import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import { APP_NAME, APP_TAGLINE } from "./constants"

const addHeaderFooter = (doc, title, subtitle) => {
  doc.setFontSize(18)
  doc.setFont("helvetica", "bold")
  doc.text(APP_NAME, 14, 20)

  doc.setFontSize(12)
  doc.setFont("helvetica", "normal")
  doc.setTextColor(80)
  doc.text(title, 14, 28)

  doc.setFontSize(9)
  doc.setTextColor(150)
  doc.text(subtitle, 14, 34)
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 39)
}

const addFooter = (doc) => {
  const pageCount = doc.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(
      `Page ${i} of ${pageCount} — ${APP_NAME} ${APP_TAGLINE}`,
      14,
      doc.internal.pageSize.height - 10
    )
  }
}

export const generateFeesReport = (fees, termName) => {
  const doc = new jsPDF()

  addHeaderFooter(doc, "Fee Collection Report", termName || "Current Term")

  const totalDue       = fees.reduce((sum, f) => sum + f.amount_due, 0)
  const totalCollected = fees.reduce((sum, f) => sum + f.amount_paid, 0)
  const outstanding    = totalDue - totalCollected
  const rate           = totalDue > 0 ? Math.round((totalCollected / totalDue) * 100) : 0

  doc.setFontSize(10)
  doc.setTextColor(0)
  doc.text(`Total Students: ${fees.length}`, 14, 50)
  doc.text(`Total Collected: GHS ${totalCollected.toLocaleString()}`, 14, 57)
  doc.text(`Outstanding: GHS ${outstanding.toLocaleString()}`, 14, 64)
  doc.text(`Payment Rate: ${rate}%`, 14, 71)

  autoTable(doc, {
    startY: 80,
    head: [["#", "Name", "Class", "Amount Due", "Paid", "Balance", "Status"]],
    body: fees.map((f, i) => {
      const balance = f.amount_due - f.amount_paid
      const status  = f.amount_paid >= f.amount_due ? "Paid" : f.amount_paid > 0 ? "Partial" : "Unpaid"
      return [
        i + 1,
        `${f.fname} ${f.lname}`,
        f.cls,
        `GHS ${f.amount_due.toLocaleString()}`,
        `GHS ${f.amount_paid.toLocaleString()}`,
        `GHS ${balance.toLocaleString()}`,
        status
      ]
    }),
    styles:             { fontSize: 9 },
    headStyles:         { fillColor: [55, 138, 221] },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles:       { 0: { cellWidth: 8 } }
  })

  addFooter(doc)
  doc.save(`${APP_NAME.replace(/\s+/g, "-")}-Fees-Report-${termName || "Term"}.pdf`)
}

export const generateClassReport = (classes) => {
  const doc = new jsPDF()

  addHeaderFooter(doc, "Class Summary Report", "Fee collection by class — current term")

  const totalDue       = classes.reduce((sum, c) => sum + (parseInt(c.total_due) || 0), 0)
  const totalCollected = classes.reduce((sum, c) => sum + (parseInt(c.total_collected) || 0), 0)

  doc.setFontSize(10)
  doc.setTextColor(0)
  doc.text(`Total Classes: ${classes.length}`, 14, 50)
  doc.text(`Total Collected: GHS ${totalCollected.toLocaleString()}`, 14, 57)
  doc.text(`Total Outstanding: GHS ${(totalDue - totalCollected).toLocaleString()}`, 14, 64)

  autoTable(doc, {
    startY: 73,
    head: [["Class", "Students", "Amount Due", "Collected", "Outstanding", "Collection %"]],
    body: classes.map(c => {
      const due       = parseInt(c.total_due) || 0
      const collected = parseInt(c.total_collected) || 0
      const pct       = due > 0 ? Math.round((collected / due) * 100) : 0
      return [
        c.cls,
        c.student_count,
        `GHS ${due.toLocaleString()}`,
        `GHS ${collected.toLocaleString()}`,
        `GHS ${(due - collected).toLocaleString()}`,
        `${pct}%`
      ]
    }),
    styles:             { fontSize: 9 },
    headStyles:         { fillColor: [55, 138, 221] },
    alternateRowStyles: { fillColor: [245, 247, 250] },
  })

  addFooter(doc)
  doc.save(`${APP_NAME.replace(/\s+/g, "-")}-Class-Summary-Report.pdf`)
}