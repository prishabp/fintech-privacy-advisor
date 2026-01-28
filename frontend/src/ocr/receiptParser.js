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
// 1. IMPROVED SMART AMOUNT DETECTION
// =========================================================
let bestAmount = null
let maxScore = -1

// Keywords that increase the likelihood of a line being the Total
const keywords = ["total", "amount", "net", "payable", "grand", "due", "balance", "₹", "rs", "chf", "$", "€"]
// Keywords that decrease likelihood (subtotals, tax, discount)
const negativeKeywords = ["tax", "gst", "vat", "discount", "change", "cash", "sub", "tip", "service", "round", "cgst", "sgst"]

// Process lines from BOTTOM to TOP (totals are usually at bottom)
for (let i = lines.length - 1; i >= 0; i--) {
  const line = lines[i]
  const lower = line.toLowerCase()
  
  // Skip empty or very short lines
  if (line.length < 3) continue
  
  // Check if line contains negative keywords (definitely not the total)
  const isNegativeLine = negativeKeywords.some(k => lower.includes(k))
  if (isNegativeLine) continue
  
  // Improved regex: handles OCR errors like 'X' for '₹' and various number formats
  const amountRegex = /(?:₹|rs|chf|\$|€|x)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/gi
  const matches = [...line.matchAll(amountRegex)]
  if (!matches || matches.length === 0) continue
  
  // Calculate base score for this line
  let score = 0
  
  // Position scoring (higher for bottom lines)
  const positionFromBottom = lines.length - i
  const bottomThird = Math.floor(lines.length / 3)
  if (positionFromBottom <= bottomThird) {
    score += 30 // In bottom third
  } else if (positionFromBottom <= bottomThird * 2) {
    score += 15 // In middle third
  }
  
  // Keyword scoring
  if (keywords.some(k => lower.includes(k))) {
    score += 50
    // Extra boost for "total" (but not "subtotal")
    if (lower.includes("total") && !lower.includes("sub")) {
      score += 30
    }
  }
  
  // Penalty for lines that contain percentage symbols (like tax lines)
  if (line.includes('%')) {
    score -= 40
  }
  
  // Process each amount found in the line
  for (const match of matches) {
    const amountStr = match[0]
  .replace(/[₹$€,\s]/g, '')
  .replace(/^x/i, '') // Remove 'X' that might be OCR error for ₹
  .replace(/x$/i, '')
const val = parseFloat(amountStr)
    const rawVal = parseFloat(amountStr)
    
    // Sanity checks
    if (isNaN(rawVal) || rawVal <= 0) continue
    
    // Skip amounts that are too small (likely quantities or item prices)
    if (rawVal < 10) continue
    
    // Skip amounts that are too large (unlikely totals for normal receipts)
    if (rawVal > 50000) continue
    
    // Skip whole numbers that are too round (like 100, 200 - likely item prices)
    if (rawVal % 100 === 0 && rawVal < 1000) continue
    
    // Prefer amounts with decimal places (totals often have .00, .50, etc.)
    let amountScore = score
    if (!Number.isInteger(rawVal)) {
      amountScore += 20 // Has decimal places
    }
    
    // Value-based scoring - typical receipt totals are between 50 and 10000
    if (rawVal >= 100 && rawVal <= 5000) {
      amountScore += 15
    } else if (rawVal > 5000 && rawVal <= 20000) {
      amountScore += 10
    }
    
    // Check the context of surrounding lines
    if (i > 0) {
      const prevLine = lines[i-1].toLowerCase()
      if (prevLine.includes('total') || prevLine.includes('amount')) {
        amountScore += 40
      }
      if (prevLine.includes('tax') || prevLine.includes('gst')) {
        amountScore -= 30
      }
    }
    
    if (i < lines.length - 1) {
      const nextLine = lines[i+1].toLowerCase()
      if (nextLine.includes('cash') || nextLine.includes('card') || nextLine.includes('paid')) {
        amountScore += 25
      }
    }
    
    // Final check: if score is decent, this might be our total
    if (amountScore > maxScore) {
      maxScore = amountScore
      bestAmount = rawVal
    }
  }
}

