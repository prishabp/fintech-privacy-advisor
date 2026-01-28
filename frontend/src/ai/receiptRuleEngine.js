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
      // Filter out short noise or generic header text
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
    /balance\s*[^due]/i, // Block "balance" unless it says "balance due"
    /card\s*:/i,
    /upi\s*:/i,
    /cash\s*paid/i,
    /round\s*off/i,
    /tip\s*:/i,
    /service\s*charge/i,
    /\d+\s*%\s*[\d.,]+/i, // Percentage amounts like "25% 8.25"
    /^(cgst|sgst|igst).*/i, // Block lines starting with GST types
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
      // Clean up the amount string
      let amountStr = match[0].replace(/[₹$€,\s]/g, '')
      
      // FIX: Remove 'X' or 'x' which are common OCR errors for the '₹' symbol
      amountStr = amountStr.replace(/^x/i, '').replace(/x$/i, '')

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
      // Sort descending
      amounts.sort((a, b) => b - a)
      
      // Heuristic: Try to find amount that looks like a total (has decimal places)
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
  // 4. IMPROVED DATE DETECTION
  // -----------------------------
  let date = null
  const monthMap = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  }

  const datePatterns = [
    // Pattern 1: "Date: DD Mon YYYY" (most common)
    {
      regex: /\bdate\s*[:=]?\s*(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})\b/i,
      parse: ([, d, mon, y]) => ({year: Number(y), month: monthMap[mon.toLowerCase()], day: Number(d)})
    },
    // Pattern 2: "DD Mon YYYY" standalone
    {
      regex: /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{4})\b/i,
      parse: ([, d, mon, y]) => ({year: Number(y), month: monthMap[mon.toLowerCase()], day: Number(d)})
    },
    // Pattern 3: "Date: DD/MM/YYYY"
    {
      regex: /\bdate\s*[:=]?\s*(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/i,
      parse: ([, d, m, y]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
    },
    // Pattern 4: "DD/MM/YYYY" standalone
    {
      regex: /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/,
      parse: ([, d, m, y]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
    },
    // Pattern 5: "YYYY-MM-DD"
    {
      regex: /\b(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})\b/,
      parse: ([, y, m, d]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
    },
    // Pattern 6: "MM/DD/YYYY" (US format)
    {
      regex: /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/,
      parse: ([, m, d, y]) => ({year: Number(y), month: Number(m) - 1, day: Number(d)})
    }
  ]

  // First pass: Look in lines with date context (Context Aware)
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase()
    const prev = i > 0 ? lines[i-1].toLowerCase() : ''
    const next = i < lines.length - 1 ? lines[i+1].toLowerCase() : ''
    
    // Check if this looks like a date line
    const hasDateContext = line.includes('date') || prev.includes('date') || next.includes('date') ||
                           line.includes('invoice') || prev.includes('invoice') || next.includes('invoice') ||
                           line.includes('time') || prev.includes('time') || next.includes('time') ||
                           (line.match(/\d{4}/) && (line.includes('jan') || line.includes('feb') || 
                            line.includes('dec'))) // Short-circuit for Month names
    
    if (!hasDateContext) continue

    for (const { regex, parse } of datePatterns) {
      const match = lines[i].match(regex)
      if (!match) continue

      try {
        const { year, month, day } = parse(match)
        
        // Use UTC to avoid timezone shifting
        const dateObj = new Date(Date.UTC(year, month, day, 12, 0, 0))
        
        // Strict validation
        if (
          dateObj.getUTCFullYear() === year &&
          dateObj.getUTCMonth() === month &&
          dateObj.getUTCDate() === day &&
          year >= 2000 &&
          year <= 2030 &&
          month >= 0 && month <= 11 &&
          day >= 1 && day <= 31
        ) {
          date = new Date(Date.UTC(year, month, day))
          break
        }
      } catch (e) {
        continue
      }
    }
    if (date) break
  }

  // Second pass: Check all lines if first pass failed
  if (!date) {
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
            date = new Date(Date.UTC(year, month, day))
            break
          }
        } catch (e) {
          continue
        }
      }
      if (date) break
    }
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