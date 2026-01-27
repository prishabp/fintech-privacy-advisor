/**
 * Enhanced Local Rule-Based Receipt Intelligence
 * Input: OCR raw text
 * Output: Structured expense object (INR)
 */

const INR_RATE_FALLBACK = 83 // USD → INR fallback if detection fails

export function analyzeReceiptText(text) {
  if (!text || typeof text !== "string") {
    return { status: "fail", confidence: 0 }
  }

  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  const lowerText = text.toLowerCase()

  // -----------------------------
  // 1. MERCHANT DETECTION
  // -----------------------------
  let merchant = null
  if (lines.length > 0) {
    // Take the first non-empty, non-garbled line
    for (let line of lines) {
      const cleanLine = line.replace(/[^a-zA-Z0-9 &\-]/g, " ").trim()
      if (cleanLine.length > 3 && !cleanLine.match(/^[\W\d]+$/) && 
          !cleanLine.toLowerCase().includes('receipt')) {
        merchant = cleanLine.slice(0, 40)
        break
      }
    }
  }

  // -----------------------------
  // 2. CURRENCY DETECTION
  // -----------------------------
  let currency = "INR" // Default
  if (lowerText.includes("usd") || lowerText.includes("dollar")) currency = "USD"
  if (lowerText.includes("eur")) currency = "EUR"
  if (lowerText.includes("chf")) currency = "CHF"
  if (lowerText.includes("rs") || lowerText.includes("inr") || lowerText.includes("₹")) currency = "INR"

  // -----------------------------
  // 3. PRECISE TOTAL AMOUNT DETECTION
  // -----------------------------
  
  // A. Strict Block Patterns (lines that are definitely NOT the total)
  const BLOCK_PATTERNS = [
    /sub.?total/i,
    /tax\s*:/i,
    /gst\s*:/i,
    /vat\s*:/i,
    /cgst\s*:/i,
    /sgst\s*:/i,
    /change\s*:/i,
    /balance\s*[^due]/i, // Block "balance" but not "balance due"
    /card\s*:/i,
    /upi\s*:/i,
    /cash\s*paid/i,
    /round\s*off/i,
    /tip\s*:/i,
    /service\s*charge/i,
    /\d+\s*%\s*[\d.,]+/i, // Percentage amounts like "25% 8.25"
  ]

  // B. Strong Total Patterns (high confidence)
  const STRONG_TOTAL_PATTERNS = [
    /total\s*[:=]\s*[₹$€]?\s*[\d,]+\.?\d{0,2}/i,
    /grand\s*total\s*[:=]/i,
    /amount\s*payable\s*[:=]/i,
    /amount\s*due\s*[:=]/i,
    /net\s*amount\s*[:=]/i,
    /final\s*total\s*[:=]/i,
    /balance\s*due\s*[:=]/i,
  ]

  // C. Medium Total Patterns
  const MEDIUM_TOTAL_PATTERNS = [
    /^total\s*[₹$€]?/i,
    /total\s*[₹$€]?\s*$/i,
    /^amount\s*[₹$€]?/i,
  ]

  let amount = null
  let bestScore = -Infinity
  let bestLine = ""
  
  // Money regex with better precision
  const amountRegex = /[₹$€]?\s*(\d{1,3}(,\d{3})*(\.\d{1,2})?|\d+(\.\d{1,2})?)/g

  // Process lines from BOTTOM to TOP (totals are usually at bottom)
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]
    const lower = line.toLowerCase()
    
    // Skip empty or very short lines
    if (line.length < 3) continue
    
    // Check for strong block patterns first
    let isBlocked = false
    for (const pattern of BLOCK_PATTERNS) {
      if (pattern.test(line)) {
        isBlocked = true
        break
      }
    }
    if (isBlocked) continue
    
    // Look for amounts in the line
    const matches = [...line.matchAll(amountRegex)]
    if (matches.length === 0) continue
    
    // For each amount found in the line
    for (const match of matches) {
      const amountStr = match[0].replace(/[₹$€,\s]/g, '')
      const val = parseFloat(amountStr)
      
      // Sanity checks
      if (isNaN(val) || val <= 0 || val > 1000000) continue
      
      // Skip obvious non-totals (like item quantities, percentages)
      if (val < 1 || (val % 1 === 0 && val < 10)) continue // Skip small whole numbers
      
      let score = 0
      
      // 1. Position scoring (higher for bottom lines)
      const positionFromBottom = lines.length - i
      const bottomThird = Math.floor(lines.length / 3)
      if (positionFromBottom <= bottomThird) {
        score += 40 // In bottom third
      } else if (positionFromBottom <= bottomThird * 2) {
        score += 20 // In middle third
      }
      
      // 2. Pattern matching scoring
      // Strong patterns get highest score
      for (const pattern of STRONG_TOTAL_PATTERNS) {
        if (pattern.test(line)) {
          score += 100
          break
        }
      }
      
      // Medium patterns
      if (score < 100) { // Only if not already matched by strong pattern
        for (const pattern of MEDIUM_TOTAL_PATTERNS) {
          if (pattern.test(line)) {
            score += 60
            break
          }
        }
      }
      
      // 3. Line content clues
      if (lower.includes("total") && !lower.includes("sub")) {
        score += 30
      }
      
      // 4. Value-based scoring (prefer larger amounts, but not extreme)
      // Typical totals are larger than individual items
      if (val > 50 && val < 10000) {
        score += Math.min(val / 100, 15) // Cap at 15 points
      }
      
      // 5. Context clues - check surrounding lines
      const nextLine = i < lines.length - 1 ? lines[i + 1].toLowerCase() : ""
      const prevLine = i > 0 ? lines[i - 1].toLowerCase() : ""
      
      // Bonus if next line mentions payment method
      if (nextLine.includes("cash") || nextLine.includes("card") || 
          nextLine.includes("upi") || nextLine.includes("paid")) {
        score += 25
      }
      
      // Penalty if surrounded by tax lines
      if (prevLine.includes("gst") || prevLine.includes("tax") ||
          nextLine.includes("gst") || nextLine.includes("tax")) {
        score -= 20
      }
      
      // 6. Currency symbol boost
      if (line.includes("₹") || line.includes("$") || line.includes("€")) {
        score += 10
      }
      
      // Update best candidate
      if (score > bestScore) {
        bestScore = score
        amount = val
        bestLine = line
      }
    }
  }

  // If no strong match found, try fallback: look for largest reasonable amount in receipt
  if (!amount || bestScore < 50) {
    const amounts = []
    const amountRegexSimple = /(\d{1,3}(,\d{3})*(\.\d{1,2})?|\d+(\.\d{1,2})?)/g
    
    for (const line of lines) {
      const matches = [...line.matchAll(amountRegexSimple)]
      for (const match of matches) {
        const val = parseFloat(match[0].replace(/,/g, ''))
        if (!isNaN(val) && val > 10 && val < 10000) {
          amounts.push(val)
        }
      }
    }
    
    if (amounts.length > 0) {
      // Sort descending and take a reasonable large amount (not necessarily largest)
      amounts.sort((a, b) => b - a)
      // Heuristic: often the total is one of the larger amounts but not necessarily the largest
      // Try to find amount that looks like a total (has decimal places)
      for (const val of amounts) {
        if (val !== Math.floor(val)) { // Has decimal
          amount = val
          bestScore = 30 // Lower confidence
          break
        }
      }
      // If no decimal amounts, take the largest
      if (!amount) {
        amount = amounts[0]
        bestScore = 20
      }
    }
  }

  // -----------------------------
  // 4. ENHANCED DATE DETECTION
  // -----------------------------
  let date = null
  // Support multiple date formats including "12 Jul 2023"
  const dateRegexes = [
    /\b(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})\b/, // DD/MM/YYYY or MM/DD/YYYY
    /\b(\d{4}[-/]\d{1,2}[-/]\d{1,2})\b/, // YYYY-MM-DD
    /\b(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/i, // "12 Jul 2023"
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2}\s*,\s*\d{4}\b/i, // "Jul 12, 2023"
  ]

  for (const line of lines) {
    for (const regex of dateRegexes) {
      const m = line.match(regex)
      if (m) {
        const dateStr = m[0]
        let d = null
        
        // Try parsing with Date first
        d = new Date(dateStr)
        
        // If that fails, try parsing "12 Jul 2023" format manually
        if (isNaN(d.getTime())) {
          const monthMap = {
            jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
            jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
          }
          const parts = dateStr.toLowerCase().split(/\s+/)
          if (parts.length >= 3) {
            const day = parseInt(parts[0])
            const month = monthMap[parts[1].substring(0, 3)]
            const year = parseInt(parts[2])
            if (!isNaN(day) && month !== undefined && !isNaN(year)) {
              d = new Date(year, month, day)
            }
          }
        }
        
        if (d && !isNaN(d.getTime())) {
          date = d
          break
        }
      }
    }
    if (date) break
  }

  // -----------------------------
  // 5. INR CONVERSION
  // -----------------------------
  let amountInInr = null
  if (amount != null) {
    if (currency === "INR") {
      amountInInr = amount
    } else {
      amountInInr = Math.round(amount * INR_RATE_FALLBACK * 100) / 100
    }
  }

  // -----------------------------
  // 6. CONFIDENCE SCORING
  // -----------------------------
  let confidence = 0
  if (amount) {
    if (bestScore >= 100) confidence += 0.7
    else if (bestScore >= 50) confidence += 0.5
    else if (bestScore >= 30) confidence += 0.3
    else confidence += 0.1
  }
  
  if (date) confidence += 0.3
  
  confidence = Math.min(confidence, 1)

  return {
    status: confidence > 0.6 ? "ok" : confidence > 0.3 ? "partial" : "low",
    merchant,
    amount,
    currency,
    amount_in_inr: amountInInr,
    date,
    confidence: Math.round(confidence * 100) / 100,
    debug: {
      bestLine,
      bestScore
    }
  }
}