import { useState } from "react"
import { listenForSpeech } from "./speechListener"
import { parseVoiceExpense } from "./voiceParser"

export default function VoiceImport({ onConfirm }) {
  const [listening, setListening] = useState(false)
  const [amount, setAmount] = useState("")
  const [category, setCategory] = useState("")
  const [error, setError] = useState(null)

  async function handleListen() {
    setError(null)
    setListening(true)

    try {
      const spokenText = await listenForSpeech()
      const parsed = parseVoiceExpense(spokenText)

      if (parsed.amount != null) {
        setAmount(parsed.amount)
      }

      if (parsed.category) {
        setCategory(parsed.category)
      }
    } catch (err) {
      setError("Voice input failed or was cancelled")
    } finally {
      setListening(false)
    }
  }

  function handleConfirm() {
    if (!amount) {
      setError("Amount is required")
      return
    }

    onConfirm({
      amount: Number(amount),
      category: category || "voice",
      date: Date.now(),
    })

    setAmount("")
    setCategory("")
  }

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: "8px",
        padding: "16px",
        marginTop: "24px",
        background: "#fafafa",
      }}
    >
      <h3>Speak an Expense</h3>

      <button
        onClick={handleListen}
        disabled={listening}
        style={{ cursor: "pointer" }}
      >
        {listening ? "Listening…" : "Speak Expense"}
      </button>

      {error && (
        <p style={{ color: "red", marginTop: "12px" }}>
          {error}
        </p>
      )}

      {(amount || category) && (
        <div style={{ marginTop: "16px" }}>
          <div style={{ marginBottom: "8px" }}>
            <label>Amount</label>
            <br />
            <input
              type="number"
              value={amount}
              onChange={e => setAmount(e.target.value)}
            />
          </div>

          <div style={{ marginBottom: "8px" }}>
            <label>Category</label>
            <br />
            <input
              value={category}
              onChange={e => setCategory(e.target.value)}
            />
          </div>

          <button
            onClick={handleConfirm}
            style={{ marginTop: "8px", cursor: "pointer" }}
          >
            Save Expense
          </button>
        </div>
      )}
    </div>
  )
}
