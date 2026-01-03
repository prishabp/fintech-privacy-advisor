import { useEffect, useState } from "react"
import { generateAdvice } from "./advisoryService"

export default function AdvicePanel() {
  const [advice, setAdvice] = useState([])

  useEffect(() => {
    // mock AI output for now
    generateAdvice({ predictedSpending: 32000 })
      .then(setAdvice)
  }, [])

  return (
    <div>
      <h2>Financial Advice</h2>
      {advice.map((a, i) => (
        <div key={i}>
          <strong>{a.advice}</strong>
          <ul>
            {a.reasoning.map(r => (
              <li key={r.step}>{r.reason}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
