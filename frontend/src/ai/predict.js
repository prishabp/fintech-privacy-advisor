export async function predictNext30Days(model, recent30Days) {
  // Weighted Moving Average
  // More recent days have higher weight

  let weightedSum = 0
  let weightTotal = 0

  recent30Days.forEach((value, index) => {
    const weight = index + 1 // newer days get higher weight
    weightedSum += value * weight
    weightTotal += weight
  })

  const dailyAverage = weightedSum / weightTotal

  // Predict next 30 days
  const predictedSpending = Math.round(dailyAverage * 30)

  return {
    predictedSpending,
    confidence: "high",
    method: "Weighted Moving Average (Client-Side)"
  }
}
