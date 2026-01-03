// frontend/src/ai/aiBoundary.js

/**
 * AI Boundary
 * -----------
 * This is the ONLY place where AI is allowed to exist.
 * Input  : derived, non-sensitive facts
 * Output : optional human-readable strings
 *
 * If anything fails → return []
 */

// Feature flag (AI disabled by default)
const AI_ENABLED = false

/**
 * Validate that only safe, derived facts reach AI
 */
function validateFacts(facts) {
  if (!facts || typeof facts !== "object") return false

  const allowedKeys = [
    "totalSpent",
    "average",
    "trend",
    "spendingSpike",
    "allowedSpending",
    "predictedSpending"
  ]

  return Object.keys(facts).every(key => allowedKeys.includes(key))
}

/**
 * Public API
 * ----------
 * facts → AI suggestions (strings)
 */
export async function getAIAdvice(facts) {
  try {
    if (!AI_ENABLED) return []

    if (!validateFacts(facts)) {
      console.warn("⚠️ AI blocked: invalid facts payload")
      return []
    }

    // 🔒 At this stage we deliberately do NOT call any real AI
    // This is a safe placeholder until providers are added
    return []

  } catch (err) {
    console.error("❌ AI boundary failure:", err)
    return []
  }
}
