/**
 * Simple, safe CSV parser
 * - No external libraries
 * - Handles quoted values
 * - Ignores empty lines
 *
 * Expected headers (case-insensitive):
 * date, description, amount
 */

export function parseCsv(text) {
  if (!text || typeof text !== "string") {
    throw new Error("Invalid CSV input")
  }

  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    throw new Error("CSV must contain headers and at least one row")
  }

  // --- Parse header ---
  const headers = splitCsvLine(lines[0]).map(h =>
    h.toLowerCase().trim()
  )

  const dateIndex = headers.indexOf("date")
  const descIndex = headers.indexOf("description")
  const amountIndex = headers.indexOf("amount")

  if (dateIndex === -1 || descIndex === -1 || amountIndex === -1) {
    throw new Error(
      "CSV must contain headers: date, description, amount"
    )
  }

  const records = []

  // --- Parse rows ---
  for (let i = 1; i < lines.length; i++) {
    const row = splitCsvLine(lines[i])

    if (row.length < headers.length) continue

    const amount = Number(row[amountIndex])

    if (Number.isNaN(amount)) continue

    records.push({
      date: parseStrictDate(row[dateIndex]), // ✅ Updated to use strict parsing
      description: row[descIndex],
      amount,
    })
  }

  return records
}

/**
 * Splits a CSV line safely (handles quotes)
 */
function splitCsvLine(line) {
  const result = []
  let current = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const char = line[i]

    if (char === '"' && line[i + 1] === '"') {
      current += '"'
      i++
      continue
    }

    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }

    if (char === "," && !inQuotes) {
      result.push(current)
      current = ""
      continue
    }

    current += char
  }

  result.push(current)
  return result.map(v => v.trim())
}

/**
 * Parses date strictly.
 * Returns a valid Date object or null.
 * Supports: YYYY-MM-DD, DD-MM-YYYY, DD Mon YYYY
 */
function parseStrictDate(value) {
  if (!value || typeof value !== "string") return null

  const str = value.trim()

  const monthMap = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
  }

  const patterns = [
    // YYYY-MM-DD or YYYY/MM/DD
    {
      regex: /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/,
      parse: ([, y, m, d]) => [Number(y), Number(m) - 1, Number(d)]
    },
    // DD-MM-YYYY or DD/MM/YYYY
    {
      regex: /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/,
      parse: ([, d, m, y]) => [Number(y), Number(m) - 1, Number(d)]
    },
    // DD Mon YYYY
    {
      regex: /^(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})$/i,
      parse: ([, d, mon, y]) => [Number(y), monthMap[mon.toLowerCase()], Number(d)]
    }
  ]

  for (const { regex, parse } of patterns) {
    const match = str.match(regex)
    if (!match) continue

    const [year, month, day] = parse(match)
    const date = new Date(year, month, day)

    // Validate the date strictly (e.g. ensure Feb 30 doesn't wrap to Mar 2)
    if (
      date.getFullYear() === year &&
      date.getMonth() === month &&
      date.getDate() === day &&
      year > 2000 &&
      year < 2030
    ) {
      return date
    }
  }

  return null
}