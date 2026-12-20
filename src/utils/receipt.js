import jsPDF from "jspdf"
import { SCHOOL_NAME } from "./reportCard"
import { APP_NAME } from "./constants"

// ─────────────────────────────────────────────
// Payment receipt (PDF, A5 = half an A4 sheet).
//
// Usage:
//   downloadReceipt(payment, paidToDate)
//     payment    – a payment row from the server (POST /api/payments or
//                  GET /api/payments): receipt_no, amount, method, fname, ...
//     paidToDate – total paid for this term up to and including this payment
//                  (so a reprinted old receipt shows the balance AT THAT TIME)
//
// Note: jsPDF's built-in fonts can't draw "₵", so money shows as "GHS".
// ─────────────────────────────────────────────

// ── Numbers in words: 1250 → "One thousand two hundred and fifty" ──
const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]

const under1000 = (n) => {
  const h = Math.floor(n / 100), rest = n % 100
  const restWords = rest < 20 ? ONES[rest] : `${TENS[Math.floor(rest / 10)]}${rest % 10 ? "-" + ONES[rest % 10] : ""}`
  if (!h) return restWords
  return `${ONES[h]} hundred${rest ? " and " + restWords : ""}`
}

export const numberToWords = (n) => {
  n = Math.floor(Math.abs(Number(n) || 0))
  if (n === 0) return "Zero"
  const parts = []
  for (const [size, name] of [[1e9, "billion"], [1e6, "million"], [1e3, "thousand"], [1, ""]]) {
    const chunk = Math.floor(n / size) % 1000
    if (chunk) parts.push(`${under1000(chunk)}${name ? " " + name : ""}`)
  }
  // "one thousand and five" reads better than "one thousand five"
  if (n > 1000 && n % 1000 < 100 && n % 1000 > 0) parts.splice(-1, 0, "and")
  const words = parts.join(" ")
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const money = (v) => `GHS ${(Number(v) || 0).toLocaleString()}`
const BLUE  = [37, 99, 235]
const DARK  = [15, 23, 42]
const MUTED = [100, 116, 139]

export const downloadReceipt = (payment, paidToDate) => {
  const doc = new jsPDF({ unit: "mm", format: "a5" })
  const W = doc.internal.pageSize.getWidth()
  const M = 12

  // ── Header ──
  doc.setFillColor(...BLUE)
  doc.rect(0, 0, W, 24, "F")
  doc.setTextColor(255)
  doc.setFont("helvetica", "bold"); doc.setFontSize(15)
  doc.text(SCHOOL_NAME, M, 11)
  doc.setFont("helvetica", "normal"); doc.setFontSize(9)
  doc.text("Official Receipt — School Fees", M, 17.5)
  doc.setFont("helvetica", "bold"); doc.setFontSize(11)
  doc.text(payment.receipt_no || "", W - M, 11, { align: "right" })
  doc.setFont("helvetica", "normal"); doc.setFontSize(9)
  doc.text(new Date(payment.paid_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }), W - M, 17.5, { align: "right" })

  // ── Lines of "label: value" ──
  let y = 36
  const row = (label, value, bold = false) => {
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...MUTED)
    doc.text(label, M, y)
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(10.5); doc.setTextColor(...DARK)
    const lines = doc.splitTextToSize(String(value), W - M - 52)
    doc.text(lines, M + 40, y)
    y += 7 * lines.length
  }

  row("Received from", `${payment.fname} ${payment.lname}`, true)
  row("Class", payment.cls)
  row("Being payment for", `School fees, ${payment.term_name} ${payment.year}`)
  row("Payment method", payment.method + (payment.reference ? `  (Ref: ${payment.reference})` : ""))
  if (payment.note) row("Note", payment.note)

  // ── Amount box ──
  y += 2
  doc.setFillColor(239, 246, 255)
  doc.roundedRect(M, y, W - 2 * M, 22, 2, 2, "F")
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...MUTED)
  doc.text("Amount received", M + 5, y + 7)
  doc.setFont("helvetica", "bold"); doc.setFontSize(18); doc.setTextColor(...BLUE)
  doc.text(money(payment.amount), M + 5, y + 16)
  doc.setFont("helvetica", "italic"); doc.setFontSize(9); doc.setTextColor(...DARK)
  doc.text(doc.splitTextToSize(`${numberToWords(payment.amount)} Ghana cedis only`, 70), W - M - 5, y + 9, { align: "right" })
  y += 30

  // ── Fees summary at the time of this payment ──
  const due     = Number(payment.amount_due) || 0
  const paid    = paidToDate ?? (Number(payment.total_paid) || 0)
  const balance = Math.max(0, due - paid)
  doc.setDrawColor(226, 232, 240); doc.setLineWidth(0.3)
  const col = (W - 2 * M) / 3
  ;[["Term fees", money(due)], ["Paid to date", money(paid)], ["Balance", money(balance)]].forEach(([label, value], i) => {
    const x = M + col * i
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...MUTED)
    doc.text(label, x, y)
    doc.setFont("helvetica", "bold"); doc.setFontSize(11)
    doc.setTextColor(...(i === 2 && balance > 0 ? [220, 38, 38] : DARK))
    doc.text(value, x, y + 6)
  })
  y += 12
  doc.line(M, y, W - M, y)
  y += 6
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(...MUTED)
  doc.text(balance > 0 ? "Part payment — balance outstanding." : "Fees for this term are fully paid. Thank you!", M, y)

  // ── Signature ──
  const sigY = doc.internal.pageSize.getHeight() - 30
  doc.setDrawColor(148, 163, 184)
  doc.line(M, sigY, M + 55, sigY)
  doc.setFontSize(8.5)
  doc.text(`Received by: ${payment.recorded_by_name || "—"}`, M, sigY + 5)
  doc.text("Signature & stamp", W - M, sigY + 5, { align: "right" })
  doc.line(W - M - 45, sigY, W - M, sigY)

  // ── REVERSED stamp ──
  if (payment.reversed_at) {
    doc.setTextColor(220, 38, 38)
    doc.setFont("helvetica", "bold"); doc.setFontSize(40)
    doc.text("REVERSED", W / 2, 105, { align: "center", angle: 20 })
    doc.setFontSize(9); doc.setFont("helvetica", "normal")
    doc.text(
      `Reversed ${new Date(payment.reversed_at).toLocaleDateString("en-GB")} by ${payment.reversed_by_name || "—"}: ${payment.reverse_reason || ""}`,
      W / 2, sigY - 8, { align: "center", maxWidth: W - 2 * M }
    )
  }

  doc.setFontSize(7.5); doc.setTextColor(...MUTED)
  doc.text(`${SCHOOL_NAME}  |  Generated with ${APP_NAME}`, M, doc.internal.pageSize.getHeight() - 8)

  doc.save(`Receipt-${payment.receipt_no}-${payment.fname}-${payment.lname}.pdf`.replace(/\s+/g, "-"))
}
