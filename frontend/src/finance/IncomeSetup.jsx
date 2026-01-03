import { useState } from "react"
import { useIncome } from "./useIncome"

export default function IncomeSetup() {
  const { income, saveIncome } = useIncome()
  const [monthly, setMonthly] = useState(income?.monthly || "")
  const [savings, setSavings] = useState(income?.savingsPercent || 20)

  async function save() {
    await saveIncome({
      monthly: Number(monthly),
      savingsPercent: Number(savings)
    })
    alert("Income & goals saved locally")
  }

  return (
    <div style={{ padding: "16px", border: "1px solid #ddd", borderRadius: "8px" }}>
      <h3>Income & Savings Goals</h3>

      <label>Monthly Income (₹)</label>
      <input
        value={monthly}
        onChange={e => setMonthly(e.target.value)}
        type="number"
      />

      <label>Savings Target (%)</label>
      <input
        value={savings}
        onChange={e => setSavings(e.target.value)}
        type="number"
      />

      <button onClick={save}>Save</button>
    </div>
  )
}
