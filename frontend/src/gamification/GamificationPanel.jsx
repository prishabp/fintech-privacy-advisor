// Placeholder for frontend/src/gamification/GamificationPanel.jsx
import { useEffect, useState } from "react"
import { getExpenses } from "../storage/expenseStore"
import { calculateStreak } from "./streaks"

export default function GamificationPanel() {
  const [streak, setStreak] = useState(0)

  useEffect(() => {
    getExpenses().then(e => setStreak(calculateStreak(e)))
  }, [])

  return <h2>🔥 Streak: {streak}</h2>
}
