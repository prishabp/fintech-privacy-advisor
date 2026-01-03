import { createRulesEngine } from "../rules/engine"
import { buildExplanationTree } from "../rules/explanations"

export async function generateAdvice(facts) {
  const engine = createRulesEngine()
  const { events } = await engine.run(facts)

  // Sort by priority (highest first)
  const sorted = events
    .map(e => ({
      ...e,
      priority: e.params?.priority ?? 0
    }))
    .sort((a, b) => b.priority - a.priority)

  const suppressed = new Set()
  const finalAdvice = []

  for (const event of sorted) {
    const suppressList = event.params?.suppress || []

    if (suppressed.has(event.name)) continue

    finalAdvice.push(buildExplanationTree(event))

    suppressList.forEach(s => suppressed.add(s))
  }

  return finalAdvice
}
