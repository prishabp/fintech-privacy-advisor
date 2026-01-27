/**
 * Parses spoken expense text into structured data.
 * Deterministic, rule-based (no AI).
 */

export function parseVoiceExpense(text) {
  if (!text || typeof text !== "string") {
    return { amount: null, category: null }
  }

  const normalized = text.toLowerCase()

  // ---- AMOUNT DETECTION ----
  const amountMatch = normalized.match(/\b\d+(\.\d{1,2})?\b/)
  const amount = amountMatch ? Number(amountMatch[0]) : null

  // ---- CATEGORY DETECTION ----
  let category = null

  const onIndex = normalized.indexOf(" on ")
  if (onIndex !== -1) {
    category = normalized.slice(onIndex + 4).trim()
  } else {
    // fallback: last word(s)
    const words = normalized.split(" ")
    category = words.slice(-1)[0]
  }

  return {
    amount,
    category,
  }
}
