/**
 * Parses OCR text from a receipt to extract amount and date.
 * Uses "Keyword Scoring" to distinguish the Total from Tax, Subtotals, or Phone numbers.
 */
export function parseReceiptText(text) {
  if (!text || typeof text !== "string") {
    return { amount: null, date: null }
  }

  // Split text into lines and remove empty ones
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)

  // =========================================================
  // 1. SMART AMOUNT DETECTION
  // =========================================================
  let bestAmount = null
  let maxScore = -1

  // Keywords that increase the likelihood of a line being the Total
  const keywords = ["total", "amount", "net", "payable", "grand", "due", "balance", "₹", "rs"]
  
  // Keywords that decrease likelihood (subtotals, tax, discount)
  const negativeKeywords = ["tax", "gst", "vat", "discount", "change", "cash", "sub"]

  for (const line of lines) {
    const lower = line.toLowerCase()
    
    // Regex matches: 1,200.50 | 1200.00 | 1200 | 12.50
    const matches = line.match(/(\d{1,3}(,\d{3})*(\.\d{2})?|\d+(\.\d{2}))/g)
    if (!matches) continue

    // Calculate "Context Score" for the line
    let score = 0
    if (keywords.some(k => lower.includes(k))) score += 10
    if (negativeKeywords.some(k => lower.includes(k))) score -= 5

    for (const m of matches) {
      // Clean number (remove commas)
      const rawVal = parseFloat(m.replace(/,/g, ""))
      
      // Basic Sanity Checks
      if (isNaN(rawVal)) continue
      if (rawVal === 0) continue
      
      // Heuristic: Ignore huge integers (likely phone numbers, order IDs, etc.)
      // e.g., 9876543210 is > 100,000 and is an integer -> Ignore
      if (rawVal > 100000 && Number.isInteger(rawVal)) continue 

      // Tie-breaker: Prefer larger amounts slightly (Total is usually the largest valid number)
      // We add a tiny fraction of the value to the score
      const finalScore = score + (rawVal / 20000)

      if (finalScore > maxScore) {
        maxScore = finalScore
        bestAmount = rawVal
      }
    }
  }

  // =========================================================
  // 2. SMART DATE DETECTION
  // =========================================================
  let bestDate = null
  
  // Regex Matches:
  // - 12/25/2025 or 25-12-2025 or 2025.12.25
  // - 25 Dec 2025 or Dec 25, 2025
  const dateRegex = /\b(\d{1,2}[-./]\d{1,2}[-./]\d{2,4})\b|\b(\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s,]*\d{2,4})\b/i

  for (const line of lines) {
    const match = line.match(dateRegex)
    if (match) {
      // Normalize delimiters (2025.12.25 -> 2025/12/25) for better JS Date parsing
      const dateStr = match[0].replace(/\./g, "/")
      const dateObj = new Date(dateStr)
      
      // Sanity Check: 
      // Date must be valid, after year 2000, and not too far in the future (e.g., < 2030)
      if (!isNaN(dateObj.getTime()) && dateObj.getFullYear() > 2000 && dateObj.getFullYear() < 2030) {
        bestDate = dateObj
        break // Stop at the first valid date found (dates usually appear at the top of receipts)
      }
    }
  }

  return {
    amount: bestAmount,
    date: bestDate,
  }
}