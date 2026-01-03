import { useEffect, useState } from "react"
import { generateAdvice } from "./advisoryService"
import { useIncome } from "../finance/useIncome"

export function useAdvisory(expenses) {
  const [advice, setAdvice] = useState([])
  const [snapshot, setSnapshot] = useState(null)
  const [loading, setLoading] = useState(true)

  const { income } = useIncome()

  useEffect(() => {
    let cancelled = false

    async function runAdvisory() {
      try {
        setLoading(true)

        if (!expenses || expenses.length === 0) {
          setAdvice([])
          setSnapshot(null)
          return
        }

        const amounts = expenses.map(e => e.amount)

        // ---- Core Calculations ----
        const totalSpent = amounts.reduce((a, b) => a + b, 0)
        const average = totalSpent / amounts.length

        const recentAvg =
          amounts.slice(-7).reduce((a, b) => a + b, 0) /
          Math.min(7, amounts.length)

        const earlierAvg =
          amounts.slice(0, -7).reduce((a, b) => a + b, 0) /
          Math.max(1, amounts.length - 7)

        const spendingSpike = recentAvg > earlierAvg * 1.5

        const variance =
          amounts.reduce((sum, v) => sum + Math.pow(v - average, 2), 0) /
          amounts.length

        const volatility = Math.sqrt(variance)
        const highVolatility = volatility > average * 0.6
        const trend = highVolatility ? "Volatile" : "Stable"

        // ---- Income-aware Budget Logic ----
        const allowedSpending = income
          ? income.monthly * (1 - income.savingsPercent / 100)
          : null

        const predictedSpending = totalSpent

        const isOverBudget =
          allowedSpending != null &&
          predictedSpending > allowedSpending

        // ---- Snapshot for UI ----
        if (!cancelled) {
          setSnapshot({
            totalSpent,
            average,
            trend,
            spendingSpike,
            allowedSpending
          })
        }

        // ---- Facts passed to rules engine ----
        const adviceEvents = await generateAdvice({
          totalSpent,
          averageDailySpend: average,
          predictedSpending,
          spendingSpike,
          highVolatility,
          allowedSpending,
          isOverBudget   // ✅ FIX: this was missing
        })

        if (!cancelled) {
          setAdvice(adviceEvents)
        }
      } catch (err) {
        console.error("❌ Advisory failed:", err)
        if (!cancelled) setAdvice([])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    runAdvisory()

    return () => {
      cancelled = true
    }
  }, [expenses, income])

  return { advice, snapshot, loading }
}
