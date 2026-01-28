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
  // 2. STRICT DATE DETECTION (NO GUESSING)
  // =========================================================
  let bestDate = null

  const monthMap = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  }

  const datePatterns = [
    // YYYY-MM-DD or YYYY/MM/DD
    {
      regex: /\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/,
      parse: ([, y, m, d]) => [Number(y), Number(m) - 1, Number(d)]
    },
    // DD-MM-YYYY or DD/MM/YYYY
    {
      regex: /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/,
      parse: ([, d, m, y]) => [Number(y), Number(m) - 1, Number(d)]
    },
    // DD Mon YYYY
    {
      regex: /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/i,
      parse: ([, d, mon, y]) => [Number(y), monthMap[mon.toLowerCase()], Number(d)]
    }
  ]

  for (const line of lines) {
    for (const { regex, parse } of datePatterns) {
      const match = line.match(regex)
      if (!match) continue

      const [year, month, day] = parse(match)
      const dateObj = new Date(year, month, day)

      // Strict validation (prevents overflow like 32 Jan)
      if (
        dateObj.getFullYear() === year &&
        dateObj.getMonth() === month &&
        dateObj.getDate() === day &&
        year > 2000 &&
        year < 2030
      ) {
        bestDate = dateObj
        break
      }
    }
    if (bestDate) break
  }


  return {
    amount: bestAmount,
    date: bestDate,
  }
}