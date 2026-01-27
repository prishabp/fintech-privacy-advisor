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
      date: row[dateIndex],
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
