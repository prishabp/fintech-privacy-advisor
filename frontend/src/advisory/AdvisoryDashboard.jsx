import { useState } from "react"
import { useAdvisory } from "./useAdvisory"
import AdviceCard from "./AdviceCard"
import ExplanationPanel from "./ExplanationPanel"
import FinancialSnapshot from "./FinancialSnapshot"

export default function AdvisoryDashboard({ expenses }) {
  const { advice, snapshot, loading } = useAdvisory(expenses)
  const [selected, setSelected] = useState(null)

  if (loading) {
    return <p>Analyzing your finances…</p>
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      
      {/* SNAPSHOT FIRST */}
      <FinancialSnapshot snapshot={snapshot} />

      <h3>Personalized Financial Advice</h3>

      {advice.length === 0 && (
        <p>No concerns detected. Your spending looks stable.</p>
      )}

      {advice.map((a, i) => (
        <AdviceCard
          key={i}
          advice={a}
          onExplain={() => setSelected(a)}
        />
      ))}

      <ExplanationPanel
        explanation={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
