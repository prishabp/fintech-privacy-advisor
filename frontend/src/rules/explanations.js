export function buildExplanationTree(event) {
  return {
    message: event.params.message,
    severity: event.params.severity,
    category: event.params.category,
    explanation: event.params.explanation,
  }
}