// Fallback: If no good amount found, look for the largest reasonable number
if (!bestAmount || maxScore < 50) {
  const amounts = []
  
  for (const line of lines) {
    const amountRegex = /(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/g
    const matches = [...line.matchAll(amountRegex)]
    
    for (const match of matches) {
      const val = parseFloat(match[0].replace(/,/g, ''))
      if (!isNaN(val) && val > 50 && val < 10000) {
        // Skip lines with tax/keywords
        const lower = line.toLowerCase()
        if (!lower.includes('tax') && !lower.includes('gst') && !lower.includes('vat') && 
            !lower.includes('cgst') && !lower.includes('sgst') && !lower.includes('sub')) {
          amounts.push({val, line: lower})
        }
      }
    }
  }
  
  if (amounts.length > 0) {
    // Sort by value and take one of the larger amounts
    amounts.sort((a, b) => b.val - a.val)
    
    // Prefer amounts with decimal places
    for (const {val} of amounts) {
      if (!Number.isInteger(val)) {
        bestAmount = val
        break
      }
    }
    
    // If no decimal amounts, take the largest
    if (!bestAmount && amounts.length > 0) {
      bestAmount = amounts[0].val
    }
  }
}

  // =========================================================
// 2. IMPROVED DATE DETECTION (HANDLES OCR ERRORS)
// =========================================================
let bestDate = null
const monthMap = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
}

// Date patterns (order by specificity)
const datePatterns = [
  // DD Mon YYYY (most common in receipts)
  {
    regex: /\bdate\s*[:=]?\s*(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})\b/i,
    parse: ([, d, mon, y]) => ({year: Number(y), month: monthMap[mon.toLowerCase()], day: Number(d)})
  },
  {
    regex: /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})\b/i,
    parse: ([, d, mon, y]) => ({year: Number(y), month: monthMap[mon.toLowerCase()], day: Number(d)})
  },
  // DD/MM/YYYY or DD-MM-YYYY
  {
    regex: /\bdate\s*[:=]?\s*(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/i,
    parse: ([, d, m, y]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
  },
  {
    regex: /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/,
    parse: ([, d, m, y]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
  },
  // YYYY-MM-DD or YYYY/MM/DD
  {
    regex: /\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/,
    parse: ([, y, m, d]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
  },
  // MM/DD/YYYY (US format)
  {
    regex: /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/,
    parse: ([, m, d, y]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
  }
]

// First pass: Look for dates near date keywords
for (let i = 0; i < lines.length; i++) {
  const line = lines[i].toLowerCase()
  const prev = i > 0 ? lines[i-1].toLowerCase() : ''
  const next = i < lines.length - 1 ? lines[i+1].toLowerCase() : ''
  
  // Check if line or neighbors contain date-related keywords
  const hasDateContext = line.includes('date') || prev.includes('date') || next.includes('date') ||
                        line.includes('invoice') || prev.includes('invoice') || next.includes('invoice') ||
                        line.match(/\d{4}/) // Has a 4-digit year
  
  if (!hasDateContext) continue

  for (const { regex, parse } of datePatterns) {
    const match = lines[i].match(regex)
    if (!match) continue

    try {
      const { year, month, day } = parse(match)
      
      // FIXED: Create date without timezone issues
      // Use local date constructor but set to noon UTC to avoid timezone issues
      const dateObj = new Date(Date.UTC(year, month, day, 12, 0, 0))
      
      // Validate the date
      if (
        dateObj.getUTCFullYear() === year &&
        dateObj.getUTCMonth() === month &&
        dateObj.getUTCDate() === day &&
        year >= 2000 &&
        year <= 2030 &&
        month >= 0 && month <= 11 &&
        day >= 1 && day <= 31
      ) {
        // Return as a Date object with UTC midnight
        bestDate = new Date(Date.UTC(year, month, day))
        break
      }
    } catch (e) {
      continue
    }
  }
  if (bestDate) break
}

// Second pass: Look for any valid date in the text if first pass failed
if (!bestDate) {
  for (const line of lines) {
    for (const { regex, parse } of datePatterns) {
      const match = line.match(regex)
      if (!match) continue

      try {
        const { year, month, day } = parse(match)
        const dateObj = new Date(Date.UTC(year, month, day, 12, 0, 0))
        
        if (
          dateObj.getUTCFullYear() === year &&
          dateObj.getUTCMonth() === month &&
          dateObj.getUTCDate() === day &&
          year >= 2000 &&
          year <= 2030
        ) {
          bestDate = new Date(Date.UTC(year, month, day))
          break
        }
      } catch (e) {
        continue
      }
    }
    if (bestDate) break
  }
}

  return {
    amount: bestAmount,
    date: bestDate,
  }
}